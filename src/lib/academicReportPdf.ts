import { jsPDF } from 'jspdf';

export interface ReportMilestoneRow {
  date: string;
  label: string;
  juzCompleted: number;
  sabaqPages: number;
  sabqiPages: number;
  manzilPages: number;
  quizScore?: number;
  note?: string;
}

export interface ReportAttendanceRow {
  week: string;
  attendance: number;
  tajweed: number;
  note?: string;
}

export interface ReportCategoryRow {
  category: string;
  accuracy: number;
}

export interface ReportQuizRow {
  date: string;
  source: string;
  score: number;
}

export interface AcademicReportPdfPayload {
  institutionName: string;
  studentName: string;
  mode: 'student' | 'admin';
  trackLabel: string;
  currentJuz: number;
  avgQuizScore: number;
  avgAttendance: number;
  milestones: ReportMilestoneRow[];
  attendanceRows: ReportAttendanceRow[];
  categoryRows: ReportCategoryRow[];
  quizRows: ReportQuizRow[];
  remarks?: string;
}

function clean(value: unknown, fallback = '-'): string {
  const s = String(value ?? '').trim();
  if (!s) return fallback;
  return (
    s
      .replace(/[\u2018\u2019\u02BC`]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/[^\x20-\x7E]/g, '')
      .replace(/\s+/g, ' ')
      .trim() || fallback
  );
}

function deriveReportRef(studentName: string): string {
  const year = new Date().getFullYear();
  let hash = 2166136261;
  const seed = `${studentName}:${new Date().toISOString().slice(0, 10)}`;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `MQR-${year}-${(hash >>> 0).toString(36).toUpperCase().slice(0, 6).padStart(6, '0')}`;
}

export function downloadAcademicReportCardPdf(payload: AcademicReportPdfPayload): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const W = 210;
  const H = 297;
  const M = 14;
  const contentW = W - M * 2;

  const deepBlue: [number, number, number] = [11, 37, 69]; // #0B2545
  const gold: [number, number, number] = [200, 164, 77]; // #C8A44D
  const softBg: [number, number, number] = [242, 245, 249]; // #F2F5F9
  const softGold: [number, number, number] = [248, 242, 226]; // #F8F2E2
  const emerald: [number, number, number] = [15, 118, 110];
  const ink: [number, number, number] = [30, 41, 59];
  const muted: [number, number, number] = [100, 116, 139];

  const reportId = deriveReportRef(payload.studentName);
  const issueDate = new Date().toISOString().slice(0, 10);

  let y = 0;

  const ensureSpace = (needed: number) => {
    if (y + needed > H - 18) {
      doc.addPage();
      y = 18;
    }
  };

  // Header Banner
  doc.setFillColor(...deepBlue);
  doc.rect(0, 0, W, 38, 'F');
  doc.setFillColor(...gold);
  doc.rect(0, 38, W, 1.8, 'F');

  doc.setTextColor(229, 201, 123);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(clean(payload.institutionName, "Markaza Qur'aanaa").toUpperCase(), M, 12.5);

  doc.setTextColor(255, 255, 255);
  doc.setFont('times', 'bold');
  doc.setFontSize(19);
  doc.text(
    payload.mode === 'admin'
      ? 'COHORT ACADEMIC & ATTENDANCE REPORT'
      : 'ACADEMIC REPORT CARD & ATTENDANCE SUMMARY',
    M,
    22.5
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(219, 234, 254);
  doc.text(`Issued: ${issueDate}   |   Ref ID: ${reportId}`, M, 30.5);
  doc.text('In the Name of Allah, the Most Merciful', W - M, 12.5, { align: 'right' });

  y = 46;

  // Student Info Box
  const standing =
    payload.avgQuizScore >= 90
      ? 'Distinction (Mumtaz)'
      : payload.avgQuizScore >= 80
        ? 'Merit (Jayyid Jiddan)'
        : payload.avgQuizScore >= 65
          ? 'Satisfactory (Jayyid)'
          : 'Developing';

  doc.setFillColor(...softBg);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.roundedRect(M, y, contentW, 20, 2, 2, 'FD');

  doc.setTextColor(...muted);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text(payload.mode === 'admin' ? 'REPORT SCOPE' : 'STUDENT NAME', M + 4, y + 6);
  doc.text('PROGRAM TRACK', M + 78, y + 6);
  doc.text('ACADEMIC STANDING', M + 132, y + 6);

  doc.setTextColor(...deepBlue);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(clean(payload.studentName, 'Student'), M + 4, y + 13.5);
  doc.setFontSize(9.5);
  doc.text(clean(payload.trackLabel, 'Hifz & Tajweed'), M + 78, y + 13.5);
  doc.setTextColor(...emerald);
  doc.text(standing, M + 132, y + 13.5);

  y += 26;

  // KPI Strip (4 boxes)
  const kpis = [
    { label: 'HIFZ PROGRESS', val: `${payload.currentJuz} / 30 Juz`, sub: `${Math.min(100, Math.round((payload.currentJuz / 30) * 100))}% Completed` },
    { label: 'AVG QUIZ SCORE', val: `${payload.avgQuizScore}%`, sub: 'Mastery Target: 80%' },
    { label: 'AVG ATTENDANCE', val: `${payload.avgAttendance}%`, sub: `${payload.attendanceRows.length} Weeks Tracked` },
    { label: 'MILESTONES', val: `${payload.milestones.length}`, sub: `${payload.quizRows.length} Quiz Checks` },
  ];
  const kpiGap = 3.5;
  const kpiW = (contentW - kpiGap * 3) / 4;
  kpis.forEach((k, idx) => {
    const x = M + idx * (kpiW + kpiGap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...gold);
    doc.setLineWidth(0.4);
    doc.roundedRect(x, y, kpiW, 19, 1.8, 1.8, 'FD');

    doc.setTextColor(...muted);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.text(k.label, x + 3.5, y + 5.5);

    doc.setTextColor(...deepBlue);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.text(k.val, x + 3.5, y + 12.2);

    doc.setTextColor(...muted);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.text(k.sub, x + 3.5, y + 16.5);
  });

  y += 26;

  // Section Helper
  const sectionTitle = (title: string) => {
    ensureSpace(14);
    doc.setFillColor(...deepBlue);
    doc.rect(M, y, 2.6, 6, 'F');
    doc.setTextColor(...deepBlue);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(title, M + 5, y + 4.7);
    y += 9;
  };

  // Section 1: Topic Mastery Bars
  if (payload.categoryRows.length > 0) {
    sectionTitle('1. Topic & Tajweed Mastery Summary');
    payload.categoryRows.forEach((c) => {
      ensureSpace(9);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...ink);
      doc.text(clean(c.category), M, y + 3.8);

      const barX = M + 42;
      const barW = contentW - 60;
      doc.setFillColor(...softBg);
      doc.roundedRect(barX, y + 0.5, barW, 4.2, 1, 1, 'F');
      doc.setFillColor(...(c.accuracy >= 85 ? emerald : c.accuracy >= 70 ? gold : deepBlue));
      doc.roundedRect(barX, y + 0.5, Math.max(2, (barW * Math.min(100, c.accuracy)) / 100), 4.2, 1, 1, 'F');

      doc.setTextColor(...deepBlue);
      doc.setFont('helvetica', 'bold');
      doc.text(`${c.accuracy}%`, W - M, y + 3.8, { align: 'right' });
      y += 7.2;
    });
    y += 4;
  }

  // Section 2: Attendance & Tajweed Summary Table
  sectionTitle('2. Weekly Attendance & Tajweed Summary');
  ensureSpace(14);
  doc.setFillColor(...deepBlue);
  doc.rect(M, y, contentW, 7, 'F');
  doc.setTextColor(229, 201, 123);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text('Week', M + 3, y + 4.8);
  doc.text('Attendance', M + 32, y + 4.8);
  doc.text('Tajweed Score', M + 62, y + 4.8);
  doc.text('Standing', M + 96, y + 4.8);
  doc.text('Notes', M + 126, y + 4.8);
  y += 7;

  payload.attendanceRows.slice(-10).forEach((row, idx) => {
    ensureSpace(7);
    if (idx % 2 === 1) {
      doc.setFillColor(...softBg);
      doc.rect(M, y, contentW, 6.5, 'F');
    }
    const status =
      row.attendance >= 90 ? 'Excellent' : row.attendance >= 80 ? 'Good' : 'Needs Follow-up';
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...ink);
    doc.text(clean(row.week), M + 3, y + 4.5);
    doc.text(`${row.attendance}%`, M + 32, y + 4.5);
    doc.text(`${row.tajweed}%`, M + 62, y + 4.5);
    doc.setTextColor(...(row.attendance >= 90 ? emerald : deepBlue));
    doc.text(status, M + 96, y + 4.5);
    doc.setTextColor(...muted);
    doc.text(clean(row.note, '-').slice(0, 32), M + 126, y + 4.5);
    y += 6.5;
  });
  y += 6;

  // Section 3: Hifz Memorization Milestones Table
  sectionTitle('3. Hifz Memorization Milestones');
  ensureSpace(14);
  doc.setFillColor(...deepBlue);
  doc.rect(M, y, contentW, 7, 'F');
  doc.setTextColor(229, 201, 123);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text('Date', M + 3, y + 4.8);
  doc.text('Milestone / Surah', M + 28, y + 4.8);
  doc.text('Juz', M + 94, y + 4.8);
  doc.text('Sabaq/Sabqi/Manzil', M + 114, y + 4.8);
  doc.text('Quiz', W - M - 3, y + 4.8, { align: 'right' });
  y += 7;

  payload.milestones.slice(-14).forEach((m, idx) => {
    ensureSpace(7);
    if (idx % 2 === 1) {
      doc.setFillColor(...softBg);
      doc.rect(M, y, contentW, 6.5, 'F');
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.9);
    doc.setTextColor(...ink);
    doc.text(clean(m.date), M + 3, y + 4.5);
    doc.text(clean(m.label).slice(0, 36), M + 28, y + 4.5);
    doc.setFont('helvetica', 'bold');
    doc.text(`${m.juzCompleted}/30`, M + 94, y + 4.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`${m.sabaqPages} / ${m.sabqiPages} / ${m.manzilPages} p`, M + 114, y + 4.5);
    doc.text(typeof m.quizScore === 'number' ? `${m.quizScore}%` : '-', W - M - 3, y + 4.5, {
      align: 'right',
    });
    y += 6.5;
  });
  y += 6;

  // Section 4: Recent Quiz Scores
  if (payload.quizRows.length > 0) {
    sectionTitle('4. Recent Quiz & Assessment Checkpoints');
    ensureSpace(14);
    doc.setFillColor(...deepBlue);
    doc.rect(M, y, contentW, 7, 'F');
    doc.setTextColor(229, 201, 123);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.text('Date', M + 3, y + 4.8);
    doc.text('Assessment / Quiz', M + 34, y + 4.8);
    doc.text('Score', M + 132, y + 4.8);
    doc.text('Result', W - M - 3, y + 4.8, { align: 'right' });
    y += 7;

    payload.quizRows.slice(-8).forEach((q, idx) => {
      ensureSpace(6.8);
      if (idx % 2 === 1) {
        doc.setFillColor(...softBg);
        doc.rect(M, y, contentW, 6.2, 'F');
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.9);
      doc.setTextColor(...ink);
      doc.text(clean(q.date), M + 3, y + 4.3);
      doc.text(clean(q.source).slice(0, 44), M + 34, y + 4.3);
      doc.setFont('helvetica', 'bold');
      doc.text(`${q.score}%`, M + 132, y + 4.3);
      doc.setTextColor(...(q.score >= 80 ? emerald : muted));
      doc.text(q.score >= 80 ? 'Pass (Mastery)' : q.score >= 60 ? 'Pass' : 'Review', W - M - 3, y + 4.3, {
        align: 'right',
      });
      y += 6.2;
    });
    y += 6;
  }

  // Remarks & Signatures
  ensureSpace(44);
  doc.setFillColor(...softGold);
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.4);
  doc.roundedRect(M, y, contentW, 18, 2, 2, 'FD');
  doc.setTextColor(...deepBlue);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('ACADEMIC REMARKS & RECOMMENDATION', M + 4, y + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...ink);
  const remarkText =
    payload.remarks ||
    (payload.avgQuizScore >= 85 && payload.avgAttendance >= 90
      ? 'Excellent commitment to daily Sabaq, Sabqi, Manzil revision and attendance. Recommended to advance to the next Juz milestone.'
      : 'Consistent progress recorded. Continue daily revision circles and Tajweed practice to achieve mastery benchmark (80%+).');
  const wrapped = doc.splitTextToSize(clean(remarkText), contentW - 8);
  doc.text(wrapped, M + 4, y + 11);

  y += 30;
  doc.setDrawColor(...deepBlue);
  doc.setLineWidth(0.4);
  doc.line(M + 4, y, M + 68, y);
  doc.line(W - M - 68, y, W - M - 4, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...deepBlue);
  doc.text('Teacher / Hifz Supervisor', M + 36, y + 5, { align: 'center' });
  doc.text('Center Director / Registrar', W - M - 36, y + 5, { align: 'center' });

  // Center Official Seal
  const sealX = W / 2;
  doc.setFillColor(...deepBlue);
  doc.circle(sealX, y - 2, 8.5, 'F');
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.5);
  doc.circle(sealX, y - 2, 7.2, 'S');
  doc.setTextColor(229, 201, 123);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.5);
  doc.text('VERIFIED', sealX, y - 2.6, { align: 'center' });
  doc.text('REPORT', sealX, y + 0.5, { align: 'center' });

  // Footer page numbers on all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...muted);
    doc.text(
      `${clean(payload.institutionName, "Markaza Qur'aanaa")}  |  Ref: ${reportId}`,
      M,
      H - 8
    );
    doc.text(`Page ${p} of ${totalPages}`, W - M, H - 8, { align: 'right' });
  }

  const slug = clean(payload.studentName, 'Student')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .slice(0, 28);
  doc.save(`Academic-Report-Card-${slug}-${issueDate}.pdf`);
  return reportId;
}
