import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Crosshair,
  Flashlight,
  ImagePlus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ScanLine,
  Sparkles,
  X
} from 'lucide-react';
import {
  DharmaOmrChoiceCode,
  DharmaOmrChoiceStyle,
  OmrPoint,
  OmrScanResult,
  detectDharmaOmrCornersQuick,
  scanDharmaOmrCanvas
} from '../utils/dharmaOmr';

export interface DharmaOmrScannerRegOption {
  id: string;
  schoolId: string;
  level: string;
  students: Array<{ name: string }>;
}

export interface DharmaOmrScannerSchoolOption {
  id: string;
  name: string;
}

export interface DharmaOmrLiveClaimInfo {
  registrationId: string;
  actorId: string;
  judgeId: string;
  judgeName: string;
  mode: 'sheet' | 'scan' | 'manual';
  expiresAt: number;
}

interface DharmaOmrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  level: string;
  questionCount: number;
  pointsPerQuestion: number;
  choiceStyle: DharmaOmrChoiceStyle;
  answerKey: DharmaOmrChoiceCode[];
  registrations: DharmaOmrScannerRegOption[];
  allCompRegistrations?: DharmaOmrScannerRegOption[];
  schools: DharmaOmrScannerSchoolOption[];
  initialTargetRegId?: string | null;
  dharmaQuizClaims?: Record<string, DharmaOmrLiveClaimInfo>;
  dharmaQuizSheets?: Record<string, { score: number; correctCount: number; totalQuestions: number; gradedByName?: string }>;
  scores?: Record<string, Record<string, number>>;
  judges?: Array<{ id: string; name: string }>;
  currentActorId?: string;
  onTeamFocusClaim?: (regId: string, prevRegId?: string) => void;
  onApplyAnswers: (
    targetRegId: string,
    answers: DharmaOmrChoiceCode[],
    autoSubmit?: boolean,
    confirmOverwrite?: boolean
  ) => void;
}

type OmrTeamDetectNotice =
  | { kind: 'auto'; teamLabel: string }
  | { kind: 'wrong_level'; teamLabel: string; actualLevel: string }
  | { kind: 'mismatch_locked'; scannedRegId: string; teamLabel: string }
  | { kind: 'not_found_qr' }
  | null;

const CORNER_NAMES = ['บนซ้าย (TL)', 'บนขวา (TR)', 'ล่างขวา (BR)', 'ล่างซ้าย (BL)'];

export const DharmaOmrScannerModal: React.FC<DharmaOmrScannerModalProps> = ({
  isOpen,
  onClose,
  level,
  questionCount,
  pointsPerQuestion,
  choiceStyle,
  answerKey,
  registrations,
  allCompRegistrations,
  schools,
  initialTargetRegId,
  dharmaQuizClaims,
  dharmaQuizSheets,
  scores,
  judges,
  currentActorId,
  onTeamFocusClaim,
  onApplyAnswers
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const quickCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const hudTimerRef = useRef<number | null>(null);
  const hudBusyRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const prevOpenRef = useRef<boolean>(false);
  const lockedTargetRegIdRef = useRef<string | null>(null);
  const selectedRegIdRef = useRef<string>('');

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'active' | 'error'>('idle');
  const [cameraError, setCameraError] = useState('');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [liveCornersDetected, setLiveCornersDetected] = useState(false);

  const [selectedRegId, setSelectedRegId] = useState<string>('');
  const [stage, setStage] = useState<'capture' | 'review'>('capture');
  const [reviewTab, setReviewTab] = useState<'warped' | 'corners'>('warped');
  const [sourceImageDataUrl, setSourceImageDataUrl] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<OmrScanResult | null>(null);
  const [teamDetectNotice, setTeamDetectNotice] = useState<OmrTeamDetectNotice>(null);
  const [editedAnswers, setEditedAnswers] = useState<DharmaOmrChoiceCode[]>([]);
  const [manualCorners, setManualCorners] = useState<[OmrPoint, OmrPoint, OmrPoint, OmrPoint] | null>(null);
  const [activeCornerIdx, setActiveCornerIdx] = useState<number>(0);
  const [pendingApplyConfirm, setPendingApplyConfirm] = useState<{ autoSubmit: boolean } | null>(null);

  const choiceLabels = useMemo(
    () => (choiceStyle === 'num' ? { A: '1', B: '2', C: '3', D: '4' } : { A: 'ก', B: 'ข', C: 'ค', D: 'ง' }),
    [choiceStyle]
  );

  const levelRegs = useMemo(
    () => registrations.filter((r) => r.level === level),
    [registrations, level]
  );

  const getSchoolName = useCallback(
    (schoolId: string) => schools.find((s) => s.id === schoolId)?.name || 'ไม่ระบุโรงเรียน',
    [schools]
  );

  const getRegLiveInfo = useCallback(
    (regId: string) => {
      const now = Date.now();
      const rawClaim = dharmaQuizClaims?.[regId];
      const activeClaim = rawClaim && Number(rawClaim.expiresAt || 0) > now ? rawClaim : null;
      const claimedByOther = Boolean(activeClaim && (!currentActorId || activeClaim.actorId !== currentActorId));
      const claimedByMe = Boolean(activeClaim && currentActorId && activeClaim.actorId === currentActorId);
      const sheet = dharmaQuizSheets?.[regId];
      const rawScoreMap = scores?.[regId];
      const firstScoreEntry = rawScoreMap ? Object.entries(rawScoreMap)[0] : undefined;
      const isGraded = Boolean(sheet || (firstScoreEntry && Number.isFinite(Number(firstScoreEntry[1]))));
      const savedScore = sheet
        ? Number(sheet.score || 0)
        : firstScoreEntry
        ? Number(firstScoreEntry[1] || 0)
        : null;
      const graderName = sheet?.gradedByName
        ? sheet.gradedByName
        : firstScoreEntry?.[0]
        ? judges?.find((j) => j.id === firstScoreEntry[0])?.name ||
          (firstScoreEntry[0] === 'admin' ? 'ผู้ดูแลระบบ' : firstScoreEntry[0] === 'manager' ? 'ผู้จัดการแข่งขัน' : firstScoreEntry[0])
        : '';
      return { activeClaim, claimedByOther, claimedByMe, sheet, isGraded, savedScore, graderName };
    },
    [currentActorId, dharmaQuizClaims, dharmaQuizSheets, judges, scores]
  );

  const stopCamera = useCallback(() => {
    if (hudTimerRef.current !== null) {
      window.clearInterval(hudTimerRef.current);
      hudTimerRef.current = null;
    }
    hudBusyRef.current = false;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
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
    setLiveCornersDetected(false);
  }, []);

  const drawLiveOverlay = useCallback((corners: [OmrPoint, OmrPoint, OmrPoint, OmrPoint] | null, qW: number, qH: number) => {
    const overlay = overlayCanvasRef.current;
    const video = videoRef.current;
    if (!overlay || !video) return;
    const rect = video.getBoundingClientRect();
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
    corners.forEach((pt, idx) => {
      const px = pt.x * scaleX;
      const py = pt.y * scaleY;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#10b981';
    ctx.stroke();

    corners.forEach((pt, idx) => {
      const px = pt.x * scaleX;
      const py = pt.y * scaleY;
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fillStyle = idx === 0 ? '#0ea5e9' : '#10b981';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    });
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      setCameraState('error');
      setCameraError('เบราว์เซอร์หรือการเชื่อมต่อนี้ไม่รองรับการเปิดกล้องสด (กรุณาใช้ปุ่มถ่ายจากกล้องมือถือหรือเลือกรูปภาพด้านล่าง)');
      return;
    }

    setCameraState('starting');
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 960 }
        },
        audio: false
      });
      streamRef.current = stream;
      const vid = videoRef.current;
      if (!vid) {
        stopCamera();
        return;
      }
      vid.srcObject = stream;
      vid.setAttribute('playsinline', 'true');
      await vid.play().catch(() => {});

      const track = stream.getVideoTracks()[0];
      const caps =
        track && typeof track.getCapabilities === 'function'
          ? (track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean })
          : null;
      setTorchSupported(Boolean(caps?.torch));
      setCameraState('active');

      if (!quickCanvasRef.current) {
        quickCanvasRef.current = document.createElement('canvas');
      }

      hudTimerRef.current = window.setInterval(() => {
        if (hudBusyRef.current) return;
        const v = videoRef.current;
        const qc = quickCanvasRef.current;
        if (!v || !qc || v.readyState < 2 || v.videoWidth === 0) return;
        hudBusyRef.current = true;
        try {
          const maxSide = 560;
          const scale = Math.min(1, maxSide / Math.max(v.videoWidth, v.videoHeight));
          const tw = Math.max(1, Math.round(v.videoWidth * scale));
          const th = Math.max(1, Math.round(v.videoHeight * scale));
          if (qc.width !== tw || qc.height !== th) {
            qc.width = tw;
            qc.height = th;
          }
          const qCtx = qc.getContext('2d', { willReadFrequently: true });
          if (qCtx) {
            qCtx.drawImage(v, 0, 0, tw, th);
            const corners = detectDharmaOmrCornersQuick(qc, questionCount);
            setLiveCornersDetected(Boolean(corners));
            drawLiveOverlay(corners, tw, th);
          }
        } finally {
          hudBusyRef.current = false;
        }
      }, 280);
    } catch (err) {
      setCameraState('error');
      const msg = err instanceof Error ? err.message : '';
      setCameraError(
        msg.toLowerCase().includes('denied') || msg.toLowerCase().includes('permission')
          ? 'ไม่ได้รับอนุญาตให้ใช้กล้อง กรุณาอนุญาตสิทธิ์กล้องหรือใช้ปุ่มถ่ายจากกล้องมือถือ / เลือกรูปภาพแทน'
          : 'ไม่สามารถเปิดกล้องได้ในขณะนี้ กรุณาใช้ปุ่มถ่ายจากกล้องมือถือหรือเลือกรูปภาพแทน'
      );
    }
  }, [drawLiveOverlay, facingMode, questionCount, stopCamera]);

  useEffect(() => {
    if (!isOpen) {
      prevOpenRef.current = false;
      lockedTargetRegIdRef.current = null;
      selectedRegIdRef.current = '';
      stopCamera();
      return;
    }
    if (!prevOpenRef.current) {
      prevOpenRef.current = true;
      const lockedId = initialTargetRegId || null;
      lockedTargetRegIdRef.current = lockedId;
      const initialId = lockedId || '';
      selectedRegIdRef.current = initialId;
      setStage('capture');
      setScanResult(null);
      setTeamDetectNotice(null);
      setEditedAnswers([]);
      setManualCorners(null);
      setSourceImageDataUrl(null);
      setPendingApplyConfirm(null);
      setSelectedRegId(initialId);
      if (initialId && onTeamFocusClaim) {
        onTeamFocusClaim(initialId);
      }
    }
  }, [initialTargetRegId, isOpen, onTeamFocusClaim, stopCamera]);

  useEffect(() => {
    if (isOpen && stage === 'capture') {
      void startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, stage, startCamera, stopCamera]);

  const runOmrOnSourceCanvas = useCallback(
    (srcCanvas: HTMLCanvasElement, customCorners?: [OmrPoint, OmrPoint, OmrPoint, OmrPoint] | null) => {
      const res = scanDharmaOmrCanvas(srcCanvas, questionCount, customCorners);
      setScanResult(res);
      setEditedAnswers(res.answers.slice());
      if (res.corners) {
        setManualCorners(res.corners);
        setReviewTab('warped');
      } else {
        const w = srcCanvas.width;
        const h = srcCanvas.height;
        setManualCorners([
          { x: Math.round(w * 0.08), y: Math.round(h * 0.06) },
          { x: Math.round(w * 0.92), y: Math.round(h * 0.06) },
          { x: Math.round(w * 0.92), y: Math.round(h * 0.94) },
          { x: Math.round(w * 0.08), y: Math.round(h * 0.94) }
        ]);
        setActiveCornerIdx(0);
        setReviewTab('corners');
      }

      const lockedId = lockedTargetRegIdRef.current;
      const poolAll = allCompRegistrations && allCompRegistrations.length > 0 ? allCompRegistrations : registrations;
      if (res.detectedTeamId) {
        const foundInLevel = levelRegs.find((r) => r.id === res.detectedTeamId);
        const foundOtherLevel = !foundInLevel
          ? poolAll.find((r) => r.id === res.detectedTeamId && r.level !== level)
          : undefined;
        if (!lockedId) {
          if (foundInLevel) {
            const prevId = selectedRegIdRef.current;
            selectedRegIdRef.current = foundInLevel.id;
            setPendingApplyConfirm(null);
            setSelectedRegId(foundInLevel.id);
            setTeamDetectNotice({ kind: 'auto', teamLabel: getSchoolName(foundInLevel.schoolId) });
            if (prevId !== foundInLevel.id && onTeamFocusClaim) {
              onTeamFocusClaim(foundInLevel.id, prevId);
            }
          } else if (foundOtherLevel) {
            setTeamDetectNotice({
              kind: 'wrong_level',
              teamLabel: getSchoolName(foundOtherLevel.schoolId),
              actualLevel: foundOtherLevel.level
            });
          } else {
            setTeamDetectNotice(!selectedRegIdRef.current ? { kind: 'not_found_qr' } : null);
          }
        } else {
          if (foundInLevel && foundInLevel.id === lockedId) {
            setTeamDetectNotice({ kind: 'auto', teamLabel: getSchoolName(foundInLevel.schoolId) });
          } else if (foundInLevel && foundInLevel.id !== lockedId) {
            setTeamDetectNotice({
              kind: 'mismatch_locked',
              scannedRegId: foundInLevel.id,
              teamLabel: getSchoolName(foundInLevel.schoolId)
            });
          } else if (foundOtherLevel) {
            setTeamDetectNotice({
              kind: 'wrong_level',
              teamLabel: getSchoolName(foundOtherLevel.schoolId),
              actualLevel: foundOtherLevel.level
            });
          } else {
            setTeamDetectNotice(null);
          }
        }
      } else {
        setTeamDetectNotice(!lockedId && !selectedRegIdRef.current ? { kind: 'not_found_qr' } : null);
      }

      setStage('review');
    },
    [allCompRegistrations, getSchoolName, level, levelRegs, onTeamFocusClaim, questionCount, registrations]
  );

  const loadDrawableIntoSourceAndScan = useCallback(
    (drawable: HTMLVideoElement | HTMLImageElement, srcW: number, srcH: number) => {
      const maxSide = 1280;
      const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
      const tw = Math.max(1, Math.round(srcW * scale));
      const th = Math.max(1, Math.round(srcH * scale));
      if (!sourceCanvasRef.current) {
        sourceCanvasRef.current = document.createElement('canvas');
      }
      const c = sourceCanvasRef.current;
      c.width = tw;
      c.height = th;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(drawable, 0, 0, tw, th);
      setSourceImageDataUrl(c.toDataURL('image/jpeg', 0.88));
      runOmrOnSourceCanvas(c, null);
    },
    [runOmrOnSourceCanvas]
  );

  const handleCaptureCamera = () => {
    const vid = videoRef.current;
    if (!vid || vid.readyState < 2 || vid.videoWidth === 0) return;
    loadDrawableIntoSourceAndScan(vid, vid.videoWidth, vid.videoHeight);
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        loadDrawableIntoSourceAndScan(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
    };
    img.src = objUrl;
  };

  const handleRotateSource90 = () => {
    const c = sourceCanvasRef.current;
    if (!c) return;
    const tmp = document.createElement('canvas');
    tmp.width = c.height;
    tmp.height = c.width;
    const tCtx = tmp.getContext('2d', { willReadFrequently: true });
    if (!tCtx) return;
    tCtx.translate(tmp.width / 2, tmp.height / 2);
    tCtx.rotate(Math.PI / 2);
    tCtx.drawImage(c, -c.width / 2, -c.height / 2);
    c.width = tmp.width;
    c.height = tmp.height;
    const cCtx = c.getContext('2d', { willReadFrequently: true });
    if (!cCtx) return;
    cCtx.drawImage(tmp, 0, 0);
    setSourceImageDataUrl(c.toDataURL('image/jpeg', 0.88));
    runOmrOnSourceCanvas(c, null);
  };

  const handleCornerSurfaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!manualCorners || !sourceCanvasRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ry = (e.clientY - rect.top) / Math.max(1, rect.height);
    const sx = Math.max(0, Math.min(sourceCanvasRef.current.width - 1, rx * sourceCanvasRef.current.width));
    const sy = Math.max(0, Math.min(sourceCanvasRef.current.height - 1, ry * sourceCanvasRef.current.height));
    const next: [OmrPoint, OmrPoint, OmrPoint, OmrPoint] = [
      manualCorners[0],
      manualCorners[1],
      manualCorners[2],
      manualCorners[3]
    ];
    next[activeCornerIdx] = { x: sx, y: sy };
    setManualCorners(next);
    setActiveCornerIdx((prev) => (prev + 1) % 4);
  };

  const handleToggleTorch = async () => {
    const stream = streamRef.current;
    if (!stream) return;
    const track = stream.getVideoTracks()[0];
    if (!track) return;
    const nextVal = !torchEnabled;
    try {
      await track.applyConstraints({
        advanced: [{ torch: nextVal } as MediaTrackConstraintSet]
      });
      setTorchEnabled(nextVal);
    } catch {
      // ignore unsupported constraint
    }
  };

  const previewSummary = useMemo(() => {
    let answered = 0;
    let correct = 0;
    let hasKey = 0;
    for (let i = 0; i < questionCount; i += 1) {
      const a = editedAnswers[i] || '';
      const k = answerKey[i] || '';
      if (a) answered += 1;
      if (k) hasKey += 1;
      if (k && a && a === k) correct += 1;
    }
    const score = Number(Math.min(100, correct * pointsPerQuestion).toFixed(2));
    return { answered, correct, hasKey, score };
  }, [answerKey, editedAnswers, pointsPerQuestion, questionCount]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[94vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-sky-700 via-cyan-700 to-emerald-700 text-white px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <ScanLine className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm sm:text-base font-extrabold leading-tight">
                สแกนตรวจกระดาษคำตอบ OMR (จุดมาร์ก 4 มุม • ไม่ใช้ AI)
              </div>
              <div className="text-[11px] sm:text-xs text-sky-100 mt-0.5">
                ระดับ: <strong>{level}</strong> • จำนวน {questionCount} ข้อ (ข้อละ {pointsPerQuestion} คะแนน)
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Team Bar */}
        <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200 space-y-2 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-1 min-w-[240px]">
              <span className="text-xs font-bold text-slate-600 shrink-0">ทีมที่ตรวจ:</span>
              <select
                value={selectedRegId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  const prevId = selectedRegIdRef.current;
                  selectedRegIdRef.current = nextId;
                  setPendingApplyConfirm(null);
                  setSelectedRegId(nextId);
                  if (nextId && teamDetectNotice?.kind === 'not_found_qr') {
                    setTeamDetectNotice(null);
                  }
                  if (onTeamFocusClaim) {
                    onTeamFocusClaim(nextId, prevId);
                  }
                }}
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-800 outline-none focus:border-sky-500"
              >
                {levelRegs.length === 0 ? (
                  <option value="">ไม่มีทีมในระดับนี้</option>
                ) : (
                  <>
                    {!lockedTargetRegIdRef.current && (
                      <option value="">-- อ่าน QR ทีมอัตโนมัติหลังสแกน / หรือเลือกทีม --</option>
                    )}
                    {levelRegs.map((r, i) => {
                      const info = getRegLiveInfo(r.id);
                      const tag = info.claimedByOther
                        ? ` [กำลังตรวจโดย ${info.activeClaim?.judgeName || 'กรรมการท่านอื่น'}]`
                        : info.isGraded
                        ? ` [ตรวจแล้ว ${info.savedScore !== null ? info.savedScore.toFixed(2) : ''} โดย ${info.graderName || 'กรรมการ'}]`
                        : info.claimedByMe
                        ? ' [กำลังตรวจโดยคุณ]'
                        : ' [รอตรวจ]';
                      return (
                        <option key={r.id} value={r.id}>
                          {i + 1}. {getSchoolName(r.schoolId)} — {r.students.map((s) => s.name).join(', ')}
                          {tag}
                        </option>
                      );
                    })}
                  </>
                )}
              </select>
            </div>
            {teamDetectNotice?.kind === 'auto' && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 border border-emerald-300 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5" />
                อ่าน QR ทีมอัตโนมัติ: {teamDetectNotice.teamLabel}
              </span>
            )}
            {stage === 'capture' && !selectedRegId && !lockedTargetRegIdRef.current && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-sky-100 border border-sky-200 px-2.5 py-1 text-[11px] font-bold text-sky-800">
                <ScanLine className="w-3.5 h-3.5" />
                สแกนได้เลย ระบบอ่านทีมจาก QR อัตโนมัติ
              </span>
            )}
          </div>

          {teamDetectNotice?.kind === 'wrong_level' && (
            <div className="rounded-xl bg-rose-50 border border-rose-300 px-3 py-2 text-xs font-bold text-rose-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>
                QR บนกระดาษนี้เป็นของ <strong>{teamDetectNotice.teamLabel}</strong> (ระดับ <strong>{teamDetectNotice.actualLevel}</strong>) ไม่ตรงกับระดับ <strong>{level}</strong> ที่เปิดสแกนอยู่
              </span>
            </div>
          )}

          {teamDetectNotice?.kind === 'mismatch_locked' && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-xs font-bold text-amber-950 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  คำเตือน: QR บนกระดาษเป็นของ <strong>{teamDetectNotice.teamLabel}</strong> ไม่ตรงกับทีมที่เลือกตรวจอยู่
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const targetId = teamDetectNotice.scannedRegId;
                  const prevId = selectedRegIdRef.current;
                  lockedTargetRegIdRef.current = null;
                  selectedRegIdRef.current = targetId;
                  setSelectedRegId(targetId);
                  setPendingApplyConfirm(null);
                  setTeamDetectNotice({ kind: 'auto', teamLabel: teamDetectNotice.teamLabel });
                  if (onTeamFocusClaim) {
                    onTeamFocusClaim(targetId, prevId);
                  }
                }}
                className="rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-2.5 py-1 text-[11px] font-extrabold cursor-pointer"
              >
                สลับไปทีมตาม QR ({teamDetectNotice.teamLabel})
              </button>
            </div>
          )}

          {teamDetectNotice?.kind === 'not_found_qr' && stage === 'review' && !selectedRegId && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-xs font-bold text-amber-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                ไม่พบ QR ทีมบนกระดาษใบนี้ (อาจเป็นกระดาษคำตอบเปล่า หรือมุม QR ไม่ชัด) — กรุณาเลือกทีมจากช่อง &quot;ทีมที่ตรวจ&quot; ด้านบน
              </span>
            </div>
          )}

          {selectedRegId && (() => {
            const selInfo = getRegLiveInfo(selectedRegId);
            if (selInfo.claimedByOther && selInfo.activeClaim) {
              return (
                <div className="rounded-xl bg-rose-50 border border-rose-300 px-3 py-2 text-xs font-bold text-rose-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>
                    กำลังตรวจโดย <strong>{selInfo.activeClaim.judgeName}</strong> แบบเรียลไทม์ — ระบบจะแจ้งเตือนก่อนบันทึกทับเพื่อป้องกันผลคะแนนชนกัน
                  </span>
                </div>
              );
            }
            if (selInfo.isGraded) {
              return (
                <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-xs font-bold text-amber-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    ทีมนี้ตรวจและบันทึกคะแนนแล้ว ({selInfo.savedScore !== null ? selInfo.savedScore.toFixed(2) : '-'} คะแนน โดย {selInfo.graderName || 'กรรมการ'}) หากบันทึกใหม่จะเป็นการทับคะแนนเดิม
                  </span>
                </div>
              );
            }
            if (selInfo.claimedByMe) {
              return (
                <div className="rounded-xl bg-sky-50 border border-sky-200 px-3 py-1.5 text-[11px] font-bold text-sky-800 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>ระบบกำลังแสดงสถานะ &quot;กำลังตรวจ&quot; ทีมนี้ให้กรรมการท่านอื่นเห็นแบบเรียลไทม์แล้ว</span>
                </div>
              );
            }
            return null;
          })()}
        </div>

        {/* Hidden File Inputs */}
        <input
          ref={cameraPhotoInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleUploadFile}
          className="hidden"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleUploadFile}
          className="hidden"
        />

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {stage === 'capture' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-8 space-y-3">
                <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 aspect-[3/4] sm:aspect-[4/3] flex items-center justify-center">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className={`w-full h-full object-cover ${cameraState === 'active' ? 'opacity-100' : 'opacity-0'}`}
                  />
                  <canvas
                    ref={overlayCanvasRef}
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  />

                  {/* Alignment Guide Frame */}
                  {cameraState === 'active' && !liveCornersDetected && (
                    <div className="absolute inset-6 sm:inset-8 border-2 border-dashed border-white/55 rounded-xl pointer-events-none flex flex-col justify-between p-2">
                      <div className="flex justify-between">
                        <span className="w-5 h-5 border-t-4 border-l-4 border-sky-400 rounded-tl" />
                        <span className="w-5 h-5 border-t-4 border-r-4 border-sky-400 rounded-tr" />
                      </div>
                      <div className="text-center">
                        <span className="inline-block bg-slate-950/70 text-white text-[11px] font-semibold px-3 py-1 rounded-lg">
                          วางจุดมาร์ก 4 มุมของกระดาษคำตอบให้อยู่ภายในกรอบนี้
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="w-5 h-5 border-b-4 border-l-4 border-sky-400 rounded-bl" />
                        <span className="w-5 h-5 border-b-4 border-r-4 border-sky-400 rounded-br" />
                      </div>
                    </div>
                  )}

                  {cameraState === 'active' && (
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold shadow ${
                          liveCornersDetected
                            ? 'bg-emerald-600/90 text-white'
                            : 'bg-slate-900/75 text-amber-200'
                        }`}
                      >
                        <Crosshair className="w-3.5 h-3.5" />
                        {liveCornersDetected ? 'ตรวจพบจุดมาร์กครบ 4 มุม — กดถ่ายตรวจได้ทันที' : 'กำลังค้นหาจุดมาร์ก 4 มุม...'}
                      </span>
                    </div>
                  )}

                  {cameraState !== 'active' && (
                    <div className="absolute inset-0 p-6 flex flex-col items-center justify-center text-center text-white gap-3">
                      {cameraState === 'starting' ? (
                        <>
                          <RefreshCw className="w-8 h-8 animate-spin text-sky-400" />
                          <div className="text-sm font-semibold">กำลังเปิดกล้องถ่ายภาพ...</div>
                        </>
                      ) : (
                        <>
                          <Camera className="w-10 h-10 text-slate-400" />
                          <div className="text-sm font-bold text-amber-200 max-w-md">{cameraError || 'ไม่พบกล้องสด'}</div>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Camera Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 text-xs font-bold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      สลับกล้อง ({facingMode === 'environment' ? 'หลัง' : 'หน้า'})
                    </button>
                    {torchSupported && (
                      <button
                        type="button"
                        onClick={() => void handleToggleTorch()}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                          torchEnabled
                            ? 'bg-amber-500 text-white border-amber-600'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <Flashlight className="w-3.5 h-3.5" />
                        ไฟฉาย
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => cameraPhotoInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-800 px-3 py-2 text-xs font-bold cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      ถ่ายด้วยแอปกล้องมือถือ
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 text-xs font-bold cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      เลือกรูปภาพจากเครื่อง
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={cameraState !== 'active'}
                    onClick={handleCaptureCamera}
                    className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-extrabold shadow-md cursor-pointer transition disabled:opacity-45 disabled:cursor-not-allowed ${
                      liveCornersDetected
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-sky-600 hover:bg-sky-700 text-white'
                    }`}
                  >
                    <Camera className="w-4 h-4" />
                    ถ่ายภาพและตรวจกระดาษคำตอบ
                  </button>
                </div>
              </div>

              {/* Tips Panel */}
              <div className="lg:col-span-4 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 space-y-3 text-xs text-slate-700">
                <div className="font-extrabold text-sky-900 text-sm flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-sky-600" />
                  คำแนะนำเพื่อความแม่นยำสูงสุด
                </div>
                <ul className="space-y-2 list-disc pl-4 leading-relaxed">
                  <li>
                    ใช้กระดาษคำตอบที่สั่งพิมพ์เป็นชุดทีม (มี <strong>QR ทีม</strong> มุมขวาบน) เพื่อให้ระบบสแกนแล้ว<strong>เลือกทีมให้อัตโนมัติทันที</strong> โดยไม่ต้องเลือกทีมก่อน (หรือใช้กระดาษคำตอบเปล่าแล้วค่อยเลือกทีมภายหลังได้)
                  </li>
                  <li>ให้ผู้เข้าแข่งขันฝนวงกลมให้ทึบด้วยปากกาสีเข้มหรือดินสอ 2B และอย่าขีดทับจุดมาร์กสีดำ 4 มุม</li>
                  <li>
                    วางกระดาษบนพื้นเรียบ มีแสงสว่างสม่ำเสมอ ไม่ให้เกิดเงาดำบังจุดมาร์ก QR ทีม หรือตัวเลือก
                  </li>
                  <li>
                    หากกล้องสดในเบราว์เซอร์ไม่คมพอ สามารถกดปุ่ม <strong>&quot;ถ่ายด้วยแอปกล้องมือถือ&quot;</strong> เพื่อให้มือถือโฟกัสภาพความละเอียดสูงได้ทันที
                  </li>
                </ul>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Left: Warped Preview or Manual 4-Corner Adjust */}
              <div className="lg:col-span-6 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 gap-1">
                    <button
                      type="button"
                      onClick={() => setReviewTab('warped')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                        reviewTab === 'warped' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      ภาพที่ตรวจแล้ว
                    </button>
                    <button
                      type="button"
                      onClick={() => setReviewTab('corners')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                        reviewTab === 'corners' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      ปรับมุม 4 จุดด้วยตนเอง
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleRotateSource90}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    หมุนภาพ 90°
                  </button>
                </div>

                {reviewTab === 'warped' ? (
                  scanResult?.warpedPreviewDataUrl ? (
                    <div className="rounded-xl border border-slate-200 bg-slate-100 overflow-hidden">
                      <img
                        src={scanResult.warpedPreviewDataUrl}
                        alt="Warped OMR sheet"
                        className="w-full h-auto block"
                      />
                    </div>
                  ) : (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center text-xs font-semibold text-rose-800 space-y-2">
                      <AlertTriangle className="w-7 h-7 mx-auto text-rose-600" />
                      <div>{scanResult?.message || 'ไม่พบจุดมาร์ก 4 มุมอัตโนมัติ'}</div>
                      <div>กรุณาสลับไปแท็บ &quot;ปรับมุม 4 จุดด้วยตนเอง&quot; เพื่อคลิกเลือกจุดมาร์กทั้ง 4 มุม</div>
                    </div>
                  )
                ) : (
                  <div className="space-y-2">
                    <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-semibold text-amber-900 flex flex-wrap items-center justify-between gap-2">
                      <span>
                        คลิกบนภาพเพื่อกำหนดจุดที่ <strong>{activeCornerIdx + 1}: {CORNER_NAMES[activeCornerIdx]}</strong>
                      </span>
                      <div className="flex gap-1">
                        {CORNER_NAMES.map((lbl, idx) => (
                          <button
                            key={lbl}
                            type="button"
                            onClick={() => setActiveCornerIdx(idx)}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                              activeCornerIdx === idx ? 'bg-amber-600 text-white' : 'bg-white border border-amber-300 text-amber-800'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        ))}
                      </div>
                    </div>

                    {sourceImageDataUrl && sourceCanvasRef.current && (
                      <div
                        className="relative rounded-xl overflow-hidden border border-slate-300 cursor-crosshair select-none"
                        onClick={handleCornerSurfaceClick}
                      >
                        <img src={sourceImageDataUrl} alt="Source OMR" className="w-full h-auto block pointer-events-none" />
                        {manualCorners && (
                          <svg
                            viewBox={`0 0 ${sourceCanvasRef.current.width} ${sourceCanvasRef.current.height}`}
                            className="absolute inset-0 w-full h-full pointer-events-none"
                          >
                            <polygon
                              points={manualCorners.map((p) => `${p.x},${p.y}`).join(' ')}
                              fill="rgba(14, 165, 233, 0.14)"
                              stroke="#0284c7"
                              strokeWidth={Math.max(2, sourceCanvasRef.current.width * 0.004)}
                            />
                            {manualCorners.map((p, idx) => {
                              const r = Math.max(8, sourceCanvasRef.current!.width * 0.014);
                              return (
                                <g key={idx}>
                                  <circle
                                    cx={p.x}
                                    cy={p.y}
                                    r={r}
                                    fill={idx === activeCornerIdx ? '#ea580c' : '#0284c7'}
                                    stroke="#ffffff"
                                    strokeWidth={Math.max(2, r * 0.25)}
                                  />
                                  <text
                                    x={p.x}
                                    y={p.y + r * 0.35}
                                    textAnchor="middle"
                                    fill="#ffffff"
                                    fontSize={r * 1.1}
                                    fontWeight="bold"
                                  >
                                    {idx + 1}
                                  </text>
                                </g>
                              );
                            })}
                          </svg>
                        )}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (sourceCanvasRef.current && manualCorners) {
                          runOmrOnSourceCanvas(sourceCanvasRef.current, manualCorners);
                        }
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white py-2.5 text-xs font-extrabold cursor-pointer"
                    >
                      <Crosshair className="w-4 h-4" />
                      ประมวลผลคำตอบจาก 4 มุมนี้
                    </button>
                  </div>
                )}
              </div>

              {/* Right: Extracted Summary, Flagged Review, and Full Editable Grid */}
              <div className="lg:col-span-6 space-y-3">
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold flex flex-wrap items-center justify-between gap-2 ${
                    !scanResult?.ok
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : (scanResult.flaggedIndices.length > 0
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-900')
                  }`}
                >
                  <span>{scanResult?.message}</span>
                  {previewSummary.hasKey > 0 && (
                    <span className="text-sm font-extrabold text-emerald-700">
                      คะแนนเบื้องต้น: {previewSummary.score.toFixed(2)} ({previewSummary.correct}/{questionCount})
                    </span>
                  )}
                </div>

                {scanResult && scanResult.flaggedIndices.length > 0 && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-3 space-y-2">
                    <div className="text-xs font-extrabold text-amber-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      ข้อที่ฝนไม่ชัด / ฝนเกิน 1 ช่อง ({scanResult.flaggedIndices.length} ข้อ) — กดแก้ได้ทันที
                    </div>
                    <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                      {scanResult.flaggedIndices.map((qIdx) => {
                        const qRead = scanResult.questions[qIdx];
                        const cur = editedAnswers[qIdx] || '';
                        return (
                          <div
                            key={qIdx}
                            className="bg-white rounded-lg border border-amber-200 px-2.5 py-1.5 flex items-center justify-between gap-2"
                          >
                            <span className="text-xs font-bold text-slate-700">
                              ข้อ {qIdx + 1}{' '}
                              <span className="text-[10px] font-semibold text-amber-700">
                                ({qRead?.status === 'ambiguous' ? 'ฝนซ้ำ' : 'ฝนจาง'})
                              </span>
                            </span>
                            <div className="flex items-center gap-1">
                              {(['A', 'B', 'C', 'D'] as const).map((code) => (
                                <button
                                  key={code}
                                  type="button"
                                  onClick={() => {
                                    setEditedAnswers((prev) => {
                                      const next = prev.slice();
                                      next[qIdx] = next[qIdx] === code ? '' : code;
                                      return next;
                                    });
                                  }}
                                  className={`w-7 h-7 rounded-full border text-xs font-extrabold cursor-pointer ${
                                    cur === code
                                      ? 'bg-sky-600 text-white border-sky-600'
                                      : 'bg-slate-50 text-slate-600 border-slate-300 hover:bg-slate-100'
                                  }`}
                                >
                                  {choiceLabels[code]}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Compact All-Questions Review Grid */}
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className="bg-slate-100 px-3 py-2 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>คำตอบที่อ่านได้ทั้งหมด ({previewSummary.answered}/{questionCount} ข้อ)</span>
                    {previewSummary.hasKey > 0 && (
                      <span className="text-emerald-700">ตรงเฉลย {previewSummary.correct} ข้อ</span>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {Array.from({ length: questionCount }, (_, qIdx) => {
                      const val = editedAnswers[qIdx] || '';
                      const key = answerKey[qIdx] || '';
                      const isFlag = scanResult?.flaggedIndices.includes(qIdx);
                      const isCorrect = Boolean(key && val && val === key);
                      const isWrong = Boolean(key && val && val !== key);
                      return (
                        <div
                          key={qIdx}
                          className={`rounded-lg border px-2 py-1 flex items-center justify-between gap-1 ${
                            isFlag
                              ? 'border-amber-300 bg-amber-50'
                              : isCorrect
                              ? 'border-emerald-200 bg-emerald-50/50'
                              : isWrong
                              ? 'border-rose-200 bg-rose-50/50'
                              : 'border-slate-100 bg-slate-50/40'
                          }`}
                        >
                          <span className="text-[11px] font-bold text-slate-700 w-7">{qIdx + 1}.</span>
                          <div className="flex items-center gap-1">
                            {(['A', 'B', 'C', 'D'] as const).map((code) => (
                              <button
                                key={code}
                                type="button"
                                onClick={() => {
                                  setEditedAnswers((prev) => {
                                    const next = prev.slice();
                                    next[qIdx] = next[qIdx] === code ? '' : code;
                                    return next;
                                  });
                                }}
                                className={`w-6 h-6 rounded-full border text-[11px] font-extrabold cursor-pointer ${
                                  val === code
                                    ? key
                                      ? code === key
                                        ? 'bg-emerald-600 text-white border-emerald-600'
                                        : 'bg-rose-600 text-white border-rose-600'
                                      : 'bg-sky-600 text-white border-sky-600'
                                    : 'bg-white text-slate-600 border-slate-300'
                                }`}
                              >
                                {choiceLabels[code]}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Overwrite Confirmation Strip when target team is claimed by other or already graded */}
        {pendingApplyConfirm && selectedRegId && (() => {
          const selInfo = getRegLiveInfo(selectedRegId);
          return (
            <div className="px-4 sm:px-5 py-3 border-t border-amber-300 bg-amber-50 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="text-xs font-bold text-amber-950 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  {selInfo.claimedByOther
                    ? `ขณะนี้ "${selInfo.activeClaim?.judgeName}" กำลังตรวจทีมนี้อยู่ ยืนยันที่จะ${pendingApplyConfirm.autoSubmit ? 'บันทึกคะแนนทับ' : 'นำคำตอบลงตารางต่อ'}หรือไม่?`
                    : `ทีมนี้มีคะแนนเดิมแล้ว (${selInfo.savedScore !== null ? selInfo.savedScore.toFixed(2) : '-'} คะแนน โดย ${selInfo.graderName || 'กรรมการ'}) ยืนยันบันทึกทับหรือไม่?`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPendingApplyConfirm(null)}
                  className="rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 px-3 py-1.5 text-xs font-bold cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const auto = pendingApplyConfirm.autoSubmit;
                    setPendingApplyConfirm(null);
                    onApplyAnswers(selectedRegId, editedAnswers, auto, true);
                    onClose();
                  }}
                  className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-1.5 text-xs font-extrabold cursor-pointer"
                >
                  ยืนยันบันทึกทับ
                </button>
              </div>
            </div>
          );
        })()}

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 shrink-0">
          {stage === 'review' ? (
            <button
              type="button"
              onClick={() => {
                setStage('capture');
                setScanResult(null);
                setTeamDetectNotice(null);
                setPendingApplyConfirm(null);
                if (!lockedTargetRegIdRef.current && selectedRegIdRef.current) {
                  const prevId = selectedRegIdRef.current;
                  selectedRegIdRef.current = '';
                  setSelectedRegId('');
                  onTeamFocusClaim?.('', prevId);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              สแกน / เลือกภาพใหม่
            </button>
          ) : (
            <div className="text-[11px] text-slate-500">
              รองรับทั้งการสแกนจากกล้องสดและภาพถ่ายจากกล้องมือถือ
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {stage === 'review' && !selectedRegId && (
              <span className="text-xs font-bold text-amber-700 px-2">
                กรุณาเลือก &quot;ทีมที่ตรวจ&quot; ด้านบนเพื่อบันทึกคะแนน
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              ปิด
            </button>
            {stage === 'review' && selectedRegId && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const selInfo = getRegLiveInfo(selectedRegId);
                    if (selInfo.claimedByOther || selInfo.isGraded) {
                      setPendingApplyConfirm({ autoSubmit: false });
                      return;
                    }
                    onApplyAnswers(selectedRegId, editedAnswers, false, false);
                    onClose();
                  }}
                  className="rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-800 px-3.5 py-2 text-xs font-bold cursor-pointer"
                >
                  นำคำตอบลงตาราง (ตรวจสอบต่อ)
                </button>
                {previewSummary.hasKey > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const selInfo = getRegLiveInfo(selectedRegId);
                      if (selInfo.claimedByOther || selInfo.isGraded) {
                        setPendingApplyConfirm({ autoSubmit: true });
                        return;
                      }
                      onApplyAnswers(selectedRegId, editedAnswers, true, false);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-extrabold cursor-pointer shadow-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    นำเข้าและบันทึกคะแนน ({previewSummary.score.toFixed(2)})
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
