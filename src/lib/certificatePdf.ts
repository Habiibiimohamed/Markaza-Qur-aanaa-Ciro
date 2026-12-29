import { jsPDF } from 'jspdf';

export interface DiplomaCertificateData {
  certificateId: string;
  studentName: string;
  courseTitle: string;
  courseLevel?: string;
  teacherName?: string;
  completionDate: string;
  completedLessons: number;
  totalLessons: number;
  averageScore: number | null;
  institutionName: string;
  certificateStyle?: 'classic' | 'diploma';
}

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

export function deriveCertificateId(uid: string, courseId: string): string {
  const year = new Date().getFullYear();
  const seed = `${uid}:${courseId}`.toUpperCase();
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const code = (hash >>> 0).toString(36).toUpperCase().padStart(7, '0').slice(0, 7);
  return `MQD-${year}-${code}`;
}

/**
 * Draws an ornamental 8-point Islamic geometric rosette star in jsPDF.
 */
function drawIslamicStar(
  doc: jsPDF,
  cx: number,
  cy: number,
  outerR: number,
  strokeColor: [number, number, number],
  fillColor?: [number, number, number]
) {
  doc.setDrawColor(...strokeColor);
  doc.setLineWidth(0.35);
  const half = outerR * 0.72;
  const diag = half * Math.SQRT2;
  // Square 1 (axis aligned)
  if (fillColor) {
    doc.setFillColor(...fillColor);
    doc.rect(cx - half, cy - half, half * 2, half * 2, 'FD');
  } else {
    doc.rect(cx - half, cy - half, half * 2, half * 2);
  }
  // Rotated square (diamond)
  doc.lines(
    [
      [diag, diag],
      [-diag, diag],
      [-diag, -diag],
      [diag, -diag],
    ],
    cx,
    cy - diag,
    [1, 1],
    fillColor ? 'FD' : 'S'
  );
}

/**
 * Generates and downloads a certified landscape A4 Islamic Diploma /
 * Course Completion Certificate PDF styled in Deep Blue, White & Gold.
 */
function buildCourseCertificatePdfDoc(data: DiplomaCertificateData): { doc: jsPDF; fileName: string } {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const W = 297;
  const H = 210;

  const deepBlue: [number, number, number] = [11, 37, 69]; // #0B2545
  const midnight: [number, number, number] = [7, 26, 51]; // #071A33
  const gold: [number, number, number] = [200, 164, 77]; // #C8A44D
  const softGold: [number, number, number] = [248, 242, 226]; // #F8F2E2
  const darkInk: [number, number, number] = [31, 41, 55];
  const muted: [number, number, number] = [107, 114, 128];

  const isDiploma = data.certificateStyle === 'diploma';

  // Parchment-white background
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, W, H, 'F');

  // Subtle cream inner mat for diploma mode
  if (isDiploma) {
    doc.setFillColor(...softGold);
    doc.rect(10, 10, W - 20, H - 20, 'F');
    doc.setFillColor(255, 255, 255);
    doc.rect(18, 18, W - 36, H - 36, 'F');
  }

  // Outer deep blue ornate frame
  doc.setDrawColor(...deepBlue);
  doc.setLineWidth(isDiploma ? 2.4 : 1.8);
  doc.rect(8, 8, W - 16, H - 16);

  // Inner gold rule
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.9);
  doc.rect(12.5, 12.5, W - 25, H - 25);

  // Innermost hairline
  doc.setDrawColor(...deepBlue);
  doc.setLineWidth(0.35);
  doc.rect(15.5, 15.5, W - 31, H - 31);

  // Corner Islamic geometric stars
  const corners: [number, number][] = [
    [15.5, 15.5],
    [W - 15.5, 15.5],
    [15.5, H - 15.5],
    [W - 15.5, H - 15.5],
  ];
  corners.forEach(([cx, cy]) => {
    drawIslamicStar(doc, cx, cy, 4.2, gold, deepBlue);
  });

  // Top Header Ribbon
  doc.setFillColor(...deepBlue);
  doc.rect(W / 2 - 58, 22, 116, 13, 'F');
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.6);
  doc.rect(W / 2 - 58, 22, 116, 13);

  doc.setTextColor(229, 201, 123);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(
    sanitizePdfText(data.institutionName, "Markaza Qur'aanaa").toUpperCase(),
    W / 2,
    30.2,
    { align: 'center' }
  );

  // Opening greeting
  doc.setTextColor(...muted);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(10);
  doc.text('In the Name of Allah, the Most Gracious, the Most Merciful', W / 2, 46, {
    align: 'center',
  });

  // Main Certificate Title
  doc.setTextColor(...deepBlue);
  doc.setFont('times', 'bold');
  doc.setFontSize(isDiploma ? 32 : 28);
  doc.text(
    isDiploma ? 'ISLAMIC DIPLOMA CERTIFICATE' : 'CERTIFICATE OF COMPLETION',
    W / 2,
    63,
    { align: 'center' }
  );

  // Decorative gold rule under title
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.9);
  doc.line(W / 2 - 68, 69, W / 2 + 68, 69);
  drawIslamicStar(doc, W / 2, 69, 3.0, deepBlue, gold);

  // Certification statement
  doc.setTextColor(...muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.text('This certifies with honor that', W / 2, 84, { align: 'center' });

  // Student Name
  doc.setTextColor(...midnight);
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(34);
  doc.text(sanitizePdfText(data.studentName, 'Student Name'), W / 2, 102, {
    align: 'center',
  });

  // Subtle underline below student name
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.5);
  doc.line(W / 2 - 75, 106, W / 2 + 75, 106);

  // Course completion sentence
  doc.setTextColor(...darkInk);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.text(
    isDiploma
      ? 'has successfully fulfilled all academic requirements and completed the prescribed Islamic studies course:'
      : 'has successfully completed the structured online course:',
    W / 2,
    118,
    { align: 'center' }
  );

  // Course Title
  doc.setTextColor(...deepBlue);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(sanitizePdfText(data.courseTitle, 'Quranic Studies Course'), W / 2, 132, {
    align: 'center',
  });

  // Metadata summary row
  const detailsParts = [
    data.courseLevel ? `Level: ${sanitizePdfText(data.courseLevel)}` : null,
    `Lessons: ${data.completedLessons}/${Math.max(data.totalLessons, data.completedLessons)} Completed`,
    data.averageScore !== null ? `Assessment Score: ${data.averageScore}%` : null,
  ].filter(Boolean) as string[];

  doc.setTextColor(...muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(detailsParts.join('   |   '), W / 2, 143, { align: 'center' });

  // Gold Seal in bottom center
  const sealX = W / 2;
  const sealY = 171;
  drawIslamicStar(doc, sealX, sealY, 13, deepBlue, gold);
  doc.setFillColor(...deepBlue);
  doc.circle(sealX, sealY, 8.8, 'F');
  doc.setDrawColor(229, 201, 123);
  doc.setLineWidth(0.4);
  doc.circle(sealX, sealY, 7.6, 'S');
  doc.setTextColor(229, 201, 123);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.text('CERTIFIED', sealX, sealY - 0.8, { align: 'center' });
  doc.setFontSize(5.2);
  doc.text('OFFICIAL SEAL', sealX, sealY + 2.8, { align: 'center' });

  // Left signature block
  doc.setDrawColor(...deepBlue);
  doc.setLineWidth(0.4);
  doc.line(36, 173, 106, 173);
  doc.setTextColor(...darkInk);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(sanitizePdfText(data.teacherName, 'Academic Director'), 71, 179, {
    align: 'center',
  });
  doc.setTextColor(...muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Authorized Instructor / Academic Office', 71, 184, { align: 'center' });

  // Right signature / date block
  doc.setDrawColor(...deepBlue);
  doc.setLineWidth(0.4);
  doc.line(W - 106, 173, W - 36, 173);
  doc.setTextColor(...darkInk);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(sanitizePdfText(data.completionDate), W - 71, 179, { align: 'center' });
  doc.setTextColor(...muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Date of Completion & Issuance', W - 71, 184, { align: 'center' });

  // Bottom verification bar
  doc.setTextColor(...muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    `Certificate ID: ${sanitizePdfText(data.certificateId)}   |   Verify through ${sanitizePdfText(
      data.institutionName,
      "Markaza Qur'aanaa"
    )} Administration`,
    W / 2,
    191.5,
    { align: 'center' }
  );

  const safeSlug = sanitizePdfText(data.courseTitle, 'Course')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .slice(0, 32);
  return { doc, fileName: `Diploma-${data.certificateId}-${safeSlug}.pdf` };
}

export function downloadCourseCertificatePdf(data: DiplomaCertificateData): string {
  const { doc, fileName } = buildCourseCertificatePdfDoc(data);
  doc.save(fileName);
  return data.certificateId;
}

export function generateCourseCertificatePdfBlob(data: DiplomaCertificateData): {
  blob: Blob;
  fileName: string;
} {
  const { doc, fileName } = buildCourseCertificatePdfDoc(data);
  return { blob: doc.output('blob'), fileName };
}
