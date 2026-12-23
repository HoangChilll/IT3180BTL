/**
 * Tạo file PDF hợp lệ (minimal PDF 1.4) ở chế độ Mock để trình duyệt có thể xem trực tiếp
 * trong iframe/embed và tải xuống/in như PDF thật từ backend.
 */
export function createMockPdfBlob(title: string, lines: string[]): Blob {
  // Chuyển tiếng Việt có dấu sang ASCII an toàn cho PDF Helvetica tiêu chuẩn
  const toAscii = (str: string) =>
    str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');

  const textOps: string[] = [
    'BT',
    '/F1 15 Tf',
    '48 790 Td',
    `(${toAscii(title)}) Tj`,
    '/F1 10 Tf',
    '0 -22 Td',
    '(HE THONG QUAN LY CHUNG CU BLUEMOON - BAN XEM TRUOC MOCK PDF) Tj',
    '0 -16 Td',
    '(--------------------------------------------------------------------------) Tj',
  ];

  lines.slice(0, 38).forEach((line) => {
    textOps.push('0 -16 Td');
    textOps.push(`(${toAscii(line)}) Tj`);
  });

  textOps.push('ET');
  const streamContent = textOps.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

/**
 * Tạo file bảng tính (UTF-8 BOM CSV tương thích Excel) ở chế độ Mock cho xuất .xlsx
 */
export function createMockExcelBlob(headers: string[], rows: (string | number | null | undefined)[][]): Blob {
  const escape = (val: string | number | null | undefined) => {
    const s = val === null || val === undefined ? '' : String(val);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [
    headers.map(escape).join(','),
    ...rows.map((r) => r.map(escape).join(',')),
  ].join('\r\n');

  return new Blob(['\uFEFF' + csv], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
