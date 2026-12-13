import ExcelJS from 'exceljs';
import type { DailyLog, MenuItem } from '../types';
import { formatDateTimeID } from './helpers';

/**
 * Generates a real Microsoft Excel (.xlsx) report with embedded payment proof
 * photos directly inside the "Bukti Pembayaran" column alongside TRANSFER/TUNAI status,
 * plus a second sheet for Best Seller & New Release menu reports.
 */
export async function exportDailyLogsToExcel(
  logs: DailyLog[],
  label: string,
  menus: MenuItem[] = []
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Tjap Macan Catatan Kasir';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Rekap Transaksi', {
    views: [{ state: 'frozen', ySplit: 5 }],
  });

  const totalOmzet = logs.reduce((s, l) => s + l.total, 0);
  const totalChange = logs.reduce((s, l) => s + l.changeAmount, 0);
  const totalTransfer = logs
    .filter((l) => l.paymentMethod === 'transfer' || l.paymentMethod === 'qris')
    .reduce((s, l) => s + l.total, 0);
  const totalCash = logs
    .filter((l) => l.paymentMethod === 'cash')
    .reduce((s, l) => s + l.total, 0);

  // Column definitions
  sheet.columns = [
    { key: 'no', width: 6 },
    { key: 'waktu', width: 20 },
    { key: 'pelanggan', width: 18 },
    { key: 'items', width: 34 },
    { key: 'metode', width: 12 },
    { key: 'total', width: 16 },
    { key: 'bayar', width: 16 },
    { key: 'kembalian', width: 16 },
    { key: 'catatan', width: 22 },
    { key: 'bukti', width: 22 },
  ];

  // Title Block
  sheet.mergeCells('A1:J1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = `LAPORAN CATATAN TRANSAKSI HARIAN — TJAP MACAN`;
  titleCell.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D140E' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(1).height = 30;

  sheet.mergeCells('A2:J2');
  const subCell = sheet.getCell('A2');
  subCell.value = `Periode: ${label}  |  Transaksi: ${logs.length}  |  Uang Cash: Rp ${totalCash.toLocaleString('id-ID')}  |  Uang Transfer: Rp ${totalTransfer.toLocaleString('id-ID')}  |  Total Uang Transaksi: Rp ${totalOmzet.toLocaleString('id-ID')}  |  Uang Keluar (Kembalian): Rp ${totalChange.toLocaleString('id-ID')}`;
  subCell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF1D140E' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF2E2' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(2).height = 24;

  sheet.getRow(3).height = 8;

  // Table Header Row (Row 4 -> wait ySplit: 5 so put header on Row 5 or Row 4)
  const headerRow = sheet.getRow(4);
  headerRow.values = [
    'No',
    'Tanggal & Jam',
    'Pelanggan',
    'Rincian Pesanan',
    'Metode',
    'Total (Rp)',
    'Uang Diterima',
    'Kembalian',
    'Catatan',
    'Bukti Pembayaran',
  ];
  headerRow.height = 26;
  headerRow.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD97724' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFB55B10' } },
      bottom: { style: 'thin', color: { argb: 'FFB55B10' } },
      left: { style: 'thin', color: { argb: 'FFB55B10' } },
      right: { style: 'thin', color: { argb: 'FFB55B10' } },
    };
  });

  // Update frozen pane cleanly below row 4
  sheet.views = [{ state: 'frozen', ySplit: 4 }];

  // Populate Data Rows + Embed Proof Images
  logs.forEach((log, idx) => {
    const rowNumber = 5 + idx;
    const itemText = log.items
      .map((i) => `${i.qty}x ${i.name}${i.variantName ? ` (${i.variantName})` : ''}`)
      .join('\n');

    const row = sheet.getRow(rowNumber);
    row.values = [
      idx + 1,
      formatDateTimeID(log.createdAt),
      log.customerName || 'Pelanggan',
      itemText,
      log.paymentMethod === 'cash' ? 'TUNAI' : 'TRANSFER',
      log.total,
      log.amountPaid,
      log.changeAmount,
      log.note || '-',
      log.proofImageUrl ? '' : 'Tidak ada foto',
    ];

    const hasImage = Boolean(log.proofImageUrl && log.proofImageUrl.startsWith('data:image/'));
    row.height = hasImage ? 96 : Math.max(24, log.items.length * 16 + 8);

    row.eachCell((cell, colNumber) => {
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1D140E' } };
      cell.alignment = {
        vertical: 'middle',
        horizontal:
          colNumber === 1 || colNumber === 5 || colNumber === 10
            ? 'center'
            : colNumber >= 6 && colNumber <= 8
            ? 'right'
            : 'left',
        wrapText: true,
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE5D5BE' } },
        bottom: { style: 'thin', color: { argb: 'FFE5D5BE' } },
        left: { style: 'thin', color: { argb: 'FFE5D5BE' } },
        right: { style: 'thin', color: { argb: 'FFE5D5BE' } },
      };

      if (colNumber >= 6 && colNumber <= 8) {
        cell.numFmt = '"Rp "#,##0';
      }

      if (colNumber === 5) {
        const isCash = log.paymentMethod === 'cash';
        cell.font = {
          name: 'Calibri',
          size: 10,
          bold: true,
          color: { argb: isCash ? 'FF146C43' : 'FFB55B10' },
        };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: isCash ? 'FFE8F5E9' : 'FFFFF3E0' },
        };
      }
    });

    if (hasImage && log.proofImageUrl) {
      const isPng = log.proofImageUrl.startsWith('data:image/png');
      const imageId = workbook.addImage({
        base64: log.proofImageUrl,
        extension: isPng ? 'png' : 'jpeg',
      });
      sheet.addImage(imageId, {
        tl: { col: 9.08, row: rowNumber - 1 + 0.06 },
        ext: { width: 112, height: 112 },
      });
    }
  });

  // Grand Total Footer Row
  const totalRowNum = 5 + logs.length;
  const totalRow = sheet.getRow(totalRowNum);
  totalRow.values = [
    '',
    '',
    '',
    'TOTAL TRANSAKSI',
    `${logs.length} trx`,
    totalOmzet,
    '',
    totalChange,
    '',
    '',
  ];
  totalRow.height = 28;
  totalRow.eachCell((cell, colNumber) => {
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF1D140E' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF2E2' } };
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF1D140E' } },
      bottom: { style: 'medium', color: { argb: 'FF1D140E' } },
    };
    if (colNumber === 6 || colNumber === 8) {
      cell.numFmt = '"Rp "#,##0';
      cell.alignment = { vertical: 'middle', horizontal: 'right' };
    } else if (colNumber === 5) {
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    }
  });

  // Clean Financial Breakdown Block below the table (Cash + Transfer = Total, Change separated)
  const summaryStart = totalRowNum + 2;
  const summaryRows: Array<[string, number, string]> = [
    ['Uang Cash', totalCash, 'FF146C43'],
    ['Uang Transfer', totalTransfer, 'FFB55B10'],
    ['Total Uang Transaksi (Cash + Transfer)', totalOmzet, 'FF1D140E'],
  ];

  summaryRows.forEach(([title, amount, colorArgb], idx) => {
    const r = sheet.getRow(summaryStart + idx);
    sheet.mergeCells(`D${summaryStart + idx}:E${summaryStart + idx}`);
    r.getCell(4).value = title;
    r.getCell(4).font = { name: 'Calibri', size: 11, bold: true, color: { argb: colorArgb } };
    r.getCell(4).alignment = { vertical: 'middle', horizontal: 'left' };
    r.getCell(4).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF2E2' } };
    r.getCell(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF2E2' } };

    r.getCell(6).value = amount;
    r.getCell(6).numFmt = '"Rp "#,##0';
    r.getCell(6).font = { name: 'Calibri', size: 11, bold: true, color: { argb: colorArgb } };
    r.getCell(6).alignment = { vertical: 'middle', horizontal: 'right' };
    r.getCell(6).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF2E2' } };

    [4, 5, 6].forEach((c) => {
      r.getCell(c).border = {
        top: { style: 'thin', color: { argb: 'FFD97724' } },
        bottom: { style: 'thin', color: { argb: 'FFD97724' } },
        left: { style: 'thin', color: { argb: 'FFD97724' } },
        right: { style: 'thin', color: { argb: 'FFD97724' } },
      };
    });
    r.height = 24;
  });

  // Separated row for Change Paid Out
  const changeRowNum = summaryStart + summaryRows.length + 1;
  const changeRow = sheet.getRow(changeRowNum);
  sheet.mergeCells(`D${changeRowNum}:E${changeRowNum}`);
  changeRow.getCell(4).value = 'Uang Keluar untuk Kembalian (Terpisah)';
  changeRow.getCell(4).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFC81D1D' } };
  changeRow.getCell(4).alignment = { vertical: 'middle', horizontal: 'left' };
  changeRow.getCell(4).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF1F1' } };
  changeRow.getCell(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF1F1' } };

  changeRow.getCell(6).value = totalChange;
  changeRow.getCell(6).numFmt = '"Rp "#,##0';
  changeRow.getCell(6).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFC81D1D' } };
  changeRow.getCell(6).alignment = { vertical: 'middle', horizontal: 'right' };
  changeRow.getCell(6).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF1F1' } };

  [4, 5, 6].forEach((c) => {
    changeRow.getCell(c).border = {
      top: { style: 'thin', color: { argb: 'FFC81D1D' } },
      bottom: { style: 'thin', color: { argb: 'FFC81D1D' } },
      left: { style: 'thin', color: { argb: 'FFC81D1D' } },
      right: { style: 'thin', color: { argb: 'FFC81D1D' } },
    };
  });
  changeRow.height = 24;

  // Second Worksheet: Menu Best Seller & Rilis Baru
  const menuSheet = workbook.addWorksheet('Best Seller & Menu Baru');
  menuSheet.columns = [
    { key: 'kategori', width: 20 },
    { key: 'nama', width: 28 },
    { key: 'harga', width: 16 },
    { key: 'terjual', width: 14 },
    { key: 'omzet', width: 18 },
    { key: 'tglRilis', width: 22 },
  ];

  menuSheet.mergeCells('A1:F1');
  const mTitle = menuSheet.getCell('A1');
  mTitle.value = `LAPORAN MENU BEST SELLER & RILIS BARU — TJAP MACAN (${label})`;
  mTitle.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  mTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D140E' } };
  mTitle.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  menuSheet.getRow(1).height = 28;

  const mHeader = menuSheet.getRow(3);
  mHeader.values = ['Label', 'Nama Menu', 'Harga', 'Qty Terjual', 'Omzet Menu', 'Tanggal Ditambahkan'];
  mHeader.height = 24;
  mHeader.eachCell((c) => {
    c.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD97724' } };
    c.alignment = { vertical: 'middle', horizontal: 'center' };
  });

  const salesByMenu = new Map<string, { name: string; qty: number; rev: number }>();
  for (const log of logs) {
    for (const item of log.items) {
      const prev = salesByMenu.get(item.menuId) ?? { name: item.name, qty: 0, rev: 0 };
      prev.qty += item.qty;
      prev.rev += item.unitPrice * item.qty;
      salesByMenu.set(item.menuId, prev);
    }
  }

  let mRowIdx = 4;
  const bestSellers = menus.filter((m) => m.isBestSeller || (salesByMenu.get(m.id)?.qty ?? 0) > 0);
  bestSellers
    .sort((a, b) => (salesByMenu.get(b.id)?.qty ?? 0) - (salesByMenu.get(a.id)?.qty ?? 0))
    .forEach((m) => {
      const s = salesByMenu.get(m.id);
      const r = menuSheet.getRow(mRowIdx++);
      r.values = [
        m.isBestSeller ? 'BEST SELLER' : 'TERLARIS',
        m.name,
        m.price,
        s?.qty ?? 0,
        s?.rev ?? 0,
        formatDateTimeID(m.createdAt),
      ];
      r.getCell(3).numFmt = '"Rp "#,##0';
      r.getCell(5).numFmt = '"Rp "#,##0';
    });

  const newReleases = [...menus]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .filter((m, idx) => m.isNewMenu || idx < 5);

  newReleases.forEach((m) => {
    const s = salesByMenu.get(m.id);
    const r = menuSheet.getRow(mRowIdx++);
    r.values = [
      m.isNewMenu ? 'MENU BARU' : 'RILIS TERBARU',
      m.name,
      m.price,
      s?.qty ?? 0,
      s?.rev ?? 0,
      formatDateTimeID(m.createdAt),
    ];
    r.getCell(3).numFmt = '"Rp "#,##0';
    r.getCell(5).numFmt = '"Rp "#,##0';
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const safeLabel = label.replace(/[^a-zA-Z0-9-_]/g, '-');
  link.download = `Catatan-Tjap-Macan-${safeLabel}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
