(function (global) {
  'use strict';

  const CHOICE_CODES = ['A', 'B', 'C', 'D'];
  const CORNER_NAMES = ['บนซ้าย (TL)', 'บนขวา (TR)', 'ล่างขวา (BR)', 'ล่างซ้าย (BL)'];

  function escHtml(v) {
    return String(v === undefined || v === null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getLayout(questionCountInput) {
    const questionCount = Math.max(1, Math.min(100, Math.round(Number(questionCountInput) || 50)));
    const frameWidthMm = 184;
    const frameHeightMm = 264;
    const markerSizeMm = 10.5;
    const halfM = markerSizeMm / 2;
    const tl = { x: halfM, y: halfM };
    const tr = { x: frameWidthMm - halfM, y: halfM };
    const br = { x: frameWidthMm - halfM, y: frameHeightMm - halfM };
    const bl = { x: halfM, y: frameHeightMm - halfM };
    const spanXMm = tr.x - tl.x;
    const spanYMm = bl.y - tl.y;

    const anchorSize = 4.5;
    const anchorX = 19.13;
    const anchorY = halfM;
    const orientationAnchorMm = {
      x: anchorX,
      y: anchorY,
      size: anchorSize,
      u: (anchorX - tl.x) / spanXMm,
      v: (anchorY - tl.y) / spanYMm,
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
      vMax: (qrY + qrSize + 3 - tl.y) / spanYMm,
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

    const columns = [];
    const bubbles = [];

    for (let c = 0; c < cols; c += 1) {
      const colXMm = zoneLeftMm + c * (colWidthMm + colGapMm);
      const bubbleAreaXMm = colXMm + numWidthMm + 1;
      const bubbleAreaWMm = colWidthMm - numWidthMm - 2;
      const startQ = c * rowsPerCol;
      const endQ = Math.min(questionCount, startQ + rowsPerCol);
      if (startQ >= questionCount) break;

      columns.push({
        colIndex: c,
        colXMm: colXMm,
        colWidthMm: colWidthMm,
        numWidthMm: numWidthMm,
        bubbleAreaXMm: bubbleAreaXMm,
        bubbleAreaWMm: bubbleAreaWMm,
        startQ: startQ,
        endQ: endQ,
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
            xMm: xMm,
            yMm: yMm,
            rMm: bubbleRadiusMm,
            u: (xMm - tl.x) / spanXMm,
            v: (yMm - tl.y) / spanYMm,
          });
        }
      }
    }

    return {
      frameWidthMm: frameWidthMm,
      frameHeightMm: frameHeightMm,
      markerSizeMm: markerSizeMm,
      markerCentersMm: { tl: tl, tr: tr, br: br, bl: bl },
      spanXMm: spanXMm,
      spanYMm: spanYMm,
      orientationAnchorMm: orientationAnchorMm,
      qrBoxMm: qrBoxMm,
      questionCount: questionCount,
      cols: cols,
      rowsPerCol: rowsPerCol,
      zoneTopMm: zoneTopMm,
      rowsTopMm: rowsTopMm,
      rowHeightMm: rowHeightMm,
      bubbleRadiusMm: bubbleRadiusMm,
      columns: columns,
      bubbles: bubbles,
    };
  }

  function buildMarkerSvg() {
    return (
      '<svg viewBox="0 0 70 70" width="100%" height="100%" style="display:block;shape-rendering:crispEdges;">' +
      '<rect x="0" y="0" width="70" height="70" fill="#000000"/>' +
      '<rect x="10" y="10" width="50" height="50" fill="#ffffff"/>' +
      '<rect x="20" y="20" width="30" height="30" fill="#000000"/>' +
      '</svg>'
    );
  }

  function buildPrintableHtml(opts) {
    const layout = getLayout(opts.questionCount);
    const labels = opts.choiceStyle === 'num'
      ? { A: '1', B: '2', C: '3', D: '4' }
      : { A: 'ก', B: 'ข', C: 'ค', D: 'ง' };
    const markerSvg = buildMarkerSvg();
    const m = layout.markerSizeMm;
    const maxTotal = (layout.questionCount * (Number(opts.pointsPerQuestion) || 2)).toFixed(2);
    const anchor = layout.orientationAnchorMm;
    const qrBox = layout.qrBoxMm;

    const bubblesByQ = [];
    for (let i = 0; i < layout.questionCount; i += 1) bubblesByQ.push([]);
    for (let i = 0; i < layout.bubbles.length; i += 1) {
      bubblesByQ[layout.bubbles[i].questionIndex].push(layout.bubbles[i]);
    }

    const columnsHtml = layout.columns.map(function (col) {
      const headerHtml =
        '<div style="position:absolute;left:' + col.colXMm.toFixed(2) + 'mm;top:' + layout.zoneTopMm.toFixed(2) + 'mm;width:' + col.colWidthMm.toFixed(2) + 'mm;height:6mm;background:#f1f5f9;border:0.35mm solid #94a3b8;box-sizing:border-box;display:flex;align-items:center;font-size:8.5pt;font-weight:700;color:#0f172a;">' +
        '<span style="width:' + col.numWidthMm.toFixed(2) + 'mm;text-align:center;">ข้อ</span>' +
        '<div style="flex:1;display:grid;grid-template-columns:repeat(4,1fr);text-align:center;">' +
        '<span>' + escHtml(labels.A) + '</span><span>' + escHtml(labels.B) + '</span><span>' + escHtml(labels.C) + '</span><span>' + escHtml(labels.D) + '</span>' +
        '</div></div>';

      const rowBands = [];
      const bubbleEls = [];

      for (let q = col.startQ; q < col.endQ; q += 1) {
        const slots = bubblesByQ[q];
        if (!slots || slots.length === 0) continue;
        const yCenter = slots[0].yMm;
        const rowTop = yCenter - layout.rowHeightMm / 2;
        const bg = q % 2 === 1 ? '#f8fafc' : '#ffffff';
        rowBands.push(
          '<div style="position:absolute;left:' + col.colXMm.toFixed(2) + 'mm;top:' + rowTop.toFixed(2) + 'mm;width:' + col.colWidthMm.toFixed(2) + 'mm;height:' + layout.rowHeightMm.toFixed(2) + 'mm;background:' + bg + ';border-left:0.3mm solid #cbd5e1;border-right:0.3mm solid #cbd5e1;border-bottom:0.25mm solid #cbd5e1;box-sizing:border-box;display:flex;align-items:center;">' +
          '<span style="width:' + col.numWidthMm.toFixed(2) + 'mm;text-align:right;padding-right:1.5mm;box-sizing:border-box;font-size:' + (layout.cols === 4 ? '8.5pt' : '9.5pt') + ';font-weight:700;color:#334155;">' + (q + 1) + '.</span>' +
          '</div>'
        );

        for (let sIdx = 0; sIdx < slots.length; sIdx += 1) {
          const slot = slots[sIdx];
          const d = slot.rMm * 2;
          const leftMm = slot.xMm - slot.rMm;
          const topMm = slot.yMm - slot.rMm;
          bubbleEls.push(
            '<div style="position:absolute;left:' + leftMm.toFixed(2) + 'mm;top:' + topMm.toFixed(2) + 'mm;width:' + d.toFixed(2) + 'mm;height:' + d.toFixed(2) + 'mm;border-radius:9999px;border:0.38mm solid #475569;box-sizing:border-box;display:flex;align-items:center;justify-content:center;font-size:' + (layout.cols === 4 ? '7.5pt' : '8.5pt') + ';font-weight:700;color:#94a3b8;line-height:1;">' +
            escHtml(labels[slot.choiceCode]) +
            '</div>'
          );
        }
      }

      return headerHtml + rowBands.join('') + bubbleEls.join('');
    }).join('');

    const schoolBoxWidthMm = opts.teamQrDataUrl ? 124 : 154;

    return (
      '<div class="page-break" style="width:210mm;height:296mm;min-height:296mm;padding:15mm 13mm;background:#ffffff;box-sizing:border-box;overflow:hidden;-webkit-print-color-adjust:exact;print-color-adjust:exact;">' +
      '<div style="position:relative;width:' + layout.frameWidthMm + 'mm;height:' + layout.frameHeightMm + 'mm;background:#ffffff;box-sizing:border-box;">' +
      '<div style="position:absolute;left:0;top:0;width:' + m + 'mm;height:' + m + 'mm;">' + markerSvg + '</div>' +
      '<div style="position:absolute;right:0;top:0;width:' + m + 'mm;height:' + m + 'mm;">' + markerSvg + '</div>' +
      '<div style="position:absolute;right:0;bottom:0;width:' + m + 'mm;height:' + m + 'mm;">' + markerSvg + '</div>' +
      '<div style="position:absolute;left:0;bottom:0;width:' + m + 'mm;height:' + m + 'mm;">' + markerSvg + '</div>' +
      '<div style="position:absolute;left:' + (anchor.x - anchor.size / 2).toFixed(2) + 'mm;top:' + (anchor.y - anchor.size / 2).toFixed(2) + 'mm;width:' + anchor.size + 'mm;height:' + anchor.size + 'mm;background:#000000;"></div>' +
      '<div style="position:absolute;left:26mm;top:1mm;width:132mm;text-align:center;">' +
      '<div style="font-size:13pt;font-weight:800;color:#0f172a;line-height:1.25;">กระดาษคำตอบ OMR กิจกรรมตอบปัญหาธรรมะ (' + layout.questionCount + ' ข้อ)</div>' +
      '<div style="font-size:9pt;font-weight:700;color:#334155;margin-top:0.5mm;">' + escHtml(opts.eventTitle || '') + '</div>' +
      '<div style="font-size:8.5pt;color:#475569;">ระดับชั้น: <strong>' + escHtml(opts.level || '') + '</strong> • ข้อละ <strong>' + escHtml(opts.pointsPerQuestion) + '</strong> คะแนน (เต็ม ' + maxTotal + ' คะแนน)</div>' +
      '</div>' +
      '<div style="position:absolute;left:14mm;top:17.5mm;width:' + schoolBoxWidthMm + 'mm;height:25mm;border:0.35mm solid #94a3b8;border-radius:2mm;padding:2mm 3mm;box-sizing:border-box;font-size:9pt;line-height:1.55;color:#0f172a;display:flex;flex-direction:column;justify-content:center;">' +
      '<div><strong>โรงเรียน:</strong> ' + (opts.schoolName ? escHtml(opts.schoolName) : '................................................................................................') + '</div>' +
      '<div><strong>ผู้เข้าแข่งขัน:</strong> ' + (opts.studentsLine ? escHtml(opts.studentsLine) : '..............................................................................................') + '</div>' +
      '<div style="font-size:8pt;color:#475569;margin-top:0.5mm;">คำชี้แจง: ระบาย/ฝนทึบในวงกลมด้วยปากกาสีเข้มหรือดินสอ 2B (ห้ามขีดทับจุดมาร์ก 4 มุม)</div>' +
      '</div>' +
      (opts.teamQrDataUrl
        ? '<div style="position:absolute;left:' + qrBox.x + 'mm;top:' + qrBox.y + 'mm;width:' + qrBox.size + 'mm;height:' + qrBox.size + 'mm;border:0.3mm solid #cbd5e1;padding:1mm;box-sizing:border-box;background:#ffffff;display:flex;align-items:center;justify-content:center;"><img src="' + escHtml(opts.teamQrDataUrl) + '" style="width:100%;height:100%;object-fit:contain;" alt="Team QR" /></div>'
        : '') +
      columnsHtml +
      '<div style="position:absolute;left:16mm;bottom:1.5mm;width:152mm;display:flex;justify-content:space-between;align-items:center;font-size:8.5pt;color:#334155;border-top:0.3mm dashed #cbd5e1;padding-top:1.5mm;">' +
      '<span>คะแนนที่ได้: .................. / ' + maxTotal + ' คะแนน</span>' +
      '<span>ลงชื่อผู้ตรวจ: ..............................................</span>' +
      '</div>' +
      '</div>' +
      '</div>'
    );
  }

  function parseTeamQrText(rawText) {
    const txt = String(rawText || '').trim();
    if (!txt) return null;
    if (txt.indexOf('DHARMA_TEAM:') === 0) return txt.slice('DHARMA_TEAM:'.length).trim() || null;
    if (txt.indexOf('TEAM:') === 0) return txt.slice('TEAM:'.length).trim() || null;
    if (/^MAKHA70:REG:/i.test(txt)) return txt.slice('MAKHA70:REG:'.length).trim() || null;
    if (global.MakhaPrint && typeof global.MakhaPrint.parseTeamQrPayload === 'function') {
      const parsed = global.MakhaPrint.parseTeamQrPayload(txt);
      if (parsed && parsed !== txt) return parsed;
    }
    try {
      const obj = JSON.parse(txt);
      if (obj && typeof obj.regId === 'string') return obj.regId.trim() || null;
    } catch (_e) {
      // ignore
    }
    return null;
  }

  function decodeTeamQrFromHighResPatch(srcData, w, h, H, qrBoxMm) {
    if (typeof global.jsQR !== 'function') return null;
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

    const directRes = global.jsQR(buf, patchSize, patchSize, { inversionAttempts: 'attemptBoth' });
    if (directRes && directRes.data) {
      const parsed = parseTeamQrText(directRes.data);
      if (parsed) return parsed;
    }

    const range = maxLum - minLum;
    if (range > 25) {
      const stretched = new Uint8ClampedArray(patchSize * patchSize * 4);
      for (let i = 0; i < patchSize * patchSize; i += 1) {
        const val = Math.max(0, Math.min(255, Math.round(((grayBuf[i] - minLum) * 255) / range)));
        const off = i * 4;
        stretched[off] = val;
        stretched[off + 1] = val;
        stretched[off + 2] = val;
        stretched[off + 3] = 255;
      }
      const stretchedRes = global.jsQR(stretched, patchSize, patchSize, { inversionAttempts: 'attemptBoth' });
      if (stretchedRes && stretchedRes.data) {
        const parsed = parseTeamQrText(stretchedRes.data);
        if (parsed) return parsed;
      }
    }
    return null;
  }

  function solveHomographyUnitToQuad(quad) {
    const src = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const A = [];
    const b = [];
    for (let i = 0; i < 4; i += 1) {
      const u = src[i][0];
      const v = src[i][1];
      const x = quad[i].x;
      const y = quad[i].y;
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
        const tmp = A[col]; A[col] = A[maxRow]; A[maxRow] = tmp;
        const tb = b[col]; b[col] = b[maxRow]; b[maxRow] = tb;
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

  function projectPoint(H, u, v) {
    const denom = H[6] * u + H[7] * v + H[8];
    const d = Math.abs(denom) < 1e-6 ? 1e-6 : denom;
    return {
      x: (H[0] * u + H[1] * v + H[2]) / d,
      y: (H[3] * u + H[4] * v + H[5]) / d,
    };
  }

  function buildGrayAndIntegral(rgba, w, h) {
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
    return { gray: gray, integral: integral };
  }

  function sampleLocalMean(integral, w, h, x, y, r) {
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
    return sum / Math.max(1, (x1 - x0 + 1) * (y1 - y0 + 1));
  }

  function buildAdaptiveBinary(gray, integral, w, h, ratioFactor) {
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

  function checkFinderRatio(runs, minMod, maxMod) {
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

  function crossCheckVertical(bin, w, h, cx, startY, origMod) {
    const x = Math.round(cx);
    if (x < 0 || x >= w) return null;
    const maxRun = Math.ceil(origMod * 5);
    let y = Math.round(startY);
    if (y < 0 || y >= h || bin[y * w + x] !== 1) return null;

    let upB = 0;
    while (y >= 0 && bin[y * w + x] === 1 && upB <= maxRun) { upB += 1; y -= 1; }
    let upW = 0;
    while (y >= 0 && bin[y * w + x] === 0 && upW <= maxRun) { upW += 1; y -= 1; }
    let upB2 = 0;
    while (y >= 0 && bin[y * w + x] === 1 && upB2 <= maxRun) { upB2 += 1; y -= 1; }
    if (upB2 === 0 || upW === 0) return null;

    y = Math.round(startY) + 1;
    let dnB = 0;
    while (y < h && bin[y * w + x] === 1 && dnB <= maxRun) { dnB += 1; y += 1; }
    let dnW = 0;
    while (y < h && bin[y * w + x] === 0 && dnW <= maxRun) { dnW += 1; y += 1; }
    let dnB2 = 0;
    while (y < h && bin[y * w + x] === 1 && dnB2 <= maxRun) { dnB2 += 1; y += 1; }
    if (dnB2 === 0 || dnW === 0) return null;

    const centerRun = upB + dnB;
    const mod = checkFinderRatio([upB2, upW, centerRun, dnW, dnB2], origMod * 0.55, origMod * 1.65);
    if (!mod) return null;
    return { cy: Math.round(startY) + dnB + 0.5 - centerRun / 2, mod: mod };
  }

  function detectFinderCandidates(bin, w, h) {
    const minMod = Math.max(1.4, Math.min(w, h) * 0.0022);
    const maxMod = Math.min(w, h) * 0.055;
    const clusters = [];
    const rowStep = w > 700 ? 2 : 1;

    for (let y = 2; y < h - 2; y += rowStep) {
      const rowOff = y * w;
      const stateCounts = [0, 0, 0, 0, 0];
      let curState = 0;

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
                  if (!merged) clusters.push({ x: cx, y: vCheck.cy, moduleSize: avgMod, hits: 1 });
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

    return clusters.filter(function (c) { return c.hits >= 2; }).sort(function (a, b) { return b.hits - a.hits; });
  }

  function orderQuadClockwise(pts) {
    const cx = (pts[0].x + pts[1].x + pts[2].x + pts[3].x) / 4;
    const cy = (pts[0].y + pts[1].y + pts[2].y + pts[3].y) / 4;
    return pts.slice().sort(function (a, b) {
      return Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx);
    });
  }

  function crossZ(a, b, c) {
    return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  }

  function quadArea(q) {
    return Math.abs(crossZ(q[0], q[1], q[2]) + crossZ(q[0], q[2], q[3])) / 2;
  }

  function isConvexQuad(q) {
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

  function orientQuadUpright(quad, gray, integral, w, h, layout) {
    const targetRatio = layout.spanXMm / layout.spanYMm;
    let bestQuad = quad;
    let bestScore = -Infinity;

    function samplePatchDarkness(pt) {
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
    }

    for (let rot = 0; rot < 4; rot += 1) {
      const candidate = [
        quad[rot % 4],
        quad[(rot + 1) % 4],
        quad[(rot + 2) % 4],
        quad[(rot + 3) % 4],
      ];
      const topW = Math.hypot(candidate[1].x - candidate[0].x, candidate[1].y - candidate[0].y);
      const botW = Math.hypot(candidate[2].x - candidate[3].x, candidate[2].y - candidate[3].y);
      const leftH = Math.hypot(candidate[3].x - candidate[0].x, candidate[3].y - candidate[0].y);
      const rightH = Math.hypot(candidate[2].x - candidate[1].x, candidate[2].y - candidate[1].y);
      const aspect = ((topW + botW) / 2) / Math.max(1, (leftH + rightH) / 2);
      const aspectScore = 1 - Math.abs(aspect - targetRatio);

      const H = solveHomographyUnitToQuad(candidate);
      if (!H) continue;

      const pAnchor = projectPoint(H, layout.orientationAnchorMm.u, layout.orientationAnchorMm.v);
      const pOpposite = projectPoint(H, 1 - layout.orientationAnchorMm.u, 1 - layout.orientationAnchorMm.v);
      const anchorScore = samplePatchDarkness(pAnchor) - samplePatchDarkness(pOpposite);
      const totalScore = aspectScore * 2.2 + anchorScore * 1.5;

      if (totalScore > bestScore) {
        bestScore = totalScore;
        bestQuad = candidate;
      }
    }
    return bestQuad;
  }

  function selectBestFourCorners(candidates, w, h, layout, gray, integral) {
    if (candidates.length < 4) return null;
    const pool = candidates.slice(0, Math.min(candidates.length, 14));
    const imgArea = w * h;
    const targetRatio = layout.spanXMm / layout.spanYMm;
    let bestQuad = null;
    let bestScore = -1;

    for (let i = 0; i < pool.length; i += 1) {
      for (let j = i + 1; j < pool.length; j += 1) {
        for (let k = j + 1; k < pool.length; k += 1) {
          for (let l = k + 1; l < pool.length; l += 1) {
            const ordered = orderQuadClockwise([
              { x: pool[i].x, y: pool[i].y },
              { x: pool[j].x, y: pool[j].y },
              { x: pool[k].x, y: pool[k].y },
              { x: pool[l].x, y: pool[l].y },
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
            const maxMod = Math.max.apply(null, mods);
            const minMod = Math.min.apply(null, mods);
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

  function detectCornersQuick(sourceCanvas, questionCount) {
    const ctx = sourceCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    const w = sourceCanvas.width;
    const h = sourceCanvas.height;
    if (w < 40 || h < 40) return null;
    const imgData = ctx.getImageData(0, 0, w, h);
    const gi = buildGrayAndIntegral(imgData.data, w, h);
    const layout = getLayout(questionCount);
    const bin = buildAdaptiveBinary(gi.gray, gi.integral, w, h, 0.8);
    const cands = detectFinderCandidates(bin, w, h);
    return selectBestFourCorners(cands, w, h, layout, gi.gray, gi.integral);
  }

  function scanCanvas(sourceCanvas, questionCount, manualCorners) {
    const ctx = sourceCanvas.getContext('2d', { willReadFrequently: true });
    const w = sourceCanvas.width;
    const h = sourceCanvas.height;
    const layout = getLayout(questionCount);
    const emptyAns = [];
    for (let i = 0; i < layout.questionCount; i += 1) emptyAns.push('');

    if (!ctx || w < 60 || h < 60) {
      return {
        ok: false,
        message: 'ขนาดภาพไม่ถูกต้อง',
        corners: null,
        sourceWidth: w,
        sourceHeight: h,
        answers: emptyAns,
        questions: [],
        flaggedIndices: [],
        answeredCount: 0,
        detectedTeamId: null,
        warpedPreviewDataUrl: null,
      };
    }

    const imgData = ctx.getImageData(0, 0, w, h);
    const gi = buildGrayAndIntegral(imgData.data, w, h);

    let corners = manualCorners || null;
    if (!corners) {
      const factors = [0.8, 0.85, 0.75];
      for (let f = 0; f < factors.length; f += 1) {
        const bin = buildAdaptiveBinary(gi.gray, gi.integral, w, h, factors[f]);
        const cands = detectFinderCandidates(bin, w, h);
        corners = selectBestFourCorners(cands, w, h, layout, gi.gray, gi.integral);
        if (corners) break;
      }
    }

    if (!corners) {
      let fallbackQrId = null;
      if (typeof global.jsQR === 'function') {
        const rawQr = global.jsQR(imgData.data, w, h, { inversionAttempts: 'attemptBoth' });
        if (rawQr && rawQr.data) fallbackQrId = parseTeamQrText(rawQr.data);
      }
      return {
        ok: false,
        message: 'ไม่พบจุดมาร์ก 4 มุมครบทั้ง 4 จุด กรุณาจัดกระดาษให้อยู่ในกรอบแสงสว่างเพียงพอ หรือปรับมุมทั้ง 4 จุดด้วยตนเอง',
        corners: null,
        sourceWidth: w,
        sourceHeight: h,
        answers: emptyAns,
        questions: [],
        flaggedIndices: [],
        answeredCount: 0,
        detectedTeamId: fallbackQrId,
        warpedPreviewDataUrl: null,
      };
    }

    const H = solveHomographyUnitToQuad(corners);
    if (!H) {
      return {
        ok: false,
        message: 'ไม่สามารถคำนวณระนาบกระดาษคำตอบจากจุดมาร์ก 4 มุมได้',
        corners: corners,
        sourceWidth: w,
        sourceHeight: h,
        answers: emptyAns,
        questions: [],
        flaggedIndices: [],
        answeredCount: 0,
        detectedTeamId: null,
        warpedPreviewDataUrl: null,
      };
    }

    const bubblesByQ = [];
    for (let i = 0; i < layout.questionCount; i += 1) bubblesByQ.push([]);
    for (let i = 0; i < layout.bubbles.length; i += 1) {
      bubblesByQ[layout.bubbles[i].questionIndex].push(layout.bubbles[i]);
    }

    function sampleGrayAt(u, v) {
      const pt = projectPoint(H, u, v);
      const x = Math.max(0, Math.min(w - 1, Math.round(pt.x)));
      const y = Math.max(0, Math.min(h - 1, Math.round(pt.y)));
      return gi.gray[y * w + x];
    }

    const answers = [];
    const questions = [];
    const flaggedIndices = [];
    let answeredCount = 0;

    for (let q = 0; q < layout.questionCount; q += 1) {
      const slots = bubblesByQ[q];
      if (!slots || slots.length !== 4) {
        answers.push('');
        questions.push({ questionIndex: q, choice: '', status: 'blank', fillScores: [0, 0, 0, 0] });
        continue;
      }

      const vMid = slots[0].v;
      const gapOffsetV = (layout.rowHeightMm * 0.36) / layout.spanYMm;
      const refSamples = [];
      for (let s = 0; s < 4; s += 1) {
        refSamples.push(sampleGrayAt(slots[s].u, vMid - gapOffsetV));
        refSamples.push(sampleGrayAt(slots[s].u, vMid + gapOffsetV));
        if (s < 3) {
          refSamples.push(sampleGrayAt((slots[s].u + slots[s + 1].u) / 2, vMid));
        }
      }
      refSamples.sort(function (a, b) { return a - b; });
      const localPaper = Math.max(85, refSamples[Math.floor(refSamples.length * 0.75)] || 220);

      const fillScores = [0, 0, 0, 0];
      const ru = (slots[0].rMm * 0.68) / layout.spanXMm;
      const rv = (slots[0].rMm * 0.68) / layout.spanYMm;

      for (let k = 0; k < 4; k += 1) {
        const slot = slots[k];
        let darkCount = 0;
        let normDarkSum = 0;
        let totalSamples = 0;
        const steps = 4;
        for (let sy = -steps; sy <= steps; sy += 1) {
          for (let sx = -steps; sx <= steps; sx += 1) {
            const nx = sx / steps;
            const ny = sy / steps;
            if (nx * nx + ny * ny > 1.0) continue;
            const gVal = sampleGrayAt(slot.u + nx * ru, slot.v + ny * rv);
            totalSamples += 1;
            const diff = localPaper - gVal;
            if (diff > localPaper * 0.2) darkCount += 1;
            normDarkSum += Math.max(0, Math.min(1, diff / Math.max(40, localPaper * 0.55)));
          }
        }
        fillScores[k] = Number((0.65 * (darkCount / Math.max(1, totalSamples)) + 0.35 * (normDarkSum / Math.max(1, totalSamples))).toFixed(4));
      }

      const ranked = [0, 1, 2, 3].map(function (idx) { return { idx: idx, val: fillScores[idx] }; })
        .sort(function (a, b) { return b.val - a.val; });
      const s1 = ranked[0].val;
      const s2 = ranked[1].val;
      const baseline = (ranked[2].val + ranked[3].val) / 2;
      const delta1 = s1 - baseline;
      const delta2 = s2 - baseline;
      const gap12 = s1 - s2;

      let choice = '';
      let status = 'blank';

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
      questions.push({ questionIndex: q, choice: choice, status: status, fillScores: fillScores });
    }

    const outW = 540;
    const outH = 776;
    const padU = 0.04;
    const padV = 0.03;
    const warpCanvas = document.createElement('canvas');
    warpCanvas.width = outW;
    warpCanvas.height = outH;
    const wCtx = warpCanvas.getContext('2d', { willReadFrequently: true });
    let detectedTeamId = null;
    let warpedPreviewDataUrl = null;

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

      function uvToWarp(u, v) {
        return {
          x: ((u + padU) / (1 + 2 * padU)) * (outW - 1),
          y: ((v + padV) / (1 + 2 * padV)) * (outH - 1),
        };
      }

      if (typeof global.jsQR === 'function') {
        const qrTL = uvToWarp(layout.qrBoxMm.uMin, layout.qrBoxMm.vMin);
        const qrBR = uvToWarp(layout.qrBoxMm.uMax, layout.qrBoxMm.vMax);
        const qx = Math.max(0, Math.floor(qrTL.x));
        const qy = Math.max(0, Math.floor(qrTL.y));
        const qw = Math.min(outW - qx, Math.ceil(qrBR.x - qx));
        const qh = Math.min(outH - qy, Math.ceil(qrBR.y - qy));
        if (qw > 24 && qh > 24) {
          const qrImg = wCtx.getImageData(qx, qy, qw, qh);
          const qrRes = global.jsQR(qrImg.data, qw, qh, { inversionAttempts: 'attemptBoth' });
          if (qrRes && qrRes.data) {
            detectedTeamId = parseTeamQrText(qrRes.data);
          }
        }
        if (!detectedTeamId) {
          detectedTeamId = decodeTeamQrFromHighResPatch(srcData, w, h, H, layout.qrBoxMm);
        }
        if (!detectedTeamId) {
          const rawQr = global.jsQR(srcData, w, h, { inversionAttempts: 'attemptBoth' });
          if (rawQr && rawQr.data) {
            detectedTeamId = parseTeamQrText(rawQr.data);
          }
        }
      }

      const pxRadius = Math.max(4, (layout.bubbleRadiusMm / layout.spanXMm) * (outW / (1 + 2 * padU)));
      for (let q = 0; q < layout.questionCount; q += 1) {
        const qRead = questions[q];
        const slots = bubblesByQ[q];
        if (!qRead || !slots) continue;
        for (let sIdx = 0; sIdx < slots.length; sIdx += 1) {
          const s = slots[sIdx];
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
      message: flaggedIndices.length > 0
        ? 'อ่านคำตอบได้ ' + answeredCount + '/' + layout.questionCount + ' ข้อ (พบ ' + flaggedIndices.length + ' ข้อที่ควรตรวจสอบซ้ำ)'
        : 'อ่านคำตอบครบสมบูรณ์ ' + answeredCount + '/' + layout.questionCount + ' ข้อ',
      corners: corners,
      sourceWidth: w,
      sourceHeight: h,
      answers: answers,
      questions: questions,
      flaggedIndices: flaggedIndices,
      answeredCount: answeredCount,
      detectedTeamId: detectedTeamId,
      warpedPreviewDataUrl: warpedPreviewDataUrl,
    };
  }

  function openScannerModal(opts) {
    const existingRoot = document.getElementById('dharmaOmrModalRoot');
    if (existingRoot && existingRoot.parentNode) existingRoot.parentNode.removeChild(existingRoot);

    const root = document.createElement('div');
    root.id = 'dharmaOmrModalRoot';
    document.body.appendChild(root);

    const level = opts.level || '';
    const qCount = Math.max(1, Math.min(100, Number(opts.questionCount) || 50));
    const pts = Number(opts.pointsPerQuestion) || 2;
    const choiceStyle = opts.choiceStyle === 'num' ? 'num' : 'thai';
    const labels = choiceStyle === 'num' ? { A: '1', B: '2', C: '3', D: '4' } : { A: 'ก', B: 'ข', C: 'ค', D: 'ง' };
    const answerKey = Array.isArray(opts.answerKey) ? opts.answerKey : [];
    const levelRegs = Array.isArray(opts.registrations) ? opts.registrations : [];
    const allCompRegs = Array.isArray(opts.allCompRegistrations) && opts.allCompRegistrations.length > 0
      ? opts.allCompRegistrations
      : levelRegs;
    const getSchoolName = typeof opts.getSchoolName === 'function' ? opts.getSchoolName : function () { return '-'; };
    const judgesList = Array.isArray(opts.judges) ? opts.judges : [];
    const currentActorId = String(opts.currentActorId || '');
    let liveClaims = (opts.dharmaQuizClaims && typeof opts.dharmaQuizClaims === 'object') ? opts.dharmaQuizClaims : {};
    let liveSheets = (opts.dharmaQuizSheets && typeof opts.dharmaQuizSheets === 'object') ? opts.dharmaQuizSheets : {};
    let liveScores = (opts.scores && typeof opts.scores === 'object') ? opts.scores : {};

    let facingMode = 'environment';
    let cameraState = 'idle';
    let cameraError = '';
    let torchSupported = false;
    let torchEnabled = false;
    let liveCornersDetected = false;
    let stream = null;
    let hudTimer = null;
    let hudBusy = false;
    const quickCanvas = document.createElement('canvas');
    const sourceCanvas = document.createElement('canvas');

    let activeLockedTargetId = opts.initialTargetRegId || null;
    let selectedRegId = activeLockedTargetId || '';
    let claimedRegIdByScanner = activeLockedTargetId || '';
    let teamDetectNotice = null;
    let stage = 'capture';
    let reviewTab = 'warped';
    let sourceImageDataUrl = null;
    let scanResult = null;
    let editedAnswers = [];
    let manualCorners = null;
    let activeCornerIdx = 0;
    let pendingApplyConfirm = null;

    function getTeamLiveStatus(regId) {
      if (!regId) {
        return {
          claim: null,
          sheet: null,
          savedScoreVal: null,
          graderLabel: '',
          isClaimedByOther: false,
          isClaimedByMe: false,
          isGradedByOther: false,
          isGradedByMe: false,
        };
      }
      const claim = liveClaims && liveClaims[regId] ? liveClaims[regId] : null;
      const sheet = liveSheets && liveSheets[regId] ? liveSheets[regId] : null;
      const regScoreObj = liveScores && liveScores[regId] ? liveScores[regId] : {};
      const scoreKeys = Object.keys(regScoreObj || {});
      const firstGraderId = (sheet && sheet.gradedByJudgeId) || (scoreKeys[0] || '');
      const judgeObj = firstGraderId ? judgesList.find(function (j) { return j.id === firstGraderId; }) : null;
      const graderLabel =
        (sheet && sheet.gradedByName) ||
        (judgeObj && judgeObj.name) ||
        ((firstGraderId === '__direct__' || firstGraderId === 'admin') ? 'ผู้ดูแลระบบ' : firstGraderId);
      const existingActorId =
        (sheet && sheet.gradedByActorId) ||
        (firstGraderId ? ((firstGraderId === '__direct__' || firstGraderId === 'admin') ? 'admin' : 'judge:' + firstGraderId) : '');
      const savedScoreVal = sheet && typeof sheet.score === 'number'
        ? sheet.score
        : (firstGraderId && typeof regScoreObj[firstGraderId] === 'number' ? regScoreObj[firstGraderId] : null);
      const isClaimedByOther = Boolean(claim && claim.actorId && claim.actorId !== currentActorId);
      const isClaimedByMe = Boolean(claim && claim.actorId && claim.actorId === currentActorId);
      const hasSaved = savedScoreVal !== null && savedScoreVal !== undefined && !Number.isNaN(Number(savedScoreVal));
      const isGradedByOther = Boolean(hasSaved && existingActorId && existingActorId !== currentActorId);
      const isGradedByMe = Boolean(hasSaved && (!existingActorId || existingActorId === currentActorId));
      return {
        claim: claim,
        sheet: sheet,
        savedScoreVal: hasSaved ? Number(savedScoreVal) : null,
        graderLabel: graderLabel || '',
        isClaimedByOther: isClaimedByOther,
        isClaimedByMe: isClaimedByMe,
        isGradedByOther: isGradedByOther,
        isGradedByMe: isGradedByMe,
      };
    }

    function buildTeamOptionText(r, idx) {
      const stText = (r.students || []).map(function (s) { return s.name; }).join(', ');
      const info = getTeamLiveStatus(r.id);
      let tag = ' [รอตรวจ]';
      if (info.isClaimedByOther) {
        tag = ' [⏳ กำลังตรวจโดย ' + info.claim.judgeName + ']';
      } else if (info.isClaimedByMe) {
        tag = ' [● คุณกำลังตรวจ]';
      } else if (info.savedScoreVal !== null) {
        tag = ' [✓ ตรวจแล้ว ' + info.savedScoreVal.toFixed(2) + ' โดย ' + (info.graderLabel || '-') + ']';
      }
      return (idx + 1) + '. ' + getSchoolName(r.schoolId) + ' — ' + stText + tag;
    }

    function buildLiveBannerInnerHtml() {
      const detectBannerParts = [];
      if (teamDetectNotice && teamDetectNotice.kind === 'wrong_level') {
        detectBannerParts.push(
          '<div style="padding:8px 14px;background:#fff1f2;border-bottom:1px solid #fecdd3;color:#9f1239;font-size:12px;font-weight:700;">' +
            '⚠️ QR บนกระดาษนี้เป็นของ <strong>' + escHtml(teamDetectNotice.teamLabel) + '</strong> (ระดับ <strong>' + escHtml(teamDetectNotice.actualLevel) + '</strong>) ไม่ตรงกับระดับ <strong>' + escHtml(level) + '</strong> ที่เปิดสแกนอยู่' +
          '</div>'
        );
      } else if (teamDetectNotice && teamDetectNotice.kind === 'mismatch_locked') {
        detectBannerParts.push(
          '<div style="padding:8px 14px;background:#fffbeb;border-bottom:1px solid #fde68a;color:#78350f;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
            '<span>⚠️ คำเตือน: QR บนกระดาษเป็นของ <strong>' + escHtml(teamDetectNotice.teamLabel) + '</strong> ไม่ตรงกับทีมที่เลือกตรวจอยู่</span>' +
            '<button type="button" class="btn btn-amber btn-xs" id="btnOmrSwitchToQrTeam">สลับไปทีมตาม QR (' + escHtml(teamDetectNotice.teamLabel) + ')</button>' +
          '</div>'
        );
      } else if (teamDetectNotice && teamDetectNotice.kind === 'not_found_qr' && stage === 'review' && !selectedRegId) {
        detectBannerParts.push(
          '<div style="padding:8px 14px;background:#fffbeb;border-bottom:1px solid #fde68a;color:#92400e;font-size:12px;font-weight:700;">' +
            '⚠️ ไม่พบ QR ทีมบนกระดาษใบนี้ (อาจเป็นกระดาษคำตอบเปล่า หรือมุม QR ไม่ชัด) — กรุณาเลือกทีมจากช่อง "ทีมที่ตรวจ" ด้านบน' +
          '</div>'
        );
      }

      const info = getTeamLiveStatus(selectedRegId);
      if (info.isClaimedByOther) {
        const modeTxt = info.claim.mode === 'scan' ? 'สแกน OMR' : (info.claim.mode === 'manual' ? 'กรอกคะแนน' : 'คีย์คำตอบ');
        detectBannerParts.push(
          '<div style="padding:8px 14px;background:#fff1f2;border-bottom:1px solid #fecdd3;color:#9f1239;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
            '<span>⚠️ ขณะนี้ <strong>&quot;' + escHtml(info.claim.judgeName || 'กรรมการท่านอื่น') + '&quot;</strong> กำลังตรวจทีมนี้อยู่ (' + escHtml(modeTxt) + ')</span>' +
            '<span style="font-size:11px;font-weight:600;color:#be123c;">ระบบจะแจ้งเตือนยืนยันก่อนบันทึกทับ</span>' +
          '</div>'
        );
      } else if (info.isGradedByOther) {
        detectBannerParts.push(
          '<div style="padding:8px 14px;background:#fffbeb;border-bottom:1px solid #fde68a;color:#92400e;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
            '<span>ℹ️ ทีมนี้ถูกตรวจและบันทึกคะแนนแล้ว โดย <strong>&quot;' + escHtml(info.graderLabel || '-') + '&quot;</strong> (' + info.savedScoreVal.toFixed(2) + ' คะแนน)</span>' +
            '<span style="font-size:11px;font-weight:600;">หากนำเข้า/บันทึกใหม่ ระบบจะถามยืนยันก่อนทับ</span>' +
          '</div>'
        );
      } else if (info.isGradedByMe) {
        detectBannerParts.push(
          '<div style="padding:8px 14px;background:#ecfdf5;border-bottom:1px solid #a7f3d0;color:#065f46;font-size:12px;font-weight:700;">' +
            '✓ คุณได้ตรวจทีมนี้แล้ว (' + info.savedScoreVal.toFixed(2) + ' คะแนน) — สามารถสแกนตรวจซ้ำเพื่ออัปเดตได้' +
          '</div>'
        );
      } else if (info.isClaimedByMe) {
        detectBannerParts.push(
          '<div style="padding:8px 14px;background:#f0f9ff;border-bottom:1px solid #bae6fd;color:#0369a1;font-size:12px;font-weight:700;">' +
            '● กำลังตรวจโดยคุณ — ระบบแจ้งสถานะให้กรรมการท่านอื่นเห็นแบบเรียลไทม์แล้ว' +
          '</div>'
        );
      }
      return detectBannerParts.join('');
    }

    function notifyTeamFocus(regId) {
      if (!regId) {
        if (claimedRegIdByScanner && typeof opts.onTeamBlurRelease === 'function') {
          opts.onTeamBlurRelease(claimedRegIdByScanner);
        }
        claimedRegIdByScanner = '';
        return;
      }
      if (claimedRegIdByScanner && claimedRegIdByScanner !== regId && typeof opts.onTeamBlurRelease === 'function') {
        opts.onTeamBlurRelease(claimedRegIdByScanner);
      }
      claimedRegIdByScanner = regId;
      if (typeof opts.onTeamFocusClaim === 'function') {
        opts.onTeamFocusClaim(regId, 'scan');
      }
    }

    function bindLiveBannerButtons() {
      const switchBtn = document.getElementById('btnOmrSwitchToQrTeam');
      if (switchBtn && teamDetectNotice && teamDetectNotice.kind === 'mismatch_locked') {
        switchBtn.onclick = function () {
          const targetId = teamDetectNotice.scannedRegId;
          const label = teamDetectNotice.teamLabel;
          activeLockedTargetId = null;
          selectedRegId = targetId;
          pendingApplyConfirm = null;
          teamDetectNotice = { kind: 'auto', teamLabel: label };
          notifyTeamFocus(targetId);
          renderModal();
        };
      }
    }

    function updateLiveStatusInPlace() {
      const sel = document.getElementById('omrTeamSelect');
      if (sel && levelRegs.length > 0) {
        const curVal = sel.value;
        Array.prototype.forEach.call(sel.options, function (optEl) {
          if (!optEl.value) return;
          const rIdx = levelRegs.findIndex(function (item) { return item.id === optEl.value; });
          if (rIdx !== -1) {
            optEl.textContent = buildTeamOptionText(levelRegs[rIdx], rIdx);
          }
        });
        sel.value = curVal;
      }
      const bannerEl = document.getElementById('omrLiveClaimBanner');
      if (bannerEl) {
        bannerEl.innerHTML = buildLiveBannerInnerHtml();
        bindLiveBannerButtons();
      }
    }

    global.DharmaOmr._activeRefreshFn = function (nextClaims, nextSheets, nextScores) {
      if (nextClaims && typeof nextClaims === 'object') liveClaims = nextClaims;
      if (nextSheets && typeof nextSheets === 'object') liveSheets = nextSheets;
      if (nextScores && typeof nextScores === 'object') liveScores = nextScores;
      updateLiveStatusInPlace();
    };

    if (opts.initialTargetRegId && typeof opts.onTeamFocusClaim === 'function') {
      opts.onTeamFocusClaim(opts.initialTargetRegId, 'scan');
    }

    function stopCamera() {
      if (hudTimer !== null) {
        global.clearInterval(hudTimer);
        hudTimer = null;
      }
      hudBusy = false;
      if (stream) {
        stream.getTracks().forEach(function (t) {
          try { t.stop(); } catch (_e) { /* ignore */ }
        });
        stream = null;
      }
      const vid = document.getElementById('omrLiveVideo');
      if (vid) vid.srcObject = null;
      torchEnabled = false;
      torchSupported = false;
      liveCornersDetected = false;
    }

    function cleanupAndClose() {
      stopCamera();
      global.DharmaOmr._activeRefreshFn = null;
      if (typeof opts.onModalClose === 'function') {
        opts.onModalClose(claimedRegIdByScanner || selectedRegId);
      }
      if (root.parentNode) root.parentNode.removeChild(root);
    }

    function drawLiveOverlay(corners, qW, qH) {
      const overlay = document.getElementById('omrLiveOverlay');
      const vid = document.getElementById('omrLiveVideo');
      if (!overlay || !vid) return;
      const rect = vid.getBoundingClientRect();
      const dW = Math.max(1, Math.round(rect.width));
      const dH = Math.max(1, Math.round(rect.height));
      if (overlay.width !== dW || overlay.height !== dH) {
        overlay.width = dW;
        overlay.height = dH;
      }
      const ctx = overlay.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, dW, dH);
      if (!corners) return;
      const scaleX = dW / Math.max(1, qW);
      const scaleY = dH / Math.max(1, qH);

      ctx.beginPath();
      corners.forEach(function (pt, idx) {
        if (idx === 0) ctx.moveTo(pt.x * scaleX, pt.y * scaleY);
        else ctx.lineTo(pt.x * scaleX, pt.y * scaleY);
      });
      ctx.closePath();
      ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#10b981';
      ctx.stroke();

      corners.forEach(function (pt, idx) {
        ctx.beginPath();
        ctx.arc(pt.x * scaleX, pt.y * scaleY, 8, 0, Math.PI * 2);
        ctx.fillStyle = idx === 0 ? '#0ea5e9' : '#10b981';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      });
    }

    function updateHudStatusBadge() {
      const badge = document.getElementById('omrHudStatusBadge');
      const capBtn = document.getElementById('btnOmrCapture');
      if (badge) {
        badge.style.background = liveCornersDetected ? 'rgba(5,150,105,0.92)' : 'rgba(15,23,42,0.78)';
        badge.style.color = liveCornersDetected ? '#ffffff' : '#fde68a';
        badge.textContent = liveCornersDetected ? '⊕ ตรวจพบจุดมาร์กครบ 4 มุม — กดถ่ายตรวจได้ทันที' : '⊕ กำลังค้นหาจุดมาร์ก 4 มุม...';
      }
      const guide = document.getElementById('omrAlignGuide');
      if (guide) guide.style.display = liveCornersDetected ? 'none' : 'flex';
      if (capBtn) {
        capBtn.style.background = liveCornersDetected ? '#059669' : '#0284c7';
      }
    }

    async function startCamera() {
      stopCamera();
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        cameraState = 'error';
        cameraError = 'เบราว์เซอร์หรือการเชื่อมต่อนี้ไม่รองรับการเปิดกล้องสด (กรุณาใช้ปุ่มถ่ายจากกล้องมือถือหรือเลือกรูปภาพด้านล่าง)';
        renderModal();
        return;
      }
      cameraState = 'starting';
      cameraError = '';
      renderModal();

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 960 } },
          audio: false,
        });
        const vid = document.getElementById('omrLiveVideo');
        if (!vid) {
          stopCamera();
          return;
        }
        vid.srcObject = stream;
        vid.setAttribute('playsinline', 'true');
        await vid.play().catch(function () {});

        const track = stream.getVideoTracks()[0];
        const caps = track && typeof track.getCapabilities === 'function' ? track.getCapabilities() : null;
        torchSupported = Boolean(caps && caps.torch);
        cameraState = 'active';
        renderModal();

        const vidAfter = document.getElementById('omrLiveVideo');
        if (vidAfter && vidAfter.srcObject !== stream) {
          vidAfter.srcObject = stream;
          vidAfter.setAttribute('playsinline', 'true');
          await vidAfter.play().catch(function () {});
        }

        hudTimer = global.setInterval(function () {
          if (hudBusy) return;
          const v = document.getElementById('omrLiveVideo');
          if (!v || v.readyState < 2 || v.videoWidth === 0) return;
          hudBusy = true;
          try {
            const maxSide = 560;
            const scale = Math.min(1, maxSide / Math.max(v.videoWidth, v.videoHeight));
            const tw = Math.max(1, Math.round(v.videoWidth * scale));
            const th = Math.max(1, Math.round(v.videoHeight * scale));
            if (quickCanvas.width !== tw || quickCanvas.height !== th) {
              quickCanvas.width = tw;
              quickCanvas.height = th;
            }
            const qCtx = quickCanvas.getContext('2d', { willReadFrequently: true });
            if (qCtx) {
              qCtx.drawImage(v, 0, 0, tw, th);
              const corners = detectCornersQuick(quickCanvas, qCount);
              liveCornersDetected = Boolean(corners);
              drawLiveOverlay(corners, tw, th);
              updateHudStatusBadge();
            }
          } finally {
            hudBusy = false;
          }
        }, 280);
      } catch (err) {
        cameraState = 'error';
        const msg = err && err.message ? String(err.message) : '';
        cameraError = (msg.toLowerCase().indexOf('denied') !== -1 || msg.toLowerCase().indexOf('permission') !== -1)
          ? 'ไม่ได้รับอนุญาตให้ใช้กล้อง กรุณาอนุญาตสิทธิ์กล้องหรือใช้ปุ่มถ่ายจากกล้องมือถือ / เลือกรูปภาพแทน'
          : 'ไม่สามารถเปิดกล้องได้ในขณะนี้ กรุณาใช้ปุ่มถ่ายจากกล้องมือถือหรือเลือกรูปภาพแทน';
        renderModal();
      }
    }

    function runOmrOnSourceCanvas(customCorners) {
      const res = scanCanvas(sourceCanvas, qCount, customCorners);
      scanResult = res;
      editedAnswers = res.answers.slice();
      if (res.corners) {
        manualCorners = res.corners;
        reviewTab = 'warped';
      } else {
        const w = sourceCanvas.width;
        const h = sourceCanvas.height;
        manualCorners = [
          { x: Math.round(w * 0.08), y: Math.round(h * 0.06) },
          { x: Math.round(w * 0.92), y: Math.round(h * 0.06) },
          { x: Math.round(w * 0.92), y: Math.round(h * 0.94) },
          { x: Math.round(w * 0.08), y: Math.round(h * 0.94) },
        ];
        activeCornerIdx = 0;
        reviewTab = 'corners';
      }
      if (res.detectedTeamId) {
        const foundInLevel = levelRegs.find(function (r) { return r.id === res.detectedTeamId; });
        const foundOtherLevel = !foundInLevel
          ? allCompRegs.find(function (r) { return r.id === res.detectedTeamId && String(r.level || '').trim() !== String(level || '').trim(); })
          : null;
        if (!activeLockedTargetId) {
          if (foundInLevel) {
            selectedRegId = foundInLevel.id;
            teamDetectNotice = { kind: 'auto', teamLabel: getSchoolName(foundInLevel.schoolId) };
          } else if (foundOtherLevel) {
            teamDetectNotice = { kind: 'wrong_level', teamLabel: getSchoolName(foundOtherLevel.schoolId), actualLevel: foundOtherLevel.level || '-' };
          } else {
            teamDetectNotice = !selectedRegId ? { kind: 'not_found_qr' } : null;
          }
        } else {
          if (foundInLevel && foundInLevel.id === activeLockedTargetId) {
            teamDetectNotice = { kind: 'auto', teamLabel: getSchoolName(foundInLevel.schoolId) };
          } else if (foundInLevel && foundInLevel.id !== activeLockedTargetId) {
            teamDetectNotice = { kind: 'mismatch_locked', scannedRegId: foundInLevel.id, teamLabel: getSchoolName(foundInLevel.schoolId) };
          } else if (foundOtherLevel) {
            teamDetectNotice = { kind: 'wrong_level', teamLabel: getSchoolName(foundOtherLevel.schoolId), actualLevel: foundOtherLevel.level || '-' };
          } else {
            teamDetectNotice = null;
          }
        }
      } else {
        teamDetectNotice = (!activeLockedTargetId && !selectedRegId) ? { kind: 'not_found_qr' } : null;
      }
      pendingApplyConfirm = null;
      stage = 'review';
      stopCamera();
      if (selectedRegId) notifyTeamFocus(selectedRegId);
      renderModal();
    }

    function loadDrawableAndScan(drawable, srcW, srcH) {
      const maxSide = 1280;
      const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
      const tw = Math.max(1, Math.round(srcW * scale));
      const th = Math.max(1, Math.round(srcH * scale));
      sourceCanvas.width = tw;
      sourceCanvas.height = th;
      const ctx = sourceCanvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(drawable, 0, 0, tw, th);
      sourceImageDataUrl = sourceCanvas.toDataURL('image/jpeg', 0.88);
      runOmrOnSourceCanvas(null);
    }

    function computePreviewSummary() {
      let answered = 0;
      let correct = 0;
      let hasKey = 0;
      for (let i = 0; i < qCount; i += 1) {
        const a = editedAnswers[i] || '';
        const k = answerKey[i] || '';
        if (a) answered += 1;
        if (k) hasKey += 1;
        if (k && a && a === k) correct += 1;
      }
      return {
        answered: answered,
        correct: correct,
        hasKey: hasKey,
        score: Number(Math.min(100, correct * pts).toFixed(2)),
      };
    }

    function renderModal() {
      const sum = computePreviewSummary();
      const teamOptionsHtml = levelRegs.length === 0
        ? '<option value="">ไม่มีทีมในระดับนี้</option>'
        : (!activeLockedTargetId
            ? '<option value=""' + (!selectedRegId ? ' selected' : '') + '>-- อ่าน QR ทีมอัตโนมัติหลังสแกน / หรือเลือกทีม --</option>'
            : '') +
          levelRegs.map(function (r, idx) {
            return '<option value="' + escHtml(r.id) + '"' + (selectedRegId === r.id ? ' selected' : '') + '>' + escHtml(buildTeamOptionText(r, idx)) + '</option>';
          }).join('');

      let bodyHtml = '';
      if (stage === 'capture') {
        bodyHtml =
          '<div class="grid-2" style="grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:16px;align-items:start;">' +
            '<div class="stack-sm">' +
              '<div style="position:relative;border-radius:14px;overflow:hidden;background:#0f172a;aspect-ratio:4/3;display:flex;align-items:center;justify-content:center;">' +
                '<video id="omrLiveVideo" playsinline muted style="width:100%;height:100%;object-fit:cover;opacity:' + (cameraState === 'active' ? '1' : '0') + ';"></video>' +
                '<canvas id="omrLiveOverlay" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;"></canvas>' +
                (cameraState === 'active'
                  ? '<div id="omrAlignGuide" style="position:absolute;inset:24px;border:2px dashed rgba(255,255,255,0.6);border-radius:12px;pointer-events:none;display:' + (liveCornersDetected ? 'none' : 'flex') + ';flex-direction:column;justify-content:space-between;padding:8px;">' +
                      '<div style="display:flex;justify-content:space-between;"><span style="width:18px;height:18px;border-top:4px solid #38bdf8;border-left:4px solid #38bdf8;"></span><span style="width:18px;height:18px;border-top:4px solid #38bdf8;border-right:4px solid #38bdf8;"></span></div>' +
                      '<div style="text-align:center;"><span style="display:inline-block;background:rgba(2,6,23,0.72);color:#fff;font-size:11.5px;padding:4px 10px;border-radius:8px;">วางจุดมาร์ก 4 มุมของกระดาษคำตอบให้อยู่ภายในกรอบนี้</span></div>' +
                      '<div style="display:flex;justify-content:space-between;"><span style="width:18px;height:18px;border-bottom:4px solid #38bdf8;border-left:4px solid #38bdf8;"></span><span style="width:18px;height:18px;border-bottom:4px solid #38bdf8;border-right:4px solid #38bdf8;"></span></div>' +
                    '</div>' +
                    '<div style="position:absolute;top:10px;left:10px;pointer-events:none;"><span id="omrHudStatusBadge" style="display:inline-block;padding:4px 10px;border-radius:8px;font-size:12px;font-weight:700;background:' + (liveCornersDetected ? 'rgba(5,150,105,0.92)' : 'rgba(15,23,42,0.78)') + ';color:' + (liveCornersDetected ? '#fff' : '#fde68a') + ';">' + (liveCornersDetected ? '⊕ ตรวจพบจุดมาร์กครบ 4 มุม — กดถ่ายตรวจได้ทันที' : '⊕ กำลังค้นหาจุดมาร์ก 4 มุม...') + '</span></div>'
                  : '<div style="position:absolute;inset:0;padding:20px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#fde68a;gap:8px;">' +
                      '<div style="font-size:28px;">📷</div>' +
                      '<div style="font-size:13px;font-weight:700;">' + (cameraState === 'starting' ? 'กำลังเปิดกล้องถ่ายภาพ...' : escHtml(cameraError || 'ไม่พบกล้องสด')) + '</div>' +
                    '</div>') +
              '</div>' +
              '<div class="row-between">' +
                '<div class="row-wrap" style="gap:6px;">' +
                  '<button type="button" class="btn btn-outline btn-xs" id="btnOmrSwitchCam">↻ สลับกล้อง (' + (facingMode === 'environment' ? 'หลัง' : 'หน้า') + ')</button>' +
                  (torchSupported ? '<button type="button" class="btn ' + (torchEnabled ? 'btn-amber' : 'btn-outline') + ' btn-xs" id="btnOmrTorch">🔦 ไฟฉาย</button>' : '') +
                  '<button type="button" class="btn btn-sky btn-xs" id="btnOmrNativeCam">📷 ถ่ายด้วยแอปกล้องมือถือ</button>' +
                  '<button type="button" class="btn btn-outline btn-xs" id="btnOmrPickFile">🖼 เลือกรูปภาพ</button>' +
                '</div>' +
                '<button type="button" class="btn btn-primary btn-sm" id="btnOmrCapture"' + (cameraState !== 'active' ? ' disabled' : '') + ' style="background:' + (liveCornersDetected ? '#059669' : '#0284c7') + ';">📷 ถ่ายภาพและตรวจกระดาษคำตอบ</button>' +
              '</div>' +
            '</div>' +
            '<div class="card-compact stack-sm" style="background:#f0f9ff;border-color:#bae6fd;font-size:12.5px;">' +
              '<strong style="color:#0c4a6e;">✨ คำแนะนำเพื่อความแม่นยำสูงสุด</strong>' +
              '<ul style="margin:0;padding-left:18px;line-height:1.65;color:#334155;">' +
                '<li>ใช้กระดาษคำตอบที่สั่งพิมพ์เป็นชุดทีม (มี <strong>QR ทีม</strong> มุมขวาบน) เพื่อให้ระบบสแกนแล้ว<strong>เลือกทีมให้อัตโนมัติทันที</strong> โดยไม่ต้องเลือกทีมก่อน (หรือใช้กระดาษคำตอบเปล่าแล้วค่อยเลือกทีมภายหลังได้)</li>' +
                '<li>ให้ผู้เข้าแข่งขันฝนวงกลมให้ทึบด้วยปากกาสีเข้มหรือดินสอ 2B และอย่าขีดทับจุดมาร์กสีดำ 4 มุม</li>' +
                '<li>วางกระดาษบนพื้นเรียบ แสงสว่างสม่ำเสมอ ไม่ให้เกิดเงาบังจุดมาร์ก QR ทีม หรือตัวเลือก</li>' +
                '<li>หากกล้องสดในเบราว์เซอร์ไม่คม สามารถกดปุ่ม <strong>"ถ่ายด้วยแอปกล้องมือถือ"</strong> เพื่อถ่ายภาพความละเอียดสูงได้ทันที</li>' +
              '</ul>' +
            '</div>' +
          '</div>';
      } else {
        const flaggedHtml = (scanResult && scanResult.flaggedIndices.length > 0)
          ? '<div class="card-compact stack-sm" style="background:#fffbeb;border-color:#fde68a;">' +
              '<div style="font-size:12px;font-weight:800;color:#92400e;">⚠️ ข้อที่ฝนไม่ชัด / ฝนเกิน 1 ช่อง (' + scanResult.flaggedIndices.length + ' ข้อ) — กดแก้ได้ทันที</div>' +
              '<div style="max-height:160px;overflow-y:auto;" class="stack-sm">' +
                scanResult.flaggedIndices.map(function (qIdx) {
                  const qRead = scanResult.questions[qIdx];
                  const cur = editedAnswers[qIdx] || '';
                  return '<div class="row-between" style="background:#fff;border:1px solid #fde68a;border-radius:8px;padding:4px 8px;">' +
                    '<span style="font-size:12px;font-weight:700;">ข้อ ' + (qIdx + 1) + ' <span style="color:#b45309;font-size:11px;">(' + (qRead && qRead.status === 'ambiguous' ? 'ฝนซ้ำ' : 'ฝนจาง') + ')</span></span>' +
                    '<div style="display:flex;gap:4px;">' +
                      CHOICE_CODES.map(function (code) {
                        const sel = cur === code;
                        return '<button type="button" class="omr-edit-q" data-q="' + qIdx + '" data-c="' + code + '" style="width:26px;height:26px;border-radius:999px;border:1px solid ' + (sel ? '#0284c7' : '#cbd5e1') + ';background:' + (sel ? '#0284c7' : '#fff') + ';color:' + (sel ? '#fff' : '#334155') + ';font-size:11px;font-weight:800;cursor:pointer;">' + escHtml(labels[code]) + '</button>';
                      }).join('') +
                    '</div>' +
                  '</div>';
                }).join('') +
              '</div>' +
            '</div>'
          : '';

        const allGridHtml = [];
        for (let qIdx = 0; qIdx < qCount; qIdx += 1) {
          const val = editedAnswers[qIdx] || '';
          const key = answerKey[qIdx] || '';
          const isFlag = scanResult && scanResult.flaggedIndices.indexOf(qIdx) !== -1;
          const isCor = Boolean(key && val && val === key);
          const isWrg = Boolean(key && val && val !== key);
          const bg = isFlag ? '#fffbeb' : (isCor ? '#f0fdf4' : (isWrg ? '#fff1f2' : '#f8fafc'));
          allGridHtml.push(
            '<div style="display:flex;align-items:center;justify-content:space-between;padding:4px 6px;border:1px solid #e2e8f0;border-radius:8px;background:' + bg + ';">' +
              '<span style="font-size:11.5px;font-weight:700;min-width:26px;">' + (qIdx + 1) + '.</span>' +
              '<div style="display:flex;gap:3px;">' +
                CHOICE_CODES.map(function (code) {
                  const sel = val === code;
                  let bStyle = 'border:1px solid #cbd5e1;background:#fff;color:#475569;';
                  if (sel) {
                    if (key) {
                      bStyle = code === key ? 'border:1px solid #059669;background:#059669;color:#fff;' : 'border:1px solid #e11d48;background:#e11d48;color:#fff;';
                    } else {
                      bStyle = 'border:1px solid #0284c7;background:#0284c7;color:#fff;';
                    }
                  }
                  return '<button type="button" class="omr-edit-q" data-q="' + qIdx + '" data-c="' + code + '" style="width:24px;height:24px;border-radius:999px;font-size:11px;font-weight:800;cursor:pointer;' + bStyle + '">' + escHtml(labels[code]) + '</button>';
                }).join('') +
              '</div>' +
            '</div>'
          );
        }

        let leftReviewHtml = '';
        if (reviewTab === 'warped') {
          leftReviewHtml = (scanResult && scanResult.warpedPreviewDataUrl)
            ? '<div style="border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;background:#f1f5f9;"><img src="' + scanResult.warpedPreviewDataUrl + '" style="width:100%;height:auto;display:block;" alt="Warped OMR" /></div>'
            : '<div class="card-compact" style="background:#fff1f2;border-color:#fecdd3;color:#9f1239;text-align:center;font-size:12.5px;"><strong>⚠️ ' + escHtml((scanResult && scanResult.message) || 'ไม่พบจุดมาร์ก 4 มุมอัตโนมัติ') + '</strong><div style="margin-top:6px;">กรุณากดแท็บ "ปรับมุม 4 จุดด้วยตนเอง" ด้านบนเพื่อคลิกเลือก 4 มุม</div></div>';
        } else {
          const cornerBtns = CORNER_NAMES.map(function (lbl, idx) {
            return '<button type="button" class="btn btn-xs omr-corner-idx ' + (activeCornerIdx === idx ? 'btn-amber' : 'btn-outline') + '" data-idx="' + idx + '">' + (idx + 1) + '. ' + escHtml(lbl) + '</button>';
          }).join('');
          const polyPts = manualCorners ? manualCorners.map(function (p) { return p.x + ',' + p.y; }).join(' ') : '';
          const circlesSvg = manualCorners ? manualCorners.map(function (p, idx) {
            const r = Math.max(8, sourceCanvas.width * 0.014);
            return '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + r + '" fill="' + (idx === activeCornerIdx ? '#ea580c' : '#0284c7') + '" stroke="#fff" stroke-width="' + Math.max(2, r * 0.25) + '"></circle>' +
              '<text x="' + p.x + '" y="' + (p.y + r * 0.35) + '" text-anchor="middle" fill="#fff" font-size="' + (r * 1.1) + '" font-weight="bold">' + (idx + 1) + '</text>';
          }).join('') : '';

          leftReviewHtml =
            '<div class="stack-sm">' +
              '<div class="card-compact row-between" style="background:#fffbeb;border-color:#fde68a;font-size:11.5px;">' +
                '<span>คลิกบนภาพเพื่อกำหนดจุดที่ <strong>' + (activeCornerIdx + 1) + ': ' + escHtml(CORNER_NAMES[activeCornerIdx]) + '</strong></span>' +
                '<div class="row-wrap" style="gap:4px;">' + cornerBtns + '</div>' +
              '</div>' +
              (sourceImageDataUrl
                ? '<div id="omrCornerSurface" style="position:relative;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;cursor:crosshair;">' +
                    '<img src="' + sourceImageDataUrl + '" style="width:100%;height:auto;display:block;pointer-events:none;" alt="Source OMR" />' +
                    '<svg viewBox="0 0 ' + sourceCanvas.width + ' ' + sourceCanvas.height + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;">' +
                      '<polygon points="' + polyPts + '" fill="rgba(14,165,233,0.14)" stroke="#0284c7" stroke-width="' + Math.max(2, sourceCanvas.width * 0.004) + '"></polygon>' +
                      circlesSvg +
                    '</svg>' +
                  '</div>'
                : '') +
              '<button type="button" class="btn btn-amber btn-sm" id="btnOmrReprocessCorners">⊕ ประมวลผลคำตอบจาก 4 มุมนี้</button>' +
            '</div>';
        }

        bodyHtml =
          '<div class="grid-2" style="gap:16px;align-items:start;">' +
            '<div class="stack-sm">' +
              '<div class="row-between">' +
                '<div class="tabs">' +
                  '<button type="button" class="tab-btn ' + (reviewTab === 'warped' ? 'active' : '') + '" id="btnOmrTabWarped">ภาพที่ตรวจแล้ว</button>' +
                  '<button type="button" class="tab-btn ' + (reviewTab === 'corners' ? 'active-amber' : '') + '" id="btnOmrTabCorners">ปรับมุม 4 จุดด้วยตนเอง</button>' +
                '</div>' +
                '<button type="button" class="btn btn-outline btn-xs" id="btnOmrRotate90">↻ หมุนภาพ 90°</button>' +
              '</div>' +
              leftReviewHtml +
            '</div>' +
            '<div class="stack-sm">' +
              '<div class="card-compact row-between" style="background:' + (scanResult && scanResult.ok ? (scanResult.flaggedIndices.length > 0 ? '#fffbeb' : '#ecfdf5') : '#fff1f2') + ';">' +
                '<span style="font-size:12px;font-weight:700;">' + escHtml(scanResult ? scanResult.message : '') + '</span>' +
                (sum.hasKey > 0 ? '<strong style="color:#047857;font-size:13.5px;">คะแนนเบื้องต้น: ' + sum.score.toFixed(2) + ' (' + sum.correct + '/' + qCount + ')</strong>' : '') +
              '</div>' +
              flaggedHtml +
              '<div style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">' +
                '<div class="row-between" style="background:#f1f5f9;padding:8px 12px;font-size:12px;font-weight:700;border-bottom:1px solid #e2e8f0;">' +
                  '<span>คำตอบที่อ่านได้ทั้งหมด (' + sum.answered + '/' + qCount + ' ข้อ)</span>' +
                  (sum.hasKey > 0 ? '<span style="color:#047857;">ตรงเฉลย ' + sum.correct + ' ข้อ</span>' : '') +
                '</div>' +
                '<div style="max-height:290px;overflow-y:auto;padding:8px;display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:6px;">' +
                  allGridHtml.join('') +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>';
      }

      root.innerHTML =
        '<div class="modal-backdrop z-results" id="dharmaOmrBackdrop" style="z-index:120;">' +
          '<div class="modal-box wide" style="display:flex;flex-direction:column;max-height:94vh;">' +
            '<div class="modal-header" style="background:linear-gradient(to right,#0369a1,#059669);color:#fff;flex-shrink:0;">' +
              '<div>' +
                '<strong style="font-size:15.5px;">📷 สแกนตรวจกระดาษคำตอบ OMR (จุดมาร์ก 4 มุม • ไม่ใช้ AI)</strong>' +
                '<div style="font-size:12px;opacity:0.9;">ระดับ: ' + escHtml(level) + ' • จำนวน ' + qCount + ' ข้อ (ข้อละ ' + pts + ' คะแนน)</div>' +
              '</div>' +
              '<button type="button" class="btn btn-outline btn-xs" style="background:rgba(255,255,255,0.2);color:#fff;border-color:rgba(255,255,255,0.35);" id="btnOmrCloseX">✕</button>' +
            '</div>' +
            '<div style="padding:10px 18px;background:#f8fafc;border-bottom:1px solid #e2e8f0;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;flex-shrink:0;">' +
              '<div class="row-wrap" style="flex:1;min-width:240px;align-items:center;">' +
                '<strong style="font-size:12.5px;">ทีมที่ตรวจ:</strong>' +
                '<select class="select" id="omrTeamSelect" style="flex:1;min-width:220px;">' + teamOptionsHtml + '</select>' +
              '</div>' +
              (teamDetectNotice && teamDetectNotice.kind === 'auto'
                ? '<span class="badge badge-emerald">✓ อ่าน QR ทีมอัตโนมัติ: ' + escHtml(teamDetectNotice.teamLabel) + '</span>'
                : (stage === 'capture' && !selectedRegId && !activeLockedTargetId
                    ? '<span class="badge badge-sky">สแกนได้เลย ระบบอ่านทีมจาก QR อัตโนมัติ</span>'
                    : '')) +
            '</div>' +
            '<div id="omrLiveClaimBanner" style="flex-shrink:0;">' + buildLiveBannerInnerHtml() + '</div>' +
            '<input type="file" id="omrNativeCamInput" accept="image/*" capture="environment" style="display:none;" />' +
            '<input type="file" id="omrFileInput" accept="image/*" style="display:none;" />' +
            '<div class="modal-body" style="overflow-y:auto;flex:1;">' + bodyHtml + '</div>' +
            (pendingApplyConfirm
              ? '<div style="padding:12px 18px;background:#fff1f2;border-top:2px solid #fda4af;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;flex-shrink:0;">' +
                  '<div style="color:#881337;font-size:12.5px;line-height:1.45;">' +
                    '<strong>⚠️ ' + escHtml(pendingApplyConfirm.title) + '</strong>' +
                    '<div>' + escHtml(pendingApplyConfirm.desc) + '</div>' +
                  '</div>' +
                  '<div class="row-wrap" style="gap:8px;">' +
                    '<button type="button" class="btn btn-outline btn-sm" id="btnOmrCancelConfirm">ยกเลิก</button>' +
                    '<button type="button" class="btn btn-rose btn-sm" id="btnOmrProceedOverwrite">' + escHtml(pendingApplyConfirm.actionLabel) + '</button>' +
                  '</div>' +
                '</div>'
              : '') +
            '<div style="padding:12px 18px;border-top:1px solid #e2e8f0;background:#f8fafc;display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;flex-shrink:0;">' +
              (stage === 'review'
                ? '<button type="button" class="btn btn-outline btn-sm" id="btnOmrRescan">📷 สแกน / เลือกภาพใหม่</button>'
                : '<span style="font-size:11.5px;color:#64748b;">รองรับทั้งการสแกนจากกล้องสดและภาพถ่ายจากกล้องมือถือ</span>') +
              '<div class="row-wrap" style="align-items:center;">' +
                ((stage === 'review' && !selectedRegId) ? '<span style="font-size:12px;font-weight:700;color:#b45309;">กรุณาเลือก "ทีมที่ตรวจ" ด้านบนเพื่อบันทึกคะแนน</span>' : '') +
                '<button type="button" class="btn btn-outline btn-sm" id="btnOmrCloseBtn">ปิด</button>' +
                (stage === 'review' && selectedRegId
                  ? '<button type="button" class="btn btn-sky btn-sm" id="btnOmrApplyOnly">นำคำตอบลงตาราง (ตรวจสอบต่อ)</button>' +
                    (sum.hasKey > 0 ? '<button type="button" class="btn btn-primary btn-sm" id="btnOmrApplySave">✓ นำเข้าและบันทึกคะแนน (' + sum.score.toFixed(2) + ')</button>' : '')
                  : '') +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      document.getElementById('dharmaOmrBackdrop').onclick = function (e) { if (e.target.id === 'dharmaOmrBackdrop') cleanupAndClose(); };
      document.getElementById('btnOmrCloseX').onclick = cleanupAndClose;
      document.getElementById('btnOmrCloseBtn').onclick = cleanupAndClose;
      bindLiveBannerButtons();
      document.getElementById('omrTeamSelect').onchange = function (e) {
        selectedRegId = e.target.value;
        pendingApplyConfirm = null;
        if (selectedRegId && teamDetectNotice && teamDetectNotice.kind === 'not_found_qr') {
          teamDetectNotice = null;
        }
        notifyTeamFocus(selectedRegId);
        if (stage === 'review') {
          renderModal();
        } else {
          updateLiveStatusInPlace();
        }
      };

      function handleFileSelected(e) {
        const file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!file) return;
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = function () {
          try {
            loadDrawableAndScan(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
          } finally {
            URL.revokeObjectURL(url);
          }
        };
        img.onerror = function () { URL.revokeObjectURL(url); };
        img.src = url;
      }

      document.getElementById('omrNativeCamInput').onchange = handleFileSelected;
      document.getElementById('omrFileInput').onchange = handleFileSelected;

      if (stage === 'capture') {
        document.getElementById('btnOmrSwitchCam').onclick = function () {
          facingMode = facingMode === 'environment' ? 'user' : 'environment';
          void startCamera();
        };
        if (document.getElementById('btnOmrTorch')) {
          document.getElementById('btnOmrTorch').onclick = async function () {
            if (!stream) return;
            const track = stream.getVideoTracks()[0];
            if (!track) return;
            const nextVal = !torchEnabled;
            try {
              await track.applyConstraints({ advanced: [{ torch: nextVal }] });
              torchEnabled = nextVal;
              const tBtn = document.getElementById('btnOmrTorch');
              if (tBtn) tBtn.className = 'btn ' + (torchEnabled ? 'btn-amber' : 'btn-outline') + ' btn-xs';
            } catch (_e) { /* ignore */ }
          };
        }
        document.getElementById('btnOmrNativeCam').onclick = function () { document.getElementById('omrNativeCamInput').click(); };
        document.getElementById('btnOmrPickFile').onclick = function () { document.getElementById('omrFileInput').click(); };
        document.getElementById('btnOmrCapture').onclick = function () {
          const vid = document.getElementById('omrLiveVideo');
          if (!vid || vid.readyState < 2 || vid.videoWidth === 0) return;
          loadDrawableAndScan(vid, vid.videoWidth, vid.videoHeight);
        };
      } else {
        document.getElementById('btnOmrTabWarped').onclick = function () { reviewTab = 'warped'; renderModal(); };
        document.getElementById('btnOmrTabCorners').onclick = function () { reviewTab = 'corners'; renderModal(); };
        document.getElementById('btnOmrRotate90').onclick = function () {
          const tmp = document.createElement('canvas');
          tmp.width = sourceCanvas.height;
          tmp.height = sourceCanvas.width;
          const tCtx = tmp.getContext('2d', { willReadFrequently: true });
          if (!tCtx) return;
          tCtx.translate(tmp.width / 2, tmp.height / 2);
          tCtx.rotate(Math.PI / 2);
          tCtx.drawImage(sourceCanvas, -sourceCanvas.width / 2, -sourceCanvas.height / 2);
          sourceCanvas.width = tmp.width;
          sourceCanvas.height = tmp.height;
          const cCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
          if (cCtx) cCtx.drawImage(tmp, 0, 0);
          sourceImageDataUrl = sourceCanvas.toDataURL('image/jpeg', 0.88);
          runOmrOnSourceCanvas(null);
        };
        root.querySelectorAll('.omr-edit-q').forEach(function (btn) {
          btn.onclick = function () {
            const qIdx = Number(btn.getAttribute('data-q'));
            const code = btn.getAttribute('data-c') || '';
            editedAnswers[qIdx] = editedAnswers[qIdx] === code ? '' : code;
            renderModal();
          };
        });
        root.querySelectorAll('.omr-corner-idx').forEach(function (btn) {
          btn.onclick = function () {
            activeCornerIdx = Number(btn.getAttribute('data-idx')) || 0;
            renderModal();
          };
        });
        const surf = document.getElementById('omrCornerSurface');
        if (surf) {
          surf.onclick = function (e) {
            if (!manualCorners) return;
            const rect = surf.getBoundingClientRect();
            const rx = (e.clientX - rect.left) / Math.max(1, rect.width);
            const ry = (e.clientY - rect.top) / Math.max(1, rect.height);
            manualCorners[activeCornerIdx] = {
              x: Math.max(0, Math.min(sourceCanvas.width - 1, rx * sourceCanvas.width)),
              y: Math.max(0, Math.min(sourceCanvas.height - 1, ry * sourceCanvas.height)),
            };
            activeCornerIdx = (activeCornerIdx + 1) % 4;
            renderModal();
          };
        }
        if (document.getElementById('btnOmrReprocessCorners')) {
          document.getElementById('btnOmrReprocessCorners').onclick = function () {
            if (manualCorners) runOmrOnSourceCanvas(manualCorners);
          };
        }
        if (document.getElementById('btnOmrRescan')) {
          document.getElementById('btnOmrRescan').onclick = function () {
            stage = 'capture';
            scanResult = null;
            teamDetectNotice = null;
            pendingApplyConfirm = null;
            if (!activeLockedTargetId && selectedRegId) {
              selectedRegId = '';
              notifyTeamFocus('');
            }
            void startCamera();
          };
        }
        function tryApplyWithCheck(autoSubmit, forceOverwrite) {
          if (!selectedRegId) return;
          const info = getTeamLiveStatus(selectedRegId);
          if (!forceOverwrite && (info.isClaimedByOther || info.isGradedByOther)) {
            pendingApplyConfirm = {
              autoSubmit: autoSubmit,
              title: info.isClaimedByOther
                ? ('ขณะนี้ "' + (info.claim.judgeName || 'กรรมการท่านอื่น') + '" กำลังตรวจทีมนี้อยู่!')
                : ('ทีมนี้ถูกตรวจแล้วโดย "' + (info.graderLabel || '-') + '" (' + info.savedScoreVal.toFixed(2) + ' คะแนน)'),
              desc: autoSubmit
                ? 'หากยืนยัน คะแนนใหม่จากการสแกน OMR นี้จะถูกบันทึกทับข้อมูลเดิมทันที'
                : 'หากยืนยัน ระบบจะนำคำตอบลงตารางและสลับสิทธิ์การตรวจทีมนี้มาที่คุณ',
              actionLabel: autoSubmit ? '✓ ยืนยันบันทึกคะแนนทับ' : '✓ ยืนยันรับช่วงและนำคำตอบลงตาราง',
            };
            renderModal();
            return;
          }
          if (typeof opts.onApply === 'function') {
            opts.onApply(selectedRegId, editedAnswers.slice(), autoSubmit, Boolean(forceOverwrite));
          }
          cleanupAndClose();
        }

        if (document.getElementById('btnOmrCancelConfirm')) {
          document.getElementById('btnOmrCancelConfirm').onclick = function () {
            pendingApplyConfirm = null;
            renderModal();
          };
        }
        if (document.getElementById('btnOmrProceedOverwrite')) {
          document.getElementById('btnOmrProceedOverwrite').onclick = function () {
            const sub = pendingApplyConfirm ? pendingApplyConfirm.autoSubmit : false;
            pendingApplyConfirm = null;
            tryApplyWithCheck(sub, true);
          };
        }
        if (document.getElementById('btnOmrApplyOnly')) {
          document.getElementById('btnOmrApplyOnly').onclick = function () {
            tryApplyWithCheck(false, false);
          };
        }
        if (document.getElementById('btnOmrApplySave')) {
          document.getElementById('btnOmrApplySave').onclick = function () {
            tryApplyWithCheck(true, false);
          };
        }
      }
    }

    renderModal();
    void startCamera();
  }

  global.DharmaOmr = {
    getLayout: getLayout,
    buildPrintableHtml: buildPrintableHtml,
    detectCornersQuick: detectCornersQuick,
    scanCanvas: scanCanvas,
    openScannerModal: openScannerModal,
    refreshLiveStatus: function (claims, sheets, scores) {
      if (typeof global.DharmaOmr._activeRefreshFn === 'function') {
        global.DharmaOmr._activeRefreshFn(claims, sheets, scores);
      }
    },
    _activeRefreshFn: null,
  };
})(window);
