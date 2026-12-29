import { jsPDF } from 'jspdf';
import { AdmissionApplication } from '../types';

/**
 * Sanitizes text to safe ASCII/WinAnsi characters for jsPDF's built-in Helvetica font.
 * Prevents garbled curly quotes, en/em dashes, or unsupported glyphs.
 */
function sanitizePdfText(value: string | undefined | null, fallback = '-'): string {
  const raw = (value ?? '').trim();
  if (!raw) return fallback;
  const cleaned = raw
    .replace(/[\u2018\u2019\u02BC`]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || fallback;
}

/**
 * Truncates long field strings cleanly so text never overflows card boundaries.
 */
function truncateText(value: string, maxLen: number): string {
  if (value.length <= maxLen) return value;
  return `${value.slice(0, Math.max(0, maxLen - 3)).trimEnd()}...`;
}

/**
 * Derives a deterministic student ID code from the admission application number.
 * Example: MQ-2026-ABC123 -> MQS-2026-ABC123
 */
export function deriveStudentCode(applicationNumber: string): string {
  const cleanAppNo = sanitizePdfText(applicationNumber, 'PENDING').toUpperCase();
  if (cleanAppNo.startsWith('MQS-')) return cleanAppNo;
  if (cleanAppNo.startsWith('MQ-')) return `MQS-${cleanAppNo.slice(3)}`;
  return `MQS-${cleanAppNo}`;
}

/**
 * Extracts up to 2 uppercase initials for the student photo placeholder box.
 */
function getInitials(fullName: string): string {
  const parts = sanitizePdfText(fullName, 'ST')
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

function formatIssuedDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Generates and automatically downloads a printable Student ID Card PDF
 * (landscape 105mm x 66mm, matching CR80 proportions at crisp readable scale).
 * Returns the generated student code.
 */
export function downloadStudentIdCardPdf(
  app: AdmissionApplication,
  brandName = "Markaza Qur'aanaa",
  centerAddress = '',
  centerPhone = ''
): string {
  const studentCode = deriveStudentCode(app.applicationNumber);
  const issuedDate = formatIssuedDate();

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [105, 66],
    compress: true,
  });

  const width = 105;
  const height = 66;

  // Brand colors (Deep Blue, White & Gold)
  const emerald: [number, number, number] = [11, 37, 69]; // #0B2545
  const deepEmerald: [number, number, number] = [7, 26, 51]; // #071A33
  const gold: [number, number, number] = [200, 164, 77]; // #C8A44D
  const softBg: [number, number, number] = [242, 245, 249]; // #F2F5F9
  const textDark: [number, number, number] = [31, 41, 55]; // #1F2937
  const textMuted: [number, number, number] = [107, 114, 128]; // #6B7280
  const borderGray: [number, number, number] = [209, 213, 219]; // #D1D5DB

  // Card background
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, width, height, 'F');

  // Subtle inner card border
  doc.setDrawColor(...emerald);
  doc.setLineWidth(0.35);
  doc.rect(1.4, 1.4, width - 2.8, height - 2.8);

  // Header band
  doc.setFillColor(...emerald);
  doc.rect(1.4, 1.4, width - 2.8, 12.2, 'F');

  // Gold divider rule below header
  doc.setFillColor(...gold);
  doc.rect(1.4, 13.6, width - 2.8, 1.0, 'F');

  // Header left: brand & card title
  const safeBrand = truncateText(sanitizePdfText(brandName, "Markaza Qur'aanaa").toUpperCase(), 30);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(safeBrand, 4.5, 6.9);

  doc.setTextColor(229, 201, 123);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.5);
  doc.text('STUDENT IDENTIFICATION CARD', 4.5, 10.6);

  // Header right: status mark
  doc.setFillColor(...deepEmerald);
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.25);
  doc.roundedRect(width - 22.8, 4.3, 18.2, 6.1, 1.1, 1.1, 'FD');
  doc.setTextColor(229, 201, 123);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.7);
  doc.text('APPROVED', width - 13.7, 8.2, { align: 'center' });

  // Left column: photo placeholder frame
  const photoX = 4.6;
  const photoY = 18.0;
  const photoW = 22.0;
  const photoH = 27.5;

  doc.setFillColor(...softBg);
  doc.setDrawColor(...borderGray);
  doc.setLineWidth(0.3);
  doc.roundedRect(photoX, photoY, photoW, photoH, 1.2, 1.2, 'FD');

  // Student initials monogram inside placeholder
  doc.setTextColor(...emerald);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(getInitials(app.fullName), photoX + photoW / 2, photoY + 13.5, { align: 'center' });

  doc.setTextColor(...textMuted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.7);
  doc.text('OFFICIAL PHOTO', photoX + photoW / 2, photoY + 18.5, { align: 'center' });
  doc.text('PENDING PRINT', photoX + photoW / 2, photoY + 21.4, { align: 'center' });

  // Small ID strip underneath photo
  doc.setFillColor(...softBg);
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.25);
  doc.roundedRect(photoX, photoY + photoH + 2.1, photoW, 7.6, 0.9, 0.9, 'FD');

  doc.setTextColor(...textMuted);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(4.2);
  doc.text('STUDENT ID', photoX + photoW / 2, photoY + photoH + 4.8, { align: 'center' });

  doc.setTextColor(...emerald);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.4);
  doc.text(truncateText(studentCode, 18), photoX + photoW / 2, photoY + photoH + 8.0, {
    align: 'center',
  });

  // Right column: structured student metadata
  const colX = 30.2;
  const valX = 50.8;
  const rowStart = 20.6;
  const rowStep = 4.4;

  const safeFullName = truncateText(sanitizePdfText(app.fullName), 30);
  const safeProgram = truncateText(sanitizePdfText(app.programTitle), 32);
  const safeLevel = truncateText(
    `${sanitizePdfText(app.educationLevel)} / ${sanitizePdfText(app.quranLevel)}`,
    32
  );
  const safeGenderDob = truncateText(
    `${app.gender === 'female' ? 'Female' : 'Male'}  |  ${sanitizePdfText(app.dateOfBirth)}`,
    32
  );
  const safeGuardian = truncateText(sanitizePdfText(app.parentName), 30);
  const safeGuardianPhone = truncateText(sanitizePdfText(app.parentPhone), 26);

  const drawField = (label: string, value: string, rowIdx: number, highlight = false) => {
    const y = rowStart + rowIdx * rowStep;
    doc.setTextColor(...textMuted);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.2);
    doc.text(label, colX, y);

    doc.setTextColor(...(highlight ? emerald : textDark));
    doc.setFont('helvetica', highlight ? 'bold' : 'normal');
    doc.setFontSize(highlight ? 6.6 : 6.0);
    doc.text(value, valX, y);
  };

  drawField('FULL NAME', safeFullName, 0, true);
  drawField('APP NO.', truncateText(sanitizePdfText(app.applicationNumber), 26), 1);
  drawField('PROGRAM', safeProgram, 2);
  drawField('EDU / QUR\'AN', safeLevel, 3);
  drawField('GENDER / DOB', safeGenderDob, 4);
  drawField('GUARDIAN', safeGuardian, 5);
  drawField('GUARDIAN TEL', safeGuardianPhone, 6);
  drawField('ISSUED DATE', `${issuedDate}  |  ACTIVE`, 7);

  // Thin rule separating details from footer
  doc.setDrawColor(...borderGray);
  doc.setLineWidth(0.2);
  doc.line(3.5, 57.5, width - 3.5, 57.5);

  // Footer strip
  const footerContactParts = [
    sanitizePdfText(centerAddress, ''),
    sanitizePdfText(centerPhone, ''),
  ].filter(Boolean);
  const footerLeft =
    footerContactParts.length > 0
      ? truncateText(footerContactParts.join('  |  '), 58)
      : 'Official admission record issued by center administration';

  doc.setFillColor(...softBg);
  doc.rect(1.6, 57.6, width - 3.2, 6.8, 'F');

  doc.setTextColor(...textMuted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.7);
  doc.text(footerLeft, 4.5, 61.9);

  doc.setTextColor(...emerald);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(4.8);
  doc.text('ADMIN VERIFIED', width - 4.5, 61.9, { align: 'right' });

  doc.save(`Student-ID-${studentCode}.pdf`);
  return studentCode;
}
