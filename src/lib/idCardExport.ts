import { jsPDF } from 'jspdf';

export type IdCardKind = 'student' | 'teacher' | 'board';

export interface IdCardData {
  kind: IdCardKind;
  fullName: string;
  arabicName?: string;
  idCode: string;
  roleOrProgram: string;
  branchName: string;
  phone?: string;
  email?: string;
  guardianOrDept?: string;
  issueDate: string;
  expiryDate: string;
  photoDataUrl?: string;
  brandName: string;
  address?: string;
  centerPhone?: string;
  bloodOrGrade?: string;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function getInitials(name: string): string {
  const parts = (name || 'MQ').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

/**
 * Deterministic verification QR-like matrix drawn on canvas for visual card authenticity.
 */
function drawVerificationCode(
  ctx: CanvasRenderingContext2D,
  code: string,
  x: number,
  y: number,
  size: number
) {
  const cells = 11;
  const cell = size / cells;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x - 4, y - 4, size + 8, size + 8);
  ctx.strokeStyle = '#C8A44D';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 4, y - 4, size + 8, size + 8);

  let hash = 2166136261;
  for (let i = 0; i < code.length; i += 1) {
    hash ^= code.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  ctx.fillStyle = '#0B2545';
  for (let r = 0; r < cells; r += 1) {
    for (let c = 0; c < cells; c += 1) {
      const isCornerFinder =
        (r < 3 && c < 3) || (r < 3 && c >= cells - 3) || (r >= cells - 3 && c < 3);
      if (isCornerFinder) {
        ctx.fillRect(x + c * cell, y + r * cell, cell - 0.5, cell - 0.5);
      } else {
        const bit = ((hash >>> ((r * cells + c) % 31)) ^ (r * 7 + c * 13)) & 1;
        if (bit === 1) {
          ctx.fillRect(x + c * cell, y + r * cell, cell - 0.5, cell - 0.5);
        }
      }
    }
  }
}

function getKindMeta(kind: IdCardKind): { banner: string; accent: string; badge: string } {
  switch (kind) {
    case 'teacher':
      return { banner: 'TEACHER / FACULTY ID CARD', accent: '#1E3A5F', badge: 'FACULTY' };
    case 'board':
      return { banner: 'BOARD & MANAGEMENT ID CARD', accent: '#071A33', badge: 'EXECUTIVE' };
    default:
      return { banner: 'STUDENT IDENTIFICATION CARD', accent: '#0B2545', badge: 'STUDENT' };
  }
}

/**
 * Renders a crisp high-DPI (1050 x 660 px) CR80 ID card onto a canvas.
 */
export async function renderIdCardCanvas(
  data: IdCardData,
  side: 'front' | 'back' = 'front'
): Promise<HTMLCanvasElement> {
  const W = 1050;
  const H = 660;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const meta = getKindMeta(data.kind);

  // Outer card background
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, 0, 0, W, H, 28);
  ctx.fill();

  ctx.save();
  drawRoundedRect(ctx, 0, 0, W, H, 28);
  ctx.clip();

  if (side === 'back') {
    // Back side design
    ctx.fillStyle = '#071A33';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#C8A44D';
    ctx.fillRect(0, 0, W, 16);
    ctx.fillRect(0, H - 16, W, 16);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(data.brandName.toUpperCase(), W / 2, 110);

    ctx.fillStyle = '#E5C97B';
    ctx.font = '600 18px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('OFFICIAL VERIFICATION & RETURN INFORMATION', W / 2, 148);

    // Info box
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    drawRoundedRect(ctx, 80, 195, W - 160, 290, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,164,77,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '19px "Plus Jakarta Sans", Arial, sans-serif';
    const lines = [
      '1. This card remains the property of the institution and must be',
      '   presented upon request on campus or during official assessments.',
      '2. Non-transferable. Misuse or duplication is strictly prohibited.',
      `3. If found, please return to: ${data.branchName}`,
      `4. Contact Office: ${data.centerPhone || data.phone || 'Administration Desk'}`,
    ];
    lines.forEach((l, i) => ctx.fillText(l, 120, 255 + i * 44));

    drawVerificationCode(ctx, data.idCode, W - 210, 515, 96);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#E5C97B';
    ctx.font = 'bold 17px "JetBrains Mono", monospace';
    ctx.fillText(`ID: ${data.idCode}`, 100, 558);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '15px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(`Valid: ${data.issueDate}  —  ${data.expiryDate}`, 100, 592);

    ctx.restore();
    return canvas;
  }

  // Front side header band
  ctx.fillStyle = meta.accent;
  ctx.fillRect(0, 0, W, 145);
  ctx.fillStyle = '#C8A44D';
  ctx.fillRect(0, 145, W, 10);

  // Subtle decorative bottom accent
  ctx.fillStyle = '#F2F5F9';
  ctx.fillRect(0, H - 72, W, 72);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(0, H - 72, W, 2);

  // Logo on left of header
  const logoImg = await loadImage('/assets/aistudio/loog_6003b99d.jpg');
  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(82, 72, 46, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(logoImg, 36, 26, 92, 92);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(82, 72, 46, 0, Math.PI * 2);
    ctx.strokeStyle = '#C8A44D';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  // Header brand text
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 31px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(data.brandName.slice(0, 32), 148, 66);

  ctx.fillStyle = '#E5C97B';
  ctx.font = '600 17px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(meta.banner, 148, 102);

  // Role badge in header right
  drawRoundedRect(ctx, W - 215, 48, 175, 48, 10);
  ctx.fillStyle = '#C8A44D';
  ctx.fill();
  ctx.fillStyle = '#071A33';
  ctx.font = 'bold 18px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(meta.badge, W - 127.5, 79);

  // Photo box (left column)
  const photoX = 48;
  const photoY = 192;
  const photoW = 225;
  const photoH = 275;

  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 16);
  ctx.fillStyle = '#F2F5F9';
  ctx.fill();
  ctx.strokeStyle = '#C8A44D';
  ctx.lineWidth = 3;
  ctx.stroke();

  const photoImg = data.photoDataUrl ? await loadImage(data.photoDataUrl) : null;
  if (photoImg) {
    ctx.save();
    drawRoundedRect(ctx, photoX + 3, photoY + 3, photoW - 6, photoH - 6, 13);
    ctx.clip();
    const scale = Math.max(photoW / photoImg.width, photoH / photoImg.height);
    const dw = photoImg.width * scale;
    const dh = photoImg.height * scale;
    ctx.drawImage(
      photoImg,
      photoX + (photoW - dw) / 2,
      photoY + (photoH - dh) / 2,
      dw,
      dh
    );
    ctx.restore();
  } else {
    ctx.fillStyle = '#0B2545';
    ctx.font = 'bold 68px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(getInitials(data.fullName), photoX + photoW / 2, photoY + 148);
    ctx.fillStyle = '#64748B';
    ctx.font = '600 14px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('OFFICIAL PHOTO', photoX + photoW / 2, photoY + 205);
  }

  // ID Code plate under photo
  drawRoundedRect(ctx, photoX, photoY + photoH + 18, photoW, 68, 12);
  ctx.fillStyle = '#0B2545';
  ctx.fill();
  ctx.fillStyle = '#E5C97B';
  ctx.font = 'bold 13px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('IDENTIFICATION NO.', photoX + photoW / 2, photoY + photoH + 42);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.fillText(data.idCode.slice(0, 16), photoX + photoW / 2, photoY + photoH + 71);

  // Right column details
  const dx = 315;
  ctx.textAlign = 'left';

  ctx.fillStyle = '#0B2545';
  ctx.font = 'bold 34px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText((data.fullName || 'Full Name').slice(0, 28), dx, 234);

  if (data.arabicName) {
    ctx.fillStyle = '#A68432';
    ctx.font = 'bold 26px "Amiri", serif';
    ctx.fillText(data.arabicName.slice(0, 32), dx, 274);
  }

  const startY = data.arabicName ? 320 : 292;
  const rows: [string, string][] = [
    [data.kind === 'student' ? 'PROGRAM' : data.kind === 'teacher' ? 'DEPARTMENT' : 'BOARD ROLE', data.roleOrProgram || '—'],
    ['BRANCH / CAMPUS', data.branchName || 'Main Campus'],
    [
      data.kind === 'student' ? 'GUARDIAN / CONTACT' : 'PHONE / WHATSAPP',
      data.kind === 'student' ? data.guardianOrDept || data.phone || '—' : data.phone || '—',
    ],
    ['EMAIL', data.email || '—'],
    ['ISSUED / EXPIRES', `${data.issueDate}  ·  ${data.expiryDate}`],
  ];

  rows.forEach(([label, value], idx) => {
    const ry = startY + idx * 48;
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 14px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(label, dx, ry);
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 20px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(String(value).slice(0, 34), dx + 198, ry);
    if (idx < rows.length - 1) {
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(dx, ry + 14, 520, 1.5);
    }
  });

  // Verification code in right-bottom above footer
  drawVerificationCode(ctx, data.idCode, W - 155, 448, 100);

  // Footer text
  ctx.fillStyle = '#475569';
  ctx.font = '500 16px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    `${data.address || 'Chiro, Ethiopia'}  ·  ${data.centerPhone || 'Official Center Administration'}`,
    48,
    H - 30
  );
  ctx.fillStyle = '#0B2545';
  ctx.font = 'bold 16px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('AUTHORIZED & VERIFIED', W - 48, H - 30);

  // Outer hairline border
  ctx.strokeStyle = '#0B2545';
  ctx.lineWidth = 6;
  drawRoundedRect(ctx, 3, 3, W - 6, H - 6, 26);
  ctx.stroke();

  ctx.restore();
  return canvas;
}

export async function downloadIdCardPng(data: IdCardData, side: 'front' | 'back' = 'front') {
  const canvas = await renderIdCardCanvas(data, side);
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `${data.kind.toUpperCase()}-ID-${data.idCode}-${side}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function downloadIdCardPdf(data: IdCardData, includeBack = true) {
  const frontCanvas = await renderIdCardCanvas(data, 'front');
  const frontDataUrl = frontCanvas.toDataURL('image/png');

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [105, 66],
    compress: true,
  });
  doc.addImage(frontDataUrl, 'PNG', 0, 0, 105, 66);

  if (includeBack) {
    const backCanvas = await renderIdCardCanvas(data, 'back');
    const backDataUrl = backCanvas.toDataURL('image/png');
    doc.addPage([105, 66], 'landscape');
    doc.addImage(backDataUrl, 'PNG', 0, 0, 105, 66);
  }

  doc.save(`${data.kind.toUpperCase()}-ID-${data.idCode}.pdf`);
}
