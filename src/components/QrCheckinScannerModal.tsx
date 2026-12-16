import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Camera,
  CheckCircle2,
  Clock,
  Edit3,
  Flashlight,
  ImagePlus,
  QrCode,
  RefreshCw,
  RotateCcw,
  School,
  Search,
  UserCheck,
  UserX,
  Users,
  X,
  XCircle
} from 'lucide-react';
import {
  decodeQrFromCanvasSource,
  decodeQrFromImageFile,
  parseTeamQrPayload,
  playQrScanBeep
} from '../utils/qrCheckin';

export interface QrScannerStudent {
  name: string;
  photoUrl?: string;
}

export interface QrScannerCoach {
  name: string;
  photoUrl?: string;
}

export interface QrScannerRegistration {
  id: string;
  schoolId: string;
  competitionId: string;
  level: string;
  students: QrScannerStudent[];
  coaches: Array<QrScannerCoach | string>;
  qualifyingSong?: string;
  finalSong?: string;
}

export interface QrScannerSchool {
  id: string;
  name: string;
  schoolCode: string;
}

export interface QrScannerCompetition {
  id: string;
  name: string;
  type: string;
  requiresSongs?: boolean;
}

export interface QrScannerSchedule {
  venue: string;
  dateLabel?: string;
  timeRange: string;
}

export interface QrScannerCheckInRecord {
  checkedIn: boolean;
  checkedInAt?: string;
  updatedBy?: string;
}

export interface QrScannerTrophyCheckInRecord {
  status: 'registered' | 'received';
  checkedIn: boolean;
  checkedInAt?: string;
  receivedAt?: string;
  updatedBy?: string;
  recipientName?: string;
  note?: string;
}

interface RecentScanEntry {
  regId: string;
  schoolName: string;
  compName: string;
  level: string;
  scannedAt: string;
}

interface QrCheckinScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: 'competition' | 'trophy';
  registrations: QrScannerRegistration[];
  schools: QrScannerSchool[];
  competitions: QrScannerCompetition[];
  schedules: Record<string, QrScannerSchedule>;
  checkIns: Record<string, QrScannerCheckInRecord>;
  absentRegs: Record<string, boolean>;
  evalMeta: Record<string, { status?: string; approved?: boolean }>;
  trophyCheckIns?: Record<string, QrScannerTrophyCheckInRecord>;
  trophyScheduleLookup?: Record<string, number>;
  rankedEntryByRegId?: Record<string, { rankNum: number | null; score: number; hasScore: boolean }>;
  onCheckinAction: (
    reg: QrScannerRegistration,
    status: 'checked_in' | 'pending' | 'absent'
  ) => Promise<boolean>;
  onTrophyAction?: (
    reg: QrScannerRegistration,
    status: 'registered' | 'received' | 'pending',
    recipientName?: string
  ) => Promise<boolean>;
  onEditRegistration: (reg: QrScannerRegistration) => void;
}

export const QrCheckinScannerModal: React.FC<QrCheckinScannerModalProps> = ({
  isOpen,
  onClose,
  mode = 'competition',
  registrations,
  schools,
  competitions,
  schedules,
  checkIns,
  absentRegs,
  evalMeta,
  trophyCheckIns = {},
  trophyScheduleLookup = {},
  rankedEntryByRegId = {},
  onCheckinAction,
  onTrophyAction,
  onEditRegistration
}) => {
  const isTrophyMode = mode === 'trophy';
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const workCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const scanBusyRef = useRef(false);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'active' | 'error'>('idle');
  const [cameraError, setCameraError] = useState('');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [scanNotice, setScanNotice] = useState('');
  const [matchedRegId, setMatchedRegId] = useState<string | null>(null);
  const [submittingStatus, setSubmittingStatus] = useState<
    'checked_in' | 'pending' | 'absent' | 'registered' | 'received' | null
  >(null);
  const [recipientNameInput, setRecipientNameInput] = useState('');
  const [recentScans, setRecentScans] = useState<RecentScanEntry[]>([]);

  const matchedReg = matchedRegId
    ? registrations.find((r) => r.id === matchedRegId) || null
    : null;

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

  const handleDecodedPayload = useCallback(
    (rawPayload: string) => {
      const regId = parseTeamQrPayload(rawPayload);
      if (!regId) {
        setScanNotice('ไม่พบรหัสทีมใน QR Code นี้');
        return false;
      }
      const found = registrations.find(
        (r) => r.id === regId || r.id.toLowerCase() === regId.toLowerCase()
      );
      if (!found) {
        setScanNotice(`ไม่พบข้อมูลทีมรหัส "${regId}" ในระบบ`);
        return false;
      }

      playQrScanBeep();
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(90);
      }

      const sch = schools.find((s) => s.id === found.schoolId);
      const comp = competitions.find((c) => c.id === found.competitionId);
      setScanNotice('');
      setMatchedRegId(found.id);
      setRecentScans((prev) => {
        const nextEntry: RecentScanEntry = {
          regId: found.id,
          schoolName: sch?.name || '-',
          compName: comp?.name || '-',
          level: found.level,
          scannedAt: new Date().toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          })
        };
        return [nextEntry, ...prev.filter((p) => p.regId !== found.id)].slice(0, 6);
      });
      return true;
    },
    [registrations, schools, competitions]
  );

  const startCamera = useCallback(async () => {
    stopCamera();
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      setCameraState('error');
      setCameraError(
        'เบราว์เซอร์หรือการเชื่อมต่อนี้ไม่รองรับการเปิดกล้องสด (กรุณาใช้งานผ่าน HTTPS หรือใช้ปุ่มถ่ายภาพ/เลือกรูป QR ด้านล่าง)'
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
          height: { ideal: 720 }
        },
        audio: false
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
          .then((raw) => {
            if (raw) {
              const ok = handleDecodedPayload(raw);
              if (ok) {
                stopCamera();
              }
            }
          })
          .catch(() => {})
          .finally(() => {
            scanBusyRef.current = false;
          });
      }, 150);
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'ไม่ได้รับอนุญาตให้เข้าถึงกล้อง กรุณากดอนุญาตการใช้กล้องในเบราว์เซอร์ หรือใช้ปุ่มถ่ายภาพ/เลือกรูป QR'
          : err instanceof Error && err.name === 'NotFoundError'
          ? 'ไม่พบอุปกรณ์กล้องบนเครื่องนี้ กรุณาใช้ปุ่มเลือกรูป QR Code หรือกรอกรหัสทีมแทน'
          : 'ไม่สามารถเปิดกล้องได้ กรุณาตรวจสอบสิทธิ์กล้องหรือใช้ปุ่มถ่ายภาพ/เลือกรูป QR';
      setCameraState('error');
      setCameraError(msg);
      stopCamera();
    }
  }, [facingMode, handleDecodedPayload, stopCamera]);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setMatchedRegId(null);
      setScanNotice('');
      setManualInput('');
      setRecipientNameInput('');
      return;
    }
    if (!matchedRegId) {
      void startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, matchedRegId, startCamera, stopCamera]);

  useEffect(() => {
    if (!isTrophyMode || !matchedRegId) {
      setRecipientNameInput('');
      return;
    }
    setRecipientNameInput(trophyCheckIns[matchedRegId]?.recipientName || '');
  }, [isTrophyMode, matchedRegId, trophyCheckIns]);

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || typeof track.applyConstraints !== 'function') return;
    const nextTorch = !torchEnabled;
    try {
      await track.applyConstraints({
        advanced: [{ torch: nextTorch } as MediaTrackConstraintSet]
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
      handleDecodedPayload(decoded);
    } catch {
      setScanNotice('ไม่สามารถอ่านไฟล์ภาพ QR Code ได้');
    }
  };

  const handleManualLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    const ok = handleDecodedPayload(manualInput.trim());
    if (ok) setManualInput('');
  };

  const handleConfirmAction = async (status: 'checked_in' | 'pending' | 'absent') => {
    if (!matchedReg) return;
    setSubmittingStatus(status);
    try {
      await onCheckinAction(matchedReg, status);
    } finally {
      setSubmittingStatus(null);
    }
  };

  const handleConfirmTrophyAction = async (status: 'registered' | 'received' | 'pending') => {
    if (!matchedReg || !onTrophyAction) return;
    setSubmittingStatus(status);
    try {
      await onTrophyAction(matchedReg, status, recipientNameInput.trim());
    } finally {
      setSubmittingStatus(null);
    }
  };

  if (!isOpen) return null;

  const matchedSchool = matchedReg ? schools.find((s) => s.id === matchedReg.schoolId) : null;
  const matchedComp = matchedReg ? competitions.find((c) => c.id === matchedReg.competitionId) : null;
  const matchedSched = matchedReg
    ? schedules[`${matchedReg.competitionId}__${matchedReg.level}`] || {
        venue: 'กำหนดในวันงาน',
        timeRange: '08.30 น. เป็นต้นไป'
      }
    : null;
  const isAbsent = matchedReg ? Boolean(absentRegs[matchedReg.id]) : false;
  const isCheckedIn = matchedReg ? !isAbsent && Boolean(checkIns[matchedReg.id]?.checkedIn) : false;
  const checkedRecord = matchedReg ? checkIns[matchedReg.id] : undefined;
  const metaApproved = matchedReg
    ? Boolean(evalMeta[`${matchedReg.competitionId}__${matchedReg.level}`]?.approved)
    : false;
  const rankedInfo = matchedReg ? rankedEntryByRegId[matchedReg.id] : undefined;
  const isTop5Eligible = Boolean(
    !isAbsent && rankedInfo?.hasScore && rankedInfo.rankNum && rankedInfo.rankNum >= 1 && rankedInfo.rankNum <= 5
  );
  const trophyOrderNum =
    matchedReg && isTop5Eligible && rankedInfo?.rankNum
      ? trophyScheduleLookup[`${matchedReg.competitionId}__${matchedReg.level.trim()}__${rankedInfo.rankNum}`]
      : undefined;
  const trophyRecord = matchedReg ? trophyCheckIns[matchedReg.id] : undefined;
  const isTrophyReceived = Boolean(trophyRecord && trophyRecord.status === 'received');
  const isTrophyRegistered = Boolean(
    trophyRecord && (trophyRecord.status === 'registered' || trophyRecord.status === 'received' || trophyRecord.checkedIn)
  );
  const getTrophyAwardLabel = (rankNum?: number | null) => {
    if (rankNum === 1) return 'รางวัลชนะเลิศ (ลำดับที่ 1)';
    if (rankNum === 2) return 'รองชนะเลิศอันดับ 1 (ลำดับที่ 2)';
    if (rankNum === 3) return 'รองชนะเลิศอันดับ 2 (ลำดับที่ 3)';
    if (rankNum === 4) return 'รางวัลชมเชยอันดับ 1 (ลำดับที่ 4)';
    if (rankNum === 5) return 'รางวัลชมเชยอันดับ 2 (ลำดับที่ 5)';
    return 'ยังไม่มีลำดับรับโล่';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[94vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`px-5 py-4 text-white flex items-center justify-between gap-3 shrink-0 bg-gradient-to-r ${
            isTrophyMode
              ? 'from-amber-600 via-orange-600 to-amber-500'
              : 'from-indigo-700 via-indigo-600 to-sky-600'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              {isTrophyMode ? <Award className="w-6 h-6" /> : <QrCode className="w-6 h-6" />}
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-base sm:text-lg truncate">
                {isTrophyMode
                  ? 'สแกน QR Code ลงทะเบียนเข้ารับโล่รางวัล'
                  : 'สแกน QR Code ลงทะเบียนเข้าร่วมแข่งขัน'}
              </h3>
              <p className={`text-xs truncate ${isTrophyMode ? 'text-amber-50' : 'text-indigo-100'}`}>
                {isTrophyMode
                  ? 'สแกน QR รหัสทีมจากบัตรประจำตัวหรือใบสมัคร เพื่อตรวจสิทธิ์และลำดับรับโล่'
                  : 'สแกนบัตรประจำตัวผู้เข้าแข่งขัน บัตรครู หรือเอกสารใบสมัครของทีม'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0"
            aria-label="ปิดหน้าต่างสแกน QR Code"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {!matchedReg ? (
            <>
              <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-[4/3] max-h-[340px] w-full flex items-center justify-center border border-slate-200">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className={`w-full h-full object-cover ${cameraState === 'active' ? 'opacity-100' : 'opacity-25'}`}
                />

                {cameraState === 'active' && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="w-52 h-52 sm:w-60 sm:h-60 rounded-2xl border-2 border-emerald-400/90 shadow-[0_0_0_9999px_rgba(15,23,42,0.38)] relative">
                      <span className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-xl" />
                      <span className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-xl" />
                      <span className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-xl" />
                      <span className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-xl" />
                    </div>
                  </div>
                )}

                {cameraState === 'starting' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white gap-2 bg-slate-900/60">
                    <Camera className="w-9 h-9 text-sky-300 animate-pulse" />
                    <span className="text-sm font-bold">กำลังเปิดกล้องมือถือ...</span>
                  </div>
                )}

                {cameraState === 'error' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-5 bg-slate-900/85 text-white gap-3">
                    <Camera className="w-10 h-10 text-amber-300" />
                    <p className="text-xs sm:text-sm text-slate-200 max-w-md leading-relaxed">
                      {cameraError}
                    </p>
                    <button
                      type="button"
                      onClick={() => void startCamera()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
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
                      <span>วาง QR Code ให้อยู่ในกรอบสีเขียว</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {torchSupported && (
                        <button
                          type="button"
                          onClick={() => void handleToggleTorch()}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer ${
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
                        className="inline-flex items-center gap-1 rounded-full bg-slate-900/75 hover:bg-slate-800 text-white px-3 py-1 text-[11px] font-bold cursor-pointer"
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
                    className="text-rose-500 hover:text-rose-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="inline-flex items-center justify-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 px-4 py-3 text-xs sm:text-sm font-bold cursor-pointer transition">
                  <ImagePlus className="w-4 h-4" />
                  <span>ถ่ายภาพ / เลือกรูป QR Code</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileUploadQr}
                    className="hidden"
                  />
                </label>

                <form onSubmit={handleManualLookup} className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={manualInput}
                      onChange={(e) => setManualInput(e.target.value)}
                      placeholder="กรอก/วางรหัสทีม (เช่น reg-1)"
                      className="w-full rounded-2xl border border-slate-200 pl-9 pr-3 py-2.5 text-xs sm:text-sm bg-slate-50 focus:bg-white outline-none focus:border-indigo-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-2xl bg-slate-800 hover:bg-slate-900 text-white px-4 py-2.5 text-xs sm:text-sm font-bold cursor-pointer shrink-0"
                  >
                    ดึงข้อมูล
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div
                className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${
                  isTrophyMode
                    ? isTrophyReceived
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : isTrophyRegistered
                      ? 'bg-sky-50/70 border-sky-200'
                      : !isTop5Eligible
                      ? 'bg-rose-50/70 border-rose-200'
                      : 'bg-amber-50/70 border-amber-200'
                    : isCheckedIn
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : isAbsent
                    ? 'bg-rose-50/70 border-rose-200'
                    : 'bg-amber-50/70 border-amber-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-slate-500">
                      รหัสทีม: {matchedReg.id}
                    </div>
                    <h4 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 mt-0.5">
                      <School className="w-5 h-5 text-indigo-600 shrink-0" />
                      <span>{matchedSchool?.name || '-'}</span>
                    </h4>
                    <div className="text-xs font-semibold text-slate-600 mt-0.5">
                      รหัสสถานศึกษา: {matchedSchool?.schoolCode || '-'}
                    </div>
                  </div>

                  {isTrophyMode ? (
                    !isTop5Eligible ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 px-3 py-1 text-xs font-bold">
                        <AlertTriangle className="w-4 h-4" />
                        <span>ไม่เข้าเกณฑ์รับโล่ 1–5</span>
                      </span>
                    ) : isTrophyReceived ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 px-3 py-1 text-xs font-bold">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>มอบโล่รางวัลเรียบร้อย</span>
                      </span>
                    ) : isTrophyRegistered ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 text-sky-800 border border-sky-300 px-3 py-1 text-xs font-bold">
                        <UserCheck className="w-4 h-4" />
                        <span>ลงทะเบียนรับโล่แล้ว</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 px-3 py-1 text-xs font-bold">
                        <Clock className="w-4 h-4" />
                        <span>รอลงทะเบียนรับโล่</span>
                      </span>
                    )
                  ) : isAbsent ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 px-3 py-1 text-xs font-bold">
                      <UserX className="w-4 h-4" />
                      <span>ไม่เข้าร่วมแข่งขัน</span>
                    </span>
                  ) : isCheckedIn ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 px-3 py-1 text-xs font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>ลงทะเบียนแล้ว</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 px-3 py-1 text-xs font-bold">
                      <Clock className="w-4 h-4" />
                      <span>รอลงทะเบียนเข้าร่วม</span>
                    </span>
                  )}
                </div>

                {isTrophyMode && (
                  <div className="rounded-xl bg-white border border-amber-200 p-3.5 space-y-2">
                    {isTop5Eligible ? (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="text-xs font-bold text-amber-800">
                            {getTrophyAwardLabel(rankedInfo?.rankNum)}
                          </div>
                          <div className="text-xs text-slate-600">
                            คะแนนรวม: <strong className="text-slate-900 tabular-nums">{rankedInfo?.score.toFixed(2)}</strong>
                            {trophyOrderNum ? (
                              <span className="ml-2 text-slate-500">
                                · {trophyOrderNum <= 15 ? 'ช่วงที่ ๑ : รางวัลชนะเลิศ ๕ กิจกรรม (โล่รางวัลประทานสมเด็จพระสังฆราชฯ)' : 'ช่วงที่ 2 (ลำดับที่เหลือ)'}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <div className="rounded-xl bg-amber-100 border border-amber-300 px-3.5 py-2 text-center shrink-0">
                          <div className="text-[10px] font-bold text-amber-800">คิวเข้ารับโล่บนเวที</div>
                          <div className="text-xl font-extrabold text-amber-950 tabular-nums">
                            {trophyOrderNum ? `#${trophyOrderNum}` : '-'}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-2.5 text-xs sm:text-sm text-rose-800 font-semibold">
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <span>
                          {isAbsent
                            ? 'ทีมนี้ถูกบันทึกสถานะไม่เข้าร่วมแข่งขัน จึงไม่มีสิทธิ์ลงทะเบียนรับโล่รางวัล'
                            : 'ทีมนี้ยังไม่ติดอันดับที่ 1–5 หรือยังไม่มีผลคะแนน กรุณาตรวจสอบผลคะแนนก่อนลงทะเบียนรับโล่'}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="rounded-xl bg-white border border-slate-200/80 p-3.5 space-y-2 text-xs sm:text-sm">
                  <div className="font-bold text-indigo-800">
                    {matchedComp?.name || '-'} ({matchedReg.level})
                  </div>
                  <div className="text-xs text-slate-500">
                    สถานที่: <strong>{matchedSched?.venue || '-'}</strong> • เวลา:{' '}
                    <strong>{matchedSched?.timeRange || '-'}</strong>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-1.5">
                      <Users className="w-3.5 h-3.5 text-amber-600" />
                      <span>รายชื่อผู้เข้าแข่งขัน ({matchedReg.students.length} คน)</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {matchedReg.students.map((st, idx) => (
                        <div
                          key={`${st.name}-${idx}`}
                          className="flex items-center gap-2.5 rounded-lg bg-slate-50 px-2.5 py-1.5 border border-slate-100"
                        >
                          {st.photoUrl ? (
                            <img
                              src={st.photoUrl}
                              alt={st.name}
                              className="w-9 h-9 rounded-lg object-cover object-top shrink-0 border border-slate-200"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-slate-200 text-slate-500 flex items-center justify-center text-xs font-bold shrink-0">
                              {idx + 1}
                            </div>
                          )}
                          <span className="font-semibold text-slate-800 text-xs sm:text-sm">
                            {idx + 1}. {st.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-1 text-xs text-slate-600">
                    <strong>ครูผู้ฝึกสอน:</strong>{' '}
                    {matchedReg.coaches
                      .map((c) => (typeof c === 'string' ? c : c.name))
                      .join(', ') || '-'}
                  </div>

                  {matchedComp?.requiresSongs && (
                    <div className="text-xs text-sky-700 bg-sky-50 rounded-lg px-2.5 py-1.5">
                      <strong>เพลงคัดเลือก:</strong> {matchedReg.qualifyingSong || '-'} •{' '}
                      <strong>เพลงตัดสิน:</strong> {matchedReg.finalSong || '-'}
                    </div>
                  )}

                  {isTrophyMode && isTrophyRegistered && trophyRecord?.updatedBy && (
                    <div className="text-[11px] text-emerald-700 font-semibold">
                      บันทึกล่าสุดโดย: {trophyRecord.updatedBy}
                      {trophyRecord.recipientName ? ` · ผู้รับโล่: ${trophyRecord.recipientName}` : ''}
                    </div>
                  )}

                  {!isTrophyMode && isCheckedIn && checkedRecord?.updatedBy && (
                    <div className="text-[11px] text-emerald-700 font-semibold">
                      บันทึกเช็กอินล่าสุดโดย: {checkedRecord.updatedBy}
                    </div>
                  )}
                </div>

                {isTrophyMode ? (
                  <>
                    {isTop5Eligible && (
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-700">
                          ชื่อผู้มารับโล่ / ผู้แทนรับมอบ (ไม่บังคับ)
                        </label>
                        <input
                          type="text"
                          maxLength={120}
                          value={recipientNameInput}
                          onChange={(e) => setRecipientNameInput(e.target.value)}
                          placeholder="เช่น ชื่อนักเรียน / ครูผู้ฝึกสอน / ผู้อำนวยการ"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm outline-none focus:border-amber-500"
                        />
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <button
                        type="button"
                        disabled={!isTop5Eligible || submittingStatus !== null}
                        onClick={() => void handleConfirmTrophyAction('registered')}
                        className={`flex-1 inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-extrabold shadow-sm transition ${
                          !isTop5Eligible
                            ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                            : isTrophyRegistered && !isTrophyReceived
                            ? 'bg-sky-700 text-white cursor-pointer'
                            : 'bg-sky-600 hover:bg-sky-700 text-white cursor-pointer'
                        }`}
                      >
                        <UserCheck className="w-5 h-5" />
                        <span>
                          {submittingStatus === 'registered'
                            ? 'กำลังบันทึก...'
                            : isTrophyRegistered && !isTrophyReceived
                            ? 'ลงทะเบียนรับโล่แล้ว (อัปเดต)'
                            : 'ยืนยันลงทะเบียนเข้ารับโล่'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={!isTop5Eligible || submittingStatus !== null}
                        onClick={() => void handleConfirmTrophyAction('received')}
                        className={`flex-1 inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-extrabold shadow-sm transition ${
                          !isTop5Eligible
                            ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                            : isTrophyReceived
                            ? 'bg-emerald-700 text-white cursor-pointer'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                        }`}
                      >
                        <Award className="w-5 h-5" />
                        <span>
                          {submittingStatus === 'received'
                            ? 'กำลังบันทึก...'
                            : isTrophyReceived
                            ? 'มอบโล่รางวัลแล้ว (อัปเดต)'
                            : 'บันทึกมอบโล่เรียบร้อย'}
                        </span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div>
                        {isTrophyRegistered && (
                          <button
                            type="button"
                            disabled={submittingStatus !== null}
                            onClick={() => void handleConfirmTrophyAction('pending')}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 px-3.5 py-2 text-xs font-bold cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>ยกเลิกการลงทะเบียนรับโล่</span>
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setMatchedRegId(null);
                          setScanNotice('');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 text-xs sm:text-sm font-bold shadow-xs cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>สแกนทีมถัดไป</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <button
                        type="button"
                        disabled={submittingStatus !== null}
                        onClick={() => void handleConfirmAction('checked_in')}
                        className={`flex-1 inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-extrabold shadow-sm transition cursor-pointer ${
                          isCheckedIn
                            ? 'bg-emerald-700 text-white'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        <UserCheck className="w-5 h-5" />
                        <span>
                          {submittingStatus === 'checked_in'
                            ? 'กำลังบันทึก...'
                            : isCheckedIn
                            ? 'ลงทะเบียนเข้าร่วมแล้ว (กดซ้ำเพื่ออัปเดต)'
                            : 'ยืนยันลงทะเบียนเข้าร่วมแข่งขัน (เช็กอิน)'}
                        </span>
                      </button>

                      {(isCheckedIn || isAbsent) && (
                        <button
                          type="button"
                          disabled={submittingStatus !== null}
                          onClick={() => void handleConfirmAction('pending')}
                          className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 px-4 py-3 text-xs sm:text-sm font-bold cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>ยกเลิกการเช็กอิน</span>
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={metaApproved || submittingStatus !== null}
                          onClick={() => void handleConfirmAction('absent')}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold border ${
                            metaApproved
                              ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                              : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200 cursor-pointer'
                          }`}
                        >
                          <UserX className="w-3.5 h-3.5" />
                          <span>ไม่เข้าร่วมแข่งขัน</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const target = matchedReg;
                            onClose();
                            onEditRegistration(target);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 px-3 py-2 text-xs font-bold cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>แก้ไขข้อมูลทีม</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setMatchedRegId(null);
                          setScanNotice('');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs sm:text-sm font-bold shadow-xs cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>สแกนทีมถัดไป</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {recentScans.length > 0 && (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 space-y-2">
              <div className="text-xs font-bold text-slate-600">
                รายการที่สแกนล่าสุดในรอบนี้ ({recentScans.length})
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {recentScans.map((entry) => {
                  const done =
                    !absentRegs[entry.regId] && Boolean(checkIns[entry.regId]?.checkedIn);
                  const tRec = trophyCheckIns[entry.regId];
                  const tReceived = Boolean(tRec && tRec.status === 'received');
                  const tRegistered = Boolean(
                    tRec && (tRec.status === 'registered' || tRec.status === 'received' || tRec.checkedIn)
                  );
                  const tEligible = Boolean(
                    !absentRegs[entry.regId] &&
                      rankedEntryByRegId[entry.regId]?.hasScore &&
                      rankedEntryByRegId[entry.regId]?.rankNum &&
                      (rankedEntryByRegId[entry.regId]?.rankNum || 99) <= 5
                  );
                  return (
                    <button
                      key={entry.regId}
                      type="button"
                      onClick={() => setMatchedRegId(entry.regId)}
                      className="w-full text-left rounded-xl bg-white hover:bg-indigo-50/60 border border-slate-200/80 px-3 py-2 flex items-center justify-between gap-2 text-xs cursor-pointer transition"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800 truncate">
                          {entry.schoolName}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {entry.compName} ({entry.level}) • {entry.scannedAt}
                        </div>
                      </div>
                      {isTrophyMode ? (
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            !tEligible
                              ? 'bg-rose-100 text-rose-800'
                              : tReceived
                              ? 'bg-emerald-100 text-emerald-800'
                              : tRegistered
                              ? 'bg-sky-100 text-sky-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {!tEligible
                            ? 'ไม่ติด 1–5'
                            : tReceived
                            ? 'มอบโล่แล้ว'
                            : tRegistered
                            ? 'ลงทะเบียนแล้ว'
                            : 'รอรับโล่'}
                        </span>
                      ) : (
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            done
                              ? 'bg-emerald-100 text-emerald-800'
                              : absentRegs[entry.regId]
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {done ? 'เช็กอินแล้ว' : absentRegs[entry.regId] ? 'ไม่เข้าร่วม' : 'รอเช็กอิน'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
