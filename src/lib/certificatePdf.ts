import { jsPDF } from 'jspdf';

export type CertificateKind = 'hifz' | 'exam' | 'course';
export type CertificateStyle = 'diploma' | 'classic' | 'hifz-gold';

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
  certificateStyle?: CertificateStyle;
}

export interface AchievementCertificateData {
  kind: 'hifz' | 'exam';
  certificateId: string;
  studentName: string;
  arabicName?: string;
  achievementTitle: string;
  subtitle?: string;
  juzCompleted?: number;
  riwayah?: string;
  examScore?: number | null;
  gradeLabel?: string;
  branchName?: string;
  teacherName?: string;
  directorName?: string;
  completionDate: string;
  institutionName: string;
  certificateStyle?: CertificateStyle;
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

export function deriveTypedCertificateId(
  prefix: 'MQH' | 'MQE' | 'MQD',
  uid: string,
  refId: string
): string {
  const year = new Date().getFullYear();
  const seed = `${prefix}:${uid}:${refId}`.toUpperCase();
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const code = (hash >>> 0).toString(36).toUpperCase().padStart(7, '0').slice(0, 7);
  return `${prefix}-${year}-${code}`;
}

export function deriveCertificateId(uid: string, courseId: string): string {
  return deriveTypedCertificateId('MQD', uid, courseId);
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
  if (fillColor) {
    doc.setFillColor(...fillColor);
    doc.rect(cx - half, cy - half, half * 2, half * 2, 'FD');
  } else {
    doc.rect(cx - half, cy - half, half * 2, half * 2);
  }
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

function drawFrameAndChrome(
  doc: jsPDF,
  W: number,
  H: number,
  style: CertificateStyle,
  institutionName: string,
  badgeText: string,
  titleText: string
) {
  const deepBlue: [number, number, number] = [11, 37, 69]; // #0B2545
  const midnight: [number, number, number] = [7, 26, 51]; // #071A33
  const gold: [number, number, number] = [200, 164, 77]; // #C8A44D
  const softGold: [number, number, number] = [248, 242, 226]; // #F8F2E2
  const muted: [number, number, number] = [107, 114, 128];

  const isHifzGold = style === 'hifz-gold';
  const isDiploma = style === 'diploma' || isHifzGold;

  // Base background
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, W, H, 'F');

  // Outer mat
  if (isHifzGold) {
    doc.setFillColor(...midnight);
    doc.rect(0, 0, W, H, 'F');
    doc.setFillColor(255, 252, 245);
    doc.rect(11, 11, W - 22, H - 22, 'F');
  } else if (isDiploma) {
    doc.setFillColor(...softGold);
    doc.rect(10, 10, W - 20, H - 20, 'F');
    doc.setFillColor(255, 255, 255);
    doc.rect(18, 18, W - 36, H - 36, 'F');
  }

  // Outer border
  doc.setDrawColor(...(isHifzGold ? gold : deepBlue));
  doc.setLineWidth(isHifzGold ? 2.2 : isDiploma ? 2.4 : 1.8);
  doc.rect(8, 8, W - 16, H - 16);

  // Inner gold rule
  doc.setDrawColor(...gold);
  doc.setLineWidth(isHifzGold ? 1.1 : 0.9);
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
    drawIslamicStar(doc, cx, cy, 4.4, gold, isHifzGold ? gold : deepBlue);
  });

  // Top Header Ribbon
  doc.setFillColor(...deepBlue);
  doc.rect(W / 2 - 64, 21, 128, 13, 'F');
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.65);
  doc.rect(W / 2 - 64, 21, 128, 13);

  doc.setTextColor(229, 201, 123);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(
    sanitizePdfText(institutionName, "Markaza Qur'aanaa").toUpperCase(),
    W / 2,
    29.2,
    { align: 'center' }
  );

  // Opening blessing & badge
  doc.setTextColor(...muted);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9.5);
  doc.text('In the Name of Allah, the Most Gracious, the Most Merciful', W / 2, 43.5, {
    align: 'center',
  });

  doc.setTextColor(166, 132, 50);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(badgeText.toUpperCase(), W / 2, 50.5, { align: 'center' });

  // Main Certificate Title
  doc.setTextColor(...deepBlue);
  doc.setFont('times', 'bold');
  doc.setFontSize(titleText.length > 30 ? 25 : 29);
  doc.text(titleText, W / 2, 62.5, { align: 'center' });

  // Decorative gold rule under title
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.9);
  doc.line(W / 2 - 74, 68, W / 2 + 74, 68);
  drawIslamicStar(doc, W / 2, 68, 3.0, deepBlue, gold);
}

function drawFooterAndSeal(
  doc: jsPDF,
  W: number,
  leftTitle: string,
  leftSub: string,
  rightTitle: string,
  rightSub: string,
  sealTop: string,
  sealBottom: string,
  certId: string,
  institutionName: string
) {
  const deepBlue: [number, number, number] = [11, 37, 69];
  const gold: [number, number, number] = [200, 164, 77];
  const darkInk: [number, number, number] = [31, 41, 55];
  const muted: [number, number, number] = [107, 114, 128];

  const sealX = W / 2;
  const sealY = 170;
  drawIslamicStar(doc, sealX, sealY, 13.5, deepBlue, gold);
  doc.setFillColor(...deepBlue);
  doc.circle(sealX, sealY, 9.2, 'F');
  doc.setDrawColor(229, 201, 123);
  doc.setLineWidth(0.45);
  doc.circle(sealX, sealY, 7.8, 'S');
  doc.setTextColor(229, 201, 123);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.text(sealTop, sealX, sealY - 0.8, { align: 'center' });
  doc.setFontSize(5.0);
  doc.text(sealBottom, sealX, sealY + 2.8, { align: 'center' });

  // Left signature block
  doc.setDrawColor(...deepBlue);
  doc.setLineWidth(0.45);
  doc.line(34, 173, 108, 173);
  doc.setTextColor(...darkInk);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(sanitizePdfText(leftTitle, 'Academic Director'), 71, 179, { align: 'center' });
  doc.setTextColor(...muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text(sanitizePdfText(leftSub), 71, 184, { align: 'center' });

  // Right signature / date block
  doc.setDrawColor(...deepBlue);
  doc.setLineWidth(0.45);
  doc.line(W - 108, 173, W - 34, 173);
  doc.setTextColor(...darkInk);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(sanitizePdfText(rightTitle), W - 71, 179, { align: 'center' });
  doc.setTextColor(...muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text(sanitizePdfText(rightSub), W - 71, 184, { align: 'center' });

  // Bottom verification bar
  doc.setTextColor(...muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text(
    `Certificate ID: ${sanitizePdfText(certId)}   |   Verified by ${sanitizePdfText(
      institutionName,
      "Markaza Qur'aanaa"
    )} Academic Board`,
    W / 2,
    191.5,
    { align: 'center' }
  );
}

/**
 * Generates a certified landscape A4 Islamic Diploma / Course Completion Certificate PDF.
 */
function buildCourseCertificatePdfDoc(data: DiplomaCertificateData): { doc: jsPDF; fileName: string } {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
  const W = 297;
  const H = 210;
  const deepBlue: [number, number, number] = [11, 37, 69];
  const midnight: [number, number, number] = [7, 26, 51];
  const gold: [number, number, number] = [200, 164, 77];
  const darkInk: [number, number, number] = [31, 41, 55];
  const muted: [number, number, number] = [107, 114, 128];

  const style: CertificateStyle = data.certificateStyle || 'diploma';
  drawFrameAndChrome(
    doc,
    W,
    H,
    style,
    data.institutionName,
    style === 'diploma' ? 'Official Academic Credential' : 'Course Completion Record',
    style === 'diploma' || style === 'hifz-gold'
      ? 'ISLAMIC DIPLOMA CERTIFICATE'
      : 'CERTIFICATE OF COMPLETION'
  );

  doc.setTextColor(...muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.text('This certifies with honor that', W / 2, 83, { align: 'center' });

  doc.setTextColor(...midnight);
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(34);
  doc.text(sanitizePdfText(data.studentName, 'Student Name'), W / 2, 101, { align: 'center' });

  doc.setDrawColor(...gold);
  doc.setLineWidth(0.5);
  doc.line(W / 2 - 78, 105.5, W / 2 + 78, 105.5);

  doc.setTextColor(...darkInk);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.text(
    'has successfully fulfilled all academic requirements and completed the prescribed course:',
    W / 2,
    118,
    { align: 'center' }
  );

  doc.setTextColor(...deepBlue);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(sanitizePdfText(data.courseTitle, 'Quranic Studies Course'), W / 2, 132, {
    align: 'center',
  });

  const detailsParts = [
    data.courseLevel ? `Level: ${sanitizePdfText(data.courseLevel)}` : null,
    `Lessons: ${data.completedLessons}/${Math.max(data.totalLessons, data.completedLessons)} Completed`,
    data.averageScore !== null ? `Assessment Score: ${data.averageScore}%` : null,
  ].filter(Boolean) as string[];

  doc.setTextColor(...muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(detailsParts.join('   |   '), W / 2, 143.5, { align: 'center' });

  drawFooterAndSeal(
    doc,
    W,
    data.teacherName || 'Academic Director',
    'Authorized Instructor / Academic Office',
    data.completionDate,
    'Date of Completion & Issuance',
    'CERTIFIED',
    'OFFICIAL SEAL',
    data.certificateId,
    data.institutionName
  );

  const safeSlug = sanitizePdfText(data.courseTitle, 'Course')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .slice(0, 32);
  return { doc, fileName: `Diploma-${data.certificateId}-${safeSlug}.pdf` };
}

/**
 * Generates a certified landscape A4 PDF for Quran Memorization (Hifz) Milestones
 * or Final Exam Mastery certificates.
 */
function buildAchievementCertificatePdfDoc(data: AchievementCertificateData): {
  doc: jsPDF;
  fileName: string;
} {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
  const W = 297;
  const H = 210;
  const deepBlue: [number, number, number] = [11, 37, 69];
  const midnight: [number, number, number] = [7, 26, 51];
  const gold: [number, number, number] = [200, 164, 77];
  const darkInk: [number, number, number] = [31, 41, 55];
  const muted: [number, number, number] = [107, 114, 128];

  const isHifz = data.kind === 'hifz';
  const style: CertificateStyle = data.certificateStyle || (isHifz ? 'hifz-gold' : 'diploma');

  drawFrameAndChrome(
    doc,
    W,
    H,
    style,
    data.institutionName,
    isHifz ? 'Quran Memorization & Hifz Award' : 'Final Examination Distinction',
    isHifz ? 'QURAN MEMORIZATION CERTIFICATE' : 'FINAL EXAM EXCELLENCE CERTIFICATE'
  );

  doc.setTextColor(...muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.text(
    isHifz
      ? 'This is proudly awarded to certify that'
      : 'This certifies with distinction that',
    W / 2,
    82,
    { align: 'center' }
  );

  doc.setTextColor(...midnight);
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(34);
  doc.text(sanitizePdfText(data.studentName, 'Student Name'), W / 2, 100, { align: 'center' });

  doc.setDrawColor(...gold);
  doc.setLineWidth(0.55);
  doc.line(W / 2 - 80, 104.5, W / 2 + 80, 104.5);

  doc.setTextColor(...darkInk);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.text(
    isHifz
      ? 'has memorized, recited with proper Tajweed, and passed oral verification for:'
      : 'has successfully completed and passed the official final assessment for:',
    W / 2,
    116.5,
    { align: 'center' }
  );

  doc.setTextColor(...deepBlue);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(21);
  doc.text(
    sanitizePdfText(
      data.achievementTitle,
      isHifz ? 'Quran Memorization Milestone' : 'Final Examination'
    ),
    W / 2,
    130.5,
    { align: 'center' }
  );

  // Clean horizontal badge pill with key metrics
  const metrics = isHifz
    ? [
        typeof data.juzCompleted === 'number' ? `${data.juzCompleted} / 30 Juz` : null,
        data.riwayah ? `Riwayah: ${sanitizePdfText(data.riwayah)}` : null,
        data.gradeLabel ? `Standing: ${sanitizePdfText(data.gradeLabel)}` : null,
        data.branchName ? sanitizePdfText(data.branchName) : null,
      ].filter(Boolean)
    : [
        typeof data.examScore === 'number' ? `Final Score: ${data.examScore}%` : null,
        data.gradeLabel ? `Grade: ${sanitizePdfText(data.gradeLabel)}` : null,
        data.branchName ? sanitizePdfText(data.branchName) : null,
      ].filter(Boolean);

  if (metrics.length > 0) {
    const joined = (metrics as string[]).join('   |   ');
    doc.setFillColor(242, 245, 249);
    doc.setDrawColor(...gold);
    doc.setLineWidth(0.35);
    doc.roundedRect(W / 2 - 102, 136.5, 204, 11, 2.5, 2.5, 'FD');
    doc.setTextColor(...deepBlue);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(joined, W / 2, 143.5, { align: 'center' });
  }

  if (data.subtitle) {
    doc.setTextColor(...muted);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9.2);
    doc.text(sanitizePdfText(data.subtitle), W / 2, 155, { align: 'center' });
  }

  drawFooterAndSeal(
    doc,
    W,
    data.teacherName || (isHifz ? 'Supervising Hafiz / Teacher' : 'Chief Examiner'),
    isHifz ? 'Quranic Verification Committee' : 'Examination Board',
    data.directorName ? `${data.directorName} · ${data.completionDate}` : data.completionDate,
    isHifz ? 'Center Director & Date Issued' : 'Date of Examination & Issuance',
    isHifz ? 'HIFZ SEAL' : 'EXAM PASS',
    'VERIFIED',
    data.certificateId,
    data.institutionName
  );

  const safeSlug = sanitizePdfText(data.studentName, 'Student')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .slice(0, 28);
  const kindPrefix = isHifz ? 'Hifz-Certificate' : 'Exam-Certificate';
  return { doc, fileName: `${kindPrefix}-${data.certificateId}-${safeSlug}.pdf` };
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

export function downloadAchievementCertificatePdf(data: AchievementCertificateData): string {
  const { doc, fileName } = buildAchievementCertificatePdfDoc(data);
  doc.save(fileName);
  return data.certificateId;
}

export function generateAchievementCertificatePdfBlob(data: AchievementCertificateData): {
  blob: Blob;
  fileName: string;
} {
  const { doc, fileName } = buildAchievementCertificatePdfDoc(data);
  return { blob: doc.output('blob'), fileName };
}
