import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Eye,
  EyeOff,
  Flashlight,
  ImagePlus,
  KeyRound,
  QrCode,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  decodeQrFromCanvasSource,
  decodeQrFromImageFile,
  normalizeAsciiDigits,
  parseJudgeQrPayload,
  playQrScanBeep,
} from '../utils/qrCheckin';

export interface JudgeQrLookupProfile {
  id: string;
  name: string;
  position: string;
  competitionId: string;
  level: string;
  photoUrl: string;
}

interface JudgeQrLoginModalProps {
  isOpen: boolean;
  initialToken?: string | null;
  competitions: Array<{ id: string; name: string }>;
  onClose: () => void;
  onLookupToken: (token: string) => Promise<{ ok: boolean; judge?: JudgeQrLookupProfile; error?: string }>;
  onLoginWithPin: (token: string, pin: string) => Promise<{ ok: boolean; error?: string }>;
}

export const JudgeQrLoginModal: React.FC<JudgeQrLoginModalProps> = ({
  isOpen,
  initialToken,
  competitions,
  onClose,
  onLookupToken,
  onLoginWithPin,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const workCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const scanBusyRef = useRef(false);
  const pinInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'active' | 'error'>('idle');
  const [cameraError, setCameraError] = useState('');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [scanNotice, setScanNotice] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);

  const [activeToken, setActiveToken] = useState<string>('');
  const [matchedJudge, setMatchedJudge] = useState<JudgeQrLookupProfile | null>(null);
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState('');
  const [submittingPin, setSubmittingPin] = useState(false);

  const stopCamera = useCallback(() => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    scanBusyRef.current = false;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchEnabled(false);
    setTorchSupported(false);
  }, []);

  const verifyScannedToken = useCallback(
    async (rawPayload: string, fromCamera = false) => {
      const token = parseJudgeQrPayload(rawPayload);
      if (!token) {
        if (!fromCamera) {
          setScanNotice('QR Code หรือลิงก์นี้ไม่ใช่บัตรประจำตัวกรรมการตัดสิน');
        }
        return false;
      }
      setLookupBusy(true);
      setScanNotice('');
      try {
        const res = await onLookupToken(token);
        if (!res.ok || !res.judge) {
          setScanNotice(res.error || 'ไม่พบข้อมูลบัตรกรรมการหรือ QR Code นี้ถูกยกเลิกแล้ว');
          return false;
        }
        playQrScanBeep();
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(90);
        }
        stopCamera();
        setActiveToken(token);
        setMatchedJudge(res.judge);
        setPin('');
        setPinError('');
        setManualInput('');
        return true;
      } finally {
        setLookupBusy(false);
      }
    },
    [onLookupToken, stopCamera]
  );

  const startCamera = useCallback(async () => {
    stopCamera();
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      setCameraState('error');
      setCameraError(
        'เบราว์เซอร์หรือการเชื่อมต่อนี้ไม่รองรับการเปิดกล้องสด กรุณาใช้งานผ่าน HTTPS หรือใช้ปุ่มถ่ายภาพ/เลือกรูป QR ด้านล่าง'
      );
      return;
    }

    setCameraState('starting');
    setCameraError('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      const videoEl = videoRef.current;
      if (!videoEl) {
        stopCamera();
        return;
      }

      videoEl.srcObject = stream;
      videoEl.setAttribute('playsinline', 'true');
      await videoEl.play().catch(() => {});

      const videoTrack = stream.getVideoTracks()[0];
      const capabilities =
        videoTrack && typeof videoTrack.getCapabilities === 'function'
          ? (videoTrack.getCapabilities() as MediaTrackCapabilities & { torch?: boolean })
          : null;
      setTorchSupported(Boolean(capabilities?.torch));

      setCameraState('active');

      if (!workCanvasRef.current) {
        workCanvasRef.current = document.createElement('canvas');
      }

      scanTimerRef.current = window.setInterval(() => {
        if (scanBusyRef.current) return;
        const vid = videoRef.current;
        const canvas = workCanvasRef.current;
        if (!vid || !canvas || vid.readyState < 2 || vid.videoWidth === 0) return;

        scanBusyRef.current = true;
        void decodeQrFromCanvasSource(vid, canvas)
          .then(async (raw) => {
            if (raw) {
              await verifyScannedToken(raw, true);
            }
          })
          .catch(() => {})
          .finally(() => {
            scanBusyRef.current = false;
          });
      }, 160);
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'ไม่ได้รับอนุญาตให้เข้าถึงกล้อง กรุณากดอนุญาตการใช้กล้อง หรือใช้ปุ่มถ่ายภาพ/เลือกรูป QR ด้านล่าง'
          : err instanceof Error && err.name === 'NotFoundError'
          ? 'ไม่พบอุปกรณ์กล้องบนเครื่องนี้ กรุณาใช้ปุ่มเลือกรูป QR Code หรือวางลิงก์จากบัตรแทน'
          : 'ไม่สามารถเปิดกล้องได้ กรุณาตรวจสอบสิทธิ์กล้องหรือใช้ปุ่มถ่ายภาพ/เลือกรูป QR';
      setCameraState('error');
      setCameraError(msg);
      stopCamera();
    }
  }, [facingMode, stopCamera, verifyScannedToken]);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setActiveToken('');
      setMatchedJudge(null);
      setPin('');
      setShowPin(false);
      setPinError('');
      setScanNotice('');
      setManualInput('');
      return;
    }

    if (initialToken && initialToken.trim()) {
      void verifyScannedToken(initialToken.trim(), false);
      return () => stopCamera();
    }

    if (!matchedJudge) {
      void startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, initialToken, matchedJudge, startCamera, stopCamera, verifyScannedToken]);

  useEffect(() => {
    if (isOpen && matchedJudge) {
      const t = window.setTimeout(() => pinInputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [isOpen, matchedJudge]);

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || typeof track.applyConstraints !== 'function') return;
    const nextTorch = !torchEnabled;
    try {
      await track.applyConstraints({
        advanced: [{ torch: nextTorch } as MediaTrackConstraintSet],
      });
      setTorchEnabled(nextTorch);
    } catch {
      setScanNotice('อุปกรณ์นี้ไม่รองรับการเปิดไฟฉายขณะสแกน');
    }
  };

  const handleFileUploadQr = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    setScanNotice('');
    try {
      const decoded = await decodeQrFromImageFile(file);
      if (!decoded) {
        setScanNotice('ไม่พบ QR Code ในภาพที่เลือก กรุณาลองถ่ายให้คมชัดและเห็นกรอบ QR ครบถ้วน');
        return;
      }
      await verifyScannedToken(decoded, false);
    } catch {
      setScanNotice('ไม่สามารถอ่านไฟล์ภาพ QR Code ได้');
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    await verifyScannedToken(manualInput.trim(), false);
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = normalizeAsciiDigits(pin).trim();
    if (!/^\d{4,6}$/.test(cleanPin)) {
      setPinError('กรุณากรอกรหัส PIN ตัวเลข 4–6 หลัก');
      return;
    }
    setPinError('');
    setSubmittingPin(true);
    try {
      const res = await onLoginWithPin(activeToken, cleanPin);
      if (!res.ok) {
        setPinError(res.error || 'รหัส PIN ไม่ถูกต้อง');
      }
    } finally {
      setSubmittingPin(false);
    }
  };

  if (!isOpen) return null;

  const compName = matchedJudge
    ? matchedJudge.competitionId === 'comp-3' || matchedJudge.competitionId === 'comp-4'
      ? 'การร้องเพลงไทยลูกทุ่งส่งเสริมคุณธรรม (ชาย–หญิง)'
      : competitions.find((c) => c.id === matchedJudge.competitionId)?.name || matchedJudge.competitionId
    : '';

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[94vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-gradient-to-r from-indigo-700 via-indigo-600 to-sky-600 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              {matchedJudge ? <KeyRound className="w-5 h-5" /> : <QrCode className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-base sm:text-lg truncate">
                {matchedJudge ? 'ยืนยัน PIN เข้าสู่ระบบกรรมการ' : 'สแกน QR Code บัตรกรรมการ'}
              </h3>
              <p className="text-xs text-indigo-100 truncate">
                {matchedJudge
                  ? 'กรอกรหัส PIN 4–6 หลักเพื่อยืนยันตัวตนก่อนเข้าให้คะแนน'
                  : 'สแกน QR บนบัตรประจำตัวกรรมการตัดสิน หรืออัปโหลดภาพบัตร'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0"
            aria-label="ปิดหน้าต่างเข้าสู่ระบบกรรมการ"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {!matchedJudge ? (
            <>
              <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-[4/3] max-h-[320px] w-full flex items-center justify-center border border-slate-200">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className={`w-full h-full object-cover ${cameraState === 'active' ? 'opacity-100' : 'opacity-25'}`}
                />

                {cameraState === 'active' && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="w-48 h-48 sm:w-56 sm:h-56 rounded-2xl border-2 border-emerald-400/90 shadow-[0_0_0_9999px_rgba(15,23,42,0.38)] relative">
                      <span className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-xl" />
                      <span className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-xl" />
                      <span className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-xl" />
                      <span className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-xl" />
                    </div>
                  </div>
                )}

                {(cameraState === 'starting' || lookupBusy) && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white gap-2 bg-slate-900/65">
                    <Camera className="w-9 h-9 text-sky-300 animate-pulse" />
                    <span className="text-sm font-bold">
                      {lookupBusy ? 'กำลังตรวจสอบข้อมูลบัตรกรรมการ...' : 'กำลังเปิดกล้อง...'}
                    </span>
                  </div>
                )}

                {cameraState === 'error' && !lookupBusy && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-5 bg-slate-900/85 text-white gap-3">
                    <Camera className="w-10 h-10 text-amber-300" />
                    <p className="text-xs sm:text-sm text-slate-200 max-w-md leading-relaxed">
                      {cameraError}
                    </p>
                    <button
                      type="button"
                      onClick={() => void startCamera()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>ลองเปิดกล้องอีกครั้ง</span>
                    </button>
                  </div>
                )}

                {cameraState === 'active' && (
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/75 text-emerald-300 px-3 py-1 text-[11px] font-bold">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span>วาง QR บัตรกรรมการในกรอบ</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {torchSupported && (
                        <button
                          type="button"
                          onClick={() => void handleToggleTorch()}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                            torchEnabled
                              ? 'bg-amber-400 text-slate-900'
                              : 'bg-slate-900/75 text-white hover:bg-slate-800'
                          }`}
                        >
                          <Flashlight className="w-3.5 h-3.5" />
                          <span>ไฟฉาย</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                        }
                        className="inline-flex items-center gap-1 rounded-full bg-slate-900/75 hover:bg-slate-800 text-white px-3 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>สลับกล้อง</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {scanNotice && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-rose-700 flex items-center justify-between gap-2">
                  <span>{scanNotice}</span>
                  <button
                    type="button"
                    onClick={() => setScanNotice('')}
                    className="text-rose-500 hover:text-rose-700 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="space-y-2.5">
                <label className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 px-4 py-3 text-xs sm:text-sm font-bold cursor-pointer transition">
                  <ImagePlus className="w-4 h-4 shrink-0" />
                  <span>ถ่ายภาพ / เลือกรูป QR Code บนบัตรกรรมการ</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileUploadQr}
                    className="hidden"
                  />
                </label>

                <form onSubmit={handleManualSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    placeholder="หรือวางลิงก์ / รหัสจาก QR บัตรกรรมการ"
                    className="flex-1 min-w-0 rounded-2xl border border-slate-200 px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 focus:bg-white outline-none focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={lookupBusy}
                    className="rounded-2xl bg-slate-800 hover:bg-slate-900 text-white px-4 py-2.5 text-xs sm:text-sm font-bold cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    ตรวจสอบ
                  </button>
                </form>
              </div>
            </>
          ) : (
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 flex items-center gap-3.5">
                {matchedJudge.photoUrl ? (
                  <img
                    src={matchedJudge.photoUrl}
                    alt={matchedJudge.name}
                    className="w-16 h-20 rounded-xl object-cover object-top border border-indigo-200 shrink-0 bg-white"
                  />
                ) : (
                  <div className="w-16 h-20 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-extrabold text-xl shrink-0 border border-indigo-200">
                    ก
                  </div>
                )}
                <div className="min-w-0 space-y-1">
                  <div className="text-base font-extrabold text-slate-900 truncate">
                    {matchedJudge.name}
                  </div>
                  <div className="text-xs font-bold text-indigo-700">
                    {matchedJudge.position}
                  </div>
                  <div className="text-xs text-slate-600 leading-snug">
                    {compName}
                    {matchedJudge.level ? ` • ${matchedJudge.level}` : ''}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  รหัส PIN ยืนยันตัวตน (ตัวเลข 4–6 หลัก)
                </label>
                <div className="relative">
                  <input
                    ref={pinInputRef}
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={pin}
                    onChange={(e) => {
                      const next = normalizeAsciiDigits(e.target.value).replace(/\D/g, '').slice(0, 6);
                      setPin(next);
                      if (pinError) setPinError('');
                    }}
                    placeholder="กรอกรหัส PIN 4–6 หลัก"
                    className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 pr-11 text-center text-lg font-extrabold tracking-[0.35em] text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label={showPin ? 'ซ่อน PIN' : 'แสดง PIN'}
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  หากผู้ดูแลระบบไม่ได้กำหนดรหัสเอง ให้ใช้เลขท้ายเบอร์โทร 6 หลัก (หรือรหัสเริ่มต้น 1234 หากไม่มีเบอร์โทร) — ใส่ผิดครบ 5 ครั้ง ระบบจะล็อก 5 นาที
                </p>
              </div>

              {pinError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-rose-700">
                  {pinError}
                </div>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMatchedJudge(null);
                    setActiveToken('');
                    setPin('');
                    setPinError('');
                    setScanNotice('');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-3 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>สแกนบัตรอื่น</span>
                </button>
                <button
                  type="submit"
                  disabled={submittingPin}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white px-4 py-3 text-sm font-extrabold shadow-sm cursor-pointer whitespace-nowrap"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{submittingPin ? 'กำลังยืนยัน...' : 'ยืนยันเข้าสู่ระบบกรรมการ'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
