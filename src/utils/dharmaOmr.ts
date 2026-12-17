import jsQR from 'jsqr';
import { parseTeamQrPayload } from './qrCheckin';

export type DharmaOmrChoiceCode = '' | 'A' | 'B' | 'C' | 'D';
export type DharmaOmrChoiceStyle = 'thai' | 'num';

export interface DharmaOmrBubbleSlot {
  questionIndex: number;
  choiceIndex: number; // 0..3
  choiceCode: 'A' | 'B' | 'C' | 'D';
  xMm: number;
  yMm: number;
  rMm: number;
  u: number; // normalized between TL..TR centers [0..1]
  v: number; // normalized between TL..BL centers [0..1]
}

export interface DharmaOmrColumnLayout {
  colIndex: number;
  colXMm: number;
  colWidthMm: number;
  numWidthMm: number;
  bubbleAreaXMm: number;
  bubbleAreaWMm: number;
  startQ: number;
  endQ: number;
}

export interface DharmaOmrLayoutSpec {
  frameWidthMm: number;
  frameHeightMm: number;
  markerSizeMm: number;
  markerCentersMm: {
    tl: { x: number; y: number };
    tr: { x: number; y: number };
    br: { x: number; y: number };
    bl: { x: number; y: number };
  };
  spanXMm: number;
  spanYMm: number;
  orientationAnchorMm: { x: number; y: number; size: number; u: number; v: number };
  qrBoxMm: { x: number; y: number; size: number; uMin: number; vMin: number; uMax: number; vMax: number };
  questionCount: number;
  cols: number;
  rowsPerCol: number;
  zoneTopMm: number;
  rowsTopMm: number;
  rowHeightMm: number;
  bubbleRadiusMm: number;
  columns: DharmaOmrColumnLayout[];
  bubbles: DharmaOmrBubbleSlot[];
}

export type OmrQuestionStatus = 'ok' | 'blank' | 'uncertain' | 'ambiguous';

export interface OmrQuestionReading {
  questionIndex: number;
  choice: DharmaOmrChoiceCode;
  status: OmrQuestionStatus;
  fillScores: [number, number, number, number];
}

export interface OmrPoint {
  x: number;
  y: number;
}

export interface OmrScanResult {
  ok: boolean;
  message: string;
  corners: [OmrPoint, OmrPoint, OmrPoint, OmrPoint] | null; // [TL, TR, BR, BL] in source canvas coordinates
  sourceWidth: number;
  sourceHeight: number;
  answers: DharmaOmrChoiceCode[];
  questions: OmrQuestionReading[];
  flaggedIndices: number[];
  answeredCount: number;
  detectedTeamId: string | null;
  warpedPreviewDataUrl: string | null;
}

const CHOICE_CODES: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];

export function getDharmaOmrLayout(questionCountInput: number): DharmaOmrLayoutSpec {
  const questionCount = Math.max(1, Math.min(100, Math.round(Number(questionCountInput) || 50)));
  const frameWidthMm = 184;
  const frameHeightMm = 264;
  const markerSizeMm = 10.5;
  const halfM = markerSizeMm / 2; // 5.25
  const tl = { x: halfM, y: halfM };
  const tr = { x: frameWidthMm - halfM, y: halfM };
  const br = { x: frameWidthMm - halfM, y: frameHeightMm - halfM };
  const bl = { x: halfM, y: frameHeightMm - halfM };
  const spanXMm = tr.x - tl.x; // 173.5
  const spanYMm = bl.y - tl.y; // 253.5

  const anchorSize = 4.5;
  const anchorX = 19.13;
  const anchorY = halfM;
  const orientationAnchorMm = {
    x: anchorX,
    y: anchorY,
    size: anchorSize,
    u: (anchorX - tl.x) / spanXMm,
    v: (anchorY - tl.y) / spanYMm
  };

  const qrSize = 23;
  const qrX = 141;
  const qrY = 17.5;
  const qrBoxMm = {
    x: qrX,
    y: qrY,
    size: qrSize,
    uMin: (qrX - 3 - tl.x) / spanXMm,
    vMin: (qrY - 3 - tl.y) / spanYMm,
    uMax: (qrX + qrSize + 3 - tl.x) / spanXMm,
    vMax: (qrY + qrSize + 3 - tl.y) / spanYMm
  };

  const cols = questionCount <= 50 ? 2 : 4;
  const rowsPerCol = Math.ceil(questionCount / cols);
  const zoneLeftMm = 8;
  const zoneWidthMm = 168;
  const zoneTopMm = 49;
  const zoneHeightMm = 199;
  const colGapMm = cols === 2 ? 12 : 5;
  const colWidthMm = (zoneWidthMm - colGapMm * (cols - 1)) / cols;
  const rowsTopMm = zoneTopMm + 7;
  const rowHeightMm = Math.min(7.7, (zoneHeightMm - 7) / Math.max(1, rowsPerCol));
  const bubbleRadiusMm = cols === 2 ? 2.75 : 2.38;
  const numWidthMm = cols === 2 ? 13 : 8;

  const columns: DharmaOmrColumnLayout[] = [];
  const bubbles: DharmaOmrBubbleSlot[] = [];

  for (let c = 0; c < cols; c += 1) {
    const colXMm = zoneLeftMm + c * (colWidthMm + colGapMm);
    const bubbleAreaXMm = colXMm + numWidthMm + 1;
    const bubbleAreaWMm = colWidthMm - numWidthMm - 2;
    const startQ = c * rowsPerCol;
    const endQ = Math.min(questionCount, startQ + rowsPerCol);
    if (startQ >= questionCount) break;

    columns.push({
      colIndex: c,
      colXMm,
      colWidthMm,
      numWidthMm,
      bubbleAreaXMm,
      bubbleAreaWMm,
      startQ,
      endQ
    });

    for (let r = 0; r < endQ - startQ; r += 1) {
      const qIdx = startQ + r;
      const yMm = rowsTopMm + (r + 0.5) * rowHeightMm;
      for (let k = 0; k < 4; k += 1) {
        const xMm = bubbleAreaXMm + ((k + 0.5) / 4) * bubbleAreaWMm;
        bubbles.push({
          questionIndex: qIdx,
          choiceIndex: k,
          choiceCode: CHOICE_CODES[k],
          xMm,
          yMm,
          rMm: bubbleRadiusMm,
          u: (xMm - tl.x) / spanXMm,
          v: (yMm - tl.y) / spanYMm
        });
      }
    }
  }

  return {
    frameWidthMm,
    frameHeightMm,
    markerSizeMm,
    markerCentersMm: { tl, tr, br, bl },
    spanXMm,
    spanYMm,
    orientationAnchorMm,
    qrBoxMm,
    questionCount,
    cols,
    rowsPerCol,
    zoneTopMm,
    rowsTopMm,
    rowHeightMm,
    bubbleRadiusMm,
    columns,
    bubbles
  };
}

export function buildDharmaOmrMarkerSvg(): string {
  // 7x7 square finder pattern: 1:1:3:1:1
  return (
    `<svg viewBox="0 0 70 70" width="100%" height="100%" style="display:block;shape-rendering:crispEdges;">` +
    `<rect x="0" y="0" width="70" height="70" fill="#000000"/>` +
    `<rect x="10" y="10" width="50" height="50" fill="#ffffff"/>` +
    `<rect x="20" y="20" width="30" height="30" fill="#000000"/>` +
    `</svg>`
  );
}

function escapeOmrHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildDharmaOmrPrintableHtml(opts: {
  questionCount: number;
  pointsPerQuestion: number;
  choiceStyle: DharmaOmrChoiceStyle;
  level: string;
  eventTitle: string;
  schoolName?: string;
  studentsLine?: string;
  teamQrDataUrl?: string;
}): string {
  const layout = getDharmaOmrLayout(opts.questionCount);
  const labels =
    opts.choiceStyle === 'num'
      ? { A: '1', B: '2', C: '3', D: '4' }
      : { A: 'ก', B: 'ข', C: 'ค', D: 'ง' };
  const markerSvg = buildDharmaOmrMarkerSvg();
  const m = layout.markerSizeMm;
  const maxTotal = (layout.questionCount * opts.pointsPerQuestion).toFixed(2);
  const anchor = layout.orientationAnchorMm;
  const qrBox = layout.qrBoxMm;

  const bubblesByQ: DharmaOmrBubbleSlot[][] = Array.from({ length: layout.questionCount }, () => []);
  for (const b of layout.bubbles) {
    bubblesByQ[b.questionIndex].push(b);
  }

  const columnsHtml = layout.columns
    .map((col) => {
      const headerHtml =
        `<div style="position:absolute;left:${col.colXMm.toFixed(2)}mm;top:${layout.zoneTopMm.toFixed(2)}mm;width:${col.colWidthMm.toFixed(2)}mm;height:6mm;background:#f1f5f9;border:0.35mm solid #94a3b8;box-sizing:border-box;display:flex;align-items:center;font-size:8.5pt;font-weight:700;color:#0f172a;">` +
        `<span style="width:${col.numWidthMm.toFixed(2)}mm;text-align:center;">ข้อ</span>` +
        `<div style="flex:1;display:grid;grid-template-columns:repeat(4,1fr);text-align:center;">` +
        `<span>${escapeOmrHtml(labels.A)}</span><span>${escapeOmrHtml(labels.B)}</span><span>${escapeOmrHtml(labels.C)}</span><span>${escapeOmrHtml(labels.D)}</span>` +
        `</div></div>`;

      const rowBands: string[] = [];
      const bubbleEls: string[] = [];

      for (let q = col.startQ; q < col.endQ; q += 1) {
        const slots = bubblesByQ[q];
        if (!slots || slots.length === 0) continue;
        const yCenter = slots[0].yMm;
        const rowTop = yCenter - layout.rowHeightMm / 2;
        const bg = q % 2 === 1 ? '#f8fafc' : '#ffffff';
        rowBands.push(
          `<div style="position:absolute;left:${col.colXMm.toFixed(2)}mm;top:${rowTop.toFixed(2)}mm;width:${col.colWidthMm.toFixed(2)}mm;height:${layout.rowHeightMm.toFixed(2)}mm;background:${bg};border-left:0.3mm solid #cbd5e1;border-right:0.3mm solid #cbd5e1;border-bottom:0.25mm solid #cbd5e1;box-sizing:border-box;display:flex;align-items:center;">` +
            `<span style="width:${col.numWidthMm.toFixed(2)}mm;text-align:right;padding-right:1.5mm;box-sizing:border-box;font-size:${layout.cols === 4 ? '8.5pt' : '9.5pt'};font-weight:700;color:#334155;">${q + 1}.</span>` +
            `</div>`
        );

        for (const slot of slots) {
          const d = slot.rMm * 2;
          const leftMm = slot.xMm - slot.rMm;
          const topMm = slot.yMm - slot.rMm;
          bubbleEls.push(
            `<div style="position:absolute;left:${leftMm.toFixed(2)}mm;top:${topMm.toFixed(2)}mm;width:${d.toFixed(2)}mm;height:${d.toFixed(2)}mm;border-radius:9999px;border:0.38mm solid #475569;box-sizing:border-box;display:flex;align-items:center;justify-content:center;font-size:${layout.cols === 4 ? '7.5pt' : '8.5pt'};font-weight:700;color:#94a3b8;line-height:1;">` +
              `${escapeOmrHtml(labels[slot.choiceCode])}` +
              `</div>`
          );
        }
      }

      return headerHtml + rowBands.join('') + bubbleEls.join('');
    })
    .join('');

  const schoolBoxWidthMm = opts.teamQrDataUrl ? 124 : 154;

  return (
    `<div class="page-break" style="width:210mm;height:296mm;min-height:296mm;padding:15mm 13mm;background:#ffffff;box-sizing:border-box;overflow:hidden;-webkit-print-color-adjust:exact;print-color-adjust:exact;">` +
    `<div style="position:relative;width:${layout.frameWidthMm}mm;height:${layout.frameHeightMm}mm;background:#ffffff;box-sizing:border-box;">` +
    // 4 Corner Fiducial Markers
    `<div style="position:absolute;left:0;top:0;width:${m}mm;height:${m}mm;">${markerSvg}</div>` +
    `<div style="position:absolute;right:0;top:0;width:${m}mm;height:${m}mm;">${markerSvg}</div>` +
    `<div style="position:absolute;right:0;bottom:0;width:${m}mm;height:${m}mm;">${markerSvg}</div>` +
    `<div style="position:absolute;left:0;bottom:0;width:${m}mm;height:${m}mm;">${markerSvg}</div>` +
    // TL Orientation Anchor
    `<div style="position:absolute;left:${(anchor.x - anchor.size / 2).toFixed(2)}mm;top:${(anchor.y - anchor.size / 2).toFixed(2)}mm;width:${anchor.size}mm;height:${anchor.size}mm;background:#000000;"></div>` +
    // Title Header
    `<div style="position:absolute;left:26mm;top:1mm;width:132mm;text-align:center;">` +
    `<div style="font-size:13pt;font-weight:800;color:#0f172a;line-height:1.25;">กระดาษคำตอบ OMR กิจกรรมตอบปัญหาธรรมะ (${layout.questionCount} ข้อ)</div>` +
    `<div style="font-size:9pt;font-weight:700;color:#334155;margin-top:0.5mm;">${escapeOmrHtml(opts.eventTitle)}</div>` +
    `<div style="font-size:8.5pt;color:#475569;">ระดับชั้น: <strong>${escapeOmrHtml(opts.level)}</strong> • ข้อละ <strong>${opts.pointsPerQuestion}</strong> คะแนน (เต็ม ${maxTotal} คะแนน)</div>` +
    `</div>` +
    // Team Info Box
    `<div style="position:absolute;left:14mm;top:17.5mm;width:${schoolBoxWidthMm}mm;height:25mm;border:0.35mm solid #94a3b8;border-radius:2mm;padding:2mm 3mm;box-sizing:border-box;font-size:9pt;line-height:1.55;color:#0f172a;display:flex;flex-direction:column;justify-content:center;">` +
    `<div><strong>โรงเรียน:</strong> ${opts.schoolName ? escapeOmrHtml(opts.schoolName) : '................................................................................................'}</div>` +
    `<div><strong>ผู้เข้าแข่งขัน:</strong> ${opts.studentsLine ? escapeOmrHtml(opts.studentsLine) : '..............................................................................................'}</div>` +
    `<div style="font-size:8pt;color:#475569;margin-top:0.5mm;">คำชี้แจง: ระบาย/ฝนทึบในวงกลมด้วยปากกาสีเข้มหรือดินสอ 2B (ห้ามขีดทับจุดมาร์ก 4 มุม)</div>` +
    `</div>` +
    // Optional Team QR Code
    (opts.teamQrDataUrl
      ? `<div style="position:absolute;left:${qrBox.x}mm;top:${qrBox.y}mm;width:${qrBox.size}mm;height:${qrBox.size}mm;border:0.3mm solid #cbd5e1;padding:1mm;box-sizing:border-box;background:#ffffff;display:flex;align-items:center;justify-content:center;"><img src="${escapeOmrHtml(opts.teamQrDataUrl)}" style="width:100%;height:100%;object-fit:contain;" alt="Team QR" /></div>`
      : '') +
    // Answer Bubbles
    columnsHtml +
    // Footer inside safe middle-bottom gap between bottom corner markers
    `<div style="position:absolute;left:16mm;bottom:1.5mm;width:152mm;display:flex;justify-content:space-between;align-items:center;font-size:8.5pt;color:#334155;border-top:0.3mm dashed #cbd5e1;padding-top:1.5mm;">` +
    `<span>คะแนนที่ได้: .................. / ${maxTotal} คะแนน</span>` +
    `<span>ลงชื่อผู้ตรวจ: ..............................................</span>` +
    `</div>` +
    `</div>` +
    `</div>`
  );
}

export function parseDharmaTeamQrPayload(rawText: string): string | null {
  const txt = String(rawText || '').trim();
  if (!txt) return null;
  if (txt.startsWith('DHARMA_TEAM:')) {
    return txt.slice('DHARMA_TEAM:'.length).trim() || null;
  }
  if (txt.startsWith('TEAM:')) {
    return txt.slice('TEAM:'.length).trim() || null;
  }
  if (/^MAKHA70:REG:/i.test(txt)) {
    return txt.slice('MAKHA70:REG:'.length).trim() || null;
  }
  const fromCheckin = parseTeamQrPayload(txt);
  if (fromCheckin && fromCheckin !== txt) {
    return fromCheckin;
  }
  try {
    const parsed = JSON.parse(txt);
    if (parsed && typeof parsed.regId === 'string') return parsed.regId.trim() || null;
  } catch {
    // ignore
  }
  return null;
}

function decodeTeamQrFromHighResPatch(
  srcData: Uint8ClampedArray,
  w: number,
  h: number,
  H: number[],
  qrBoxMm: { uMin: number; vMin: number; uMax: number; vMax: number }
): string | null {
  const patchSize = 240;
  const buf = new Uint8ClampedArray(patchSize * patchSize * 4);
  const grayBuf = new Uint8ClampedArray(patchSize * patchSize);
  let minLum = 255;
  let maxLum = 0;

  const uSpan = qrBoxMm.uMax - qrBoxMm.uMin;
  const vSpan = qrBoxMm.vMax - qrBoxMm.vMin;

  for (let y = 0; y < patchSize; y += 1) {
    const v = qrBoxMm.vMin + (y / (patchSize - 1)) * vSpan;
    for (let x = 0; x < patchSize; x += 1) {
      const u = qrBoxMm.uMin + (x / (patchSize - 1)) * uSpan;
      const pt = projectPoint(H, u, v);
      const dOff = (y * patchSize + x) * 4;
      if (pt.x >= 0 && pt.x < w - 1 && pt.y >= 0 && pt.y < h - 1) {
        const x0 = Math.floor(pt.x);
        const y0 = Math.floor(pt.y);
        const fx = pt.x - x0;
        const fy = pt.y - y0;
        const i00 = (y0 * w + x0) * 4;
        const i10 = i00 + 4;
        const i01 = i00 + w * 4;
        const i11 = i01 + 4;
        const w00 = (1 - fx) * (1 - fy);
        const w10 = fx * (1 - fy);
        const w01 = (1 - fx) * fy;
        const w11 = fx * fy;
        const r = Math.round(srcData[i00] * w00 + srcData[i10] * w10 + srcData[i01] * w01 + srcData[i11] * w11);
        const g = Math.round(srcData[i00 + 1] * w00 + srcData[i10 + 1] * w10 + srcData[i01 + 1] * w01 + srcData[i11 + 1] * w11);
        const b = Math.round(srcData[i00 + 2] * w00 + srcData[i10 + 2] * w10 + srcData[i01 + 2] * w01 + srcData[i11 + 2] * w11);
        buf[dOff] = r;
        buf[dOff + 1] = g;
        buf[dOff + 2] = b;
        buf[dOff + 3] = 255;
        const lum = (r * 77 + g * 150 + b * 29) >> 8;
        grayBuf[y * patchSize + x] = lum;
        if (lum < minLum) minLum = lum;
        if (lum > maxLum) maxLum = lum;
      } else {
        buf[dOff] = 255;
        buf[dOff + 1] = 255;
        buf[dOff + 2] = 255;
        buf[dOff + 3] = 255;
        grayBuf[y * patchSize + x] = 255;
      }
    }
  }

  const directRes = jsQR(buf, patchSize, patchSize, { inversionAttempts: 'attemptBoth' });
  if (directRes?.data) {
    const parsed = parseDharmaTeamQrPayload(directRes.data);
    if (parsed) return parsed;
  }

  const range = maxLum - minLum;
  if (range > 25) {
    const stretched = new Uint8ClampedArray(patchSize * patchSize * 4);
    for (let i = 0; i < patchSize * patchSize; i += 1) {
      const v = Math.max(0, Math.min(255, Math.round(((grayBuf[i] - minLum) * 255) / range)));
      const off = i * 4;
      stretched[off] = v;
      stretched[off + 1] = v;
      stretched[off + 2] = v;
      stretched[off + 3] = 255;
    }
    const stretchedRes = jsQR(stretched, patchSize, patchSize, { inversionAttempts: 'attemptBoth' });
    if (stretchedRes?.data) {
      const parsed = parseDharmaTeamQrPayload(stretchedRes.data);
      if (parsed) return parsed;
    }
  }
  return null;
}

// Compute 3x3 projective homography mapping canonical (0,0),(1,0),(1,1),(0,1) -> quad[0..3]
function solveHomographyUnitToQuad(quad: [OmrPoint, OmrPoint, OmrPoint, OmrPoint]): number[] | null {
  const src: Array<[number, number]> = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1]
  ];
  // 8x8 linear system A * h = b where h = [h00,h01,h02,h10,h11,h12,h20,h21], h22 = 1
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i += 1) {
    const [u, v] = src[i];
    const { x, y } = quad[i];
    A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]);
    b.push(x);
    A.push([0, 0, 0, u, v, 1, -u * y, -v * y]);
    b.push(y);
  }
  const n = 8;
  for (let col = 0; col < n; col += 1) {
    let maxRow = col;
    let maxVal = Math.abs(A[col][col]);
    for (let r = col + 1; r < n; r += 1) {
      const av = Math.abs(A[r][col]);
      if (av > maxVal) {
        maxVal = av;
        maxRow = r;
      }
    }
    if (maxVal < 1e-8) return null;
    if (maxRow !== col) {
      const tmp = A[col];
      A[col] = A[maxRow];
      A[maxRow] = tmp;
      const tb = b[col];
      b[col] = b[maxRow];
      b[maxRow] = tb;
    }
    const pivot = A[col][col];
    for (let c = col; c < n; c += 1) A[col][c] /= pivot;
    b[col] /= pivot;
    for (let r = 0; r < n; r += 1) {
      if (r === col) continue;
      const factor = A[r][col];
      if (factor === 0) continue;
      for (let c = col; c < n; c += 1) A[r][c] -= factor * A[col][c];
      b[r] -= factor * b[col];
    }
  }
  return [b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], 1];
}

function projectPoint(H: number[], u: number, v: number): OmrPoint {
  const denom = H[6] * u + H[7] * v + H[8];
  const d = Math.abs(denom) < 1e-6 ? 1e-6 : denom;
  return {
    x: (H[0] * u + H[1] * v + H[2]) / d,
    y: (H[3] * u + H[4] * v + H[5]) / d
  };
}

interface FinderCandidate {
  x: number;
  y: number;
  moduleSize: number;
  hits: number;
}

function buildGrayAndIntegral(rgba: Uint8ClampedArray, w: number, h: number) {
  const len = w * h;
  const gray = new Uint8Array(len);
  const integral = new Int32Array((w + 1) * (h + 1));
  const stride = w + 1;
  for (let y = 0; y < h; y += 1) {
    let rowSum = 0;
    const rowOff = y * w;
    const intOff = (y + 1) * stride;
    const prevOff = y * stride;
    for (let x = 0; x < w; x += 1) {
      const p = (rowOff + x) * 4;
      const g = (rgba[p] * 77 + rgba[p + 1] * 150 + rgba[p + 2] * 29) >> 8;
      gray[rowOff + x] = g;
      rowSum += g;
      integral[intOff + x + 1] = integral[prevOff + x + 1] + rowSum;
    }
  }
  return { gray, integral };
}

function sampleLocalMean(integral: Int32Array, w: number, h: number, x: number, y: number, r: number): number {
  const x0 = Math.max(0, x - r);
  const y0 = Math.max(0, y - r);
  const x1 = Math.min(w - 1, x + r);
  const y1 = Math.min(h - 1, y + r);
  const stride = w + 1;
  const sum =
    integral[(y1 + 1) * stride + (x1 + 1)] -
    integral[y0 * stride + (x1 + 1)] -
    integral[(y1 + 1) * stride + x0] +
    integral[y0 * stride + x0];
  const area = (x1 - x0 + 1) * (y1 - y0 + 1);
  return sum / Math.max(1, area);
}

function buildAdaptiveBinary(gray: Uint8Array, integral: Int32Array, w: number, h: number, ratioFactor: number): Uint8Array {
  const bin = new Uint8Array(w * h);
  const rad = Math.max(10, Math.round(Math.min(w, h) * 0.036));
  const stride = w + 1;
  for (let y = 0; y < h; y += 1) {
    const y0 = Math.max(0, y - rad);
    const y1 = Math.min(h - 1, y + rad);
    const rH = y1 - y0 + 1;
    const y0Off = y0 * stride;
    const y1Off = (y1 + 1) * stride;
    const rowOff = y * w;
    for (let x = 0; x < w; x += 1) {
      const x0 = Math.max(0, x - rad);
      const x1 = Math.min(w - 1, x + rad);
      const area = (x1 - x0 + 1) * rH;
      const sum = integral[y1Off + x1 + 1] - integral[y0Off + x1 + 1] - integral[y1Off + x0] + integral[y0Off + x0];
      const thresh = (sum / area) * ratioFactor;
      if (gray[rowOff + x] < thresh && gray[rowOff + x] < 215) {
        bin[rowOff + x] = 1;
      }
    }
  }
  return bin;
}

function checkFinderRatio(runs: [number, number, number, number, number], minMod: number, maxMod: number): number | null {
  const total = runs[0] + runs[1] + runs[2] + runs[3] + runs[4];
  const mod = total / 7;
  if (mod < minMod || mod > maxMod) return null;
  const maxVar = mod * 0.65;
  if (
    Math.abs(runs[0] - mod) > maxVar ||
    Math.abs(runs[1] - mod) > maxVar ||
    Math.abs(runs[3] - mod) > maxVar ||
    Math.abs(runs[4] - mod) > maxVar ||
    Math.abs(runs[2] - 3 * mod) > 3 * maxVar * 0.85
  ) {
    return null;
  }
  return mod;
}

function crossCheckVertical(bin: Uint8Array, w: number, h: number, cx: number, startY: number, origMod: number): { cy: number; mod: number } | null {
  const x = Math.round(cx);
  if (x < 0 || x >= w) return null;
  const maxRun = Math.ceil(origMod * 5);
  let y = Math.round(startY);
  if (y < 0 || y >= h || bin[y * w + x] !== 1) return null;

  let upB = 0;
  while (y >= 0 && bin[y * w + x] === 1 && upB <= maxRun) {
    upB += 1;
    y -= 1;
  }
  let upW = 0;
  while (y >= 0 && bin[y * w + x] === 0 && upW <= maxRun) {
    upW += 1;
    y -= 1;
  }
  let upB2 = 0;
  while (y >= 0 && bin[y * w + x] === 1 && upB2 <= maxRun) {
    upB2 += 1;
    y -= 1;
  }
  if (upB2 === 0 || upW === 0) return null;

  y = Math.round(startY) + 1;
  let dnB = 0;
  while (y < h && bin[y * w + x] === 1 && dnB <= maxRun) {
    dnB += 1;
    y += 1;
  }
  let dnW = 0;
  while (y < h && bin[y * w + x] === 0 && dnW <= maxRun) {
    dnW += 1;
    y += 1;
  }
  let dnB2 = 0;
  while (y < h && bin[y * w + x] === 1 && dnB2 <= maxRun) {
    dnB2 += 1;
    y += 1;
  }
  if (dnB2 === 0 || dnW === 0) return null;

  const centerRun = upB + dnB;
  const runs: [number, number, number, number, number] = [upB2, upW, centerRun, dnW, dnB2];
  const mod = checkFinderRatio(runs, origMod * 0.55, origMod * 1.65);
  if (!mod) return null;
  const cy = Math.round(startY) + dnB + 0.5 - centerRun / 2;
  return { cy, mod };
}

function detectFinderCandidates(bin: Uint8Array, w: number, h: number): FinderCandidate[] {
  const minMod = Math.max(1.4, Math.min(w, h) * 0.0022);
  const maxMod = Math.min(w, h) * 0.055;
  const clusters: FinderCandidate[] = [];
  const rowStep = w > 700 ? 2 : 1;

  for (let y = 2; y < h - 2; y += rowStep) {
    const rowOff = y * w;
    const stateCounts: [number, number, number, number, number] = [0, 0, 0, 0, 0];
    let curState = 0; // 0:B, 1:W, 2:B, 3:W, 4:B

    for (let x = 0; x < w; x += 1) {
      const isBlack = bin[rowOff + x] === 1;
      if (isBlack) {
        if ((curState & 1) === 1) curState += 1;
        stateCounts[curState] += 1;
      } else {
        if (curState === 0 && stateCounts[0] === 0) {
          continue;
        }
        if ((curState & 1) === 0) {
          if (curState === 4) {
            const mod = checkFinderRatio(stateCounts, minMod, maxMod);
            if (mod !== null) {
              const cx = x - stateCounts[4] - stateCounts[3] - stateCounts[2] / 2;
              const vCheck = crossCheckVertical(bin, w, h, cx, y, mod);
              if (vCheck) {
                const avgMod = (mod + vCheck.mod) / 2;
                let merged = false;
                const mergeDist = Math.max(12, avgMod * 5);
                for (let i = 0; i < clusters.length; i += 1) {
                  const cl = clusters[i];
                  if (Math.hypot(cl.x - cx, cl.y - vCheck.cy) <= mergeDist) {
                    const n = cl.hits;
                    cl.x = (cl.x * n + cx) / (n + 1);
                    cl.y = (cl.y * n + vCheck.cy) / (n + 1);
                    cl.moduleSize = (cl.moduleSize * n + avgMod) / (n + 1);
                    cl.hits = n + 1;
                    merged = true;
                    break;
                  }
                }
                if (!merged) {
                  clusters.push({ x: cx, y: vCheck.cy, moduleSize: avgMod, hits: 1 });
                }
              }
            }
            stateCounts[0] = stateCounts[2];
            stateCounts[1] = stateCounts[3];
            stateCounts[2] = stateCounts[4];
            stateCounts[3] = 1;
            stateCounts[4] = 0;
            curState = 3;
          } else {
            curState += 1;
            stateCounts[curState] += 1;
          }
        } else {
          stateCounts[curState] += 1;
        }
      }
    }
  }

  return clusters.filter((c) => c.hits >= 2).sort((a, b) => b.hits - a.hits);
}

function orderQuadClockwise(pts: [OmrPoint, OmrPoint, OmrPoint, OmrPoint]): [OmrPoint, OmrPoint, OmrPoint, OmrPoint] {
  const cx = (pts[0].x + pts[1].x + pts[2].x + pts[3].x) / 4;
  const cy = (pts[0].y + pts[1].y + pts[2].y + pts[3].y) / 4;
  const sorted = pts.slice().sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  return [sorted[0], sorted[1], sorted[2], sorted[3]];
}

function crossZ(a: OmrPoint, b: OmrPoint, c: OmrPoint): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function quadArea(q: [OmrPoint, OmrPoint, OmrPoint, OmrPoint]): number {
  return Math.abs(crossZ(q[0], q[1], q[2]) + crossZ(q[0], q[2], q[3])) / 2;
}

function isConvexQuad(q: [OmrPoint, OmrPoint, OmrPoint, OmrPoint]): boolean {
  let sign = 0;
  for (let i = 0; i < 4; i += 1) {
    const z = crossZ(q[i], q[(i + 1) % 4], q[(i + 2) % 4]);
    if (Math.abs(z) < 1e-3) return false;
    const s = z > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (sign !== s) return false;
  }
  return true;
}

function orientQuadUpright(
  quad: [OmrPoint, OmrPoint, OmrPoint, OmrPoint],
  gray: Uint8Array,
  integral: Int32Array,
  w: number,
  h: number,
  layout: DharmaOmrLayoutSpec
): [OmrPoint, OmrPoint, OmrPoint, OmrPoint] {
  const targetRatio = layout.spanXMm / layout.spanYMm; // ~0.6844
  let bestQuad = quad;
  let bestScore = -Infinity;

  for (let rot = 0; rot < 4; rot += 1) {
    const candidate: [OmrPoint, OmrPoint, OmrPoint, OmrPoint] = [
      quad[rot % 4],
      quad[(rot + 1) % 4],
      quad[(rot + 2) % 4],
      quad[(rot + 3) % 4]
    ];
    const topW = Math.hypot(candidate[1].x - candidate[0].x, candidate[1].y - candidate[0].y);
    const botW = Math.hypot(candidate[2].x - candidate[3].x, candidate[2].y - candidate[3].y);
    const leftH = Math.hypot(candidate[3].x - candidate[0].x, candidate[3].y - candidate[0].y);
    const rightH = Math.hypot(candidate[2].x - candidate[1].x, candidate[2].y - candidate[1].y);
    const avgW = (topW + botW) / 2;
    const avgH = (leftH + rightH) / 2;
    const aspect = avgW / Math.max(1, avgH);
    const aspectScore = 1 - Math.abs(aspect - targetRatio);

    const H = solveHomographyUnitToQuad(candidate);
    if (!H) continue;

    // Sample TL orientation anchor vs opposite BR empty spot
    const pAnchor = projectPoint(H, layout.orientationAnchorMm.u, layout.orientationAnchorMm.v);
    const pOpposite = projectPoint(H, 1 - layout.orientationAnchorMm.u, 1 - layout.orientationAnchorMm.v);
    const samplePatchDarkness = (pt: OmrPoint) => {
      const px = Math.round(pt.x);
      const py = Math.round(pt.y);
      if (px < 3 || py < 3 || px >= w - 3 || py >= h - 3) return 0;
      const localMean = sampleLocalMean(integral, w, h, px, py, 20);
      let dark = 0;
      let total = 0;
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          total += 1;
          if (gray[(py + dy) * w + (px + dx)] < localMean * 0.78) dark += 1;
        }
      }
      return dark / total;
    };

    const anchorDark = samplePatchDarkness(pAnchor);
    const oppDark = samplePatchDarkness(pOpposite);
    const anchorScore = anchorDark - oppDark;
    const totalScore = aspectScore * 2.2 + anchorScore * 1.5;

    if (totalScore > bestScore) {
      bestScore = totalScore;
      bestQuad = candidate;
    }
  }
  return bestQuad;
}

function selectBestFourCorners(
  candidates: FinderCandidate[],
  w: number,
  h: number,
  layout: DharmaOmrLayoutSpec,
  gray: Uint8Array,
  integral: Int32Array
): [OmrPoint, OmrPoint, OmrPoint, OmrPoint] | null {
  if (candidates.length < 4) return null;
  const pool = candidates.slice(0, Math.min(candidates.length, 14));
  const imgArea = w * h;
  const targetRatio = layout.spanXMm / layout.spanYMm;

  let bestQuad: [OmrPoint, OmrPoint, OmrPoint, OmrPoint] | null = null;
  let bestScore = -1;

  for (let i = 0; i < pool.length; i += 1) {
    for (let j = i + 1; j < pool.length; j += 1) {
      for (let k = j + 1; k < pool.length; k += 1) {
        for (let l = k + 1; l < pool.length; l += 1) {
          const ordered = orderQuadClockwise([
            { x: pool[i].x, y: pool[i].y },
            { x: pool[j].x, y: pool[j].y },
            { x: pool[k].x, y: pool[k].y },
            { x: pool[l].x, y: pool[l].y }
          ]);
          if (!isConvexQuad(ordered)) continue;
          const area = quadArea(ordered);
          if (area < imgArea * 0.1) continue;

          const e0 = Math.hypot(ordered[1].x - ordered[0].x, ordered[1].y - ordered[0].y);
          const e1 = Math.hypot(ordered[2].x - ordered[1].x, ordered[2].y - ordered[1].y);
          const e2 = Math.hypot(ordered[3].x - ordered[2].x, ordered[3].y - ordered[2].y);
          const e3 = Math.hypot(ordered[0].x - ordered[3].x, ordered[0].y - ordered[3].y);
          const wAvg = (e0 + e2) / 2;
          const hAvg = (e1 + e3) / 2;
          const ratio = Math.min(wAvg, hAvg) / Math.max(1, Math.max(wAvg, hAvg));
          if (Math.abs(ratio - targetRatio) > 0.25) continue;

          const mods = [pool[i].moduleSize, pool[j].moduleSize, pool[k].moduleSize, pool[l].moduleSize];
          const maxMod = Math.max(...mods);
          const minMod = Math.min(...mods);
          if (maxMod > minMod * 2.2) continue;

          const modUniformity = minMod / Math.max(0.1, maxMod);
          const ratioFit = 1 - Math.abs(ratio - targetRatio) * 2;
          const score = area * modUniformity * Math.max(0.2, ratioFit);
          if (score > bestScore) {
            bestScore = score;
            bestQuad = ordered;
          }
        }
      }
    }
  }

  if (!bestQuad) return null;
  return orientQuadUpright(bestQuad, gray, integral, w, h, layout);
}

export function detectDharmaOmrCornersQuick(sourceCanvas: HTMLCanvasElement, questionCount: number): [OmrPoint, OmrPoint, OmrPoint, OmrPoint] | null {
  const ctx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  if (w < 40 || h < 40) return null;
  const imgData = ctx.getImageData(0, 0, w, h);
  const { gray, integral } = buildGrayAndIntegral(imgData.data, w, h);
  const layout = getDharmaOmrLayout(questionCount);
  const bin = buildAdaptiveBinary(gray, integral, w, h, 0.8);
  const cands = detectFinderCandidates(bin, w, h);
  return selectBestFourCorners(cands, w, h, layout, gray, integral);
}

export function scanDharmaOmrCanvas(
  sourceCanvas: HTMLCanvasElement,
  questionCount: number,
  manualCorners?: [OmrPoint, OmrPoint, OmrPoint, OmrPoint] | null
): OmrScanResult {
  const ctx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const layout = getDharmaOmrLayout(questionCount);

  if (!ctx || w < 60 || h < 60) {
    return {
      ok: false,
      message: 'ขนาดภาพไม่ถูกต้อง',
      corners: null,
      sourceWidth: w,
      sourceHeight: h,
      answers: Array.from({ length: layout.questionCount }, () => ''),
      questions: [],
      flaggedIndices: [],
      answeredCount: 0,
      detectedTeamId: null,
      warpedPreviewDataUrl: null
    };
  }

  const imgData = ctx.getImageData(0, 0, w, h);
  const { gray, integral } = buildGrayAndIntegral(imgData.data, w, h);

  let corners: [OmrPoint, OmrPoint, OmrPoint, OmrPoint] | null = manualCorners || null;
  if (!corners) {
    for (const factor of [0.8, 0.85, 0.75]) {
      const bin = buildAdaptiveBinary(gray, integral, w, h, factor);
      const cands = detectFinderCandidates(bin, w, h);
      corners = selectBestFourCorners(cands, w, h, layout, gray, integral);
      if (corners) break;
    }
  }

  if (!corners) {
    let fallbackQrId: string | null = null;
    const rawQr = jsQR(imgData.data, w, h, { inversionAttempts: 'attemptBoth' });
    if (rawQr?.data) {
      fallbackQrId = parseDharmaTeamQrPayload(rawQr.data);
    }
    return {
      ok: false,
      message: 'ไม่พบจุดมาร์ก 4 มุมครบทั้ง 4 จุด กรุณาจัดกระดาษให้อยู่ในกรอบแสงสว่างเพียงพอ หรือปรับมุมทั้ง 4 จุดด้วยตนเอง',
      corners: null,
      sourceWidth: w,
      sourceHeight: h,
      answers: Array.from({ length: layout.questionCount }, () => ''),
      questions: [],
      flaggedIndices: [],
      answeredCount: 0,
      detectedTeamId: fallbackQrId,
      warpedPreviewDataUrl: null
    };
  }

  const H = solveHomographyUnitToQuad(corners);
  if (!H) {
    return {
      ok: false,
      message: 'ไม่สามารถคำนวณระนาบกระดาษคำตอบจากจุดมาร์ก 4 มุมได้',
      corners,
      sourceWidth: w,
      sourceHeight: h,
      answers: Array.from({ length: layout.questionCount }, () => ''),
      questions: [],
      flaggedIndices: [],
      answeredCount: 0,
      detectedTeamId: null,
      warpedPreviewDataUrl: null
    };
  }

  // Group bubbles by questionIndex
  const bubblesByQ: DharmaOmrBubbleSlot[][] = Array.from({ length: layout.questionCount }, () => []);
  for (const b of layout.bubbles) {
    bubblesByQ[b.questionIndex].push(b);
  }

  const answers: DharmaOmrChoiceCode[] = [];
  const questions: OmrQuestionReading[] = [];
  const flaggedIndices: number[] = [];
  let answeredCount = 0;

  // Compute local paper luminance at a normalized (u, v) via nearby white-space samples
  const sampleGrayAt = (u: number, v: number): number => {
    const pt = projectPoint(H, u, v);
    const x = Math.max(0, Math.min(w - 1, Math.round(pt.x)));
    const y = Math.max(0, Math.min(h - 1, Math.round(pt.y)));
    return gray[y * w + x];
  };

  for (let q = 0; q < layout.questionCount; q += 1) {
    const slots = bubblesByQ[q];
    if (!slots || slots.length !== 4) {
      answers.push('');
      questions.push({ questionIndex: q, choice: '', status: 'blank', fillScores: [0, 0, 0, 0] });
      continue;
    }

    // Estimate local white paper reference from clear inter-bubble horizontal & vertical gaps
    const vMid = slots[0].v;
    const gapOffsetV = (layout.rowHeightMm * 0.36) / layout.spanYMm;
    const refSamples: number[] = [];
    for (let s = 0; s < 4; s += 1) {
      refSamples.push(sampleGrayAt(slots[s].u, vMid - gapOffsetV));
      refSamples.push(sampleGrayAt(slots[s].u, vMid + gapOffsetV));
      if (s < 3) {
        refSamples.push(sampleGrayAt((slots[s].u + slots[s + 1].u) / 2, vMid));
      }
    }
    refSamples.sort((a, b) => a - b);
    const localPaper = Math.max(85, refSamples[Math.floor(refSamples.length * 0.75)] || 220);

    const fillScores: [number, number, number, number] = [0, 0, 0, 0];
    const ru = (slots[0].rMm * 0.68) / layout.spanXMm;
    const rv = (slots[0].rMm * 0.68) / layout.spanYMm;

    for (let k = 0; k < 4; k += 1) {
      const slot = slots[k];
      let darkCount = 0;
      let normDarkSum = 0;
      let totalSamples = 0;
      const steps = 4; // -4..4 grid inside disk
      for (let sy = -steps; sy <= steps; sy += 1) {
        for (let sx = -steps; sx <= steps; sx += 1) {
          const nx = sx / steps;
          const ny = sy / steps;
          if (nx * nx + ny * ny > 1.0) continue;
          const gVal = sampleGrayAt(slot.u + nx * ru, slot.v + ny * rv);
          totalSamples += 1;
          const diff = localPaper - gVal;
          if (diff > localPaper * 0.2) {
            darkCount += 1;
          }
          const relDark = Math.max(0, Math.min(1, diff / Math.max(40, localPaper * 0.55)));
          normDarkSum += relDark;
        }
      }
      const fillRatio = darkCount / Math.max(1, totalSamples);
      const meanDark = normDarkSum / Math.max(1, totalSamples);
      fillScores[k] = Number((0.65 * fillRatio + 0.35 * meanDark).toFixed(4));
    }

    const ranked = [0, 1, 2, 3]
      .map((idx) => ({ idx, val: fillScores[idx] }))
      .sort((a, b) => b.val - a.val);

    const s1 = ranked[0].val;
    const s2 = ranked[1].val;
    const baseline = (ranked[2].val + ranked[3].val) / 2;
    const delta1 = s1 - baseline;
    const delta2 = s2 - baseline;
    const gap12 = s1 - s2;

    let choice: DharmaOmrChoiceCode = '';
    let status: OmrQuestionStatus = 'blank';

    if (delta1 < 0.11 && s1 < 0.52) {
      choice = '';
      status = 'blank';
    } else if (
      (s2 >= 0.45 && baseline >= 0.42) ||
      (delta2 >= 0.14 && s2 >= 0.32 && gap12 < 0.14)
    ) {
      choice = gap12 >= 0.06 && baseline < 0.42 ? CHOICE_CODES[ranked[0].idx] : '';
      status = 'ambiguous';
      flaggedIndices.push(q);
    } else if (delta1 < 0.2 || gap12 < 0.11) {
      choice = CHOICE_CODES[ranked[0].idx];
      status = 'uncertain';
      flaggedIndices.push(q);
    } else {
      choice = CHOICE_CODES[ranked[0].idx];
      status = 'ok';
    }

    if (choice) answeredCount += 1;
    answers.push(choice);
    questions.push({ questionIndex: q, choice, status, fillScores });
  }

  // Render warped preview canvas & inspect optional Team QR code
  const outW = 540;
  const outH = 776;
  const padU = 0.04;
  const padV = 0.03;
  const warpCanvas = document.createElement('canvas');
  warpCanvas.width = outW;
  warpCanvas.height = outH;
  const wCtx = warpCanvas.getContext('2d', { willReadFrequently: true });
  let detectedTeamId: string | null = null;
  let warpedPreviewDataUrl: string | null = null;

  if (wCtx) {
    const outImg = wCtx.createImageData(outW, outH);
    const srcData = imgData.data;
    const dst = outImg.data;
    for (let y = 0; y < outH; y += 1) {
      const v = -padV + (y / (outH - 1)) * (1 + 2 * padV);
      for (let x = 0; x < outW; x += 1) {
        const u = -padU + (x / (outW - 1)) * (1 + 2 * padU);
        const pt = projectPoint(H, u, v);
        const sx = Math.round(pt.x);
        const sy = Math.round(pt.y);
        const dOff = (y * outW + x) * 4;
        if (sx >= 0 && sx < w && sy >= 0 && sy < h) {
          const sOff = (sy * w + sx) * 4;
          dst[dOff] = srcData[sOff];
          dst[dOff + 1] = srcData[sOff + 1];
          dst[dOff + 2] = srcData[sOff + 2];
          dst[dOff + 3] = 255;
        } else {
          dst[dOff] = 241;
          dst[dOff + 1] = 245;
          dst[dOff + 2] = 249;
          dst[dOff + 3] = 255;
        }
      }
    }
    wCtx.putImageData(outImg, 0, 0);

    // Check QR region in warped image
    const uvToWarp = (u: number, v: number) => ({
      x: ((u + padU) / (1 + 2 * padU)) * (outW - 1),
      y: ((v + padV) / (1 + 2 * padV)) * (outH - 1)
    });
    const qrTL = uvToWarp(layout.qrBoxMm.uMin, layout.qrBoxMm.vMin);
    const qrBR = uvToWarp(layout.qrBoxMm.uMax, layout.qrBoxMm.vMax);
    const qx = Math.max(0, Math.floor(qrTL.x));
    const qy = Math.max(0, Math.floor(qrTL.y));
    const qw = Math.min(outW - qx, Math.ceil(qrBR.x - qx));
    const qh = Math.min(outH - qy, Math.ceil(qrBR.y - qy));
    if (qw > 24 && qh > 24) {
      const qrImg = wCtx.getImageData(qx, qy, qw, qh);
      const qrRes = jsQR(qrImg.data, qw, qh, { inversionAttempts: 'attemptBoth' });
      if (qrRes?.data) {
        detectedTeamId = parseDharmaTeamQrPayload(qrRes.data);
      }
    }
    if (!detectedTeamId) {
      detectedTeamId = decodeTeamQrFromHighResPatch(srcData, w, h, H, layout.qrBoxMm);
    }
    if (!detectedTeamId) {
      const rawQr = jsQR(srcData, w, h, { inversionAttempts: 'attemptBoth' });
      if (rawQr?.data) {
        detectedTeamId = parseDharmaTeamQrPayload(rawQr.data);
      }
    }

    // Draw visual verification overlay circles on the warped preview
    const pxRadius = Math.max(4, (layout.bubbleRadiusMm / layout.spanXMm) * (outW / (1 + 2 * padU)));
    for (let q = 0; q < layout.questionCount; q += 1) {
      const qRead = questions[q];
      const slots = bubblesByQ[q];
      if (!qRead || !slots) continue;
      for (const s of slots) {
        const pt = uvToWarp(s.u, s.v);
        if (qRead.choice === s.choiceCode) {
          wCtx.beginPath();
          wCtx.arc(pt.x, pt.y, pxRadius + 1.5, 0, Math.PI * 2);
          wCtx.lineWidth = 2.2;
          wCtx.strokeStyle = qRead.status === 'ok' ? '#059669' : '#d97706';
          wCtx.stroke();
        } else if (qRead.status === 'ambiguous' && qRead.fillScores[s.choiceIndex] > 0.2) {
          wCtx.beginPath();
          wCtx.arc(pt.x, pt.y, pxRadius + 1.5, 0, Math.PI * 2);
          wCtx.lineWidth = 1.8;
          wCtx.strokeStyle = '#e11d48';
          wCtx.stroke();
        }
      }
    }

    warpedPreviewDataUrl = warpCanvas.toDataURL('image/jpeg', 0.86);
  }

  return {
    ok: true,
    message:
      flaggedIndices.length > 0
        ? `อ่านคำตอบได้ ${answeredCount}/${layout.questionCount} ข้อ (พบ ${flaggedIndices.length} ข้อที่ควรตรวจสอบซ้ำ)`
        : `อ่านคำตอบครบสมบูรณ์ ${answeredCount}/${layout.questionCount} ข้อ`,
    corners,
    sourceWidth: w,
    sourceHeight: h,
    answers,
    questions,
    flaggedIndices,
    answeredCount,
    detectedTeamId,
    warpedPreviewDataUrl
  };
}
