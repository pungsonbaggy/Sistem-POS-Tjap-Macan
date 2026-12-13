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

function isCorruptedGreenFrame(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  try {
    const sample = ctx.getImageData(0, 0, Math.min(w, 64), Math.min(h, 64)).data;
    let greenDominant = 0;
    const totalPixels = sample.length / 4;
    for (let i = 0; i < sample.length; i += 4) {
      const r = sample[i];
      const g = sample[i + 1];
      const b = sample[i + 2];
      if (g > 150 && r < 40 && b < 40) greenDominant++;
    }
    return totalPixels > 0 && greenDominant / totalPixels > 0.9;
  } catch {
    return false;
  }
}

/**
 * Compresses an uploaded/captured image into a lean JPEG Data URL (< 350KB)
 * using software-backed Canvas2D (`willReadFrequently: true`) to avoid
 * green-frame GPU texture corruption on older MediaTek Android tablets.
 */
export async function compressImageFile(
  file: File,
  maxSize = 540,
  quality = 0.72
): Promise<string> {
  const rawDataUrl = await readFileAsDataUrl(file);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode().catch(() => undefined);
        }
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

        // Force CPU-backed Canvas2D to prevent GPU YUV green-screen bug on MediaTek tablets
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          if (rawDataUrl.length <= 380000) {
            resolve(rawDataUrl);
          } else {
            reject(new Error('Canvas tidak didukung browser'));
          }
          return;
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        // If hardware JPEG decoder still produced a solid green frame and raw file fits, use raw
        if (isCorruptedGreenFrame(ctx, canvas.width, canvas.height)) {
          if (rawDataUrl.length <= 380000) {
            resolve(rawDataUrl);
            return;
          }
          reject(
            new Error(
              'Kamera browser tablet menghasilkan gambar hijau. Gunakan tombol Galeri setelah memfoto lewat aplikasi Kamera tablet.'
            )
          );
          return;
        }

        let q = quality;
        let dataUrl = canvas.toDataURL('image/jpeg', q);
        while (dataUrl.length > 350000 && q > 0.35) {
          q -= 0.12;
          dataUrl = canvas.toDataURL('image/jpeg', q);
        }
        resolve(dataUrl);
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Gagal memproses gambar'));
      }
    };
    img.onerror = () => reject(new Error('Gagal membaca gambar'));
    img.src = rawDataUrl;
  });
}
