import { Buffer } from 'buffer';
import jpeg from 'jpeg-js';

function ensureBufferGlobal(): void {
  if (typeof window !== 'undefined' && !(window as unknown as { Buffer?: typeof Buffer }).Buffer) {
    (window as unknown as { Buffer?: typeof Buffer }).Buffer = Buffer;
  }
}
ensureBufferGlobal();

export function formatIDR(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safe);
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateTimeID(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export function formatTimeOnlyID(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Gagal memuat file'));
    reader.readAsDataURL(file);
  });
}

function uint8ToBase64(bytes: Uint8Array): string {
  const chunks: string[] = [];
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)));
  }
  return btoa(chunks.join(''));
}

function resizeRgba(
  src: Uint8Array,
  srcW: number,
  srcH: number,
  maxSize: number
): { data: Uint8Array; width: number; height: number } {
  let dstW = srcW;
  let dstH = srcH;
  if (srcW > srcH && srcW > maxSize) {
    dstH = Math.max(1, Math.round((srcH * maxSize) / srcW));
    dstW = maxSize;
  } else if (srcH >= srcW && srcH > maxSize) {
    dstW = Math.max(1, Math.round((srcW * maxSize) / srcH));
    dstH = maxSize;
  }

  if (dstW === srcW && dstH === srcH) {
    return { data: src, width: srcW, height: srcH };
  }

  const dst = new Uint8Array(dstW * dstH * 4);
  const xRatio = srcW / dstW;
  const yRatio = srcH / dstH;

  for (let y = 0; y < dstH; y++) {
    const srcY = Math.min(srcH - 1, Math.floor(y * yRatio));
    for (let x = 0; x < dstW; x++) {
      const srcX = Math.min(srcW - 1, Math.floor(x * xRatio));
      const sIdx = (srcY * srcW + srcX) * 4;
      const dIdx = (y * dstW + x) * 4;
      dst[dIdx] = src[sIdx];
      dst[dIdx + 1] = src[sIdx + 1];
      dst[dIdx + 2] = src[sIdx + 2];
      dst[dIdx + 3] = 255;
    }
  }
  return { data: dst, width: dstW, height: dstH };
}

function compressJpegPureJs(bytes: Uint8Array, maxSize: number, qualityPercent: number): string {
  ensureBufferGlobal();
  const decoded = jpeg.decode(bytes, {
    useTArray: true,
    formatAsRGBA: true,
    maxResolutionInMP: 40,
    maxMemoryUsageInMB: 256,
  });
  const resized = resizeRgba(decoded.data, decoded.width, decoded.height, maxSize);

  for (const q of [qualityPercent, 58, 42]) {
    const encoded = jpeg.encode(
      { data: resized.data, width: resized.width, height: resized.height },
      q
    );
    const outBytes =
      encoded.data instanceof Uint8Array ? encoded.data : new Uint8Array(encoded.data);
    const dataUrl = `data:image/jpeg;base64,${uint8ToBase64(outBytes)}`;
    if (dataUrl.length <= 360000 || q === 42) {
      return dataUrl;
    }
  }
  throw new Error('Ukuran foto terlalu besar');
}

function compressViaCanvas(rawDataUrl: string, maxSize: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let { width, height } = img;
      if (width > height && width > maxSize) {
        height = Math.round((height * maxSize) / width);
        width = maxSize;
      } else if (height >= width && height > maxSize) {
        width = Math.round((width * maxSize) / height);
        height = maxSize;
      }
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        reject(new Error('Canvas tidak didukung browser'));
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      let q = quality;
      let dataUrl = canvas.toDataURL('image/jpeg', q);
      while (dataUrl.length > 350000 && q > 0.35) {
        q -= 0.12;
        dataUrl = canvas.toDataURL('image/jpeg', q);
      }
      resolve(dataUrl);
    };
    img.onerror = () => reject(new Error('Gagal membaca gambar'));
    img.src = rawDataUrl;
  });
}

/**
 * Compresses an uploaded/captured image into a lean JPEG Data URL (< 360KB).
 * Uses pure-JS `jpeg-js` decoding/encoding for JPEG camera photos so older
 * MediaTek Android tablets never hit hardware JPEG/Canvas green-frame bugs.
 */
export async function compressImageFile(
  file: File,
  maxSize = 540,
  quality = 0.72
): Promise<string> {
  // Fast path: already small enough for Firestore without any re-encoding
  if (
    file.size <= 250000 &&
    /^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.type)
  ) {
    return readFileAsDataUrl(file);
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const isJpeg = bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8;

  if (isJpeg) {
    // Yield a frame so "Memproses..." UI paints cleanly on slower tablets
    await new Promise((r) => setTimeout(r, 30));
    try {
      return compressJpegPureJs(bytes, maxSize, Math.round(quality * 100));
    } catch {
      const rawDataUrl = await readFileAsDataUrl(file);
      return compressViaCanvas(rawDataUrl, maxSize, quality);
    }
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  if (rawDataUrl.length <= 360000) {
    return rawDataUrl;
  }
  return compressViaCanvas(rawDataUrl, maxSize, quality);
}
