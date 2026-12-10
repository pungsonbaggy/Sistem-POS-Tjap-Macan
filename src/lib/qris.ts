import QRCode from 'qrcode';

/**
 * CRC-16/CCITT-FALSE checksum as specified by EMVCo QRIS Bank Indonesia.
 */
export function computeCrc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function buildDemoStaticQris(merchantName: string): string {
  const cleanName = merchantName.toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 25) || 'KAFE TJAP MACAN';
  const len = String(cleanName.length).padStart(2, '0');
  const body =
    '000201' +
    '010211' +
    '26470014ID.CO.TJAPMACAN01189360000000000000010303UMI' +
    '52045812' +
    '5303360' +
    '5802ID' +
    `59${len}${cleanName}` +
    '6009INDONESIA' +
    '6304';
  return body + computeCrc16Ccitt(body);
}

export interface DynamicQrisResult {
  payload: string;
  qrDataUrl: string;
  isLiveMerchantQris: boolean;
}

/**
 * Converts an Indonesian Static EMVCo QRIS string into a Dynamic QRIS string
 * with Tag 54 (locked transaction amount) and recomputed CRC16 checksum.
 */
export function convertStaticQrisToDynamic(
  staticQrisInput: string,
  amount: number,
  merchantName = 'KAFE TJAP MACAN'
): { payload: string; isLiveMerchantQris: boolean } {
  const trimmed = staticQrisInput.trim();
  const isLiveMerchantQris = trimmed.startsWith('000201') && trimmed.includes('5802ID');
  const baseQris = isLiveMerchantQris ? trimmed : buildDemoStaticQris(merchantName);

  // Strip trailing CRC (6304XXXX) if present
  const crcIdx = baseQris.lastIndexOf('6304');
  let withoutCrc = crcIdx !== -1 ? baseQris.slice(0, crcIdx) : baseQris;

  // Switch Point of Initiation Method from Static (010211) to Dynamic (010212)
  withoutCrc = withoutCrc.replace('010211', '010212');

  // Remove any pre-existing Tag 54 if present before 5802ID
  const countryMarker = '5802ID';
  const countryIdx = withoutCrc.indexOf(countryMarker);
  const roundedAmount = Math.max(1, Math.round(amount));
  const amountStr = String(roundedAmount);
  const tag54 = `54${String(amountStr.length).padStart(2, '0')}${amountStr}`;

  let withAmount: string;
  if (countryIdx !== -1) {
    const beforeCountry = withoutCrc.slice(0, countryIdx);
    const fromCountry = withoutCrc.slice(countryIdx);
    // Strip existing tag 54 at end of beforeCountry if any
    const cleanedBefore = beforeCountry.replace(/54\d{2}\d+$/, '');
    withAmount = `${cleanedBefore}${tag54}${fromCountry}`;
  } else {
    withAmount = `${withoutCrc}${tag54}`;
  }

  const withCrcTag = `${withAmount}6304`;
  const crc = computeCrc16Ccitt(withCrcTag);
  return {
    payload: `${withCrcTag}${crc}`,
    isLiveMerchantQris,
  };
}

export async function generateDynamicQrisCode(
  staticQrisInput: string,
  amount: number,
  merchantName = 'KAFE TJAP MACAN'
): Promise<DynamicQrisResult> {
  const { payload, isLiveMerchantQris } = convertStaticQrisToDynamic(
    staticQrisInput,
    amount,
    merchantName
  );
  const qrDataUrl = await QRCode.toDataURL(payload, {
    width: 320,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#1D140E',
      light: '#FFFFFF',
    },
  });
  return { payload, qrDataUrl, isLiveMerchantQris };
}
