import QRCode from 'qrcode';
import jsQR from 'jsqr';

export const TEAM_QR_PREFIX = 'MAKHA70:REG:';

const qrDataUrlCache = new Map<string, string>();

export function encodeTeamQrPayload(regId: string): string {
  return `${TEAM_QR_PREFIX}${String(regId || '').trim()}`;
}

function normalizeAsciiDigits(val: string): string {
  return String(val || '').replace(/[๐-๙]/g, (ch) => String('๐๑๒๓๔๕๖๗๘๙'.indexOf(ch)));
}

export function parseTeamQrPayload(rawValue: string): string | null {
  const trimmed = normalizeAsciiDigits(String(rawValue || '').trim());
  if (!trimmed) return null;

  if (trimmed.toUpperCase().startsWith(TEAM_QR_PREFIX)) {
    const idPart = trimmed.slice(TEAM_QR_PREFIX.length).trim();
    return idPart || null;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const qId =
        parsed.searchParams.get('regId') ||
        parsed.searchParams.get('reg') ||
        parsed.searchParams.get('registrationId');
      if (qId && qId.trim()) return normalizeAsciiDigits(qId.trim());
      const hashMatch = parsed.hash.match(/reg(?:Id)?=([^&]+)/i);
      if (hashMatch && hashMatch[1]) return normalizeAsciiDigits(decodeURIComponent(hashMatch[1]).trim());
    } catch {
      // ignore invalid URL and fall through
    }
  }

  return trimmed;
}

export function getTeamQrDataUrl(regId: string, targetPx = 180): string {
  const cleanId = String(regId || '').trim();
  if (!cleanId) return '';
  const payload = encodeTeamQrPayload(cleanId);
  const cacheKey = `${payload}__${targetPx}`;
  const cached = qrDataUrlCache.get(cacheKey);
  if (cached) return cached;

  try {
    const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' });
    const moduleCount = qr.modules.size;
    const quietModules = 2;
    const totalModules = moduleCount + quietModules * 2;
    const cellPx = Math.max(3, Math.floor(targetPx / totalModules));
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
          ctx.fillRect(
            (col + quietModules) * cellPx,
            (row + quietModules) * cellPx,
            cellPx,
            cellPx
          );
        }
      }
    }

    const dataUrl = canvas.toDataURL('image/png');
    qrDataUrlCache.set(cacheKey, dataUrl);
    return dataUrl;
  } catch {
    return '';
  }
}

type BarcodeDetectorLike = {
  detect: (source: CanvasImageSource) => Promise<Array<{ rawValue?: string }>>;
};

type BarcodeDetectorCtor = new (opts?: { formats?: string[] }) => BarcodeDetectorLike;

let cachedBarcodeDetector: BarcodeDetectorLike | null | undefined;

function getNativeQrDetector(): BarcodeDetectorLike | null {
  if (cachedBarcodeDetector !== undefined) return cachedBarcodeDetector;
  try {
    const Ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
    if (typeof Ctor === 'function') {
      cachedBarcodeDetector = new Ctor({ formats: ['qr_code'] });
      return cachedBarcodeDetector;
    }
  } catch {
    // ignore unsupported BarcodeDetector
  }
  cachedBarcodeDetector = null;
  return null;
}

export async function decodeQrFromCanvasSource(
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  workCanvas: HTMLCanvasElement
): Promise<string | null> {
  const srcWidth =
    source instanceof HTMLVideoElement
      ? source.videoWidth
      : source instanceof HTMLImageElement
      ? source.naturalWidth || source.width
      : source.width;
  const srcHeight =
    source instanceof HTMLVideoElement
      ? source.videoHeight
      : source instanceof HTMLImageElement
      ? source.naturalHeight || source.height
      : source.height;

  if (!srcWidth || !srcHeight) return null;

  const detector = getNativeQrDetector();
  if (detector) {
    try {
      const detected = await detector.detect(source);
      const hit = detected.find((item) => item.rawValue && item.rawValue.trim().length > 0);
      if (hit?.rawValue) {
        return hit.rawValue.trim();
      }
    } catch {
      // fall back to jsQR
    }
  }

  const maxSide = 720;
  const scale = Math.min(1, maxSide / Math.max(srcWidth, srcHeight));
  const targetW = Math.max(1, Math.round(srcWidth * scale));
  const targetH = Math.max(1, Math.round(srcHeight * scale));

  if (workCanvas.width !== targetW || workCanvas.height !== targetH) {
    workCanvas.width = targetW;
    workCanvas.height = targetH;
  }

  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(source, 0, 0, targetW, targetH);
  const imageData = ctx.getImageData(0, 0, targetW, targetH);
  const decoded = jsQR(imageData.data, targetW, targetH, {
    inversionAttempts: 'attemptBoth'
  });
  return decoded?.data ? decoded.data.trim() : null;
}

export async function decodeQrFromImageFile(file: File): Promise<string | null> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
      el.src = objectUrl;
    });
    const canvas = document.createElement('canvas');
    return await decodeQrFromCanvasSource(img, canvas);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function playQrScanBeep(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
    setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 250);
  } catch {
    // ignore audio restrictions
  }
}
