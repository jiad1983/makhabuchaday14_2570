(function (global) {
  'use strict';

  function escapeHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeImageUrl(val) {
    const str = String(val == null ? '' : val).trim();
    if (!str) return '';
    if (/^data:image\/(png|jpeg|jpg|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(str)) {
      return str;
    }
    if (/["'<>`\\]/.test(str) || /^javascript:/i.test(str)) {
      return '';
    }
    if (/^(https?:\/\/|(?:\.\/)?uploads\/|\/)/i.test(str)) {
      return str.replace(/^\.\//, '');
    }
    return '';
  }

  function safeMediaUrl(val) {
    const str = String(val == null ? '' : val).trim();
    if (!str) return '';
    if (/["'<>`\\]/.test(str) || /^(javascript|data|vbscript|file):/i.test(str)) {
      return '';
    }
    if (/^(?:\.\/)?uploads\//i.test(str)) {
      return str.replace(/^\.\//, '');
    }
    if (/^\/uploads\//i.test(str)) {
      return str.slice(1);
    }
    if (/^https?:\/\/\S+$/i.test(str)) {
      try {
        const parsed = new URL(str);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          return parsed.toString();
        }
      } catch (_e) {
        return '';
      }
    }
    return '';
  }

  function parseYouTubeVideoId(rawUrl) {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) return null;
    try {
      const parsed = new URL(trimmed);
      const host = parsed.hostname.toLowerCase();
      const allowed = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'youtube-nocookie.com', 'www.youtube-nocookie.com'];
      if (allowed.indexOf(host) === -1) return null;
      let candidate = '';
      if (host === 'youtu.be') {
        candidate = parsed.pathname.replace(/^\/+/, '').split('/')[0] || '';
      } else if (parsed.pathname === '/watch') {
        candidate = parsed.searchParams.get('v') || '';
      } else {
        const m = parsed.pathname.match(/^\/(?:embed|shorts|live|v)\/([a-zA-Z0-9_-]{6,20})/);
        if (m) candidate = m[1];
      }
      return /^[a-zA-Z0-9_-]{6,20}$/.test(candidate) ? candidate : null;
    } catch (_e) {
      return null;
    }
  }

  function getDocumentBaseHref() {
    try {
      const loc = global.location;
      if (!loc) return '/';
      const path = loc.pathname || '/';
      const dir = path.endsWith('/') ? path : path.slice(0, path.lastIndexOf('/') + 1) || '/';
      return new URL(dir, loc.origin).href;
    } catch (_err) {
      return '/';
    }
  }

  function toThaiDigits(val) {
    const digits = ['๐', '๑', '๒', '๓', '๔', '๕', '๖', '๗', '๘', '๙'];
    return String(val == null ? '' : val).replace(/[0-9]/g, function (d) {
      return digits[Number(d)];
    });
  }

  function convertHtmlTextToThaiDigits(htmlString) {
    return String(htmlString || '').replace(/(<([a-z0-9-]+)[^>]*data-keep-ascii="1"[^>]*>[^<]*<\/\2>)|(<[^>]+>)|([^<]+)/gi, function (_m, keepBlock, _tagName, tag, text) {
      if (keepBlock) return keepBlock;
      if (tag) return tag;
      return toThaiDigits(text);
    });
  }

  function formatCertNumber(roleCode, seq, cfg) {
    const c = cfg && typeof cfg === 'object' ? cfg : {};
    const prefix = String(c.prefix || 'จอ.0010.มฆ').trim() || 'จอ.0010.มฆ';
    const year = String(c.year || '2570').trim() || '2570';
    const digitsNum = Number(c.digits);
    const digits = Number.isFinite(digitsNum) ? Math.min(6, Math.max(2, Math.floor(digitsNum))) : 3;
    const padded = String(seq).padStart(digits, '0');
    return 'เลขที่ ' + prefix + '_' + roleCode + '_' + padded + ' /' + year;
  }

  function calculateNormalizedScore(scoresObj, recusedForReg) {
    if (!scoresObj || typeof scoresObj !== 'object') {
      return { average100: 0, judgeCount: 0, rawSum: 0 };
    }
    const vals = Object.entries(scoresObj)
      .filter(function (entry) {
        const jId = entry[0];
        const v = entry[1];
        if (recusedForReg && recusedForReg[jId]) return false;
        return typeof v === 'number' && !Number.isNaN(v);
      })
      .map(function (entry) { return entry[1]; });
    if (vals.length === 0) return { average100: 0, judgeCount: 0, rawSum: 0 };
    const rawSum = vals.reduce(function (a, b) { return a + b; }, 0);
    return {
      average100: Number((rawSum / vals.length).toFixed(2)),
      judgeCount: vals.length,
      rawSum: rawSum,
    };
  }

  function getMedalTier(score, hasScores) {
    if (hasScores === false) {
      return { label: 'รอคะแนน', certText: 'เข้าร่วมการแข่งขัน', badgeCls: 'badge-slate', printColor: '#475569' };
    }
    if (score >= 80) {
      return { label: 'เหรียญทอง', certText: 'ได้รับรางวัลระดับเหรียญทอง', badgeCls: 'badge-amber', printColor: '#b45309' };
    }
    if (score >= 70) {
      return { label: 'เหรียญเงิน', certText: 'ได้รับรางวัลระดับเหรียญเงิน', badgeCls: 'badge-slate', printColor: '#334155' };
    }
    if (score >= 60) {
      return { label: 'เหรียญทองแดง', certText: 'ได้รับรางวัลระดับเหรียญทองแดง', badgeCls: 'badge-orange', printColor: '#c2410c' };
    }
    return { label: 'เข้าร่วม', certText: 'เข้าร่วมการแข่งขัน', badgeCls: 'badge-sky', printColor: '#0369a1' };
  }

  function buildCardSheetsHtml(cardsArray, layoutMode) {
    if (layoutMode === '1-up') {
      return cardsArray
        .map(function (cardHtml) {
          return '<div class="page-break" style="display:flex;justify-content:center;align-items:center;">' + cardHtml + '</div>';
        })
        .join('');
    }
    const sheets = [];
    for (let i = 0; i < cardsArray.length; i += 4) {
      const chunk = cardsArray.slice(i, i + 4);
      const cells = chunk
        .map(function (cardHtml) {
          return '<div class="card-slot-4up" style="width:100%;height:100%;min-width:0;min-height:0;display:flex;justify-content:center;align-items:center;">' + cardHtml + '</div>';
        })
        .join('');
      sheets.push('<div class="page-break a4-4up-sheet portrait-4up"><div class="grid-4up portrait-grid-4up">' + cells + '</div></div>');
    }
    return sheets.join('');
  }

  function buildPrintableHtmlDoc(title, bodyHtml, pageSizeCss, extraStyleCss) {
    const safeTitle = escapeHtml(title);
    const baseHref = escapeHtml(getDocumentBaseHref());
    const thaiBody = convertHtmlTextToThaiDigits(bodyHtml);
    return '<!DOCTYPE html><html lang="th"><head><meta charset="UTF-8" />' +
      '<base href="' + baseHref + '" />' +
      '<title>' + safeTitle + '</title>' +
      '<link rel="preconnect" href="https://fonts.googleapis.com">' +
      '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
      '<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@300;400;500;600;700&family=Sarabun:wght@300;400;500;600;700&display=swap" rel="stylesheet" crossorigin="anonymous">' +
      '<style>' +
      '@page { size: ' + pageSizeCss + '; margin: 0; }' +
      '* { box-sizing: border-box; font-family: "Sarabun","Noto Sans Thai","TH Sarabun New","Tahoma",sans-serif; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }' +
      'body { margin: 0; padding: 16px; background: #e2e8f0; color: #0f172a; }' +
      '.sheet-wrap { display: flex; flex-direction: column; align-items: center; gap: 20px; padding-bottom: 16px; }' +
      '.sheet-wrap > .page-break { box-shadow: 0 6px 20px rgba(15,23,42,0.14); }' +
      '.a4-4up-sheet { width: 297mm; height: 210mm; background: #fff; padding: 6mm; display: flex; align-items: center; justify-content: center; overflow: hidden; box-shadow: 0 6px 20px rgba(15,23,42,0.12); }' +
      '.a4-4up-sheet.portrait-4up { width: 210mm; height: 297mm; padding: 6mm; overflow: hidden; }' +
      '.grid-4up { width: 100%; height: 100%; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 3mm; align-items: center; justify-items: center; }' +
      '.grid-4up.portrait-grid-4up { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); gap: 4mm; }' +
      '.card-slot-4up { width: 100%; height: 100%; min-width: 0; min-height: 0; display: flex; align-items: center; justify-content: center; }' +
      '.grid-4up .card-item { flex-shrink: 0; transform: scale(0.66); transform-origin: center center; }' +
      '.grid-4up.portrait-grid-4up .card-item { flex-shrink: 0; transform: scale(0.88); transform-origin: center center; }' +
      (extraStyleCss || '') +
      '@media print { body { background: #fff; padding: 0; } .sheet-wrap { display: block; gap: 0; padding-bottom: 0; } .sheet-wrap > .page-break, .a4-4up-sheet { box-shadow: none !important; page-break-after: always; break-after: page; } .sheet-wrap > .page-break:last-child, .a4-4up-sheet:last-child { page-break-after: auto; break-after: auto; } .page-break { page-break-after: always; break-after: page; } .a4-4up-sheet .page-break { page-break-after: auto; break-after: auto; } }' +
      '</style></head><body><div class="sheet-wrap">' + thaiBody + '</div></body></html>';
  }

  function openPreviewModal(doc, containerEl, onToast) {
    if (!containerEl) return;
    const htmlDoc = buildPrintableHtmlDoc(doc.title, doc.bodyHtml, doc.pageSizeCss, doc.extraStyleCss || '');
    containerEl.innerHTML = '';

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop z-print';
    backdrop.onclick = function () { containerEl.innerHTML = ''; };

    const box = document.createElement('div');
    box.className = 'modal-box wide';
    box.onclick = function (e) { e.stopPropagation(); };

    const header = document.createElement('div');
    header.className = 'modal-header';

    const titleWrap = document.createElement('div');
    titleWrap.innerHTML =
      '<div style="font-weight:700;font-size:15px;">' + escapeHtml(doc.title) + '</div>' +
      '<div style="font-size:11.5px;color:#d1fae5;">กด "พิมพ์เอกสาร / บันทึกเป็น PDF" เพื่อสั่งพิมพ์หรือเลือก Save as PDF</div>';

    const actions = document.createElement('div');
    actions.className = 'row-wrap';

    const printBtn = document.createElement('button');
    printBtn.type = 'button';
    printBtn.className = 'btn btn-amber btn-sm';
    printBtn.textContent = '🖨 พิมพ์ / บันทึก PDF';

    const downloadHtmlBtn = document.createElement('button');
    downloadHtmlBtn.type = 'button';
    downloadHtmlBtn.className = 'btn btn-white btn-sm';
    downloadHtmlBtn.textContent = '⬇ ดาวน์โหลดเอกสาร (.html)';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn btn-rose-solid btn-sm';
    closeBtn.textContent = '✕ ปิด';
    closeBtn.onclick = function () { containerEl.innerHTML = ''; };

    actions.appendChild(printBtn);
    actions.appendChild(downloadHtmlBtn);
    actions.appendChild(closeBtn);
    header.appendChild(titleWrap);
    header.appendChild(actions);

    const iframe = document.createElement('iframe');
    iframe.className = 'print-iframe';
    iframe.title = doc.title;
    iframe.srcdoc = htmlDoc;

    printBtn.onclick = function () {
      try {
        if (iframe.contentWindow) {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
          return;
        }
      } catch (_err) {
        // fallback below
      }
      if (onToast) onToast('กรุณากดดาวน์โหลดเอกสารเพื่อสั่งพิมพ์', 'error');
    };

    downloadHtmlBtn.onclick = function () {
      const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = (doc.title.replace(/[\\/:*?"<>|]+/g, '_').trim() || 'document') + '.html';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    };

    box.appendChild(header);
    box.appendChild(iframe);
    backdrop.appendChild(box);
    containerEl.appendChild(backdrop);
  }

  const TEAM_QR_PREFIX = 'MAKHA70:REG:';
  const JUDGE_QR_PREFIX = 'MAKHA70:JDG:';
  const qrDataUrlCache = {};

  function encodeTeamQrPayload(regId) {
    return TEAM_QR_PREFIX + String(regId == null ? '' : regId).trim();
  }

  function normalizeAsciiDigits(val) {
    return String(val == null ? '' : val).replace(/[๐-๙]/g, function (ch) {
      return String('๐๑๒๓๔๕๖๗๘๙'.indexOf(ch));
    });
  }

  function buildJudgeQrLoginUrl(qrToken) {
    const cleanToken = String(qrToken == null ? '' : qrToken).trim();
    if (!cleanToken) return '';
    try {
      if (global.location) {
        const base = global.location.origin + (global.location.pathname || '/');
        const url = new URL(base);
        url.searchParams.set('judgeQr', cleanToken);
        return url.toString();
      }
    } catch (_err) {
      // fall back to prefix
    }
    return JUDGE_QR_PREFIX + cleanToken;
  }

  function parseJudgeQrPayload(rawValue) {
    const trimmed = String(rawValue == null ? '' : rawValue).trim();
    if (!trimmed) return null;
    let candidate = '';
    if (trimmed.toUpperCase().indexOf(JUDGE_QR_PREFIX) === 0) {
      candidate = trimmed.slice(JUDGE_QR_PREFIX.length).trim();
    } else if (/^https?:\/\//i.test(trimmed)) {
      try {
        const parsed = new URL(trimmed);
        candidate = String(parsed.searchParams.get('judgeQr') || parsed.searchParams.get('jqr') || '').trim();
        if (!candidate && parsed.hash) {
          const hm = parsed.hash.match(/(?:judgeQr|jqr)=([^&]+)/i);
          if (hm && hm[1]) candidate = decodeURIComponent(hm[1]).trim();
        }
      } catch (_err) {
        return null;
      }
    } else {
      candidate = trimmed;
    }
    return /^[A-Za-z0-9_-]{12,128}$/.test(candidate) ? candidate : null;
  }

  function parseTeamQrPayload(rawValue) {
    const trimmed = normalizeAsciiDigits(String(rawValue == null ? '' : rawValue).trim());
    if (!trimmed) return null;
    if (trimmed.toUpperCase().indexOf(TEAM_QR_PREFIX) === 0) {
      const idPart = trimmed.slice(TEAM_QR_PREFIX.length).trim();
      return idPart || null;
    }
    if (/^https?:\/\//i.test(trimmed)) {
      try {
        const parsed = new URL(trimmed);
        const qId = parsed.searchParams.get('regId') || parsed.searchParams.get('reg') || parsed.searchParams.get('registrationId');
        if (qId && qId.trim()) return normalizeAsciiDigits(qId.trim());
        const hashMatch = parsed.hash.match(/reg(?:Id)?=([^&]+)/i);
        if (hashMatch && hashMatch[1]) return normalizeAsciiDigits(decodeURIComponent(hashMatch[1]).trim());
      } catch (_err) {
        // ignore invalid URL
      }
    }
    return trimmed;
  }

  function renderQrCanvasDataUrl(payload, targetPx) {
    if (!payload) return '';
    const sizePx = targetPx || 180;
    const cacheKey = payload + '__' + sizePx;
    if (qrDataUrlCache[cacheKey]) return qrDataUrlCache[cacheKey];

    const qrLib = global.MakhaQRCodeLib;
    if (!qrLib || typeof qrLib.create !== 'function') return '';
    try {
      const qr = qrLib.create(payload, { errorCorrectionLevel: 'M' });
      const moduleCount = qr.modules.size;
      const quietModules = 2;
      const totalModules = moduleCount + quietModules * 2;
      const cellPx = Math.max(3, Math.floor(sizePx / totalModules));
      const canvasSize = totalModules * cellPx;

      const canvas = document.createElement('canvas');
      canvas.width = canvasSize;
      canvas.height = canvasSize;
      const ctx = canvas.getContext('2d');
      if (!ctx) return '';

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvasSize, canvasSize);
      ctx.fillStyle = '#000000';

      for (let row = 0; row < moduleCount; row += 1) {
        for (let col = 0; col < moduleCount; col += 1) {
          if (qr.modules.get(row, col)) {
            ctx.fillRect((col + quietModules) * cellPx, (row + quietModules) * cellPx, cellPx, cellPx);
          }
        }
      }
      const dataUrl = canvas.toDataURL('image/png');
      qrDataUrlCache[cacheKey] = dataUrl;
      return dataUrl;
    } catch (_err) {
      return '';
    }
  }

  function getTeamQrDataUrl(regId, targetPx) {
    const cleanId = String(regId == null ? '' : regId).trim();
    if (!cleanId) return '';
    return renderQrCanvasDataUrl(encodeTeamQrPayload(cleanId), targetPx || 180);
  }

  function getJudgeQrDataUrl(qrToken, targetPx) {
    const payload = buildJudgeQrLoginUrl(qrToken);
    if (!payload) return '';
    return renderQrCanvasDataUrl(payload, targetPx || 220);
  }

  global.MakhaPrint = {
    escapeHtml: escapeHtml,
    safeImageUrl: safeImageUrl,
    safeMediaUrl: safeMediaUrl,
    parseYouTubeVideoId: parseYouTubeVideoId,
    toThaiDigits: toThaiDigits,
    formatCertNumber: formatCertNumber,
    calculateNormalizedScore: calculateNormalizedScore,
    getMedalTier: getMedalTier,
    buildCardSheetsHtml: buildCardSheetsHtml,
    openPreviewModal: openPreviewModal,
    encodeTeamQrPayload: encodeTeamQrPayload,
    parseTeamQrPayload: parseTeamQrPayload,
    getTeamQrDataUrl: getTeamQrDataUrl,
    buildJudgeQrLoginUrl: buildJudgeQrLoginUrl,
    parseJudgeQrPayload: parseJudgeQrPayload,
    getJudgeQrDataUrl: getJudgeQrDataUrl,
  };
})(window);
