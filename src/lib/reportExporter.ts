import * as XLSX from 'xlsx';
import PptxGenJS from 'pptxgenjs';
import { jsPDF } from 'jspdf';

export type ReportFormat = 'xlsx' | 'csv' | 'pptx' | 'pdf';

export interface ReportSheet {
  name: string;
  headers: string[];
  rows: (string | number)[][];
}

export interface ReportPayload {
  title: string;
  subtitle?: string;
  fileName: string; // base name without extension
  organization?: string;
  kpis?: { label: string; value: string }[];
  sheets: ReportSheet[];
}

function safeAscii(value: string | number | undefined | null): string {
  const s = String(value ?? '').trim();
  return s
    .replace(/[\u2018\u2019\u02BC`]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeCsvCell(value: string | number): string {
  const s = String(value ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportAsCsv(payload: ReportPayload) {
  const sheet = payload.sheets[0];
  if (!sheet) return;
  const lines: string[] = [
    sheet.headers.map(escapeCsvCell).join(','),
    ...sheet.rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  // UTF-8 BOM for clean Excel display of Oromo/Arabic text
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
  triggerDownload(blob, `${payload.fileName}.csv`);
}

export function exportAsExcel(payload: ReportPayload) {
  const wb = XLSX.utils.book_new();

  if (payload.kpis && payload.kpis.length > 0) {
    const summaryData: (string | number)[][] = [
      [payload.organization || "Al-Furqan / Markaza Qur'aanaa"],
      [payload.title],
      [payload.subtitle || `Generated ${new Date().toISOString().slice(0, 10)}`],
      [],
      ['Metric', 'Value'],
      ...payload.kpis.map((k) => [k.label, k.value]),
    ];
    const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
    summaryWs['!cols'] = [{ wch: 32 }, { wch: 24 }];
    XLSX.utils.book_append_sheet(wb, summaryWs, 'Summary');
  }

  payload.sheets.forEach((sheet, idx) => {
    const aoa = [sheet.headers, ...sheet.rows];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = sheet.headers.map((h, colIdx) => {
      const maxLen = sheet.rows.reduce(
        (acc, row) => Math.max(acc, String(row[colIdx] ?? '').length),
        h.length
      );
      return { wch: Math.min(42, Math.max(12, maxLen + 3)) };
    });
    const safeName = (sheet.name || `Sheet ${idx + 1}`).replace(/[\\/?*[\]:]/g, '').slice(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, safeName);
  });

  XLSX.writeFile(wb, `${payload.fileName}.xlsx`);
}

export async function exportAsPowerPoint(payload: ReportPayload) {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = payload.organization || "Al-Furqan / Markaza Qur'aanaa";
  pptx.title = payload.title;

  const NAVY = '0B2545';
  const DARK = '071A33';
  const GOLD = 'C8A44D';
  const SOFT = 'F2F5F9';

  // Slide 1: Cover Slide
  const cover = pptx.addSlide();
  cover.background = { color: NAVY };
  cover.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 13.33,
    h: 0.16,
    fill: { color: GOLD },
  });
  cover.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 7.34,
    w: 13.33,
    h: 0.16,
    fill: { color: GOLD },
  });
  cover.addText((payload.organization || "AL-FURQAN / MARKAZA QUR'AANAA").toUpperCase(), {
    x: 0.8,
    y: 1.8,
    w: 11.7,
    h: 0.5,
    color: 'E5C97B',
    fontSize: 15,
    bold: true,
    fontFace: 'Calibri',
  });
  cover.addText(payload.title, {
    x: 0.8,
    y: 2.5,
    w: 11.7,
    h: 1.4,
    color: 'FFFFFF',
    fontSize: 38,
    bold: true,
    fontFace: 'Calibri',
  });
  cover.addText(
    payload.subtitle || `Institutional Report · Generated ${new Date().toLocaleDateString()}`,
    {
      x: 0.8,
      y: 4.1,
      w: 11.0,
      h: 0.6,
      color: 'CBD5E1',
      fontSize: 16,
      fontFace: 'Calibri',
    }
  );
  cover.addText(`Prepared: ${new Date().toISOString().slice(0, 10)}`, {
    x: 0.8,
    y: 6.4,
    w: 5.0,
    h: 0.4,
    color: 'E5C97B',
    fontSize: 12,
    fontFace: 'Calibri',
  });

  // Slide 2: KPIs Summary Slide
  if (payload.kpis && payload.kpis.length > 0) {
    const kpiSlide = pptx.addSlide();
    kpiSlide.background = { color: SOFT };
    kpiSlide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.33,
      h: 1.0,
      fill: { color: NAVY },
    });
    kpiSlide.addText('Executive Summary', {
      x: 0.6,
      y: 0.25,
      w: 10.0,
      h: 0.5,
      color: 'FFFFFF',
      fontSize: 22,
      bold: true,
    });
    const cols = Math.min(4, Math.max(2, payload.kpis.length));
    const cardW = (12.1 - (cols - 1) * 0.25) / cols;
    payload.kpis.slice(0, 8).forEach((k, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = 0.6 + col * (cardW + 0.25);
      const y = 1.6 + row * 2.1;
      kpiSlide.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w: cardW,
        h: 1.7,
        fill: { color: 'FFFFFF' },
        line: { color: 'CBD5E1', width: 1 },
        rectRadius: 0.1,
      });
      kpiSlide.addShape(pptx.ShapeType.rect, {
        x,
        y,
        w: cardW,
        h: 0.1,
        fill: { color: idx % 2 === 0 ? NAVY : GOLD },
      });
      kpiSlide.addText(k.label, {
        x: x + 0.2,
        y: y + 0.3,
        w: cardW - 0.4,
        h: 0.4,
        color: '475569',
        fontSize: 12,
        bold: true,
      });
      kpiSlide.addText(k.value, {
        x: x + 0.2,
        y: y + 0.8,
        w: cardW - 0.4,
        h: 0.6,
        color: DARK,
        fontSize: 24,
        bold: true,
      });
    });
  }

  // Data Slides (paginated 12 rows per slide for clean readability)
  payload.sheets.forEach((sheet) => {
    const chunkSize = 12;
    const totalChunks = Math.max(1, Math.ceil(sheet.rows.length / chunkSize));
    for (let c = 0; c < totalChunks; c += 1) {
      const slide = pptx.addSlide();
      slide.background = { color: 'FFFFFF' };
      slide.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0,
        w: 13.33,
        h: 0.85,
        fill: { color: NAVY },
      });
      slide.addText(
        `${sheet.name}${totalChunks > 1 ? ` (${c + 1}/${totalChunks})` : ''}`,
        {
          x: 0.5,
          y: 0.2,
          w: 10.0,
          h: 0.45,
          color: 'FFFFFF',
          fontSize: 20,
          bold: true,
        }
      );

      const slice = sheet.rows.slice(c * chunkSize, (c + 1) * chunkSize);
      const tableRows: PptxGenJS.TableRow[] = [
        sheet.headers.map((h) => ({
          text: h,
          options: {
            bold: true,
            color: 'E5C97B',
            fill: { color: DARK },
            fontSize: 10,
            align: 'left' as const,
          },
        })),
        ...slice.map((row, rIdx) =>
          row.map((cell) => ({
            text: String(cell ?? ''),
            options: {
              fontSize: 9.5,
              color: '1E293B',
              fill: { color: rIdx % 2 === 0 ? 'FFFFFF' : SOFT },
              align: 'left' as const,
            },
          }))
        ),
      ];

      slide.addTable(tableRows, {
        x: 0.45,
        y: 1.15,
        w: 12.43,
        border: { type: 'solid', color: 'CBD5E1', pt: 0.5 },
        autoPage: false,
      });

      slide.addText(
        `${payload.organization || "Al-Furqan / Markaza Qur'aanaa"} · ${payload.title}`,
        {
          x: 0.45,
          y: 7.05,
          w: 10.0,
          h: 0.3,
          color: '64748B',
          fontSize: 9,
        }
      );
    }
  });

  await pptx.writeFile({ fileName: `${payload.fileName}.pptx` });
}

export function exportAsPdf(payload: ReportPayload) {
  const isWide = (payload.sheets[0]?.headers.length || 0) > 6;
  const doc = new jsPDF({
    orientation: isWide ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 12;
  const usableW = pageW - margin * 2;

  const drawHeader = () => {
    doc.setFillColor(11, 37, 69);
    doc.rect(0, 0, pageW, 24, 'F');
    doc.setFillColor(200, 164, 77);
    doc.rect(0, 24, pageW, 1.5, 'F');
    doc.setTextColor(229, 201, 123);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(
      safeAscii(payload.organization || "AL-FURQAN / MARKAZA QUR'AANAA").toUpperCase(),
      margin,
      9
    );
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(safeAscii(payload.title), margin, 17);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(203, 213, 225);
    doc.text(`Generated: ${new Date().toISOString().slice(0, 10)}`, pageW - margin, 17, {
      align: 'right',
    });
  };

  drawHeader();
  let y = 32;

  if (payload.subtitle) {
    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(safeAscii(payload.subtitle), margin, y);
    y += 7;
  }

  // KPI strip
  if (payload.kpis && payload.kpis.length > 0) {
    const kpiCount = Math.min(4, payload.kpis.length);
    const gap = 3;
    const boxW = (usableW - gap * (kpiCount - 1)) / kpiCount;
    payload.kpis.slice(0, 4).forEach((k, idx) => {
      const x = margin + idx * (boxW + gap);
      doc.setFillColor(242, 245, 249);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(x, y, boxW, 14, 1.5, 1.5, 'FD');
      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.text(safeAscii(k.label).toUpperCase().slice(0, 26), x + 3, y + 5);
      doc.setTextColor(11, 37, 69);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text(safeAscii(k.value).slice(0, 22), x + 3, y + 11);
    });
    y += 20;
  }

  payload.sheets.forEach((sheet, sIdx) => {
    if (sIdx > 0 && y > pageH - 45) {
      doc.addPage();
      drawHeader();
      y = 32;
    }

    doc.setTextColor(11, 37, 69);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(safeAscii(sheet.name), margin, y);
    y += 4;

    const colCount = Math.max(1, sheet.headers.length);
    const colW = usableW / colCount;
    const rowH = 6.5;
    const maxChars = Math.max(8, Math.floor(colW * 0.56));

    const drawTableHeader = () => {
      doc.setFillColor(11, 37, 69);
      doc.rect(margin, y, usableW, rowH + 1, 'F');
      doc.setTextColor(229, 201, 123);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(Math.min(7.5, Math.max(5.2, 52 / colCount)));
      sheet.headers.forEach((h, cIdx) => {
        doc.text(safeAscii(h).slice(0, maxChars), margin + cIdx * colW + 1.5, y + 4.8);
      });
      y += rowH + 1;
    };

    drawTableHeader();

    sheet.rows.forEach((row, rIdx) => {
      if (y + rowH > pageH - 12) {
        doc.addPage();
        drawHeader();
        y = 32;
        drawTableHeader();
      }
      if (rIdx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y, usableW, rowH, 'F');
      }
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + rowH, margin + usableW, y + rowH);
      doc.setTextColor(30, 41, 59);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(Math.min(7.2, Math.max(5.0, 50 / colCount)));
      row.forEach((cell, cIdx) => {
        doc.text(safeAscii(cell).slice(0, maxChars), margin + cIdx * colW + 1.5, y + 4.5);
      });
      y += rowH;
    });

    y += 8;
  });

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(
      `Page ${p} of ${totalPages}`,
      pageW - margin,
      pageH - 5,
      { align: 'right' }
    );
    doc.text(
      safeAscii(payload.organization || "Al-Furqan / Markaza Qur'aanaa"),
      margin,
      pageH - 5
    );
  }

  doc.save(`${payload.fileName}.pdf`);
}

export async function exportReport(payload: ReportPayload, format: ReportFormat) {
  switch (format) {
    case 'csv':
      exportAsCsv(payload);
      break;
    case 'xlsx':
      exportAsExcel(payload);
      break;
    case 'pptx':
      await exportAsPowerPoint(payload);
      break;
    case 'pdf':
      exportAsPdf(payload);
      break;
  }
}
