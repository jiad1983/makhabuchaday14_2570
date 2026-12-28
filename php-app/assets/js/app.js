(function () {
  'use strict';

  const P = window.MakhaPrint;
  const esc = P.escapeHtml;
  const safeImg = P.safeImageUrl;
  const safeMedia = P.safeMediaUrl;
  const parseYtId = P.parseYouTubeVideoId;

  const bootstrapEl = document.getElementById('initial-bootstrap');
  let initialState = {};
  try {
    initialState = JSON.parse(bootstrapEl ? bootstrapEl.textContent : '{}') || {};
  } catch (_err) {
    initialState = {};
  }

  const MANAGER_ALLOWED_MENUS = ['home', 'register', 'competitions', 'schedule', 'documents', 'results', 'school-reg-summary', 'judge-card', 'judge-cert', 'admin-competition-manage', 'competition-checkin', 'trophy-checkin', 'score-entry'];
  const REGISTRAR_ALLOWED_MENUS = ['home', 'competitions', 'schedule', 'documents', 'competition-checkin', 'trophy-checkin', 'results'];

  const state = {
    csrfToken: initialState.csrfToken || '',
    authSession: initialState.authSession || { role: 'guest', userId: null, displayName: 'ผู้เยี่ยมชมทั่วไป', schoolId: null, judgeId: null },
    competitions: Array.isArray(initialState.competitions) ? initialState.competitions : [],
    eventMeta: initialState.eventMeta || {},
    adminProfile: initialState.adminProfile || {},
    registrationOpen: Boolean(initialState.registrationOpen),
    newsTicker: initialState.newsTicker || { enabled: true, text: '' },
    announcementBoard: (initialState.announcementBoard && typeof initialState.announcementBoard === 'object')
      ? {
          enabled: initialState.announcementBoard.enabled !== false,
          items: Array.isArray(initialState.announcementBoard.items) ? initialState.announcementBoard.items : [],
        }
      : { enabled: true, items: [] },
    announcementForm: { id: null, title: '', description: '', mediaType: 'image', mediaUrl: '', visible: true },
    announcementUploading: false,
    announcementSaving: false,
    menuPermissions: initialState.menuPermissions || {},
    backgrounds: initialState.backgrounds || {},
    documents: initialState.documents || {},
    schools: Array.isArray(initialState.schools) ? initialState.schools : [],
    judges: Array.isArray(initialState.judges) ? initialState.judges : [],
    managers: Array.isArray(initialState.managers) ? initialState.managers : [],
    registrars: Array.isArray(initialState.registrars) ? initialState.registrars : [],
    organizingCommittee: Array.isArray(initialState.organizingCommittee) ? initialState.organizingCommittee : [],
    schedules: initialState.schedules || {},
    registrations: Array.isArray(initialState.registrations) ? initialState.registrations : [],
    scores: initialState.scores || {},
    scoreCriteriaDetails: initialState.scoreCriteriaDetails || {},
    roundScores: initialState.roundScores || {},
    roundScoreCriteriaDetails: initialState.roundScoreCriteriaDetails || {},
    checkIns: initialState.checkIns || {},
    trophyCheckIns: initialState.trophyCheckIns || {},
    visitorStats: (initialState.visitorStats && typeof initialState.visitorStats === 'object')
      ? {
          totalVisits: Number(initialState.visitorStats.totalVisits || 0),
          todayVisits: Number(initialState.visitorStats.todayVisits || 0),
          todayDate: String(initialState.visitorStats.todayDate || ''),
          onlineCount: Number(initialState.visitorStats.onlineCount || 0),
          updatedAt: String(initialState.visitorStats.updatedAt || ''),
        }
      : { totalVisits: 0, todayVisits: 0, todayDate: '', onlineCount: 0, updatedAt: '' },
    evalMeta: initialState.evalMeta || {},
    competitionOrders: initialState.competitionOrders || {},
    drawOrderOnlyCheckedIn: false,
    absentRegs: initialState.absentRegs || {},
    recusedJudges: initialState.recusedJudges || {},
    tieBreakNotes: initialState.tieBreakNotes || {},
    tieNoteDrafts: {},
    savingTieNoteId: null,
    dharmaQuizConfigs: initialState.dharmaQuizConfigs || {},
    dharmaQuizSheets: initialState.dharmaQuizSheets || {},
    dharmaQuizClaims: (initialState.dharmaQuizClaims && typeof initialState.dharmaQuizClaims === 'object' && !Array.isArray(initialState.dharmaQuizClaims)) ? initialState.dharmaQuizClaims : {},
    activeLocalDharmaClaims: {},
    dharmaLiveLastSyncAt: 0,
    judgeDharmaModeByReg: {},
    dharmaSheetDrafts: {},
    dharmaBulkInputByReg: {},
    customCriteriaByComp: initialState.customCriteriaByComp || {},
    isDefaultAdminPassword: Boolean(initialState.isDefaultAdminPassword),
    supportThreads: Array.isArray(initialState.supportThreads) ? initialState.supportThreads : [],
    supportThread: initialState.supportThread || null,
    supportChatUnreadAdmin: Math.max(0, Number(initialState.supportChatUnreadAdmin || 0)),
    supportChatUnreadUser: Math.max(0, Number(initialState.supportChatUnreadUser || 0)),
    supportChatOpen: false,
    supportChatActiveThreadId: '',
    supportChatDraft: '',
    supportChatGuestName: '',
    supportChatGuestPhone: '',
    supportChatSending: false,

    // UI State
    activeMenu: (initialState.authSession && initialState.authSession.role === 'manager')
      ? 'admin-competition-manage'
      : (initialState.authSession && initialState.authSession.role === 'registrar')
      ? 'competition-checkin'
      : 'home',
    activeAdminSubmenu: 'permissions',
    adminMenuExpanded: false,
    compManageMenuExpanded: Boolean(initialState.authSession && initialState.authSession.role === 'manager'),
    mobileMenuOpen: false,
    desktopSidebarOpen: true,
    topLoginMenuOpen: false,
    adminNotifOpen: false,
    adminNotifApprovingKey: null,
    resultNotifOpen: false,
    resultNotifFilter: 'all',
    postLoginRedirect: null,
    loginTab: 'school',
    schoolAuthMode: 'login',
    loginModalOpen: false,
    loginModalView: 'role',
    loginModalError: '',
    loginShowPass: false,
    schoolResultsViewTab: 'scores',
    medalSummaryTab: 'school',
    medalSummaryFilter: 'all',
    selectedSchoolFilter: 'all',
    selectedCompFilter: 'all',
    selectedLevelFilter: 'ทั้งหมด',
    cardPrintLayout: '4-up',
    certRecipientType: 'student',
    announcementSlideIdx: 0,
    resultsSearch: '',
    resultsApprovalFilter: 'all',
    resultsPage: 1,
    resultsPageSize: 25,
    adminCompManageId: 'comp-1',
    adminCompManageLevel: 'ทั้งหมด',
    adminCompManageTab: 'sheets',
    judgeMonitorCompFilter: 'all',
    judgeMonitorLevelFilter: 'ทั้งหมด',
    judgeMonitorStatusFilter: 'all',
    judgeMonitorSearch: '',
    orgCommitteeSearch: '',
    orgCommitteeModalOpen: false,
    orgCommitteeSaving: false,
    orgCommitteeDeleteTarget: null,
    orgCommitteeForm: { id: null, name: '', position: 'กรรมการจัดงาน', duty: '', organization: '', phone: '', photoUrl: '' },
    dharmaManageLevel: 'ประถมศึกษา (ป.1-3)',
    regSummaryViewMode: 'activity',
    regSummaryLevelFilter: 'ทั้งหมด',
    regSummaryStatusFilter: 'all',
    regSummarySearch: '',
    regSummaryInspectTarget: null,
    schoolRegSummarySearch: '',
    schoolRegSummaryCompFilter: 'all',
    schoolRegSummaryStatusFilter: 'registered',
    compManageRegMode: 'team',
    compManageCheckinFilter: 'all',
    compManageCheckinSearch: '',
    trophyFilterPeriod: 'all',
    trophyFilterComp: 'all',
    trophyFilterStatus: 'all',
    trophySearch: '',
    trophyShowUnscoredSlots: false,
    trophyUpdatingRegId: null,
    scoreEntryCompId: 'comp-1',
    scoreEntryLevel: 'ประถมศึกษา (ป.1-3)',
    scoreEntryRound: 'qualifying',
    scoreEntryDrafts: {},
    dharmaPrintMenuOpen: false,
    dharmaScoreFilter: 'all',
    judgeScoringRound: 'qualifying',
    judgeScoringDivision: 'comp-3',
    judgeScoringSchoolFilter: 'all',
    editingCriterionIdx: null,
    editingScheduleKey: null,
    judgeAbsentSearch: '',
    judgeAbsentFilter: 'all',
    unlockedScoreCards: {},
    draftCriteriaScores: {},
    regForm: null,
    compManageRegForm: null,
    editingSchoolId: null,
    editingJudgeId: null,
    editingJudgePhotoDraft: '',
    editingJudgeSchoolId: '',
    editingManagerId: null,
    editingRegistrarId: null,
    certNumberConfig: {
      prefix: 'จอ.0010.มฆ',
      year: '2570',
      digits: 3,
      codes: { student: 'ผข', coach: 'คฝ', director: 'ผอ', school: 'รร', judge: 'กต', organizer: 'กจ' },
      startSeq: { student: 1, coach: 1, director: 1, school: 1, judge: 1, organizer: 1 },
      overrides: {},
    },
    certConfigDraft: null,
    certRegistryTypeFilter: 'all',
    certRegistrySchoolFilter: 'all',
    certRegistryCompFilter: 'all',
    certRegistrySearch: '',
    editingCertOverrideKey: null,
  };

  function resetRegForm(compId) {
    const comp = state.competitions.find(function (c) { return c.id === (compId || 'comp-1'); }) || state.competitions[0] || { id: 'comp-1', levels: [''] };
    state.regForm = {
      editingId: null,
      schoolId: state.authSession.role === 'school' ? state.authSession.schoolId : (state.schools[0] ? state.schools[0].id : ''),
      competitionId: comp.id,
      level: comp.levels[0] || '',
      students: [{ name: '', photoUrl: '' }],
      coaches: [{ name: '', photoUrl: '' }],
      qualifyingSong: '',
      finalSong: '',
    };
  }
  function resetCompManageRegForm(compId, lvl) {
    const comp = state.competitions.find(function (c) { return c.id === (compId || state.adminCompManageId || 'comp-1'); }) || state.competitions[0] || { id: 'comp-1', levels: [''], teamSize: 1 };
    const resolvedLvl = lvl && lvl !== 'ทั้งหมด' && (comp.levels || []).indexOf(lvl) !== -1 ? lvl : (comp.levels[0] || '');
    const slotCount = Math.max(1, Number(comp.teamSize) || 1);
    const stuSlots = [];
    for (let i = 0; i < slotCount; i += 1) stuSlots.push({ name: '', photoUrl: '' });
    state.compManageRegForm = {
      editingId: null,
      schoolId: state.schools[0] ? state.schools[0].id : '',
      level: resolvedLvl,
      students: stuSlots,
      coaches: [{ name: '', photoUrl: '' }],
      qualifyingSong: '',
      finalSong: '',
    };
  }
  resetRegForm('comp-1');
  resetCompManageRegForm('comp-1', 'ทั้งหมด');

  function showToast(message, type) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast ' + (type === 'error' ? 'error' : 'success');
    toast.textContent = (type === 'error' ? '⚠ ' : '✓ ') + message;
    container.innerHTML = '';
    container.appendChild(toast);
    setTimeout(function () {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 3500);
  }

  const SUPPORT_CHAT_TOKEN_KEY = 'mb_support_chat_token';

  function hasExistingSupportChatToken() {
    try {
      return /^[A-Za-z0-9_-]{16,80}$/.test(localStorage.getItem(SUPPORT_CHAT_TOKEN_KEY) || '');
    } catch (_e) {
      return false;
    }
  }

  function getOrCreateSupportChatToken() {
    try {
      const existing = localStorage.getItem(SUPPORT_CHAT_TOKEN_KEY) || '';
      if (/^[A-Za-z0-9_-]{16,80}$/.test(existing)) return existing;
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
      let generated = '';
      if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
        const bytes = new Uint8Array(24);
        window.crypto.getRandomValues(bytes);
        for (let i = 0; i < bytes.length; i += 1) generated += chars[bytes[i] % chars.length];
      } else {
        for (let i = 0; i < 24; i += 1) generated += chars[Math.floor(Math.random() * chars.length)];
      }
      localStorage.setItem(SUPPORT_CHAT_TOKEN_KEY, generated);
      return generated;
    } catch (_e) {
      return '';
    }
  }

  function applySupportChatPayload(data) {
    if (!data || typeof data !== 'object') return;
    if (Array.isArray(data.supportThreads)) {
      state.supportThreads = data.supportThreads;
    }
    if (data.supportThread !== undefined) {
      state.supportThread = data.supportThread || null;
    }
    if (typeof data.supportChatUnreadAdmin === 'number') {
      state.supportChatUnreadAdmin = Math.max(0, data.supportChatUnreadAdmin);
    }
    if (typeof data.supportChatUnreadUser === 'number') {
      state.supportChatUnreadUser = Math.max(0, data.supportChatUnreadUser);
    }
  }

  async function apiCall(action, payload) {
    const reqHeaders = {
      'Content-Type': 'application/json',
      'X-CSRF-Token': state.csrfToken,
    };
    const chatTok = getOrCreateSupportChatToken();
    if (chatTok) reqHeaders['X-Chat-Token'] = chatTok;
    const res = await fetch('api.php?action=' + encodeURIComponent(action), {
      method: 'POST',
      headers: reqHeaders,
      body: JSON.stringify(payload || {}),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      if (data && data.state) {
        applyServerState(data.state);
      } else if (data && data.dharmaQuizClaims && typeof data.dharmaQuizClaims === 'object' && !Array.isArray(data.dharmaQuizClaims)) {
        state.dharmaQuizClaims = data.dharmaQuizClaims;
      }
      const err = new Error((data && data.error) || 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์');
      err.status = res.status;
      err.conflictData = data;
      throw err;
    }
    if (data.state) {
      applyServerState(data.state);
    } else if (data.dharmaQuizClaims && typeof data.dharmaQuizClaims === 'object' && !Array.isArray(data.dharmaQuizClaims)) {
      state.dharmaQuizClaims = data.dharmaQuizClaims;
    }
    return data;
  }

  function applyServerState(s) {
    state.csrfToken = s.csrfToken || state.csrfToken;
    state.authSession = s.authSession || state.authSession;
    state.adminProfile = s.adminProfile || state.adminProfile;
    state.registrationOpen = Boolean(s.registrationOpen);
    state.newsTicker = s.newsTicker || state.newsTicker || { enabled: true, text: '' };
    if (s.announcementBoard && typeof s.announcementBoard === 'object') {
      state.announcementBoard = {
        enabled: s.announcementBoard.enabled !== false,
        items: Array.isArray(s.announcementBoard.items) ? s.announcementBoard.items : [],
      };
    }
    state.menuPermissions = s.menuPermissions || {};
    state.backgrounds = s.backgrounds || {};
    state.documents = s.documents || state.documents || {};
    state.schools = Array.isArray(s.schools) ? s.schools : [];
    state.judges = Array.isArray(s.judges) ? s.judges : [];
    state.managers = Array.isArray(s.managers) ? s.managers : [];
    state.registrars = Array.isArray(s.registrars) ? s.registrars : [];
    state.organizingCommittee = Array.isArray(s.organizingCommittee) ? s.organizingCommittee : [];
    state.schedules = s.schedules || {};
    state.registrations = Array.isArray(s.registrations) ? s.registrations : [];
    state.scores = s.scores || {};
    state.scoreCriteriaDetails = s.scoreCriteriaDetails || {};
    state.roundScores = s.roundScores || {};
    state.roundScoreCriteriaDetails = s.roundScoreCriteriaDetails || {};
    state.checkIns = s.checkIns || {};
    state.trophyCheckIns = s.trophyCheckIns || {};
    if (s.visitorStats && typeof s.visitorStats === 'object') {
      state.visitorStats = {
        totalVisits: Number(s.visitorStats.totalVisits || 0),
        todayVisits: Number(s.visitorStats.todayVisits || 0),
        todayDate: String(s.visitorStats.todayDate || ''),
        onlineCount: Number(s.visitorStats.onlineCount || 0),
        updatedAt: String(s.visitorStats.updatedAt || ''),
      };
    }
    state.evalMeta = s.evalMeta || {};
    state.competitionOrders = s.competitionOrders || {};
    state.absentRegs = s.absentRegs || {};
    state.recusedJudges = s.recusedJudges || {};
    state.tieBreakNotes = s.tieBreakNotes || {};
    state.dharmaQuizConfigs = s.dharmaQuizConfigs || {};
    state.dharmaQuizSheets = s.dharmaQuizSheets || {};
    if (s.dharmaQuizClaims && typeof s.dharmaQuizClaims === 'object' && !Array.isArray(s.dharmaQuizClaims)) {
      state.dharmaQuizClaims = s.dharmaQuizClaims;
    }
    state.customCriteriaByComp = s.customCriteriaByComp || {};
    if (s.certNumberConfig && typeof s.certNumberConfig === 'object') {
      state.certNumberConfig = mergeClientCertConfig(s.certNumberConfig);
      state.certConfigDraft = mergeClientCertConfig(s.certNumberConfig);
    }
    if (typeof s.isDefaultAdminPassword === 'boolean') {
      state.isDefaultAdminPassword = s.isDefaultAdminPassword;
    }
    applySupportChatPayload(s);
    state.storageStats = s.storageStats || null;
  }

  function mergeClientCertConfig(raw) {
    const def = {
      prefix: 'จอ.0010.มฆ',
      year: '2570',
      digits: 3,
      codes: { student: 'ผข', coach: 'คฝ', director: 'ผอ', school: 'รร', judge: 'กต', organizer: 'กจ' },
      startSeq: { student: 1, coach: 1, director: 1, school: 1, judge: 1, organizer: 1 },
      overrides: {},
    };
    if (!raw || typeof raw !== 'object') return def;
    const digitsNum = Number(raw.digits);
    const digits = Number.isFinite(digitsNum) ? Math.min(6, Math.max(2, Math.floor(digitsNum))) : 3;
    const rc = raw.codes && typeof raw.codes === 'object' ? raw.codes : {};
    const rs = raw.startSeq && typeof raw.startSeq === 'object' ? raw.startSeq : {};
    const cleanStart = function (v, fb) {
      const n = Number(v);
      return Number.isFinite(n) && n >= 1 ? Math.min(999999, Math.floor(n)) : fb;
    };
    return {
      prefix: String(raw.prefix || '').trim() || def.prefix,
      year: String(raw.year || '').trim() || def.year,
      digits: digits,
      codes: {
        student: String(rc.student || '').trim() || def.codes.student,
        coach: String(rc.coach || '').trim() || def.codes.coach,
        director: String(rc.director || '').trim() || def.codes.director,
        school: String(rc.school || '').trim() || def.codes.school,
        judge: String(rc.judge || '').trim() || def.codes.judge,
        organizer: String(rc.organizer || '').trim() || def.codes.organizer,
      },
      startSeq: {
        student: cleanStart(rs.student, 1),
        coach: cleanStart(rs.coach, 1),
        director: cleanStart(rs.director, 1),
        school: cleanStart(rs.school, 1),
        judge: cleanStart(rs.judge, 1),
        organizer: cleanStart(rs.organizer, 1),
      },
      overrides: raw.overrides && typeof raw.overrides === 'object' && !Array.isArray(raw.overrides) ? Object.assign({}, raw.overrides) : {},
    };
  }

  function compressImageFile(file, maxDim, quality, preferWebp) {
    maxDim = maxDim || 640;
    quality = quality || 0.82;
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () {
        const rawUrl = String(reader.result || '');
        if (!rawUrl) { resolve(''); return; }
        const img = new Image();
        img.onload = function () {
          try {
            const w = img.naturalWidth || img.width;
            const h = img.naturalHeight || img.height;
            if (!w || !h) { resolve(rawUrl); return; }
            const scale = Math.min(1, maxDim / Math.max(w, h));
            const tw = Math.max(1, Math.round(w * scale));
            const th = Math.max(1, Math.round(h * scale));
            const canvas = document.createElement('canvas');
            canvas.width = tw;
            canvas.height = th;
            const ctx = canvas.getContext('2d');
            if (!ctx) { resolve(rawUrl); return; }
            ctx.drawImage(img, 0, 0, tw, th);
            const fType = file && file.type ? String(file.type).toLowerCase() : '';
            if (preferWebp) {
              const webpUrl = canvas.toDataURL('image/webp', quality);
              if (webpUrl.indexOf('data:image/webp') === 0) {
                if (fType === 'image/webp' && scale === 1 && webpUrl.length >= rawUrl.length) {
                  resolve(rawUrl);
                } else {
                  resolve(webpUrl);
                }
                return;
              }
              const fbCanvas = document.createElement('canvas');
              fbCanvas.width = tw;
              fbCanvas.height = th;
              const fbCtx = fbCanvas.getContext('2d');
              if (fbCtx) {
                fbCtx.fillStyle = '#ffffff';
                fbCtx.fillRect(0, 0, tw, th);
                fbCtx.drawImage(canvas, 0, 0);
                resolve(fbCanvas.toDataURL('image/jpeg', quality));
                return;
              }
            }
            if (fType === 'image/png') {
              const pngUrl = canvas.toDataURL('image/png');
              if (pngUrl.length <= 550000) { resolve(pngUrl); return; }
            } else if (fType === 'image/webp') {
              const webpUrl = canvas.toDataURL('image/webp', quality);
              if (webpUrl.indexOf('data:image/webp') === 0) { resolve(webpUrl); return; }
            }
            resolve(canvas.toDataURL('image/jpeg', quality));
          } catch (_err) {
            resolve(rawUrl);
          }
        };
        img.onerror = function () { resolve(''); };
        img.src = rawUrl;
      };
      reader.onerror = function () { reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้')); };
      reader.readAsDataURL(file);
    });
  }

  function dataUrlToBlob(dataUrl) {
    const parts = String(dataUrl || '').split(',');
    if (parts.length !== 2) return null;
    const mimeMatch = parts[0].match(/data:([^;]+);base64/i);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const bin = atob(parts[1]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      arr[i] = bin.charCodeAt(i);
    }
    return new Blob([arr], { type: mime });
  }

  async function uploadImageFile(file, category, maxDim, quality, replaceUrl, preferWebp) {
    const dataUrl = await compressImageFile(file, maxDim || 640, quality || 0.85, Boolean(preferWebp));
    if (!dataUrl) {
      throw new Error('ไม่สามารถประมวลผลไฟล์รูปภาพได้ กรุณาเลือกไฟล์ PNG, JPG หรือ WebP');
    }
    const blob = dataUrlToBlob(dataUrl);
    if (blob) {
      const ext = blob.type === 'image/png' ? '.png' : (blob.type === 'image/webp' ? '.webp' : '.jpg');
      const fd = new FormData();
      fd.append('category', category || 'students');
      if (replaceUrl) fd.append('replaceUrl', replaceUrl);
      fd.append('image', blob, (category || 'img') + ext);
      const res = await fetch('api.php?action=upload_image', {
        method: 'POST',
        headers: { 'X-CSRF-Token': state.csrfToken },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.url) {
        throw new Error(data.error || 'อัปโหลดไฟล์รูปภาพไม่สำเร็จ');
      }
      return data.url;
    }
    const fallbackRes = await apiCall('upload_image', {
      category: category || 'students',
      dataUrl: dataUrl,
      replaceUrl: replaceUrl || undefined,
    });
    return fallbackRes.url;
  }

  function cleanupDraftUploads(urls) {
    const clean = Array.from(new Set(
      (Array.isArray(urls) ? urls : [])
        .map(function (u) { return String(u || '').trim().replace(/^\/+/, ''); })
        .filter(function (u) { return u.indexOf('uploads/') === 0; })
    ));
    if (clean.length === 0) return;
    apiCall('cleanup_draft_upload', { urls: clean }).catch(function () {});
  }

  async function uploadAnnouncementVideoFile(file, replaceUrl) {
    if (!file) return '';
    if (file.size <= 0 || file.size > 50 * 1024 * 1024) {
      throw new Error('ไฟล์วีดีโอต้องมีขนาดไม่เกิน 50 MB');
    }
    const fd = new FormData();
    if (replaceUrl) fd.append('replaceUrl', replaceUrl);
    fd.append('media', file, file.name || 'announcement.mp4');
    const res = await fetch('api.php?action=upload_announcement_media', {
      method: 'POST',
      headers: { 'X-CSRF-Token': state.csrfToken },
      body: fd,
    });
    const data = await res.json();
    if (!res.ok || !data.ok || !data.url) {
      throw new Error(data.error || 'อัปโหลดไฟล์วีดีโอไม่สำเร็จ');
    }
    return data.url;
  }

  function renderAnnouncementMediaHtml(item, clickableImage) {
    const url = safeMedia(item.mediaUrl);
    if (!url) return '';
    if (item.mediaType === 'video') {
      const ytId = parseYtId(item.mediaUrl);
      if (ytId) {
        return '<iframe src="https://www.youtube-nocookie.com/embed/' + esc(ytId) + '?rel=0" title="' + esc(item.title) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';
      }
      return '<video controls playsinline preload="metadata" src="' + esc(url) + '"></video>';
    }
    if (clickableImage) {
      return '<button type="button" class="ann-img-trigger" data-ann-id="' + esc(item.id) + '" aria-label="ดูภาพประกาศ: ' + esc(item.title) + '">' +
        '<img src="' + esc(url) + '" alt="' + esc(item.title) + '" loading="lazy" />' +
        '<span class="ann-zoom-badge">🔍 ขยายภาพ</span>' +
      '</button>';
    }
    return '<img src="' + esc(url) + '" alt="' + esc(item.title) + '" loading="lazy" />';
  }

  let homeAnnAutoTimer = null;
  let homeAnnAutoPaused = false;
  let homeAnnVisibilityBound = false;
  const HOME_ANN_AUTO_MS = 10000;

  function clearHomeAnnAutoTimer() {
    if (homeAnnAutoTimer !== null) {
      clearTimeout(homeAnnAutoTimer);
      homeAnnAutoTimer = null;
    }
  }

  function getHomeAnnAutoStatusText(isCurrentVideo, isModalOpen) {
    if (isCurrentVideo) return 'หยุดเลื่อนอัตโนมัติระหว่างแสดงวีดีโอ';
    if (homeAnnAutoPaused || isModalOpen) return 'หยุดเลื่อนชั่วคราว';
    return 'เลื่อนอัตโนมัติทุก 10 วินาที';
  }

  function updateHomeAnnStatusLabel() {
    const labelEl = document.getElementById('annAutoStatusText');
    if (!labelEl) return;
    const board = state.announcementBoard || { enabled: true, items: [] };
    const visibleAnnouncements = (board.items || []).filter(function (it) { return it && it.visible !== false; });
    const totalAnn = visibleAnnouncements.length;
    if (totalAnn <= 1) return;
    const safeAnnIdx = ((Number(state.announcementSlideIdx || 0) % totalAnn) + totalAnn) % totalAnn;
    const isCurrentVideo = Boolean(visibleAnnouncements[safeAnnIdx] && visibleAnnouncements[safeAnnIdx].mediaType === 'video');
    const mc = document.getElementById('modalContainer');
    const isModalOpen = Boolean(mc && mc.children.length > 0);
    labelEl.textContent = getHomeAnnAutoStatusText(isCurrentVideo, isModalOpen);
  }

  function scheduleHomeAnnAutoSlide(mainEl) {
    clearHomeAnnAutoTimer();
    const board = state.announcementBoard || { enabled: true, items: [] };
    const visibleAnnouncements = (board.items || []).filter(function (it) { return it && it.visible !== false; });
    const totalAnn = visibleAnnouncements.length;
    const hasMultipleAnn = board.enabled !== false && totalAnn > 1;
    if (!hasMultipleAnn || state.activeMenu !== 'home') return;

    const safeAnnIdx = ((Number(state.announcementSlideIdx || 0) % totalAnn) + totalAnn) % totalAnn;
    const isCurrentVideo = Boolean(visibleAnnouncements[safeAnnIdx] && visibleAnnouncements[safeAnnIdx].mediaType === 'video');
    const mc = document.getElementById('modalContainer');
    const isModalOpen = Boolean(mc && mc.children.length > 0);
    const labelEl = document.getElementById('annAutoStatusText');
    if (labelEl) {
      labelEl.textContent = getHomeAnnAutoStatusText(isCurrentVideo, isModalOpen);
    }

    if (homeAnnAutoPaused || isCurrentVideo || isModalOpen || document.hidden) return;
    if (!document.getElementById('annBoardSection')) return;

    homeAnnAutoTimer = setTimeout(function () {
      homeAnnAutoTimer = null;
      if (state.activeMenu !== 'home') return;
      const targetMain = mainEl && document.body.contains(mainEl) ? mainEl : document.getElementById('appMain');
      if (!targetMain || !document.getElementById('annBoardSection')) return;
      const latestMc = document.getElementById('modalContainer');
      if (document.hidden || homeAnnAutoPaused || (latestMc && latestMc.children.length > 0)) {
        updateHomeAnnStatusLabel();
        return;
      }
      const curBoard = state.announcementBoard || { enabled: true, items: [] };
      const curVisible = (curBoard.items || []).filter(function (it) { return it && it.visible !== false; });
      if (curBoard.enabled === false || curVisible.length <= 1) return;
      const curIdx = ((Number(state.announcementSlideIdx || 0) % curVisible.length) + curVisible.length) % curVisible.length;
      if (curVisible[curIdx] && curVisible[curIdx].mediaType === 'video') {
        updateHomeAnnStatusLabel();
        return;
      }
      state.announcementSlideIdx = (curIdx + 1) % curVisible.length;
      renderHome(targetMain);
    }, HOME_ANN_AUTO_MS);
  }

  function ensureHomeAnnVisibilityListener() {
    if (homeAnnVisibilityBound) return;
    homeAnnVisibilityBound = true;
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        clearHomeAnnAutoTimer();
      } else if (state.activeMenu === 'home' && document.getElementById('annBoardSection')) {
        scheduleHomeAnnAutoSlide(document.getElementById('appMain'));
      }
    });
  }

  function openAnnouncementLightbox(item) {
    if (!item || item.mediaType !== 'image') return;
    const container = document.getElementById('modalContainer');
    if (!container) return;
    const imgUrl = safeMedia(item.mediaUrl);
    if (!imgUrl) return;
    clearHomeAnnAutoTimer();
    container.innerHTML =
      '<div class="modal-backdrop" id="annLightboxBackdrop">' +
        '<div class="modal-box" style="max-width:900px;max-height:92vh;display:flex;flex-direction:column;">' +
          '<div class="login-modal-header admin" style="padding:14px 20px;">' +
            '<div class="login-modal-title-wrap">' +
              '<div class="login-modal-icon">📢</div>' +
              '<h3 style="margin:0;font-size:16px;font-weight:800;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(item.title) + '</h3>' +
            '</div>' +
            '<button type="button" class="login-modal-close" id="btnCloseAnnLightbox" aria-label="ปิดหน้าต่างแสดงภาพ">✕</button>' +
          '</div>' +
          '<div style="background:#020617;padding:14px;display:flex;align-items:center;justify-content:center;overflow:auto;flex:1;">' +
            '<img src="' + esc(imgUrl) + '" alt="' + esc(item.title) + '" style="max-width:100%;max-height:74vh;object-fit:contain;border-radius:8px;" />' +
          '</div>' +
          (item.description ? '<div style="padding:14px 20px;background:#fff;border-top:1px solid #e2e8f0;font-size:13.5px;color:#334155;white-space:pre-line;">' + esc(item.description) + '</div>' : '') +
        '</div>' +
      '</div>';
    updateHomeAnnStatusLabel();
    function closeLightbox() {
      container.innerHTML = '';
      if (state.activeMenu === 'home' && document.getElementById('annBoardSection')) {
        scheduleHomeAnnAutoSlide(document.getElementById('appMain'));
      }
    }
    document.getElementById('annLightboxBackdrop').onclick = function (e) {
      if (e.target.id === 'annLightboxBackdrop') closeLightbox();
    };
    document.getElementById('btnCloseAnnLightbox').onclick = closeLightbox;
  }

  const ADMIN_SUBMENUS = [
    { id: 'permissions', label: 'เปิด-ปิดเมนูการใช้งาน', icon: '⚙️' },
    { id: 'announcements', label: 'ข่าวสารและประกาศหน้าแรก', icon: '📢' },
    { id: 'backgrounds', label: 'แบนเนอร์ & พื้นหลังบัตร/เกียรติบัตร', icon: '🖼' },
    { id: 'documents', label: 'จัดการเอกสารดาวน์โหลด', icon: '📥' },
    { id: 'schools', label: 'จัดการข้อมูลโรงเรียน', icon: '🏫' },
    { id: 'judges', label: 'จัดการกรรมการตัดสิน', icon: '⚖' },
    { id: 'managers', label: 'จัดการผู้จัดการแข่งขัน', icon: '📄' },
    { id: 'registrars', label: 'จัดการเจ้าหน้าที่ลงทะเบียน', icon: '📋' },
    { id: 'system-settings', label: 'ตั้งค่าพื้นฐานระบบ', icon: '🔧' },
  ];

  const COMP_MANAGE_SUBMENUS = [
    { id: 'sheets', label: 'จัดเอกสารการแข่งขัน', subtitle: 'ใบลงทะเบียน & ใบลงคะแนนรายกิจกรรม', icon: '📄' },
    { id: 'dharma-omr', label: 'กระดาษคำตอบและเฉลยข้อสอบ', subtitle: 'ตอบปัญหาธรรมะ • ตั้งค่า เฉลย & พิมพ์ทุกชนิด', icon: '📋' },
    { id: 'summary', label: 'สรุปการลงทะเบียนทั้งหมด', icon: '📊' },
    { id: 'judge-monitor', label: 'ติดตามการทำงานกรรมการ', subtitle: 'สถานะเข้าระบบ • ความคืบหน้า • ยืนยันคะแนน', icon: '✅' },
    { id: 'criteria', label: 'กำหนดเกณฑ์การตัดสิน', icon: '⚖' },
    { id: 'cert-registry', label: 'ทะเบียนเลขที่เกียรติบัตร', subtitle: 'รันเลขแยกตามประเภท & ส่งออกรายงาน', icon: '🏅' },
    { id: 'organizing-committee', label: 'บัตร & เกียรติบัตรกรรมการจัดงาน', subtitle: 'รายชื่อ พิมพ์บัตรประจำตัว & เกียรติบัตร', icon: '🪪' },
  ];

  const DOCUMENT_META = [
    { key: 'suthibat', title: 'สูจิบัตร', desc: 'เอกสารรายละเอียดการแข่งขัน เกณฑ์การประกวด และข้อมูลสำคัญประจำงาน' },
    { key: 'sitemap', title: 'แผนผังจัดงาน', desc: 'แผนผังบริเวณจัดงาน จุดลงทะเบียน อาคารสถานที่ และสนามแข่งขันแต่ละกิจกรรม' },
    { key: 'schedule', title: 'กำหนดการ', desc: 'กำหนดการพิธีเปิด เวลาลงทะเบียนรายงานตัว และลำดับเวลาการแข่งขันทั้งหมด' },
    { key: 'orders', title: 'คำสั่ง', desc: 'คำสั่งแต่งตั้งคณะกรรมการดำเนินงาน คณะกรรมการตัดสิน และผู้เกี่ยวข้องในการแข่งขัน' },
    { key: 'invitation', title: 'หนังสือเชิญ', desc: 'หนังสือเชิญเข้าร่วมโครงการและส่งนักเรียนเข้าร่วมการแข่งขันสำหรับสถานศึกษา' },
    { key: 'manual', title: 'คู่มือการใช้ระบบ', desc: 'คู่มือแนะนำขั้นตอนการใช้งานระบบสำหรับโรงเรียน กรรมการ และผู้ที่เกี่ยวข้อง' },
  ];

  function formatDocBytes(bytes) {
    const n = Number(bytes || 0);
    if (!Number.isFinite(n) || n <= 0) return '-';
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(2) + ' MB';
    return Math.max(1, Math.round(n / 1024)) + ' KB';
  }

  function getPhpDocUrl(key, isDownload) {
    return 'api.php?action=download_document&key=' + encodeURIComponent(key) + (isDownload ? '&download=1' : '');
  }

  async function uploadDocumentFile(docKey, file) {
    if (!file) return;
    if (file.size <= 0 || file.size > 15 * 1024 * 1024) {
      throw new Error('ไฟล์เอกสารต้องมีขนาดไม่เกิน 15 MB');
    }
    const fd = new FormData();
    fd.append('key', docKey);
    fd.append('document', file, file.name || (docKey + '.pdf'));
    const res = await fetch('api.php?action=upload_document', {
      method: 'POST',
      headers: { 'X-CSRF-Token': state.csrfToken },
      body: fd,
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || 'อัปโหลดเอกสารไม่สำเร็จ');
    }
    if (data.state) {
      applyServerState(data.state);
    }
    return data;
  }

  async function deleteDocumentFile(docKey) {
    return await apiCall('delete_document', { key: docKey });
  }

  async function toggleDocumentVisibility(docKey, nextVisible) {
    return await apiCall('set_document_visibility', { key: docKey, visible: Boolean(nextVisible) });
  }

  let phpPdfJsPromise = null;
  function loadPhpPdfJs() {
    if (!phpPdfJsPromise) {
      phpPdfJsPromise = import('../vendor/pdfjs/pdf.min.mjs').then(function (mod) {
        if (mod && mod.GlobalWorkerOptions) {
          mod.GlobalWorkerOptions.workerSrc = 'assets/vendor/pdfjs/pdf.worker.min.mjs';
        }
        return mod;
      });
    }
    return phpPdfJsPromise;
  }

  function trackPhpDocDownloadLocal(docKey) {
    if (!docKey || !state.documents || !state.documents[docKey]) return;
    const cur = Number(state.documents[docKey].downloadCount || 0);
    state.documents[docKey].downloadCount = Math.max(0, cur) + 1;
    const dlCount = state.documents[docKey].downloadCount;
    const subEl = document.getElementById('docPreviewSub');
    if (subEl && subEl.getAttribute('data-key') === docKey) {
      const cntSpan = subEl.querySelector('.doc-preview-dl-count');
      if (cntSpan) cntSpan.textContent = dlCount.toLocaleString();
    }
    document.querySelectorAll('.doc-dl-count[data-key="' + docKey + '"]').forEach(function (el) {
      el.textContent = dlCount.toLocaleString();
    });
    const totalEl = document.getElementById('docTotalDownloadsVal');
    if (totalEl) {
      const totalDl = DOCUMENT_META.reduce(function (sum, m) {
        const d = state.documents && state.documents[m.key];
        const visOk = (state.authSession && state.authSession.role === 'admin') || !d || d.visible !== false;
        return sum + (visOk && d ? Math.max(0, Number(d.downloadCount || 0)) : 0);
      }, 0);
      totalEl.textContent = totalDl.toLocaleString();
    }
  }

  function updatePhpDocPreviewCountDom(docKey, pvCount) {
    const subEl = document.getElementById('docPreviewSub');
    if (subEl && subEl.getAttribute('data-key') === docKey) {
      const cntSpan = subEl.querySelector('.doc-preview-pv-count');
      if (cntSpan) cntSpan.textContent = pvCount.toLocaleString();
    }
    document.querySelectorAll('.doc-pv-count[data-key="' + docKey + '"]').forEach(function (el) {
      el.textContent = pvCount.toLocaleString();
    });
    const totalPvEl = document.getElementById('docTotalPreviewsVal');
    if (totalPvEl) {
      const totalPv = DOCUMENT_META.reduce(function (sum, m) {
        const d = state.documents && state.documents[m.key];
        const visOk = (state.authSession && state.authSession.role === 'admin') || !d || d.visible !== false;
        return sum + (visOk && d ? Math.max(0, Number(d.previewCount || 0)) : 0);
      }, 0);
      totalPvEl.textContent = totalPv.toLocaleString();
    }
  }

  function trackPhpDocPreviewServer(docKey) {
    if (!docKey || !state.documents || !state.documents[docKey]) return;
    const curPv = Number(state.documents[docKey].previewCount || 0);
    const nextLocalPv = Math.max(0, curPv) + 1;
    state.documents[docKey].previewCount = nextLocalPv;
    updatePhpDocPreviewCountDom(docKey, nextLocalPv);
    fetch('api.php?action=track_document_preview', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': state.csrfToken || '',
      },
      body: JSON.stringify({ key: docKey }),
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.ok || !state.documents || !state.documents[docKey]) return;
        const confirmedPv = Math.max(0, Number(data.previewCount != null ? data.previewCount : nextLocalPv));
        state.documents[docKey].previewCount = confirmedPv;
        updatePhpDocPreviewCountDom(docKey, confirmedPv);
      })
      .catch(function () {
        // ignore transient network errors
      });
  }

  function openDocumentPreviewModal(docKey) {
    const isAdmin = state.authSession.role === 'admin';
    const doc = state.documents && state.documents[docKey];
    if (!doc || !doc.fileUrl || (!isAdmin && doc.visible === false)) {
      showToast('ยังไม่มีไฟล์เอกสารให้ดูตัวอย่าง', 'error');
      return;
    }
    const container = document.getElementById('modalContainer');
    if (!container) return;
    trackPhpDocPreviewServer(docKey);
    let zoom = 1;
    let modalClosed = false;
    let cachedPdfBytes = null;
    let renderGen = 0;
    const isPdf = doc.mimeType === 'application/pdf' || /\.pdf$/i.test(doc.fileUrl || '');
    const inlineUrl = getPhpDocUrl(docKey, false) + '&v=' + encodeURIComponent(doc.updatedAt || '1');
    const downloadUrl = getPhpDocUrl(docKey, true);

    container.innerHTML =
      '<div class="modal-backdrop z-print" id="docPreviewBackdrop">' +
        '<div class="modal-box wide" id="docPreviewBox">' +
          '<div class="modal-header">' +
            '<div style="min-width:0;">' +
              '<div style="font-weight:800;font-size:15px;">👁 ตัวอย่างเอกสาร: ' + esc(doc.title) + '</div>' +
              '<div id="docPreviewSub" data-key="' + esc(docKey) + '" style="font-size:12px;color:#d1fae5;">' + esc(doc.fileName || doc.title) + ' (' + (isPdf ? 'PDF' : 'รูปภาพ') + ' • ' + esc(formatDocBytes(doc.fileSize)) + ' • ดาวน์โหลดแล้ว <span class="doc-preview-dl-count">' + Number(doc.downloadCount || 0).toLocaleString() + '</span> ครั้ง • ดูตัวอย่างแล้ว <span class="doc-preview-pv-count">' + Number(doc.previewCount || 0).toLocaleString() + '</span> ครั้ง)</div>' +
            '</div>' +
            '<div class="row-wrap">' +
              '<div class="row-wrap" style="background:rgba(255,255,255,0.14);padding:3px 6px;border-radius:10px;gap:4px;">' +
                '<button type="button" class="btn btn-xs btn-outline" id="docZoomOut" style="background:transparent;color:#fff;border-color:rgba(255,255,255,0.3);">- ย่อ</button>' +
                '<span id="docZoomLabel" style="font-size:12px;font-weight:800;padding:0 4px;">100%</span>' +
                '<button type="button" class="btn btn-xs btn-outline" id="docZoomIn" style="background:transparent;color:#fff;border-color:rgba(255,255,255,0.3);">+ ขยาย</button>' +
              '</div>' +
              '<a href="' + esc(downloadUrl) + '" download="' + esc(doc.fileName || doc.title) + '" id="docPreviewDownloadLink" class="btn btn-amber btn-sm">⬇ ดาวน์โหลดเอกสาร</a>' +
              '<button type="button" class="btn btn-rose btn-sm" id="docPreviewClose">✕ ปิด</button>' +
            '</div>' +
          '</div>' +
          (isPdf
            ? '<div id="docPdfViewport" style="flex:1;min-height:0;overflow:auto;background:#e2e8f0;padding:18px;display:flex;flex-direction:column;align-items:center;gap:14px;">' +
                '<div id="docPdfStatus" style="background:#fff;border:1px solid #a7f3d0;color:#065f46;padding:8px 16px;border-radius:999px;font-size:13px;font-weight:700;">⏳ กำลังโหลดตัวอย่างเอกสาร PDF...</div>' +
                '<div id="docPdfPages" style="display:flex;flex-direction:column;align-items:center;gap:16px;width:100%;"></div>' +
              '</div>'
            : '<div style="flex:1;min-height:0;overflow:auto;background:#e2e8f0;padding:18px;text-align:center;">' +
                '<img id="docPreviewImg" src="' + esc(inlineUrl) + '" alt="' + esc(doc.title) + '" style="width:100%;max-width:100%;height:auto;border-radius:14px;background:#fff;box-shadow:0 12px 30px rgba(15,23,42,0.18);" />' +
              '</div>') +
        '</div>' +
      '</div>';

    function closeModal() {
      modalClosed = true;
      renderGen += 1;
      container.innerHTML = '';
    }

    document.getElementById('docPreviewBackdrop').onclick = function (e) { if (e.target.id === 'docPreviewBackdrop') closeModal(); };
    document.getElementById('docPreviewClose').onclick = closeModal;
    const dlLinkEl = document.getElementById('docPreviewDownloadLink');
    if (dlLinkEl) {
      dlLinkEl.onclick = function () { trackPhpDocDownloadLocal(docKey); };
    }

    async function renderPhpPdfPages() {
      const myGen = ++renderGen;
      const viewportBox = document.getElementById('docPdfViewport');
      const statusEl = document.getElementById('docPdfStatus');
      const pagesEl = document.getElementById('docPdfPages');
      const subEl = document.getElementById('docPreviewSub');
      if (!viewportBox || !statusEl || !pagesEl) return;

      statusEl.style.display = 'inline-block';
      statusEl.textContent = '⏳ กำลังโหลดตัวอย่างเอกสาร PDF...';

      let pdfDoc = null;
      let loadingTask = null;
      try {
        const pdfjsLib = await loadPhpPdfJs();
        if (modalClosed || myGen !== renderGen) return;

        if (!cachedPdfBytes) {
          const resp = await fetch(inlineUrl, { credentials: 'include' });
          if (!resp.ok) {
            throw new Error('ไม่สามารถโหลดไฟล์เอกสารได้ (HTTP ' + resp.status + ')');
          }
          const buf = await resp.arrayBuffer();
          if (modalClosed || myGen !== renderGen) return;
          cachedPdfBytes = new Uint8Array(buf);
        }

        loadingTask = pdfjsLib.getDocument({
          data: cachedPdfBytes.slice(),
          verbosity: pdfjsLib.VerbosityLevel ? pdfjsLib.VerbosityLevel.ERRORS : 0,
        });
        pdfDoc = await loadingTask.promise;
        if (modalClosed || myGen !== renderGen) {
          return;
        }

        const totalPages = pdfDoc.numPages;
        if (subEl) {
          const curDl = Number((state.documents && state.documents[docKey] && state.documents[docKey].downloadCount) || 0);
          const curPv = Number((state.documents && state.documents[docKey] && state.documents[docKey].previewCount) || 0);
          subEl.innerHTML = esc(doc.fileName || doc.title) + ' (PDF • ' + totalPages + ' หน้า • ' + esc(formatDocBytes(doc.fileSize)) + ' • ดาวน์โหลดแล้ว <span class="doc-preview-dl-count">' + curDl.toLocaleString() + '</span> ครั้ง • ดูตัวอย่างแล้ว <span class="doc-preview-pv-count">' + curPv.toLocaleString() + '</span> ครั้ง)';
        }
        pagesEl.innerHTML = '';
        const availW = Math.max(280, (viewportBox.clientWidth || 840) - 44);
        const baseTargetW = Math.min(availW, 920);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
          if (modalClosed || myGen !== renderGen) break;
          statusEl.textContent = '⏳ กำลังสร้างหน้าตัวอย่าง (' + pageNum + '/' + totalPages + ')';
          const page = await pdfDoc.getPage(pageNum);
          if (modalClosed || myGen !== renderGen) break;

          const baseVp = page.getViewport({ scale: 1 });
          const fitScale = baseTargetW / Math.max(baseVp.width, 1);
          const vp = page.getViewport({ scale: Math.max(0.35, fitScale * zoom) });

          const wrap = document.createElement('div');
          wrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:6px;width:100%;';

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.floor(vp.width * dpr));
          canvas.height = Math.max(1, Math.floor(vp.height * dpr));
          canvas.style.width = Math.floor(vp.width) + 'px';
          canvas.style.height = Math.floor(vp.height) + 'px';
          canvas.style.cssText += ';background:#fff;border-radius:12px;border:1px solid #cbd5e1;box-shadow:0 10px 26px rgba(15,23,42,0.16);display:block;max-width:none;';

          const badge = document.createElement('div');
          badge.style.cssText = 'font-size:11.5px;font-weight:700;color:#475569;background:rgba(255,255,255,0.92);padding:2px 10px;border-radius:999px;border:1px solid #e2e8f0;';
          badge.textContent = 'หน้า ' + pageNum + ' / ' + totalPages;

          wrap.appendChild(canvas);
          wrap.appendChild(badge);
          pagesEl.appendChild(wrap);

          const ctx = canvas.getContext('2d');
          if (ctx) {
            const transform = dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined;
            await page.render({ canvas: canvas, canvasContext: ctx, viewport: vp, transform: transform }).promise;
          }
        }
        if (!modalClosed && myGen === renderGen) {
          statusEl.style.display = 'none';
        }
      } catch (err) {
        if (modalClosed || myGen !== renderGen) return;
        statusEl.style.display = 'none';
        pagesEl.innerHTML =
          '<div class="card" style="max-width:420px;text-align:center;border-color:#fecdd3;">' +
            '<div style="font-weight:800;color:#9f1239;margin-bottom:6px;">ไม่สามารถแสดงตัวอย่าง PDF ในหน้าต่างนี้ได้</div>' +
            '<div style="font-size:13px;color:#475569;margin-bottom:14px;">' + esc((err && err.message) || 'กรุณากดดาวน์โหลดเอกสารเพื่อเปิดอ่าน') + '</div>' +
            '<a href="' + esc(downloadUrl) + '" download="' + esc(doc.fileName || doc.title) + '" id="docPreviewErrDownloadLink" class="btn btn-primary btn-sm">⬇ ดาวน์โหลดเอกสาร</a>' +
          '</div>';
        const errDl = document.getElementById('docPreviewErrDownloadLink');
        if (errDl) errDl.onclick = function () { trackPhpDocDownloadLocal(docKey); };
      } finally {
        if (loadingTask && loadingTask.destroy) {
          try { void loadingTask.destroy(); } catch (_e) {}
        }
        if (pdfDoc && pdfDoc.cleanup) {
          try { void pdfDoc.cleanup(); } catch (_e) {}
        }
      }
    }

    const lblEl = document.getElementById('docZoomLabel');
    const applyZoom = function () {
      const pct = Math.round(zoom * 100);
      if (lblEl) lblEl.textContent = pct + '%';
      if (isPdf) {
        void renderPhpPdfPages();
      } else {
        const imgEl = document.getElementById('docPreviewImg');
        if (imgEl) {
          imgEl.style.width = pct + '%';
          imgEl.style.maxWidth = zoom <= 1 ? '100%' : 'none';
        }
      }
    };

    if (document.getElementById('docZoomOut')) {
      document.getElementById('docZoomOut').onclick = function () { zoom = Math.max(0.5, Number((zoom - 0.25).toFixed(2))); applyZoom(); };
    }
    if (document.getElementById('docZoomIn')) {
      document.getElementById('docZoomIn').onclick = function () { zoom = Math.min(2.5, Number((zoom + 0.25).toFixed(2))); applyZoom(); };
    }

    if (isPdf) {
      void renderPhpPdfPages();
    }
  }

  function getComp(id) {
    return state.competitions.find(function (c) { return c.id === id; }) || null;
  }

  function getSchool(id) {
    return state.schools.find(function (s) { return s.id === id; }) || null;
  }

  function getJudge(id) {
    return state.judges.find(function (j) { return j.id === id; }) || null;
  }

  function getManager(id) {
    return state.managers.find(function (m) { return m.id === id; }) || null;
  }

  function getRegistrar(id) {
    return state.registrars.find(function (r) { return r.id === id; }) || null;
  }

  function getCurrentSchool() {
    return state.authSession.role === 'school' ? getSchool(state.authSession.schoolId) : null;
  }

  function getCurrentJudge() {
    return state.authSession.role === 'judge' ? getJudge(state.authSession.judgeId) : null;
  }

  const THAI_MONTH_MAP = {
    'มกราคม': 1, 'ม.ค.': 1, 'ม.ค': 1,
    'กุมภาพันธ์': 2, 'ก.พ.': 2, 'ก.พ': 2,
    'มีนาคม': 3, 'มี.ค.': 3, 'มี.ค': 3,
    'เมษายน': 4, 'เม.ย.': 4, 'เม.ย': 4,
    'พฤษภาคม': 5, 'พ.ค.': 5, 'พ.ค': 5,
    'มิถุนายน': 6, 'มิ.ย.': 6, 'มิ.ย': 6,
    'กรกฎาคม': 7, 'ก.ค.': 7, 'ก.ค': 7,
    'สิงหาคม': 8, 'ส.ค.': 8, 'ส.ค': 8,
    'กันยายน': 9, 'ก.ย.': 9, 'ก.ย': 9,
    'ตุลาคม': 10, 'ต.ค.': 10, 'ต.ค': 10,
    'พฤศจิกายน': 11, 'พ.ย.': 11, 'พ.ย': 11,
    'ธันวาคม': 12, 'ธ.ค.': 12, 'ธ.ค': 12
  };

  function toArabicDigits(input) {
    return String(input || '').replace(/[๐-๙]/g, function (ch) {
      return String(ch.charCodeAt(0) - 0x0e50);
    });
  }

  function parseThaiScheduleStartMs(dateLabel, fallbackLabel) {
    const fallback = fallbackLabel || (state.eventMeta && state.eventMeta.dateTh) || '';
    const candidates = [dateLabel, fallback].filter(function (v) { return Boolean(v && String(v).trim()); });
    const monthNames = Object.keys(THAI_MONTH_MAP).sort(function (a, b) { return b.length - a.length; });
    const escapedMonths = monthNames.map(function (m) { return m.replace(/\./g, '\\.'); }).join('|');
    const thaiRe = new RegExp('(\\d{1,2})\\s*(' + escapedMonths + ')\\s*(?:พ\\.ศ\\.?\\s*)?(\\d{4})');

    for (let i = 0; i < candidates.length; i += 1) {
      const text = toArabicDigits(candidates[i]).trim();
      const isoMatch = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (isoMatch) {
        let year = Number(isoMatch[1]);
        if (year >= 2400) year -= 543;
        const month = Number(isoMatch[2]);
        const day = Number(isoMatch[3]);
        if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
          const ms = Date.parse(year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0') + 'T08:00:00+07:00');
          if (!Number.isNaN(ms)) return ms;
        }
      }
      const slashMatch = text.match(/(\d{1,2})\s*[/-]\s*(\d{1,2})\s*[/-]\s*(\d{4})/);
      if (slashMatch) {
        const day = Number(slashMatch[1]);
        const month = Number(slashMatch[2]);
        let year = Number(slashMatch[3]);
        if (year >= 2400) year -= 543;
        if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
          const ms = Date.parse(year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0') + 'T08:00:00+07:00');
          if (!Number.isNaN(ms)) return ms;
        }
      }
      const thaiMatch = text.match(thaiRe);
      if (thaiMatch) {
        const day = Number(thaiMatch[1]);
        const month = THAI_MONTH_MAP[thaiMatch[2]];
        let year = Number(thaiMatch[3]);
        if (year >= 2400) year -= 543;
        if (month && day >= 1 && day <= 31) {
          const ms = Date.parse(year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0') + 'T08:00:00+07:00');
          if (!Number.isNaN(ms)) return ms;
        }
      }
    }
    return null;
  }

  function getCompetitionResultStatus(isApproved, dateLabel, nowMs, judgeCompleted) {
    if (isApproved) {
      return {
        key: 'announced',
        label: 'ประกาศผลแล้ว',
        order: 3,
        badgeCls: 'badge-emerald'
      };
    }
    if (judgeCompleted) {
      return {
        key: 'pending_approval',
        label: 'รออนุมัติผล',
        order: 2,
        badgeCls: 'badge-sky'
      };
    }
    const startMs = parseThaiScheduleStartMs(dateLabel);
    const currentMs = typeof nowMs === 'number' ? nowMs : Date.now();
    if (startMs !== null && currentMs < startMs) {
      return {
        key: 'upcoming',
        label: 'ยังไม่ถึงกำหนดแข่งขัน',
        order: 0,
        badgeCls: 'badge-slate'
      };
    }
    return {
      key: 'in_progress',
      label: 'กำลังดำเนินการแข่งขัน',
      order: 1,
      badgeCls: 'badge-amber'
    };
  }

  function getRankAwardLabel(rankNum, isAbsent, hasScore, otherPrefix) {
    if (isAbsent) return 'ไม่เข้าร่วมแข่งขัน';
    if (!hasScore || !rankNum || rankNum <= 0) return 'เข้าร่วมการแข่งขัน';
    if (rankNum === 1) return 'ชนะเลิศ';
    if (rankNum === 2) return 'รองชนะเลิศอันดับ 1';
    if (rankNum === 3) return 'รองชนะเลิศอันดับ 2';
    if (rankNum === 4) return 'ชมเชยอันดับ 1';
    if (rankNum === 5) return 'ชมเชยอันดับ 2';
    return (otherPrefix || 'อันดับที่') + ' ' + rankNum;
  }

  const TOP5_CHAMPION_PRIORITY_IDS = ['comp-1', 'comp-6', 'comp-7', 'comp-8', 'comp-9'];
  const TOP5_REMAINING_ORDER_IDS = [
    'comp-1',
    'comp-6',
    'comp-7',
    'comp-8',
    'comp-9',
    'comp-2',
    'comp-3',
    'comp-4',
    'comp-5',
    'comp-10',
  ];

  function buildTop5TrophySchedule(competitions) {
    const compList = Array.isArray(competitions) && competitions.length > 0 ? competitions : state.competitions;
    const remainingCompOrder = TOP5_REMAINING_ORDER_IDS.concat(
      compList
        .map(function (c) { return c.id; })
        .filter(function (id) { return TOP5_REMAINING_ORDER_IDS.indexOf(id) === -1; })
    );

    const slots = [];
    const lookupByKey = {};
    const categorySummaryByKey = {};
    let receiveOrder = 0;

    // ช่วงที่ 1: รางวัลชนะเลิศ 5 กิจกรรมหลัก (ทุกระดับ)
    TOP5_CHAMPION_PRIORITY_IDS.forEach(function (compId) {
      const comp = compList.find(function (c) { return c.id === compId; });
      if (!comp) return;
      (comp.levels || []).forEach(function (level) {
        receiveOrder += 1;
        const normLvl = String(level || '').trim();
        lookupByKey[comp.id + '__' + normLvl + '__1'] = receiveOrder;
        slots.push({
          receiveOrder: receiveOrder,
          period: 1,
          comp: comp,
          level: level,
          rankNum: 1,
          isPrioritySplit: true,
        });
      });
    });

    // ช่วงที่ 2: รางวัลลำดับที่ 2-5 และกิจกรรมอื่น ๆ (จองลำดับที่ 1-5 ครบทุกกิจกรรม ทุกระดับ)
    remainingCompOrder.forEach(function (compId) {
      const comp = compList.find(function (c) { return c.id === compId; });
      if (!comp) return;
      const isPrioritySplit = TOP5_CHAMPION_PRIORITY_IDS.indexOf(comp.id) !== -1;
      const minRank = isPrioritySplit ? 2 : 1;

      (comp.levels || []).forEach(function (level) {
        const normLvl = String(level || '').trim();
        const startOrder = receiveOrder + 1;
        for (let rankNum = minRank; rankNum <= 5; rankNum += 1) {
          receiveOrder += 1;
          lookupByKey[comp.id + '__' + normLvl + '__' + rankNum] = receiveOrder;
          slots.push({
            receiveOrder: receiveOrder,
            period: 2,
            comp: comp,
            level: level,
            rankNum: rankNum,
            isPrioritySplit: isPrioritySplit,
          });
        }
        const endOrder = receiveOrder;
        const rank1Order = lookupByKey[comp.id + '__' + normLvl + '__1'] || startOrder;
        categorySummaryByKey[comp.id + '__' + normLvl] = {
          compId: comp.id,
          level: level,
          isPrioritySplit: isPrioritySplit,
          rank1Order: rank1Order,
          restStartOrder: startOrder,
          restEndOrder: endOrder,
          summaryLabel: isPrioritySplit
            ? ('ชนะเลิศ รับที่ ' + rank1Order + ' • อันดับ 2–5 รับที่ ' + startOrder + '–' + endOrder)
            : ('อันดับ 1–5 รับที่ ' + startOrder + '–' + endOrder),
        };
      });
    });

    return {
      slots: slots,
      lookupByKey: lookupByKey,
      categorySummaryByKey: categorySummaryByKey,
      totalReservedCount: receiveOrder,
    };
  }

  function getCriteria(compId) {
    if (compId === 'comp-7') {
      return [{ key: 'correctAnswers', label: 'จำนวนข้อสอบที่ตอบถูกต้อง (ลงคะแนนตามข้อที่ตอบถูก)', max: 100, maxLabel: '100 ข้อ/คะแนน' }];
    }
    const list = state.customCriteriaByComp[compId];
    return Array.isArray(list) ? list : [];
  }

  function isTwoRoundComp(compId) {
    return compId === 'comp-3' || compId === 'comp-4';
  }

  const LUKTHUNG_SHARED_PANEL_LABEL = 'การร้องเพลงไทยลูกทุ่งส่งเสริมคุณธรรม (ชาย–หญิง)';

  function isSameJudgePanelComp(compIdA, compIdB) {
    const a = String(compIdA || '').trim();
    const b = String(compIdB || '').trim();
    if (!a || !b) return false;
    return a === b || (isTwoRoundComp(a) && isTwoRoundComp(b));
  }

  function getJudgePanelCompLabel(compId, fallbackName) {
    return isTwoRoundComp(compId) ? LUKTHUNG_SHARED_PANEL_LABEL : (fallbackName || '');
  }

  function getJudgePanelSelectLabel(comp) {
    return comp && comp.id === 'comp-3'
      ? (LUKTHUNG_SHARED_PANEL_LABEL + ' — คณะกรรมการร่วม')
      : (comp ? comp.name : '');
  }

  function getEffectiveJudgeCompId(jdg) {
    if (!jdg) return state.judgeScoringDivision || 'comp-3';
    if (isTwoRoundComp(jdg.competitionId)) {
      return state.judgeScoringDivision === 'comp-4' ? 'comp-4' : 'comp-3';
    }
    return jdg.competitionId;
  }

  const ALLOWED_FINALIST_LIMITS = [5, 7, 10];

  function normalizeFinalistLimit(raw) {
    const n = Number(raw);
    return (n === 5 || n === 7 || n === 10) ? n : 10;
  }

  function getFinalistLimit(compId, level) {
    const lvlTrim = String(level || '').trim();
    const meta = (state.evalMeta && (state.evalMeta[compId + '__' + lvlTrim] || state.evalMeta[compId + '__' + level])) || null;
    return normalizeFinalistLimit(meta && meta.finalistLimit);
  }

  function isChairmanJudgePosition(position) {
    const pos = String(position || '');
    return pos.indexOf('ประธาน') !== -1 && pos.indexOf('รองประธาน') === -1;
  }

  const DRAW_ELIGIBLE_COMPETITION_IDS = ['comp-1', 'comp-2', 'comp-3', 'comp-4', 'comp-8', 'comp-9'];

  function isDrawEligibleCompetition(compId) {
    return DRAW_ELIGIBLE_COMPETITION_IDS.indexOf(compId) !== -1;
  }

  function getCompetitionOrderKey(compId, level, round) {
    const lvlTrim = String(level || '').trim();
    return isTwoRoundComp(compId) && round === 'final'
      ? compId + '__' + lvlTrim + '__final'
      : compId + '__' + lvlTrim;
  }

  function sortRegsByCompetitionOrder(regs, compId, level, round) {
    if (!isDrawEligibleCompetition(compId)) {
      return { orderedRegs: regs, drawRecord: null, drawnPositionByRegId: {} };
    }
    const orderKey = getCompetitionOrderKey(compId, level, round || 'qualifying');
    const drawRecord = (state.competitionOrders && state.competitionOrders[orderKey]) || null;
    if (!drawRecord || !Array.isArray(drawRecord.order) || drawRecord.order.length === 0) {
      return { orderedRegs: regs, drawRecord: null, drawnPositionByRegId: {} };
    }
    const orderIdxMap = {};
    drawRecord.order.forEach(function (rid, idx) {
      orderIdxMap[rid] = idx;
    });
    const origIdxMap = {};
    regs.forEach(function (r, idx) {
      origIdxMap[r.id] = idx;
    });
    const orderedRegs = regs.slice().sort(function (a, b) {
      const oa = Object.prototype.hasOwnProperty.call(orderIdxMap, a.id) ? orderIdxMap[a.id] : -1;
      const ob = Object.prototype.hasOwnProperty.call(orderIdxMap, b.id) ? orderIdxMap[b.id] : -1;
      if (oa !== -1 && ob !== -1) return oa - ob;
      if (oa !== -1) return -1;
      if (ob !== -1) return 1;
      return (origIdxMap[a.id] || 0) - (origIdxMap[b.id] || 0);
    });
    const drawnPositionByRegId = {};
    orderedRegs.forEach(function (r) {
      if (Object.prototype.hasOwnProperty.call(orderIdxMap, r.id)) {
        drawnPositionByRegId[r.id] = orderIdxMap[r.id] + 1;
      }
    });
    return { orderedRegs: orderedRegs, drawRecord: drawRecord, drawnPositionByRegId: drawnPositionByRegId };
  }

  function isJudgeOwnSchoolRestricted(jdg, reg) {
    if (!jdg || !reg) return false;
    if (!jdg.schoolId || !reg.schoolId) return false;
    if (reg.competitionId === 'comp-7') return false;
    return jdg.schoolId === reg.schoolId;
  }

  function getExcludedJudgesForReg(reg) {
    const base = (reg && state.recusedJudges && state.recusedJudges[reg.id])
      ? Object.assign({}, state.recusedJudges[reg.id])
      : {};
    if (reg && reg.competitionId !== 'comp-7' && reg.schoolId) {
      state.judges.forEach(function (j) {
        if (isJudgeOwnSchoolRestricted(j, reg)) {
          base[j.id] = true;
        }
      });
    }
    return base;
  }

  function getRoundBreakdown(compId, regId, regObj) {
    const isTwoRound = isTwoRoundComp(compId);
    if (!isTwoRound) {
      return {
        isTwoRound: false,
        activeRound: null,
        activeRoundLabel: '',
        qualifyingCalc: { average100: 0, judgeCount: 0 },
        finalCalc: { average100: 0, judgeCount: 0 },
      };
    }
    const targetReg = regObj || state.registrations.find(function (r) { return r.id === regId; }) || { id: regId, competitionId: compId };
    const rs = state.roundScores[regId] || {};
    const finalScores = rs.final || {};
    const hasFinalMap = Object.keys(finalScores).length > 0;
    const qualScores = rs.qualifying || (!hasFinalMap ? (state.scores[regId] || {}) : {});
    const excluded = getExcludedJudgesForReg(targetReg);
    const qualifyingCalc = P.calculateNormalizedScore(qualScores, excluded);
    const finalCalc = P.calculateNormalizedScore(finalScores, excluded);
    const activeRound = finalCalc.judgeCount > 0 ? 'final' : (qualifyingCalc.judgeCount > 0 ? 'qualifying' : null);
    const activeRoundLabel = activeRound === 'final' ? 'รอบตัดสิน' : (activeRound === 'qualifying' ? 'รอบคัดเลือก' : '');
    return {
      isTwoRound: true,
      activeRound: activeRound,
      activeRoundLabel: activeRoundLabel,
      qualifyingCalc: qualifyingCalc,
      finalCalc: finalCalc,
    };
  }

  function normalizeDharmaChoice(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    const upper = s.toUpperCase();
    if (upper === 'A' || s === 'ก' || s === '1' || s === '๑') return 'A';
    if (upper === 'B' || s === 'ข' || s === '2' || s === '๒') return 'B';
    if (upper === 'C' || s === 'ค' || s === '3' || s === '๓') return 'C';
    if (upper === 'D' || s === 'ง' || s === '4' || s === '๔') return 'D';
    return '';
  }

  function getDharmaChoiceLabels(style) {
    if (style === 'num') return { A: '1', B: '2', C: '3', D: '4' };
    return { A: 'ก', B: 'ข', C: 'ค', D: 'ง' };
  }

  function getResolvedDharmaConfig(level) {
    const raw = (state.dharmaQuizConfigs && state.dharmaQuizConfigs['comp-7__' + level]) || null;
    const qRaw = Number(raw && raw.questionCount);
    const questionCount = Number.isFinite(qRaw) && qRaw >= 1 ? Math.min(100, Math.round(qRaw)) : 50;
    const defPts = Number((100 / questionCount).toFixed(2));
    const pRaw = Number(raw && raw.pointsPerQuestion);
    const pointsPerQuestion = Number.isFinite(pRaw) && pRaw > 0 ? Number(Math.min(100, pRaw).toFixed(2)) : defPts;
    const choiceStyle = raw && raw.choiceStyle === 'num' ? 'num' : 'thai';
    const rawKey = Array.isArray(raw && raw.answerKey) ? raw.answerKey : [];
    const answerKey = [];
    for (let i = 0; i < questionCount; i += 1) {
      answerKey.push(normalizeDharmaChoice(rawKey[i] || ''));
    }
    return {
      questionCount: questionCount,
      pointsPerQuestion: pointsPerQuestion,
      choiceStyle: choiceStyle,
      answerKey: answerKey,
      answerKeyConfiguredCount: raw && typeof raw.answerKeyConfiguredCount === 'number'
        ? raw.answerKeyConfiguredCount
        : answerKey.filter(Boolean).length,
      updatedAt: (raw && raw.updatedAt) || '',
      updatedBy: (raw && raw.updatedBy) || '',
    };
  }

  function parseDharmaAnswerString(rawText, qCount) {
    const out = [];
    for (let i = 0; i < qCount; i += 1) out.push('');
    const chars = String(rawText || '').replace(/[^กขคงABCDabcd1-4๑-๔]/g, '');
    for (let i = 0; i < qCount && i < chars.length; i += 1) {
      out[i] = normalizeDharmaChoice(chars[i]);
    }
    return out;
  }

  function answersToBulkString(answers, style, qCount) {
    const labels = getDharmaChoiceLabels(style);
    const out = [];
    for (let i = 0; i < qCount; i += 1) {
      const c = normalizeDharmaChoice(answers && answers[i]);
      out.push(c ? labels[c] : '-');
    }
    return out.join('');
  }

  function gradeDharmaQuizPreview(cfg, rawAnswers) {
    let correctCount = 0;
    let answeredCount = 0;
    for (let i = 0; i < cfg.questionCount; i += 1) {
      const a = normalizeDharmaChoice(rawAnswers && rawAnswers[i]);
      if (a) answeredCount += 1;
      const k = normalizeDharmaChoice(cfg.answerKey && cfg.answerKey[i]);
      if (k && a === k) correctCount += 1;
    }
    const score = Number(Math.min(100, correctCount * cfg.pointsPerQuestion).toFixed(2));
    return { correctCount: correctCount, answeredCount: answeredCount, score: score };
  }

  function renderDharmaBubbleGridHtml(opts) {
    const qCount = opts.questionCount || 50;
    const style = opts.choiceStyle || 'thai';
    const labels = getDharmaChoiceLabels(style);
    const answers = opts.answers || [];
    const answerKey = opts.answerKey || null;
    const disabled = Boolean(opts.disabled);
    const dataPrefix = opts.dataAttr || 'data-dharma-q';
    const colSize = 10;
    const numCols = Math.ceil(qCount / colSize);
    const cols = [];
    for (let c = 0; c < numCols; c += 1) {
      const start = c * colSize;
      const end = Math.min(qCount, start + colSize);
      const rows = [];
      for (let i = start; i < end; i += 1) {
        const chosen = normalizeDharmaChoice(answers[i]);
        const keyChoice = answerKey ? normalizeDharmaChoice(answerKey[i]) : '';
        const btns = ['A', 'B', 'C', 'D'].map(function (code) {
          const isSel = chosen === code;
          let styleStr = 'width:26px;height:26px;border-radius:999px;border:1px solid #cbd5e1;background:#fff;color:#475569;font-size:11.5px;font-weight:700;cursor:' + (disabled ? 'not-allowed' : 'pointer') + ';';
          if (isSel) {
            if (keyChoice) {
              styleStr = (chosen === keyChoice)
                ? 'width:26px;height:26px;border-radius:999px;border:1px solid #059669;background:#059669;color:#fff;font-size:11.5px;font-weight:800;cursor:' + (disabled ? 'not-allowed' : 'pointer') + ';'
                : 'width:26px;height:26px;border-radius:999px;border:1px solid #e11d48;background:#e11d48;color:#fff;font-size:11.5px;font-weight:800;cursor:' + (disabled ? 'not-allowed' : 'pointer') + ';';
            } else {
              styleStr = 'width:26px;height:26px;border-radius:999px;border:1px solid #0284c7;background:#0284c7;color:#fff;font-size:11.5px;font-weight:800;cursor:' + (disabled ? 'not-allowed' : 'pointer') + ';';
            }
          } else if (keyChoice && chosen && chosen !== keyChoice && code === keyChoice) {
            styleStr = 'width:26px;height:26px;border-radius:999px;border:1.5px dashed #10b981;background:#ecfdf5;color:#047857;font-size:11.5px;font-weight:800;cursor:' + (disabled ? 'not-allowed' : 'pointer') + ';';
          }
          return '<button type="button" class="dharma-bubble-btn" ' + dataPrefix + '="' + i + '" data-choice="' + code + '"' + (disabled ? ' disabled' : '') + ' style="' + styleStr + '">' + esc(labels[code]) + '</button>';
        }).join('');
        rows.push(
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:4px;padding:3px 4px;border-bottom:1px solid #f1f5f9;">' +
            '<span style="font-size:11.5px;font-weight:700;color:#475569;min-width:24px;text-align:right;">' + (i + 1) + '.</span>' +
            '<div style="display:flex;gap:3px;">' + btns + '</div>' +
          '</div>'
        );
      }
      cols.push(
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:6px;">' +
          '<div style="font-size:11px;font-weight:800;color:#0f172a;text-align:center;background:#f8fafc;border-radius:6px;padding:3px 0;margin-bottom:4px;">ข้อ ' + (start + 1) + '–' + end + '</div>' +
          rows.join('') +
        '</div>'
      );
    }
    return '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:8px;">' + cols.join('') + '</div>';
  }

  function printBlankDharmaAnswerSheet(level, regItem) {
    const cfg = getResolvedDharmaConfig(level);
    const sch = regItem ? getSchool(regItem.schoolId) : null;
    const studentsLine = regItem
      ? (regItem.students || []).map(function (s) { return s.name; }).filter(Boolean).join(', ')
      : '';
    const teamQrDataUrl = (regItem && P && typeof P.getTeamQrDataUrl === 'function')
      ? P.getTeamQrDataUrl(regItem.id, 180)
      : '';
    if (window.DharmaOmr && typeof window.DharmaOmr.buildPrintableHtml === 'function') {
      const omrHtml = window.DharmaOmr.buildPrintableHtml({
        questionCount: cfg.questionCount,
        pointsPerQuestion: cfg.pointsPerQuestion,
        choiceStyle: cfg.choiceStyle,
        level: level,
        eventTitle: state.eventMeta.titleTh || '',
        schoolName: sch ? sch.name : '',
        studentsLine: studentsLine,
        teamQrDataUrl: teamQrDataUrl,
      });
      openPreview('กระดาษคำตอบ OMR (' + cfg.questionCount + ' ข้อ) - ' + level, omrHtml, 'A4 portrait');
      return;
    }
    showToast('ไม่พบโมดูลพิมพ์กระดาษคำตอบ OMR', 'error');
  }

  function printAllDharmaTeamAnswerSheets(targetLevel) {
    const comp = getComp('comp-7');
    if (!comp) return;
    if (!window.DharmaOmr || typeof window.DharmaOmr.buildPrintableHtml !== 'function') {
      showToast('ไม่พบโมดูลพิมพ์กระดาษคำตอบ OMR', 'error');
      return;
    }
    const lvlFilter = targetLevel || 'ทั้งหมด';
    const levelsToPrint = lvlFilter === 'ทั้งหมด'
      ? (comp.levels || [])
      : (comp.levels || []).filter(function (l) { return String(l || '').trim() === String(lvlFilter).trim(); });

    const sheetChunks = [];
    levelsToPrint.forEach(function (lvl) {
      const cfg = getResolvedDharmaConfig(lvl);
      const lvlRegs = state.registrations
        .filter(function (r) {
          return r.competitionId === 'comp-7' && String(r.level || '').trim() === String(lvl || '').trim();
        })
        .slice()
        .sort(function (a, b) {
          const sa = getSchool(a.schoolId);
          const sb = getSchool(b.schoolId);
          return String(sa ? sa.name : '').localeCompare(String(sb ? sb.name : ''), 'th');
        });

      lvlRegs.forEach(function (reg) {
        const sch = getSchool(reg.schoolId);
        const studentsLine = (reg.students || []).map(function (s) { return s.name; }).filter(Boolean).join(', ');
        const teamQrDataUrl = (P && typeof P.getTeamQrDataUrl === 'function')
          ? P.getTeamQrDataUrl(reg.id, 180)
          : '';
        sheetChunks.push(window.DharmaOmr.buildPrintableHtml({
          questionCount: cfg.questionCount,
          pointsPerQuestion: cfg.pointsPerQuestion,
          choiceStyle: cfg.choiceStyle,
          level: lvl,
          eventTitle: state.eventMeta.titleTh || '',
          schoolName: sch ? sch.name : '',
          studentsLine: studentsLine,
          teamQrDataUrl: teamQrDataUrl,
        }));
      });
    });

    if (sheetChunks.length === 0) {
      showToast('ไม่พบทีมผู้เข้าแข่งขันกิจกรรมตอบปัญหาธรรมะที่สมัครเข้าร่วมตามเงื่อนไขที่เลือก', 'error');
      return;
    }

    const scopeLabel = lvlFilter === 'ทั้งหมด' ? 'ทุกระดับชั้น' : lvlFilter;
    openPreview('กระดาษคำตอบ OMR ทุกทีม (' + scopeLabel + ' • ' + sheetChunks.length + ' ทีม)', sheetChunks.join(''), 'A4 portrait');
  }

  function getCurrentDharmaActorId() {
    if (!state.authSession) return '';
    if (state.authSession.role === 'admin') return 'admin';
    if (state.authSession.role === 'manager') return 'manager:' + String(state.authSession.userId || '');
    if (state.authSession.role === 'judge' && state.authSession.judgeId) return 'judge:' + String(state.authSession.judgeId);
    return '';
  }

  function isDharmaLiveEligible() {
    if (!state.authSession) return false;
    const role = state.authSession.role;
    if (role === 'admin' || role === 'manager') return true;
    if (role === 'judge') {
      const j = getCurrentJudge();
      return Boolean(j && j.competitionId === 'comp-7');
    }
    return false;
  }

  function getDharmaModeLabel(mode) {
    if (mode === 'scan') return 'สแกน OMR';
    if (mode === 'manual') return 'กรอกคะแนนปกติ';
    return 'คีย์คำตอบ';
  }

  function getDharmaTeamGradingStatus(regId) {
    const myActorId = getCurrentDharmaActorId();
    const claim = (state.dharmaQuizClaims && state.dharmaQuizClaims[regId]) || null;
    const sheet = (state.dharmaQuizSheets && state.dharmaQuizSheets[regId]) || null;
    const regScoreObj = state.scores[regId] || {};
    const scoreKeys = Object.keys(regScoreObj);
    const firstGraderId = (sheet && sheet.gradedByJudgeId) || (scoreKeys[0] || '');
    const graderObj = firstGraderId ? state.judges.find(function (j) { return j.id === firstGraderId; }) : null;
    const graderLabel =
      (sheet && sheet.gradedByName) ||
      (graderObj && graderObj.name) ||
      ((firstGraderId === '__direct__' || firstGraderId === 'admin') ? 'ผู้ดูแลระบบ' : firstGraderId);
    const graderActorId =
      (sheet && sheet.gradedByActorId) ||
      (firstGraderId ? ((firstGraderId === '__direct__' || firstGraderId === 'admin') ? 'admin' : 'judge:' + firstGraderId) : '');
    const savedScoreVal = (sheet && typeof sheet.score === 'number')
      ? sheet.score
      : (firstGraderId && typeof regScoreObj[firstGraderId] === 'number' ? regScoreObj[firstGraderId] : null);
    const hasSaved = savedScoreVal !== null && savedScoreVal !== undefined && !Number.isNaN(Number(savedScoreVal));
    const isClaimedByOther = Boolean(claim && claim.actorId && claim.actorId !== myActorId);
    const isClaimedByMe = Boolean(claim && claim.actorId && claim.actorId === myActorId);
    const isGradedByOther = Boolean(hasSaved && graderActorId && graderActorId !== myActorId);
    return {
      claim: claim,
      sheet: sheet,
      savedScoreVal: hasSaved ? Number(savedScoreVal) : null,
      graderLabel: graderLabel || '',
      graderActorId: graderActorId,
      hasSaved: hasSaved,
      isClaimedByOther: isClaimedByOther,
      isClaimedByMe: isClaimedByMe,
      isGradedByOther: isGradedByOther,
    };
  }

  function showDharmaConflictModal(options) {
    const mc = document.getElementById('modalContainer');
    if (!mc) return;
    const isProgress = options.conflictType === 'in_progress';
    const headerBg = isProgress
      ? 'linear-gradient(to right,#be123c,#e11d48)'
      : 'linear-gradient(to right,#b45309,#d97706)';
    mc.innerHTML =
      '<div class="modal-backdrop z-results" id="dharmaConflictBackdrop" style="z-index:160;">' +
        '<div class="modal-box" style="max-width:500px;overflow:hidden;">' +
          '<div class="modal-header" style="background:' + headerBg + ';color:#fff;">' +
            '<strong>' + esc(options.title || (isProgress ? '⚠️ พบกรรมการท่านอื่นกำลังตรวจทีมนี้อยู่' : '⚠️ ทีมนี้ถูกตรวจและบันทึกคะแนนแล้ว')) + '</strong>' +
            '<button type="button" class="btn btn-outline btn-xs" style="background:rgba(255,255,255,0.2);color:#fff;border-color:rgba(255,255,255,0.35);" id="btnCloseDharmaConflictX">✕</button>' +
          '</div>' +
          '<div class="modal-body stack" style="font-size:13.5px;line-height:1.6;">' +
            '<div class="card-compact" style="background:' + (isProgress ? '#fff1f2' : '#fffbeb') + ';border-color:' + (isProgress ? '#fda4af' : '#fde68a') + ';color:' + (isProgress ? '#881337' : '#78350f') + ';font-weight:700;">' +
              esc(options.message || 'กรุณาตรวจสอบสถานะก่อนบันทึกทับ') +
            '</div>' +
            (options.detailHtml ? '<div style="font-size:12.5px;color:#475569;">' + options.detailHtml + '</div>' : '') +
            '<div style="font-size:12px;color:#64748b;">หากต้องการตรวจหรือบันทึกคะแนนทับข้อมูลเดิม กรุณากดยืนยันด้านล่าง มิฉะนั้นกดยกเลิกเพื่อไปตรวจทีมอื่นที่ยังว่าง</div>' +
          '</div>' +
          '<div style="padding:12px 18px;border-top:1px solid #e2e8f0;background:#f8fafc;display:flex;justify-content:flex-end;gap:10px;">' +
            '<button type="button" class="btn btn-outline btn-sm" id="btnDharmaConflictCancel">ยกเลิก</button>' +
            '<button type="button" class="btn ' + (isProgress ? 'btn-rose' : 'btn-amber') + ' btn-sm" id="btnDharmaConflictProceed">' + esc(options.confirmLabel || 'ยืนยันดำเนินการต่อ') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    const closeModal = function () {
      if (mc) mc.innerHTML = '';
    };
    document.getElementById('dharmaConflictBackdrop').onclick = function (e) {
      if (e.target.id === 'dharmaConflictBackdrop') closeModal();
    };
    document.getElementById('btnCloseDharmaConflictX').onclick = closeModal;
    document.getElementById('btnDharmaConflictCancel').onclick = closeModal;
    document.getElementById('btnDharmaConflictProceed').onclick = async function () {
      const btn = document.getElementById('btnDharmaConflictProceed');
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'กำลังดำเนินการ...';
      }
      closeModal();
      if (typeof options.onConfirm === 'function') {
        await options.onConfirm();
      }
    };
  }

  function buildJudgeDharmaClaimBannerHtml(regId, options) {
    const info = getDharmaTeamGradingStatus(regId);
    const isAbsent = Boolean(options && options.isAbsent);
    const isRecused = Boolean(options && options.isRecused);
    const isApproved = Boolean(options && options.isApproved);
    if (isAbsent || isRecused || isApproved) return '';
    if (info.isClaimedByOther) {
      return '<div style="padding:10px 14px;border-radius:10px;background:#fff1f2;border:1.5px solid #fda4af;color:#9f1239;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
        '<div style="font-size:12.5px;font-weight:700;">⏳ <strong>กำลังตรวจโดย ' + esc(info.claim.judgeName || 'กรรมการท่านอื่น') + '</strong> (' + esc(getDharmaModeLabel(info.claim.mode)) + ') — ระบบล็อกป้องกันการตรวจซ้ำซ้อน</div>' +
        '<button type="button" class="btn btn-rose btn-xs jdg-dharma-takeover" data-reg="' + esc(regId) + '">รับช่วงตรวจแทน</button>' +
      '</div>';
    }
    if (info.isClaimedByMe) {
      return '<div style="padding:8px 14px;border-radius:10px;background:#f0f9ff;border:1px solid #7dd3fc;color:#0369a1;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
        '<div style="font-size:12px;font-weight:700;">● <strong>คุณกำลังตรวจทีมนี้อยู่</strong> (ระบบแจ้งป้ายให้กรรมการทุกท่านเห็นแล้วเพื่อกันตรวจชนกัน)</div>' +
        '<button type="button" class="btn btn-outline btn-xs jdg-dharma-release" data-reg="' + esc(regId) + '">ปล่อยสิทธิ์ตรวจ</button>' +
      '</div>';
    }
    return '';
  }

  function buildSeDharmaLiveHtml(regId) {
    const info = getDharmaTeamGradingStatus(regId);
    const parts = [];
    if (info.isClaimedByOther) {
      parts.push('<div style="margin-bottom:4px;"><span class="badge badge-rose">⏳ กำลังตรวจโดย ' + esc(info.claim.judgeName || 'กรรมการ') + ' (' + esc(getDharmaModeLabel(info.claim.mode)) + ')</span></div>');
    } else if (info.isClaimedByMe) {
      parts.push('<div style="margin-bottom:4px;"><span class="badge badge-sky">● คุณกำลังตรวจทีมนี้</span></div>');
    }
    if (info.sheet) {
      parts.push(
        '<div style="font-size:12px;font-weight:700;color:#047857;" class="tabular-nums">ตรวจกระดาษคำตอบ · ' + info.sheet.correctCount + '/' + info.sheet.totalQuestions + ' ข้อ</div>' +
        '<div style="font-size:11px;color:#64748b;">โดย ' + esc(info.graderLabel || '-') + '</div>'
      );
    } else if (info.hasSaved) {
      parts.push(
        '<div style="font-size:12px;font-weight:700;color:#0369a1;">กรอกคะแนนปกติ (' + Number(info.savedScoreVal).toFixed(2) + ')</div>' +
        '<div style="font-size:11px;color:#64748b;">โดย ' + esc(info.graderLabel || '-') + '</div>'
      );
    } else if (!info.isClaimedByOther && !info.isClaimedByMe) {
      parts.push('<span style="font-size:11.5px;color:#94a3b8;">รอตรวจ / กรอกคะแนน</span>');
    }
    return parts.join('');
  }

  function isDharmaUiEditingNow() {
    const active = document.activeElement;
    const main = document.getElementById('appMain');
    if (active && main && main.contains(active)) {
      const tag = (active.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    }
    const mc = document.getElementById('modalContainer');
    if (mc && mc.innerHTML.trim() !== '') return true;
    if (document.getElementById('dharmaOmrModalRoot')) return true;
    return false;
  }

  function updateDharmaSyncClockDom() {
    const clockEl = document.getElementById('dharmaLiveSyncClock');
    if (clockEl) {
      const now = new Date();
      const pad = function (n) { return n < 10 ? '0' + n : String(n); };
      clockEl.textContent = 'อัปเดตล่าสุด ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    }
  }

  function syncDharmaDomStatusInPlace(options) {
    updateDharmaSyncClockDom();
    if (window.DharmaOmr && typeof window.DharmaOmr.refreshLiveStatus === 'function') {
      window.DharmaOmr.refreshLiveStatus(state.dharmaQuizClaims || {}, state.dharmaQuizSheets || {}, state.scores || {});
    }
    if (state.activeMenu === 'score-entry' && state.scoreEntryCompId === 'comp-7') {
      state.registrations.forEach(function (r) {
        if (r.competitionId !== 'comp-7') return;
        const cell = document.getElementById('seDharmaLive_' + r.id);
        if (cell) cell.innerHTML = buildSeDharmaLiveHtml(r.id);
      });
    }
    if (state.activeMenu === 'judge-scoring') {
      const jdg = getCurrentJudge();
      if (jdg && jdg.competitionId === 'comp-7') {
        const metaKey = jdg.competitionId + '__' + jdg.level;
        const isApproved = Boolean(state.evalMeta[metaKey] && state.evalMeta[metaKey].approved);
        state.registrations.forEach(function (r) {
          if (r.competitionId !== 'comp-7' || r.level !== jdg.level) return;
          const wrap = document.getElementById('dharmaClaimBanner_' + r.id);
          if (wrap) {
            const isAb = Boolean(state.absentRegs[r.id]);
            const isRec = Boolean((state.recusedJudges[r.id] && state.recusedJudges[r.id][jdg.id]) || isJudgeOwnSchoolRestricted(jdg, r));
            wrap.innerHTML = buildJudgeDharmaClaimBannerHtml(r.id, { isAbsent: isAb, isRecused: isRec, isApproved: isApproved });
            bindJudgeDharmaClaimActionButtons(wrap);
          }
          const topBadge = document.getElementById('dharmaTopClaimBadge_' + r.id);
          if (topBadge) {
            const info = getDharmaTeamGradingStatus(r.id);
            topBadge.innerHTML = info.isClaimedByOther
              ? '<span class="badge badge-rose">⏳ กำลังตรวจโดย ' + esc(info.claim.judgeName || 'กรรมการ') + '</span> '
              : (info.isClaimedByMe ? '<span class="badge badge-sky">● คุณกำลังตรวจ</span> ' : '');
          }
        });
      }
    }
    if (options && options.dataChanged && !isDharmaUiEditingNow()) {
      if (state.activeMenu === 'judge-scoring' || state.activeMenu === 'score-entry' || state.activeMenu === 'admin-competition-manage') {
        const prevY = window.scrollY;
        renderMainContent();
        window.scrollTo(0, prevY);
      }
    }
  }

  function bindJudgeDharmaClaimActionButtons(scopeEl) {
    if (!scopeEl) return;
    scopeEl.querySelectorAll('.jdg-dharma-takeover').forEach(function (btn) {
      btn.onclick = function () {
        const rId = btn.getAttribute('data-reg');
        if (!rId) return;
        const info = getDharmaTeamGradingStatus(rId);
        const mode = state.judgeDharmaModeByReg[rId] === 'direct' ? 'manual' : 'sheet';
        if (info.isClaimedByOther) {
          showDharmaConflictModal({
            conflictType: 'in_progress',
            title: 'ยืนยันรับช่วงตรวจแทน',
            message: 'ขณะนี้ "' + (info.claim.judgeName || 'กรรมการท่านอื่น') + '" กำลังตรวจทีมนี้อยู่ (' + getDharmaModeLabel(info.claim.mode) + ') ต้องการรับช่วงตรวจแทนหรือไม่?',
            confirmLabel: '✓ ยืนยันรับช่วงตรวจแทน',
            onConfirm: async function () {
              const res = await claimDharmaTeam(rId, mode, { forceTakeover: true });
              if (res && res.ok) {
                state.unlockedScoreCards[rId] = true;
                showToast('รับช่วงสิทธิ์การตรวจทีมนี้เรียบร้อยแล้ว');
                renderAll();
              }
            },
          });
        } else {
          void claimDharmaTeam(rId, mode, { forceTakeover: true }).then(function (res) {
            if (res && res.ok) {
              state.unlockedScoreCards[rId] = true;
              renderAll();
            }
          });
        }
      };
    });
    scopeEl.querySelectorAll('.jdg-dharma-release').forEach(function (btn) {
      btn.onclick = function () {
        const rId = btn.getAttribute('data-reg');
        if (!rId) return;
        void releaseDharmaTeam(rId).then(function () {
          showToast('ปล่อยสิทธิ์การตรวจทีมนี้แล้ว');
          renderAll();
        });
      };
    });
  }

  async function claimDharmaTeam(regId, mode, opts) {
    if (!regId || !isDharmaLiveEligible()) return { ok: false };
    const options = opts || {};
    const targetMode = mode === 'scan' ? 'scan' : (mode === 'manual' ? 'manual' : 'sheet');
    if (!options.forceTakeover && state.activeLocalDharmaClaims[regId] === targetMode) {
      const curClaim = state.dharmaQuizClaims && state.dharmaQuizClaims[regId];
      if (curClaim && curClaim.actorId === getCurrentDharmaActorId()) {
        return { ok: true, cached: true };
      }
    }
    try {
      state.activeLocalDharmaClaims[regId] = targetMode;
      const res = await apiCall('claim_dharma_quiz_team', {
        registrationId: regId,
        mode: targetMode,
        forceTakeover: Boolean(options.forceTakeover),
      });
      syncDharmaDomStatusInPlace();
      return { ok: true, claim: res.claim };
    } catch (err) {
      delete state.activeLocalDharmaClaims[regId];
      syncDharmaDomStatusInPlace();
      if (err && err.status === 409 && err.conflictData && err.conflictData.conflict) {
        if (options.showModalOnConflict) {
          const c = err.conflictData.claim || {};
          showDharmaConflictModal({
            conflictType: 'in_progress',
            title: '⚠️ ทีมนี้กำลังถูกตรวจโดยกรรมการท่านอื่น',
            message: err.message || ('ขณะนี้ "' + (c.judgeName || 'กรรมการท่านอื่น') + '" กำลังตรวจทีมนี้อยู่'),
            confirmLabel: 'รับช่วงตรวจแทน',
            onConfirm: async function () {
              await claimDharmaTeam(regId, targetMode, { forceTakeover: true });
              state.unlockedScoreCards[regId] = true;
              renderAll();
            },
          });
        }
        return { ok: false, conflict: true, error: err.message, conflictData: err.conflictData };
      }
      if (!options.silent) {
        showToast(err.message || 'ไม่สามารถล็อกสิทธิ์ตรวจได้', 'error');
      }
      return { ok: false, error: err.message };
    }
  }

  async function releaseDharmaTeam(regId) {
    if (!regId) return;
    delete state.activeLocalDharmaClaims[regId];
    if (!isDharmaLiveEligible()) return;
    try {
      await apiCall('release_dharma_quiz_team', { registrationId: regId });
      syncDharmaDomStatusInPlace();
    } catch (_e) {
      // ignore transient release error
    }
  }

  function releaseMyDharmaClaimsKeepalive() {
    if (!isDharmaLiveEligible()) return;
    const ids = Object.keys(state.activeLocalDharmaClaims || {});
    if (ids.length === 0) return;
    state.activeLocalDharmaClaims = {};
    try {
      fetch('api.php?action=release_dharma_quiz_team', {
        method: 'POST',
        keepalive: true,
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': state.csrfToken,
        },
        body: JSON.stringify({ releaseAllMine: true }),
      }).catch(function () {});
    } catch (_e) {}
  }

  let lastDharmaSyncHash = '';
  let dharmaSyncInFlight = false;
  async function pollDharmaLiveSync(force) {
    if (!isDharmaLiveEligible()) return;
    if (!force && document.visibilityState !== 'visible') return;
    const isRelevantMenu =
      state.activeMenu === 'judge-scoring' ||
      state.activeMenu === 'score-entry' ||
      state.activeMenu === 'admin-competition-manage' ||
      Boolean(document.getElementById('dharmaOmrModalRoot'));
    if (!force && !isRelevantMenu) return;
    const now = Date.now();
    if (!force && now - (state.dharmaLiveLastSyncAt || 0) < 2500) return;
    if (dharmaSyncInFlight) return;
    dharmaSyncInFlight = true;
    state.dharmaLiveLastSyncAt = now;
    try {
      const resp = await fetch('api.php?action=dharma_live_sync', {
        method: 'GET',
        credentials: 'same-origin',
      });
      if (!resp.ok) return;
      const data = await resp.json();
      if (!data || !data.ok) return;
      const nextClaims = (data.dharmaQuizClaims && typeof data.dharmaQuizClaims === 'object' && !Array.isArray(data.dharmaQuizClaims)) ? data.dharmaQuizClaims : {};
      const nextSheets = (data.dharmaQuizSheets && typeof data.dharmaQuizSheets === 'object' && !Array.isArray(data.dharmaQuizSheets)) ? data.dharmaQuizSheets : {};
      const nextScores = (data.scores && typeof data.scores === 'object' && !Array.isArray(data.scores)) ? data.scores : {};
      const nextCheckIns = (data.checkIns && typeof data.checkIns === 'object' && !Array.isArray(data.checkIns)) ? data.checkIns : {};
      const nextAbsent = (data.absentRegs && typeof data.absentRegs === 'object' && !Array.isArray(data.absentRegs)) ? data.absentRegs : {};
      const nextMeta = (data.evalMeta && typeof data.evalMeta === 'object' && !Array.isArray(data.evalMeta)) ? data.evalMeta : {};

      const coreHash = JSON.stringify([nextSheets, nextScores, nextCheckIns, nextAbsent, nextMeta]);
      const dataChanged = lastDharmaSyncHash !== '' && coreHash !== lastDharmaSyncHash;
      const claimsChanged = JSON.stringify(state.dharmaQuizClaims || {}) !== JSON.stringify(nextClaims);
      lastDharmaSyncHash = coreHash;

      state.dharmaQuizClaims = nextClaims;
      state.dharmaQuizSheets = nextSheets;
      state.scores = nextScores;
      if (data.scoreCriteriaDetails && typeof data.scoreCriteriaDetails === 'object' && !Array.isArray(data.scoreCriteriaDetails)) {
        state.scoreCriteriaDetails = data.scoreCriteriaDetails;
      }
      state.checkIns = nextCheckIns;
      state.absentRegs = nextAbsent;
      state.evalMeta = nextMeta;

      if (dataChanged || claimsChanged || force) {
        syncDharmaDomStatusInPlace({ dataChanged: dataChanged });
      } else {
        updateDharmaSyncClockDom();
      }
    } catch (_e) {
      // ignore transient polling error
    } finally {
      dharmaSyncInFlight = false;
    }
  }

  function openDharmaOmrScannerForLevel(level, targetRegId, onApplied) {
    if (!window.DharmaOmr || typeof window.DharmaOmr.openScannerModal !== 'function') {
      showToast('ไม่พบโมดูลสแกนกระดาษคำตอบ OMR', 'error');
      return;
    }
    const cfg = getResolvedDharmaConfig(level);
    const allCompRegs = state.registrations.filter(function (r) {
      return r.competitionId === 'comp-7';
    });
    const levelRegs = allCompRegs.filter(function (r) {
      return String(r.level || '').trim() === String(level || '').trim();
    });
    window.DharmaOmr.openScannerModal({
      level: level,
      questionCount: cfg.questionCount,
      pointsPerQuestion: cfg.pointsPerQuestion,
      choiceStyle: cfg.choiceStyle,
      answerKey: cfg.answerKey,
      registrations: levelRegs,
      allCompRegistrations: allCompRegs,
      initialTargetRegId: targetRegId || null,
      dharmaQuizClaims: state.dharmaQuizClaims || {},
      dharmaQuizSheets: state.dharmaQuizSheets || {},
      scores: state.scores || {},
      judges: state.judges || [],
      currentActorId: getCurrentDharmaActorId(),
      onTeamFocusClaim: function (rId, mode) {
        void claimDharmaTeam(rId, mode || 'scan', { silent: true });
      },
      onTeamBlurRelease: function (rId) {
        if (rId && !state.unlockedScoreCards[rId]) {
          void releaseDharmaTeam(rId);
        }
      },
      onModalClose: function (rId) {
        if (rId && state.activeLocalDharmaClaims[rId] === 'scan' && !state.unlockedScoreCards[rId]) {
          void releaseDharmaTeam(rId);
        }
      },
      getSchoolName: function (schoolId) {
        const s = getSchool(schoolId);
        return s ? s.name : 'ไม่ระบุโรงเรียน';
      },
      onApply: async function (regId, scannedAnswers, autoSubmit, confirmOverwrite) {
        const targetReg = levelRegs.find(function (r) { return r.id === regId; });
        if (!targetReg) return;
        if (state.authSession.role === 'judge' && !isRegCheckedIn(targetReg.id)) {
          const schObj = getSchool(targetReg.schoolId);
          const stNames = (targetReg.students || []).map(function (s) { return s.name; }).join(', ');
          showJudgeUncheckedCheckinModal(schObj ? schObj.name : '-', stNames || '-');
          return;
        }
        const padded = [];
        for (let i = 0; i < cfg.questionCount; i += 1) {
          padded.push(normalizeDharmaChoice(scannedAnswers && scannedAnswers[i]));
        }
        state.judgeDharmaModeByReg[targetReg.id] = 'sheet';
        state.dharmaSheetDrafts[targetReg.id] = padded;
        state.dharmaBulkInputByReg[targetReg.id] = answersToBulkString(padded, cfg.choiceStyle, cfg.questionCount);
        state.unlockedScoreCards[targetReg.id] = true;

        if (typeof onApplied === 'function') {
          onApplied(padded, autoSubmit, targetReg, Boolean(confirmOverwrite));
          return;
        }

        if (autoSubmit) {
          const submitOmrGrade = async function (overwriteFlag) {
            try {
              const payload = {
                registrationId: targetReg.id,
                answers: padded,
                confirmOverwrite: Boolean(overwriteFlag),
              };
              if (state.authSession.role !== 'judge') {
                const lvlJdgs = state.judges.filter(function (j) {
                  return j.competitionId === 'comp-7' && String(j.level || '').trim() === String(targetReg.level || '').trim();
                });
                if (lvlJdgs[0]) payload.graderJudgeId = lvlJdgs[0].id;
              }
              const res = await apiCall('grade_dharma_quiz_sheet', payload);
              delete state.unlockedScoreCards[targetReg.id];
              delete state.scoreEntryDrafts[targetReg.id];
              delete state.activeLocalDharmaClaims[targetReg.id];
              if (state.draftCriteriaScores[targetReg.id] && res.sheet) {
                state.draftCriteriaScores[targetReg.id].correctAnswers = res.sheet.score;
              }
              showToast(res.message || 'สแกนตรวจและบันทึกคะแนนเรียบร้อยแล้ว');
              renderAll();
            } catch (err) {
              if (err && err.status === 409 && err.conflictData && err.conflictData.conflict) {
                showDharmaConflictModal({
                  conflictType: err.conflictData.conflictType,
                  message: err.message,
                  confirmLabel: '✓ ยืนยันบันทึกคะแนนทับ',
                  onConfirm: function () { return submitOmrGrade(true); },
                });
              } else {
                showToast(err.message, 'error');
              }
              renderAll();
            }
          };
          await submitOmrGrade(Boolean(confirmOverwrite));
        } else {
          await claimDharmaTeam(targetReg.id, 'sheet', { forceTakeover: Boolean(confirmOverwrite), silent: true });
          showToast('นำเข้าคำตอบจากการสแกน OMR ลงตารางเรียบร้อยแล้ว กรุณาตรวจสอบและกดบันทึกคะแนน');
          renderAll();
        }
      },
    });
  }

  function openDharmaConfigModal(level, onSaved) {
    const mc = document.getElementById('modalContainer');
    if (!mc) return;
    let draft = getResolvedDharmaConfig(level);
    let bulkText = answersToBulkString(draft.answerKey, draft.choiceStyle, draft.questionCount);

    function renderModal() {
      const labels = getDharmaChoiceLabels(draft.choiceStyle);
      const maxTotal = Number((draft.questionCount * draft.pointsPerQuestion).toFixed(2));
      const keyFilled = draft.answerKey.filter(Boolean).length;
      mc.innerHTML =
        '<div class="modal-backdrop z-results" id="dharmaCfgBackdrop">' +
          '<div class="modal-box wide" style="display:flex;flex-direction:column;">' +
            '<div class="modal-header" style="background:linear-gradient(to right,#0284c7,#0f766e);color:#fff;">' +
              '<div><strong>📋 ตั้งค่ากระดาษคำตอบและเฉลย (ตอบปัญหาธรรมะ)</strong><div style="font-size:12px;opacity:0.9;">ระดับ: ' + esc(level) + '</div></div>' +
              '<button type="button" class="btn btn-outline btn-xs" style="background:rgba(255,255,255,0.2);color:#fff;border-color:rgba(255,255,255,0.35);" id="btnCloseDharmaCfgX">✕</button>' +
            '</div>' +
            '<div class="modal-body stack" style="overflow-y:auto;flex:1;">' +
              '<div class="card-compact row-wrap" style="background:#f8fafc;gap:12px;align-items:flex-end;">' +
                '<div>' +
                  '<label class="field-label">จำนวนข้อสอบ</label>' +
                  '<div class="row-wrap" style="gap:6px;">' +
                    '<button type="button" class="btn btn-xs ' + (draft.questionCount === 50 ? 'btn-sky' : 'btn-outline') + '" id="btnDharmaPreset50">50 ข้อ</button>' +
                    '<button type="button" class="btn btn-xs ' + (draft.questionCount === 100 ? 'btn-sky' : 'btn-outline') + '" id="btnDharmaPreset100">100 ข้อ</button>' +
                    '<input type="number" min="1" max="100" id="inpDharmaQCount" class="input" style="width:76px;text-align:center;" value="' + draft.questionCount + '" />' +
                  '</div>' +
                '</div>' +
                '<div>' +
                  '<label class="field-label">คะแนนต่อข้อ</label>' +
                  '<input type="number" min="0.01" max="100" step="0.01" id="inpDharmaPts" class="input" style="width:92px;text-align:center;" value="' + draft.pointsPerQuestion + '" />' +
                '</div>' +
                '<div>' +
                  '<label class="field-label">รูปแบบตัวเลือก</label>' +
                  '<select id="selDharmaChoiceStyle" class="select" style="width:auto;">' +
                    '<option value="thai"' + (draft.choiceStyle === 'thai' ? ' selected' : '') + '>ก ข ค ง</option>' +
                    '<option value="num"' + (draft.choiceStyle === 'num' ? ' selected' : '') + '>1 2 3 4</option>' +
                  '</select>' +
                '</div>' +
                '<div style="font-size:12px;font-weight:700;color:' + (maxTotal > 100 ? '#be123c' : '#047857') + ';">' +
                  'คะแนนเต็มรวม: ' + maxTotal.toFixed(2) + ' / 100 • เฉลยแล้ว ' + keyFilled + '/' + draft.questionCount + ' ข้อ' +
                '</div>' +
              '</div>' +
              '<div class="stack-sm">' +
                '<label class="field-label">⚡ พิมพ์/วางเฉลยรวดเดียว (เช่น ' + labels.A + labels.B + labels.C + labels.D + '...)</label>' +
                '<div class="row-wrap" style="gap:8px;">' +
                  '<input type="text" class="input" id="inpDharmaKeyBulk" style="flex:1;min-width:240px;font-family:monospace;letter-spacing:1.5px;" value="' + esc(bulkText) + '" placeholder="พิมพ์ กขคง หรือ 1234 ต่อกันได้ทันที" />' +
                  '<button type="button" class="btn btn-rose btn-xs" id="btnDharmaKeyClear">ล้างเฉลย</button>' +
                '</div>' +
              '</div>' +
              '<div id="dharmaCfgGridWrap">' +
                renderDharmaBubbleGridHtml({ questionCount: draft.questionCount, choiceStyle: draft.choiceStyle, answers: draft.answerKey, dataAttr: 'data-cfg-q' }) +
              '</div>' +
            '</div>' +
            '<div style="padding:14px 20px;border-top:1px solid #e2e8f0;background:#f8fafc;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:10px;">' +
              '<div class="row-wrap">' +
                '<button type="button" class="btn btn-outline btn-sm" id="btnCancelDharmaCfg">ยกเลิก</button>' +
                '<button type="button" class="btn btn-primary btn-sm" id="btnSaveDharmaCfg">💾 บันทึกกระดาษคำตอบและเฉลย</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      const close = function () { mc.innerHTML = ''; };
      document.getElementById('dharmaCfgBackdrop').onclick = function (e) { if (e.target.id === 'dharmaCfgBackdrop') close(); };
      document.getElementById('btnCloseDharmaCfgX').onclick = close;
      document.getElementById('btnCancelDharmaCfg').onclick = close;
      const applyQCount = function (nextQ) {
        const q = Math.max(1, Math.min(100, Number(nextQ) || 50));
        const nextKey = [];
        for (let i = 0; i < q; i += 1) nextKey.push(draft.answerKey[i] || '');
        draft = Object.assign({}, draft, {
          questionCount: q,
          pointsPerQuestion: Number((100 / q).toFixed(2)),
          answerKey: nextKey,
        });
        bulkText = answersToBulkString(draft.answerKey, draft.choiceStyle, draft.questionCount);
        renderModal();
      };
      document.getElementById('btnDharmaPreset50').onclick = function () { applyQCount(50); };
      document.getElementById('btnDharmaPreset100').onclick = function () { applyQCount(100); };
      document.getElementById('inpDharmaQCount').onchange = function (e) { applyQCount(e.target.value); };
      document.getElementById('inpDharmaPts').onchange = function (e) {
        const p = Number(e.target.value);
        if (Number.isFinite(p) && p > 0) {
          draft.pointsPerQuestion = Number(Math.min(100, p).toFixed(2));
          renderModal();
        }
      };
      document.getElementById('selDharmaChoiceStyle').onchange = function (e) {
        draft.choiceStyle = e.target.value === 'num' ? 'num' : 'thai';
        bulkText = answersToBulkString(draft.answerKey, draft.choiceStyle, draft.questionCount);
        renderModal();
      };
      document.getElementById('inpDharmaKeyBulk').oninput = function (e) {
        bulkText = e.target.value;
        draft.answerKey = parseDharmaAnswerString(bulkText, draft.questionCount);
        const gridEl = document.getElementById('dharmaCfgGridWrap');
        if (gridEl) {
          gridEl.innerHTML = renderDharmaBubbleGridHtml({ questionCount: draft.questionCount, choiceStyle: draft.choiceStyle, answers: draft.answerKey, dataAttr: 'data-cfg-q' });
          bindGridClicks();
        }
      };
      document.getElementById('btnDharmaKeyClear').onclick = function () {
        draft.answerKey = draft.answerKey.map(function () { return ''; });
        bulkText = '';
        renderModal();
      };
      function bindGridClicks() {
        mc.querySelectorAll('.dharma-bubble-btn[data-cfg-q]').forEach(function (btn) {
          btn.onclick = function () {
            const idx = Number(btn.getAttribute('data-cfg-q'));
            const ch = btn.getAttribute('data-choice') || '';
            draft.answerKey[idx] = draft.answerKey[idx] === ch ? '' : ch;
            bulkText = answersToBulkString(draft.answerKey, draft.choiceStyle, draft.questionCount);
            renderModal();
          };
        });
      }
      bindGridClicks();
      document.getElementById('btnSaveDharmaCfg').onclick = async function () {
        if (draft.questionCount * draft.pointsPerQuestion > 100.001) {
          showToast('คะแนนเต็มรวม (' + (draft.questionCount * draft.pointsPerQuestion).toFixed(2) + ') ต้องไม่เกิน 100 คะแนน', 'error');
          return;
        }
        const btn = document.getElementById('btnSaveDharmaCfg');
        btn.disabled = true;
        try {
          const res = await apiCall('save_dharma_quiz_config', {
            level: level,
            questionCount: draft.questionCount,
            pointsPerQuestion: draft.pointsPerQuestion,
            choiceStyle: draft.choiceStyle,
            answerKey: draft.answerKey,
          });
          close();
          showToast(res.message || 'บันทึกกระดาษคำตอบและเฉลยเรียบร้อยแล้ว');
          if (typeof onSaved === 'function') onSaved();
          renderAll();
        } catch (err) {
          btn.disabled = false;
          showToast(err.message, 'error');
        }
      };
    }
    renderModal();
  }

  function openAdminDharmaGradeModal(regId, onSaved) {
    const mc = document.getElementById('modalContainer');
    if (!mc) return;
    const reg = state.registrations.find(function (r) { return r.id === regId; });
    if (!reg) return;
    const sch = getSchool(reg.schoolId);
    const cfg = getResolvedDharmaConfig(reg.level);
    const existingSheet = state.dharmaQuizSheets && state.dharmaQuizSheets[reg.id];
    const levelJudges = state.judges.filter(function (j) {
      return j.competitionId === 'comp-7' && String(j.level || '').trim() === String(reg.level || '').trim();
    });
    let answers = [];
    for (let i = 0; i < cfg.questionCount; i += 1) {
      answers.push(normalizeDharmaChoice(existingSheet && existingSheet.answers ? existingSheet.answers[i] : ''));
    }
    let bulkText = answersToBulkString(answers, cfg.choiceStyle, cfg.questionCount);
    let graderJudgeId = (existingSheet && existingSheet.gradedByJudgeId) || (levelJudges[0] ? levelJudges[0].id : 'admin');
    const isApproved = Boolean(state.evalMeta['comp-7__' + reg.level] && state.evalMeta['comp-7__' + reg.level].approved);
    let pendingModalConflict = null;

    function renderModal() {
      const labels = getDharmaChoiceLabels(cfg.choiceStyle);
      const preview = gradeDharmaQuizPreview(cfg, answers);
      const liveInfo = getDharmaTeamGradingStatus(reg.id);
      const liveBannerHtml = liveInfo.isClaimedByOther
        ? '<div class="card-compact" style="background:#fff1f2;border-color:#fda4af;color:#9f1239;font-size:12.5px;font-weight:700;">⏳ ขณะนี้ <strong>&quot;' + esc(liveInfo.claim.judgeName || 'กรรมการท่านอื่น') + '&quot;</strong> กำลังตรวจทีมนี้อยู่ (' + esc(getDharmaModeLabel(liveInfo.claim.mode)) + ')</div>'
        : (liveInfo.isGradedByOther
            ? '<div class="card-compact" style="background:#fffbeb;border-color:#fde68a;color:#92400e;font-size:12.5px;font-weight:700;">ℹ️ ทีมนี้มีคะแนนบันทึกแล้วโดย <strong>&quot;' + esc(liveInfo.graderLabel || '-') + '&quot;</strong> (' + Number(liveInfo.savedScoreVal).toFixed(2) + ' คะแนน)</div>'
            : '');
      mc.innerHTML =
        '<div class="modal-backdrop z-results" id="dharmaAdminGradeBackdrop">' +
          '<div class="modal-box wide" style="display:flex;flex-direction:column;">' +
            '<div class="modal-header" style="background:linear-gradient(to right,#0284c7,#4f46e5);color:#fff;">' +
              '<div><strong>📝 ตรวจกระดาษคำตอบ: ' + esc(sch ? sch.name : '-') + '</strong><div style="font-size:12px;opacity:0.9;">' + esc((reg.students || []).map(function (s) { return s.name; }).join(', ')) + ' • ' + esc(reg.level) + '</div></div>' +
              '<button type="button" class="btn btn-outline btn-xs" style="background:rgba(255,255,255,0.2);color:#fff;border-color:rgba(255,255,255,0.35);" id="btnCloseAdminDharmaX">✕</button>' +
            '</div>' +
            '<div class="modal-body stack" style="overflow-y:auto;flex:1;">' +
              liveBannerHtml +
              (cfg.answerKeyConfiguredCount === 0
                ? '<div class="card-compact" style="background:#fff1f2;border-color:#fda4af;color:#9f1239;font-weight:700;">⚠️ ยังไม่ได้ตั้งค่าเฉลยสำหรับระดับชั้นนี้ กรุณากดปุ่ม &quot;ตั้งค่ากระดาษคำตอบและเฉลย&quot; ก่อนตรวจ</div>'
                : '') +
              '<div class="row-wrap" style="gap:10px;align-items:flex-end;">' +
                '<div style="flex:1;min-width:220px;"><label class="field-label">คีย์คำตอบรวดเดียว (' + labels.A + '/' + labels.B + '/' + labels.C + '/' + labels.D + ')</label><input type="text" class="input" id="inpAdminDharmaBulk" style="font-family:monospace;letter-spacing:1.5px;" value="' + esc(bulkText) + '"' + (isApproved ? ' disabled' : '') + ' /></div>' +
                (!isApproved ? '<button type="button" class="btn btn-sky btn-sm" id="btnAdminDharmaOmrScan">📷 สแกนกระดาษด้วยกล้อง</button>' : '') +
                (levelJudges.length > 0
                  ? '<div><label class="field-label">ผู้ตรวจบันทึก</label><select class="select" id="selAdminDharmaGrader"' + (isApproved ? ' disabled' : '') + '>' +
                      levelJudges.map(function (j) { return '<option value="' + esc(j.id) + '"' + (j.id === graderJudgeId ? ' selected' : '') + '>' + esc(j.name) + '</option>'; }).join('') +
                    '</select></div>'
                  : '') +
              '</div>' +
              '<div id="adminDharmaGridWrap">' +
                renderDharmaBubbleGridHtml({ questionCount: cfg.questionCount, choiceStyle: cfg.choiceStyle, answers: answers, answerKey: cfg.answerKey, disabled: isApproved, dataAttr: 'data-ag-q' }) +
              '</div>' +
              '<div class="card-compact row-between" style="background:#f0f9ff;border-color:#bae6fd;color:#0c4a6e;font-weight:700;">' +
                '<span>ตอบแล้ว ' + preview.answeredCount + '/' + cfg.questionCount + ' ข้อ • ถูก <span style="color:#047857;">' + preview.correctCount + '</span> ข้อ (ข้อละ ' + cfg.pointsPerQuestion + ')</span>' +
                '<span style="font-size:15px;color:#047857;">คะแนนอัตโนมัติ: ' + preview.score.toFixed(2) + ' คะแนน</span>' +
              '</div>' +
              (pendingModalConflict
                ? '<div class="card-compact row-between" style="background:#fff1f2;border:1.5px solid #fda4af;color:#881337;gap:10px;flex-wrap:wrap;">' +
                    '<div style="font-size:12.5px;font-weight:700;">⚠️ ' + esc(pendingModalConflict.message) + '</div>' +
                    '<div class="row-wrap" style="gap:6px;">' +
                      '<button type="button" class="btn btn-outline btn-xs" id="btnCancelAdminDharmaOverwrite">ยกเลิก</button>' +
                      '<button type="button" class="btn btn-rose btn-xs" id="btnConfirmAdminDharmaOverwrite">✓ ยืนยันบันทึกทับ</button>' +
                    '</div>' +
                  '</div>'
                : '') +
            '</div>' +
            '<div style="padding:14px 20px;border-top:1px solid #e2e8f0;background:#f8fafc;display:flex;justify-content:flex-end;gap:10px;">' +
              '<button type="button" class="btn btn-outline btn-sm" id="btnCancelAdminDharma">ปิด</button>' +
              (!isApproved
                ? '<button type="button" class="btn btn-primary btn-sm" id="btnSaveAdminDharmaGrade"' + (cfg.answerKeyConfiguredCount === 0 ? ' disabled' : '') + '>✓ ตรวจและบันทึกคะแนน (' + preview.score.toFixed(2) + ')</button>'
                : '') +
            '</div>' +
          '</div>' +
        '</div>';

      const close = function () {
        mc.innerHTML = '';
        void releaseDharmaTeam(reg.id);
      };
      async function submitAdminSheet(confirmOverwrite) {
        const btn = document.getElementById('btnSaveAdminDharmaGrade');
        if (btn) btn.disabled = true;
        try {
          const res = await apiCall('grade_dharma_quiz_sheet', {
            registrationId: reg.id,
            answers: answers,
            graderJudgeId: graderJudgeId,
            confirmOverwrite: Boolean(confirmOverwrite),
          });
          delete state.scoreEntryDrafts[reg.id];
          delete state.activeLocalDharmaClaims[reg.id];
          mc.innerHTML = '';
          showToast(res.message || 'ตรวจกระดาษคำตอบเรียบร้อยแล้ว');
          if (typeof onSaved === 'function') onSaved();
          renderAll();
        } catch (err) {
          if (btn) btn.disabled = false;
          if (err && err.status === 409 && err.conflictData && err.conflictData.conflict) {
            pendingModalConflict = { message: err.message };
            renderModal();
          } else {
            showToast(err.message, 'error');
          }
        }
      }

      document.getElementById('dharmaAdminGradeBackdrop').onclick = function (e) { if (e.target.id === 'dharmaAdminGradeBackdrop') close(); };
      document.getElementById('btnCloseAdminDharmaX').onclick = close;
      document.getElementById('btnCancelAdminDharma').onclick = close;
      if (document.getElementById('btnCancelAdminDharmaOverwrite')) {
        document.getElementById('btnCancelAdminDharmaOverwrite').onclick = function () {
          pendingModalConflict = null;
          renderModal();
        };
      }
      if (document.getElementById('btnConfirmAdminDharmaOverwrite')) {
        document.getElementById('btnConfirmAdminDharmaOverwrite').onclick = function () {
          pendingModalConflict = null;
          void submitAdminSheet(true);
        };
      }
      if (document.getElementById('btnAdminDharmaOmrScan')) {
        document.getElementById('btnAdminDharmaOmrScan').onclick = function () {
          openDharmaOmrScannerForLevel(reg.level, reg.id, async function (scannedArr, autoSubmit, _regObj, confirmOverwrite) {
            answers = scannedArr.slice();
            bulkText = answersToBulkString(answers, cfg.choiceStyle, cfg.questionCount);
            if (autoSubmit) {
              await submitAdminSheet(Boolean(confirmOverwrite));
            } else {
              renderModal();
              showToast('นำเข้าคำตอบจากการสแกน OMR เรียบร้อยแล้ว');
            }
          });
        };
      }
      if (document.getElementById('selAdminDharmaGrader')) {
        document.getElementById('selAdminDharmaGrader').onchange = function (e) { graderJudgeId = e.target.value; };
      }
      document.getElementById('inpAdminDharmaBulk').oninput = function (e) {
        if (!isApproved && !state.activeLocalDharmaClaims[reg.id]) {
          void claimDharmaTeam(reg.id, 'sheet', { silent: true });
        }
        bulkText = e.target.value;
        answers = parseDharmaAnswerString(bulkText, cfg.questionCount);
        pendingModalConflict = null;
        renderModal();
      };
      mc.querySelectorAll('.dharma-bubble-btn[data-ag-q]').forEach(function (btn) {
        btn.onclick = function () {
          if (!isApproved && !state.activeLocalDharmaClaims[reg.id]) {
            void claimDharmaTeam(reg.id, 'sheet', { silent: true });
          }
          const idx = Number(btn.getAttribute('data-ag-q'));
          const ch = btn.getAttribute('data-choice') || '';
          answers[idx] = answers[idx] === ch ? '' : ch;
          bulkText = answersToBulkString(answers, cfg.choiceStyle, cfg.questionCount);
          pendingModalConflict = null;
          renderModal();
        };
      });
      if (document.getElementById('btnSaveAdminDharmaGrade')) {
        document.getElementById('btnSaveAdminDharmaGrade').onclick = function () {
          void submitAdminSheet(false);
        };
      }
    }
    if (!isApproved && !getDharmaTeamGradingStatus(reg.id).isClaimedByOther) {
      void claimDharmaTeam(reg.id, 'sheet', { silent: true });
    }
    renderModal();
  }

  function buildCompetitionRankedList(compId, level) {
    const normalizedLevel = String(level || '').trim();
    const levelRegs = state.registrations.filter(function (r) {
      return r.competitionId === compId && String(r.level || '').trim() === normalizedLevel;
    });
    const isTwoRound = isTwoRoundComp(compId);
    const finalistLimit = isTwoRound ? getFinalistLimit(compId, normalizedLevel) : 10;
    const isDharmaQuiz = compId === 'comp-7';

    if (!isTwoRound) {
      const sorted = levelRegs
        .map(function (reg, idx) {
          const isAbsent = Boolean(state.absentRegs[reg.id]);
          const excludedForReg = getExcludedJudgesForReg(reg);
          const rawScores = isAbsent ? {} : (state.scores[reg.id] || {});
          const filteredJudgeScores = {};
          Object.keys(rawScores).forEach(function (jid) {
            if (excludedForReg[jid]) return;
            filteredJudgeScores[jid] = rawScores[jid];
          });

          let entryScore = 0;
          let hasScore = false;
          if (!isAbsent) {
            if (isDharmaQuiz) {
              const vals = Object.keys(filteredJudgeScores)
                .map(function (jid) { return filteredJudgeScores[jid]; })
                .filter(function (v) { return typeof v === 'number' && !Number.isNaN(v); });
              if (vals.length > 0) {
                entryScore = Number(vals[0].toFixed(2));
                hasScore = true;
              }
            } else {
              const calc = P.calculateNormalizedScore(filteredJudgeScores, excludedForReg);
              entryScore = calc.average100;
              hasScore = calc.judgeCount > 0;
            }
          }
          const roundInfo = getRoundBreakdown(compId, reg.id, reg);
          return {
            reg: reg,
            idx: idx,
            isAbsent: isAbsent,
            hasScore: hasScore,
            score: entryScore,
            judgeScores: filteredJudgeScores,
            roundInfo: roundInfo,
          };
        })
        .sort(function (a, b) {
          if (a.isAbsent !== b.isAbsent) return a.isAbsent ? 1 : -1;
          if (a.hasScore !== b.hasScore) return a.hasScore ? -1 : 1;
          if (b.score !== a.score) return b.score - a.score;
          return a.idx - b.idx;
        });

      let rankCounter = 0;
      return sorted.map(function (item) {
        if (item.hasScore) rankCounter += 1;
        return {
          reg: item.reg,
          isAbsent: item.isAbsent,
          hasScore: item.hasScore,
          score: item.score,
          judgeScores: item.judgeScores,
          rankNum: item.hasScore ? rankCounter : null,
          qualifyingRank: null,
          roundGroup: item.isAbsent ? 'absent' : (item.hasScore ? 'standard' : 'pending'),
          roundInfo: item.roundInfo,
        };
      });
    }

    const baseItems = levelRegs.map(function (reg, idx) {
      const isAbsent = Boolean(state.absentRegs[reg.id]);
      const excludedForReg = getExcludedJudgesForReg(reg);
      const rs = state.roundScores[reg.id] || {};
      const rawFinalScores = isAbsent ? {} : (rs.final || {});
      const hasRoundStore = Boolean(state.roundScores[reg.id]);
      const rawQualScores = isAbsent
        ? {}
        : (rs.qualifying || (!hasRoundStore || Object.keys(rawFinalScores).length === 0 ? (state.scores[reg.id] || {}) : {}));
      const finalScores = {};
      Object.keys(rawFinalScores).forEach(function (jid) {
        if (!excludedForReg[jid]) finalScores[jid] = rawFinalScores[jid];
      });
      const qualScores = {};
      Object.keys(rawQualScores).forEach(function (jid) {
        if (!excludedForReg[jid]) qualScores[jid] = rawQualScores[jid];
      });
      const roundInfo = getRoundBreakdown(compId, reg.id, reg);
      return {
        reg: reg,
        idx: idx,
        isAbsent: isAbsent,
        qualScores: qualScores,
        finalScores: finalScores,
        roundInfo: roundInfo,
      };
    });

    const qualifyingRanked = baseItems
      .filter(function (item) { return !item.isAbsent && item.roundInfo.qualifyingCalc.judgeCount > 0; })
      .sort(function (a, b) {
        if (b.roundInfo.qualifyingCalc.average100 !== a.roundInfo.qualifyingCalc.average100) {
          return b.roundInfo.qualifyingCalc.average100 - a.roundInfo.qualifyingCalc.average100;
        }
        return a.idx - b.idx;
      });

    const qualifyingRankMap = {};
    qualifyingRanked.forEach(function (item, qIdx) {
      qualifyingRankMap[item.reg.id] = qIdx + 1;
    });
    const hasAnyQualifyingScores = qualifyingRanked.length > 0;

    const finalTop10 = [];
    const qualifyingRest = [];
    const pendingItems = [];
    const absentItems = [];

    baseItems.forEach(function (item) {
      const qRank = qualifyingRankMap[item.reg.id] !== undefined ? qualifyingRankMap[item.reg.id] : null;
      if (item.isAbsent) {
        absentItems.push({
          reg: item.reg,
          idx: item.idx,
          isAbsent: true,
          hasScore: false,
          score: 0,
          judgeScores: {},
          qualifyingRank: null,
          roundGroup: 'absent',
          roundInfo: item.roundInfo,
        });
        return;
      }

      const hasQual = item.roundInfo.qualifyingCalc.judgeCount > 0;
      const hasFinal = item.roundInfo.finalCalc.judgeCount > 0;
      if (!hasQual && !hasFinal) {
        pendingItems.push({
          reg: item.reg,
          idx: item.idx,
          isAbsent: false,
          hasScore: false,
          score: 0,
          judgeScores: {},
          qualifyingRank: null,
          roundGroup: 'pending',
          roundInfo: item.roundInfo,
        });
        return;
      }

      const isTop10Finalist = (qRank !== null && qRank <= finalistLimit) || (!hasAnyQualifyingScores && hasFinal);
      if (isTop10Finalist) {
        finalTop10.push({
          reg: item.reg,
          idx: item.idx,
          isAbsent: false,
          hasScore: true,
          score: hasFinal ? item.roundInfo.finalCalc.average100 : item.roundInfo.qualifyingCalc.average100,
          judgeScores: hasFinal ? item.finalScores : item.qualScores,
          qualifyingRank: qRank,
          roundGroup: 'final_top10',
          roundInfo: item.roundInfo,
        });
      } else {
        qualifyingRest.push({
          reg: item.reg,
          idx: item.idx,
          isAbsent: false,
          hasScore: true,
          score: item.roundInfo.qualifyingCalc.average100,
          judgeScores: item.qualScores,
          qualifyingRank: qRank,
          roundGroup: 'qualifying_rest',
          roundInfo: item.roundInfo,
        });
      }
    });

    finalTop10.sort(function (a, b) {
      const aHasFinal = a.roundInfo.finalCalc.judgeCount > 0 ? 1 : 0;
      const bHasFinal = b.roundInfo.finalCalc.judgeCount > 0 ? 1 : 0;
      if (bHasFinal !== aHasFinal) return bHasFinal - aHasFinal;
      if (b.score !== a.score) return b.score - a.score;
      if (b.roundInfo.qualifyingCalc.average100 !== a.roundInfo.qualifyingCalc.average100) {
        return b.roundInfo.qualifyingCalc.average100 - a.roundInfo.qualifyingCalc.average100;
      }
      return a.idx - b.idx;
    });

    qualifyingRest.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.idx - b.idx;
    });

    const combined = finalTop10.concat(qualifyingRest, pendingItems, absentItems);
    let rankCounter = 0;
    return combined.map(function (item) {
      if (item.hasScore) rankCounter += 1;
      return {
        reg: item.reg,
        isAbsent: item.isAbsent,
        hasScore: item.hasScore,
        score: item.score,
        judgeScores: item.judgeScores,
        rankNum: item.hasScore ? rankCounter : null,
        qualifyingRank: item.qualifyingRank,
        roundGroup: item.roundGroup,
        roundInfo: item.roundInfo,
      };
    });
  }

  function detectTop5Ties(rankedList) {
    const scored = (rankedList || []).filter(function (e) { return !e.isAbsent && e.hasScore; });
    const byScore = {};
    const scoreOrder = [];
    scored.forEach(function (entry, idx) {
      const scoreText = Number(entry.score || 0).toFixed(2);
      const rank = entry.rankNum || (idx + 1);
      if (!byScore[scoreText]) {
        byScore[scoreText] = { scoreText: scoreText, firstIdx: idx, items: [] };
        scoreOrder.push(scoreText);
      }
      byScore[scoreText].items.push({ entry: entry, rank: rank });
    });

    const groups = [];
    const tiedByRegId = {};
    scoreOrder.forEach(function (key) {
      const grp = byScore[key];
      if (grp.items.length >= 2 && grp.firstIdx < 5) {
        const tieGroup = {
          scoreText: grp.scoreText,
          ranks: grp.items.map(function (x) { return x.rank; }),
          entries: grp.items.map(function (x) { return x.entry; }),
        };
        groups.push(tieGroup);
        grp.items.forEach(function (x) {
          tiedByRegId[x.entry.reg.id] = tieGroup;
        });
      }
    });

    const signature = groups.map(function (g) {
      return g.scoreText + ':' + g.entries.map(function (e) { return e.reg.id; }).join(',');
    }).join('|');

    return {
      hasTop5Tie: groups.length > 0,
      groups: groups,
      tiedByRegId: tiedByRegId,
      signature: signature,
    };
  }

  function buildRankedEntryLookup() {
    const map = {};
    const seen = {};
    state.registrations.forEach(function (r) {
      const lvl = String(r.level || '').trim();
      const key = r.competitionId + '__' + lvl;
      if (seen[key]) return;
      seen[key] = true;
      buildCompetitionRankedList(r.competitionId, lvl).forEach(function (entry) {
        map[entry.reg.id] = entry;
      });
    });
    return map;
  }

  function isRegCheckedIn(regId) {
    const rec = state.checkIns[regId];
    return Boolean(!state.absentRegs[regId] && rec && (rec.checkedIn === true || rec.status === 'checked_in'));
  }

  function getMenuItems() {
    const role = state.authSession.role;
    const all = [
      { id: 'home', baseLabel: 'หน้าแรก', icon: '🏠', roles: ['guest', 'admin', 'manager', 'registrar', 'school', 'judge'] },
      { id: 'register', baseLabel: 'ระบบสมัครแข่งขัน', icon: state.registrationOpen ? '📝' : '🔒', roles: ['guest', 'admin', 'manager', 'school'] },
      { id: 'competitions', baseLabel: 'รายการแข่งขัน', icon: '📋', roles: ['guest', 'admin', 'manager', 'registrar', 'school', 'judge'] },
      { id: 'schedule', baseLabel: 'ตารางการแข่งขัน', icon: '📅', roles: ['guest', 'admin', 'manager', 'registrar', 'school', 'judge'] },
      { id: 'documents', baseLabel: 'ดาวน์โหลดเอกสาร', icon: '📥', roles: ['guest', 'admin', 'manager', 'registrar', 'school', 'judge'] },
      { id: 'by-school', baseLabel: 'รายชื่อแยกตามโรงเรียน', icon: '🏫', roles: ['admin', 'school'] },
      { id: 'by-activity', baseLabel: 'รายชื่อแยกตามกิจกรรม', icon: '🗂', roles: ['admin', 'school'] },
      { id: 'student-card', baseLabel: 'พิมพ์บัตรผู้เข้าแข่งขัน', icon: '🪪', roles: ['admin', 'school'] },
      { id: 'coach-card', baseLabel: 'พิมพ์บัตรครูผู้ฝึกสอน', icon: '🪪', roles: ['admin', 'school'] },
      { id: 'judge-card', baseLabel: 'พิมพ์บัตรกรรมการตัดสิน', icon: '🪪', roles: ['admin', 'manager', 'judge'] },
      { id: 'judge-cert', baseLabel: 'เกียรติบัตรกรรมการ', icon: '🏅', roles: ['admin', 'manager', 'judge'] },
      { id: 'school-cert', baseLabel: 'เกียรติบัตรนักเรียน/ครู/ผอ./โรงเรียน', icon: '🏅', roles: ['admin', 'school'] },
      { id: 'school-results', baseLabel: 'ผลคะแนนของโรงเรียน', icon: '🏆', roles: ['admin', 'school'] },
      { id: 'school-settings', baseLabel: 'ตั้งค่าข้อมูลโรงเรียน', icon: '⚙️', roles: ['school'] },
      { id: 'results', baseLabel: 'ประกาศผลคะแนน', icon: '🏆', roles: ['guest', 'admin', 'manager', 'registrar', 'judge'] },
      { id: 'school-reg-summary', baseLabel: 'สรุปการสมัครแต่ละโรงเรียน', icon: '📑', roles: ['admin', 'manager'] },
      { id: 'competition-checkin', baseLabel: 'ลงทะเบียนเข้าร่วมแข่งขัน', icon: '✅', roles: ['admin', 'manager', 'registrar'] },
      { id: 'trophy-checkin', baseLabel: 'ลงทะเบียนเข้ารับโล่รางวัล', icon: '🏆', roles: ['admin', 'manager', 'registrar'] },
      { id: 'score-entry', baseLabel: 'บันทึกผลคะแนนการแข่งขัน', icon: '📝', roles: ['admin', 'manager'] },
      { id: 'admin-competition-manage', baseLabel: 'การจัดการแข่งขัน', icon: '📄', roles: ['admin', 'manager'] },
      { id: 'admin-manage', baseLabel: 'จัดการระบบ (Admin)', icon: '🛡', roles: ['admin'] },
      { id: 'judge-scoring', baseLabel: 'ลงคะแนนตัดสิน (กรรมการ)', icon: '⚖', roles: ['judge'] },
      { id: 'judge-absent', baseLabel: 'แจ้งไม่เข้าร่วมแข่งขัน', icon: '🚫', roles: ['judge'] },
      { id: 'login', baseLabel: role === 'guest' ? 'เข้าสู่ระบบ' : 'เปลี่ยนบัญชี/เข้าสู่ระบบ', icon: '🔑', roles: ['guest', 'admin', 'manager', 'registrar', 'school', 'judge'] },
    ];
    return all
      .filter(function (item) { return item.roles.indexOf(role) !== -1; })
      .map(function (item) {
        let statusMeta = null;
        if (item.id === 'register') {
          statusMeta = { isOpen: state.registrationOpen, label: state.registrationOpen ? 'เปิด' : 'ปิด' };
        } else if (Object.prototype.hasOwnProperty.call(state.menuPermissions, item.id)) {
          const open = Boolean(state.menuPermissions[item.id]);
          statusMeta = { isOpen: open, label: open ? 'เปิด' : 'ปิด' };
        }
        return Object.assign({}, item, { statusMeta: statusMeta });
      });
  }

  function showClosedMenuModal(label) {
    const container = document.getElementById('modalContainer');
    if (!container) return;
    container.innerHTML =
      '<div class="modal-backdrop" id="closedMenuBackdrop">' +
        '<div class="modal-box narrow">' +
          '<div style="background:linear-gradient(135deg,#f43f5e,#f97316,#f59e0b);padding:26px;text-align:center;color:#fff;">' +
            '<div style="font-size:34px;margin-bottom:8px;">🔒</div>' +
            '<span class="badge" style="background:rgba(255,255,255,0.2);color:#fff;border-color:rgba(255,255,255,0.35);">สถานะเมนู: ปิดชั่วคราว</span>' +
            '<h3 style="margin:10px 0 0;font-size:20px;">ระบบยังไม่เปิดให้ดำเนินการ</h3>' +
          '</div>' +
          '<div style="padding:22px;text-align:center;" class="stack-sm">' +
            '<div style="background:#fff1f2;border:1px solid #fecdd3;border-radius:14px;padding:12px;">' +
              '<div style="font-size:12px;color:#e11d48;font-weight:700;">เมนูที่ท่านเลือก</div>' +
              '<div style="font-size:15px;font-weight:800;color:#1e293b;margin-top:2px;">' + esc(label) + '</div>' +
            '</div>' +
            '<p style="font-size:13.5px;color:#475569;margin:4px 0;">ขณะนี้ผู้ดูแลระบบยังไม่เปิดให้เข้าใช้งานในส่วนนี้ กรุณาติดตามประกาศหรือติดต่อผู้ดูแลระบบ</p>' +
            '<button type="button" class="btn btn-dark" id="btnCloseMenuModal">รับทราบและปิดหน้าต่าง</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.getElementById('closedMenuBackdrop').onclick = function (e) {
      if (e.target.id === 'closedMenuBackdrop') container.innerHTML = '';
    };
    document.getElementById('btnCloseMenuModal').onclick = function () { container.innerHTML = ''; };
  }

  function showJudgeUncheckedCheckinModal(schoolName, studentNames) {
    const container = document.getElementById('modalContainer');
    if (!container) return;
    container.innerHTML =
      '<div class="modal-backdrop" id="judgeUncheckedBackdrop">' +
        '<div class="modal-box narrow">' +
          '<div style="background:linear-gradient(135deg,#f59e0b,#f97316,#f43f5e);padding:26px;text-align:center;color:#fff;position:relative;">' +
            '<div style="font-size:34px;margin-bottom:8px;">⚠️</div>' +
            '<span class="badge" style="background:rgba(255,255,255,0.2);color:#fff;border-color:rgba(255,255,255,0.35);">ไม่สามารถลงคะแนนได้</span>' +
            '<h3 style="margin:10px 0 0;font-size:20px;">ยังไม่ได้ลงทะเบียนเข้าร่วมแข่งขัน</h3>' +
          '</div>' +
          '<div style="padding:22px;text-align:center;" class="stack-sm">' +
            '<div style="background:#fffbeb;border:1px solid #fde68a;border-radius:14px;padding:14px;font-size:15px;font-weight:800;color:#be123c;line-height:1.5;">' +
              'นักเรียน / โรงเรียน ยังไม่ได้ลงทะเบียน กรุณาลงทะเบียนกับเจ้าหน้าที่' +
            '</div>' +
            '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:12px;text-align:left;font-size:13px;" class="stack-sm">' +
              '<div><span style="color:#64748b;font-weight:600;">โรงเรียน: </span><strong style="color:#1e293b;">' + esc(schoolName || '-') + '</strong></div>' +
              '<div><span style="color:#64748b;font-weight:600;">ผู้เข้าแข่งขัน: </span><span style="color:#334155;">' + esc(studentNames || '-') + '</span></div>' +
            '</div>' +
            '<button type="button" class="btn btn-amber" id="btnCloseJudgeUncheckedModal" style="width:100%;">รับทราบ / ปิดหน้าต่าง</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.getElementById('judgeUncheckedBackdrop').onclick = function (e) {
      if (e.target.id === 'judgeUncheckedBackdrop') container.innerHTML = '';
    };
    document.getElementById('btnCloseJudgeUncheckedModal').onclick = function () { container.innerHTML = ''; };
  }

  function openConfirmModal(title, message, onConfirm, confirmLabel) {
    const existing = document.getElementById('confirmModalOverlay');
    if (existing) existing.remove();
    const overlay = document.createElement('div');
    overlay.id = 'confirmModalOverlay';
    overlay.className = 'modal-backdrop';
    overlay.style.zIndex = '9999';
    overlay.innerHTML =
      '<div class="modal-box narrow">' +
        '<div class="modal-header" style="background:linear-gradient(to right,#be123c,#e11d48);">' +
          '<strong>⚠ ' + esc(title) + '</strong>' +
          '<button type="button" class="btn btn-outline btn-xs" style="background:#fff;color:#be123c;" id="btnConfirmCancelX">✕</button>' +
        '</div>' +
        '<div class="modal-body stack">' +
          '<p style="margin:0;font-size:14px;color:#334155;line-height:1.55;">' + esc(message) + '</p>' +
          '<div class="row-wrap" style="justify-content:flex-end;">' +
            '<button type="button" class="btn btn-outline btn-sm" id="btnConfirmCancel">ยกเลิก</button>' +
            '<button type="button" class="btn btn-rose-solid btn-sm" id="btnConfirmOk">' + esc(confirmLabel || 'ยืนยันการลบ') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);
    const close = function () {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    };
    overlay.onclick = function (e) { if (e.target === overlay) close(); };
    overlay.querySelector('#btnConfirmCancelX').onclick = close;
    overlay.querySelector('#btnConfirmCancel').onclick = close;
    overlay.querySelector('#btnConfirmOk').onclick = async function () {
      close();
      await onConfirm();
    };
  }

  function scrollPageToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function selectMenu(menuId) {
    if (menuId !== 'home') {
      homeAnnAutoPaused = false;
      clearHomeAnnAutoTimer();
    }
    const isLoginRoute = menuId === 'login' || menuId === 'login-admin' || menuId === 'login-manager' || menuId === 'login-registrar' || menuId === 'login-school' || menuId === 'login-judge';
    if (state.authSession.role === 'manager' && MANAGER_ALLOWED_MENUS.indexOf(menuId) === -1 && !isLoginRoute) {
      state.topLoginMenuOpen = false;
      state.activeMenu = 'admin-competition-manage';
      state.compManageMenuExpanded = true;
      state.mobileMenuOpen = false;
      renderAll();
      scrollPageToTop();
      return;
    }
    if (state.authSession.role === 'registrar' && REGISTRAR_ALLOWED_MENUS.indexOf(menuId) === -1 && !isLoginRoute) {
      state.topLoginMenuOpen = false;
      state.activeMenu = 'competition-checkin';
      state.mobileMenuOpen = false;
      renderAll();
      scrollPageToTop();
      return;
    }
    if (
      state.authSession.role !== 'admin' &&
      state.authSession.role !== 'manager' &&
      state.authSession.role !== 'registrar' &&
      Object.prototype.hasOwnProperty.call(state.menuPermissions, menuId) &&
      !state.menuPermissions[menuId]
    ) {
      const target = getMenuItems().find(function (m) { return m.id === menuId; });
      state.mobileMenuOpen = false;
      showClosedMenuModal(target ? target.baseLabel : 'เมนูที่เลือก');
      renderLayoutChrome();
      return;
    }
    if (isLoginRoute) {
      if (state.activeMenu && state.activeMenu.indexOf('login') !== 0 && state.activeMenu !== 'home') {
        state.postLoginRedirect = state.activeMenu;
      }
      state.topLoginMenuOpen = false;
      state.mobileMenuOpen = false;
      state.loginModalError = '';
      state.loginShowPass = false;
      state.schoolAuthMode = 'login';
      if (document.getElementById('signupForm')) document.getElementById('signupForm').reset();
      if (menuId === 'login-admin') {
        state.loginTab = 'admin';
        state.loginModalView = 'role';
      } else if (menuId === 'login-manager') {
        state.loginTab = 'manager';
        state.loginModalView = 'role';
      } else if (menuId === 'login-registrar') {
        state.loginTab = 'registrar';
        state.loginModalView = 'role';
      } else if (menuId === 'login-school') {
        state.loginTab = 'school';
        state.loginModalView = 'role';
      } else if (menuId === 'login-judge') {
        state.loginTab = 'judge';
        state.loginModalView = 'role';
      } else {
        state.loginModalView = 'hub';
      }
      openLoginModal();
      renderLayoutChrome();
      return;
    }
    state.topLoginMenuOpen = false;
    state.activeMenu = menuId;
    if (menuId === 'admin-manage') {
      state.adminMenuExpanded = true;
    }
    if (menuId === 'admin-competition-manage') {
      state.compManageMenuExpanded = true;
    }
    state.mobileMenuOpen = false;

    if (menuId === 'judge-scoring') {
      initJudgeDrafts();
    }
    renderAll();
    scrollPageToTop();
  }

  function initJudgeDrafts(roundOverride, compIdOverride) {
    const jdg = getCurrentJudge();
    if (!jdg) return;
    const activeCompId = compIdOverride || getEffectiveJudgeCompId(jdg);
    const isTwoRound = isTwoRoundComp(activeCompId);
    const isDharmaQuiz = activeCompId === 'comp-7';
    const activeRound = roundOverride || state.judgeScoringRound || 'qualifying';
    const criteriaList = getCriteria(activeCompId);
    const draft = {};
    const dharmaDrafts = {};
    const dharmaBulk = {};
    const dharmaCfg = isDharmaQuiz ? getResolvedDharmaConfig(jdg.level) : null;
    state.registrations
      .filter(function (r) { return r.competitionId === activeCompId && r.level === jdg.level; })
      .forEach(function (r) {
        const hasRoundStore = Boolean(state.roundScores[r.id] || state.roundScoreCriteriaDetails[r.id]);
        const regScoreObj = state.scores[r.id] || {};
        const dharmaFirstKey = isDharmaQuiz ? Object.keys(regScoreObj)[0] : '';
        const existingDetail = isTwoRound
          ? ((state.roundScoreCriteriaDetails[r.id] && state.roundScoreCriteriaDetails[r.id][activeRound] && state.roundScoreCriteriaDetails[r.id][activeRound][jdg.id])
            || (activeRound === 'qualifying' && !hasRoundStore && state.scoreCriteriaDetails[r.id] ? state.scoreCriteriaDetails[r.id][jdg.id] : null))
          : (isDharmaQuiz
              ? ((state.scoreCriteriaDetails[r.id] && state.scoreCriteriaDetails[r.id][jdg.id]) || (dharmaFirstKey && state.scoreCriteriaDetails[r.id] && state.scoreCriteriaDetails[r.id][dharmaFirstKey]) || null)
              : ((state.scoreCriteriaDetails[r.id] && state.scoreCriteriaDetails[r.id][jdg.id]) || null));
        const existingTotal = isTwoRound
          ? ((state.roundScores[r.id] && state.roundScores[r.id][activeRound] ? state.roundScores[r.id][activeRound][jdg.id] : undefined)
            !== undefined
              ? state.roundScores[r.id][activeRound][jdg.id]
              : (activeRound === 'qualifying' && !hasRoundStore && state.scores[r.id] ? state.scores[r.id][jdg.id] : undefined))
          : (isDharmaQuiz
              ? (regScoreObj[jdg.id] !== undefined ? regScoreObj[jdg.id] : (dharmaFirstKey ? regScoreObj[dharmaFirstKey] : undefined))
              : regScoreObj[jdg.id]);
        const row = {};
        criteriaList.forEach(function (c, idx) {
          if (existingDetail && existingDetail[c.key] !== undefined) {
            row[c.key] = existingDetail[c.key];
          } else if (idx === 0 && existingTotal !== undefined && !existingDetail) {
            row[c.key] = existingTotal;
          } else {
            row[c.key] = '';
          }
        });
        draft[r.id] = row;
        if (isDharmaQuiz && dharmaCfg) {
          const savedSheet = state.dharmaQuizSheets && state.dharmaQuizSheets[r.id];
          const ansArr = [];
          for (let i = 0; i < dharmaCfg.questionCount; i += 1) {
            ansArr.push(normalizeDharmaChoice(savedSheet && savedSheet.answers ? savedSheet.answers[i] : ''));
          }
          dharmaDrafts[r.id] = ansArr;
          dharmaBulk[r.id] = answersToBulkString(ansArr, dharmaCfg.choiceStyle, dharmaCfg.questionCount);
        }
      });
    state.draftCriteriaScores = draft;
    if (isDharmaQuiz) {
      state.dharmaSheetDrafts = dharmaDrafts;
      state.dharmaBulkInputByReg = dharmaBulk;
    }
  }

  async function doLogout() {
    state.activeLocalDharmaClaims = {};
    state.dharmaQuizClaims = {};
    lastDharmaSyncHash = '';
    try {
      const res = await apiCall('logout', {});
      state.activeMenu = 'home';
      state.judgeScoringSchoolFilter = 'all';
      state.schoolAuthMode = 'login';
      state.loginModalError = '';
      state.loginShowPass = false;
      if (document.getElementById('signupForm')) document.getElementById('signupForm').reset();
      showToast(res.message || 'ออกจากระบบเรียบร้อยแล้ว');
      renderAll();
      scrollPageToTop();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // ---------------- Print Document Builders ----------------
  function getCardVisibleLength(text) {
    return String(text || '').trim().replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length;
  }

  function getCardDetailsBoxMetrics(lines, hasQrFooter) {
    const estimateLines = function (charsPerLine) {
      return lines.reduce(function (sum, line) {
        return sum + Math.max(1, Math.ceil(getCardVisibleLength(line) / charsPerLine));
      }, 0);
    };
    const firstLineLen = getCardVisibleLength(lines[0] || '');
    const schoolFontSizePx = firstLineLen <= 26 ? 14.2 : (firstLineLen <= 36 ? 13.0 : 12.0);
    if (!hasQrFooter) {
      if (estimateLines(36) <= 6) return { fontSizePx: 13.6, lineHeight: 1.28, rowGapPx: 2.5, padding: '8px 13px', schoolFontSizePx: schoolFontSizePx };
      if (estimateLines(40) <= 8) return { fontSizePx: 12.6, lineHeight: 1.25, rowGapPx: 2, padding: '7px 12px', schoolFontSizePx: schoolFontSizePx };
      if (estimateLines(44) <= 10) return { fontSizePx: 11.8, lineHeight: 1.22, rowGapPx: 2, padding: '6px 11px', schoolFontSizePx: schoolFontSizePx };
      return { fontSizePx: 10.8, lineHeight: 1.2, rowGapPx: 1.5, padding: '5px 10px', schoolFontSizePx: schoolFontSizePx };
    }
    if (estimateLines(36) <= 6) return { fontSizePx: 12.0, lineHeight: 1.24, rowGapPx: 1.5, padding: '5px 11px', schoolFontSizePx: schoolFontSizePx };
    if (estimateLines(40) <= 8) return { fontSizePx: 11.2, lineHeight: 1.21, rowGapPx: 1.5, padding: '4.5px 10px', schoolFontSizePx: schoolFontSizePx };
    if (estimateLines(44) <= 10) return { fontSizePx: 10.4, lineHeight: 1.18, rowGapPx: 1.5, padding: '4px 9px', schoolFontSizePx: schoolFontSizePx };
    return { fontSizePx: 9.8, lineHeight: 1.16, rowGapPx: 1.5, padding: '4px 8px', schoolFontSizePx: schoolFontSizePx };
  }

  function openPreview(title, bodyHtml, pageSizeCss) {
    P.openPreviewModal(
      { title: title, bodyHtml: bodyHtml, pageSizeCss: pageSizeCss, extraStyleCss: '' },
      document.getElementById('printModalContainer'),
      showToast
    );
  }

  function printStudentCards(targetSchoolId, targetCompId, layoutMode) {
    const filtered = state.registrations.filter(function (r) {
      const mSch = targetSchoolId === 'all' ? state.authSession.role === 'admin' : r.schoolId === targetSchoolId;
      const mComp = targetCompId === 'all' ? true : r.competitionId === targetCompId;
      return mSch && mComp;
    });
    if (filtered.length === 0) {
      showToast('ไม่พบข้อมูลบัตรผู้เข้าแข่งขันตามเงื่อนไขที่เลือก', 'error');
      return;
    }
    const bgUrl = safeImg(state.backgrounds.studentCardBgUrl);
    const logoUrl = safeImg(state.backgrounds.cardLogoUrl);
    const logoImgHtml = logoUrl
      ? '<img src="' + esc(logoUrl) + '" alt="ตราสัญลักษณ์" style="display:block;height:11mm;max-width:32mm;width:auto;object-fit:contain;margin:0 auto 1px;" />'
      : '';
    const cards = [];
    filtered.forEach(function (reg) {
      const sch = getSchool(reg.schoolId);
      const comp = getComp(reg.competitionId);
      const sched = state.schedules[reg.competitionId + '__' + reg.level] || { venue: 'กำหนดในวันงาน', timeRange: '08.30 น. เป็นต้นไป' };
      (reg.students || []).forEach(function (st, idx) {
        const bgFallback = 'background:linear-gradient(160deg,#fffbeb 0%,#fef3c7 48%,#fff7ed 100%);';
        const bgImgHtml = bgUrl
          ? '<img src="' + esc(bgUrl) + '" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;z-index:0;pointer-events:none;" />'
          : '';
        const photo = safeImg(st.photoUrl);
        const qrDataUrl = P.getTeamQrDataUrl ? P.getTeamQrDataUrl(reg.id, 220) : '';
        const boxMetrics = getCardDetailsBoxMetrics(
          [
            (sch ? sch.name : '-'),
            'กิจกรรม: ' + (comp ? comp.name : '-'),
            'ระดับชั้น: ' + (reg.level || ''),
            'สถานที่: ' + (sched.venue || ''),
            'วันที่: 18 กุมภาพันธ์ 2570 เวลา: ' + (sched.timeRange || '')
          ],
          true
        );
        cards.push(
          '<div class="card-item" style="width:105mm;height:148.5mm;' + bgFallback + 'border-radius:12px;padding:3.5mm 4.5mm;display:flex;flex-direction:column;gap:2px;position:relative;overflow:hidden;">' +
            bgImgHtml +
            '<div style="position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:2.5px;text-align:center;padding:1px 2px;flex-shrink:0;">' +
              logoImgHtml +
              '<div style="font-size:16px;font-weight:800;color:#78350f;line-height:1.38;paint-order:stroke fill;-webkit-text-stroke:2.8px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;">บัตรประจำตัวผู้เข้าแข่งขัน</div>' +
              '<div style="font-size:11.2px;font-weight:800;color:#b45309;line-height:1.38;paint-order:stroke fill;-webkit-text-stroke:2.2px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;">งานโครงการสัปดาห์ส่งเสริมวันสำคัญทางพระพุทธศาสนา</div>' +
              '<div style="font-size:11.2px;font-weight:800;color:#92400e;line-height:1.38;paint-order:stroke fill;-webkit-text-stroke:2.2px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;">วันมาฆบูชา ครั้งที่ 14 ปี 2570</div>' +
            '</div>' +
            '<div style="position:relative;z-index:1;flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.5px;">' +
              '<div style="display:flex;flex-direction:column;align-items:center;gap:2px;flex-shrink:0;max-width:100%;">' +
                '<div style="display:flex;justify-content:center;flex-shrink:0;">' +
                  '<div style="width:34mm;height:41mm;border-radius:9px;border:2px solid rgba(255,255,255,0.95);box-shadow:0 2px 8px rgba(15,23,42,0.12);background:rgba(255,255,255,0.78);display:flex;align-items:center;justify-content:center;overflow:hidden;">' +
                    (photo ? '<img src="' + esc(photo) + '" style="width:100%;height:100%;object-fit:cover;object-position:center top;" />' : '<span style="font-size:10.5px;color:#94a3b8;text-align:center;">รูปภาพนักเรียน<br/>(คนที่ ' + (idx + 1) + ')</span>') +
                  '</div>' +
                '</div>' +
                '<div style="align-self:center;font-size:13.5px;font-weight:700;color:#ffffff;background:linear-gradient(135deg,#d97706 0%,#b45309 100%);border:none;border-radius:8px;padding:2.5px 14px;text-align:center;line-height:1.25;max-width:100%;flex-shrink:0;">' + esc(st.name) + '</div>' +
              '</div>' +
              '<div style="align-self:center;width:fit-content;min-width:86%;max-width:100%;flex:0 1 auto;display:flex;flex-direction:column;gap:' + boxMetrics.rowGapPx + 'px;background:rgba(255,255,255,0.88);border-radius:10px;padding:' + boxMetrics.padding + ';font-size:' + boxMetrics.fontSizePx + 'px;line-height:' + boxMetrics.lineHeight + ';color:#0f172a;font-weight:500;word-break:break-word;overflow-wrap:break-word;">' +
                '<div style="text-align:center;font-size:' + boxMetrics.schoolFontSizePx + 'px;font-weight:800;color:#78350f;line-height:1.2;">' + esc(sch ? sch.name : '-') + '</div>' +
                '<div><strong style="color:#78350f;">กิจกรรม:</strong> ' + esc(comp ? comp.name : '-') + '</div>' +
                '<div><strong style="color:#78350f;">ระดับชั้น:</strong> ' + esc(reg.level) + '</div>' +
                '<div><strong style="color:#78350f;">สถานที่:</strong> ' + esc(sched.venue) + '</div>' +
                '<div><strong style="color:#78350f;">วันที่:</strong> 18 กุมภาพันธ์ 2570 <span style="display:inline-block;"><strong style="color:#78350f;">เวลา:</strong> ' + esc(sched.timeRange) + '</span></div>' +
              '</div>' +
            '</div>' +
            '<div style="position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.5px;text-align:center;padding:1px 0;flex-shrink:0;">' +
              (qrDataUrl ? '<img src="' + qrDataUrl + '" alt="QR" style="display:block;width:16.5mm;height:16.5mm;margin:0 auto;" />' : '') +
              '<div style="font-size:11px;font-weight:800;color:#78350f;line-height:1.38;margin-top:1px;paint-order:stroke fill;-webkit-text-stroke:2.4px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;">รหัสทีม: <span data-keep-ascii="1">' + esc(reg.id) + '</span></div>' +
              '<div style="font-size:10.4px;font-weight:800;color:#92400e;line-height:1.38;margin-top:1px;paint-order:stroke fill;-webkit-text-stroke:2.2px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;">กรุณาติดบัตรนี้ตลอดการแข่งขัน</div>' +
            '</div>' +
          '</div>'
        );
      });
    });
    const is4 = layoutMode === '4-up';
    openPreview('บัตรประจำตัวผู้เข้าแข่งขัน (' + (is4 ? '4 ใบ / 1 แผ่น A4 แนวตั้ง ขอบ 1.5 ซม.' : '1 ใบ / 1 หน้า 10.5×14.85 ซม.') + ')', P.buildCardSheetsHtml(cards, layoutMode), is4 ? 'A4 portrait' : '105mm 148.5mm');
  }

  function printCoachCards(targetSchoolId, targetCompId, layoutMode) {
    const filtered = state.registrations.filter(function (r) {
      const mSch = targetSchoolId === 'all' ? state.authSession.role === 'admin' : r.schoolId === targetSchoolId;
      const mComp = targetCompId === 'all' ? true : r.competitionId === targetCompId;
      return mSch && mComp;
    });
    if (filtered.length === 0) {
      showToast('ไม่พบข้อมูลบัตรครูผู้ฝึกสอนตามเงื่อนไขที่เลือก', 'error');
      return;
    }
    const bgUrl = safeImg(state.backgrounds.coachCardBgUrl);
    const logoUrl = safeImg(state.backgrounds.cardLogoUrl);
    const logoImgHtml = logoUrl
      ? '<img src="' + esc(logoUrl) + '" alt="ตราสัญลักษณ์" style="display:block;height:11mm;max-width:32mm;width:auto;object-fit:contain;margin:0 auto 1px;" />'
      : '';
    const cards = [];
    filtered.forEach(function (reg) {
      const sch = getSchool(reg.schoolId);
      const comp = getComp(reg.competitionId);
      const sched = state.schedules[reg.competitionId + '__' + reg.level] || { venue: 'กำหนดในวันงาน', timeRange: '08.30 น. เป็นต้นไป' };
      (reg.coaches || []).forEach(function (c, idx) {
        const cName = typeof c === 'string' ? c : (c.name || '');
        const cPhoto = safeImg(typeof c === 'string' ? '' : (c.photoUrl || ''));
        const bgFallback = 'background:linear-gradient(160deg,#ecfdf5 0%,#d1fae5 48%,#f0fdfa 100%);';
        const bgImgHtml = bgUrl
          ? '<img src="' + esc(bgUrl) + '" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;z-index:0;pointer-events:none;" />'
          : '';
        const qrDataUrl = P.getTeamQrDataUrl ? P.getTeamQrDataUrl(reg.id, 220) : '';
        const boxMetrics = getCardDetailsBoxMetrics(
          [
            (sch ? sch.name : '-'),
            'กิจกรรม: ' + (comp ? comp.name : '-'),
            'ระดับชั้น: ' + (reg.level || ''),
            'สถานที่: ' + (sched.venue || ''),
            'วันที่: 18 กุมภาพันธ์ 2570 เวลา: ' + (sched.timeRange || '')
          ],
          true
        );
        cards.push(
          '<div class="card-item" style="width:105mm;height:148.5mm;' + bgFallback + 'border-radius:12px;padding:3.5mm 4.5mm;display:flex;flex-direction:column;gap:2px;position:relative;overflow:hidden;">' +
            bgImgHtml +
            '<div style="position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:2.5px;text-align:center;padding:1px 2px;flex-shrink:0;">' +
              logoImgHtml +
              '<div style="font-size:16px;font-weight:800;color:#064e3b;line-height:1.38;paint-order:stroke fill;-webkit-text-stroke:2.8px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;">บัตรประจำตัวครูผู้ฝึกสอน</div>' +
              '<div style="font-size:11.2px;font-weight:800;color:#047857;line-height:1.38;paint-order:stroke fill;-webkit-text-stroke:2.2px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;">งานโครงการสัปดาห์ส่งเสริมวันสำคัญทางพระพุทธศาสนา</div>' +
              '<div style="font-size:11.2px;font-weight:800;color:#059669;line-height:1.38;paint-order:stroke fill;-webkit-text-stroke:2.2px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;">วันมาฆบูชา ครั้งที่ 14 ปี 2570</div>' +
            '</div>' +
            '<div style="position:relative;z-index:1;flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.5px;">' +
              '<div style="display:flex;flex-direction:column;align-items:center;gap:2px;flex-shrink:0;max-width:100%;">' +
                '<div style="display:flex;justify-content:center;flex-shrink:0;">' +
                  '<div style="width:34mm;height:41mm;border-radius:9px;border:2px solid rgba(255,255,255,0.95);box-shadow:0 2px 8px rgba(15,23,42,0.12);background:rgba(255,255,255,0.78);display:flex;align-items:center;justify-content:center;overflow:hidden;">' +
                    (cPhoto ? '<img src="' + esc(cPhoto) + '" style="width:100%;height:100%;object-fit:cover;object-position:center top;" />' : '<span style="font-size:10.5px;color:#64748b;text-align:center;">รูปภาพครูผู้ฝึกสอน<br/>(คนที่ ' + (idx + 1) + ')</span>') +
                  '</div>' +
                '</div>' +
                '<div style="align-self:center;font-size:13.5px;font-weight:700;color:#ffffff;background:linear-gradient(135deg,#059669 0%,#047857 100%);border:none;border-radius:8px;padding:2.5px 14px;text-align:center;line-height:1.25;max-width:100%;flex-shrink:0;">' + esc(cName) + '</div>' +
                '<div style="font-size:11.2px;font-weight:800;color:#064e3b;line-height:1.3;text-align:center;paint-order:stroke fill;-webkit-text-stroke:2.4px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;flex-shrink:0;">ครูผู้ฝึกสอน</div>' +
              '</div>' +
              '<div style="align-self:center;width:fit-content;min-width:86%;max-width:100%;flex:0 1 auto;display:flex;flex-direction:column;gap:' + boxMetrics.rowGapPx + 'px;background:rgba(255,255,255,0.88);border-radius:10px;padding:' + boxMetrics.padding + ';font-size:' + boxMetrics.fontSizePx + 'px;line-height:' + boxMetrics.lineHeight + ';color:#0f172a;font-weight:500;word-break:break-word;overflow-wrap:break-word;">' +
                '<div style="text-align:center;font-size:' + boxMetrics.schoolFontSizePx + 'px;font-weight:800;color:#064e3b;line-height:1.2;">' + esc(sch ? sch.name : '-') + '</div>' +
                '<div><strong style="color:#064e3b;">กิจกรรม:</strong> ' + esc(comp ? comp.name : '-') + '</div>' +
                '<div><strong style="color:#064e3b;">ระดับชั้น:</strong> ' + esc(reg.level) + '</div>' +
                '<div><strong style="color:#064e3b;">สถานที่:</strong> ' + esc(sched.venue) + '</div>' +
                '<div><strong style="color:#064e3b;">วันที่:</strong> 18 กุมภาพันธ์ 2570 <span style="display:inline-block;"><strong style="color:#064e3b;">เวลา:</strong> ' + esc(sched.timeRange) + '</span></div>' +
              '</div>' +
            '</div>' +
            '<div style="position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.5px;text-align:center;padding:1px 0;flex-shrink:0;">' +
              (qrDataUrl ? '<img src="' + qrDataUrl + '" alt="QR" style="display:block;width:16.5mm;height:16.5mm;margin:0 auto;" />' : '') +
              '<div style="font-size:11px;font-weight:800;color:#064e3b;line-height:1.38;margin-top:1px;paint-order:stroke fill;-webkit-text-stroke:2.4px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;">รหัสทีม: <span data-keep-ascii="1">' + esc(reg.id) + '</span></div>' +
            '</div>' +
          '</div>'
        );
      });
    });
    const is4 = layoutMode === '4-up';
    openPreview('บัตรประจำตัวครูผู้ฝึกสอน (' + (is4 ? '4 ใบ / 1 แผ่น A4 แนวตั้ง ขอบ 1.5 ซม.' : '1 ใบ / 1 หน้า 10.5×14.85 ซม.') + ')', P.buildCardSheetsHtml(cards, layoutMode), is4 ? 'A4 portrait' : '105mm 148.5mm');
  }

  function printJudgeCards(targetJudges, layoutMode) {
    if (!targetJudges || targetJudges.length === 0) {
      showToast('ไม่พบข้อมูลบัตรกรรมการตัดสิน', 'error');
      return;
    }
    const bgUrl = safeImg(state.backgrounds.judgeCardBgUrl);
    const logoUrl = safeImg(state.backgrounds.cardLogoUrl);
    const logoImgHtml = logoUrl
      ? '<img src="' + esc(logoUrl) + '" alt="ตราสัญลักษณ์" style="display:block;height:11mm;max-width:32mm;width:auto;object-fit:contain;margin:0 auto 1px;" />'
      : '';
    const cards = targetJudges.map(function (jdg) {
      const comp = getComp(jdg.competitionId);
      const displayCompName = getJudgePanelCompLabel(jdg.competitionId, comp ? comp.name : '-');
      const sched = state.schedules[jdg.competitionId + '__' + jdg.level] ||
        (isTwoRoundComp(jdg.competitionId) ? (state.schedules['comp-3__' + jdg.level] || state.schedules['comp-4__' + jdg.level]) : null) ||
        { venue: 'กำหนดในวันงาน', timeRange: '08.30 น. เป็นต้นไป' };
      const bgFallback = 'background:linear-gradient(160deg,#eff6ff 0%,#dbeafe 50%,#f0fdf4 100%);';
      const bgImgHtml = bgUrl
        ? '<img src="' + esc(bgUrl) + '" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;z-index:0;pointer-events:none;" />'
        : '';
      const photo = safeImg(jdg.photoUrl);
      const qrDataUrl = (jdg.qrToken && P.getJudgeQrDataUrl) ? P.getJudgeQrDataUrl(jdg.qrToken, 220) : '';
      const boxMetrics = getCardDetailsBoxMetrics(
        [
          'ตำแหน่ง: ' + (jdg.position || ''),
          'กิจกรรมที่ตัดสิน: ' + displayCompName,
          'ระดับชั้น: ' + (jdg.level || ''),
          'สถานที่: ' + (sched.venue || ''),
          'วันที่: 18 กุมภาพันธ์ 2570 เวลา: ' + (sched.timeRange || '')
        ],
        Boolean(qrDataUrl)
      );
      return (
        '<div class="card-item" style="width:105mm;height:148.5mm;' + bgFallback + 'border-radius:12px;padding:3.5mm 4.5mm;display:flex;flex-direction:column;gap:2px;position:relative;overflow:hidden;">' +
          bgImgHtml +
          '<div style="position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:2.5px;text-align:center;padding:1px 2px;flex-shrink:0;">' +
            logoImgHtml +
            '<div style="font-size:16px;font-weight:800;color:#0c4a6e;line-height:1.38;paint-order:stroke fill;-webkit-text-stroke:2.8px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;">บัตรประจำตัวกรรมการตัดสิน</div>' +
            '<div style="font-size:11.2px;font-weight:800;color:#0369a1;line-height:1.38;paint-order:stroke fill;-webkit-text-stroke:2.2px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;">งานโครงการสัปดาห์ส่งเสริมวันสำคัญทางพระพุทธศาสนา</div>' +
            '<div style="font-size:11.2px;font-weight:800;color:#0284c7;line-height:1.38;paint-order:stroke fill;-webkit-text-stroke:2.2px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;">วันมาฆบูชา ครั้งที่ 14 ปี 2570</div>' +
          '</div>' +
          '<div style="position:relative;z-index:1;flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.5px;">' +
            '<div style="display:flex;flex-direction:column;align-items:center;gap:2px;flex-shrink:0;max-width:100%;">' +
              '<div style="display:flex;justify-content:center;flex-shrink:0;">' +
                '<div style="width:34mm;height:41mm;border-radius:9px;border:2px solid rgba(255,255,255,0.95);box-shadow:0 2px 8px rgba(15,23,42,0.12);background:rgba(255,255,255,0.78);display:flex;align-items:center;justify-content:center;overflow:hidden;">' +
                  (photo ? '<img src="' + esc(photo) + '" style="width:100%;height:100%;object-fit:cover;object-position:center top;" />' : '<span style="font-size:10.5px;color:#64748b;text-align:center;">รูปภาพกรรมการ</span>') +
                '</div>' +
              '</div>' +
              '<div style="align-self:center;font-size:13.5px;font-weight:700;color:#ffffff;background:linear-gradient(135deg,#0284c7 0%,#1d4ed8 100%);border:none;border-radius:8px;padding:2.5px 14px;text-align:center;line-height:1.25;max-width:100%;flex-shrink:0;">' + esc(jdg.name) + '</div>' +
            '</div>' +
            '<div style="align-self:center;width:fit-content;min-width:86%;max-width:100%;flex:0 1 auto;display:flex;flex-direction:column;gap:' + boxMetrics.rowGapPx + 'px;background:rgba(255,255,255,0.88);border-radius:10px;padding:' + boxMetrics.padding + ';font-size:' + boxMetrics.fontSizePx + 'px;line-height:' + boxMetrics.lineHeight + ';color:#0f172a;font-weight:500;word-break:break-word;overflow-wrap:break-word;">' +
              '<div><strong style="color:#0c4a6e;">ตำแหน่ง:</strong> ' + esc(jdg.position) + '</div>' +
              '<div><strong style="color:#0c4a6e;">กิจกรรมที่ตัดสิน:</strong> ' + esc(displayCompName) + '</div>' +
              '<div><strong style="color:#0c4a6e;">ระดับชั้น:</strong> ' + esc(jdg.level) + '</div>' +
              '<div><strong style="color:#0c4a6e;">สถานที่:</strong> ' + esc(sched.venue) + '</div>' +
              '<div><strong style="color:#0c4a6e;">วันที่:</strong> 18 กุมภาพันธ์ 2570 <span style="display:inline-block;"><strong style="color:#0c4a6e;">เวลา:</strong> ' + esc(sched.timeRange) + '</span></div>' +
            '</div>' +
          '</div>' +
          (qrDataUrl
            ? '<div style="position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.5px;text-align:center;padding:1px 0;flex-shrink:0;">' +
                '<div style="background:rgba(255,255,255,0.96);border-radius:6px;padding:2px;box-shadow:0 1px 4px rgba(15,23,42,0.12);">' +
                  '<img src="' + qrDataUrl + '" alt="QR เข้าสู่ระบบกรรมการ" style="display:block;width:16mm;height:16mm;margin:0 auto;" />' +
                '</div>' +
                '<div style="font-size:9.8px;font-weight:800;color:#0c4a6e;line-height:1.38;margin-top:1px;paint-order:stroke fill;-webkit-text-stroke:2.2px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;">สแกน QR เข้าระบบกรรมการ (ใส่ PIN ยืนยัน)</div>' +
              '</div>'
            : '<div style="position:relative;z-index:1;text-align:center;font-size:9.8px;font-weight:700;color:#0369a1;line-height:1.38;padding-top:2px;text-shadow:0 0 4px rgba(255,255,255,0.95);flex-shrink:0;">คณะกรรมการตัดสินการแข่งขัน</div>') +
        '</div>'
      );
    });
    const is4 = layoutMode === '4-up';
    openPreview('บัตรประจำตัวกรรมการตัดสิน (' + (is4 ? '4 ใบ / 1 แผ่น A4 แนวตั้ง ขอบ 1.5 ซม.' : '1 ใบ / 1 หน้า 10.5×14.85 ซม.') + ')', P.buildCardSheetsHtml(cards, layoutMode), is4 ? 'A4 portrait' : '105mm 148.5mm');
  }

  function printOrganizingCommitteeCards(targetMembers, layoutMode) {
    if (!targetMembers || targetMembers.length === 0) {
      showToast('ไม่พบข้อมูลบัตรกรรมการจัดงาน', 'error');
      return;
    }
    const bgUrl = safeImg(state.backgrounds.organizerCardBgUrl);
    const logoUrl = safeImg(state.backgrounds.cardLogoUrl);
    const logoImgHtml = logoUrl
      ? '<img src="' + esc(logoUrl) + '" alt="ตราสัญลักษณ์" style="display:block;height:11mm;max-width:32mm;width:auto;object-fit:contain;margin:0 auto 1px;" />'
      : '';
    const cards = targetMembers.map(function (mem) {
      const bgFallback = 'background:linear-gradient(160deg,#ecfdf5 0%,#ccfbf1 50%,#f0fdfa 100%);';
      const bgImgHtml = bgUrl
        ? '<img src="' + esc(bgUrl) + '" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;z-index:0;pointer-events:none;" />'
        : '';
      const photo = safeImg(mem.photoUrl);
      const lines = ['ตำแหน่ง: ' + (mem.position || 'กรรมการจัดงาน')];
      if (mem.duty) lines.push('ฝ่าย/หน้าที่: ' + mem.duty);
      lines.push('สถานที่: วัดหนองบัว และโรงเรียนบ้านหนองบัว ตำบลหนองบัว อำเภอศีขรภูมิ จังหวัดสุรินทร์');
      lines.push('วันที่: 18 กุมภาพันธ์ 2570');
      const boxMetrics = getCardDetailsBoxMetrics(lines, false);
      return (
        '<div class="card-item" style="width:105mm;height:148.5mm;' + bgFallback + 'border-radius:12px;padding:3.5mm 4.5mm;display:flex;flex-direction:column;gap:2px;position:relative;overflow:hidden;">' +
          bgImgHtml +
          '<div style="position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:2.5px;text-align:center;padding:1px 2px;flex-shrink:0;">' +
            logoImgHtml +
            '<div style="font-size:15.5px;font-weight:800;color:#115e59;line-height:1.38;paint-order:stroke fill;-webkit-text-stroke:2.8px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;">บัตรประจำตัวกรรมการจัดงาน</div>' +
            '<div style="font-size:11px;font-weight:800;color:#0f766e;line-height:1.38;paint-order:stroke fill;-webkit-text-stroke:2.2px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;">งานโครงการสัปดาห์ส่งเสริมวันสำคัญทางพระพุทธศาสนา</div>' +
            '<div style="font-size:11px;font-weight:800;color:#0d9488;line-height:1.38;paint-order:stroke fill;-webkit-text-stroke:2.2px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;">วันมาฆบูชา ครั้งที่ 14 ปี 2570</div>' +
          '</div>' +
          '<div style="position:relative;z-index:1;flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;">' +
            '<div style="display:flex;flex-direction:column;align-items:center;gap:2.5px;flex-shrink:0;max-width:100%;">' +
              '<div style="display:flex;justify-content:center;flex-shrink:0;">' +
                '<div style="width:36mm;height:43mm;border-radius:9px;border:2px solid rgba(255,255,255,0.95);box-shadow:0 2px 8px rgba(15,23,42,0.12);background:rgba(255,255,255,0.82);display:flex;align-items:center;justify-content:center;overflow:hidden;">' +
                  (photo ? '<img src="' + esc(photo) + '" style="width:100%;height:100%;object-fit:cover;object-position:center top;" />' : '<span style="font-size:10.5px;color:#64748b;text-align:center;">รูปภาพกรรมการ</span>') +
                '</div>' +
              '</div>' +
              '<div style="align-self:center;font-size:13.5px;font-weight:700;color:#ffffff;background:linear-gradient(135deg,#0d9488 0%,#0f766e 100%);border:none;border-radius:8px;padding:2.5px 14px;text-align:center;line-height:1.25;max-width:100%;flex-shrink:0;">' + esc(mem.name) + '</div>' +
              (mem.organization ? '<div style="font-size:10.8px;font-weight:800;color:#115e59;line-height:1.28;text-align:center;max-width:96%;word-break:break-word;paint-order:stroke fill;-webkit-text-stroke:2.4px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;flex-shrink:0;">' + esc(mem.organization) + '</div>' : '') +
            '</div>' +
            '<div style="align-self:center;width:fit-content;min-width:86%;max-width:100%;flex:0 1 auto;display:flex;flex-direction:column;gap:' + boxMetrics.rowGapPx + 'px;background:rgba(255,255,255,0.90);border-radius:10px;padding:' + boxMetrics.padding + ';font-size:' + boxMetrics.fontSizePx + 'px;line-height:' + boxMetrics.lineHeight + ';color:#0f172a;font-weight:500;word-break:break-word;overflow-wrap:break-word;">' +
              '<div><strong style="color:#115e59;">ตำแหน่ง:</strong> ' + esc(mem.position || 'กรรมการจัดงาน') + '</div>' +
              (mem.duty ? '<div><strong style="color:#115e59;">ฝ่าย/หน้าที่:</strong> ' + esc(mem.duty) + '</div>' : '') +
              '<div><strong style="color:#115e59;">สถานที่:</strong> วัดหนองบัว และโรงเรียนบ้านหนองบัว ตำบลหนองบัว อำเภอศีขรภูมิ จังหวัดสุรินทร์</div>' +
              '<div><strong style="color:#115e59;">วันที่:</strong> 18 กุมภาพันธ์ 2570</div>' +
            '</div>' +
          '</div>' +
          '<div style="position:relative;z-index:1;text-align:center;font-size:9.8px;font-weight:800;color:#115e59;line-height:1.38;padding-top:2px;paint-order:stroke fill;-webkit-text-stroke:2.2px #ffffff;text-shadow:0 0 4px #ffffff,0 0 2px #ffffff,1px 1px 0 #ffffff,-1px -1px 0 #ffffff,1px -1px 0 #ffffff,-1px 1px 0 #ffffff;flex-shrink:0;">คณะกรรมการจัดงานโครงการวันมาฆบูชา ครั้งที่ 14</div>' +
        '</div>'
      );
    });
    const is4 = layoutMode === '4-up';
    openPreview('บัตรประจำตัวกรรมการจัดงาน (' + (is4 ? '4 ใบ / 1 แผ่น A4 แนวตั้ง ขอบ 1.5 ซม.' : '1 ใบ / 1 หน้า 10.5×14.85 ซม.') + ')', P.buildCardSheetsHtml(cards, layoutMode), is4 ? 'A4 portrait' : '105mm 148.5mm');
  }

  function printCertificates(certsList, docTitle) {
    if (!certsList || certsList.length === 0) {
      showToast('ไม่พบรายชื่อสำหรับออกเกียรติบัตร', 'error');
      return;
    }
    const bgUrl = safeImg(state.backgrounds.certBgUrl);
    function getVisibleGlyphLen(text) {
      return String(text || '').trim().replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length;
    }
    function scaleLinePt(text, basePt, startScaleVisibleLen, minPt) {
      const vLen = getVisibleGlyphLen(text);
      if (vLen <= startScaleVisibleLen) return basePt;
      const scaled = basePt - (vLen - startScaleVisibleLen) * 0.1;
      return Math.max(minPt, Number(scaled.toFixed(1)));
    }
    function splitLongLine3(text) {
      const trimmed = String(text || '').trim();
      const levelIdx = trimmed.lastIndexOf(' ระดับ');
      if (levelIdx > 0) {
        return [trimmed.slice(0, levelIdx).trim(), trimmed.slice(levelIdx + 1).trim()];
      }
      const compIdx = trimmed.indexOf(' การแข่งขัน');
      if (compIdx > 0 && trimmed.length > 60) {
        return [trimmed.slice(0, compIdx).trim(), trimmed.slice(compIdx + 1).trim()];
      }
      const mid = Math.floor(trimmed.length / 2);
      let splitIdx = trimmed.lastIndexOf(' ', mid);
      if (splitIdx <= 0) splitIdx = trimmed.indexOf(' ', mid);
      if (splitIdx > 0) {
        return [trimmed.slice(0, splitIdx).trim(), trimmed.slice(splitIdx + 1).trim()];
      }
      return [trimmed.slice(0, mid), trimmed.slice(mid)];
    }

    function resolveCertTheme(cert) {
      const num = String(cert.certNumber || '');
      const inferred = cert.certType || (
        (num.indexOf('.นร.') !== -1 || num.indexOf('.ผข.') !== -1 || num.indexOf('_นร_') !== -1 || num.indexOf('_ผข_') !== -1) ? 'student'
          : (num.indexOf('.คฝ.') !== -1 || num.indexOf('_คฝ_') !== -1) ? 'coach'
          : (num.indexOf('.ผอ.') !== -1 || num.indexOf('_ผอ_') !== -1) ? 'director'
          : (num.indexOf('.รร.') !== -1 || num.indexOf('_รร_') !== -1) ? 'school'
          : (num.indexOf('.กจ.') !== -1 || num.indexOf('_กจ_') !== -1) ? 'organizer'
          : 'judge'
      );
      if (inferred === 'student') return { line1: '#1e3a8a', line2: '#1e40af', line3: '#0f172a', num: '#0f172a' };
      if (inferred === 'coach') return { line1: '#1e293b', line2: '#334155', line3: '#0f172a', num: '#0f172a' };
      if (inferred === 'director') return { line1: '#581c87', line2: '#6b21a8', line3: '#1e293b', num: '#0f172a' };
      if (inferred === 'school') return { line1: '#78350f', line2: '#92400e', line3: '#1e293b', num: '#0f172a' };
      if (inferred === 'organizer') return { line1: '#115e59', line2: '#0f766e', line3: '#0f172a', num: '#0f172a' };
      return { line1: '#881337', line2: '#9f1239', line3: '#0f172a', num: '#0f172a' };
    }

    const pagesHtml = certsList.map(function (cert) {
      const certTheme = resolveCertTheme(cert);
      const bgFallback = 'background:linear-gradient(135deg,#fffdf7 0%,#fef9c3 35%,#fffbeb 70%,#fef3c7 100%);';
      const bgImgHtml = bgUrl
        ? '<img src="' + esc(bgUrl) + '" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;z-index:0;pointer-events:none;" />'
        : '';
      const line3 = cert.line3Activity || '';
      const isFourLineMode = Boolean(cert.fitSingleLine) && getVisibleGlyphLen(line3) > 82;
      let containerGapPx = 10;
      let line1Pt = 19;
      let line2Pt = 14;
      let line12Lh = 1.4;
      let line3BlockHtml = '';
      if (isFourLineMode) {
        containerGapPx = 5;
        line1Pt = 17;
        line2Pt = 13;
        line12Lh = 1.3;
        const parts = splitLongLine3(line3);
        const partAPt = scaleLinePt(parts[0], 12.2, 68, 10.2);
        const partBPt = scaleLinePt(parts[1], 12.2, 68, 10.2);
        line3BlockHtml =
          '<div style="display:flex;flex-direction:column;align-items:center;gap:2px;max-width:100%;font-weight:600;color:' + certTheme.line3 + ';line-height:1.32;">' +
            '<div style="font-size:' + partAPt + 'pt;white-space:nowrap;max-width:100%;">' + esc(parts[0]) + '</div>' +
            '<div style="font-size:' + partBPt + 'pt;white-space:nowrap;max-width:100%;">' + esc(parts[1]) + '</div>' +
          '</div>';
      } else {
        const line3Pt = cert.fitSingleLine ? scaleLinePt(line3, 13.5, 56, 11.8) : 13.5;
        line3BlockHtml =
          '<div style="' + (cert.fitSingleLine ? 'font-size:' + line3Pt + 'pt;white-space:nowrap;max-width:100%;' : 'font-size:13.5pt;max-width:820px;') + 'font-weight:600;color:' + certTheme.line3 + ';line-height:1.5;">' + esc(line3) + '</div>';
      }
      return (
        '<div class="page-break" style="width:297mm;height:210mm;' + bgFallback + 'padding:16mm;position:relative;overflow:hidden;display:flex;justify-content:center;">' +
          bgImgHtml +
          (cert.certNumber ? '<div style="position:absolute;top:4cm;right:1cm;z-index:1;font-size:10pt;font-weight:400;color:' + certTheme.num + ';text-align:right;">' + esc(cert.certNumber) + '</div>' : '') +
          '<div style="position:absolute;top:' + (typeof cert.centerTopCm === 'number' ? cert.centerTopCm : 7.3) + 'cm;left:0;right:0;width:100%;z-index:1;padding:0 36px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:' + containerGapPx + 'px;">' +
            '<div style="font-size:' + line1Pt + 'pt;font-weight:700;color:' + certTheme.line1 + ';line-height:' + line12Lh + ';">' + esc(cert.line1Name) + '</div>' +
            (String(cert.line2Position || '').trim() ? '<div style="font-size:' + line2Pt + 'pt;font-weight:700;color:' + certTheme.line2 + ';line-height:' + line12Lh + ';">' + esc(cert.line2Position) + '</div>' : '') +
            line3BlockHtml +
          '</div>' +
        '</div>'
      );
    }).join('');
    openPreview(docTitle, pagesHtml, 'A4 landscape');
  }

  function printResultsReport(compId, level) {
    const comp = getComp(compId);
    const normalizedLevel = String(level || '').trim();
    const metaKey = compId + '__' + normalizedLevel;
    const meta = state.evalMeta[metaKey] || state.evalMeta[compId + '__' + level] || { status: 'pending', approved: false };
    const isAdminOrManager = state.authSession.role === 'admin' || state.authSession.role === 'manager';
    const isAdmin = state.authSession.role === 'admin';
    if (!meta.approved && !isAdminOrManager) {
      showToast('ผลคะแนนกิจกรรมนี้ยังไม่ได้รับการอนุมัติจากผู้ดูแลระบบ', 'error');
      return;
    }
    const isTwoRound = isTwoRoundComp(compId);
    const finalistLimit = isTwoRound ? getFinalistLimit(compId, normalizedLevel) : 10;
    const rankedList = buildCompetitionRankedList(compId, level);
    const visible = rankedList.filter(function (x) { return isAdminOrManager || (!x.isAbsent && x.hasScore); });
    const trophySchedule = buildTop5TrophySchedule(state.competitions);
    const categoryTrophySummary = trophySchedule.categorySummaryByKey[metaKey];
    const colCount = isAdmin ? 6 : 5;
    let lastGroup = '';
    const trHtml = visible.map(function (item) {
      const sch = getSchool(item.reg.schoolId);
      const rankLabel = getRankAwardLabel(item.rankNum, item.isAbsent, item.hasScore, 'ลำดับที่');
      const receiveOrder = (!item.isAbsent && item.hasScore && item.rankNum && item.rankNum >= 1 && item.rankNum <= 5)
        ? trophySchedule.lookupByKey[compId + '__' + normalizedLevel + '__' + item.rankNum]
        : null;
      const receiveOrderHtml = receiveOrder
        ? '<div style="font-size:10.5px;color:#b45309;font-weight:700;margin-top:2px;">เข้ารับโล่ลำดับที่ ' + receiveOrder + '</div>'
        : '';
      const medal = item.isAbsent
        ? { label: 'ไม่เข้าร่วมแข่งขัน', printColor: '#be123c' }
        : P.getMedalTier(item.score, item.hasScore);
      let sectionRow = '';
      if (isTwoRound && item.roundGroup !== lastGroup) {
        if (item.roundGroup === 'final_top10') {
          sectionRow = '<tr style="background:#fef3c7;"><td colspan="' + colCount + '" style="padding:7px 10px;border:1px solid #cbd5e1;font-weight:700;color:#78350f;">🏆 รอบตัดสิน — ผู้ผ่านเข้ารอบ ' + finalistLimit + ' อันดับแรกจากรอบคัดเลือก (ลำดับที่ 1–' + finalistLimit + ')</td></tr>';
        } else if (item.roundGroup === 'qualifying_rest') {
          sectionRow = '<tr style="background:#f1f5f9;"><td colspan="' + colCount + '" style="padding:7px 10px;border:1px solid #cbd5e1;font-weight:700;color:#334155;">🎵 รอบคัดเลือก (ต่อท้าย) — ผู้ไม่เข้าเกณฑ์รอบตัดสิน (ลำดับที่ ' + (finalistLimit + 1) + ' เป็นต้นไป)</td></tr>';
        }
        lastGroup = item.roundGroup;
      }
      let judgeCell = '';
      if (isAdmin) {
        const regExcluded = getExcludedJudgesForReg(item.reg);
        const judgeParts = Object.entries(item.judgeScores || {})
          .filter(function (pair) { return !regExcluded[pair[0]]; })
          .map(function (pair) {
            const jObj = getJudge(pair[0]);
            return esc(jObj ? jObj.name : pair[0]) + ': ' + esc(pair[1]);
          });
        Object.keys(regExcluded).forEach(function (jId) {
          if (regExcluded[jId]) {
            const jObj = getJudge(jId);
            judgeParts.push(esc(jObj ? jObj.name : jId) + ': จำกัดสิทธิ์ (โรงเรียนตน)');
          }
        });
        const jText = item.isAbsent
          ? '<span style="color:#be123c;font-weight:700;">แจ้งไม่เข้าร่วมแข่งขัน</span>'
          : (judgeParts.join(' | ') || 'ยังไม่มีคะแนน');
        judgeCell = '<td style="padding:8px;border:1px solid #cbd5e1;font-size:12px;">' + jText + '</td>';
      }
      let roundNote = '';
      if (item.roundInfo.isTwoRound && item.hasScore) {
        if (item.roundGroup === 'qualifying_rest') {
          roundNote = '<div style="font-size:10.5px;color:#475569;">รอบคัดเลือก (อันดับคัดเลือก ' + (item.qualifyingRank || '-') + ')</div>';
        } else {
          roundNote = '<div style="font-size:10.5px;color:#0369a1;">' +
            (item.roundInfo.finalCalc.judgeCount > 0 ? 'รอบตัดสิน (1–' + finalistLimit + ')' : 'เข้าเกณฑ์รอบตัดสิน (คัดเลือก 1–' + finalistLimit + ')') +
            (item.roundInfo.qualifyingCalc.judgeCount > 0 ? ' • คัดเลือก ' + item.roundInfo.qualifyingCalc.average100.toFixed(2) : '') +
            (item.roundInfo.finalCalc.judgeCount > 0 ? ' • ตัดสิน ' + item.roundInfo.finalCalc.average100.toFixed(2) : '') +
          '</div>';
        }
      }
      const tieNoteText = isAdminOrManager ? String(state.tieBreakNotes[item.reg.id] || '').trim() : '';
      const tieNoteHtml = tieNoteText
        ? '<div style="font-size:11px;color:#92400e;font-weight:600;margin-top:2px;">หมายเหตุการตัดสิน: ' + esc(tieNoteText) + '</div>'
        : '';
      return sectionRow + '<tr>' +
        '<td style="padding:8px;border:1px solid #cbd5e1;text-align:center;font-weight:700;">' + esc(rankLabel) + receiveOrderHtml + '</td>' +
        '<td style="padding:8px;border:1px solid #cbd5e1;">' + esc((item.reg.students || []).map(function (s) { return s.name; }).join(', ')) + tieNoteHtml + '</td>' +
        '<td style="padding:8px;border:1px solid #cbd5e1;">' + esc(sch ? sch.name : '-') + '</td>' +
        judgeCell +
        '<td style="padding:8px;border:1px solid #cbd5e1;text-align:right;font-weight:700;color:#b45309;">' + (item.hasScore ? item.score.toFixed(2) : '-') + roundNote + '</td>' +
        '<td style="padding:8px;border:1px solid #cbd5e1;text-align:center;font-weight:700;color:' + medal.printColor + ';">' + esc(medal.label) + '</td>' +
      '</tr>';
    }).join('');

    const bodyHtml =
      '<div style="width:210mm;min-height:297mm;background:#fff;padding:24px;border:1px solid #e2e8f0;">' +
        '<div style="text-align:center;border-bottom:2px solid #f59e0b;padding-bottom:12px;margin-bottom:16px;">' +
          '<h2 style="margin:0;color:#78350f;">ประกาศผลการแข่งขัน</h2>' +
          '<div style="font-size:15px;font-weight:700;margin-top:4px;">' + esc(state.eventMeta.titleTh || '') + '</div>' +
          '<div style="font-size:13px;color:#475569;margin-top:4px;">กิจกรรม: <strong>' + esc(comp ? comp.name : '') + '</strong> | ระดับ: <strong>' + esc(level) + '</strong></div>' +
          '<div style="font-size:12px;color:#059669;margin-top:4px;">สถานะ: ' + (meta.approved ? 'อนุมัติผลการแข่งขันอย่างเป็นทางการแล้ว' : 'ฉบับร่าง (รอผู้ดูแลระบบอนุมัติ)') + '</div>' +
          (categoryTrophySummary ? '<div style="font-size:11.5px;color:#b45309;margin-top:4px;font-weight:700;">ลำดับเข้ารับโล่รางวัล (ลำดับที่ 1–5): ' + esc(categoryTrophySummary.summaryLabel) + '</div>' : '') +
        '</div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:13px;">' +
          '<thead><tr style="background:#fef3c7;color:#78350f;">' +
            '<th style="padding:8px;border:1px solid #cbd5e1;">ลำดับที่ / รางวัล</th>' +
            '<th style="padding:8px;border:1px solid #cbd5e1;">ผู้เข้าแข่งขัน</th>' +
            '<th style="padding:8px;border:1px solid #cbd5e1;">โรงเรียน</th>' +
            (isAdmin ? '<th style="padding:8px;border:1px solid #cbd5e1;">คะแนนกรรมการรายท่าน (Admin)</th>' : '') +
            '<th style="padding:8px;border:1px solid #cbd5e1;text-align:right;">คะแนนรวม (เต็ม ๑๐๐)</th>' +
            '<th style="padding:8px;border:1px solid #cbd5e1;text-align:center;">ระดับเหรียญรางวัล</th>' +
          '</tr></thead>' +
          '<tbody>' + (trHtml || '<tr><td colspan="' + colCount + '" style="padding:16px;text-align:center;">ยังไม่มีข้อมูลผู้เข้าแข่งขันในระดับนี้</td></tr>') + '</tbody>' +
        '</table>' +
      '</div>';
    openPreview('ผลการแข่งขัน - ' + (comp ? comp.name : '') + ' (' + level + ')', bodyHtml, 'A4 portrait');
  }

  function printTop5TrophyReport() {
    const isAdminOrManager = state.authSession.role === 'admin' || state.authSession.role === 'manager';
    if (!isAdminOrManager) {
      showToast('คำสั่งนี้ใช้ได้เฉพาะผู้ดูแลระบบและผู้จัดการแข่งขันเท่านั้น', 'error');
      return;
    }

    const schedule = buildTop5TrophySchedule(state.competitions);
    const rankedCache = {};
    function getCategoryRanked(compId, level) {
      const k = compId + '__' + String(level || '').trim();
      if (!rankedCache[k]) {
        rankedCache[k] = buildCompetitionRankedList(compId, level);
      }
      return rankedCache[k];
    }

    const remainingCompOrder = TOP5_REMAINING_ORDER_IDS.concat(
      state.competitions
        .map(function (c) { return c.id; })
        .filter(function (id) { return TOP5_REMAINING_ORDER_IDS.indexOf(id) === -1; })
    );

    const sectionBlocks = [];
    let filledWinners = 0;
    let totalSectionCount = 0;

    // ช่วงที่ 1: รางวัลชนะเลิศ 5 กิจกรรมหลัก (ทุกระดับ) - จองเลขครบทุกระดับ
    TOP5_CHAMPION_PRIORITY_IDS.forEach(function (compId) {
      const comp = getComp(compId);
      if (!comp) return;
      const compPeriod1Slots = schedule.slots.filter(function (s) {
        return s.period === 1 && s.comp.id === comp.id;
      });
      if (compPeriod1Slots.length === 0) return;

      totalSectionCount += 1;
      const startOrder = compPeriod1Slots[0].receiveOrder;
      const endOrder = compPeriod1Slots[compPeriod1Slots.length - 1].receiveOrder;

      const rowsHtml = compPeriod1Slots.map(function (slot, idx) {
        const normLvl = String(slot.level || '').trim();
        const key = slot.comp.id + '__' + normLvl;
        const meta = state.evalMeta[key] || state.evalMeta[slot.comp.id + '__' + slot.level] || { status: 'pending', approved: false };
        const rankedList = getCategoryRanked(slot.comp.id, slot.level);
        const entry = rankedList.find(function (e) { return !e.isAbsent && e.hasScore && e.rankNum === 1; }) || null;
        const awardLabel = getRankAwardLabel(1, false, true, 'ลำดับที่');

        if (entry) {
          filledWinners += 1;
          const sch = getSchool(entry.reg.schoolId);
          const medal = P.getMedalTier(entry.score, true);
          const studentNames = (entry.reg.students || []).map(function (s) { return s.name; }).join(', ') || '-';
          const tieNoteText = String(state.tieBreakNotes[entry.reg.id] || '').trim();
          const tieNoteHtml = tieNoteText
            ? '<div style="font-size:9.5px;color:#92400e;font-weight:600;margin-top:1px;">หมายเหตุการตัดสิน: ' + esc(tieNoteText) + '</div>'
            : '';
          const statusSub = '<div style="font-size:9.5px;font-weight:700;color:' + (meta.approved ? '#047857' : '#b45309') + ';margin-top:1px;">' +
            (meta.approved ? 'อนุมัติประกาศผลแล้ว' : 'ฉบับร่าง (รออนุมัติ)') +
          '</div>';
          return '<tr style="background:' + (idx % 2 === 0 ? '#ffffff' : '#fffbeb') + ';">' +
            '<td style="padding:5px 4px;border:1px solid #cbd5e1;text-align:center;font-weight:800;color:#78350f;background:#fef3c7;">' + slot.receiveOrder + '</td>' +
            '<td style="padding:5px 6px;border:1px solid #cbd5e1;font-weight:600;color:#334155;">' + esc(slot.level) + statusSub + '</td>' +
            '<td style="padding:5px 6px;border:1px solid #cbd5e1;font-weight:700;color:#78350f;">' + esc(awardLabel) + '</td>' +
            '<td style="padding:5px 6px;border:1px solid #cbd5e1;">' + esc(studentNames) + tieNoteHtml + '</td>' +
            '<td style="padding:5px 6px;border:1px solid #cbd5e1;font-weight:600;">' + esc(sch ? sch.name : '-') + '</td>' +
            '<td style="padding:5px 6px;border:1px solid #cbd5e1;text-align:right;font-weight:700;color:#b45309;">' + entry.score.toFixed(2) + '</td>' +
            '<td style="padding:5px 6px;border:1px solid #cbd5e1;text-align:center;font-weight:700;color:' + medal.printColor + ';">' + esc(medal.label) + '</td>' +
            '<td style="padding:4px 6px;border:1px solid #cbd5e1;text-align:left;color:#475569;font-size:10px;line-height:1.35;white-space:nowrap;"><div>☐ พร้อมรับโล่</div><div>☐ รับทุนไปแล้ว</div></td>' +
          '</tr>';
        }

        const emptyStatusText = meta.approved
          ? 'ไม่มีผู้ได้รับรางวัลในอันดับนี้ (สงวนเลขลำดับ)'
          : ('รอผลการแข่งขัน (จองลำดับเข้ารับที่ ' + slot.receiveOrder + ')');
        const statusSub = '<div style="font-size:9.5px;font-weight:700;color:' + (meta.approved ? '#64748b' : '#0369a1') + ';margin-top:1px;">' +
          (meta.approved ? 'อนุมัติประกาศผลแล้ว' : 'จองเลขลำดับเข้ารับแล้ว') +
        '</div>';
        return '<tr style="background:' + (idx % 2 === 0 ? '#f8fafc' : '#f1f5f9') + ';">' +
          '<td style="padding:5px 4px;border:1px solid #cbd5e1;text-align:center;font-weight:800;color:#78350f;background:#fef3c7;">' + slot.receiveOrder + '</td>' +
          '<td style="padding:5px 6px;border:1px solid #cbd5e1;font-weight:600;color:#334155;">' + esc(slot.level) + statusSub + '</td>' +
          '<td style="padding:5px 6px;border:1px solid #cbd5e1;font-weight:700;color:#78350f;">' + esc(awardLabel) + '</td>' +
          '<td colspan="2" style="padding:5px 6px;border:1px solid #cbd5e1;color:#64748b;font-style:italic;">' + esc(emptyStatusText) + '</td>' +
          '<td style="padding:5px 6px;border:1px solid #cbd5e1;text-align:right;color:#94a3b8;">-</td>' +
          '<td style="padding:5px 6px;border:1px solid #cbd5e1;text-align:center;color:#94a3b8;">-</td>' +
          '<td style="padding:4px 6px;border:1px solid #cbd5e1;text-align:left;color:#94a3b8;font-size:10px;line-height:1.35;white-space:nowrap;"><div>☐ จองลำดับ</div><div>☐ รับทุนไปแล้ว</div></td>' +
        '</tr>';
      }).join('');

      const rangeText = startOrder === endOrder ? ('ลำดับเข้ารับที่ ' + startOrder) : ('ลำดับเข้ารับที่ ' + startOrder + '–' + endOrder);

      sectionBlocks.push({
        period: 1,
        html:
          '<div style="margin-bottom:10px;break-inside:avoid;page-break-inside:avoid;">' +
            '<div style="background:linear-gradient(90deg,#fde68a,#fef3c7);color:#78350f;padding:6px 10px;border:1px solid #f59e0b;border-bottom:none;border-radius:6px 6px 0 0;display:flex;justify-content:space-between;align-items:center;font-size:11.5px;">' +
              '<div><strong>🏆 ชนะเลิศ ' + esc(comp.name) + '</strong> — <strong>ทุกระดับ</strong></div>' +
              '<div style="font-size:10.5px;font-weight:700;color:#92400e;">' + rangeText + ' (จอง ' + compPeriod1Slots.length + ' ลำดับ)</div>' +
            '</div>' +
            '<table style="width:100%;border-collapse:collapse;font-size:11px;line-height:1.3;">' +
              '<thead><tr style="background:#f8fafc;color:#334155;">' +
                '<th style="padding:5px 4px;border:1px solid #cbd5e1;width:58px;text-align:center;">ลำดับเข้ารับ</th>' +
                '<th style="padding:5px 6px;border:1px solid #cbd5e1;width:130px;text-align:left;">ระดับชั้น</th>' +
                '<th style="padding:5px 6px;border:1px solid #cbd5e1;width:96px;text-align:left;">รางวัล</th>' +
                '<th style="padding:5px 6px;border:1px solid #cbd5e1;text-align:left;">ผู้เข้าแข่งขัน</th>' +
                '<th style="padding:5px 6px;border:1px solid #cbd5e1;text-align:left;">โรงเรียน</th>' +
                '<th style="padding:5px 6px;border:1px solid #cbd5e1;width:52px;text-align:right;">คะแนน</th>' +
                '<th style="padding:5px 6px;border:1px solid #cbd5e1;width:76px;text-align:center;">เหรียญรางวัล</th>' +
                '<th style="padding:5px 6px;border:1px solid #cbd5e1;width:96px;text-align:center;">หมายเหตุ</th>' +
              '</tr></thead>' +
              '<tbody>' + rowsHtml + '</tbody>' +
            '</table>' +
          '</div>'
      });
    });

    // ช่วงที่ 2: ส่วนที่เหลือเรียงตามลำดับกิจกรรมที่กำหนด - จองเลขครบทุกกิจกรรม ทุกระดับ
    remainingCompOrder.forEach(function (compId) {
      const comp = getComp(compId);
      if (!comp) return;
      const isPrioritySplit = TOP5_CHAMPION_PRIORITY_IDS.indexOf(comp.id) !== -1;

      (comp.levels || []).forEach(function (level) {
        const normLvl = String(level || '').trim();
        const key = comp.id + '__' + normLvl;
        const meta = state.evalMeta[key] || state.evalMeta[comp.id + '__' + level] || { status: 'pending', approved: false };
        const categorySlots = schedule.slots.filter(function (s) {
          return s.period === 2 && s.comp.id === comp.id && String(s.level || '').trim() === normLvl;
        });
        if (categorySlots.length === 0) return;

        totalSectionCount += 1;
        const rankedList = getCategoryRanked(comp.id, level);
        const startOrder = categorySlots[0].receiveOrder;
        const endOrder = categorySlots[categorySlots.length - 1].receiveOrder;
        let categoryHasAnyWinner = false;

        const rowsHtml = categorySlots.map(function (slot, idx) {
          const entry = rankedList.find(function (e) {
            return !e.isAbsent && e.hasScore && e.rankNum === slot.rankNum;
          }) || null;
          const awardLabel = getRankAwardLabel(slot.rankNum, false, true, 'ลำดับที่');

          if (entry) {
            filledWinners += 1;
            categoryHasAnyWinner = true;
            const sch = getSchool(entry.reg.schoolId);
            const medal = P.getMedalTier(entry.score, true);
            const studentNames = (entry.reg.students || []).map(function (s) { return s.name; }).join(', ') || '-';
            const tieNoteText = String(state.tieBreakNotes[entry.reg.id] || '').trim();
            const tieNoteHtml = tieNoteText
              ? '<div style="font-size:9.5px;color:#92400e;font-weight:600;margin-top:1px;">หมายเหตุการตัดสิน: ' + esc(tieNoteText) + '</div>'
              : '';
            return '<tr style="background:' + (idx % 2 === 0 ? '#ffffff' : '#fffbeb') + ';">' +
              '<td style="padding:5px 4px;border:1px solid #cbd5e1;text-align:center;font-weight:800;color:#78350f;background:#fef3c7;">' + slot.receiveOrder + '</td>' +
              '<td style="padding:5px 4px;border:1px solid #cbd5e1;text-align:center;font-weight:700;color:#92400e;">' + slot.rankNum + '</td>' +
              '<td style="padding:5px 6px;border:1px solid #cbd5e1;font-weight:700;color:#78350f;">' + esc(awardLabel) + '</td>' +
              '<td style="padding:5px 6px;border:1px solid #cbd5e1;">' + esc(studentNames) + tieNoteHtml + '</td>' +
              '<td style="padding:5px 6px;border:1px solid #cbd5e1;font-weight:600;">' + esc(sch ? sch.name : '-') + '</td>' +
              '<td style="padding:5px 6px;border:1px solid #cbd5e1;text-align:right;font-weight:700;color:#b45309;">' + entry.score.toFixed(2) + '</td>' +
              '<td style="padding:5px 6px;border:1px solid #cbd5e1;text-align:center;font-weight:700;color:' + medal.printColor + ';">' + esc(medal.label) + '</td>' +
              '<td style="padding:4px 6px;border:1px solid #cbd5e1;text-align:left;color:#475569;font-size:10px;line-height:1.35;white-space:nowrap;"><div>☐ พร้อมรับโล่</div><div>☐ รับทุนไปแล้ว</div></td>' +
            '</tr>';
          }

          const emptyStatusText = meta.approved
            ? 'ไม่มีผู้ได้รับรางวัลในอันดับนี้ (สงวนเลขลำดับ)'
            : ('รอผลการแข่งขัน (จองลำดับเข้ารับที่ ' + slot.receiveOrder + ')');
          return '<tr style="background:' + (idx % 2 === 0 ? '#f8fafc' : '#f1f5f9') + ';">' +
            '<td style="padding:5px 4px;border:1px solid #cbd5e1;text-align:center;font-weight:800;color:#78350f;background:#fef3c7;">' + slot.receiveOrder + '</td>' +
            '<td style="padding:5px 4px;border:1px solid #cbd5e1;text-align:center;font-weight:700;color:#94a3b8;">' + slot.rankNum + '</td>' +
            '<td style="padding:5px 6px;border:1px solid #cbd5e1;font-weight:700;color:#64748b;">' + esc(awardLabel) + '</td>' +
            '<td colspan="2" style="padding:5px 6px;border:1px solid #cbd5e1;color:#64748b;font-style:italic;">' + esc(emptyStatusText) + '</td>' +
            '<td style="padding:5px 6px;border:1px solid #cbd5e1;text-align:right;color:#94a3b8;">-</td>' +
            '<td style="padding:5px 6px;border:1px solid #cbd5e1;text-align:center;color:#94a3b8;">-</td>' +
            '<td style="padding:4px 6px;border:1px solid #cbd5e1;text-align:left;color:#94a3b8;font-size:10px;line-height:1.35;white-space:nowrap;"><div>☐ จองลำดับ</div><div>☐ รับทุนไปแล้ว</div></td>' +
          '</tr>';
        }).join('');

        const rangeText = startOrder === endOrder ? ('ลำดับเข้ารับที่ ' + startOrder) : ('ลำดับเข้ารับที่ ' + startOrder + '–' + endOrder);
        const statusText = meta.approved
          ? 'อนุมัติประกาศผลแล้ว'
          : (categoryHasAnyWinner ? 'ฉบับร่าง (รออนุมัติ)' : 'จองเลขลำดับเข้ารับแล้ว (รอผล)');

        sectionBlocks.push({
          period: 2,
          html:
            '<div style="margin-bottom:10px;break-inside:avoid;page-break-inside:avoid;">' +
              '<div style="background:#fef3c7;color:#78350f;padding:6px 10px;border:1px solid #fcd34d;border-bottom:none;border-radius:6px 6px 0 0;display:flex;justify-content:space-between;align-items:center;font-size:11.5px;">' +
                '<div><strong>' + esc(comp.name) + '</strong> — ระดับ: <strong>' + esc(level) + '</strong> <span style="font-size:10.5px;font-weight:700;color:#92400e;">(' + (isPrioritySplit ? 'ลำดับที่ 2–5' : 'ลำดับที่ 1–5') + ')</span></div>' +
                '<div style="font-size:10.5px;font-weight:700;color:' + (meta.approved ? '#047857' : '#b45309') + ';">' +
                  rangeText + ' • ' + statusText +
                '</div>' +
              '</div>' +
              '<table style="width:100%;border-collapse:collapse;font-size:11px;line-height:1.3;">' +
                '<thead><tr style="background:#f8fafc;color:#334155;">' +
                  '<th style="padding:5px 4px;border:1px solid #cbd5e1;width:58px;text-align:center;">ลำดับเข้ารับ</th>' +
                  '<th style="padding:5px 4px;border:1px solid #cbd5e1;width:36px;text-align:center;">อันดับ</th>' +
                  '<th style="padding:5px 6px;border:1px solid #cbd5e1;width:106px;text-align:left;">รางวัล</th>' +
                  '<th style="padding:5px 6px;border:1px solid #cbd5e1;text-align:left;">ผู้เข้าแข่งขัน</th>' +
                  '<th style="padding:5px 6px;border:1px solid #cbd5e1;text-align:left;">โรงเรียน</th>' +
                  '<th style="padding:5px 6px;border:1px solid #cbd5e1;width:52px;text-align:right;">คะแนน</th>' +
                  '<th style="padding:5px 6px;border:1px solid #cbd5e1;width:76px;text-align:center;">เหรียญรางวัล</th>' +
                  '<th style="padding:5px 6px;border:1px solid #cbd5e1;width:96px;text-align:center;">หมายเหตุ</th>' +
                '</tr></thead>' +
                '<tbody>' + rowsHtml + '</tbody>' +
              '</table>' +
            '</div>'
        });
      });
    });

    const titleText = String(state.eventMeta.titleTh || '');
    const firstPageHeaderHtml =
      '<div style="text-align:center;border-bottom:2px solid #d97706;padding-bottom:8px;margin-bottom:10px;">' +
        '<h2 style="margin:0;color:#78350f;font-size:16px;line-height:1.3;">ใบประกาศผลรางวัลลำดับที่ 1–5 ทุกกิจกรรม (กำหนดลำดับเข้ารับโล่รางวัลแบบจองเลขทั้งหมด)</h2>' +
        '<div style="font-size:12.5px;font-weight:700;margin-top:3px;color:#0f172a;">' + esc(titleText) + '</div>' +
        '<div style="font-size:11px;color:#475569;margin-top:2px;">จำนวนชุดรายการรางวัล: ' + totalSectionCount + ' รายการ • จองเลขลำดับเข้ารับทั้งหมด 1–' + schedule.totalReservedCount + ' (ตัดสินแล้ว ' + filledWinners + ' / ' + schedule.totalReservedCount + ' รางวัล)</div>' +
      '</div>';

    const continuationHeaderHtml =
      '<div style="border-bottom:1.5px solid #d97706;padding-bottom:5px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#78350f;">' +
        '<strong>ใบประกาศผลรางวัลลำดับที่ 1–5 ทุกกิจกรรม (ต่อ) — จัดลำดับรับโล่รางวัล</strong>' +
        '<span style="color:#475569;">' + esc(titleText) + '</span>' +
      '</div>';

    function periodBannerHtml(period, isCont) {
      if (period === 1) {
        return '<div style="background:#78350f;color:#ffffff;padding:5px 10px;border-radius:6px;font-size:12px;font-weight:700;margin-bottom:8px;">ช่วงที่ ๑ : รางวัลชนะเลิศ ๕ กิจกรรม (โล่รางวัลประทานสมเด็จพระสังฆราชฯ)' + (isCont ? ' — ต่อ' : '') + '</div>';
      }
      return '<div style="background:#1e293b;color:#ffffff;padding:5px 10px;border-radius:6px;font-size:12px;font-weight:700;margin-bottom:8px;">ช่วงที่ 2 : รางวัลลำดับที่ 2–5 และกิจกรรมอื่น ๆ (เรียงตามลำดับการรับโล่รางวัล)' + (isCont ? ' — ต่อ' : '') + '</div>';
    }

    const paginatedPages = [];
    const probeHost = document.createElement('div');
    probeHost.style.cssText =
      'position:fixed;left:-24000px;top:0;visibility:hidden;pointer-events:none;width:188mm;font-family:"Sarabun","Noto Sans Thai","TH Sarabun New","Tahoma",sans-serif;box-sizing:border-box;';
    document.body.appendChild(probeHost);

    try {
      const mmProbe = document.createElement('div');
      mmProbe.style.cssText = 'width:188mm;height:270mm;';
      document.body.appendChild(mmProbe);
      const maxInnerPx = Math.max(760, Math.floor(mmProbe.getBoundingClientRect().height) - 24);
      document.body.removeChild(mmProbe);

      let curHeader = firstPageHeaderHtml;
      let curChunks = [];
      let lastShownPeriod = 0;

      sectionBlocks.forEach(function (block) {
        const needBannerOnSamePage = curChunks.length === 0 || block.period !== lastShownPeriod;
        const bannerForSamePage = needBannerOnSamePage
          ? periodBannerHtml(block.period, curChunks.length === 0 && lastShownPeriod === block.period)
          : '';
        const candidateChunk = bannerForSamePage + block.html;

        const rawCandidateHtml = curHeader + curChunks.join('') + candidateChunk;
        probeHost.innerHTML = P.toThaiDigits
          ? rawCandidateHtml.replace(/(<[^>]+>)|([^<]+)/g, function (_m, tag, text) {
              return tag || P.toThaiDigits(text);
            })
          : rawCandidateHtml;
        const testHeight = probeHost.getBoundingClientRect().height;

        if (curChunks.length > 0 && testHeight > maxInnerPx) {
          paginatedPages.push({
            headerHtml: curHeader,
            contentHtml: curChunks.join('')
          });
          curHeader = continuationHeaderHtml;
          const freshBanner = periodBannerHtml(block.period, lastShownPeriod === block.period);
          curChunks = [freshBanner + block.html];
          lastShownPeriod = block.period;
        } else {
          curChunks.push(candidateChunk);
          lastShownPeriod = block.period;
        }
      });

      if (curChunks.length > 0) {
        paginatedPages.push({
          headerHtml: curHeader,
          contentHtml: curChunks.join('')
        });
      }
    } finally {
      if (probeHost.parentNode) {
        probeHost.parentNode.removeChild(probeHost);
      }
    }

    const totalPages = paginatedPages.length;
    const bodyHtml = paginatedPages.map(function (page, pageIdx) {
      return '<div class="page-break" style="width:210mm;height:297mm;background:#ffffff;padding:10mm 11mm;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
        '<div>' + page.headerHtml + page.contentHtml + '</div>' +
        '<div style="border-top:1px solid #cbd5e1;padding-top:5px;margin-top:4px;display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#475569;">' +
          '<span>' + esc(titleText) + ' • ใบประกาศผลรางวัลลำดับที่ 1–5 (จัดลำดับรับโล่รางวัล)</span>' +
          '<span style="font-weight:700;">หน้า ' + (pageIdx + 1) + ' / ' + totalPages + '</span>' +
        '</div>' +
      '</div>';
    }).join('');

    openPreview('ใบประกาศผลลำดับที่ 1-5 ทุกกิจกรรม (จัดลำดับรับโล่รางวัล)', bodyHtml, 'A4 portrait');
  }

  function printScheduleReport(targetCompId, targetLevel) {
    const comps = state.competitions.filter(function (c) { return targetCompId === 'all' || c.id === targetCompId; });
    const sections = comps.map(function (c) {
      const levels = targetLevel === 'ทั้งหมด' ? c.levels : c.levels.filter(function (l) { return l === targetLevel; });
      if (levels.length === 0) return '';
      const rows = levels.map(function (lvl) {
        const item = state.schedules[c.id + '__' + lvl] || { venue: 'กำหนดในวันงาน', dateLabel: state.eventMeta.dateTh, timeRange: '08.30 น.', notes: '-' };
        return '<tr><td style="padding:8px;border:1px solid #cbd5e1;font-weight:700;">' + esc(lvl) + '</td><td style="padding:8px;border:1px solid #cbd5e1;">' + esc(item.venue) + '</td><td style="padding:8px;border:1px solid #cbd5e1;">' + esc(item.dateLabel) + '</td><td style="padding:8px;border:1px solid #cbd5e1;white-space:nowrap;">' + esc(item.timeRange) + '</td><td style="padding:8px;border:1px solid #cbd5e1;font-size:12px;">' + esc(item.notes || '-') + '</td></tr>';
      }).join('');
      return '<div style="margin-bottom:18px;"><div style="background:#fef3c7;color:#78350f;font-weight:700;padding:8px 12px;border:1px solid #fcd34d;border-bottom:none;border-radius:8px 8px 0 0;font-size:14px;">' + esc(c.name) + ' (' + esc(c.type) + ')</div><table style="width:100%;border-collapse:collapse;font-size:12.5px;"><thead><tr style="background:#f8fafc;"><th style="padding:8px;border:1px solid #cbd5e1;text-align:left;">ระดับชั้น</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:left;">สถานที่แข่งขัน</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:left;">วันที่แข่งขัน</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:left;">เวลาแข่งขัน</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:left;">หมายเหตุ</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    }).join('');
    const body = '<div style="width:210mm;min-height:297mm;background:#fff;padding:24px;border:1px solid #e2e8f0;"><div style="text-align:center;border-bottom:2px solid #059669;padding-bottom:12px;margin-bottom:18px;"><h2 style="margin:0;color:#064e3b;">ตารางการแข่งขันและสถานที่แข่งขัน</h2><div style="font-size:15px;font-weight:700;margin-top:4px;">' + esc(state.eventMeta.titleTh || '') + '</div></div>' + (sections || '<div style="text-align:center;padding:24px;">ไม่พบข้อมูล</div>') + '</div>';
    openPreview('ตารางการแข่งขันและสถานที่แข่งขัน', body, 'A4 portrait');
  }

  function printSchoolMedalSummary(standings, focusSchool, hasAnyAnnouncedResults) {
    if (!standings || standings.length === 0) {
      showToast('ยังไม่มีข้อมูลสรุปเหรียญรางวัล', 'error');
      return;
    }
    const rowsHtml = standings.map(function (st) {
      const highlight = focusSchool && st.sch.id === focusSchool.id ? 'background:#fffbeb;font-weight:700;' : '';
      const rankCell = (st.rank !== null && st.rank !== undefined) ? String(st.rank) : '-';
      return '<tr style="' + highlight + '">' +
        '<td style="padding:8px;border:1px solid #cbd5e1;text-align:center;font-weight:700;">' + rankCell + '</td>' +
        '<td style="padding:8px;border:1px solid #cbd5e1;">' + esc(st.sch.name) + '</td>' +
        '<td style="padding:8px;border:1px solid #cbd5e1;text-align:center;color:#b45309;font-weight:700;">' + st.gold + '</td>' +
        '<td style="padding:8px;border:1px solid #cbd5e1;text-align:center;color:#334155;font-weight:700;">' + st.silver + '</td>' +
        '<td style="padding:8px;border:1px solid #cbd5e1;text-align:center;color:#c2410c;font-weight:700;">' + st.bronze + '</td>' +
        '<td style="padding:8px;border:1px solid #cbd5e1;text-align:center;">' + st.part + '</td>' +
        '<td style="padding:8px;border:1px solid #cbd5e1;text-align:center;font-weight:700;">' + st.total + '</td>' +
      '</tr>';
    }).join('');
    const body =
      '<div style="width:210mm;min-height:297mm;background:#fff;padding:24px;border:1px solid #e2e8f0;">' +
        '<div style="text-align:center;border-bottom:2px solid #f59e0b;padding-bottom:12px;margin-bottom:16px;">' +
          '<h2 style="margin:0;color:#78350f;">สรุปเหรียญรางวัลการแข่งขัน</h2>' +
          '<div style="font-size:15px;font-weight:700;margin-top:4px;">' + esc(state.eventMeta.titleTh || '') + '</div>' +
          '<div style="font-size:12px;color:#475569;margin-top:3px;">' + (hasAnyAnnouncedResults ? 'เฉพาะรายการที่ผู้ดูแลระบบอนุมัติประกาศผลแล้ว' : 'ยังไม่มีการตัดสินผลคะแนนและอนุมัติประกาศผล (ยังไม่จัดอันดับ)') + '</div>' +
          (focusSchool ? '<div style="font-size:13px;color:#047857;margin-top:4px;">โรงเรียน: <strong>' + esc(focusSchool.name) + '</strong></div>' : '') +
        '</div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:13px;">' +
          '<thead><tr style="background:#fef3c7;color:#78350f;">' +
            '<th style="padding:8px;border:1px solid #cbd5e1;text-align:center;">อันดับ</th>' +
            '<th style="padding:8px;border:1px solid #cbd5e1;text-align:left;">โรงเรียน</th>' +
            '<th style="padding:8px;border:1px solid #cbd5e1;text-align:center;">เหรียญทอง</th>' +
            '<th style="padding:8px;border:1px solid #cbd5e1;text-align:center;">เหรียญเงิน</th>' +
            '<th style="padding:8px;border:1px solid #cbd5e1;text-align:center;">เหรียญทองแดง</th>' +
            '<th style="padding:8px;border:1px solid #cbd5e1;text-align:center;">เข้าร่วม</th>' +
            '<th style="padding:8px;border:1px solid #cbd5e1;text-align:center;">รวมเหรียญ</th>' +
          '</tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>';
    openPreview('สรุปเหรียญรางวัลการแข่งขัน', body, 'A4 portrait');
  }

  function printBySchoolDetails(targetSchoolId) {
    let targetSchools = [];
    if (targetSchoolId) targetSchools = state.schools.filter(function (s) { return s.id === targetSchoolId; });
    else if (state.authSession.role === 'school') targetSchools = state.schools.filter(function (s) { return s.id === state.authSession.schoolId; });
    else targetSchools = state.selectedSchoolFilter === 'all' ? state.schools : state.schools.filter(function (s) { return s.id === state.selectedSchoolFilter; });

    if (targetSchools.length === 0) { showToast('ไม่พบข้อมูลโรงเรียน', 'error'); return; }
    const sheets = targetSchools.map(function (sch) {
      const schRegs = state.registrations.filter(function (r) { return r.schoolId === sch.id; });
      const rows = schRegs.map(function (r, idx) {
        const comp = getComp(r.competitionId);
        const sched = state.schedules[r.competitionId + '__' + r.level] || { venue: 'กำหนดในวันงาน', timeRange: '-' };
        const stText = (r.students || []).map(function (s, i) { return (i + 1) + '. ' + s.name; }).join('<br/>');
        const coText = (r.coaches || []).map(function (c, i) { return (i + 1) + '. ' + (typeof c === 'string' ? c : c.name); }).join('<br/>');
        const qrDataUrl = P.getTeamQrDataUrl ? P.getTeamQrDataUrl(r.id, 140) : '';
        return '<tr><td style="padding:7px;border:1px solid #cbd5e1;text-align:center;">' + (idx + 1) + '</td><td style="padding:7px;border:1px solid #cbd5e1;"><strong>' + esc(comp ? comp.name : '-') + '</strong><br/><span style="font-size:11.5px;color:#475569;">' + esc(r.level) + '</span></td><td style="padding:7px;border:1px solid #cbd5e1;">' + stText + '</td><td style="padding:7px;border:1px solid #cbd5e1;">' + coText + '</td><td style="padding:7px;border:1px solid #cbd5e1;font-size:12px;">' + esc(sched.venue) + '<br/>เวลา: ' + esc(sched.timeRange) + '</td><td style="padding:6px;border:1px solid #cbd5e1;text-align:center;width:60px;">' + (qrDataUrl ? '<img src="' + qrDataUrl + '" alt="QR" style="display:block;width:46px;height:46px;margin:0 auto;" />' : '-') + '</td></tr>';
      }).join('');
      return '<div class="page-break" style="width:210mm;min-height:297mm;background:#fff;padding:24px;border:1px solid #e2e8f0;"><div style="text-align:center;border-bottom:2px solid #059669;padding-bottom:10px;margin-bottom:14px;"><h2 style="margin:0;color:#064e3b;">รายละเอียดการแข่งขัน</h2><div style="font-size:15px;font-weight:700;margin-top:4px;">' + esc(sch.name) + ' (รหัส ' + esc(sch.schoolCode) + ')</div><div style="font-size:12.5px;color:#475569;margin-top:3px;">ผู้อำนวยการ: ' + esc(sch.director) + ' • โทร: ' + esc(sch.phone || '-') + '</div></div><table style="width:100%;border-collapse:collapse;font-size:12.5px;"><thead><tr style="background:#d1fae5;color:#064e3b;"><th style="padding:8px;border:1px solid #cbd5e1;">ที่</th><th style="padding:8px;border:1px solid #cbd5e1;">กิจกรรม / ระดับชั้น</th><th style="padding:8px;border:1px solid #cbd5e1;">ผู้เข้าแข่งขัน</th><th style="padding:8px;border:1px solid #cbd5e1;">ครูผู้ฝึกสอน</th><th style="padding:8px;border:1px solid #cbd5e1;">สถานที่และเวลา</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:center;">QR เช็กอิน</th></tr></thead><tbody>' + (rows || '<tr><td colspan="6" style="padding:16px;text-align:center;">ยังไม่มีรายการสมัครแข่งขัน</td></tr>') + '</tbody></table></div>';
    }).join('');
    openPreview('รายละเอียดการแข่งขัน', sheets, 'A4 portrait');
  }

  function printByActivityDetails(targetCompId, targetLevel) {
    const isSchool = state.authSession.role === 'school';
    const comps = state.competitions.filter(function (c) { return targetCompId === 'all' || c.id === targetCompId; });
    const sheets = [];
    comps.forEach(function (comp) {
      const levels = targetLevel === 'ทั้งหมด' ? comp.levels : comp.levels.filter(function (l) { return l === targetLevel; });
      levels.forEach(function (lvl) {
        const regs = state.registrations.filter(function (r) {
          if (r.competitionId !== comp.id || r.level !== lvl) return false;
          if (isSchool) return r.schoolId === state.authSession.schoolId;
          return state.selectedSchoolFilter === 'all' || r.schoolId === state.selectedSchoolFilter;
        });
        if (regs.length === 0) return;
        const sched = state.schedules[comp.id + '__' + lvl] || { venue: 'กำหนดในวันงาน', timeRange: '-' };
        const rows = regs.map(function (r, idx) {
          const sch = getSchool(r.schoolId);
          const stText = (r.students || []).map(function (s, i) { return (i + 1) + '. ' + s.name; }).join('<br/>');
          const coText = (r.coaches || []).map(function (c, i) { return (i + 1) + '. ' + (typeof c === 'string' ? c : c.name); }).join('<br/>');
          const qrDataUrl = P.getTeamQrDataUrl ? P.getTeamQrDataUrl(r.id, 140) : '';
          return '<tr><td style="padding:7px;border:1px solid #cbd5e1;text-align:center;">' + (idx + 1) + '</td><td style="padding:7px;border:1px solid #cbd5e1;font-weight:700;">' + esc(sch ? sch.name : '-') + '</td><td style="padding:7px;border:1px solid #cbd5e1;">' + stText + '</td><td style="padding:7px;border:1px solid #cbd5e1;">' + coText + '</td><td style="padding:6px;border:1px solid #cbd5e1;text-align:center;width:60px;">' + (qrDataUrl ? '<img src="' + qrDataUrl + '" alt="QR" style="display:block;width:46px;height:46px;margin:0 auto;" />' : '-') + '</td></tr>';
        }).join('');
        sheets.push('<div class="page-break" style="width:210mm;min-height:297mm;background:#fff;padding:24px;border:1px solid #e2e8f0;"><div style="text-align:center;border-bottom:2px solid #f59e0b;padding-bottom:10px;margin-bottom:14px;"><h2 style="margin:0;color:#78350f;">รายละเอียดรายชื่อผู้เข้าแข่งขันตามกิจกรรม</h2><div style="font-size:15px;font-weight:700;margin-top:4px;">' + esc(comp.name) + ' — ' + esc(lvl) + '</div><div style="font-size:12.5px;color:#475569;margin-top:4px;">สถานที่: ' + esc(sched.venue) + ' | เวลา: ' + esc(sched.timeRange) + '</div></div><table style="width:100%;border-collapse:collapse;font-size:12.5px;"><thead><tr style="background:#fef3c7;color:#78350f;"><th style="padding:8px;border:1px solid #cbd5e1;">ที่</th><th style="padding:8px;border:1px solid #cbd5e1;">โรงเรียน</th><th style="padding:8px;border:1px solid #cbd5e1;">ผู้เข้าแข่งขัน</th><th style="padding:8px;border:1px solid #cbd5e1;">ครูผู้ฝึกสอน</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:center;">QR เช็กอิน</th></tr></thead><tbody>' + rows + '</tbody></table></div>');
      });
    });
    if (sheets.length === 0) { showToast('ไม่พบรายการแข่งขันตามเงื่อนไขที่เลือก', 'error'); return; }
    openPreview('รายละเอียดรายชื่อตามกิจกรรม', sheets.join(''), 'A4 portrait');
  }

  function printAdminSheet(mode, targetCompId, targetLevel) {
    const comps = state.competitions.filter(function (c) { return targetCompId === 'all' || c.id === targetCompId; });
    const sheets = [];
    const useWide = mode === 'score' || mode === 'combined-judge';
    comps.forEach(function (comp) {
      const levels = targetLevel === 'ทั้งหมด' ? comp.levels : comp.levels.filter(function (l) { return l === targetLevel; });
      const isTwoRound = isTwoRoundComp(comp.id);
      const hideCompetitorNames = comp.id === 'comp-10';
      levels.forEach(function (lvl) {
        const rawRegs = state.registrations.filter(function (r) { return r.competitionId === comp.id && String(r.level || '').trim() === lvl.trim(); });
        const orderSorted = sortRegsByCompetitionOrder(rawRegs, comp.id, lvl, 'qualifying');
        const regs = orderSorted.orderedRegs;
        const drawRecord = orderSorted.drawRecord;
        const drawnPosMap = orderSorted.drawnPositionByRegId;
        const drawNoteHtml = drawRecord
          ? (' | <strong style="color:#0369a1;">เรียงตามลำดับจับสลาก (ครั้งที่ ' + esc(drawRecord.drawCount) + ' โดย ' + esc(drawRecord.drawnByName || 'ประธานกรรมการตัดสิน') + ')</strong>')
          : '';
        if (regs.length === 0 && mode !== 'combined-judge') return;
        const sched = state.schedules[comp.id + '__' + lvl] || { venue: '-', timeRange: '08.30 น. เป็นต้นไป' };
        if (mode === 'register') {
          const rows = regs.map(function (r, idx) {
            const sch = getSchool(r.schoolId);
            const drawnPos = drawnPosMap[r.id];
            const stText = (r.students || []).map(function (s, i) { return (i + 1) + '. ' + esc(s.name); }).join('<br/>');
            const coText = (r.coaches || []).map(function (c, i) { return (i + 1) + '. ' + esc(typeof c === 'string' ? c : c.name); }).join('<br/>');
            const qrDataUrl = P.getTeamQrDataUrl ? P.getTeamQrDataUrl(r.id, 130) : '';
            return '<tr><td style="padding:8px;border:1px solid #cbd5e1;text-align:center;">' + (drawnPos ? ('<strong>' + drawnPos + '</strong><div style="font-size:9px;color:#0369a1;">(สลาก)</div>') : (idx + 1)) + '</td><td style="padding:8px;border:1px solid #cbd5e1;">' + esc(sch ? sch.name : '-') + '</td><td style="padding:8px;border:1px solid #cbd5e1;">' + stText + '</td><td style="padding:8px;border:1px solid #cbd5e1;">' + coText + '</td><td style="padding:6px;border:1px solid #cbd5e1;text-align:center;width:58px;">' + (qrDataUrl ? '<img src="' + qrDataUrl + '" alt="QR" style="display:block;width:42px;height:42px;margin:0 auto;" />' : '') + '</td><td style="padding:8px;border:1px solid #cbd5e1;width:84px;"></td></tr>';
          }).join('');
          sheets.push('<div class="page-break" style="width:210mm;min-height:297mm;background:#fff;padding:24px;"><div style="text-align:center;border-bottom:2px solid #059669;padding-bottom:10px;margin-bottom:14px;"><h2 style="margin:0;">แบบลงทะเบียนผู้เข้าแข่งขัน (ใบเซ็นชื่อ)</h2><div style="font-size:14px;font-weight:700;">' + esc(comp.name) + ' • ' + esc(lvl) + '</div><div style="font-size:12px;color:#475569;">สถานที่: ' + esc(sched.venue) + ' | เวลา: ' + esc(sched.timeRange) + drawNoteHtml + '</div></div><table style="width:100%;border-collapse:collapse;font-size:12.5px;"><thead><tr style="background:#d1fae5;"><th style="padding:8px;border:1px solid #cbd5e1;text-align:center;">' + (drawRecord ? 'ลำดับแข่งขัน' : 'ที่') + '</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:left;">โรงเรียน</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:left;">รายชื่อผู้เข้าแข่งขัน</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:left;">ครูผู้ฝึกสอน</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:center;">QR เช็กอิน</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:center;">ลงลายมือชื่อ</th></tr></thead><tbody>' + rows + '</tbody></table></div>');
        } else if (mode === 'combined-judge') {
          const levelJudges = state.judges.filter(function (j) {
            return isSameJudgePanelComp(j.competitionId, comp.id) && String(j.level || '').trim() === lvl.trim();
          });
          const isDharmaQuiz = comp.id === 'comp-7';
          const scoreJudges = levelJudges;
          if (regs.length === 0 && levelJudges.length === 0) return;
          const rankedList = buildCompetitionRankedList(comp.id, lvl);
          const rankByRegId = {};
          rankedList.forEach(function (e) { rankByRegId[e.reg.id] = e; });
          const judgeColsHtml = scoreJudges.length > 0
            ? scoreJudges.map(function (j, jIdx) {
                return '<th style="padding:6px 4px;border:1px solid #94a3b8;min-width:24mm;text-align:center;font-size:10.5px;">' + (isDharmaQuiz ? 'ประธานกรรมการตัดสิน' : ('กรรมการ ' + (jIdx + 1))) + '<br/><span style="font-weight:500;font-size:9.5px;">' + esc(j.name) + '</span></th>';
              }).join('')
            : '<th style="padding:6px 4px;border:1px solid #94a3b8;min-width:28mm;text-align:center;">' + (isDharmaQuiz ? 'ยังไม่มีประธานกรรมการตัดสิน' : 'ยังไม่มีรายชื่อกรรมการ') + '</th>';
          const rowsHtml = regs.map(function (r, idx) {
            const sch = getSchool(r.schoolId);
            const drawnPos = drawnPosMap[r.id];
            const isAbsent = Boolean(state.absentRegs[r.id]);
            const rankedEntry = rankByRegId[r.id];
            const rInfo = rankedEntry ? rankedEntry.roundInfo : null;
            const studentList = (r.students || []).map(function (s) { return esc(s.name); }).join('<br/>');
            const judgeCells = scoreJudges.length > 0
              ? scoreJudges.map(function (j) {
                  if (isAbsent) return '<td style="padding:6px 4px;border:1px solid #94a3b8;text-align:center;color:#be123c;font-size:10px;">ไม่เข้าร่วม</td>';
                  if ((state.recusedJudges[r.id] && state.recusedJudges[r.id][j.id]) || isJudgeOwnSchoolRestricted(j, r)) {
                    return '<td style="padding:6px 4px;border:1px solid #94a3b8;text-align:center;background:#fffbeb;color:#b45309;font-size:9.5px;font-weight:700;">จำกัดสิทธิ์<br/>(โรงเรียนตน)</td>';
                  }
                  if (isTwoRound) {
                    const rs = state.roundScores[r.id] || {};
                    const hasRoundStore = Boolean(state.roundScores[r.id]);
                    const qScore = (rs.qualifying && rs.qualifying[j.id] !== undefined) ? rs.qualifying[j.id] : (!hasRoundStore && state.scores[r.id] ? state.scores[r.id][j.id] : undefined);
                    const fScore = rs.final ? rs.final[j.id] : undefined;
                    const parts = [];
                    if (typeof qScore === 'number') parts.push('ค:' + qScore.toFixed(0));
                    if (typeof fScore === 'number') parts.push('ต:' + fScore.toFixed(0));
                    return '<td style="padding:6px 4px;border:1px solid #94a3b8;text-align:center;font-weight:600;font-size:10.5px;">' + (parts.length > 0 ? parts.join(' / ') : '-') + '</td>';
                  }
                  const sc = state.scores[r.id] ? state.scores[r.id][j.id] : undefined;
                  return '<td style="padding:6px 4px;border:1px solid #94a3b8;text-align:center;font-weight:600;">' + (typeof sc === 'number' ? sc.toFixed(2) : '-') + '</td>';
                }).join('')
              : '<td style="padding:6px 4px;border:1px solid #94a3b8;text-align:center;">-</td>';
            const avgCell = isAbsent
              ? '<span style="color:#be123c;font-size:10px;">ไม่เข้าร่วม</span>'
              : (rankedEntry && rankedEntry.hasScore
                ? rankedEntry.score.toFixed(2) + (isTwoRound && rInfo && rInfo.activeRoundLabel ? '<div style="font-size:9px;color:#0369a1;">(' + esc(rInfo.activeRoundLabel) + ')</div>' : '')
                : '-');
            const awardText = isAbsent
              ? 'ไม่เข้าร่วม'
              : (rankedEntry && rankedEntry.hasScore && rankedEntry.rankNum
                ? getRankAwardLabel(rankedEntry.rankNum, false, true, 'อันดับ')
                : '-');
            return '<tr style="background:' + (idx % 2 === 0 ? '#ffffff' : '#f8fafc') + ';">' +
              '<td style="padding:6px 4px;border:1px solid #94a3b8;text-align:center;font-weight:700;">' + (drawnPos ? (drawnPos + '<div style="font-size:8.5px;color:#0369a1;">สลาก</div>') : (idx + 1)) + '</td>' +
              '<td style="padding:6px 6px;border:1px solid #94a3b8;font-weight:600;">' + esc(sch ? sch.name : '-') + '</td>' +
              (hideCompetitorNames ? '' : '<td style="padding:6px 6px;border:1px solid #94a3b8;font-size:11px;">' + (studentList || '-') + '</td>') +
              judgeCells +
              '<td style="padding:6px 4px;border:1px solid #94a3b8;text-align:center;font-weight:800;color:#065f46;">' + avgCell + '</td>' +
              '<td style="padding:6px 4px;border:1px solid #94a3b8;text-align:center;font-size:10.5px;font-weight:700;">' + esc(awardText) + '</td>' +
            '</tr>';
          }).join('');
          const signBlocks = levelJudges.length > 0
            ? levelJudges.map(function (j) {
                return '<div style="text-align:center;width:31%;margin-bottom:10px;">' +
                  '<div>ลงชื่อ................................................</div>' +
                  '<div style="margin-top:3px;font-weight:700;">(' + esc(j.name) + ')</div>' +
                  '<div style="font-size:10.5px;color:#334155;">' + esc(j.position || 'กรรมการตัดสิน') + '</div>' +
                '</div>';
              }).join('')
            : '<div style="text-align:center;width:45%;"><div>ลงชื่อ................................................ประธานกรรมการ</div><div style="margin-top:4px;">(................................................)</div></div>';
          sheets.push(
            '<div class="page-break" style="width:297mm;min-height:210mm;background:#fff;padding:16px 20px;border:1px solid #e2e8f0;display:flex;flex-direction:column;justify-content:space-between;">' +
              '<div>' +
                '<div style="text-align:center;border-bottom:2px solid #0f766e;padding-bottom:8px;margin-bottom:10px;">' +
                  '<div style="font-size:16px;font-weight:700;color:#115e59;">ใบลงคะแนนรวมของคณะกรรมการตัดสินทั้งหมด</div>' +
                  '<div style="font-size:13px;font-weight:700;margin-top:2px;">' + esc(state.eventMeta.titleTh || '') + '</div>' +
                  '<div style="font-size:12px;color:#334155;margin-top:2px;">กิจกรรม: <strong>' + esc(comp.name) + '</strong> (' + esc(comp.type) + ') • ระดับ: <strong>' + esc(lvl) + '</strong></div>' +
                  '<div style="font-size:11px;color:#475569;margin-top:2px;">' + esc(state.eventMeta.dateTh || '') + ' • สถานที่: ' + esc(sched.venue) + ' • เวลา: ' + esc(sched.timeRange) + drawNoteHtml + '</div>' +
                '</div>' +
                '<table style="width:100%;border-collapse:collapse;font-size:11px;">' +
                  '<thead><tr style="background:#ccfbf1;color:#134e4a;">' +
                    '<th style="padding:6px 4px;border:1px solid #94a3b8;width:9mm;">' + (drawRecord ? 'ลำดับ' : 'ที่') + '</th>' +
                    '<th style="padding:6px 6px;border:1px solid #94a3b8;">โรงเรียน</th>' +
                    (hideCompetitorNames ? '' : '<th style="padding:6px 6px;border:1px solid #94a3b8;">ผู้เข้าแข่งขัน</th>') +
                    judgeColsHtml +
                    '<th style="padding:6px 4px;border:1px solid #94a3b8;width:22mm;text-align:center;">' + (isDharmaQuiz ? 'คะแนนรวม<br/>(ไม่ต้องเฉลี่ย)' : 'คะแนนเฉลี่ย<br/>(เต็ม ๑๐๐)') + '</th>' +
                    '<th style="padding:6px 4px;border:1px solid #94a3b8;width:28mm;text-align:center;">อันดับ / ผล</th>' +
                  '</tr></thead>' +
                  '<tbody>' + (rowsHtml || '<tr><td colspan="' + (Math.max(1, scoreJudges.length) + (hideCompetitorNames ? 4 : 5)) + '" style="padding:18px;border:1px solid #94a3b8;text-align:center;color:#64748b;">ยังไม่มีผู้สมัครในระดับชั้นนี้</td></tr>') + '</tbody>' +
                '</table>' +
              '</div>' +
              '<div style="margin-top:14px;border-top:1px dashed #cbd5e1;padding-top:10px;"><div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;font-size:11.5px;">' + signBlocks + '</div></div>' +
            '</div>'
          );
        } else {
          const crit = getCriteria(comp.id);
          const critHeads = crit.map(function (c) { return '<th style="padding:6px;border:1px solid #cbd5e1;font-size:11px;">' + esc(c.label) + '<br/>(' + esc(c.max) + ')</th>'; }).join('');
          const rows = regs.map(function (r, idx) {
            const sch = getSchool(r.schoolId);
            const drawnPos = drawnPosMap[r.id];
            const stText = (r.students || []).map(function (s) { return s.name; }).join(', ');
            const emptyCells = crit.map(function () { return '<td style="border:1px solid #cbd5e1;"></td>'; }).join('');
            return '<tr><td style="padding:7px;border:1px solid #cbd5e1;text-align:center;">' + (drawnPos ? ('<strong>' + drawnPos + '</strong><div style="font-size:9px;color:#0369a1;">(สลาก)</div>') : (idx + 1)) + '</td><td style="padding:7px;border:1px solid #cbd5e1;">' + esc(sch ? sch.name : '-') + '</td>' + (hideCompetitorNames ? '' : '<td style="padding:7px;border:1px solid #cbd5e1;">' + esc(stText) + '</td>') + emptyCells + '<td style="border:1px solid #cbd5e1;"></td></tr>';
          }).join('');
          sheets.push('<div class="page-break" style="width:297mm;min-height:210mm;background:#fff;padding:20px;"><div style="text-align:center;border-bottom:2px solid #f59e0b;padding-bottom:8px;margin-bottom:12px;"><h2 style="margin:0;">ใบบันทึกคะแนนกรรมการตัดสิน</h2><div style="font-size:14px;font-weight:700;">' + esc(comp.name) + ' • ' + esc(lvl) + '</div>' + (drawRecord ? '<div style="font-size:11.5px;color:#0369a1;font-weight:700;margin-top:3px;">เรียงลำดับตามผลจับสลากของประธานกรรมการตัดสิน (ครั้งที่ ' + esc(drawRecord.drawCount) + ')</div>' : '') + '</div><table style="width:100%;border-collapse:collapse;font-size:12px;"><thead><tr style="background:#fef3c7;"><th style="padding:7px;border:1px solid #cbd5e1;text-align:center;">' + (drawRecord ? 'ลำดับแข่งขัน' : 'ที่') + '</th><th style="padding:7px;border:1px solid #cbd5e1;text-align:left;">โรงเรียน</th>' + (hideCompetitorNames ? '' : '<th style="padding:7px;border:1px solid #cbd5e1;text-align:left;">ผู้เข้าแข่งขัน</th>') + critHeads + '<th style="padding:7px;border:1px solid #cbd5e1;text-align:center;">รวม (100)</th></tr></thead><tbody>' + rows + '</tbody></table></div>');
        }
      });
    });
    if (sheets.length === 0) { showToast('ไม่พบข้อมูลสำหรับพิมพ์เอกสาร', 'error'); return; }
    const docTitle = mode === 'register'
      ? 'ใบลงทะเบียนผู้เข้าแข่งขัน'
      : mode === 'combined-judge'
      ? 'ใบลงคะแนนรวมของคณะกรรมการตัดสินทั้งหมด'
      : 'ใบบันทึกคะแนนกรรมการ';
    openPreview(docTitle, sheets.join(''), useWide ? 'A4 landscape' : 'A4 portrait');
  }

  function printCompetitionOrderSheet(targetCompId, targetLevel, round) {
    const comp = getComp(targetCompId);
    if (!comp || !isDrawEligibleCompetition(comp.id)) return;
    const activeRound = round === 'final' ? 'final' : 'qualifying';
    const orderKey = getCompetitionOrderKey(comp.id, targetLevel, activeRound);
    const drawRecord = (state.competitionOrders && state.competitionOrders[orderKey]) || null;
    if (!drawRecord || !Array.isArray(drawRecord.order) || drawRecord.order.length === 0) {
      showToast('ยังไม่มีผลการจับสลากลำดับทีมแข่งขันในระดับชั้นนี้', 'error');
      return;
    }
    const lvlTrim = String(targetLevel || '').trim();
    const rawLevelRegs = state.registrations.filter(function (r) {
      return r.competitionId === comp.id && String(r.level || '').trim() === lvlTrim;
    });
    const regById = {};
    rawLevelRegs.forEach(function (r) { regById[r.id] = r; });
    const drawnRegs = drawRecord.order
      .map(function (id) { return regById[id]; })
      .filter(function (r) { return Boolean(r) && !state.absentRegs[r.id]; });
    const sched = state.schedules[comp.id + '__' + targetLevel] || { venue: '-', timeRange: '08.30 น. เป็นต้นไป' };
    const isTwoRound = isTwoRoundComp(comp.id);
    const finalistLimit = isTwoRound ? getFinalistLimit(comp.id, targetLevel) : 10;
    const roundTitle = isTwoRound ? (activeRound === 'final' ? 'รอบตัดสิน (1–' + finalistLimit + ')' : 'รอบคัดเลือก') : '';
    let drawnDateText = drawRecord.drawnAt || '-';
    try {
      if (drawRecord.drawnAt) {
        drawnDateText = new Date(drawRecord.drawnAt).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
      }
    } catch (_e) {}

    const rowsHtml = drawnRegs.map(function (reg, idx) {
      const sch = getSchool(reg.schoolId);
      const studentLines = (reg.students || []).map(function (st, sIdx) {
        return (reg.students.length > 1 ? ((sIdx + 1) + '. ') : '') + esc(st.name);
      }).join('<br/>') || '-';
      const songText = comp.requiresSongs
        ? '<div style="font-size:11px;color:#0369a1;margin-top:3px;">เพลง: ' + esc(activeRound === 'final' ? (reg.finalSong || '-') : (reg.qualifyingSong || '-')) + '</div>'
        : '';
      const isCheckedIn = isRegCheckedIn(reg.id);
      return '<tr style="background:' + (idx % 2 === 0 ? '#ffffff' : '#f8fafc') + ';">' +
        '<td style="padding:9px 6px;border:1px solid #94a3b8;text-align:center;font-weight:800;font-size:14px;color:#1e293b;width:20mm;">ลำดับที่ ' + (idx + 1) + '</td>' +
        '<td style="padding:8px 10px;border:1px solid #94a3b8;font-weight:700;">' + esc(sch ? sch.name : '-') + '</td>' +
        '<td style="padding:8px 10px;border:1px solid #94a3b8;">' + studentLines + songText + '</td>' +
        '<td style="padding:8px 6px;border:1px solid #94a3b8;text-align:center;width:28mm;font-size:11px;">' +
          (isCheckedIn ? '<span style="color:#047857;font-weight:700;">รายงานตัวแล้ว</span>' : '<span style="color:#64748b;">รอรายงานตัว</span>') +
        '</td>' +
        '<td style="padding:8px 6px;border:1px solid #94a3b8;width:28mm;"></td>' +
      '</tr>';
    }).join('');

    const htmlSection =
      '<div class="page-break" style="width:210mm;min-height:297mm;background:#fff;padding:20px 24px;border:1px solid #e2e8f0;display:flex;flex-direction:column;justify-content:space-between;">' +
        '<div>' +
          '<div style="text-align:center;border-bottom:2px solid #0284c7;padding-bottom:10px;margin-bottom:14px;">' +
            '<div style="font-size:17px;font-weight:800;color:#0369a1;">ใบลำดับการแข่งขัน (ผลการจับสลากสุ่มลำดับทีม)</div>' +
            '<div style="font-size:14px;font-weight:700;margin-top:3px;">' + esc(state.eventMeta.titleTh || '') + '</div>' +
            '<div style="font-size:13px;color:#334155;margin-top:4px;">กิจกรรม: <strong>' + esc(comp.name) + '</strong> (' + esc(comp.type) + ') • ระดับ: <strong>' + esc(targetLevel) + '</strong>' + (roundTitle ? (' • <strong>' + esc(roundTitle) + '</strong>') : '') + '</div>' +
            '<div style="font-size:11.5px;color:#475569;margin-top:3px;">' + esc(state.eventMeta.dateTh || '') + ' • สถานที่: ' + esc(sched.venue) + ' • เวลา: ' + esc(sched.timeRange) + '</div>' +
            '<div style="font-size:11.5px;color:#0f172a;background:#e0f2fe;border:1px solid #bae6fd;border-radius:6px;padding:5px 10px;margin-top:8px;display:inline-block;">' +
              'ผู้กดสุ่มจับสลากต่อหน้าผู้เข้าแข่งขัน: <strong>' + esc(drawRecord.drawnByName || 'ประธานกรรมการตัดสิน') + '</strong> (ประธานกรรมการตัดสิน) • ครั้งที่ ' + esc(drawRecord.drawCount) + ' • เมื่อ ' + esc(drawnDateText) + ' • จำนวน ' + drawnRegs.length + ' ทีม' +
            '</div>' +
          '</div>' +
          '<table style="width:100%;border-collapse:collapse;font-size:12.5px;">' +
            '<thead><tr style="background:#e0f2fe;color:#0c4a6e;">' +
              '<th style="padding:8px 6px;border:1px solid #94a3b8;width:22mm;text-align:center;">ลำดับแข่งขัน</th>' +
              '<th style="padding:8px 10px;border:1px solid #94a3b8;text-align:left;">โรงเรียน / สถานศึกษา</th>' +
              '<th style="padding:8px 10px;border:1px solid #94a3b8;text-align:left;">รายชื่อผู้เข้าแข่งขัน</th>' +
              '<th style="padding:8px 6px;border:1px solid #94a3b8;width:28mm;text-align:center;">สถานะรายงานตัว</th>' +
              '<th style="padding:8px 6px;border:1px solid #94a3b8;width:28mm;text-align:center;">หมายเหตุ</th>' +
            '</tr></thead>' +
            '<tbody>' + (rowsHtml || '<tr><td colspan="5" style="padding:18px;border:1px solid #94a3b8;text-align:center;color:#64748b;">ไม่พบข้อมูลลำดับทีมแข่งขัน</td></tr>') + '</tbody>' +
          '</table>' +
        '</div>' +
        '<div style="margin-top:18px;border-top:1px dashed #cbd5e1;padding-top:12px;display:flex;justify-content:flex-end;font-size:12px;">' +
          '<div style="text-align:center;width:68mm;">' +
            '<div>ลงชื่อ......................................................</div>' +
            '<div style="margin-top:4px;font-weight:700;">(' + esc(drawRecord.drawnByName || '......................................................') + ')</div>' +
            '<div style="font-size:11px;color:#475569;">ประธานกรรมการตัดสิน (ผู้ดำเนินการจับสลาก)</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    openPreview(
      'ใบลำดับการแข่งขัน - ' + comp.name + ' (' + targetLevel + (roundTitle ? ' - ' + roundTitle : '') + ')',
      htmlSection,
      'A4 portrait'
    );
  }

  // ---------------- Layout Chrome & Navigation ----------------
  let prevAdminPendingKeys = null;
  let prevApprovedResultMap = null;
  let prevChairmanTieSig = null;

  function getChairmanTop5TieSummary() {
    if (!state.authSession || state.authSession.role !== 'judge') {
      return { hasTop5Tie: false, groups: [], tiedByRegId: {}, signature: '' };
    }
    const jdg = getCurrentJudge();
    if (!jdg || !isChairmanJudgePosition(jdg.position)) {
      return { hasTop5Tie: false, groups: [], tiedByRegId: {}, signature: '' };
    }
    const ranked = buildCompetitionRankedList(getEffectiveJudgeCompId(jdg), jdg.level);
    return detectTop5Ties(ranked);
  }

  function checkChairmanTop5TieNotification() {
    const jdg = state.authSession && state.authSession.role === 'judge' ? getCurrentJudge() : null;
    if (!jdg || !isChairmanJudgePosition(jdg.position)) {
      prevChairmanTieSig = null;
      return;
    }
    const tieCheck = getChairmanTop5TieSummary();
    if (!tieCheck.hasTop5Tie) {
      prevChairmanTieSig = '';
      return;
    }
    if (prevChairmanTieSig !== tieCheck.signature) {
      prevChairmanTieSig = tieCheck.signature;
      const scoresList = tieCheck.groups.map(function (g) { return g.scoreText; }).join(', ');
      showToast(
        'แจ้งเตือนประธานกรรมการตัดสิน: พบคะแนนลำดับที่ 1–5 เท่ากัน (' + scoresList + ') กรุณาจัดลำดับ 1–5 โดยคะแนนไม่เท่ากัน และระบุหมายเหตุการตัดสิน',
        'error'
      );
    }
  }

  async function saveTieBreakNote(regId, noteValue) {
    const val = String(noteValue !== undefined ? noteValue : (state.tieNoteDrafts[regId] !== undefined ? state.tieNoteDrafts[regId] : (state.tieBreakNotes[regId] || ''))).trim();
    state.savingTieNoteId = regId;
    try {
      const res = await apiCall('save_tie_note', { registrationId: regId, note: val });
      delete state.tieNoteDrafts[regId];
      showToast(res.message || (val ? 'บันทึกหมายเหตุการตัดสินเรียบร้อยแล้ว' : 'ลบหมายเหตุการตัดสินเรียบร้อยแล้ว'));
      renderAll();
    } catch (err) {
      showToast(err.message || 'ไม่สามารถบันทึกหมายเหตุการตัดสินได้', 'error');
    } finally {
      state.savingTieNoteId = null;
    }
  }

  function getAdminJudgeNotificationSummary() {
    const pendingItems = [];
    let totalCategories = 0;
    let approvedCategories = 0;
    let activeWithTeams = 0;
    let completedOrApprovedWithTeams = 0;

    state.competitions.forEach(function (comp) {
      (comp.levels || []).forEach(function (lvl) {
        totalCategories += 1;
        const normalizedLvl = String(lvl || '').trim();
        const metaKey = comp.id + '__' + normalizedLvl;
        const meta = state.evalMeta[metaKey] || state.evalMeta[comp.id + '__' + lvl] || { status: 'pending', approved: false };
        const isApproved = Boolean(meta.approved);
        const isJudgeCompleted = Boolean(meta.judgeCompleted);
        const totalTeams = state.registrations.filter(function (r) {
          return r.competitionId === comp.id && String(r.level || '').trim() === normalizedLvl;
        }).length;

        if (totalTeams > 0) {
          activeWithTeams += 1;
          if (isApproved || isJudgeCompleted) {
            completedOrApprovedWithTeams += 1;
          }
        }
        if (isApproved) {
          approvedCategories += 1;
        } else if (isJudgeCompleted) {
          pendingItems.push({
            metaKey: metaKey,
            comp: comp,
            level: lvl,
            judgeCompletedAt: meta.judgeCompletedAt || '',
            judgeCompletedBy: meta.judgeCompletedBy || '',
            totalTeams: totalTeams,
          });
        }
      });
    });

    pendingItems.sort(function (a, b) {
      const ta = a.judgeCompletedAt ? (Date.parse(a.judgeCompletedAt) || 0) : 0;
      const tb = b.judgeCompletedAt ? (Date.parse(b.judgeCompletedAt) || 0) : 0;
      return tb - ta;
    });

    return {
      pendingItems: pendingItems,
      totalCategories: totalCategories,
      approvedCategories: approvedCategories,
      allActiveCompleted: activeWithTeams > 0 && completedOrApprovedWithTeams >= activeWithTeams,
    };
  }

  function formatAdminNotifTime(iso) {
    if (!iso) return '';
    const ms = Date.parse(iso);
    if (!isFinite(ms)) return '';
    try {
      return new Date(ms).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch (_e) {
      return '';
    }
  }

  function checkAdminNewCompletedNotifications() {
    if (!state.authSession || state.authSession.role !== 'admin') {
      prevAdminPendingKeys = null;
      return;
    }
    const summary = getAdminJudgeNotificationSummary();
    const currentKeys = new Set(summary.pendingItems.map(function (i) { return i.metaKey; }));
    if (prevAdminPendingKeys === null) {
      prevAdminPendingKeys = currentKeys;
      return;
    }
    const newlyAdded = summary.pendingItems.filter(function (i) { return !prevAdminPendingKeys.has(i.metaKey); });
    prevAdminPendingKeys = currentKeys;
    if (newlyAdded.length > 0) {
      const first = newlyAdded[0];
      showToast(
        '🔔 แจ้งเตือน: ประธานกรรมการแจ้งการตัดสินเสร็จสมบูรณ์แล้ว — ' +
        first.comp.name + ' (' + first.level + ')' +
        (newlyAdded.length > 1 ? ' และอีก ' + (newlyAdded.length - 1) + ' รายการ' : '')
      );
    }
  }

  function getPhpSeenApprovedStorageKey() {
    if (!state.authSession) return '';
    if (state.authSession.role === 'school') {
      return 'mb_seen_approved_results_school_' + (state.authSession.schoolId || state.authSession.userId || 'default');
    }
    if (state.authSession.role === 'manager') {
      return 'mb_seen_approved_results_manager_' + (state.authSession.userId || 'default');
    }
    return '';
  }

  function loadPhpSeenApprovedMap() {
    const key = getPhpSeenApprovedStorageKey();
    if (!key) return {};
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch (_e) {}
    return {};
  }

  function persistPhpSeenApprovedMap(nextMap) {
    const key = getPhpSeenApprovedStorageKey();
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(nextMap));
    } catch (_e) {}
  }

  function getApprovedResultNotificationSummary() {
    const items = [];
    let totalCategories = 0;
    const isSchool = Boolean(state.authSession && state.authSession.role === 'school' && state.authSession.schoolId);
    const seenMap = loadPhpSeenApprovedMap();
    const rankedLookup = isSchool ? buildRankedEntryLookup() : {};

    state.competitions.forEach(function (comp) {
      (comp.levels || []).forEach(function (lvl) {
        totalCategories += 1;
        const normalizedLvl = String(lvl || '').trim();
        const metaKey = comp.id + '__' + normalizedLvl;
        const meta = state.evalMeta[metaKey] || state.evalMeta[comp.id + '__' + lvl] || { status: 'pending', approved: false };
        if (!meta.approved) return;

        const levelRegs = state.registrations.filter(function (r) {
          return r.competitionId === comp.id && String(r.level || '').trim() === normalizedLvl;
        });
        const stamp = meta.approvedAt || 'approved';
        const isUnread = seenMap[metaKey] !== stamp;

        let mySchoolParticipated = false;
        let mySchoolSummaryLabel = '';
        if (isSchool) {
          const myRegs = levelRegs.filter(function (r) { return r.schoolId === state.authSession.schoolId; });
          if (myRegs.length > 0) {
            mySchoolParticipated = true;
            const summaries = myRegs.map(function (r) {
              const info = rankedLookup[r.id];
              if (!info || info.isAbsent) return { rank: 999, label: 'ไม่เข้าร่วมแข่งขัน' };
              if (!info.hasScore) return { rank: 998, label: 'เข้าร่วมแข่งขัน' };
              const medal = P.getMedalTier(info.score, true);
              const rankPart = info.rankNum ? ('ลำดับที่ ' + info.rankNum) : '';
              return { rank: info.rankNum || 990, label: rankPart ? (medal.label + ' • ' + rankPart) : medal.label };
            }).sort(function (a, b) { return a.rank - b.rank; });
            mySchoolSummaryLabel = summaries[0] ? summaries[0].label : '';
          }
        }

        items.push({
          metaKey: metaKey,
          comp: comp,
          level: lvl,
          approvedAt: meta.approvedAt || '',
          approvedBy: meta.approvedBy || '',
          stamp: stamp,
          totalTeams: levelRegs.length,
          isUnread: isUnread,
          mySchoolParticipated: mySchoolParticipated,
          mySchoolSummaryLabel: mySchoolSummaryLabel,
        });
      });
    });

    items.sort(function (a, b) {
      const ta = a.approvedAt ? (Date.parse(a.approvedAt) || 0) : 0;
      const tb = b.approvedAt ? (Date.parse(b.approvedAt) || 0) : 0;
      if (tb !== ta) return tb - ta;
      if (a.mySchoolParticipated !== b.mySchoolParticipated) return a.mySchoolParticipated ? -1 : 1;
      return 0;
    });

    return {
      items: items,
      unreadItems: items.filter(function (i) { return i.isUnread; }),
      mineItems: items.filter(function (i) { return i.mySchoolParticipated; }),
      totalCategories: totalCategories,
      approvedCategories: items.length,
    };
  }

  function checkRoleApprovalNotifications() {
    const role = state.authSession && state.authSession.role;
    if (role !== 'school' && role !== 'manager') {
      prevApprovedResultMap = null;
      return;
    }
    const sessionKey = role + '::' + (state.authSession.schoolId || state.authSession.userId || '');
    const summary = getApprovedResultNotificationSummary();
    const curMap = {};
    summary.items.forEach(function (i) { curMap[i.metaKey] = i.stamp; });

    if (!prevApprovedResultMap || prevApprovedResultMap.sessionKey !== sessionKey) {
      prevApprovedResultMap = { sessionKey: sessionKey, map: curMap };
      return;
    }
    const oldMap = prevApprovedResultMap.map;
    const newlyApproved = summary.items.filter(function (i) { return oldMap[i.metaKey] !== i.stamp; });
    prevApprovedResultMap = { sessionKey: sessionKey, map: curMap };
    if (newlyApproved.length > 0) {
      const first = newlyApproved[0];
      showToast(
        '🔔 แจ้งเตือนประกาศผลคะแนน: ' +
        first.comp.name + ' (' + first.level + ')' +
        (newlyApproved.length > 1 ? ' และอีก ' + (newlyApproved.length - 1) + ' รายการ' : '') +
        ' — ผู้ดูแลระบบอนุมัติผลแล้ว'
      );
    }
  }

  function renderTopbarAdminNotif() {
    const wrap = document.getElementById('topbarAdminNotifWrap');
    if (!wrap) return;
    if (state.authSession && state.authSession.role === 'judge') {
      state.adminNotifOpen = false;
      state.resultNotifOpen = false;
      const tieCheck = getChairmanTop5TieSummary();
      if (!tieCheck.hasTop5Tie) {
        wrap.classList.add('hidden');
        wrap.innerHTML = '';
        return;
      }
      wrap.classList.remove('hidden');
      wrap.innerHTML =
        '<button type="button" id="btnTopChairmanTieAlert" class="topbar-notif-btn has-alerts" style="background:#dc2626;color:#fff;border-color:#fde68a;" title="พบคะแนนลำดับที่ 1–5 เท่ากัน กรุณาจัดลำดับและระบุหมายเหตุ">' +
          '<span class="topbar-notif-dot" style="background:#fde047;"></span>' +
          '<span>⚠️</span>' +
          '<span class="topbar-notif-full">คะแนน 1–5 เท่ากัน</span>' +
          '<span class="topbar-notif-short">1–5 เท่ากัน</span>' +
          '<span class="topbar-notif-count" style="background:#fff;color:#b91c1c;">' + tieCheck.groups.length + '</span>' +
        '</button>';
      const tBtn = document.getElementById('btnTopChairmanTieAlert');
      if (tBtn) {
        tBtn.onclick = function () {
          state.judgeScoringSchoolFilter = 'all';
          selectMenu('judge-scoring');
        };
      }
      return;
    }

    if (state.authSession && (state.authSession.role === 'school' || state.authSession.role === 'manager')) {
      state.adminNotifOpen = false;
      wrap.classList.remove('hidden');
      const role = state.authSession.role;
      const summary = getApprovedResultNotificationSummary();
      const unreadCount = summary.unreadItems.length;
      const visibleItems = (role === 'school' && state.resultNotifFilter === 'mine') ? summary.mineItems : summary.items;

      const btnHtml = unreadCount > 0
        ? '<button type="button" id="btnTopResultNotif" class="topbar-notif-btn has-alerts" aria-label="แจ้งเตือนประกาศผลคะแนนที่ผู้ดูแลระบบอนุมัติแล้ว">' +
            '<span class="topbar-notif-dot"></span>' +
            '<span>🔔</span>' +
            '<span class="topbar-notif-full">ประกาศผลแล้ว</span>' +
            '<span class="topbar-notif-short">ผลใหม่</span>' +
            '<span class="topbar-notif-count">' + unreadCount + '</span>' +
            '<span class="topbar-notif-full" style="font-size:11px;">▾</span>' +
          '</button>'
        : '<button type="button" id="btnTopResultNotif" class="topbar-notif-btn" aria-label="แจ้งเตือนประกาศผลคะแนนที่ผู้ดูแลระบบอนุมัติแล้ว">' +
            '<span>🔔</span>' +
            '<span class="topbar-notif-full">แจ้งเตือนผล</span>' +
            '<span class="topbar-notif-count">' + summary.approvedCategories + '</span>' +
          '</button>';

      let dropdownHtml = '';
      if (state.resultNotifOpen) {
        const listHtml = visibleItems.length === 0
          ? '<div style="padding:26px 16px;text-align:center;">' +
              '<div style="width:40px;height:40px;border-radius:999px;background:#f1f5f9;color:#64748b;border:1px solid #cbd5e1;display:flex;align-items:center;justify-content:center;margin:0 auto 8px;font-size:18px;">🏆</div>' +
              '<div style="font-size:12.5px;font-weight:700;color:#334155;">' + (role === 'school' && state.resultNotifFilter === 'mine' ? 'ยังไม่มีรายการที่โรงเรียนของท่านเข้าร่วมที่ประกาศผลแล้ว' : 'ยังไม่มีการประกาศผลคะแนนที่อนุมัติแล้ว') + '</div>' +
              '<div style="font-size:11.5px;color:#64748b;margin-top:4px;">ระบบจะแจ้งเตือนให้อัตโนมัติทันทีเมื่อผู้ดูแลระบบอนุมัติประกาศผล</div>' +
            '</div>'
          : visibleItems.map(function (item) {
              const tStr = formatAdminNotifTime(item.approvedAt);
              return '<div class="topbar-notif-item" style="' + (item.isUnread ? 'background:#fffbeb;' : '') + '">' +
                '<div class="row-between" style="align-items:flex-start;gap:8px;">' +
                  '<div style="min-width:0;">' +
                    '<div style="font-size:13px;font-weight:700;color:#0f172a;line-height:1.35;">' + esc(item.comp.name) + (item.isUnread ? ' <span class="badge badge-rose" style="font-size:10px;padding:1px 6px;">ใหม่</span>' : '') + '</div>' +
                    '<div style="font-size:11.5px;color:#475569;margin-top:2px;"><strong style="color:#047857;">' + esc(item.level) + '</strong> • ' + item.totalTeams + ' ทีม</div>' +
                  '</div>' +
                  '<span class="badge badge-emerald" style="flex-shrink:0;font-size:10.5px;">✓ ประกาศผลแล้ว</span>' +
                '</div>' +
                (item.mySchoolParticipated
                  ? '<div style="display:inline-flex;flex-wrap:wrap;gap:6px;background:#f0f9ff;border:1px solid #bae6fd;color:#075985;border-radius:8px;padding:4px 8px;font-size:11px;font-weight:700;">🏫 โรงเรียนของท่านเข้าร่วม' + (item.mySchoolSummaryLabel ? ' <span style="color:#b45309;">• ' + esc(item.mySchoolSummaryLabel) + '</span>' : '') + '</div>'
                  : '') +
                '<div class="row-between" style="font-size:11px;color:#64748b;">' +
                  '<span>อนุมัติโดย: <strong style="color:#334155;">' + esc(item.approvedBy || 'ผู้ดูแลระบบ') + '</strong></span>' +
                  (tStr ? '<span>' + esc(tStr) + '</span>' : '') +
                '</div>' +
                '<div class="row-wrap" style="gap:6px;padding-top:2px;">' +
                  '<button type="button" class="btn btn-primary btn-xs res-notif-view-btn" data-comp="' + esc(item.comp.id) + '" data-lvl="' + esc(item.level) + '" data-key="' + esc(item.metaKey) + '" data-stamp="' + esc(item.stamp) + '">👁 ดูผลคะแนน</button>' +
                  (item.isUnread ? '<button type="button" class="btn btn-outline btn-xs res-notif-ack-btn" data-key="' + esc(item.metaKey) + '" data-stamp="' + esc(item.stamp) + '">✓ รับทราบ</button>' : '') +
                '</div>' +
              '</div>';
            }).join('');

        const filterTabsHtml = (role === 'school' && summary.items.length > 0)
          ? '<div style="margin-top:8px;display:inline-flex;gap:4px;background:#f1f5f9;padding:3px;border-radius:8px;">' +
              '<button type="button" class="btn btn-xs res-notif-filter ' + (state.resultNotifFilter === 'all' ? 'btn-primary' : 'btn-outline') + '" data-filter="all" style="padding:3px 10px;font-size:11px;">ทั้งหมด (' + summary.items.length + ')</button>' +
              '<button type="button" class="btn btn-xs res-notif-filter ' + (state.resultNotifFilter === 'mine' ? 'btn-primary' : 'btn-outline') + '" data-filter="mine" style="padding:3px 10px;font-size:11px;">ของโรงเรียน (' + summary.mineItems.length + ')</button>' +
            '</div>'
          : '';

        dropdownHtml =
          '<div class="topbar-notif-dropdown" id="topbarResultNotifDropdown">' +
            '<div class="topbar-notif-head' + (unreadCount > 0 ? ' has-alerts' : '') + '">' +
              '<div style="min-width:0;">' +
                '<div style="font-size:13.5px;font-weight:800;color:#0f172a;">🏆 แจ้งเตือนการประกาศผลคะแนน</div>' +
                '<div style="font-size:11.5px;color:#475569;margin-top:2px;line-height:1.4;">' +
                  (summary.approvedCategories > 0
                    ? (unreadCount > 0
                        ? 'ผู้ดูแลระบบอนุมัติประกาศผลใหม่ <strong>' + unreadCount + '</strong> รายการ (รวม ' + summary.approvedCategories + '/' + summary.totalCategories + ' รายการ)'
                        : 'ผู้ดูแลระบบอนุมัติประกาศผลแล้ว ' + summary.approvedCategories + '/' + summary.totalCategories + ' รายการ')
                    : 'ยังไม่มีรายการแข่งขันที่ผู้ดูแลระบบอนุมัติประกาศผลคะแนน') +
                '</div>' +
                filterTabsHtml +
              '</div>' +
              '<button type="button" id="btnCloseResultNotif" class="topbar-notif-close" aria-label="ปิดหน้าต่างแจ้งเตือนผลคะแนน">✕</button>' +
            '</div>' +
            '<div class="topbar-notif-list">' + listHtml + '</div>' +
            '<div class="topbar-notif-foot">' +
              (unreadCount > 0
                ? '<button type="button" id="btnAckAllResultNotif" style="border:none;background:transparent;color:#475569;font-weight:700;font-size:11.5px;cursor:pointer;">✓ รับทราบทั้งหมด</button>'
                : '<span style="color:#64748b;font-weight:600;">ประกาศผล ' + summary.approvedCategories + '/' + summary.totalCategories + ' รายการ</span>') +
              '<button type="button" id="btnGoResultsFromUserNotif" style="border:none;background:transparent;color:#047857;font-weight:800;font-size:12px;cursor:pointer;">ไปหน้าประกาศผลคะแนน ›</button>' +
            '</div>' +
          '</div>';
      }

      wrap.innerHTML = btnHtml + dropdownHtml;

      const rBtn = document.getElementById('btnTopResultNotif');
      if (rBtn) {
        rBtn.onclick = function (e) {
          e.stopPropagation();
          state.resultNotifOpen = !state.resultNotifOpen;
          renderTopbarAdminNotif();
        };
      }
      const rCloseBtn = document.getElementById('btnCloseResultNotif');
      if (rCloseBtn) {
        rCloseBtn.onclick = function (e) {
          e.stopPropagation();
          state.resultNotifOpen = false;
          renderTopbarAdminNotif();
        };
      }
      wrap.querySelectorAll('.res-notif-filter').forEach(function (el) {
        el.onclick = function (e) {
          e.stopPropagation();
          state.resultNotifFilter = el.getAttribute('data-filter') === 'mine' ? 'mine' : 'all';
          renderTopbarAdminNotif();
        };
      });
      wrap.querySelectorAll('.res-notif-ack-btn').forEach(function (el) {
        el.onclick = function (e) {
          e.stopPropagation();
          const k = el.getAttribute('data-key');
          const st = el.getAttribute('data-stamp') || 'approved';
          if (k) {
            const nextMap = Object.assign({}, loadPhpSeenApprovedMap());
            nextMap[k] = st;
            persistPhpSeenApprovedMap(nextMap);
            renderTopbarAdminNotif();
          }
        };
      });
      wrap.querySelectorAll('.res-notif-view-btn').forEach(function (el) {
        el.onclick = function () {
          const compId = el.getAttribute('data-comp');
          const lvl = el.getAttribute('data-lvl');
          const k = el.getAttribute('data-key');
          const st = el.getAttribute('data-stamp') || 'approved';
          if (k) {
            const nextMap = Object.assign({}, loadPhpSeenApprovedMap());
            nextMap[k] = st;
            persistPhpSeenApprovedMap(nextMap);
          }
          state.resultNotifOpen = false;
          selectMenu('results');
          openResultsDetailModal(compId, lvl);
        };
      });
      const ackAllBtn = document.getElementById('btnAckAllResultNotif');
      if (ackAllBtn) {
        ackAllBtn.onclick = function (e) {
          e.stopPropagation();
          const nextMap = Object.assign({}, loadPhpSeenApprovedMap());
          summary.items.forEach(function (i) { nextMap[i.metaKey] = i.stamp; });
          persistPhpSeenApprovedMap(nextMap);
          renderTopbarAdminNotif();
        };
      }
      const goUserResBtn = document.getElementById('btnGoResultsFromUserNotif');
      if (goUserResBtn) {
        goUserResBtn.onclick = function () {
          const nextMap = Object.assign({}, loadPhpSeenApprovedMap());
          summary.items.forEach(function (i) { nextMap[i.metaKey] = i.stamp; });
          persistPhpSeenApprovedMap(nextMap);
          state.resultNotifOpen = false;
          state.resultsApprovalFilter = 'approved';
          selectMenu('results');
        };
      }
      return;
    }

    if (!state.authSession || state.authSession.role !== 'admin') {
      state.adminNotifOpen = false;
      state.resultNotifOpen = false;
      wrap.classList.add('hidden');
      wrap.innerHTML = '';
      return;
    }
    state.resultNotifOpen = false;
    wrap.classList.remove('hidden');
    const summary = getAdminJudgeNotificationSummary();
    const pendingCount = summary.pendingItems.length;

    const btnHtml = pendingCount > 0
      ? '<button type="button" id="btnTopAdminNotif" class="topbar-notif-btn has-alerts" aria-label="แจ้งเตือนผลการตัดสินจากประธานกรรมการ">' +
          '<span class="topbar-notif-dot"></span>' +
          '<span>🔔</span>' +
          '<span class="topbar-notif-full">แจ้งตัดสินครบแล้ว</span>' +
          '<span class="topbar-notif-short">ตัดสินครบ</span>' +
          '<span class="topbar-notif-count">' + pendingCount + '</span>' +
          '<span class="topbar-notif-full" style="font-size:11px;">▾</span>' +
        '</button>'
      : '<button type="button" id="btnTopAdminNotif" class="topbar-notif-btn" aria-label="แจ้งเตือนผลการตัดสินจากประธานกรรมการ">' +
          '<span>🔔</span>' +
          '<span class="topbar-notif-full">แจ้งเตือนผล</span>' +
          '<span class="topbar-notif-count">0</span>' +
        '</button>';

    let dropdownHtml = '';
    if (state.adminNotifOpen) {
      const listHtml = pendingCount === 0
        ? '<div style="padding:26px 16px;text-align:center;">' +
            '<div style="width:40px;height:40px;border-radius:999px;background:#ecfdf5;color:#059669;border:1px solid #a7f3d0;display:flex;align-items:center;justify-content:center;margin:0 auto 8px;font-size:18px;">✓</div>' +
            '<div style="font-size:12.5px;font-weight:700;color:#334155;">ไม่มีรายการค้างรออนุมัติจากประธานกรรมการ</div>' +
            '<div style="font-size:11.5px;color:#64748b;margin-top:4px;">อนุมัติประกาศผลแล้ว ' + summary.approvedCategories + ' / ' + summary.totalCategories + ' รายการ</div>' +
          '</div>'
        : summary.pendingItems.map(function (item) {
            const tStr = formatAdminNotifTime(item.judgeCompletedAt);
            const isApproving = state.adminNotifApprovingKey === item.metaKey;
            return '<div class="topbar-notif-item">' +
              '<div class="row-between" style="align-items:flex-start;gap:8px;">' +
                '<div style="min-width:0;">' +
                  '<div style="font-size:13px;font-weight:700;color:#0f172a;line-height:1.35;">' + esc(item.comp.name) + '</div>' +
                  '<div style="font-size:11.5px;color:#475569;margin-top:2px;"><strong style="color:#047857;">' + esc(item.level) + '</strong> • ' + item.totalTeams + ' ทีม</div>' +
                '</div>' +
                '<span class="badge badge-emerald" style="flex-shrink:0;font-size:10.5px;">✓ ตัดสินครบทุกโรงเรียน</span>' +
              '</div>' +
              '<div class="row-between" style="font-size:11px;color:#64748b;">' +
                '<span>แจ้งโดย: <strong style="color:#334155;">' + esc(item.judgeCompletedBy || 'ประธานกรรมการตัดสิน') + '</strong></span>' +
                (tStr ? '<span>' + esc(tStr) + '</span>' : '') +
              '</div>' +
              '<div class="row-wrap" style="gap:6px;padding-top:2px;">' +
                '<button type="button" class="btn btn-outline btn-xs notif-view-btn" data-comp="' + esc(item.comp.id) + '" data-lvl="' + esc(item.level) + '">👁 ดูผลคะแนน</button>' +
                '<button type="button" class="btn btn-primary btn-xs notif-approve-btn" data-key="' + esc(item.metaKey) + '"' + (isApproving ? ' disabled' : '') + '>' + (isApproving ? '⏳ กำลังอนุมัติ...' : '✓ อนุมัติผลทันที') + '</button>' +
              '</div>' +
            '</div>';
          }).join('');

      dropdownHtml =
        '<div class="topbar-notif-dropdown" id="topbarAdminNotifDropdown">' +
          '<div class="topbar-notif-head' + (pendingCount > 0 ? ' has-alerts' : '') + '">' +
            '<div style="min-width:0;">' +
              '<div style="font-size:13.5px;font-weight:800;color:#0f172a;">🔔 แจ้งเตือนจากประธานกรรมการตัดสิน</div>' +
              '<div style="font-size:11.5px;color:#475569;margin-top:2px;line-height:1.4;">' +
                (pendingCount > 0
                  ? 'มี <strong>' + pendingCount + '</strong> รายการ แจ้งการตัดสินเสร็จสมบูรณ์ครบทุกโรงเรียนแล้ว (รออนุมัติผล)'
                  : 'ยังไม่มีรายการใหม่ที่ประธานกรรมการแจ้งตัดสินครบและรออนุมัติ') +
              '</div>' +
              (summary.allActiveCompleted && pendingCount > 0
                ? '<div style="margin-top:6px;"><span class="badge badge-emerald" style="font-size:10.5px;">✓ ครบทุกรายการที่มีผู้สมัครแล้ว</span></div>'
                : '') +
            '</div>' +
            '<button type="button" id="btnCloseAdminNotif" class="topbar-notif-close" aria-label="ปิดหน้าต่างแจ้งเตือน">✕</button>' +
          '</div>' +
          '<div class="topbar-notif-list">' + listHtml + '</div>' +
          '<div class="topbar-notif-foot">' +
            '<span style="color:#64748b;font-weight:600;">อนุมัติแล้ว ' + summary.approvedCategories + '/' + summary.totalCategories + ' รายการ</span>' +
            '<button type="button" id="btnGoResultsFromNotif" style="border:none;background:transparent;color:#047857;font-weight:800;font-size:12px;cursor:pointer;">ไปหน้าประกาศผลคะแนน ›</button>' +
          '</div>' +
        '</div>';
    }

    wrap.innerHTML = btnHtml + dropdownHtml;

    const btn = document.getElementById('btnTopAdminNotif');
    if (btn) {
      btn.onclick = function (e) {
        e.stopPropagation();
        state.adminNotifOpen = !state.adminNotifOpen;
        renderTopbarAdminNotif();
      };
    }
    const closeBtn = document.getElementById('btnCloseAdminNotif');
    if (closeBtn) {
      closeBtn.onclick = function (e) {
        e.stopPropagation();
        state.adminNotifOpen = false;
        renderTopbarAdminNotif();
      };
    }
    const goResBtn = document.getElementById('btnGoResultsFromNotif');
    if (goResBtn) {
      goResBtn.onclick = function () {
        state.adminNotifOpen = false;
        state.resultsApprovalFilter = pendingCount > 0 ? 'pending' : 'all';
        selectMenu('results');
      };
    }
    wrap.querySelectorAll('.notif-view-btn').forEach(function (el) {
      el.onclick = function () {
        const compId = el.getAttribute('data-comp');
        const lvl = el.getAttribute('data-lvl');
        state.adminNotifOpen = false;
        selectMenu('results');
        openResultsDetailModal(compId, lvl);
      };
    });
    wrap.querySelectorAll('.notif-approve-btn').forEach(function (el) {
      el.onclick = async function () {
        const key = el.getAttribute('data-key');
        if (!key) return;
        state.adminNotifApprovingKey = key;
        renderTopbarAdminNotif();
        try {
          const res = await apiCall('toggle_approval', { metaKey: key, approved: true });
          state.adminNotifApprovingKey = null;
          showToast(res.message || 'อนุมัติผลการแข่งขันเรียบร้อยแล้ว');
          renderAll();
        } catch (err) {
          state.adminNotifApprovingKey = null;
          showToast(err.message || 'ไม่สามารถอนุมัติผลการแข่งขันได้', 'error');
          renderTopbarAdminNotif();
        }
      };
    });
  }

  function renderLayoutChrome() {
    const role = state.authSession.role;
    const roleText = role === 'judge' ? 'โหมดกรรมการ' : role === 'admin' ? 'โหมดผู้ดูแลระบบ' : role === 'manager' ? 'โหมดผู้จัดการแข่งขัน' : role === 'registrar' ? 'โหมดเจ้าหน้าที่ลงทะเบียน' : role === 'school' ? 'โหมดโรงเรียน' : 'ทั่วไป';
    const currentSch = getCurrentSchool();

    document.getElementById('topbarDisplayName').textContent = state.authSession.displayName || 'ผู้เยี่ยมชมทั่วไป';
    document.getElementById('topbarRoleTag').textContent = '(' + role.toUpperCase() + ')';
    document.getElementById('sidebarRoleTitle').textContent = 'เมนูหลัก (' + roleText + ')';
    checkAdminNewCompletedNotifications();
    checkRoleApprovalNotifications();
    checkChairmanTop5TieNotification();
    renderTopbarAdminNotif();
    renderSupportChatWidget({ preserveFocus: true });

    const authActionsEl = document.getElementById('topbarAuthActions');
    if (role !== 'guest') {
      authActionsEl.innerHTML = '<button type="button" id="btnTopLogout" class="btn btn-danger-white btn-sm">🚪 ออกจากระบบ</button>';
      document.getElementById('btnTopLogout').onclick = doLogout;
    } else {
      authActionsEl.innerHTML =
        '<div class="topbar-login-wrap" id="topbarLoginWrap">' +
          '<button type="button" id="btnTopLogin" class="btn btn-white btn-sm">🔑 เข้าสู่ระบบ ▾</button>' +
          (state.topLoginMenuOpen
            ? '<div class="topbar-dropdown" id="topLoginDropdown" style="z-index:50;">' +
                '<button type="button" class="topbar-dropdown-item" data-login-menu="login-admin">🛡 ผู้ดูแลระบบ</button>' +
                '<button type="button" class="topbar-dropdown-item" data-login-menu="login-manager">📄 ผู้จัดการแข่งขัน</button>' +
                '<button type="button" class="topbar-dropdown-item" data-login-menu="login-registrar">📋 เจ้าหน้าที่ลงทะเบียน</button>' +
                '<button type="button" class="topbar-dropdown-item" data-login-menu="login-school">🏫 ระบบโรงเรียน</button>' +
                '<button type="button" class="topbar-dropdown-item" data-login-menu="login-judge">⚖ ระบบกรรมการ</button>' +
              '</div>'
            : '') +
        '</div>';
      document.getElementById('btnTopLogin').onclick = function (e) {
        e.stopPropagation();
        state.topLoginMenuOpen = !state.topLoginMenuOpen;
        renderLayoutChrome();
      };
      authActionsEl.querySelectorAll('[data-login-menu]').forEach(function (btn) {
        btn.onclick = function (e) {
          e.stopPropagation();
          selectMenu(btn.getAttribute('data-login-menu'));
        };
      });
    }

    // Sidebar state
    const sidebarEl = document.getElementById('appSidebar');
    const sidebarScrollBodyEl = document.getElementById('sidebarScrollBody');
    const prevSidebarScrollTop = sidebarScrollBodyEl ? sidebarScrollBodyEl.scrollTop : 0;
    const overlayEl = document.getElementById('mobileOverlay');
    const desktopLbl = document.getElementById('desktopSidebarLabel');
    if (state.desktopSidebarOpen) {
      sidebarEl.classList.remove('desktop-collapsed');
      desktopLbl.classList.add('hidden');
    } else {
      sidebarEl.classList.add('desktop-collapsed');
      desktopLbl.classList.remove('hidden');
    }
    if (state.mobileMenuOpen) {
      sidebarEl.classList.add('mobile-open');
      overlayEl.classList.remove('hidden');
    } else {
      sidebarEl.classList.remove('mobile-open');
      overlayEl.classList.add('hidden');
    }

    // Sidebar Nav Items (login menu consolidated inside #sidebarAccountCard)
    const navEl = document.getElementById('sidebarNav');
    navEl.innerHTML = getMenuItems()
      .filter(function (item) { return item.id !== 'login'; })
      .map(function (item) {
        const activeCls = state.activeMenu === item.id ? ' active' : '';
        const isAdminParent = item.id === 'admin-manage';
        const isCompManageParent = item.id === 'admin-competition-manage';
        const isDropdownParent = isAdminParent || isCompManageParent;
        const isExpanded = isAdminParent ? state.adminMenuExpanded : state.compManageMenuExpanded;
        const pill = item.statusMeta
          ? '<span class="status-pill ' + (item.statusMeta.isOpen ? 'open' : 'closed') + '">● ' + esc(item.statusMeta.label) + '</span>'
          : (isDropdownParent ? '<span style="font-size:12px;opacity:0.8;">' + (isExpanded ? '▾' : '▸') + '</span>' : '');
        let subHtml = '';
        if (isAdminParent && state.adminMenuExpanded) {
          subHtml = '<div class="nav-sublist">' +
            ADMIN_SUBMENUS.map(function (sub) {
              const subAct = state.activeMenu === 'admin-manage' && state.activeAdminSubmenu === sub.id ? ' active' : '';
              return '<button type="button" class="nav-subbtn' + subAct + '" data-admin-sub="' + esc(sub.id) + '">' +
                '<span>' + sub.icon + '</span><span>' + esc(sub.label) + '</span>' +
              '</button>';
            }).join('') +
          '</div>';
        } else if (isCompManageParent && state.compManageMenuExpanded) {
          const activeCompSub = state.adminCompManageTab === 'criteria'
            ? 'criteria'
            : (state.adminCompManageTab === 'summary'
              ? 'summary'
              : (state.adminCompManageTab === 'judge-monitor'
                ? 'judge-monitor'
                : (state.adminCompManageTab === 'dharma-omr'
                  ? 'dharma-omr'
                  : (state.adminCompManageTab === 'organizing-committee'
                    ? 'organizing-committee'
                    : (state.adminCompManageTab === 'cert-registry' ? 'cert-registry' : 'sheets')))));
          subHtml = '<div class="nav-sublist">' +
            COMP_MANAGE_SUBMENUS.map(function (sub) {
              const subAct = state.activeMenu === 'admin-competition-manage' && activeCompSub === sub.id ? ' active' : '';
              return '<button type="button" class="nav-subbtn' + subAct + '" data-comp-sub="' + esc(sub.id) + '">' +
                '<span>' + sub.icon + '</span><span>' + esc(sub.label) + '</span>' +
              '</button>';
            }).join('') +
          '</div>';
        }
        return '<div><button type="button" class="nav-btn' + activeCls + '" data-menu="' + esc(item.id) + '">' +
          '<span class="nav-btn-left"><span>' + item.icon + '</span><span>' + esc(item.baseLabel) + '</span></span>' +
          pill +
        '</button>' + subHtml + '</div>';
      }).join('');

    navEl.querySelectorAll('[data-menu]').forEach(function (btn) {
      btn.onclick = function () {
        const mId = btn.getAttribute('data-menu');
        if (mId === 'admin-manage') {
          if (state.activeMenu === 'admin-manage') {
            state.adminMenuExpanded = !state.adminMenuExpanded;
            renderLayoutChrome();
          } else {
            state.adminMenuExpanded = true;
            selectMenu('admin-manage');
          }
          return;
        }
        if (mId === 'admin-competition-manage') {
          if (state.activeMenu === 'admin-competition-manage') {
            state.compManageMenuExpanded = !state.compManageMenuExpanded;
            renderLayoutChrome();
          } else {
            state.compManageMenuExpanded = true;
            selectMenu('admin-competition-manage');
          }
          return;
        }
        selectMenu(mId);
      };
    });
    navEl.querySelectorAll('[data-admin-sub]').forEach(function (btn) {
      btn.onclick = function () {
        state.activeAdminSubmenu = btn.getAttribute('data-admin-sub');
        state.adminMenuExpanded = true;
        selectMenu('admin-manage');
      };
    });
    navEl.querySelectorAll('[data-comp-sub]').forEach(function (btn) {
      btn.onclick = function () {
        state.adminCompManageTab = btn.getAttribute('data-comp-sub');
        state.compManageMenuExpanded = true;
        state.editingCriterionIdx = null;
        selectMenu('admin-competition-manage');
      };
    });

    // Home News Ticker Bar (shown on Home page under Navbar)
    const tickerEl = document.getElementById('homeNewsTickerBar');
    if (tickerEl) {
      const nt = state.newsTicker || {};
      const tickerText = String(nt.text || '').trim();
      const shouldShowTicker = state.activeMenu === 'home' && nt.enabled !== false && tickerText !== '';
      if (shouldShowTicker) {
        tickerEl.classList.remove('hidden');
        const ctrl = tickerEl._tickerCtrl;
        if (!ctrl || ctrl.text !== tickerText) {
          if (ctrl && typeof ctrl.destroy === 'function') {
            ctrl.destroy();
          }
          tickerEl.innerHTML =
            '<div class="news-ticker-inner">' +
              '<span class="news-ticker-badge">📢 ข่าวสาร</span>' +
              '<div class="news-ticker-viewport">' +
                '<div class="news-ticker-track">' +
                  '<div class="news-ticker-item">' + esc(tickerText) + '</div>' +
                  '<div class="news-ticker-item" aria-hidden="true">' + esc(tickerText) + '</div>' +
                '</div>' +
              '</div>' +
            '</div>';

          const viewport = tickerEl.querySelector('.news-ticker-viewport');
          const items = tickerEl.querySelectorAll('.news-ticker-item');
          const item1 = items[0] || null;
          const item2 = items[1] || null;

          if (viewport && item1 && item2) {
            let rafId = 0;
            let lastTs = 0;
            let posPx = 0;
            let loopWidth = 0;
            let isMousePaused = false;
            let disposed = false;

            const measure = function () {
              if (disposed) return;
              const vw = viewport.clientWidth;
              if (vw <= 0) {
                loopWidth = 0;
                return;
              }
              const minW = vw + 'px';
              if (item1.style.minWidth !== minW) item1.style.minWidth = minW;
              if (item2.style.minWidth !== minW) item2.style.minWidth = minW;
              const nextW = item1.getBoundingClientRect().width;
              loopWidth = isFinite(nextW) && nextW > 0 ? nextW : 0;
              if (loopWidth > 0) {
                posPx = posPx % loopWidth;
              } else {
                posPx = 0;
              }
              viewport.scrollLeft = posPx;
            };

            viewport.scrollLeft = 0;
            measure();

            const step = function (ts) {
              if (disposed) return;
              if (lastTs === 0) lastTs = ts;
              const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
              lastTs = ts;
              if (!isMousePaused && loopWidth > 0 && dt > 0) {
                const speed = viewport.clientWidth < 640 ? 54 : 62;
                posPx += speed * dt;
                if (posPx >= loopWidth) {
                  posPx -= loopWidth;
                }
                viewport.scrollLeft = posPx;
              }
              rafId = requestAnimationFrame(step);
            };

            const onEnter = function (e) {
              if (e && e.pointerType === 'mouse') {
                isMousePaused = true;
              }
            };
            const onLeave = function (e) {
              if (e && e.pointerType === 'mouse') {
                isMousePaused = false;
                lastTs = 0;
              }
            };

            viewport.addEventListener('pointerenter', onEnter);
            viewport.addEventListener('pointerleave', onLeave);
            window.addEventListener('resize', measure, { passive: true });

            let ro = null;
            if (typeof ResizeObserver !== 'undefined') {
              ro = new ResizeObserver(function () { measure(); });
              ro.observe(viewport);
              ro.observe(item1);
            }
            if (document.fonts && document.fonts.ready) {
              document.fonts.ready.then(function () {
                if (!disposed) measure();
              });
            }

            rafId = requestAnimationFrame(step);

            tickerEl._tickerCtrl = {
              text: tickerText,
              measure: measure,
              destroy: function () {
                disposed = true;
                if (rafId) cancelAnimationFrame(rafId);
                viewport.removeEventListener('pointerenter', onEnter);
                viewport.removeEventListener('pointerleave', onLeave);
                window.removeEventListener('resize', measure);
                if (ro) ro.disconnect();
              },
            };
          }
        } else if (typeof ctrl.measure === 'function') {
          ctrl.measure();
        }
      } else {
        if (tickerEl._tickerCtrl && typeof tickerEl._tickerCtrl.destroy === 'function') {
          tickerEl._tickerCtrl.destroy();
        }
        tickerEl._tickerCtrl = null;
        tickerEl.classList.add('hidden');
        tickerEl.innerHTML = '';
      }
    }

    // Separated Sidebar Login Section: เข้าสู่ระบบ (Single Button -> Role Chooser Modal)
    const loginSectionEl = document.getElementById('sidebarLoginSection');
    const roleLabelMap = {
      admin: 'ผู้ดูแลระบบ',
      manager: 'ผู้จัดการแข่งขัน',
      registrar: 'เจ้าหน้าที่ลงทะเบียน',
      school: 'ระบบโรงเรียน',
      judge: 'ระบบกรรมการ'
    };
    const currentRoleLabel = roleLabelMap[role] || '';
    const isLoginModalActive = (state.loginModalOpen && state.loginModalView === 'hub') || state.activeMenu === 'login';

    if (loginSectionEl) {
      loginSectionEl.innerHTML =
        '<div class="sidebar-login-header">' +
          '<span class="sidebar-login-title">เข้าสู่ระบบ</span>' +
        '</div>' +
        '<button type="button" id="btnOpenLoginHubModal" class="account-roles-toggle' + (isLoginModalActive ? ' is-open' : '') + '">' +
          '<span class="account-roles-trigger-left">' +
            '<span class="account-roles-emblem">🔑</span>' +
            '<span class="account-roles-text">' +
              '<span class="account-roles-title">เข้าสู่ระบบ</span>' +
              '<span class="account-roles-sub">' + esc(currentRoleLabel ? ('สลับบทบาท · ' + currentRoleLabel) : 'เลือกประเภทบทบาทเข้าสู่ระบบ') + '</span>' +
            '</span>' +
          '</span>' +
        '</button>';

      document.getElementById('btnOpenLoginHubModal').onclick = function () {
        selectMenu('login');
      };
    }

    // Bottom Sidebar Account Card: สถานะของผู้ใช้
    const accEl = document.getElementById('sidebarAccountCard');
    const statusBadgeEl = document.getElementById('sidebarStatusBadge');
    const statusBadgeTextEl = document.getElementById('sidebarStatusBadgeText');
    const isSignedIn = role !== 'guest';

    if (statusBadgeEl && statusBadgeTextEl) {
      statusBadgeEl.className = 'sidebar-status-badge ' + (isSignedIn ? 'online' : 'guest');
      statusBadgeTextEl.textContent = isSignedIn ? 'ออนไลน์' : 'ผู้เยี่ยมชม';
    }

    const avatarIcon = role === 'admin' ? '🛡' : role === 'manager' ? '📄' : role === 'registrar' ? '📋' : role === 'school' ? '🏫' : role === 'judge' ? '⚖' : '👥';
    const subRoleText = role === 'admin' ? 'ผู้ดูแลระบบ (Admin)'
      : role === 'manager' ? 'ผู้จัดการแข่งขัน'
      : role === 'registrar' ? 'เจ้าหน้าที่ลงทะเบียน'
      : role === 'school' ? 'โรงเรียน • ' + (currentSch ? currentSch.schoolCode : 'School')
      : role === 'judge' ? 'กรรมการตัดสิน'
      : 'ยังไม่ได้เข้าสู่ระบบ';

    accEl.innerHTML =
      '<div class="account-accent-bar ' + esc(role) + '"></div>' +
      '<div class="account-profile-wrap ' + esc(role) + '">' +
        '<div class="account-row">' +
          '<div class="account-avatar-wrap">' +
            '<div class="account-avatar ' + esc(role) + '">' + avatarIcon + '</div>' +
            '<span class="account-presence-dot' + (isSignedIn ? ' online' : '') + '"></span>' +
          '</div>' +
          '<div style="min-width:0;flex:1;">' +
            '<div class="account-name" title="' + esc(state.authSession.displayName) + '">' + esc(state.authSession.displayName) + '</div>' +
            '<div class="account-role-chip ' + esc(role) + '">' + esc(subRoleText) + '</div>' +
          '</div>' +
        '</div>' +
        (isSignedIn
          ? '<button type="button" id="btnAccLogout" class="account-logout-btn">🚪 ออกจากระบบ</button>'
          : '') +
      '</div>';

    if (document.getElementById('btnAccLogout')) {
      document.getElementById('btnAccLogout').onclick = doLogout;
    }
    if (sidebarScrollBodyEl) {
      sidebarScrollBodyEl.scrollTop = prevSidebarScrollTop;
    }
    const footerVisEl = document.getElementById('footerVisitorStats');
    if (footerVisEl) {
      footerVisEl.innerHTML = buildFooterVisitorHtml(state.visitorStats);
    }
    syncSidebarBounds();
  }

  function formatVisitorTodayThai(rawDate) {
    const raw = String(rawDate || '').trim();
    if (!raw) return 'ประจำวันนี้';
    try {
      const parsed = new Date(raw + 'T00:00:00+07:00');
      if (Number.isNaN(parsed.getTime())) return 'ประจำวันนี้';
      return parsed.toLocaleDateString('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: 'numeric' });
    } catch (_e) {
      return 'ประจำวันนี้';
    }
  }

  function buildFooterVisitorHtml(vsObj) {
    const vs = vsObj || {};
    return 'ผู้เข้าชมสะสม <strong style="color:#7dd3fc;font-weight:700;">' +
      Number(vs.totalVisits || 0).toLocaleString() +
      '</strong> ครั้ง <span style="opacity:0.6;">·</span> วันนี้ <strong style="color:#fcd34d;font-weight:700;">' +
      Number(vs.todayVisits || 0).toLocaleString() +
      '</strong> ครั้ง <span style="opacity:0.6;">·</span> กำลังใช้งาน <strong style="color:#6ee7b7;font-weight:700;">' +
      Number(vs.onlineCount || 0).toLocaleString() +
      '</strong> คน';
  }

  // ---------------- Page Renderers ----------------
  function renderHome(main) {
    const validSchoolIds = new Set(state.schools.map(function (s) { return s.id; }));
    const registeredSchoolCount = new Set(
      state.registrations
        .map(function (r) { return r && r.schoolId ? String(r.schoolId).trim() : ''; })
        .filter(function (id) { return validSchoolIds.has(id); })
    ).size;
    const totalStudents = state.registrations.reduce(function (sum, r) { return sum + (Array.isArray(r.students) ? r.students.length : 0); }, 0);
    const totalCoaches = state.registrations.reduce(function (sum, r) {
      if (!Array.isArray(r.coaches)) return sum;
      return sum + r.coaches.filter(function (c) {
        var name = typeof c === 'string' ? c : (c && c.name ? c.name : '');
        return String(name).trim().length > 0;
      }).length;
    }, 0);
    const approvedCount = Object.values(state.evalMeta).filter(function (m) { return m && m.approved; }).length;
    const bannerBg = safeImg(state.backgrounds.bannerBgUrl);

    const heroHtml = bannerBg
      ? '<div class="hero-banner-custom">' +
          '<img src="' + bannerBg + '" alt="' + esc(state.eventMeta.titleTh) + '" />' +
          '<div class="row-between" style="padding:16px 20px;background:linear-gradient(to right,#fffbeb,#fff,#fff7ed);border-top:1px solid #fde68a;gap:12px;">' +
            '<div style="min-width:0;flex:1;"><div style="font-size:12px;font-weight:700;color:#b45309;">✨ ' + esc(state.eventMeta.dateTh) + '</div>' +
            '<div style="font-size:11.5px;line-height:1.5;color:#475569;margin-top:2px;">สถานที่จัดการแข่งขัน: <strong style="color:#1e293b;">' + esc(state.eventMeta.venueTh) + '</strong></div></div>' +
            '<div class="row-wrap" style="flex-shrink:0;">' +
              '<button type="button" class="btn btn-amber btn-sm" data-go="register">📝 ระบบสมัครแข่งขัน</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-go="competitions">📋 ดูรายการแข่งขัน (10 รายการ)</button>' +
              '<button type="button" class="btn btn-dark btn-sm" data-go="results">🏆 ประกาศผลคะแนน</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      : '<div class="hero-banner">' +
          '<div class="hero-pill">✨ ' + esc(state.eventMeta.dateTh) + '</div>' +
          '<h1 class="hero-title">' + esc(state.eventMeta.titleTh) + '</h1>' +
          '<p style="color:#fffbeb;font-size:13px;line-height:1.55;margin:0 0 18px;">สถานที่จัดการแข่งขัน: <strong>' + esc(state.eventMeta.venueTh) + '</strong> • ดำเนินการโดยคณะสงฆ์อำเภอศีขรภูมิ จังหวัดสุรินทร์ ภาค 11</p>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-white" style="color:#ea580c;" data-go="register">📝 ระบบสมัครแข่งขัน</button>' +
            '<button type="button" class="btn" style="background:rgba(255,255,255,0.18);color:#fff;border-color:rgba(255,255,255,0.35);" data-go="competitions">📋 ดูรายการแข่งขัน (10 รายการ)</button>' +
            '<button type="button" class="btn" style="background:rgba(15,23,42,0.3);color:#fff;" data-go="results">🏆 ประกาศผลคะแนน</button>' +
          '</div>' +
        '</div>';

    const shortcuts = getMenuItems().filter(function (m) { return m.id !== 'home'; }).map(function (m) {
      const badge = m.statusMeta ? '<span class="status-pill ' + (m.statusMeta.isOpen ? 'open' : 'closed') + '">● ' + esc(m.statusMeta.label) + '</span>' : '';
      return '<button type="button" class="shortcut-btn" data-go="' + esc(m.id) + '">' +
        '<div style="display:flex;align-items:center;gap:12px;min-width:0;">' +
          '<span style="width:40px;height:40px;border-radius:12px;background:#fef3c7;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;">' + m.icon + '</span>' +
          '<span style="font-weight:700;font-size:13.5px;color:#334155;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(m.baseLabel) + '</span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">' + badge + '<span style="color:#94a3b8;">›</span></div>' +
      '</button>';
    }).join('');

    clearHomeAnnAutoTimer();
    const board = state.announcementBoard || { enabled: true, items: [] };
    const visibleAnnouncements = (board.items || []).filter(function (it) { return it && it.visible !== false; });
    const showBoard = board.enabled !== false && (visibleAnnouncements.length > 0 || state.authSession.role === 'admin');
    const totalAnn = visibleAnnouncements.length;
    const safeAnnIdx = totalAnn > 0 ? ((Number(state.announcementSlideIdx || 0) % totalAnn) + totalAnn) % totalAnn : 0;
    const hasMultipleAnn = totalAnn > 1;
    const isCurrentAnnVideo = Boolean(totalAnn > 0 && visibleAnnouncements[safeAnnIdx] && visibleAnnouncements[safeAnnIdx].mediaType === 'video');
    const annModalEl = document.getElementById('modalContainer');
    const isAnnModalOpen = Boolean(annModalEl && annModalEl.children.length > 0);
    const annAutoStatusText = getHomeAnnAutoStatusText(isCurrentAnnVideo, isAnnModalOpen);

    function buildAnnouncementCardHtml(it) {
      let dateLabel = '';
      try {
        if (it.createdAt) {
          dateLabel = new Date(it.createdAt).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' });
        }
      } catch (_e) {}
      return '<article class="ann-card">' +
        '<div class="ann-media-box">' + renderAnnouncementMediaHtml(it, true) + '</div>' +
        '<div class="ann-card-body">' +
          '<div>' +
            '<div class="ann-card-meta">' +
              '<span style="color:#b45309;">' + (it.mediaType === 'video' ? '🎬 สื่อวีดีโอประกาศ' : '🖼 ภาพประชาสัมพันธ์') + '</span>' +
              (dateLabel ? '<span>' + esc(dateLabel) + '</span>' : '') +
            '</div>' +
            '<h3 class="ann-card-title">' + esc(it.title) + '</h3>' +
            (it.description ? '<p class="ann-card-desc">' + esc(it.description) + '</p>' : '') +
          '</div>' +
        '</div>' +
      '</article>';
    }

    const pagerHtml = hasMultipleAnn
      ? '<div class="ann-pager">' +
          '<button type="button" class="ann-pager-btn" id="btnAnnPrevTop" aria-label="ประกาศก่อนหน้า" title="ประกาศก่อนหน้า">‹</button>' +
          '<span class="ann-pager-count">' + (safeAnnIdx + 1) + ' / ' + totalAnn + '</span>' +
          '<button type="button" class="ann-pager-btn" id="btnAnnNextTop" aria-label="ประกาศถัดไป" title="ประกาศถัดไป">›</button>' +
        '</div>'
      : '';

    const boardBodyHtml = totalAnn === 0
      ? '<div class="card-compact" style="text-align:center;padding:28px 16px;border-style:dashed;border-color:#fcd34d;background:#fffbeb;">' +
          '<div style="font-size:24px;margin-bottom:6px;">📢</div>' +
          '<div style="font-size:14px;font-weight:700;color:#334155;">ยังไม่มีข่าวสารและประกาศในหน้าแรก</div>' +
          '<div style="font-size:12px;color:#64748b;margin-top:4px;">ผู้ดูแลระบบสามารถเพิ่มประกาศแบบรูปภาพหรือวีดีโอได้ที่เมนู จัดการระบบ &gt; ข่าวสารและประกาศหน้าแรก</div>' +
        '</div>'
      : !hasMultipleAnn
        ? buildAnnouncementCardHtml(visibleAnnouncements[0])
        : '<div class="ann-carousel-wrap">' +
            '<div class="ann-carousel-row">' +
              '<button type="button" class="ann-side-arrow" id="btnAnnPrevSide" aria-label="ประกาศก่อนหน้า" title="ประกาศก่อนหน้า">‹</button>' +
              '<div class="ann-carousel-stage">' + buildAnnouncementCardHtml(visibleAnnouncements[safeAnnIdx]) + '</div>' +
              '<button type="button" class="ann-side-arrow" id="btnAnnNextSide" aria-label="ประกาศถัดไป" title="ประกาศถัดไป">›</button>' +
            '</div>' +
            '<div class="ann-dots" role="tablist" aria-label="เลือกประกาศ">' +
              visibleAnnouncements.map(function (it, idx) {
                const isActive = idx === safeAnnIdx;
                return '<button type="button" role="tab" aria-selected="' + (isActive ? 'true' : 'false') + '" aria-label="ประกาศที่ ' + (idx + 1) + ': ' + esc(it.title) + '" class="ann-dot-btn' + (isActive ? ' active' : '') + '" data-ann-dot="' + idx + '"></button>';
              }).join('') +
            '</div>' +
            '<div id="annAutoStatusText" style="text-align:center;font-size:11px;color:#94a3b8;margin-top:4px;user-select:none;">' + esc(annAutoStatusText) + '</div>' +
          '</div>';

    const boardHtml = !showBoard
      ? ''
      : '<div class="card" id="annBoardSection"' + (hasMultipleAnn ? ' tabindex="0"' : '') + '>' +
          '<div class="ann-board-header">' +
            '<div class="ann-board-title-wrap">' +
              '<span class="ann-board-icon">📢</span>' +
              '<div>' +
                '<h2 style="margin:0;font-size:18px;font-weight:800;color:#0f172a;">ข่าวสารและประกาศ</h2>' +
                '<div style="font-size:12px;color:#64748b;">ข่าวสาร ภาพประชาสัมพันธ์ และสื่อวีดีโอสำคัญจากคณะผู้จัดงาน</div>' +
              '</div>' +
            '</div>' +
            '<div class="ann-board-actions">' +
              pagerHtml +
              (state.authSession.role === 'admin'
                ? '<button type="button" class="btn btn-outline btn-xs" id="btnHomeManageAnn" style="border-color:#fde68a;background:#fffbeb;color:#92400e;">✏ จัดการประกาศ</button>'
                : '') +
            '</div>' +
          '</div>' +
          boardBodyHtml +
        '</div>';

    main.innerHTML =
      '<div class="stack">' +
        heroHtml +
        '<div class="grid-4">' +
          '<div class="kpi-card kpi-modern kpi-amber"><div class="kpi-accent"></div><div class="kpi-top"><div><div class="kpi-label">รายการแข่งขันทั้งหมด</div><div class="kpi-val">10 <span class="kpi-unit">รายการ</span></div></div><span class="kpi-icon">📋</span></div><div class="kpi-foot"><span class="kpi-dot"></span><span>ครอบคลุมประเภทเดี่ยวและทีม</span></div></div>' +
          '<div class="kpi-card kpi-modern kpi-emerald"><div class="kpi-accent"></div><div class="kpi-top"><div><div class="kpi-label">สถานศึกษาที่เข้าร่วม</div><div class="kpi-val">' + state.schools.length + ' <span class="kpi-unit">โรงเรียน</span></div></div><span class="kpi-icon">🏫</span></div><div class="kpi-foot"><span class="kpi-dot"></span><span>สมัครแข่งขันแล้ว <strong>' + registeredSchoolCount + '</strong> โรงเรียน</span></div></div>' +
          '<div class="kpi-card kpi-modern kpi-sky"><div class="kpi-accent"></div><div class="kpi-top"><div><div class="kpi-label">ผู้เข้าแข่งขันรวม</div><div class="kpi-val">' + totalStudents + ' <span class="kpi-unit">คน</span></div></div><span class="kpi-icon">👥</span></div><div class="kpi-foot kpi-foot-wrap"><span><span class="kpi-dot"></span> ครูผู้ฝึกสอน <strong>' + totalCoaches + '</strong> คน</span><span><span class="kpi-dot kpi-dot-indigo"></span> กรรมการ <strong>' + state.judges.length + '</strong> ท่าน</span></div></div>' +
          '<div class="kpi-card kpi-modern ' + (state.registrationOpen ? 'kpi-violet' : 'kpi-rose') + '"><div class="kpi-accent"></div><div class="kpi-top"><div><div class="kpi-label">สถานะรับสมัคร</div><div class="kpi-val kpi-val-status"><span class="kpi-live-dot"></span>' + (state.registrationOpen ? 'เปิดรับสมัคร' : 'ปิดรับสมัคร') + '</div></div><span class="kpi-icon">' + (state.registrationOpen ? '🔓' : '🔒') + '</span></div><div class="kpi-foot"><span class="kpi-dot"></span><span>ประกาศผลคะแนนแล้ว <strong>' + approvedCount + '</strong> กิจกรรม</span></div></div>' +
        '</div>' +
        boardHtml +
        '<section class="visitor-strip" id="homeVisitorStatsStrip" aria-label="สถิติผู้เข้าใช้งานเว็บไซต์">' +
          '<div class="visitor-strip-accent"></div>' +
          '<div class="visitor-strip-body">' +
            '<div class="visitor-strip-left">' +
              '<span class="visitor-strip-icon" aria-hidden="true">' +
                '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>' +
              '</span>' +
              '<div>' +
                '<h2 class="visitor-strip-title">สถิติผู้เข้าใช้งานเว็บไซต์</h2>' +
                '<div class="visitor-strip-sub">สัปดาห์ส่งเสริมพระพุทธศาสนา วันมาฆบูชา · อัปเดตผู้เข้าชมอัตโนมัติ</div>' +
              '</div>' +
            '</div>' +
            '<div class="visitor-strip-metrics">' +
              '<div class="visitor-metric-item">' +
                '<div class="visitor-metric-head">' +
                  '<span class="visitor-metric-badge sky" aria-hidden="true">' +
                    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>' +
                  '</span>' +
                  '<div>' +
                    '<span class="visitor-metric-label">เข้าชมสะสมทั้งหมด</span>' +
                    '<div class="visitor-metric-mobile-sub">ตั้งแต่เปิดระบบ</div>' +
                  '</div>' +
                '</div>' +
                '<div class="visitor-metric-val-row">' +
                  '<strong id="homeVisTotal" class="visitor-metric-num sky tabular-nums">' + Number((state.visitorStats && state.visitorStats.totalVisits) || 0).toLocaleString() + '</strong>' +
                  '<span class="visitor-metric-unit">ครั้ง</span>' +
                '</div>' +
              '</div>' +
              '<div class="visitor-metric-item">' +
                '<div class="visitor-metric-head">' +
                  '<span class="visitor-metric-badge amber" aria-hidden="true">' +
                    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/></svg>' +
                  '</span>' +
                  '<div>' +
                    '<span class="visitor-metric-label">เข้าชมวันนี้</span>' +
                    '<div id="homeVisDateMobile" class="visitor-metric-mobile-sub">' + esc(formatVisitorTodayThai(state.visitorStats && state.visitorStats.todayDate)) + '</div>' +
                  '</div>' +
                '</div>' +
                '<div class="visitor-metric-val-row">' +
                  '<strong id="homeVisToday" class="visitor-metric-num amber tabular-nums">' + Number((state.visitorStats && state.visitorStats.todayVisits) || 0).toLocaleString() + '</strong>' +
                  '<span class="visitor-metric-unit">ครั้ง</span>' +
                  '<span id="homeVisDateDesktop" class="visitor-metric-date">· ' + esc(formatVisitorTodayThai(state.visitorStats && state.visitorStats.todayDate)) + '</span>' +
                '</div>' +
              '</div>' +
              '<div class="visitor-metric-item">' +
                '<div class="visitor-metric-head">' +
                  '<span class="visitor-metric-badge emerald" aria-hidden="true">' +
                    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>' +
                  '</span>' +
                  '<div>' +
                    '<span class="visitor-metric-label">กำลังใช้งานขณะนี้</span>' +
                    '<div class="visitor-metric-mobile-sub">ออนไลน์ปัจจุบัน</div>' +
                  '</div>' +
                '</div>' +
                '<div class="visitor-metric-val-row">' +
                  '<strong id="homeVisOnline" class="visitor-metric-num emerald tabular-nums">' + Number((state.visitorStats && state.visitorStats.onlineCount) || 0).toLocaleString() + '</strong>' +
                  '<span class="visitor-metric-unit">คน</span>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>' +
        '<div class="card">' +
          '<h2 style="margin:0 0 16px;font-size:18px;font-weight:800;">✨ ทางลัดเข้าใช้งานระบบ</h2>' +
          '<div class="grid-3">' + shortcuts + '</div>' +
        '</div>' +
      '</div>';

    main.querySelectorAll('[data-go]').forEach(function (el) {
      el.onclick = function () { selectMenu(el.getAttribute('data-go')); };
    });
    if (document.getElementById('btnHomeManageAnn')) {
      document.getElementById('btnHomeManageAnn').onclick = function () {
        state.activeAdminSubmenu = 'announcements';
        state.adminMenuExpanded = true;
        selectMenu('admin-manage');
      };
    }
    if (hasMultipleAnn) {
      function goAnnPrev() {
        state.announcementSlideIdx = (safeAnnIdx - 1 + totalAnn) % totalAnn;
        renderHome(main);
      }
      function goAnnNext() {
        state.announcementSlideIdx = (safeAnnIdx + 1) % totalAnn;
        renderHome(main);
      }
      ['btnAnnPrevTop', 'btnAnnPrevSide'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.onclick = goAnnPrev;
      });
      ['btnAnnNextTop', 'btnAnnNextSide'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.onclick = goAnnNext;
      });
      main.querySelectorAll('[data-ann-dot]').forEach(function (btn) {
        btn.onclick = function () {
          state.announcementSlideIdx = Number(btn.getAttribute('data-ann-dot')) || 0;
          renderHome(main);
        };
      });
      const boardSec = document.getElementById('annBoardSection');
      if (boardSec) {
        boardSec.onkeydown = function (e) {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            goAnnPrev();
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            goAnnNext();
          }
        };
        boardSec.onmouseenter = function () {
          homeAnnAutoPaused = true;
          clearHomeAnnAutoTimer();
          updateHomeAnnStatusLabel();
        };
        boardSec.onmouseleave = function () {
          homeAnnAutoPaused = false;
          scheduleHomeAnnAutoSlide(main);
        };
        boardSec.addEventListener('focusin', function (e) {
          const target = e.target;
          if (!target || typeof target.matches !== 'function') return;
          let isKeyboardFocus = false;
          try {
            isKeyboardFocus = target.matches(':focus-visible');
          } catch (_err) {
            isKeyboardFocus = false;
          }
          if (isKeyboardFocus || target.tagName === 'IFRAME' || target.tagName === 'VIDEO') {
            homeAnnAutoPaused = true;
            clearHomeAnnAutoTimer();
            updateHomeAnnStatusLabel();
          }
        });
        boardSec.addEventListener('focusout', function (e) {
          if (!boardSec.contains(e.relatedTarget)) {
            homeAnnAutoPaused = false;
            scheduleHomeAnnAutoSlide(main);
          }
        });
      }
      ensureHomeAnnVisibilityListener();
      scheduleHomeAnnAutoSlide(main);
    }
    main.querySelectorAll('.ann-img-trigger').forEach(function (btn) {
      btn.onclick = function () {
        const annId = btn.getAttribute('data-ann-id');
        const found = (state.announcementBoard.items || []).find(function (x) { return x.id === annId; });
        if (found) openAnnouncementLightbox(found);
      };
    });
  }

  function renderRegister(main) {
    const role = state.authSession.role;
    if (role !== 'admin' && role !== 'manager' && role !== 'school') {
      main.innerHTML = '<div class="card" style="text-align:center;padding:40px;"><div style="font-size:32px;">🔒</div><h3>กรุณาเข้าสู่ระบบโรงเรียน และสมัครใช้งานโรงเรียนใหม่ เพื่อสมัครเข้าร่วมแข่งขัน</h3><button type="button" class="btn btn-primary" id="btnNeedLoginReg">เข้าสู่ระบบโรงเรียน</button></div>';
      document.getElementById('btnNeedLoginReg').onclick = function () { selectMenu('login-school'); };
      return;
    }

    const f = state.regForm;
    const comp = getComp(f.competitionId) || state.competitions[0];
    const targetSchoolId = role === 'school' ? state.authSession.schoolId : (f.schoolId || (state.schools[0] ? state.schools[0].id : ''));
    f.schoolId = targetSchoolId;
    const myRegs = state.registrations.filter(function (r) { return r.schoolId === targetSchoolId; });

    const studentSlotsHtml = f.students.map(function (st, idx) {
      const thumb = safeImg(st.photoUrl);
      return '<div class="card-compact stack-sm" style="background:#f8fafc;">' +
        '<div class="row-between" style="gap:8px;">' +
          '<input type="text" class="input stu-name" data-idx="' + idx + '" value="' + esc(st.name) + '" placeholder="ชื่อ-นามสกุล ผู้เข้าแข่งขันคนที่ ' + (idx + 1) + '" required />' +
          (f.students.length > 1 ? '<button type="button" class="btn btn-rose btn-xs stu-del" data-idx="' + idx + '">ลบ</button>' : '') +
        '</div>' +
        '<div class="row-between" style="font-size:12px;gap:8px;flex-wrap:wrap;">' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
            (thumb ? '<img src="' + thumb + '" alt="รูปนักเรียน" style="width:40px;height:40px;border-radius:8px;object-fit:cover;border:1px solid #cbd5e1;" />' : '') +
            '<label style="cursor:pointer;color:#047857;font-weight:700;">📷 ' + (thumb ? 'เปลี่ยนรูปถ่ายนักเรียน' : 'อัปโหลดรูปถ่ายนักเรียน') +
              '<input type="file" accept="image/*" class="hidden stu-photo" data-idx="' + idx + '" />' +
            '</label>' +
            '<span style="font-size:10.5px;color:#94a3b8;">แนะนำ 400×500–600×750 px</span>' +
          '</div>' +
          (thumb ? '<button type="button" class="btn btn-rose btn-xs stu-photo-clear" data-idx="' + idx + '">ลบรูป</button>' : '') +
        '</div>' +
      '</div>';
    }).join('');

    const coachSlotsHtml = f.coaches.map(function (c, idx) {
      const cThumb = safeImg(c.photoUrl);
      return '<div class="card-compact stack-sm" style="background:#f8fafc;">' +
        '<div class="row-between" style="gap:8px;">' +
          '<input type="text" class="input coach-name" data-idx="' + idx + '" value="' + esc(c.name) + '" placeholder="ชื่อ-นามสกุล ครูผู้ฝึกสอนคนที่ ' + (idx + 1) + '" required />' +
          (f.coaches.length > 1 ? '<button type="button" class="btn btn-rose btn-xs coach-del" data-idx="' + idx + '">ลบ</button>' : '') +
        '</div>' +
        '<div class="row-between" style="font-size:12px;gap:8px;flex-wrap:wrap;">' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
            (cThumb ? '<img src="' + cThumb + '" alt="รูปครู" style="width:40px;height:40px;border-radius:8px;object-fit:cover;border:1px solid #cbd5e1;" />' : '') +
            '<label style="cursor:pointer;color:#047857;font-weight:700;">📷 ' + (cThumb ? 'เปลี่ยนรูปถ่ายครู' : 'อัปโหลดรูปถ่ายครู') +
              '<input type="file" accept="image/*" class="hidden coach-photo" data-idx="' + idx + '" />' +
            '</label>' +
            '<span style="font-size:10.5px;color:#94a3b8;">แนะนำ 400×500–600×750 px</span>' +
          '</div>' +
          (cThumb ? '<button type="button" class="btn btn-rose btn-xs coach-photo-clear" data-idx="' + idx + '">ลบรูป</button>' : '') +
        '</div>' +
      '</div>';
    }).join('');

    const myRegsRows = myRegs.map(function (r) {
      const c = getComp(r.competitionId);
      const stu = (r.students || []).map(function (s) { return s.name; }).join(', ');
      return '<tr>' +
        '<td><strong>' + esc(c ? c.name : '-') + '</strong><div style="font-size:12px;color:#64748b;">' + esc(r.level) + '</div></td>' +
        '<td>' + esc(stu) + '</td>' +
        '<td style="white-space:nowrap;">' +
          '<button type="button" class="btn btn-outline btn-xs reg-edit" data-id="' + esc(r.id) + '">✏ แก้ไข</button> ' +
          '<button type="button" class="btn btn-rose btn-xs reg-del" data-id="' + esc(r.id) + '">ยกเลิกการสมัครแข่งขัน</button>' +
        '</td>' +
      '</tr>';
    }).join('');

    const isAdminOrManager = role === 'admin' || role === 'manager';
    const resolvedRegLevel = (comp.levels || []).indexOf(f.level) >= 0 ? f.level : (comp.levels[0] || '');
    const existingInSlot = !f.editingId && targetSchoolId
      ? state.registrations.filter(function (r) {
          return r.schoolId === targetSchoolId && r.competitionId === comp.id && r.level === resolvedRegLevel;
        })
      : [];
    const slotNoticeHtml = existingInSlot.length > 0
      ? (isAdminOrManager
          ? '<div style="border:1px solid #bae6fd;background:#f0f9ff;color:#0c4a6e;padding:12px 14px;border-radius:12px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-size:13px;">' +
              '<div><strong>โรงเรียนนี้สมัครกิจกรรม "' + esc(comp.name) + '" ระดับ "' + esc(resolvedRegLevel) + '" แล้ว ' + existingInSlot.length + ' ทีม</strong> <span style="color:#0369a1;">(สิทธิ์ผู้ดูแลระบบ/ผู้จัดการแข่งขันสามารถสมัครทีมเพิ่มให้โรงเรียนนี้ได้)</span></div>' +
              (existingInSlot.length === 1 ? '<button type="button" class="btn btn-outline btn-xs" id="btnQuickEditSlotReg">✏ แก้ไขทีมเดิม</button>' : '') +
            '</div>'
          : '<div style="border:1px solid #fde68a;background:#fffbeb;color:#78350f;padding:12px 14px;border-radius:12px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-size:13px;">' +
              '<div><strong>โรงเรียนนี้สมัครกิจกรรม "' + esc(comp.name) + '" ระดับ "' + esc(resolvedRegLevel) + '" ไปแล้ว</strong> <span style="color:#b45309;">(บัญชีโรงเรียนจำกัด 1 ทีมต่อกิจกรรมต่อระดับชั้น)</span></div>' +
              '<button type="button" class="btn btn-amber btn-xs" id="btnQuickEditSlotReg">✏ แก้ไขข้อมูลทีมที่สมัครไว้</button>' +
            '</div>')
      : '';

    main.innerHTML =
      '<div class="stack">' +
        '<div class="card">' +
          '<div class="row-between" style="margin-bottom:16px;">' +
            '<div><h2 style="margin:0;">📝 ' + (f.editingId ? 'แก้ไขข้อมูลการสมัครแข่งขัน' : 'ลงทะเบียนสมัครเข้าร่วมการแข่งขัน') + '</h2>' +
            '<p style="margin:4px 0 0;font-size:13px;color:#64748b;">กรอกข้อมูลผู้เข้าแข่งขันและครูผู้ฝึกสอนให้ครบถ้วน (บัญชีโรงเรียนจำกัด 1 ทีมต่อกิจกรรมต่อระดับชั้น • ผู้ดูแลระบบและผู้จัดการแข่งขันสามารถสมัครเพิ่มได้)</p></div>' +
            (f.editingId ? '<button type="button" class="btn btn-outline btn-sm" id="btnCancelRegEdit">ยกเลิกแก้ไข</button>' : '') +
          '</div>' +
          '<form id="regFormEl" class="stack">' +
            '<div class="grid-2">' +
              ((role === 'admin' || role === 'manager' || role === 'registrar')
                ? '<div style="grid-column:1 / -1;"><label class="field-label">เลือกโรงเรียน</label><select class="select" id="regSchoolSel">' +
                    state.schools.map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === targetSchoolId ? ' selected' : '') + '>[' + esc(s.schoolCode) + '] ' + esc(s.name) + '</option>'; }).join('') +
                  '</select></div>'
                : '') +
              '<div><label class="field-label">รายการแข่งขัน *</label><select class="select" id="regCompSel">' +
                state.competitions.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === f.competitionId ? ' selected' : '') + '>' + esc(c.name) + ' (' + esc(c.type) + ')</option>'; }).join('') +
              '</select></div>' +
              '<div><label class="field-label">ระดับชั้น *</label><select class="select" id="regLevelSel">' +
                comp.levels.map(function (l) { return '<option value="' + esc(l) + '"' + (l === f.level ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') +
              '</select></div>' +
            '</div>' +
            slotNoticeHtml +
            '<div class="stack-sm">' +
              '<div class="row-between"><label class="field-label" style="margin:0;">รายชื่อผู้เข้าแข่งขัน (' + esc(comp.type) + ') *</label>' +
                (f.students.length < comp.teamSize ? '<button type="button" class="btn btn-amber btn-xs" id="btnAddStudent">+ เพิ่มผู้เข้าแข่งขัน</button>' : '') +
              '</div>' +
              '<div class="grid-2">' + studentSlotsHtml + '</div>' +
            '</div>' +
            '<div class="stack-sm">' +
              '<div class="row-between"><label class="field-label" style="margin:0;">รายชื่อครูผู้ฝึกสอน (สูงสุด 3 ท่าน) *</label>' +
                (f.coaches.length < 3 ? '<button type="button" class="btn btn-primary btn-xs" id="btnAddCoach">+ เพิ่มครูผู้ฝึกสอน</button>' : '') +
              '</div>' +
              '<div class="grid-2">' + coachSlotsHtml + '</div>' +
            '</div>' +
            (comp.requiresSongs
              ? '<div class="grid-2" style="background:#f0f9ff;padding:14px;border-radius:14px;border:1px solid #bae6fd;">' +
                  '<div><label class="field-label">เพลงรอบคัดเลือก *</label><input type="text" class="input" id="regQSong" value="' + esc(f.qualifyingSong) + '" required placeholder="ระบุชื่อเพลงรอบคัดเลือก" /></div>' +
                  '<div><label class="field-label">เพลงรอบตัดสิน *</label><input type="text" class="input" id="regFSong" value="' + esc(f.finalSong) + '" required placeholder="ระบุชื่อเพลงรอบตัดสิน" /></div>' +
                '</div>'
              : '') +
            '<div class="row-wrap"><button type="submit" class="btn btn-primary">✓ ' + (f.editingId ? 'บันทึกการแก้ไข' : 'ยืนยันการสมัครแข่งขัน') + '</button></div>' +
          '</form>' +
        '</div>' +
        '<div class="card">' +
          '<h3 style="margin:0 0 12px;">📋 รายการที่สมัครแล้ว (' + myRegs.length + ' รายการ)</h3>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>กิจกรรม / ระดับชั้น</th><th>ผู้เข้าแข่งขัน</th><th>จัดการ</th></tr></thead><tbody>' +
            (myRegsRows || '<tr><td colspan="3" style="text-align:center;color:#94a3b8;padding:24px;">ยังไม่มีรายการสมัครแข่งขัน</td></tr>') +
          '</tbody></table></div>' +
        '</div>' +
      '</div>';

    if (document.getElementById('btnCancelRegEdit')) {
      document.getElementById('btnCancelRegEdit').onclick = function () {
        cleanupDraftUploads(
          (f.students || []).map(function (s) { return s.photoUrl; }).concat(
            (f.coaches || []).map(function (c) { return c.photoUrl; })
          )
        );
        resetRegForm('comp-1');
        renderAll();
      };
    }
    if (document.getElementById('regSchoolSel')) {
      document.getElementById('regSchoolSel').onchange = function (e) { f.schoolId = e.target.value; renderAll(); };
    }
    document.getElementById('regCompSel').onchange = function (e) {
      const nextComp = getComp(e.target.value) || state.competitions[0];
      f.competitionId = nextComp.id;
      f.level = nextComp.levels[0] || '';
      if (f.students.length > nextComp.teamSize) f.students = f.students.slice(0, nextComp.teamSize);
      renderAll();
    };
    if (document.getElementById('btnQuickEditSlotReg') && existingInSlot[0]) {
      document.getElementById('btnQuickEditSlotReg').onclick = function () { openCompManageEditModal(existingInSlot[0]); };
    }
    document.getElementById('regLevelSel').onchange = function (e) { f.level = e.target.value; renderAll(); };
    if (document.getElementById('btnAddStudent')) {
      document.getElementById('btnAddStudent').onclick = function () {
        if (f.students.length < comp.teamSize) { f.students.push({ name: '', photoUrl: '' }); renderAll(); }
      };
    }
    if (document.getElementById('btnAddCoach')) {
      document.getElementById('btnAddCoach').onclick = function () {
        if (f.coaches.length < 3) { f.coaches.push({ name: '', photoUrl: '' }); renderAll(); }
      };
    }
    main.querySelectorAll('.stu-name').forEach(function (inp) {
      inp.oninput = function () { f.students[Number(inp.getAttribute('data-idx'))].name = inp.value; };
    });
    main.querySelectorAll('.stu-del').forEach(function (btn) {
      btn.onclick = function () {
        const idx = Number(btn.getAttribute('data-idx'));
        const targetName = f.students[idx] && f.students[idx].name ? f.students[idx].name.trim() : '';
        const hasPhoto = Boolean(f.students[idx] && f.students[idx].photoUrl);
        openConfirmModal(
          'ยืนยันลบรายชื่อผู้เข้าแข่งขัน',
          'ต้องการลบข้อมูล' + (targetName ? ' "' + targetName + '"' : 'ผู้เข้าแข่งขันคนที่ ' + (idx + 1)) + (hasPhoto ? ' และรูปภาพ' : '') + ' ออกจากแบบฟอร์มใช่หรือไม่?',
          function () {
            if (f.students[idx] && f.students[idx].photoUrl) cleanupDraftUploads([f.students[idx].photoUrl]);
            f.students.splice(idx, 1);
            showToast('ลบข้อมูลผู้เข้าแข่งขันออกจากรายการแล้ว');
            renderAll();
          }
        );
      };
    });
    main.querySelectorAll('.stu-photo').forEach(function (inp) {
      inp.onchange = async function () {
        const file = inp.files && inp.files[0];
        if (!file) return;
        const idx = Number(inp.getAttribute('data-idx'));
        try {
          const uploadedUrl = await uploadImageFile(file, 'students', 600, 0.85, f.students[idx] ? f.students[idx].photoUrl : '');
          f.students[idx].photoUrl = uploadedUrl;
          showToast('อัปโหลดรูปถ่ายนักเรียนลงเซิร์ฟเวอร์เรียบร้อยแล้ว');
          renderAll();
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
    });
    main.querySelectorAll('.stu-photo-clear').forEach(function (btn) {
      btn.onclick = function () {
        const idx = Number(btn.getAttribute('data-idx'));
        const targetName = f.students[idx] && f.students[idx].name ? f.students[idx].name.trim() : '';
        openConfirmModal(
          'ยืนยันลบรูปภาพผู้เข้าแข่งขัน',
          'ต้องการลบรูปถ่ายของ' + (targetName ? ' "' + targetName + '"' : 'ผู้เข้าแข่งขันคนที่ ' + (idx + 1)) + ' ออกใช่หรือไม่?',
          function () {
            if (f.students[idx] && f.students[idx].photoUrl) cleanupDraftUploads([f.students[idx].photoUrl]);
            f.students[idx].photoUrl = '';
            showToast('ลบรูปถ่ายผู้เข้าแข่งขันแล้ว');
            renderAll();
          },
          'ยืนยันลบรูป'
        );
      };
    });
    main.querySelectorAll('.coach-name').forEach(function (inp) {
      inp.oninput = function () { f.coaches[Number(inp.getAttribute('data-idx'))].name = inp.value; };
    });
    main.querySelectorAll('.coach-del').forEach(function (btn) {
      btn.onclick = function () {
        const idx = Number(btn.getAttribute('data-idx'));
        const targetName = f.coaches[idx] && f.coaches[idx].name ? f.coaches[idx].name.trim() : '';
        const hasPhoto = Boolean(f.coaches[idx] && f.coaches[idx].photoUrl);
        openConfirmModal(
          'ยืนยันลบรายชื่อครูผู้ฝึกสอน',
          'ต้องการลบข้อมูล' + (targetName ? ' "' + targetName + '"' : 'ครูผู้ฝึกสอนคนที่ ' + (idx + 1)) + (hasPhoto ? ' และรูปภาพ' : '') + ' ออกจากแบบฟอร์มใช่หรือไม่?',
          function () {
            if (f.coaches[idx] && f.coaches[idx].photoUrl) cleanupDraftUploads([f.coaches[idx].photoUrl]);
            f.coaches.splice(idx, 1);
            showToast('ลบข้อมูลครูผู้ฝึกสอนออกจากรายการแล้ว');
            renderAll();
          }
        );
      };
    });
    main.querySelectorAll('.coach-photo').forEach(function (inp) {
      inp.onchange = async function () {
        const file = inp.files && inp.files[0];
        if (!file) return;
        const idx = Number(inp.getAttribute('data-idx'));
        try {
          const uploadedUrl = await uploadImageFile(file, 'coaches', 600, 0.85, f.coaches[idx] ? f.coaches[idx].photoUrl : '');
          f.coaches[idx].photoUrl = uploadedUrl;
          showToast('อัปโหลดรูปถ่ายครูผู้ฝึกสอนลงเซิร์ฟเวอร์เรียบร้อยแล้ว');
          renderAll();
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
    });
    main.querySelectorAll('.coach-photo-clear').forEach(function (btn) {
      btn.onclick = function () {
        const idx = Number(btn.getAttribute('data-idx'));
        const targetName = f.coaches[idx] && f.coaches[idx].name ? f.coaches[idx].name.trim() : '';
        openConfirmModal(
          'ยืนยันลบรูปภาพครูผู้ฝึกสอน',
          'ต้องการลบรูปถ่ายของ' + (targetName ? ' "' + targetName + '"' : 'ครูผู้ฝึกสอนคนที่ ' + (idx + 1)) + ' ออกใช่หรือไม่?',
          function () {
            if (f.coaches[idx] && f.coaches[idx].photoUrl) cleanupDraftUploads([f.coaches[idx].photoUrl]);
            f.coaches[idx].photoUrl = '';
            showToast('ลบรูปถ่ายครูผู้ฝึกสอนแล้ว');
            renderAll();
          },
          'ยืนยันลบรูป'
        );
      };
    });
    if (document.getElementById('regQSong')) {
      document.getElementById('regQSong').oninput = function (e) { f.qualifyingSong = e.target.value; };
      document.getElementById('regFSong').oninput = function (e) { f.finalSong = e.target.value; };
    }

    document.getElementById('regFormEl').onsubmit = async function (e) {
      e.preventDefault();
      try {
        const res = await apiCall('save_registration', {
          id: f.editingId,
          schoolId: f.schoolId,
          competitionId: f.competitionId,
          level: f.level,
          students: f.students,
          coaches: f.coaches,
          qualifyingSong: f.qualifyingSong,
          finalSong: f.finalSong,
        });
        resetRegForm(f.competitionId);
        showToast(res.message);
        renderAll();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };

    main.querySelectorAll('.reg-edit').forEach(function (btn) {
      btn.onclick = function () {
        const r = state.registrations.find(function (x) { return x.id === btn.getAttribute('data-id'); });
        if (!r) return;
        openCompManageEditModal(r);
      };
    });

    main.querySelectorAll('.reg-del').forEach(function (btn) {
      btn.onclick = function () {
        const regId = btn.getAttribute('data-id');
        openConfirmModal('ยืนยันยกเลิกการสมัครแข่งขัน', 'ต้องการยกเลิกการสมัครแข่งขันรายการนี้ใช่หรือไม่? (คะแนนที่เกี่ยวข้องจะถูกลบด้วย)', async function () {
          try {
            const res = await apiCall('delete_registration', { id: regId });
            showToast(res.message);
            renderAll();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      };
    });
  }

  function renderCompetitions(main) {
    const cards = state.competitions.map(function (c, idx) {
      const regCount = state.registrations.filter(function (r) { return r.competitionId === c.id; }).length;
      const lvlTags = c.levels.map(function (l) { return '<span class="badge badge-slate">' + esc(l) + '</span>'; }).join(' ');
      return '<div class="card-compact stack-sm">' +
        '<div class="row-between">' +
          '<span class="badge badge-amber">รายการที่ ' + (idx + 1) + '</span>' +
          '<span class="badge badge-emerald">' + esc(c.type) + '</span>' +
        '</div>' +
        '<h3 style="margin:0;font-size:16px;">' + esc(c.name) + '</h3>' +
        '<div class="row-wrap">' + lvlTags + '</div>' +
        '<div style="font-size:12.5px;color:#64748b;">สมัครแล้วทั้งหมด <strong>' + regCount + '</strong> ทีม/ชุด</div>' +
      '</div>';
    }).join('');
    main.innerHTML = '<div class="stack"><div class="card"><h2 style="margin:0;">📋 รายการแข่งขันทั้งหมด 10 รายการ</h2><p style="margin:4px 0 0;color:#64748b;font-size:13.5px;">' + esc(state.eventMeta.titleTh) + '</p></div><div class="grid-2">' + cards + '</div></div>';
  }

  function renderSchedule(main) {
    const isAdmin = state.authSession.role === 'admin';
    const blocks = state.competitions
      .filter(function (c) { return state.selectedCompFilter === 'all' || c.id === state.selectedCompFilter; })
      .map(function (c) {
        const levels = state.selectedLevelFilter === 'ทั้งหมด' ? c.levels : c.levels.filter(function (l) { return l === state.selectedLevelFilter; });
        if (levels.length === 0) return '';
        const rows = levels.map(function (lvl) {
          const key = c.id + '__' + lvl;
          const item = state.schedules[key] || { venue: '-', dateLabel: state.eventMeta.dateTh, timeRange: '-', notes: '-' };
          if (isAdmin && state.editingScheduleKey === key) {
            return '<tr style="background:#fffbeb;">' +
              '<td><strong>' + esc(lvl) + '</strong></td>' +
              '<td><input type="text" class="input" id="schVenue" value="' + esc(item.venue) + '" /></td>' +
              '<td><input type="text" class="input" id="schDate" value="' + esc(item.dateLabel) + '" /></td>' +
              '<td><input type="text" class="input" id="schTime" value="' + esc(item.timeRange) + '" /></td>' +
              '<td><input type="text" class="input" id="schNotes" value="' + esc(item.notes || '') + '" /></td>' +
              '<td style="white-space:nowrap;"><button type="button" class="btn btn-primary btn-xs sch-save" data-key="' + esc(key) + '">บันทึก</button> <button type="button" class="btn btn-outline btn-xs sch-cancel">ยกเลิก</button></td>' +
            '</tr>';
          }
          return '<tr>' +
            '<td><strong>' + esc(lvl) + '</strong></td>' +
            '<td>' + esc(item.venue) + '</td>' +
            '<td>' + esc(item.dateLabel) + '</td>' +
            '<td>' + esc(item.timeRange) + '</td>' +
            '<td>' + esc(item.notes || '-') + '</td>' +
            (isAdmin ? '<td><button type="button" class="btn btn-outline btn-xs sch-edit" data-key="' + esc(key) + '">แก้ไข</button></td>' : '') +
          '</tr>';
        }).join('');
        return '<div class="card stack-sm"><h3 style="margin:0;">' + esc(c.name) + ' <span class="badge badge-amber">' + esc(c.type) + '</span></h3><div class="table-wrap"><table class="data-table"><thead><tr><th>ระดับชั้น</th><th>สถานที่</th><th>วันที่</th><th>เวลา</th><th>หมายเหตุ</th>' + (isAdmin ? '<th>จัดการ</th>' : '') + '</tr></thead><tbody>' + rows + '</tbody></table></div></div>';
      }).join('');

    main.innerHTML =
      '<div class="stack">' +
        '<div class="card row-between">' +
          '<div><h2 style="margin:0;">📅 ตารางการแข่งขันและสถานที่แข่งขัน</h2></div>' +
          '<div class="row-wrap">' +
            '<select class="select" style="width:auto;" id="schFilterComp"><option value="all">ทุกกิจกรรม</option>' + state.competitions.map(function (c) { return '<option value="' + esc(c.id) + '"' + (state.selectedCompFilter === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select>' +
            '<button type="button" class="btn btn-primary btn-sm" id="btnPrintSchedule">🖨 พิมพ์ตารางแข่งขัน</button>' +
          '</div>' +
        '</div>' +
        blocks +
      '</div>';

    document.getElementById('schFilterComp').onchange = function (e) { state.selectedCompFilter = e.target.value; renderAll(); };
    document.getElementById('btnPrintSchedule').onclick = function () { printScheduleReport(state.selectedCompFilter, state.selectedLevelFilter); };
    main.querySelectorAll('.sch-edit').forEach(function (btn) {
      btn.onclick = function () { state.editingScheduleKey = btn.getAttribute('data-key'); renderAll(); };
    });
    main.querySelectorAll('.sch-cancel').forEach(function (btn) {
      btn.onclick = function () { state.editingScheduleKey = null; renderAll(); };
    });
    main.querySelectorAll('.sch-save').forEach(function (btn) {
      btn.onclick = async function () {
        try {
          const res = await apiCall('save_schedule', {
            key: btn.getAttribute('data-key'),
            venue: document.getElementById('schVenue').value,
            dateLabel: document.getElementById('schDate').value,
            timeRange: document.getElementById('schTime').value,
            notes: document.getElementById('schNotes').value,
          });
          state.editingScheduleKey = null;
          showToast(res.message);
          renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    });
  }

  function renderDocuments(main) {
    const isAdmin = state.authSession.role === 'admin';
    const visibleDocsMeta = isAdmin
      ? DOCUMENT_META
      : DOCUMENT_META.filter(function (m) {
          const item = state.documents && state.documents[m.key];
          return !item || item.visible !== false;
        });
    const uploadedCount = visibleDocsMeta.filter(function (m) {
      return Boolean(state.documents && state.documents[m.key] && state.documents[m.key].fileUrl);
    }).length;
    const totalDownloadsCount = visibleDocsMeta.reduce(function (sum, m) {
      const d = state.documents && state.documents[m.key];
      return sum + (d ? Math.max(0, Number(d.downloadCount || 0)) : 0);
    }, 0);
    const totalPreviewsCount = visibleDocsMeta.reduce(function (sum, m) {
      const d = state.documents && state.documents[m.key];
      return sum + (d ? Math.max(0, Number(d.previewCount || 0)) : 0);
    }, 0);

    main.innerHTML =
      '<div class="stack">' +
        '<div class="hero-card row-between">' +
          '<div>' +
            '<div class="hero-badge">📥 ศูนย์เอกสารทางการ</div>' +
            '<h2 class="hero-title" style="margin:8px 0 4px;">ดาวน์โหลดเอกสารประกอบการแข่งขัน</h2>' +
            '<p style="margin:0;color:#d1fae5;font-size:13.5px;">แยกดูตัวอย่างเอกสารและนับสถิติการดาวน์โหลด/เข้าดูตัวอย่างครบถ้วนเป็นรายเอกสารแต่ละรายการ' + (isAdmin ? ' • ผู้ดูแลระบบสามารถอัปโหลด/เปลี่ยน/ลบ/กำหนดการมองเห็นแต่ละรายการได้ที่นี่' : '') + '</p>' +
          '</div>' +
          '<div class="row-wrap" style="gap:10px;">' +
            '<div style="background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.22);border-radius:16px;padding:12px 18px;text-align:center;">' +
              '<div style="font-size:11.5px;color:#d1fae5;">เอกสารพร้อมใช้งาน</div>' +
              '<div style="font-size:22px;font-weight:800;color:#fde68a;">' + uploadedCount + ' / ' + visibleDocsMeta.length + '</div>' +
            '</div>' +
            '<div style="background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.22);border-radius:16px;padding:12px 18px;text-align:center;">' +
              '<div style="font-size:11.5px;color:#d1fae5;">ดาวน์โหลดรวม</div>' +
              '<div style="font-size:22px;font-weight:800;color:#fff;"><span id="docTotalDownloadsVal">' + totalDownloadsCount.toLocaleString() + '</span> <span style="font-size:12px;font-weight:700;color:#d1fae5;">ครั้ง</span></div>' +
            '</div>' +
            '<div style="background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.22);border-radius:16px;padding:12px 18px;text-align:center;">' +
              '<div style="font-size:11.5px;color:#d1fae5;">ดูตัวอย่างรวม</div>' +
              '<div style="font-size:22px;font-weight:800;color:#bae6fd;"><span id="docTotalPreviewsVal">' + totalPreviewsCount.toLocaleString() + '</span> <span style="font-size:12px;font-weight:700;color:#d1fae5;">ครั้ง</span></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        (visibleDocsMeta.length === 0
          ? '<div class="card" style="text-align:center;padding:36px 20px;"><div style="font-size:28px;margin-bottom:8px;">🙈</div><strong>ขณะนี้ยังไม่มีรายการเอกสารที่เปิดแสดงผล</strong><div style="font-size:13px;color:#64748b;margin-top:4px;">ผู้ดูแลระบบได้ปิดการแสดงผลเอกสารชั่วคราว</div></div>'
          : '<div class="grid-3">' +
          visibleDocsMeta.map(function (meta) {
            const doc = (state.documents && state.documents[meta.key]) || {};
            const hasFile = Boolean(doc.fileUrl);
            const isVisible = doc.visible !== false;
            const isPdf = doc.mimeType === 'application/pdf' || /\.pdf$/i.test(doc.fileUrl || '');
            const previewUrl = hasFile ? (getPhpDocUrl(meta.key, false) + '&v=' + encodeURIComponent(doc.updatedAt || '1')) : '';
            const downloadUrl = hasFile ? getPhpDocUrl(meta.key, true) : '';
            const dlCount = Math.max(0, Number(doc.downloadCount || 0));
            const pvCount = Math.max(0, Number(doc.previewCount || 0));
            return '<div class="card stack" style="justify-content:space-between;' + (isAdmin && !isVisible ? 'border-color:#fecdd3;background:#fff1f2;' : '') + '">' +
              '<div class="stack-sm">' +
                '<div class="row-between" style="align-items:flex-start;">' +
                  '<div><h3 style="margin:2px 0 0;">' + esc(meta.title) + '</h3></div>' +
                  '<div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">' +
                    '<span class="badge ' + (hasFile ? 'badge-emerald' : 'badge-slate') + '">' + (hasFile ? 'พร้อมใช้งาน' : 'รออัปโหลด') + '</span>' +
                    (isAdmin ? '<span class="badge ' + (isVisible ? 'badge-sky' : 'badge-rose') + '">' + (isVisible ? '👁 แสดงในเมนู' : '🙈 ซ่อนจากผู้ใช้') + '</span>' : '') +
                  '</div>' +
                '</div>' +
                '<p style="margin:0;font-size:13px;color:#64748b;line-height:1.55;">' + esc(meta.desc) + '</p>' +
                (hasFile
                  ? '<div class="card-compact stack-sm" style="background:#f8fafc;">' +
                      (!isPdf
                        ? '<button type="button" class="doc-preview" data-key="' + esc(meta.key) + '" style="border:1px solid #e2e8f0;background:#fff;border-radius:10px;padding:4px;cursor:pointer;width:100%;"><img src="' + esc(previewUrl) + '" alt="' + esc(meta.title) + '" style="width:100%;height:150px;object-fit:contain;border-radius:8px;" /></button>'
                        : '<button type="button" class="doc-preview" data-key="' + esc(meta.key) + '" style="border:1px solid #fecdd3;background:#fff1f2;border-radius:12px;padding:12px;display:flex;align-items:center;gap:10px;text-align:left;cursor:pointer;width:100%;"><span style="background:#e11d48;color:#fff;font-weight:800;font-size:12px;padding:8px 10px;border-radius:10px;">PDF</span><span style="min-width:0;flex:1;"><strong style="display:block;font-size:12.5px;color:#0f172a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(doc.fileName || meta.title) + '</strong><span style="font-size:11.5px;color:#be123c;font-weight:700;">คลิกเพื่อดูตัวอย่างเอกสาร "' + esc(meta.title) + '"</span></span></button>') +
                      '<div class="row-between" style="font-size:11.5px;color:#64748b;"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:65%;">ไฟล์: ' + esc(doc.fileName || '-') + '</span><strong>' + (isPdf ? 'PDF' : 'รูปภาพ') + ' • ' + esc(formatDocBytes(doc.fileSize)) + '</strong></div>' +
                      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding-top:6px;border-top:1px solid #e2e8f0;">' +
                        '<div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;padding:5px 8px;display:flex;justify-content:space-between;align-items:center;font-size:11.5px;"><span style="font-weight:700;color:#047857;">⬇ ดาวน์โหลด</span><strong style="color:#065f46;"><span class="doc-dl-count" data-key="' + esc(meta.key) + '">' + dlCount.toLocaleString() + '</span> ครั้ง</strong></div>' +
                        '<div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;padding:5px 8px;display:flex;justify-content:space-between;align-items:center;font-size:11.5px;"><span style="font-weight:700;color:#0369a1;">👁 ดูตัวอย่าง</span><strong style="color:#0c4a6e;"><span class="doc-pv-count" data-key="' + esc(meta.key) + '">' + pvCount.toLocaleString() + '</span> ครั้ง</strong></div>' +
                      '</div>' +
                    '</div>'
                  : '<div style="border:1px dashed #cbd5e1;border-radius:12px;padding:24px 12px;text-align:center;font-size:12.5px;color:#94a3b8;background:#f8fafc;">ผู้ดูแลระบบยังไม่ได้อัปโหลดเอกสารรายการนี้</div>') +
              '</div>' +
              '<div class="stack-sm">' +
                '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
                  '<button type="button" class="btn btn-sky btn-sm doc-preview" data-key="' + esc(meta.key) + '"' + (hasFile ? '' : ' disabled') + '>👁 ดูตัวอย่างเอกสาร</button>' +
                  (hasFile
                    ? '<a href="' + esc(downloadUrl) + '" download="' + esc(doc.fileName || meta.title) + '" class="btn btn-primary btn-sm doc-download-link" data-key="' + esc(meta.key) + '" style="text-align:center;">⬇ ดาวน์โหลด</a>'
                    : '<button type="button" class="btn btn-outline btn-sm" disabled>⬇ ดาวน์โหลด</button>') +
                '</div>' +
                (isAdmin
                  ? '<div class="stack-sm">' +
                      '<div class="row-wrap">' +
                        '<label class="btn btn-amber btn-xs" style="flex:1;text-align:center;cursor:pointer;">⬆ ' + (hasFile ? 'เปลี่ยนไฟล์เอกสาร' : 'อัปโหลด (PDF/ภาพ)') + '<input type="file" accept=".pdf,application/pdf,image/png,image/jpeg,image/gif,image/webp" class="hidden doc-upload" data-key="' + esc(meta.key) + '" /></label>' +
                        (hasFile ? '<button type="button" class="btn btn-rose btn-xs doc-del" data-key="' + esc(meta.key) + '">ลบ</button>' : '') +
                      '</div>' +
                      '<button type="button" class="btn ' + (isVisible ? 'btn-rose' : 'btn-primary') + ' btn-xs doc-vis-toggle" data-key="' + esc(meta.key) + '" data-visible="' + (isVisible ? '1' : '0') + '" style="width:100%;">' + (isVisible ? '🙈 ซ่อนรายการนี้จากเมนูดาวน์โหลด' : '👁 เปิดแสดงผลรายการนี้ในเมนูดาวน์โหลด') + '</button>' +
                    '</div>'
                  : '') +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>') +
        (visibleDocsMeta.length > 0
          ? '<div class="card stack-sm">' +
              '<div class="row-between" style="flex-wrap:wrap;gap:6px;">' +
                '<strong style="font-size:14.5px;color:#0f172a;">📊 สถิติการดาวน์โหลดและดูตัวอย่าง แยกเป็นแต่ละเอกสาร</strong>' +
                '<span style="font-size:12px;color:#64748b;">นับแยกเฉพาะแต่ละรายการเอกสาร</span>' +
              '</div>' +
              '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;">' +
                visibleDocsMeta.map(function (meta) {
                  const doc = (state.documents && state.documents[meta.key]) || {};
                  const hasFile = Boolean(doc.fileUrl);
                  const dlCount = Math.max(0, Number(doc.downloadCount || 0));
                  const pvCount = Math.max(0, Number(doc.previewCount || 0));
                  return '<div style="border:1px solid ' + (hasFile ? '#a7f3d0' : '#e2e8f0') + ';background:#f8fafc;border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:8px;">' +
                    '<div class="row-between" style="gap:6px;"><strong style="font-size:12.5px;color:#0f172a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(meta.title) + '</strong><span class="badge ' + (hasFile ? 'badge-emerald' : 'badge-slate') + '" style="font-size:10px;padding:2px 6px;">' + (hasFile ? 'พร้อม' : 'รอไฟล์') + '</span></div>' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;text-align:center;">' +
                      '<div style="background:#fff;border:1px solid #d1fae5;border-radius:10px;padding:4px 6px;"><div style="font-size:10px;color:#64748b;">ดาวน์โหลด</div><strong class="doc-dl-count" data-key="' + esc(meta.key) + '" style="font-size:13.5px;color:#047857;">' + dlCount.toLocaleString() + '</strong></div>' +
                      '<div style="background:#fff;border:1px solid #bae6fd;border-radius:10px;padding:4px 6px;"><div style="font-size:10px;color:#64748b;">ดูตัวอย่าง</div><strong class="doc-pv-count" data-key="' + esc(meta.key) + '" style="font-size:13.5px;color:#0369a1;">' + pvCount.toLocaleString() + '</strong></div>' +
                    '</div>' +
                  '</div>';
                }).join('') +
              '</div>' +
            '</div>'
          : '') +
      '</div>';

    main.querySelectorAll('.doc-preview').forEach(function (btn) {
      btn.onclick = function () { openDocumentPreviewModal(btn.getAttribute('data-key')); };
    });
    main.querySelectorAll('.doc-download-link').forEach(function (lnk) {
      lnk.onclick = function () { trackPhpDocDownloadLocal(lnk.getAttribute('data-key')); };
    });
    main.querySelectorAll('.doc-upload').forEach(function (inp) {
      inp.onchange = async function () {
        const f = inp.files && inp.files[0];
        inp.value = '';
        if (!f) return;
        try {
          const res = await uploadDocumentFile(inp.getAttribute('data-key'), f);
          showToast(res.message || 'อัปโหลดเอกสารเรียบร้อยแล้ว');
          renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    });
    main.querySelectorAll('.doc-del').forEach(function (btn) {
      btn.onclick = function () {
        const docKey = btn.getAttribute('data-key');
        openConfirmModal('ยืนยันลบไฟล์เอกสาร', 'ต้องการลบไฟล์เอกสารรายการนี้ออกจากระบบใช่หรือไม่?', async function () {
          try {
            const res = await deleteDocumentFile(docKey);
            showToast(res.message || 'ลบไฟล์เอกสารเรียบร้อยแล้ว');
            renderAll();
          } catch (err) { showToast(err.message, 'error'); }
        });
      };
    });
    main.querySelectorAll('.doc-vis-toggle').forEach(function (btn) {
      btn.onclick = async function () {
        const key = btn.getAttribute('data-key');
        const nextVisible = btn.getAttribute('data-visible') !== '1';
        try {
          const res = await toggleDocumentVisibility(key, nextVisible);
          showToast(res.message || 'อัปเดตการมองเห็นเอกสารเรียบร้อยแล้ว');
          renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    });
  }

  function renderBySchool(main) {
    const isAdmin = state.authSession.role === 'admin';
    const isSchool = state.authSession.role === 'school';
    if (!isAdmin && !isSchool) { main.innerHTML = '<div class="card">กรุณาเข้าสู่ระบบ</div>'; return; }

    const targetSchools = isSchool
      ? state.schools.filter(function (s) { return s.id === state.authSession.schoolId; })
      : (state.selectedSchoolFilter === 'all' ? state.schools : state.schools.filter(function (s) { return s.id === state.selectedSchoolFilter; }));

    const canModify = isAdmin || (isSchool && state.registrationOpen);
    const cards = targetSchools.map(function (sch) {
      const schRegs = state.registrations.filter(function (r) { return r.schoolId === sch.id; });
      const rows = schRegs.map(function (r) {
        const comp = getComp(r.competitionId);
        return '<tr>' +
          '<td><strong>' + esc(comp ? comp.name : '-') + '</strong><div style="font-size:12px;color:#64748b;">' + esc(r.level) + '</div></td>' +
          '<td>' + esc((r.students || []).map(function (s) { return s.name; }).join(', ')) + '</td>' +
          '<td>' + esc((r.coaches || []).map(function (c) { return typeof c === 'string' ? c : c.name; }).join(', ')) + '</td>' +
          (canModify
            ? '<td style="white-space:nowrap;"><button type="button" class="btn btn-outline btn-xs bysch-edit" data-id="' + esc(r.id) + '">✏ แก้ไข</button> <button type="button" class="btn btn-rose btn-xs bysch-del" data-id="' + esc(r.id) + '">ยกเลิกการสมัครแข่งขัน</button></td>'
            : '') +
        '</tr>';
      }).join('');
      return '<div class="card stack-sm">' +
        '<div class="row-between">' +
          '<div><h3 style="margin:0;">🏫 ' + esc(sch.name) + '</h3><div style="font-size:12.5px;color:#64748b;">รหัส: ' + esc(sch.schoolCode) + ' • ผอ.: ' + esc(sch.director) + ' • สมัคร ' + schRegs.length + ' รายการ</div></div>' +
          '<button type="button" class="btn btn-primary btn-sm print-sch-btn" data-id="' + esc(sch.id) + '">🖨 พิมพ์รายละเอียดการแข่งขัน</button>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>กิจกรรม / ระดับชั้น</th><th>ผู้เข้าแข่งขัน</th><th>ครูผู้ฝึกสอน</th>' + (canModify ? '<th>จัดการ</th>' : '') + '</tr></thead><tbody>' +
          (rows || '<tr><td colspan="' + (canModify ? 4 : 3) + '" style="text-align:center;color:#94a3b8;padding:18px;">ยังไม่มีรายการสมัครแข่งขัน</td></tr>') +
        '</tbody></table></div>' +
      '</div>';
    }).join('');

    main.innerHTML =
      '<div class="stack">' +
        '<div class="card row-between">' +
          '<div><h2 style="margin:0;">🏫 รายชื่อผู้เข้าแข่งขันแยกตามโรงเรียน</h2></div>' +
          '<div class="row-wrap">' +
            (isAdmin ? '<select class="select" style="width:auto;" id="bySchFilter"><option value="all">ทุกโรงเรียน</option>' + state.schools.map(function (s) { return '<option value="' + esc(s.id) + '"' + (state.selectedSchoolFilter === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>' : '') +
            '<button type="button" class="btn btn-amber btn-sm" id="btnPrintAllSch">🖨 พิมพ์รายละเอียดทั้งหมด</button>' +
          '</div>' +
        '</div>' +
        cards +
      '</div>';

    if (document.getElementById('bySchFilter')) {
      document.getElementById('bySchFilter').onchange = function (e) { state.selectedSchoolFilter = e.target.value; renderAll(); };
    }
    document.getElementById('btnPrintAllSch').onclick = function () { printBySchoolDetails(); };
    main.querySelectorAll('.print-sch-btn').forEach(function (btn) {
      btn.onclick = function () { printBySchoolDetails(btn.getAttribute('data-id')); };
    });
    main.querySelectorAll('.bysch-edit').forEach(function (btn) {
      btn.onclick = function () {
        const r = state.registrations.find(function (x) { return x.id === btn.getAttribute('data-id'); });
        if (!r) return;
        state.regForm = {
          editingId: r.id,
          schoolId: r.schoolId,
          competitionId: r.competitionId,
          level: r.level,
          students: (r.students || []).map(function (s) { return { name: s.name || '', photoUrl: s.photoUrl || '' }; }),
          coaches: (r.coaches || []).map(function (c) { return typeof c === 'string' ? { name: c, photoUrl: '' } : { name: c.name || '', photoUrl: c.photoUrl || '' }; }),
          qualifyingSong: r.qualifyingSong || '',
          finalSong: r.finalSong || '',
        };
        state.activeMenu = 'register';
        renderAll();
      };
    });
    main.querySelectorAll('.bysch-del').forEach(function (btn) {
      btn.onclick = function () {
        const regId = btn.getAttribute('data-id');
        openConfirmModal('ยืนยันยกเลิกการสมัครแข่งขัน', 'ต้องการยกเลิกการสมัครแข่งขันรายการนี้ใช่หรือไม่?', async function () {
          try {
            const res = await apiCall('delete_registration', { id: regId });
            showToast(res.message);
            renderAll();
          } catch (err) { showToast(err.message, 'error'); }
        });
      };
    });
  }

  function renderByActivity(main) {
    const isAdmin = state.authSession.role === 'admin';
    const isSchool = state.authSession.role === 'school';
    if (!isAdmin && !isSchool) { main.innerHTML = '<div class="card">กรุณาเข้าสู่ระบบ</div>'; return; }

    // School sees ONLY activities & levels that the school has registered for
    const blocks = [];
    state.competitions.forEach(function (comp) {
      if (state.selectedCompFilter !== 'all' && comp.id !== state.selectedCompFilter) return;
      comp.levels.forEach(function (lvl) {
        if (state.selectedLevelFilter !== 'ทั้งหมด' && lvl !== state.selectedLevelFilter) return;
        const regs = state.registrations.filter(function (r) {
          if (r.competitionId !== comp.id || r.level !== lvl) return false;
          if (isSchool) return r.schoolId === state.authSession.schoolId;
          return state.selectedSchoolFilter === 'all' || r.schoolId === state.selectedSchoolFilter;
        });
        if (regs.length === 0) return;
        blocks.push(
          '<div class="card-compact stack-sm">' +
            '<div class="row-between">' +
              '<div><span class="badge badge-amber">' + esc(lvl) + '</span><h3 style="margin:6px 0 0;font-size:16px;">' + esc(comp.name) + '</h3><div style="font-size:12.5px;color:#64748b;">จำนวนทีมที่สมัคร: <strong>' + regs.length + '</strong> ทีม</div></div>' +
              '<div class="row-wrap">' +
                '<button type="button" class="btn btn-outline btn-sm act-view" data-comp="' + esc(comp.id) + '" data-lvl="' + esc(lvl) + '">👁 ดูรายละเอียด</button>' +
                '<button type="button" class="btn btn-primary btn-sm act-print" data-comp="' + esc(comp.id) + '" data-lvl="' + esc(lvl) + '">🖨 พิมพ์</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      });
    });

    const visibleComps = isSchool
      ? state.competitions.filter(function (c) { return state.registrations.some(function (r) { return r.schoolId === state.authSession.schoolId && r.competitionId === c.id; }); })
      : state.competitions;

    main.innerHTML =
      '<div class="stack">' +
        '<div class="card row-between">' +
          '<div><h2 style="margin:0;">🗂 รายชื่อผู้เข้าแข่งขันแยกตามกิจกรรม</h2>' + (isSchool ? '<p style="margin:4px 0 0;font-size:13px;color:#64748b;">แสดงเฉพาะกิจกรรมและระดับชั้นที่โรงเรียนของท่านสมัครเข้าร่วม</p>' : '') + '</div>' +
          '<div class="row-wrap">' +
            '<select class="select" style="width:auto;" id="actCompFilter"><option value="all">ทุกกิจกรรม</option>' + visibleComps.map(function (c) { return '<option value="' + esc(c.id) + '"' + (state.selectedCompFilter === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select>' +
            '<button type="button" class="btn btn-amber btn-sm" id="btnPrintAllAct">🖨 พิมพ์รายละเอียดทั้งหมด</button>' +
          '</div>' +
        '</div>' +
        (blocks.length > 0 ? '<div class="grid-2">' + blocks.join('') + '</div>' : '<div class="card" style="text-align:center;color:#94a3b8;">ไม่พบรายการสมัครแข่งขันตามเงื่อนไขที่เลือก</div>') +
      '</div>';

    document.getElementById('actCompFilter').onchange = function (e) { state.selectedCompFilter = e.target.value; renderAll(); };
    document.getElementById('btnPrintAllAct').onclick = function () { printByActivityDetails(state.selectedCompFilter, state.selectedLevelFilter); };
    main.querySelectorAll('.act-print').forEach(function (btn) {
      btn.onclick = function () { printByActivityDetails(btn.getAttribute('data-comp'), btn.getAttribute('data-lvl')); };
    });
    main.querySelectorAll('.act-view').forEach(function (btn) {
      btn.onclick = function () {
        const compId = btn.getAttribute('data-comp');
        const lvl = btn.getAttribute('data-lvl');
        const comp = getComp(compId);
        const regs = state.registrations.filter(function (r) {
          if (r.competitionId !== compId || r.level !== lvl) return false;
          return isSchool ? r.schoolId === state.authSession.schoolId : true;
        });
        const mc = document.getElementById('modalContainer');
        mc.innerHTML =
          '<div class="modal-backdrop" id="actDetailBackdrop"><div class="modal-box"><div class="modal-header"><div><strong>' + esc(comp ? comp.name : '') + '</strong><div style="font-size:12px;">' + esc(lvl) + '</div></div><button type="button" class="btn btn-rose-solid btn-sm" id="btnCloseActModal">ปิด</button></div><div class="modal-body"><div class="table-wrap"><table class="data-table"><thead><tr><th>โรงเรียน</th><th>ผู้เข้าแข่งขัน</th><th>ครูผู้ฝึกสอน</th></tr></thead><tbody>' +
            regs.map(function (r) {
              const sch = getSchool(r.schoolId);
              return '<tr><td><strong>' + esc(sch ? sch.name : '-') + '</strong></td><td>' + esc((r.students || []).map(function (s) { return s.name; }).join(', ')) + '</td><td>' + esc((r.coaches || []).map(function (c) { return typeof c === 'string' ? c : c.name; }).join(', ')) + '</td></tr>';
            }).join('') +
          '</tbody></table></div></div></div></div>';
        document.getElementById('actDetailBackdrop').onclick = function (e) { if (e.target.id === 'actDetailBackdrop') mc.innerHTML = ''; };
        document.getElementById('btnCloseActModal').onclick = function () { mc.innerHTML = ''; };
      };
    });
  }

  function renderSchoolRegistrationSummary(main) {
    const canView = state.authSession.role === 'admin' || state.authSession.role === 'manager';
    if (!canView) {
      main.innerHTML =
        '<div class="card" style="text-align:center;padding:32px;">' +
          '<div style="font-size:28px;margin-bottom:8px;">🔒</div>' +
          '<div style="font-weight:700;color:#1e293b;margin-bottom:12px;">เมนูนี้สำหรับผู้จัดการแข่งขันและผู้ดูแลระบบเท่านั้น</div>' +
          '<button type="button" class="btn btn-amber btn-sm" id="btnSchSumLogin">เข้าสู่ระบบ</button>' +
        '</div>';
      const btnLogin = document.getElementById('btnSchSumLogin');
      if (btnLogin) btnLogin.onclick = function () { selectMenu('login'); };
      return;
    }

    const compOrderMap = {};
    state.competitions.forEach(function (c, idx) { compOrderMap[c.id] = idx; });

    const queryText = String(state.schoolRegSummarySearch || '').trim().toLowerCase();
    const compFilter = state.schoolRegSummaryCompFilter || 'all';
    const statusFilter = state.schoolRegSummaryStatusFilter || 'registered';

    const allSchoolSummaries = state.schools
      .slice()
      .sort(function (a, b) {
        return String(a.name || '').localeCompare(String(b.name || ''), 'th');
      })
      .map(function (sch) {
        const allRegs = state.registrations
          .filter(function (r) { return r.schoolId === sch.id; })
          .slice()
          .sort(function (a, b) {
            const ca = Object.prototype.hasOwnProperty.call(compOrderMap, a.competitionId) ? compOrderMap[a.competitionId] : 999;
            const cb = Object.prototype.hasOwnProperty.call(compOrderMap, b.competitionId) ? compOrderMap[b.competitionId] : 999;
            if (ca !== cb) return ca - cb;
            return String(a.level || '').localeCompare(String(b.level || ''), 'th');
          });
        const regs = compFilter === 'all'
          ? allRegs
          : allRegs.filter(function (r) { return r.competitionId === compFilter; });
        return {
          school: sch,
          allRegsCount: allRegs.length,
          regs: regs,
        };
      });

    const totalRegisteredSchoolsCount = allSchoolSummaries.filter(function (item) { return item.allRegsCount > 0; }).length;
    const totalUnregisteredSchoolsCount = Math.max(0, state.schools.length - totalRegisteredSchoolsCount);

    const filteredSummaries = allSchoolSummaries.filter(function (item) {
      if (compFilter !== 'all') {
        if (item.regs.length === 0) return false;
      } else {
        if (statusFilter === 'registered' && item.allRegsCount === 0) return false;
        if (statusFilter === 'unregistered' && item.allRegsCount > 0) return false;
      }
      if (!queryText) return true;
      const schName = String(item.school.name || '').toLowerCase();
      const schCode = String(item.school.schoolCode || '').toLowerCase();
      if (schName.indexOf(queryText) !== -1 || schCode.indexOf(queryText) !== -1) {
        return true;
      }
      return item.regs.some(function (r) {
        const comp = getComp(r.competitionId);
        const compName = String(comp ? comp.name : '').toLowerCase();
        const lvl = String(r.level || '').toLowerCase();
        return compName.indexOf(queryText) !== -1 || lvl.indexOf(queryText) !== -1;
      });
    });

    const filteredTotalRegs = filteredSummaries.reduce(function (sum, item) { return sum + item.regs.length; }, 0);

    const rowsHtml = filteredSummaries.map(function (item, idx) {
      const sch = item.school;
      if (item.regs.length === 0) {
        return '<tr>' +
          '<td style="text-align:center;font-weight:700;color:#64748b;vertical-align:top;border-bottom:2px solid #e2e8f0;">' + (idx + 1) + '</td>' +
          '<td style="vertical-align:top;border-bottom:2px solid #e2e8f0;">' +
            '<div style="font-weight:700;color:#0f172a;font-size:13.5px;">' + esc(sch.name || '-') + '</div>' +
            '<div style="font-size:12px;color:#64748b;margin-top:2px;">รหัส: ' + esc(sch.schoolCode || '-') + '</div>' +
          '</td>' +
          '<td style="text-align:center;vertical-align:top;white-space:nowrap;border-bottom:2px solid #e2e8f0;"><span class="badge" style="background:#f1f5f9;color:#64748b;border-color:#e2e8f0;">ยังไม่สมัคร</span></td>' +
          '<td style="vertical-align:top;color:#94a3b8;font-style:italic;border-bottom:2px solid #e2e8f0;">ยังไม่มีรายการสมัครแข่งขัน</td>' +
          '<td style="vertical-align:top;color:#94a3b8;border-bottom:2px solid #e2e8f0;">-</td>' +
        '</tr>';
      }
      const spanCount = item.regs.length;
      return item.regs.map(function (reg, rIdx) {
        const comp = getComp(reg.competitionId);
        const isLast = rIdx === spanCount - 1;
        const rowBorder = isLast ? 'border-bottom:2px solid #cbd5e1;' : 'border-bottom:1px solid #f1f5f9;';
        const firstCells = rIdx === 0
          ? '<td rowspan="' + spanCount + '" style="text-align:center;font-weight:700;color:#64748b;vertical-align:top;background:#fff;border-bottom:2px solid #cbd5e1;">' + (idx + 1) + '</td>' +
            '<td rowspan="' + spanCount + '" style="vertical-align:top;background:#fff;border-bottom:2px solid #cbd5e1;">' +
              '<div style="font-weight:700;color:#0f172a;font-size:13.5px;">' + esc(sch.name || '-') + '</div>' +
              '<div style="font-size:12px;color:#64748b;margin-top:2px;">รหัส: ' + esc(sch.schoolCode || '-') + '</div>' +
            '</td>' +
            '<td rowspan="' + spanCount + '" style="text-align:center;vertical-align:top;white-space:nowrap;background:#fff;border-bottom:2px solid #cbd5e1;">' +
              '<span class="badge" style="background:#ecfdf5;color:#047857;border-color:#a7f3d0;font-weight:700;">✓ ' + item.regs.length + ' รายการ</span>' +
            '</td>'
          : '';
        return '<tr>' +
          firstCells +
          '<td style="vertical-align:top;font-weight:600;color:#1e293b;' + rowBorder + '"><span style="color:#b45309;margin-right:6px;">' + (rIdx + 1) + '.</span>' + esc(comp ? comp.name : '-') + '</td>' +
          '<td style="vertical-align:top;white-space:nowrap;' + rowBorder + '"><span class="badge" style="background:#f8fafc;color:#334155;border-color:#cbd5e1;">' + esc(reg.level || '-') + '</span></td>' +
        '</tr>';
      }).join('');
    }).join('');

    main.innerHTML =
      '<div class="stack">' +
        '<div class="card row-between">' +
          '<div>' +
            '<h2 style="margin:0;">📑 สรุปการสมัครแต่ละโรงเรียน</h2>' +
            '<p style="margin:4px 0 0;font-size:13px;color:#64748b;">ตารางสรุปรายชื่อสถานศึกษา จำนวนรายการ และกิจกรรมพร้อมระดับที่สมัครแข่งขัน สำหรับผู้จัดการแข่งขันและผู้ดูแลระบบ</p>' +
          '</div>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-outline btn-sm" id="btnExportSchSummaryCsv">⬇ ส่งออก CSV</button>' +
            '<button type="button" class="btn btn-amber btn-sm" id="btnPrintSchSummaryList">🖨 พิมพ์ตารางสรุป</button>' +
          '</div>' +
        '</div>' +
        '<div class="grid-3">' +
          '<div class="card" style="padding:14px;">' +
            '<div style="font-size:12px;font-weight:700;color:#64748b;">โรงเรียนที่สมัครแล้ว</div>' +
            '<div style="font-size:22px;font-weight:800;color:#047857;margin-top:4px;">' + totalRegisteredSchoolsCount + ' <span style="font-size:12px;font-weight:600;color:#64748b;">/ ' + state.schools.length + ' โรงเรียน</span></div>' +
            '<div style="font-size:11.5px;color:#64748b;margin-top:2px;">ยังไม่สมัคร ' + totalUnregisteredSchoolsCount + ' โรงเรียน</div>' +
          '</div>' +
          '<div class="card" style="padding:14px;">' +
            '<div style="font-size:12px;font-weight:700;color:#64748b;">สถานศึกษาที่แสดงตามตัวกรอง</div>' +
            '<div style="font-size:22px;font-weight:800;color:#0f172a;margin-top:4px;">' + filteredSummaries.length + ' <span style="font-size:12px;font-weight:600;color:#64748b;">โรงเรียน</span></div>' +
            '<div style="font-size:11.5px;color:#64748b;margin-top:2px;">' + (compFilter === 'all' ? 'แสดงทุกกิจกรรมที่สมัคร' : 'กรองเฉพาะกิจกรรมที่เลือก') + '</div>' +
          '</div>' +
          '<div class="card" style="padding:14px;">' +
            '<div style="font-size:12px;font-weight:700;color:#b45309;">จำนวนรายการที่สมัครรวม</div>' +
            '<div style="font-size:22px;font-weight:800;color:#b45309;margin-top:4px;">' + filteredTotalRegs + ' <span style="font-size:12px;font-weight:600;color:#d97706;">รายการ</span></div>' +
            '<div style="font-size:11.5px;color:#64748b;margin-top:2px;">รวมทุกระดับในตัวกรองปัจจุบัน</div>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="grid-3">' +
            '<div>' +
              '<label style="display:block;font-size:12px;font-weight:700;color:#475569;margin-bottom:4px;">ค้นหาสถานศึกษา / กิจกรรม / ระดับ</label>' +
              '<input type="text" class="input" id="schRegSumSearchInp" value="' + esc(state.schoolRegSummarySearch) + '" placeholder="พิมพ์ชื่อโรงเรียน รหัส กิจกรรม หรือระดับ..." />' +
            '</div>' +
            '<div>' +
              '<label style="display:block;font-size:12px;font-weight:700;color:#475569;margin-bottom:4px;">กรองสถานะการสมัคร</label>' +
              '<select class="select" id="schRegSumStatusSel"' + (compFilter !== 'all' ? ' disabled' : '') + '>' +
                '<option value="registered"' + (statusFilter === 'registered' ? ' selected' : '') + '>เฉพาะโรงเรียนที่สมัครแข่งขันแล้ว (' + totalRegisteredSchoolsCount + ')</option>' +
                '<option value="all"' + (statusFilter === 'all' ? ' selected' : '') + '>ทุกโรงเรียนทั้งหมด (' + state.schools.length + ')</option>' +
                '<option value="unregistered"' + (statusFilter === 'unregistered' ? ' selected' : '') + '>เฉพาะโรงเรียนที่ยังไม่สมัคร (' + totalUnregisteredSchoolsCount + ')</option>' +
              '</select>' +
            '</div>' +
            '<div>' +
              '<label style="display:block;font-size:12px;font-weight:700;color:#475569;margin-bottom:4px;">กรองตามกิจกรรมการแข่งขัน</label>' +
              '<select class="select" id="schRegSumCompSel">' +
                '<option value="all">ทุกกิจกรรม (' + state.competitions.length + ' กิจกรรม)</option>' +
                state.competitions.map(function (c) {
                  return '<option value="' + esc(c.id) + '"' + (compFilter === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>';
                }).join('') +
              '</select>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="card" style="padding:0;overflow:hidden;">' +
          (filteredSummaries.length === 0
            ? '<div style="padding:36px;text-align:center;color:#94a3b8;font-size:13.5px;">ไม่พบข้อมูลโรงเรียนตามเงื่อนไขที่ค้นหา</div>'
            : '<div class="table-wrap"><table class="data-table"><thead><tr><th style="text-align:center;width:54px;">ที่</th><th style="min-width:210px;">สถานศึกษา</th><th style="text-align:center;width:120px;">สรุปจำนวน</th><th style="min-width:260px;">รายการกิจกรรมที่สมัครแข่งขัน</th><th style="min-width:150px;">ระดับ</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>') +
        '</div>' +
      '</div>';

    document.getElementById('schRegSumSearchInp').oninput = function (e) {
      state.schoolRegSummarySearch = e.target.value;
      const pos = e.target.selectionStart || 0;
      renderAll();
      const inp = document.getElementById('schRegSumSearchInp');
      if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
    };
    document.getElementById('schRegSumStatusSel').onchange = function (e) {
      state.schoolRegSummaryStatusFilter = e.target.value;
      renderAll();
    };
    document.getElementById('schRegSumCompSel').onchange = function (e) {
      state.schoolRegSummaryCompFilter = e.target.value;
      renderAll();
    };
    document.getElementById('btnExportSchSummaryCsv').onclick = function () {
      if (filteredSummaries.length === 0) { showToast('ไม่พบข้อมูลสำหรับส่งออกไฟล์', 'error'); return; }
      const escCsv = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; };
      const headers = ['ลำดับ', 'รหัสสถานศึกษา', 'สถานศึกษา', 'สรุปจำนวน (รายการ)', 'ลำดับกิจกรรม', 'รายการกิจกรรมที่สมัครแข่งขัน', 'ระดับ'];
      const lines = [headers.map(escCsv).join(',')];
      filteredSummaries.forEach(function (item, sIdx) {
        const sch = item.school;
        if (item.regs.length === 0) {
          lines.push([sIdx + 1, sch.schoolCode || '', sch.name || '', 0, '-', 'ยังไม่มีรายการสมัครแข่งขัน', '-'].map(escCsv).join(','));
          return;
        }
        item.regs.forEach(function (reg, rIdx) {
          const comp = getComp(reg.competitionId);
          lines.push([sIdx + 1, sch.schoolCode || '', sch.name || '', item.regs.length, rIdx + 1, comp ? comp.name : '-', reg.level || '-'].map(escCsv).join(','));
        });
      });
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'school-registration-summary.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('ส่งออกสรุปการสมัครแต่ละโรงเรียน (CSV) เรียบร้อยแล้ว');
    };
    document.getElementById('btnPrintSchSummaryList').onclick = function () {
      if (filteredSummaries.length === 0) { showToast('ไม่พบข้อมูลโรงเรียนสำหรับพิมพ์สรุป', 'error'); return; }
      const selectedCompObj = compFilter === 'all' ? null : getComp(compFilter);
      const selectedCompLabel = compFilter === 'all' ? 'ทุกกิจกรรม' : (selectedCompObj ? selectedCompObj.name : 'กิจกรรมที่เลือก');
      const printRows = filteredSummaries.map(function (item, idx) {
        const sch = item.school;
        if (item.regs.length === 0) {
          return '<tr><td style="padding:7px 6px;border:1px solid #cbd5e1;text-align:center;vertical-align:top;">' + (idx + 1) + '</td><td style="padding:7px 8px;border:1px solid #cbd5e1;vertical-align:top;"><div style="font-weight:700;color:#0f172a;">' + esc(sch.name || '-') + '</div><div style="font-size:11px;color:#475569;margin-top:2px;">รหัส: ' + esc(sch.schoolCode || '-') + '</div></td><td style="padding:7px 8px;border:1px solid #cbd5e1;text-align:center;vertical-align:top;color:#64748b;">ยังไม่สมัคร</td><td style="padding:7px 8px;border:1px solid #cbd5e1;vertical-align:top;color:#94a3b8;font-style:italic;">ยังไม่มีรายการสมัครแข่งขัน</td><td style="padding:7px 8px;border:1px solid #cbd5e1;text-align:center;vertical-align:top;color:#94a3b8;">-</td></tr>';
        }
        const spanCount = item.regs.length;
        return item.regs.map(function (reg, rIdx) {
          const comp = getComp(reg.competitionId);
          const firstCells = rIdx === 0
            ? '<td rowspan="' + spanCount + '" style="padding:7px 6px;border:1px solid #cbd5e1;text-align:center;vertical-align:top;width:36px;">' + (idx + 1) + '</td><td rowspan="' + spanCount + '" style="padding:7px 8px;border:1px solid #cbd5e1;vertical-align:top;width:210px;"><div style="font-weight:700;color:#0f172a;">' + esc(sch.name || '-') + '</div><div style="font-size:11px;color:#475569;margin-top:2px;">รหัส: ' + esc(sch.schoolCode || '-') + '</div></td><td rowspan="' + spanCount + '" style="padding:7px 8px;border:1px solid #cbd5e1;text-align:center;vertical-align:top;width:82px;font-weight:700;color:#0f172a;">' + item.regs.length + ' รายการ</td>'
            : '';
          return '<tr>' + firstCells + '<td style="padding:6px 8px;border:1px solid #cbd5e1;vertical-align:top;color:#0f172a;"><strong>' + (rIdx + 1) + '.</strong> ' + esc(comp ? comp.name : '-') + '</td><td style="padding:6px 8px;border:1px solid #cbd5e1;vertical-align:top;width:130px;color:#334155;">' + esc(reg.level || '-') + '</td></tr>';
        }).join('');
      }).join('');
      const sheetHtml = '<div style="width:210mm;min-height:297mm;background:#fff;padding:18px 20px;border:1px solid #e2e8f0;"><div style="text-align:center;border-bottom:2px solid #d97706;padding-bottom:10px;margin-bottom:14px;"><h2 style="margin:0;color:#78350f;font-size:18px;">สรุปการสมัครแต่ละโรงเรียน</h2><div style="font-size:13.5px;font-weight:700;margin-top:3px;color:#0f172a;">' + esc(state.eventMeta.titleTh || '') + '</div><div style="font-size:11.5px;color:#475569;margin-top:2px;">กิจกรรม: ' + esc(selectedCompLabel) + ' • จำนวน ' + filteredSummaries.length + ' โรงเรียน • รวม ' + filteredTotalRegs + ' รายการ</div></div><table style="width:100%;border-collapse:collapse;font-size:12px;"><thead><tr style="background:#fef3c7;color:#78350f;"><th style="padding:7px 6px;border:1px solid #cbd5e1;text-align:center;width:36px;">ที่</th><th style="padding:7px 8px;border:1px solid #cbd5e1;text-align:left;width:210px;">สถานศึกษา</th><th style="padding:7px 8px;border:1px solid #cbd5e1;text-align:center;width:82px;">สรุปจำนวน</th><th style="padding:7px 8px;border:1px solid #cbd5e1;text-align:left;">รายการกิจกรรมที่สมัครแข่งขัน</th><th style="padding:7px 8px;border:1px solid #cbd5e1;text-align:left;width:130px;">ระดับ</th></tr></thead><tbody>' + printRows + '</tbody></table></div>';
      openPreview('สรุปการสมัครแต่ละโรงเรียน', sheetHtml, 'A4 portrait');
    };
  }

  function renderCardsPage(main, kind) {
    const isAdminOrManager = state.authSession.role === 'admin' || state.authSession.role === 'manager';
    const isSchool = state.authSession.role === 'school';
    const isJudge = state.authSession.role === 'judge';

    if (kind === 'judge') {
      const targetJudges = isAdminOrManager ? state.judges : (isJudge ? state.judges.filter(function (j) { return j.id === state.authSession.judgeId; }) : []);
      main.innerHTML =
        '<div class="stack">' +
          '<div class="card row-between">' +
            '<div><h2 style="margin:0;">🪪 พิมพ์บัตรกรรมการตัดสิน (ขนาด 10.5 × 14.85 ซม. แนวตั้ง)</h2></div>' +
            '<div class="row-wrap">' +
              '<select class="select" style="width:auto;" id="cardLayoutSel"><option value="4-up"' + (state.cardPrintLayout === '4-up' ? ' selected' : '') + '>4 ใบ / 1 แผ่น A4 แนวตั้ง (ขอบ 1.5 ซม.)</option><option value="1-up"' + (state.cardPrintLayout === '1-up' ? ' selected' : '') + '>1 ใบ / 1 หน้า (ขนาดบัตร 10.5×14.85 ซม.)</option></select>' +
              '<button type="button" class="btn btn-sky" id="btnPrintAllJdgCards">🖨 พิมพ์บัตรกรรมการ (' + targetJudges.length + ' ท่าน)</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      document.getElementById('cardLayoutSel').onchange = function (e) { state.cardPrintLayout = e.target.value; };
      document.getElementById('btnPrintAllJdgCards').onclick = function () { printJudgeCards(targetJudges, state.cardPrintLayout); };
      return;
    }

    const schId = isSchool ? state.authSession.schoolId : (state.selectedSchoolFilter || 'all');
    main.innerHTML =
      '<div class="stack">' +
        '<div class="card row-between">' +
          '<div><h2 style="margin:0;">🪪 ' + (kind === 'student' ? 'พิมพ์บัตรประจำตัวผู้เข้าแข่งขัน' : 'พิมพ์บัตรประจำตัวครูผู้ฝึกสอน') + '</h2><p style="margin:4px 0 0;font-size:13px;color:#64748b;">ขนาดบัตร 10.5 × 14.85 ซม. แนวตั้ง (พิมพ์ 4 ใบ/แผ่น A4 แนวตั้ง ขอบ 1.5 ซม. หรือ 1 ใบ/หน้า)</p></div>' +
          '<div class="row-wrap">' +
            (isAdminOrManager ? '<select class="select" style="width:auto;" id="cardSchSel"><option value="all">ทุกโรงเรียน</option>' + state.schools.map(function (s) { return '<option value="' + esc(s.id) + '"' + (schId === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>' : '') +
            '<select class="select" style="width:auto;" id="cardCompSel"><option value="all">ทุกกิจกรรม</option>' + state.competitions.map(function (c) { return '<option value="' + esc(c.id) + '"' + (state.selectedCompFilter === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select>' +
            '<select class="select" style="width:auto;" id="cardLayoutSel"><option value="4-up"' + (state.cardPrintLayout === '4-up' ? ' selected' : '') + '>4 ใบ / 1 แผ่น A4 แนวตั้ง (ขอบ 1.5 ซม.)</option><option value="1-up"' + (state.cardPrintLayout === '1-up' ? ' selected' : '') + '>1 ใบ / 1 หน้า (ขนาดบัตร 10.5×14.85 ซม.)</option></select>' +
            '<button type="button" class="btn btn-primary" id="btnPrintCards">🖨 พิมพ์บัตรทั้งหมด</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    if (document.getElementById('cardSchSel')) document.getElementById('cardSchSel').onchange = function (e) { state.selectedSchoolFilter = e.target.value; };
    document.getElementById('cardCompSel').onchange = function (e) { state.selectedCompFilter = e.target.value; };
    document.getElementById('cardLayoutSel').onchange = function (e) { state.cardPrintLayout = e.target.value; };
    document.getElementById('btnPrintCards').onclick = function () {
      const sVal = isSchool ? state.authSession.schoolId : (document.getElementById('cardSchSel') ? document.getElementById('cardSchSel').value : 'all');
      if (kind === 'student') printStudentCards(sVal, state.selectedCompFilter, state.cardPrintLayout);
      else printCoachCards(sVal, state.selectedCompFilter, state.cardPrintLayout);
    };
  }

  function renderJudgeCert(main) {
    const isAdminOrManager = state.authSession.role === 'admin' || state.authSession.role === 'manager';
    const isJudge = state.authSession.role === 'judge';
    const cfg = mergeClientCertConfig(state.certNumberConfig);
    const judgeStart = Math.max(1, Number(cfg.startSeq.judge) || 1);
    const targets = isAdminOrManager ? state.judges : (isJudge ? state.judges.filter(function (j) { return j.id === state.authSession.judgeId; }) : []);
    const certs = targets.map(function (jdg) {
      const comp = getComp(jdg.competitionId);
      const globalIdx = state.judges.findIndex(function (item) { return item.id === jdg.id; });
      const seqNum = judgeStart + (globalIdx >= 0 ? globalIdx : 0);
      const registryKey = 'judge::' + jdg.id;
      const autoCertNumber = P.formatCertNumber(cfg.codes.judge || 'กต', seqNum, cfg);
      const overrideNum = cfg.overrides && cfg.overrides[registryKey];
      const posText = jdg.position || 'กรรมการตัดสิน';
      const actText = getJudgePanelCompLabel(jdg.competitionId, comp ? comp.name : '');
      const isUnl = jdg.competitionId === 'comp-10' || jdg.level === 'ไม่จำกัดระดับ';
      const lvlText = !isUnl && jdg.level ? 'ระดับ' + jdg.level : '';
      return {
        registryKey: registryKey,
        certNumber: overrideNum || autoCertNumber,
        autoCertNumber: autoCertNumber,
        isOverridden: Boolean(overrideNum),
        certType: 'judge',
        line1Name: jdg.name,
        line2Position: (isUnl
          ? ('เป็น' + posText)
          : (actText ? ('เป็น' + posText + '  การแข่งขัน' + actText) : ('เป็น' + posText))).trim(),
        line3Activity: isUnl
          ? (actText ? ('การแข่งขัน' + actText) : '')
          : lvlText,
        fitSingleLine: true,
      };
    });
    main.innerHTML =
      '<div class="card row-between">' +
        '<div><h2 style="margin:0;">🏅 เกียรติบัตรกรรมการตัดสิน (A4 แนวนอน)</h2><p style="margin:4px 0 0;font-size:13px;color:#64748b;">จำนวน ' + certs.length + ' ฉบับ</p></div>' +
        '<button type="button" class="btn btn-amber" id="btnPrintJudgeCert">🖨 พิมพ์เกียรติบัตรกรรมการ</button>' +
      '</div>';
    document.getElementById('btnPrintJudgeCert').onclick = function () { printCertificates(certs, 'เกียรติบัตรกรรมการตัดสิน'); };
  }

  function renderSchoolCert(main) {
    const isAdmin = state.authSession.role === 'admin';
    const isSchool = state.authSession.role === 'school';
    if (!isAdmin && !isSchool) { main.innerHTML = '<div class="card">กรุณาเข้าสู่ระบบ</div>'; return; }

    const cfg = mergeClientCertConfig(state.certNumberConfig);
    const activeRegistrations = state.registrations.filter(function (r) {
      return isRegCheckedIn(r.id);
    });
    const allStudentSeqMap = {};
    let studentCounter = Math.max(0, (Number(cfg.startSeq.student) || 1) - 1);
    activeRegistrations.forEach(function (r) {
      (r.students || []).forEach(function (_st, sIdx) {
        studentCounter += 1;
        allStudentSeqMap[r.id + '__st__' + sIdx] = studentCounter;
      });
    });
    const allCoachSeqMap = {};
    let coachCounter = Math.max(0, (Number(cfg.startSeq.coach) || 1) - 1);
    activeRegistrations.forEach(function (r) {
      (r.coaches || []).forEach(function (_co, cIdx) {
        coachCounter += 1;
        allCoachSeqMap[r.id + '__co__' + cIdx] = coachCounter;
      });
    });
    const allDirectorSeqMap = {};
    const allSchoolSeqMap = {};
    let directorCounter = Math.max(0, (Number(cfg.startSeq.director) || 1) - 1);
    let schoolCounter = Math.max(0, (Number(cfg.startSeq.school) || 1) - 1);
    const seenSchAll = {};
    activeRegistrations.forEach(function (r) {
      const sch = getSchool(r.schoolId);
      if (sch && !seenSchAll[sch.id]) {
        seenSchAll[sch.id] = true;
        directorCounter += 1;
        schoolCounter += 1;
        allDirectorSeqMap[sch.id] = directorCounter;
        allSchoolSeqMap[sch.id] = schoolCounter;
      }
    });

    const activeSchId = isSchool ? state.authSession.schoolId : (state.selectedSchoolFilter || 'all');
    const scopedRegs = state.registrations.filter(function (r) {
      if (isSchool && r.schoolId !== state.authSession.schoolId) return false;
      if (isAdmin && activeSchId !== 'all' && r.schoolId !== activeSchId) return false;
      if (state.selectedCompFilter !== 'all' && r.competitionId !== state.selectedCompFilter) return false;
      return true;
    });
    const regs = scopedRegs.filter(function (r) {
      return isRegCheckedIn(r.id); // Require competition check-in before issuing certificates
    });
    const pendingCheckinCount = scopedRegs.filter(function (r) {
      return !state.absentRegs[r.id] && !isRegCheckedIn(r.id);
    }).length;

    const certRankedLookup = buildRankedEntryLookup();
    const certs = [];
    if (state.certRecipientType === 'student') {
      regs.forEach(function (r) {
        const sch = getSchool(r.schoolId);
        const comp = getComp(r.competitionId);
        const meta = state.evalMeta[r.competitionId + '__' + r.level] || { approved: false };
        const rankedEntry = certRankedLookup[r.id];
        const hasApprovedScore = Boolean(meta.approved && rankedEntry && rankedEntry.hasScore);
        const medal = P.getMedalTier(rankedEntry ? rankedEntry.score : 0, hasApprovedScore);
        const isUnl = r.competitionId === 'comp-10' || r.level === 'ไม่จำกัดระดับ';
        const lvlText = !isUnl && r.level ? 'ระดับ' + r.level : '';
        const hasMedal = hasApprovedScore && (medal.label === 'เหรียญทอง' || medal.label === 'เหรียญเงิน' || medal.label === 'เหรียญทองแดง');
        const rankNum = hasApprovedScore && rankedEntry ? (rankedEntry.rankNum || 0) : 0;
        const rankAwardText = (rankNum >= 1 && rankNum <= 5) ? getRankAwardLabel(rankNum, false, true) : '';
        const awardPrefix = hasMedal ? ('ได้รับรางวัลระดับ' + medal.label + (rankAwardText ? ' ' + rankAwardText : '')) : 'ได้เข้าร่วม';
        const line3Text = (awardPrefix + ' การแข่งขัน' + (comp ? comp.name : '') + (lvlText ? ' ' + lvlText : '')).trim();
        (r.students || []).forEach(function (st, sIdx) {
          const seq = allStudentSeqMap[r.id + '__st__' + sIdx] || (certs.length + 1);
          const registryKey = 'student::' + r.id + '::' + sIdx;
          const autoNum = P.formatCertNumber(cfg.codes.student || 'ผข', seq, cfg);
          const overrideNum = cfg.overrides && cfg.overrides[registryKey];
          certs.push({
            registryKey: registryKey,
            certNumber: overrideNum || autoNum,
            autoCertNumber: autoNum,
            isOverridden: Boolean(overrideNum),
            certType: 'student',
            line1Name: st.name,
            line2Position: sch ? sch.name : '',
            line3Activity: line3Text,
            fitSingleLine: true,
          });
        });
      });
    } else if (state.certRecipientType === 'coach') {
      regs.forEach(function (r) {
        const sch = getSchool(r.schoolId);
        const comp = getComp(r.competitionId);
        const meta = state.evalMeta[r.competitionId + '__' + r.level] || { approved: false };
        const rankedEntry = certRankedLookup[r.id];
        const hasApprovedScore = Boolean(meta.approved && rankedEntry && rankedEntry.hasScore);
        const medal = P.getMedalTier(rankedEntry ? rankedEntry.score : 0, hasApprovedScore);
        const isUnl = r.competitionId === 'comp-10' || r.level === 'ไม่จำกัดระดับ';
        const lvlText = !isUnl && r.level ? 'ระดับ' + r.level : '';
        const hasMedal = hasApprovedScore && (medal.label === 'เหรียญทอง' || medal.label === 'เหรียญเงิน' || medal.label === 'เหรียญทองแดง');
        const rankNum = hasApprovedScore && rankedEntry ? (rankedEntry.rankNum || 0) : 0;
        const rankAwardText = (rankNum >= 1 && rankNum <= 5) ? getRankAwardLabel(rankNum, false, true) : '';
        const awardPrefix = hasMedal ? ('ได้รับรางวัลระดับ' + medal.label + (rankAwardText ? ' ' + rankAwardText : '')) : 'ได้เข้าร่วม';
        const line3Text = (awardPrefix + ' การแข่งขัน' + (comp ? comp.name : '') + (lvlText ? ' ' + lvlText : '')).trim();
        const schoolText = sch ? sch.name : '';
        (r.coaches || []).forEach(function (c, cIdx) {
          const cName = typeof c === 'string' ? c : (c.name || '');
          const seq = allCoachSeqMap[r.id + '__co__' + cIdx] || (certs.length + 1);
          const registryKey = 'coach::' + r.id + '::' + cIdx;
          const autoNum = P.formatCertNumber(cfg.codes.coach || 'คฝ', seq, cfg);
          const overrideNum = cfg.overrides && cfg.overrides[registryKey];
          certs.push({
            registryKey: registryKey,
            certNumber: overrideNum || autoNum,
            autoCertNumber: autoNum,
            isOverridden: Boolean(overrideNum),
            certType: 'coach',
            line1Name: cName,
            line2Position: (schoolText ? schoolText + '   ครูผู้ฝึกสอนนักเรียน' : 'ครูผู้ฝึกสอนนักเรียน'),
            line3Activity: line3Text,
            fitSingleLine: true,
          });
        });
      });
    } else if (state.certRecipientType === 'director') {
      const seenSch = {};
      regs.forEach(function (r) {
        const sch = getSchool(r.schoolId);
        if (!sch || seenSch[sch.id]) return;
        seenSch[sch.id] = true;
        const seq = allDirectorSeqMap[sch.id] || (certs.length + 1);
        const registryKey = 'director::' + sch.id;
        const autoNum = P.formatCertNumber(cfg.codes.director || 'ผอ', seq, cfg);
        const overrideNum = cfg.overrides && cfg.overrides[registryKey];
        certs.push({
          registryKey: registryKey,
          certNumber: overrideNum || autoNum,
          autoCertNumber: autoNum,
          isOverridden: Boolean(overrideNum),
          certType: 'director',
          line1Name: sch.director,
          line2Position: 'ผู้อำนวยการ' + sch.name,
          line3Activity: 'ได้สนับสนุน ส่งเสริม  ครู บุคลากรทางการศึกษา และนักเรียนเข้าร่วมกิจกรรม',
          fitSingleLine: false,
        });
      });
    } else {
      const seenSch = {};
      regs.forEach(function (r) {
        const sch = getSchool(r.schoolId);
        if (!sch || seenSch[sch.id]) return;
        seenSch[sch.id] = true;
        const seq = allSchoolSeqMap[sch.id] || (certs.length + 1);
        const registryKey = 'school::' + sch.id;
        const autoNum = P.formatCertNumber(cfg.codes.school || 'รร', seq, cfg);
        const overrideNum = cfg.overrides && cfg.overrides[registryKey];
        certs.push({
          registryKey: registryKey,
          certNumber: overrideNum || autoNum,
          autoCertNumber: autoNum,
          isOverridden: Boolean(overrideNum),
          certType: 'school',
          centerTopCm: 7.8,
          line1Name: sch.name,
          line2Position: '',
          line3Activity: 'ได้สนับสนุน ส่งเสริม  ครู บุคลากรทางการศึกษา และนักเรียนเข้าร่วมกิจกรรม',
          fitSingleLine: false,
        });
      });
    }

    const visibleCertComps = isSchool
      ? state.competitions.filter(function (c) {
          return state.registrations.some(function (r) {
            return !state.absentRegs[r.id] && r.schoolId === state.authSession.schoolId && r.competitionId === c.id;
          });
        })
      : state.competitions;

    if (state.selectedCompFilter !== 'all' && !visibleCertComps.some(function (c) { return c.id === state.selectedCompFilter; })) {
      state.selectedCompFilter = 'all';
    }

    const certDocLabelMap = {
      student: 'นักเรียน',
      coach: 'ครูผู้ฝึกสอน',
      director: 'ผู้อำนวยการโรงเรียน',
      school: 'โรงเรียน',
    };

    main.innerHTML =
      '<div class="stack">' +
        '<div class="card row-between">' +
          '<div><h2 style="margin:0;">🏅 เกียรติบัตรนักเรียน / ครูผู้ฝึกสอน / ผู้อำนวยการ / โรงเรียน</h2><p style="margin:4px 0 0;font-size:13px;color:#64748b;">พบรายชื่อมีสิทธิ์ออกเกียรติบัตร ' + certs.length + ' ฉบับ (เฉพาะทีมที่ลงทะเบียนเข้าร่วมแข่งขันหน้างานแล้วเท่านั้น)</p></div>' +
          '<div class="row-wrap">' +
            '<select class="select" style="width:auto;" id="certTypeSel">' +
              '<option value="student"' + (state.certRecipientType === 'student' ? ' selected' : '') + '>เกียรติบัตรนักเรียน</option>' +
              '<option value="coach"' + (state.certRecipientType === 'coach' ? ' selected' : '') + '>เกียรติบัตรครูผู้ฝึกสอน</option>' +
              '<option value="director"' + (state.certRecipientType === 'director' ? ' selected' : '') + '>เกียรติบัตรผู้อำนวยการโรงเรียน</option>' +
              '<option value="school"' + (state.certRecipientType === 'school' ? ' selected' : '') + '>เกียรติบัตรโรงเรียน</option>' +
            '</select>' +
            (isAdmin ? '<select class="select" style="width:auto;" id="certSchSel"><option value="all">ทุกโรงเรียน</option>' + state.schools.map(function (s) { return '<option value="' + esc(s.id) + '"' + (activeSchId === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>' : '') +
            '<select class="select" style="width:auto;" id="certCompSel"><option value="all">ทุกกิจกรรม</option>' + visibleCertComps.map(function (c) { return '<option value="' + esc(c.id) + '"' + (state.selectedCompFilter === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select>' +
            '<button type="button" class="btn btn-amber" id="btnPrintSchoolCert">🖨 พิมพ์เกียรติบัตร (' + certs.length + ' ฉบับ)</button>' +
          '</div>' +
        '</div>' +
        (pendingCheckinCount > 0
          ? '<div class="card" style="background:#fffbeb;border-color:#fde68a;color:#92400e;font-size:13px;">⚠ มีทีมที่สมัครไว้อีก <strong>' + pendingCheckinCount + '</strong> รายการที่ยังไม่ได้ลงทะเบียนเข้าร่วมแข่งขันหน้างาน (ระบบจะออกเกียรติบัตรให้หลังจากเจ้าหน้าที่ลงทะเบียนยืนยันการเข้าร่วมแข่งขันแล้ว)</div>'
          : '') +
      '</div>';
    document.getElementById('certTypeSel').onchange = function (e) { state.certRecipientType = e.target.value; renderAll(); };
    if (document.getElementById('certSchSel')) {
      document.getElementById('certSchSel').onchange = function (e) { state.selectedSchoolFilter = e.target.value; renderAll(); };
    }
    document.getElementById('certCompSel').onchange = function (e) { state.selectedCompFilter = e.target.value; renderAll(); };
    document.getElementById('btnPrintSchoolCert').onclick = function () { printCertificates(certs, 'เกียรติบัตร' + (certDocLabelMap[state.certRecipientType] || 'โรงเรียน')); };
  }

  function renderSchoolResults(main) {
    const isAdmin = state.authSession.role === 'admin';
    const isSchool = state.authSession.role === 'school';
    if (!isAdmin && !isSchool) { main.innerHTML = '<div class="card">เมนูนี้สำหรับโรงเรียนและผู้ดูแลระบบ</div>'; return; }

    const activeSchoolId = isSchool ? state.authSession.schoolId : (state.selectedSchoolFilter !== 'all' ? state.selectedSchoolFilter : (state.schools[0] ? state.schools[0].id : ''));
    const focusSchool = getSchool(activeSchoolId) || state.schools[0] || null;
    const myRegs = focusSchool ? state.registrations.filter(function (r) { return r.schoolId === focusSchool.id; }) : [];

    // Compute school standings for medal summary sub-tab
    const schoolRankedLookup = buildRankedEntryLookup();
    const standings = state.schools.map(function (sch) {
      let gold = 0, silver = 0, bronze = 0, part = 0, absent = 0, pending = 0, sumScore = 0, scored = 0;
      const regs = state.registrations.filter(function (r) { return r.schoolId === sch.id; });
      regs.forEach(function (reg) {
        if (state.absentRegs[reg.id]) { absent += 1; return; }
        const meta = state.evalMeta[reg.competitionId + '__' + reg.level] || { approved: false };
        if (!meta.approved) { pending += 1; return; }
        const rankedEntry = schoolRankedLookup[reg.id];
        if (!rankedEntry || !rankedEntry.hasScore) { pending += 1; return; }
        scored += 1; sumScore += rankedEntry.score;
        const m = P.getMedalTier(rankedEntry.score, true);
        if (m.label.indexOf('ทองแดง') !== -1) bronze += 1;
        else if (m.label.indexOf('ทอง') !== -1) gold += 1;
        else if (m.label.indexOf('เงิน') !== -1) silver += 1;
        else part += 1;
      });
      return { sch: sch, regCount: regs.length, gold: gold, silver: silver, bronze: bronze, part: part, absent: absent, pending: pending, scored: scored, total: gold + silver + bronze, avg: scored > 0 ? sumScore / scored : 0 };
    }).sort(function (a, b) {
      const aHas = a.scored > 0 ? 1 : 0;
      const bHas = b.scored > 0 ? 1 : 0;
      if (bHas !== aHas) return bHas - aHas;
      if (b.gold !== a.gold) return b.gold - a.gold;
      if (b.silver !== a.silver) return b.silver - a.silver;
      if (b.bronze !== a.bronze) return b.bronze - a.bronze;
      if (b.total !== a.total) return b.total - a.total;
      if (b.avg !== a.avg) return b.avg - a.avg;
      return a.sch.name.localeCompare(b.sch.name, 'th');
    });

    const hasAnyAnnouncedResults = standings.some(function (s) { return s.scored > 0; });
    let nextMedalRank = 1;
    const rankedStandings = standings.map(function (st) {
      return Object.assign({}, st, {
        rank: (hasAnyAnnouncedResults && st.scored > 0) ? (nextMedalRank++) : null
      });
    });

    const tabBar =
      '<div class="card row-between">' +
        '<div class="tabs">' +
          '<button type="button" class="tab-btn ' + (state.schoolResultsViewTab === 'scores' ? 'active' : '') + '" id="tabSchScores">🏆 ผลคะแนนของโรงเรียน</button>' +
          '<button type="button" class="tab-btn ' + (state.schoolResultsViewTab === 'medals' ? 'active-amber' : '') + '" id="tabSchMedals">🥇 สรุปเหรียญรางวัล</button>' +
        '</div>' +
        (isAdmin && state.schools.length > 0 ? '<select class="select" style="width:auto;" id="schResSelect">' + state.schools.map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === activeSchoolId ? ' selected' : '') + '>[' + esc(s.schoolCode) + '] ' + esc(s.name) + '</option>'; }).join('') + '</select>' : '') +
      '</div>';

    let bodyContent = '';
    if (state.schoolResultsViewTab === 'medals') {
      const focusStats = rankedStandings.find(function (x) { return focusSchool && x.sch.id === focusSchool.id; }) || { gold: 0, silver: 0, bronze: 0, part: 0, total: 0, rank: null };
      const standingRows = rankedStandings.map(function (st) {
        return '<tr style="' + (focusSchool && st.sch.id === focusSchool.id ? 'background:#fffbeb;font-weight:700;' : '') + '">' +
          '<td>' + (st.rank !== null ? ('อันดับ ' + st.rank) : '-') + '</td><td>' + esc(st.sch.name) + '</td><td style="text-align:center;">' + st.gold + '</td><td style="text-align:center;">' + st.silver + '</td><td style="text-align:center;">' + st.bronze + '</td><td style="text-align:center;">' + st.part + '</td><td style="text-align:center;"><strong>' + st.total + '</strong></td>' +
        '</tr>';
      }).join('');
      const unrankedNotice = !hasAnyAnnouncedResults
        ? '<div class="card-compact" style="background:#fffbeb;border-color:#fde68a;color:#92400e;font-size:13px;font-weight:700;">⏳ ยังไม่มีการตัดสินผลคะแนนและอนุมัติประกาศผลคะแนน จึงยังไม่จัดอันดับเหรียญรวมของโรงเรียน</div>'
        : '';
      bodyContent =
        '<div class="stack">' +
          '<div class="grid-4">' +
            '<div class="kpi-card" style="border-color:#fde68a;background:#fffbeb;"><div style="font-size:12px;font-weight:700;color:#92400e;">🥇 เหรียญทอง</div><div class="kpi-val" style="color:#b45309;">' + focusStats.gold + '</div></div>' +
            '<div class="kpi-card" style="border-color:#cbd5e1;background:#f8fafc;"><div style="font-size:12px;font-weight:700;color:#334155;">🥈 เหรียญเงิน</div><div class="kpi-val" style="color:#334155;">' + focusStats.silver + '</div></div>' +
            '<div class="kpi-card" style="border-color:#fed7aa;background:#fff7ed;"><div style="font-size:12px;font-weight:700;color:#9a3412;">🥉 เหรียญทองแดง</div><div class="kpi-val" style="color:#c2410c;">' + focusStats.bronze + '</div></div>' +
            '<div class="kpi-card" style="border-color:#bae6fd;background:#f0f9ff;"><div style="font-size:12px;font-weight:700;color:#075985;">🏆 อันดับเหรียญรวม / เข้าร่วม</div><div class="kpi-val" style="color:#0369a1;font-size:18px;">' + (focusStats.rank !== null ? ('อันดับ ' + focusStats.rank) : 'ยังไม่จัดอันดับ') + ' <span style="font-size:12px;color:#475569;">(เข้าร่วม ' + focusStats.part + ')</span></div></div>' +
          '</div>' +
          '<div class="card stack-sm"><div class="row-between"><h3 style="margin:0;">ตารางสรุปเหรียญรางวัลรวมทุกโรงเรียน</h3><button type="button" class="btn btn-amber btn-sm" id="btnPrintMedals">🖨 พิมพ์สรุปเหรียญรางวัล</button></div>' + unrankedNotice + '<div class="table-wrap"><table class="data-table"><thead><tr><th>อันดับ</th><th>โรงเรียน</th><th style="text-align:center;">ทอง</th><th style="text-align:center;">เงิน</th><th style="text-align:center;">ทองแดง</th><th style="text-align:center;">เข้าร่วม</th><th style="text-align:center;">รวมเหรียญ</th></tr></thead><tbody>' + standingRows + '</tbody></table></div></div>' +
        '</div>';
    } else {
      const schoolTrophySchedule = buildTop5TrophySchedule(state.competitions);
      const regCards = myRegs.map(function (reg) {
        const comp = getComp(reg.competitionId);
        const meta = state.evalMeta[reg.competitionId + '__' + reg.level] || { approved: false };
        const isAbsent = Boolean(state.absentRegs[reg.id]);
        const rankedEntry = schoolRankedLookup[reg.id];
        const hasScore = !isAbsent && Boolean(rankedEntry && rankedEntry.hasScore);
        const effScore = hasScore ? rankedEntry.score : 0;
        const medal = isAbsent ? { label: 'ไม่เข้าร่วมแข่งขัน', badgeCls: 'badge-rose' } : P.getMedalTier(effScore, meta.approved && hasScore);
        const receiveOrder = (!isAbsent && meta.approved && hasScore && rankedEntry && rankedEntry.rankNum && rankedEntry.rankNum >= 1 && rankedEntry.rankNum <= 5)
          ? schoolTrophySchedule.lookupByKey[reg.competitionId + '__' + String(reg.level || '').trim() + '__' + rankedEntry.rankNum]
          : null;
        const rankStr = !isAbsent && meta.approved && hasScore && rankedEntry.rankNum
          ? ' <span class="badge badge-amber">' + esc(getRankAwardLabel(rankedEntry.rankNum, false, true, 'อันดับที่')) + '</span>' +
            (receiveOrder ? ' <span class="badge badge-amber" style="background:#fffbeb;border:1px solid #fcd34d;color:#92400e;">🏆 เข้ารับโล่ลำดับที่ ' + receiveOrder + '</span>' : '')
          : '';
        const regSched = state.schedules[reg.competitionId + '__' + String(reg.level || '').trim()] || state.schedules[reg.competitionId + '__' + reg.level];
        const regStatusInfo = getCompetitionResultStatus(Boolean(meta.approved), regSched && regSched.dateLabel, Date.now(), Boolean(meta.judgeCompleted));
        return '<div class="card-compact row-between">' +
          '<div><span class="badge badge-slate">' + esc(reg.level) + '</span> ' + (isAbsent ? '<span class="badge badge-rose">ไม่เข้าร่วมแข่งขัน</span>' : '<span class="badge ' + regStatusInfo.badgeCls + '">' + esc(regStatusInfo.label) + '</span>') + rankStr +
          '<h3 style="margin:6px 0 4px;">' + esc(comp ? comp.name : '-') + '</h3>' +
          '<div style="font-size:13px;color:#475569;">ผู้เข้าแข่งขัน: ' + esc((reg.students || []).map(function (s) { return s.name; }).join(', ')) + '</div></div>' +
          '<div class="row-wrap"><div class="card-compact" style="min-width:110px;text-align:center;"><div style="font-size:11px;color:#64748b;">คะแนนรวม</div><strong style="font-size:18px;">' + (!isAbsent && meta.approved && hasScore ? effScore.toFixed(2) : '-') + '</strong></div><span class="badge ' + medal.badgeCls + '" style="padding:10px 16px;font-size:13px;">' + esc(medal.label) + '</span></div>' +
        '</div>';
      }).join('');
      bodyContent = '<div class="stack">' + (regCards || '<div class="card" style="text-align:center;color:#94a3b8;">โรงเรียนยังไม่มีรายการสมัครแข่งขัน</div>') + '</div>';
    }

    main.innerHTML = '<div class="stack">' + tabBar + bodyContent + '</div>';
    document.getElementById('tabSchScores').onclick = function () { state.schoolResultsViewTab = 'scores'; renderAll(); };
    document.getElementById('tabSchMedals').onclick = function () { state.schoolResultsViewTab = 'medals'; renderAll(); };
    if (document.getElementById('btnPrintMedals')) {
      document.getElementById('btnPrintMedals').onclick = function () { printSchoolMedalSummary(rankedStandings, focusSchool, hasAnyAnnouncedResults); };
    }
    if (document.getElementById('schResSelect')) {
      document.getElementById('schResSelect').onchange = function (e) { state.selectedSchoolFilter = e.target.value; renderAll(); };
    }
  }

  function renderResults(main) {
    const isAdmin = state.authSession.role === 'admin';
    const isAdminOrManager = isAdmin || state.authSession.role === 'manager';
    const trophySchedule = buildTop5TrophySchedule(state.competitions);
    const judgeCompletedPendingList = [];
    state.competitions.forEach(function (c) {
      c.levels.forEach(function (lvl) {
        const key = c.id + '__' + lvl;
        const meta = state.evalMeta[key] || { status: 'pending', approved: false };
        if (meta.judgeCompleted && !meta.approved) {
          judgeCompletedPendingList.push({ comp: c, level: lvl, key: key, meta: meta });
        }
      });
    });

    function getFilteredResultRows() {
      const pairs = [];
      state.competitions.forEach(function (c) {
        c.levels.forEach(function (lvl) {
          const key = c.id + '__' + lvl;
          const normKey = c.id + '__' + String(lvl || '').trim();
          const meta = state.evalMeta[normKey] || state.evalMeta[key] || { status: 'pending', approved: false };
          const sched = state.schedules[normKey] || state.schedules[key];
          const rowDateLabel = (sched && sched.dateLabel) || (state.eventMeta && state.eventMeta.dateTh) || '';
          const statusInfo = getCompetitionResultStatus(Boolean(meta.approved), rowDateLabel, Date.now(), Boolean(meta.judgeCompleted));
          const regs = state.registrations.filter(function (r) { return r.competitionId === c.id && r.level === lvl; });
          const ranked = buildCompetitionRankedList(c.id, lvl);
          const scored = ranked.filter(function (x) { return !x.isAbsent && x.hasScore; }).length;
          const tieCheck = detectTop5Ties(ranked);
          if (state.resultsSearch && (c.name + ' ' + lvl).toLowerCase().indexOf(state.resultsSearch.toLowerCase()) === -1) return;
          if ((state.resultsApprovalFilter === 'approved' || state.resultsApprovalFilter === 'announced') && statusInfo.key !== 'announced') return;
          if (state.resultsApprovalFilter === 'pending_approval' && statusInfo.key !== 'pending_approval') return;
          if (state.resultsApprovalFilter === 'in_progress' && statusInfo.key !== 'in_progress') return;
          if (state.resultsApprovalFilter === 'upcoming' && statusInfo.key !== 'upcoming') return;
          if (state.resultsApprovalFilter === 'pending' && meta.approved) return;
          pairs.push({
            comp: c,
            level: lvl,
            key: key,
            meta: meta,
            dateLabel: rowDateLabel,
            statusInfo: statusInfo,
            teamsCount: regs.length,
            scoredCount: scored,
            hasTop5Tie: tieCheck.hasTop5Tie,
            top5TieSummary: tieCheck.groups.map(function (g) { return g.scoreText; }).join(', '),
          });
        });
      });
      return pairs.map(function (p) {
        const titleAttr = p.statusInfo.key === 'upcoming'
          ? ' title="กำหนดแข่งขัน ' + esc(p.dateLabel) + ' เวลา 08.00 น. เป็นต้นไป"'
          : (p.statusInfo.key === 'pending_approval' && p.meta.judgeCompletedBy
            ? ' title="แจ้งโดย ' + esc(p.meta.judgeCompletedBy) + '"'
            : '');
        const statusBadge = '<span class="badge ' + p.statusInfo.badgeCls + '"' + titleAttr + '>' + esc(p.statusInfo.label) + '</span>' +
          ((p.statusInfo.key === 'pending_approval' && p.meta.judgeCompletedBy)
            ? '<div style="margin-top:3px;font-size:11px;color:#0369a1;">แจ้งเสร็จสมบูรณ์โดย ' + esc(p.meta.judgeCompletedBy) + '</div>'
            : '');
        const tieBadge = (!p.meta.approved && p.hasTop5Tie && (isAdminOrManager || state.authSession.role === 'judge'))
          ? '<div style="margin-top:4px;"><span class="badge badge-rose">⚠️ คะแนน 1–5 เท่ากัน (' + esc(p.top5TieSummary) + ')</span></div>'
          : '';
        return '<tr>' +
          '<td><strong>' + esc(p.comp.name) + '</strong></td>' +
          '<td>' + esc(p.level) + '</td>' +
          '<td style="text-align:center;">' + p.teamsCount + '</td>' +
          '<td style="text-align:center;">' + p.scoredCount + '</td>' +
          '<td>' + statusBadge + tieBadge + '</td>' +
          '<td style="white-space:nowrap;">' +
            '<button type="button" class="btn btn-outline btn-xs res-view" data-comp="' + esc(p.comp.id) + '" data-lvl="' + esc(p.level) + '">👁 ดูผลการแข่งขัน</button> ' +
            (isAdmin ? '<button type="button" class="btn ' + (p.meta.approved ? 'btn-rose' : 'btn-primary') + ' btn-xs res-approve" data-key="' + esc(p.key) + '" data-next="' + (!p.meta.approved ? '1' : '0') + '">' + (p.meta.approved ? 'ยกเลิกอนุมัติ' : '✓ อนุมัติผล') + '</button>' : '') +
          '</td>' +
        '</tr>';
      }).join('') || '<tr><td colspan="6" style="text-align:center;padding:24px;color:#94a3b8;">ไม่พบข้อมูล</td></tr>';
    }

    function bindResultRowActions() {
      main.querySelectorAll('.res-approve').forEach(function (btn) {
        btn.onclick = async function () {
          try {
            const res = await apiCall('toggle_approval', { metaKey: btn.getAttribute('data-key'), approved: btn.getAttribute('data-next') === '1' });
            showToast(res.message);
            renderAll();
          } catch (err) { showToast(err.message, 'error'); }
        };
      });
      main.querySelectorAll('.res-view').forEach(function (btn) {
        btn.onclick = function () { openResultsDetailModal(btn.getAttribute('data-comp'), btn.getAttribute('data-lvl')); };
      });
    }

    const alertHtml = (isAdminOrManager && judgeCompletedPendingList.length > 0)
      ? '<div class="card-compact stack-sm" style="border-color:#99f6e4;background:#f0fdfa;">' +
          '<div style="font-size:13.5px;font-weight:700;color:#0f766e;">🔔 แจ้งเตือน: แจ้งการตัดสิน/บันทึกคะแนนเสร็จสมบูรณ์แล้ว (' + judgeCompletedPendingList.length + ' รายการ รอผู้ดูแลระบบอนุมัติประกาศผล)</div>' +
          '<div class="row-wrap">' +
            judgeCompletedPendingList.map(function (item) {
              return '<span class="badge badge-sky" style="background:#fff;border:1px solid #99f6e4;">' + esc(item.comp.name) + ' (' + esc(item.level) + ')' + (item.meta.judgeCompletedBy ? ' • โดย ' + esc(item.meta.judgeCompletedBy) : '') + '</span>';
            }).join('') +
          '</div>' +
        '</div>'
      : '';

    main.innerHTML =
      '<div class="stack">' +
        alertHtml +
        '<div class="card row-between">' +
          '<div><h2 style="margin:0;">🏆 ประกาศผลคะแนนการแข่งขัน</h2></div>' +
          '<div class="row-wrap">' +
            (isAdminOrManager ? '<button type="button" class="btn btn-outline btn-sm" id="btnViewTrophyOrderSchedule" style="background:#fffbeb;border-color:#fcd34d;color:#78350f;">🏆 แจ้งลำดับเข้ารับโล่รางวัล (ลำดับ 1–5)</button>' : '') +
            (isAdminOrManager ? '<button type="button" class="btn btn-amber btn-sm" id="btnPrintTop5Trophy">🏆 พิมพ์ใบประกาศผลลำดับ 1–5 (รับโล่รางวัล)</button>' : '') +
            '<input type="text" class="input" style="width:220px;" id="resSearchInp" value="' + esc(state.resultsSearch) + '" placeholder="ค้นหากิจกรรม..." />' +
            '<select class="select" style="width:auto;" id="resFilterSel">' +
              '<option value="all"' + (state.resultsApprovalFilter === 'all' ? ' selected' : '') + '>ทั้งหมด</option>' +
              '<option value="upcoming"' + (state.resultsApprovalFilter === 'upcoming' ? ' selected' : '') + '>ยังไม่ถึงกำหนดแข่งขัน</option>' +
              '<option value="in_progress"' + (state.resultsApprovalFilter === 'in_progress' ? ' selected' : '') + '>กำลังดำเนินการแข่งขัน</option>' +
              '<option value="pending_approval"' + (state.resultsApprovalFilter === 'pending_approval' ? ' selected' : '') + '>รออนุมัติผล</option>' +
              '<option value="approved"' + (state.resultsApprovalFilter === 'approved' ? ' selected' : '') + '>ประกาศผลแล้ว</option>' +
              (state.resultsApprovalFilter === 'pending' ? '<option value="pending" selected>ยังไม่ประกาศผลทั้งหมด</option>' : '') +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>รายการแข่งขัน</th><th>ระดับชั้น</th><th style="text-align:center;">ทีมที่สมัคร</th><th style="text-align:center;">ตัดสินแล้ว</th><th>สถานะ</th><th>คำสั่ง</th></tr></thead><tbody id="resTableBody">' +
          getFilteredResultRows() +
        '</tbody></table></div>' +
      '</div>';

    if (document.getElementById('btnViewTrophyOrderSchedule')) {
      document.getElementById('btnViewTrophyOrderSchedule').onclick = openTrophyOrderScheduleModal;
    }
    if (document.getElementById('btnPrintTop5Trophy')) {
      document.getElementById('btnPrintTop5Trophy').onclick = printTop5TrophyReport;
    }
    document.getElementById('resSearchInp').oninput = function (e) {
      state.resultsSearch = e.target.value;
      document.getElementById('resTableBody').innerHTML = getFilteredResultRows();
      bindResultRowActions();
    };
    document.getElementById('resFilterSel').onchange = function (e) { state.resultsApprovalFilter = e.target.value; renderAll(); };
    bindResultRowActions();
  }

  function openTrophyOrderScheduleModal() {
    const isAdminOrManager = state.authSession.role === 'admin' || state.authSession.role === 'manager';
    if (!isAdminOrManager) return;
    const mc = document.getElementById('resultsModalContainer');
    if (!mc) return;

    const schedule = buildTop5TrophySchedule(state.competitions);
    const rankedCache = {};
    function getCatRanked(compId, level) {
      const k = compId + '__' + String(level || '').trim();
      if (!rankedCache[k]) {
        rankedCache[k] = buildCompetitionRankedList(compId, level);
      }
      return rankedCache[k];
    }

    let compFilter = 'all';
    let levelFilter = 'ทั้งหมด';
    let searchFilter = '';

    function renderModalContent() {
      const compObj = getComp(compFilter);
      const allLevels = compObj
        ? (compObj.levels || [])
        : Array.from(new Set(state.competitions.flatMap(function (c) { return c.levels || []; })));
      if (levelFilter !== 'ทั้งหมด' && allLevels.indexOf(levelFilter) === -1) {
        levelFilter = 'ทั้งหมด';
      }

      const tq = searchFilter.trim().toLowerCase();
      const filteredSlots = schedule.slots.filter(function (slot) {
        if (compFilter !== 'all' && slot.comp.id !== compFilter) return false;
        if (levelFilter !== 'ทั้งหมด' && String(slot.level || '').trim() !== levelFilter.trim()) return false;
        if (tq) {
          const normLvl = String(slot.level || '').trim();
          const metaKey = slot.comp.id + '__' + normLvl;
          const meta = state.evalMeta[metaKey] || state.evalMeta[slot.comp.id + '__' + slot.level] || { approved: false };
          const canReveal = Boolean(meta.approved) || isAdminOrManager;
          const winner = canReveal
            ? getCatRanked(slot.comp.id, slot.level).find(function (e) { return !e.isAbsent && e.hasScore && e.rankNum === slot.rankNum; })
            : null;
          const sch = winner ? getSchool(winner.reg.schoolId) : null;
          const stuStr = winner ? (winner.reg.students || []).map(function (s) { return s.name; }).join(', ') : '';
          const hay = (slot.receiveOrder + ' ' + slot.comp.name + ' ' + slot.level + ' ' + getRankAwardLabel(slot.rankNum, false, true, 'ลำดับที่') + ' ' + stuStr + ' ' + (sch ? sch.name : '')).toLowerCase();
          if (hay.indexOf(tq) === -1) return false;
        }
        return true;
      });

      const period1Slots = filteredSlots.filter(function (s) { return s.period === 1; });
      const period2Slots = filteredSlots.filter(function (s) { return s.period === 2; });

      function buildRowsHtml(slotList) {
        return slotList.map(function (slot) {
          const normLvl = String(slot.level || '').trim();
          const metaKey = slot.comp.id + '__' + normLvl;
          const meta = state.evalMeta[metaKey] || state.evalMeta[slot.comp.id + '__' + slot.level] || { approved: false };
          const isApproved = Boolean(meta.approved);
          const canReveal = isApproved || isAdminOrManager;
          const winner = canReveal
            ? (getCatRanked(slot.comp.id, slot.level).find(function (e) { return !e.isAbsent && e.hasScore && e.rankNum === slot.rankNum; }) || null)
            : null;
          const sch = winner ? getSchool(winner.reg.schoolId) : null;
          const awardLabel = getRankAwardLabel(slot.rankNum, false, true, 'ลำดับที่');

          let winnerCell = '';
          if (!canReveal) {
            winnerCell = '<span style="color:#64748b;font-style:italic;">รอผู้ดูแลระบบอนุมัติประกาศผล (สงวนลำดับเข้ารับที่ ' + slot.receiveOrder + ')</span>';
          } else if (winner) {
            const stuNames = (winner.reg.students || []).map(function (s) { return s.name; }).join(', ') || '-';
            winnerCell = '<div><strong>' + esc(stuNames) + '</strong></div><div style="font-size:11.5px;color:#475569;">' + esc(sch ? sch.name : '-') + '</div>';
          } else if (isApproved) {
            winnerCell = '<span style="color:#94a3b8;font-style:italic;">ไม่มีผู้ได้รับรางวัลในอันดับนี้ (สงวนเลขลำดับ)</span>';
          } else {
            winnerCell = '<span style="color:#0369a1;font-style:italic;">รอผลการแข่งขัน (จองลำดับเข้ารับที่ ' + slot.receiveOrder + ')</span>';
          }

          return '<tr>' +
            '<td style="text-align:center;"><span class="badge badge-amber" style="font-weight:800;">' + slot.receiveOrder + '</span></td>' +
            '<td><div><strong>' + esc(slot.comp.name) + '</strong></div><div style="font-size:11.5px;color:#64748b;">' + esc(slot.level) + '</div></td>' +
            '<td style="white-space:nowrap;"><span class="badge ' + (slot.rankNum === 1 ? 'badge-amber' : slot.rankNum <= 3 ? 'badge-emerald' : 'badge-slate') + '">' + esc(awardLabel) + '</span></td>' +
            '<td>' + winnerCell + '</td>' +
            '<td style="text-align:right;"><strong>' + (canReveal && winner ? winner.score.toFixed(2) : '-') + '</strong></td>' +
            '<td style="text-align:center;white-space:nowrap;">' +
              (isApproved
                ? '<span class="badge badge-emerald">อนุมัติผลแล้ว</span>'
                : '<span class="badge badge-amber">จองลำดับเข้ารับแล้ว</span>') +
            '</td>' +
          '</tr>';
        }).join('');
      }

      const period1Html = period1Slots.length > 0
        ? '<div class="stack-sm" style="margin-bottom:14px;">' +
            '<div style="background:#78350f;color:#fff;padding:8px 12px;border-radius:8px;font-weight:700;font-size:13px;">ช่วงที่ ๑ : รางวัลชนะเลิศ ๕ กิจกรรม (โล่รางวัลประทานสมเด็จพระสังฆราชฯ) — ' + period1Slots.length + ' ลำดับ</div>' +
            '<div class="table-wrap"><table class="data-table"><thead><tr><th style="text-align:center;">ลำดับเข้ารับ</th><th>กิจกรรม / ระดับชั้น</th><th>รางวัล</th><th>ผู้ได้รับรางวัล / โรงเรียน</th><th style="text-align:right;">คะแนน</th><th style="text-align:center;">สถานะ</th></tr></thead><tbody>' + buildRowsHtml(period1Slots) + '</tbody></table></div>' +
          '</div>'
        : '';

      const period2Html = period2Slots.length > 0
        ? '<div class="stack-sm">' +
            '<div style="background:#1e293b;color:#fff;padding:8px 12px;border-radius:8px;font-weight:700;font-size:13px;">ช่วงที่ 2 : รางวัลลำดับที่ 2–5 และกิจกรรมอื่น ๆ — ' + period2Slots.length + ' ลำดับ</div>' +
            '<div class="table-wrap"><table class="data-table"><thead><tr><th style="text-align:center;">ลำดับเข้ารับ</th><th>กิจกรรม / ระดับชั้น</th><th>รางวัล</th><th>ผู้ได้รับรางวัล / โรงเรียน</th><th style="text-align:right;">คะแนน</th><th style="text-align:center;">สถานะ</th></tr></thead><tbody>' + buildRowsHtml(period2Slots) + '</tbody></table></div>' +
          '</div>'
        : '';

      const compOpts = '<option value="all">กิจกรรม: ทั้งหมด</option>' + state.competitions.map(function (c) {
        return '<option value="' + esc(c.id) + '"' + (compFilter === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>';
      }).join('');
      const lvlOpts = '<option value="ทั้งหมด">ระดับชั้น: ทั้งหมด</option>' + allLevels.map(function (lvl) {
        return '<option value="' + esc(lvl) + '"' + (levelFilter === lvl ? ' selected' : '') + '>' + esc(lvl) + '</option>';
      }).join('');

      mc.innerHTML =
        '<div class="modal-backdrop z-results" id="trophyScheduleBackdrop">' +
          '<div class="modal-box" style="max-width:1040px;">' +
            '<div class="modal-header">' +
              '<div><strong>🏆 แจ้งลำดับเข้ารับโล่รางวัล ลำดับที่ 1–5 (ทุกกิจกรรม ทุกระดับ)</strong><div style="font-size:12px;color:#64748b;">กำหนดจองเลขลำดับเข้ารับล่วงหน้าครบทั้ง ' + schedule.totalReservedCount + ' ลำดับ (ช่วงที่ ๑ : รางวัลชนะเลิศ ๕ กิจกรรม (โล่รางวัลประทานสมเด็จพระสังฆราชฯ) 1–15 • ช่วงที่ 2 ลำดับที่เหลือ 16–' + schedule.totalReservedCount + ')</div></div>' +
              '<div class="row-wrap">' +
                (isAdminOrManager ? '<button type="button" class="btn btn-outline btn-sm" id="btnOpenTrophyCheckinFromModal" style="border-color:#fcd34d;color:#92400e;">📷 เปิดระบบลงทะเบียนรับโล่</button>' : '') +
                (isAdminOrManager ? '<button type="button" class="btn btn-amber btn-sm" id="btnPrintFromTrophyModal">🖨 พิมพ์ใบประกาศผลลำดับ 1–5</button>' : '') +
                '<button type="button" class="btn btn-rose-solid btn-sm" id="btnCloseTrophyModal">ปิด</button>' +
              '</div>' +
            '</div>' +
            '<div class="modal-body">' +
              '<div class="row-wrap" style="margin-bottom:12px;">' +
                '<input type="text" class="input" id="trophySearchInp" style="flex:1;min-width:200px;" value="' + esc(searchFilter) + '" placeholder="ค้นหาเลขลำดับ / กิจกรรม / โรงเรียน / ชื่อ..." />' +
                '<select class="select" id="trophyCompSel" style="width:auto;">' + compOpts + '</select>' +
                '<select class="select" id="trophyLvlSel" style="width:auto;">' + lvlOpts + '</select>' +
              '</div>' +
              (filteredSlots.length === 0 ? '<div class="card-compact" style="text-align:center;color:#94a3b8;">ไม่พบข้อมูลลำดับเข้ารับโล่รางวัลตามเงื่อนไขที่เลือก</div>' : (period1Html + period2Html)) +
            '</div>' +
          '</div>' +
        '</div>';

      document.getElementById('trophyScheduleBackdrop').onclick = function (e) { if (e.target.id === 'trophyScheduleBackdrop') mc.innerHTML = ''; };
      document.getElementById('btnCloseTrophyModal').onclick = function () { mc.innerHTML = ''; };
      if (document.getElementById('btnOpenTrophyCheckinFromModal')) {
        document.getElementById('btnOpenTrophyCheckinFromModal').onclick = function () {
          mc.innerHTML = '';
          selectMenu('trophy-checkin');
        };
      }
      if (document.getElementById('btnPrintFromTrophyModal')) {
        document.getElementById('btnPrintFromTrophyModal').onclick = printTop5TrophyReport;
      }
      document.getElementById('trophySearchInp').oninput = function (e) {
        searchFilter = e.target.value;
        renderModalContent();
        const inp = document.getElementById('trophySearchInp');
        if (inp) { inp.focus(); inp.setSelectionRange(searchFilter.length, searchFilter.length); }
      };
      document.getElementById('trophyCompSel').onchange = function (e) {
        compFilter = e.target.value;
        renderModalContent();
      };
      document.getElementById('trophyLvlSel').onchange = function (e) {
        levelFilter = e.target.value;
        renderModalContent();
      };
    }

    renderModalContent();
  }

  function openResultsDetailModal(compId, level) {
    const comp = getComp(compId);
    const normLvl = String(level || '').trim();
    const metaKey = compId + '__' + normLvl;
    const meta = state.evalMeta[metaKey] || state.evalMeta[compId + '__' + level] || { approved: false };
    const isAdminOrManager = state.authSession.role === 'admin' || state.authSession.role === 'manager';
    const mc = document.getElementById('resultsModalContainer');
    const trophySchedule = buildTop5TrophySchedule(state.competitions);
    const categoryTrophySummary = trophySchedule.categorySummaryByKey[metaKey];

    const trophyBannerHtml = (isAdminOrManager && categoryTrophySummary)
      ? '<div class="card-compact row-between" style="margin-bottom:12px;background:#fffbeb;border-color:#fde68a;font-size:12.5px;">' +
          '<div style="font-weight:700;color:#78350f;">🏆 แจ้งลำดับเข้ารับโล่รางวัล (จองเลขลำดับ 1–5): ' + esc(categoryTrophySummary.summaryLabel) + '</div>' +
          '<button type="button" class="btn btn-outline btn-xs" id="btnOpenAllTrophyFromDetail">ดูตารางรับโล่รวมทุกกิจกรรม →</button>' +
        '</div>'
      : '';

    const detailSched = state.schedules[metaKey] || state.schedules[compId + '__' + level];
    const detailDateLabel = (detailSched && detailSched.dateLabel) || (state.eventMeta && state.eventMeta.dateTh) || '';
    const detailStatusInfo = getCompetitionResultStatus(Boolean(meta.approved), detailDateLabel, Date.now(), Boolean(meta.judgeCompleted));

    if (!meta.approved && !isAdminOrManager) {
      const isUpcoming = detailStatusInfo.key === 'upcoming';
      const isPendingApproval = detailStatusInfo.key === 'pending_approval';
      const boxStyle = isUpcoming
        ? 'text-align:center;padding:28px;background:#f8fafc;border-color:#cbd5e1;'
        : isPendingApproval
        ? 'text-align:center;padding:28px;background:#f0fdfa;border-color:#99f6e4;'
        : 'text-align:center;padding:28px;background:#fffbeb;border-color:#fde68a;';
      const boxTitle = isUpcoming
        ? '📅 ยังไม่ถึงกำหนดแข่งขัน'
        : isPendingApproval
        ? '📋 รออนุมัติผล'
        : '⏳ กำลังดำเนินการแข่งขัน';
      const boxMsg = isUpcoming
        ? ('กำหนดการแข่งขัน ' + esc(detailDateLabel) + ' เริ่มตั้งแต่เวลา 08.00 น. เป็นต้นไป ระบบจะเปิดแสดงอันดับ คะแนน และรายชื่อผู้ได้รับรางวัลเมื่อผู้ดูแลระบบอนุมัติผลอย่างเป็นทางการแล้ว')
        : isPendingApproval
        ? 'คณะกรรมการตัดสินครบทุกทีมและประธานกรรมการแจ้งเสร็จสมบูรณ์แล้ว ระบบจะเปิดแสดงอันดับ คะแนน และรายชื่อผู้ได้รับรางวัลเมื่อผู้ดูแลระบบอนุมัติผลอย่างเป็นทางการแล้ว'
        : 'ระบบจะเปิดแสดงอันดับ คะแนน และรายชื่อผู้ได้รับรางวัลเมื่อผู้ดูแลระบบอนุมัติผลอย่างเป็นทางการแล้ว';
      const titleColor = isUpcoming ? '#334155' : (isPendingApproval ? '#115e59' : '#78350f');
      mc.innerHTML =
        '<div class="modal-backdrop z-results" id="resDetailBackdrop">' +
          '<div class="modal-box">' +
            '<div class="modal-header">' +
              '<div><strong>' + esc(comp ? comp.name : '') + '</strong><div style="font-size:12px;">' + esc(level) + ' • <span class="badge ' + detailStatusInfo.badgeCls + '">' + esc(detailStatusInfo.label) + '</span></div></div>' +
              '<button type="button" class="btn btn-rose-solid btn-sm" id="btnCloseResModal">ปิด</button>' +
            '</div>' +
            '<div class="modal-body">' +
              trophyBannerHtml +
              '<div class="card-compact" style="' + boxStyle + '">' +
                '<div style="font-size:15px;font-weight:700;color:' + titleColor + ';">' + boxTitle + '</div>' +
                '<p style="font-size:13px;color:#475569;margin:8px 0 0;">' + boxMsg + '</p>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      document.getElementById('resDetailBackdrop').onclick = function (e) { if (e.target.id === 'resDetailBackdrop') mc.innerHTML = ''; };
      document.getElementById('btnCloseResModal').onclick = function () { mc.innerHTML = ''; };
      if (document.getElementById('btnOpenAllTrophyFromDetail')) {
        document.getElementById('btnOpenAllTrophyFromDetail').onclick = openTrophyOrderScheduleModal;
      }
      return;
    }

    const isTwoRound = isTwoRoundComp(compId);
    const finalistLimit = isTwoRound ? getFinalistLimit(compId, normLvl) : 10;
    const fullRankedList = buildCompetitionRankedList(compId, level);
    const modalTieCheck = detectTop5Ties(fullRankedList);
    const list = fullRankedList.filter(function (x) {
      return isAdminOrManager || (!x.isAbsent && x.hasScore);
    });

    let lastGroup = '';
    const rows = list.map(function (x) {
      const sch = getSchool(x.reg.schoolId);
      const medal = x.isAbsent ? { label: 'ไม่เข้าร่วมแข่งขัน', badgeCls: 'badge-rose' } : P.getMedalTier(x.score, x.hasScore);
      let sectionRow = '';
      if (isTwoRound && x.roundGroup !== lastGroup) {
        if (x.roundGroup === 'final_top10') {
          sectionRow = '<tr style="background:#fffbeb;"><td colspan="5" style="font-weight:700;color:#92400e;">🏆 รอบตัดสิน — ผู้ผ่านเข้ารอบ ' + finalistLimit + ' อันดับแรกจากรอบคัดเลือก (ลำดับที่ 1–' + finalistLimit + ')</td></tr>';
        } else if (x.roundGroup === 'qualifying_rest') {
          sectionRow = '<tr style="background:#f8fafc;"><td colspan="5" style="font-weight:700;color:#475569;">🎵 ผลรอบคัดเลือก (ต่อท้าย) — ผู้ไม่เข้าเกณฑ์รอบตัดสิน (ลำดับที่ ' + (finalistLimit + 1) + ' เป็นต้นไป)</td></tr>';
        }
        lastGroup = x.roundGroup;
      }

      const receiveOrder = (!x.isAbsent && x.hasScore && x.rankNum && x.rankNum >= 1 && x.rankNum <= 5)
        ? trophySchedule.lookupByKey[compId + '__' + normLvl + '__' + x.rankNum]
        : null;
      const receiveOrderBadge = receiveOrder
        ? '<div style="margin-top:4px;"><span class="badge badge-amber" style="background:#fffbeb;border:1px solid #fcd34d;color:#92400e;font-size:11px;">🏆 เข้ารับโล่ลำดับที่ ' + receiveOrder + '</span></div>'
        : '';

      const rankBadge = x.isAbsent
        ? '<span class="badge badge-rose">ไม่เข้าร่วม</span>'
        : x.hasScore && x.rankNum
        ? '<span class="badge ' + (x.rankNum === 1 ? 'badge-amber' : x.rankNum <= 3 ? 'badge-emerald' : 'badge-slate') + '">' + esc(getRankAwardLabel(x.rankNum, false, true, 'อันดับที่')) + '</span>' + receiveOrderBadge
        : '<span style="color:#94a3b8;font-size:12px;">รอคะแนน</span>';
      let roundDetails = '';
      if (x.roundInfo.isTwoRound && x.hasScore) {
        if (x.roundGroup === 'qualifying_rest') {
          roundDetails = '<div style="font-size:11px;color:#64748b;margin-top:2px;">รอบคัดเลือก (อันดับคัดเลือก ' + (x.qualifyingRank || '-') + ')</div>';
        } else {
          roundDetails = '<div style="font-size:11px;color:#0369a1;margin-top:2px;">' +
            (x.roundInfo.finalCalc.judgeCount > 0 ? 'รอบตัดสิน (1–' + finalistLimit + ')' : 'เข้าเกณฑ์รอบตัดสิน (คัดเลือก 1–' + finalistLimit + ')') +
            (x.roundInfo.qualifyingCalc.judgeCount > 0 ? ' • คัดเลือก ' + x.roundInfo.qualifyingCalc.average100.toFixed(2) : '') +
            (x.roundInfo.finalCalc.judgeCount > 0 ? ' • ตัดสิน ' + x.roundInfo.finalCalc.average100.toFixed(2) : '') + '</div>';
        }
      }
      const tieNoteText = isAdminOrManager ? String(state.tieBreakNotes[x.reg.id] || '').trim() : '';
      const tieNoteHtml = tieNoteText
        ? '<div style="margin-top:4px;display:inline-block;background:#fffbeb;border:1px solid #fde68a;color:#92400e;border-radius:6px;padding:2px 8px;font-size:11px;font-weight:600;">หมายเหตุการตัดสิน: ' + esc(tieNoteText) + '</div>'
        : '';
      return sectionRow + '<tr>' +
        '<td style="text-align:center;white-space:nowrap;">' + rankBadge + '</td>' +
        '<td><div>' + esc((x.reg.students || []).map(function (s) { return s.name; }).join(', ')) + '</div>' + tieNoteHtml + '</td>' +
        '<td>' + esc(sch ? sch.name : '-') + '</td>' +
        '<td style="text-align:right;"><strong>' + (x.hasScore ? x.score.toFixed(2) : '-') + '</strong>' + roundDetails + '</td>' +
        '<td><span class="badge ' + medal.badgeCls + '">' + esc(medal.label) + '</span></td>' +
      '</tr>';
    }).join('');

    const modalTieAlertHtml = (!meta.approved && modalTieCheck.hasTop5Tie)
      ? '<div class="card-compact" style="margin-bottom:12px;background:#fff1f2;border-color:#fecdd3;color:#9f1239;font-size:12.5px;font-weight:700;">' +
          '⚠️ พบคะแนนลำดับที่ 1–5 เท่ากัน (' + esc(modalTieCheck.groups.map(function (g) { return g.scoreText; }).join(', ')) + ') — กรุณาแจ้งประธานกรรมการตัดสินจัดลำดับ 1–5 โดยคะแนนไม่เท่ากัน และระบุหมายเหตุการตัดสินก่อนอนุมัติผล' +
        '</div>'
      : '';

    mc.innerHTML =
      '<div class="modal-backdrop z-results" id="resDetailBackdrop">' +
        '<div class="modal-box">' +
          '<div class="modal-header">' +
            '<div><strong>' + esc(comp ? comp.name : '') + '</strong><div style="font-size:12px;">' + esc(level) + ' • <span class="badge ' + detailStatusInfo.badgeCls + '">' + esc(detailStatusInfo.label) + '</span>' + (isTwoRound ? ' • ประกาศผลรวม 2 รอบ (รอบตัดสิน 1–' + finalistLimit + ' + รอบคัดเลือกต่อท้าย)' : '') + '</div></div>' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-amber btn-sm" id="btnPrintFromResModal">🖨 พิมพ์ผลการแข่งขัน</button>' +
              '<button type="button" class="btn btn-rose-solid btn-sm" id="btnCloseResModal">ปิด</button>' +
            '</div>' +
          '</div>' +
          '<div class="modal-body">' +
            trophyBannerHtml +
            modalTieAlertHtml +
            '<div class="table-wrap"><table class="data-table"><thead><tr><th style="text-align:center;">ลำดับที่ / รางวัล</th><th>ผู้เข้าแข่งขัน</th><th>โรงเรียน</th><th style="text-align:right;">คะแนนรวม</th><th>ระดับเหรียญ</th></tr></thead><tbody>' +
              (rows || '<tr><td colspan="5" style="text-align:center;padding:24px;">ยังไม่มีผลคะแนน</td></tr>') +
            '</tbody></table></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.getElementById('resDetailBackdrop').onclick = function (e) { if (e.target.id === 'resDetailBackdrop') mc.innerHTML = ''; };
    document.getElementById('btnCloseResModal').onclick = function () { mc.innerHTML = ''; };
    document.getElementById('btnPrintFromResModal').onclick = function () { printResultsReport(compId, level); };
    if (document.getElementById('btnOpenAllTrophyFromDetail')) {
      document.getElementById('btnOpenAllTrophyFromDetail').onclick = openTrophyOrderScheduleModal;
    }
  }

  function openCompManageEditModal(reg) {
    if (!reg) return;
    const role = state.authSession.role;
    const isOwnSchool = role === 'school' && reg.schoolId === state.authSession.schoolId;
    if (role !== 'admin' && role !== 'manager' && role !== 'registrar' && !isOwnSchool) return;
    const isRegistrar = role === 'registrar';
    const hideSchoolPicker = isRegistrar || isOwnSchool;
    const mc = document.getElementById('modalContainer');
    if (!mc) return;

    const initComp = getComp(reg.competitionId) || state.competitions[0];
    const targetStuLen = isRegistrar
      ? Math.max(1, (reg.students || []).length)
      : Math.max(Number(initComp.teamSize) || 1, (reg.students || []).length, 1);
    const initStudents = [];
    for (let i = 0; i < targetStuLen; i += 1) {
      const s = (reg.students || [])[i];
      initStudents.push({ name: s ? (s.name || '') : '', photoUrl: s ? (s.photoUrl || '') : '' });
    }
    const initCoaches = (reg.coaches && reg.coaches.length > 0)
      ? reg.coaches.map(function (c) {
          return typeof c === 'string'
            ? { name: c, photoUrl: '' }
            : { name: c.name || '', photoUrl: c.photoUrl || '' };
        })
      : [{ name: '', photoUrl: '' }];

    const draft = {
      id: reg.id,
      schoolId: reg.schoolId || (state.schools[0] ? state.schools[0].id : ''),
      competitionId: reg.competitionId || initComp.id,
      level: reg.level || (initComp.levels && initComp.levels[0]) || '',
      students: initStudents,
      coaches: initCoaches,
      qualifyingSong: reg.qualifyingSong || '',
      finalSong: reg.finalSong || '',
    };

    function closeAndCleanup() {
      cleanupDraftUploads(
        draft.students.map(function (s) { return s.photoUrl; }).concat(
          draft.coaches.map(function (c) { return c.photoUrl; })
        )
      );
      mc.innerHTML = '';
    }

    function renderEditModal() {
      const editComp = getComp(draft.competitionId) || state.competitions[0];
      const editSch = getSchool(draft.schoolId);
      if (editComp.levels.indexOf(draft.level) === -1) {
        draft.level = editComp.levels[0] || '';
      }
      const stuHtml = draft.students.map(function (st, idx) {
        const thumb = safeImg(st.photoUrl);
        return '<div class="card-compact stack-sm" style="background:#f8fafc;">' +
          '<div class="row-between" style="gap:8px;">' +
            '<input type="text" class="input cm-modal-stu-name" data-idx="' + idx + '" value="' + esc(st.name) + '" placeholder="ชื่อ-นามสกุล ผู้เข้าแข่งขันคนที่ ' + (idx + 1) + '"' + (idx === 0 ? ' required' : '') + ' />' +
            (draft.students.length > 1 ? '<button type="button" class="btn btn-rose btn-xs cm-modal-stu-del" data-idx="' + idx + '">ลบ</button>' : '') +
          '</div>' +
          '<div class="row-between" style="font-size:12px;">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<label style="cursor:pointer;color:#047857;font-weight:700;">📷 ' + (thumb ? 'เปลี่ยนรูป' : 'อัปโหลดรูป') + '<input type="file" accept="image/*" class="hidden cm-modal-stu-photo" data-idx="' + idx + '" /></label>' +
              '<span style="font-size:10.5px;color:#94a3b8;">แนะนำ 400×500–600×750 px</span>' +
              (thumb ? '<button type="button" class="btn btn-rose btn-xs cm-modal-stu-clear" data-idx="' + idx + '">ลบรูป</button>' : '') +
            '</div>' +
            (thumb ? '<img src="' + thumb + '" alt="" style="width:36px;height:36px;border-radius:8px;object-fit:cover;border:1px solid #cbd5e1;" />' : '') +
          '</div>' +
        '</div>';
      }).join('');

      const coachHtml = draft.coaches.map(function (c, idx) {
        const cThumb = safeImg(c.photoUrl);
        return '<div class="card-compact stack-sm" style="background:#f8fafc;">' +
          '<div class="row-between" style="gap:8px;">' +
            '<input type="text" class="input cm-modal-coach-name" data-idx="' + idx + '" value="' + esc(c.name) + '" placeholder="ชื่อ-นามสกุล ครูผู้ฝึกสอนคนที่ ' + (idx + 1) + '"' + (idx === 0 ? ' required' : '') + ' />' +
            (draft.coaches.length > 1 ? '<button type="button" class="btn btn-rose btn-xs cm-modal-coach-del" data-idx="' + idx + '">ลบ</button>' : '') +
          '</div>' +
          '<div class="row-between" style="font-size:12px;">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<label style="cursor:pointer;color:#047857;font-weight:700;">📷 ' + (cThumb ? 'เปลี่ยนรูป' : 'อัปโหลดรูป') + '<input type="file" accept="image/*" class="hidden cm-modal-coach-photo" data-idx="' + idx + '" /></label>' +
              '<span style="font-size:10.5px;color:#94a3b8;">แนะนำ 400×500–600×750 px</span>' +
              (cThumb ? '<button type="button" class="btn btn-rose btn-xs cm-modal-coach-clear" data-idx="' + idx + '">ลบรูป</button>' : '') +
            '</div>' +
            (cThumb ? '<img src="' + cThumb + '" alt="" style="width:36px;height:36px;border-radius:8px;object-fit:cover;border:1px solid #cbd5e1;" />' : '') +
          '</div>' +
        '</div>';
      }).join('');

      mc.innerHTML =
        '<div class="modal-backdrop" id="cmEditModalBackdrop">' +
          '<div class="modal-box" style="max-width:780px;">' +
            '<div class="modal-header">' +
              '<div style="min-width:0;">' +
                '<div style="font-weight:800;font-size:16px;">✏ แก้ไขข้อมูลการสมัครแข่งขัน</div>' +
                '<div style="font-size:12px;color:#d1fae5;">' + esc(editSch ? ('[' + editSch.schoolCode + '] ' + editSch.name) : 'สถานศึกษา') + '</div>' +
              '</div>' +
              '<button type="button" class="btn btn-rose btn-sm" id="btnCloseCmEditModal">✕ ปิด</button>' +
            '</div>' +
            '<div class="modal-body">' +
              '<form id="cmEditModalForm" class="stack">' +
                '<div class="grid-2">' +
                  (!hideSchoolPicker
                    ? '<div style="grid-column:1 / -1;"><label class="field-label">โรงเรียนที่สมัคร</label><select class="select" id="cmEditSchSel">' +
                        state.schools.map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === draft.schoolId ? ' selected' : '') + '>[' + esc(s.schoolCode) + '] ' + esc(s.name) + '</option>'; }).join('') +
                      '</select></div>'
                    : '') +
                  '<div><label class="field-label">รายการแข่งขัน *</label><select class="select" id="cmEditCompSel"' + (isRegistrar ? ' disabled style="background:#f1f5f9;color:#475569;cursor:not-allowed;"' : '') + '>' +
                    state.competitions.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === draft.competitionId ? ' selected' : '') + '>' + esc(c.name) + ' (' + esc(c.type) + ')</option>'; }).join('') +
                  '</select></div>' +
                  '<div><label class="field-label">ระดับชั้น *</label><select class="select" id="cmEditLvlSel">' +
                    editComp.levels.map(function (l) { return '<option value="' + esc(l) + '"' + (l === draft.level ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') +
                  '</select></div>' +
                '</div>' +
                '<div class="stack-sm">' +
                  '<div class="row-between">' +
                    '<label class="field-label" style="margin:0;">รายชื่อผู้เข้าแข่งขัน (' + esc(editComp.type) + ') *</label>' +
                    (!isRegistrar && draft.students.length < (Number(editComp.teamSize) || 1)
                      ? '<button type="button" class="btn btn-amber btn-xs" id="btnCmModalAddStu">+ เพิ่มผู้เข้าแข่งขัน</button>'
                      : '') +
                  '</div>' +
                  '<div class="grid-2">' + stuHtml + '</div>' +
                '</div>' +
                '<div class="stack-sm">' +
                  '<div class="row-between">' +
                    '<label class="field-label" style="margin:0;">รายชื่อครูผู้ฝึกสอน (สูงสุด 3 ท่าน • ' + draft.coaches.length + '/3) *</label>' +
                    (!isRegistrar && draft.coaches.length < 3
                      ? '<button type="button" class="btn btn-primary btn-xs" id="btnCmModalAddCoach">+ เพิ่มครูผู้ฝึกสอน</button>'
                      : '') +
                  '</div>' +
                  '<div class="grid-2">' + coachHtml + '</div>' +
                '</div>' +
                (editComp.requiresSongs
                  ? '<div class="grid-2" style="background:#f0f9ff;padding:12px;border-radius:12px;border:1px solid #bae6fd;">' +
                      '<div><label class="field-label">เพลงรอบคัดเลือก *</label><input type="text" class="input" id="cmModalQSong" value="' + esc(draft.qualifyingSong) + '" required placeholder="ระบุชื่อเพลงรอบคัดเลือก" /></div>' +
                      '<div><label class="field-label">เพลงรอบตัดสิน *</label><input type="text" class="input" id="cmModalFSong" value="' + esc(draft.finalSong) + '" required placeholder="ระบุชื่อเพลงรอบตัดสิน" /></div>' +
                    '</div>'
                  : '') +
                '<div class="row-between" style="justify-content:flex-end;gap:10px;padding-top:8px;border-top:1px solid #e2e8f0;">' +
                  '<button type="button" class="btn btn-outline btn-sm" id="btnCancelCmEditModal">ยกเลิก</button>' +
                  '<button type="submit" class="btn btn-primary btn-sm">✓ บันทึกการแก้ไข</button>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>' +
        '</div>';

      document.getElementById('cmEditModalBackdrop').onclick = function (e) { if (e.target.id === 'cmEditModalBackdrop') closeAndCleanup(); };
      document.getElementById('btnCloseCmEditModal').onclick = closeAndCleanup;
      document.getElementById('btnCancelCmEditModal').onclick = closeAndCleanup;
      if (document.getElementById('cmEditSchSel')) {
        document.getElementById('cmEditSchSel').onchange = function (e) { draft.schoolId = e.target.value; };
      }
      document.getElementById('cmEditCompSel').onchange = function (e) {
        if (isRegistrar) return;
        const nextComp = getComp(e.target.value) || state.competitions[0];
        draft.competitionId = nextComp.id;
        draft.level = nextComp.levels[0] || '';
        const targetSize = Math.max(1, Number(nextComp.teamSize) || 1);
        const nextStu = [];
        for (let i = 0; i < targetSize; i += 1) {
          nextStu.push(draft.students[i] || { name: '', photoUrl: '' });
        }
        draft.students = nextStu;
        if (!nextComp.requiresSongs) {
          draft.qualifyingSong = '';
          draft.finalSong = '';
        }
        renderEditModal();
      };
      document.getElementById('cmEditLvlSel').onchange = function (e) { draft.level = e.target.value; };
      if (document.getElementById('btnCmModalAddStu')) {
        document.getElementById('btnCmModalAddStu').onclick = function () {
          if (isRegistrar) return;
          if (draft.students.length < (Number(editComp.teamSize) || 1)) {
            draft.students.push({ name: '', photoUrl: '' });
            renderEditModal();
          }
        };
      }
      if (document.getElementById('btnCmModalAddCoach')) {
        document.getElementById('btnCmModalAddCoach').onclick = function () {
          if (isRegistrar) return;
          if (draft.coaches.length < 3) {
            draft.coaches.push({ name: '', photoUrl: '' });
            renderEditModal();
          }
        };
      }
      mc.querySelectorAll('.cm-modal-stu-name').forEach(function (inp) {
        inp.oninput = function () { draft.students[Number(inp.getAttribute('data-idx'))].name = inp.value; };
      });
      mc.querySelectorAll('.cm-modal-stu-del').forEach(function (btn) {
        btn.onclick = function () {
          const idx = Number(btn.getAttribute('data-idx'));
          if (draft.students.length <= 1) return;
          const targetName = draft.students[idx] && draft.students[idx].name ? draft.students[idx].name.trim() : '';
          const hasPhoto = Boolean(draft.students[idx] && draft.students[idx].photoUrl);
          openConfirmModal(
            'ยืนยันลบรายชื่อผู้เข้าแข่งขัน',
            'ต้องการลบข้อมูล' + (targetName ? ' "' + targetName + '"' : 'ผู้เข้าแข่งขันคนที่ ' + (idx + 1)) + (hasPhoto ? ' และรูปภาพ' : '') + ' ออกจากทีมใช่หรือไม่?',
            function () {
              if (draft.students[idx] && draft.students[idx].photoUrl) cleanupDraftUploads([draft.students[idx].photoUrl]);
              draft.students.splice(idx, 1);
              showToast('ลบข้อมูลผู้เข้าแข่งขันออกจากรายการแล้ว');
              renderEditModal();
            }
          );
        };
      });
      mc.querySelectorAll('.cm-modal-stu-photo').forEach(function (inp) {
        inp.onchange = async function () {
          const f0 = inp.files && inp.files[0]; if (!f0) return;
          const idx = Number(inp.getAttribute('data-idx'));
          try {
            draft.students[idx].photoUrl = await uploadImageFile(f0, 'students', 600, 0.85, draft.students[idx] ? draft.students[idx].photoUrl : '');
            showToast('อัปโหลดรูปถ่ายนักเรียนแล้ว');
            renderEditModal();
          } catch (err) { showToast(err.message, 'error'); }
        };
      });
      mc.querySelectorAll('.cm-modal-stu-clear').forEach(function (btn) {
        btn.onclick = function () {
          const idx = Number(btn.getAttribute('data-idx'));
          const targetName = draft.students[idx] && draft.students[idx].name ? draft.students[idx].name.trim() : '';
          openConfirmModal(
            'ยืนยันลบรูปภาพผู้เข้าแข่งขัน',
            'ต้องการลบรูปถ่ายของ' + (targetName ? ' "' + targetName + '"' : 'ผู้เข้าแข่งขันคนที่ ' + (idx + 1)) + ' ออกใช่หรือไม่?',
            function () {
              if (draft.students[idx] && draft.students[idx].photoUrl) cleanupDraftUploads([draft.students[idx].photoUrl]);
              draft.students[idx].photoUrl = '';
              showToast('ลบรูปถ่ายผู้เข้าแข่งขันแล้ว');
              renderEditModal();
            },
            'ยืนยันลบรูป'
          );
        };
      });
      mc.querySelectorAll('.cm-modal-coach-name').forEach(function (inp) {
        inp.oninput = function () { draft.coaches[Number(inp.getAttribute('data-idx'))].name = inp.value; };
      });
      mc.querySelectorAll('.cm-modal-coach-del').forEach(function (btn) {
        btn.onclick = function () {
          const idx = Number(btn.getAttribute('data-idx'));
          if (draft.coaches.length <= 1) return;
          const targetName = draft.coaches[idx] && draft.coaches[idx].name ? draft.coaches[idx].name.trim() : '';
          const hasPhoto = Boolean(draft.coaches[idx] && draft.coaches[idx].photoUrl);
          openConfirmModal(
            'ยืนยันลบรายชื่อครูผู้ฝึกสอน',
            'ต้องการลบข้อมูล' + (targetName ? ' "' + targetName + '"' : 'ครูผู้ฝึกสอนคนที่ ' + (idx + 1)) + (hasPhoto ? ' และรูปภาพ' : '') + ' ออกจากทีมใช่หรือไม่?',
            function () {
              if (draft.coaches[idx] && draft.coaches[idx].photoUrl) cleanupDraftUploads([draft.coaches[idx].photoUrl]);
              draft.coaches.splice(idx, 1);
              showToast('ลบข้อมูลครูผู้ฝึกสอนออกจากรายการแล้ว');
              renderEditModal();
            }
          );
        };
      });
      mc.querySelectorAll('.cm-modal-coach-photo').forEach(function (inp) {
        inp.onchange = async function () {
          const f0 = inp.files && inp.files[0]; if (!f0) return;
          const idx = Number(inp.getAttribute('data-idx'));
          try {
            draft.coaches[idx].photoUrl = await uploadImageFile(f0, 'coaches', 600, 0.85, draft.coaches[idx] ? draft.coaches[idx].photoUrl : '');
            showToast('อัปโหลดรูปถ่ายครูแล้ว');
            renderEditModal();
          } catch (err) { showToast(err.message, 'error'); }
        };
      });
      mc.querySelectorAll('.cm-modal-coach-clear').forEach(function (btn) {
        btn.onclick = function () {
          const idx = Number(btn.getAttribute('data-idx'));
          const targetName = draft.coaches[idx] && draft.coaches[idx].name ? draft.coaches[idx].name.trim() : '';
          openConfirmModal(
            'ยืนยันลบรูปภาพครูผู้ฝึกสอน',
            'ต้องการลบรูปถ่ายของ' + (targetName ? ' "' + targetName + '"' : 'ครูผู้ฝึกสอนคนที่ ' + (idx + 1)) + ' ออกใช่หรือไม่?',
            function () {
              if (draft.coaches[idx] && draft.coaches[idx].photoUrl) cleanupDraftUploads([draft.coaches[idx].photoUrl]);
              draft.coaches[idx].photoUrl = '';
              showToast('ลบรูปถ่ายครูผู้ฝึกสอนแล้ว');
              renderEditModal();
            },
            'ยืนยันลบรูป'
          );
        };
      });
      if (document.getElementById('cmModalQSong')) {
        document.getElementById('cmModalQSong').oninput = function (e) { draft.qualifyingSong = e.target.value; };
        document.getElementById('cmModalFSong').oninput = function (e) { draft.finalSong = e.target.value; };
      }
      document.getElementById('cmEditModalForm').onsubmit = async function (e) {
        e.preventDefault();
        try {
          const res = await apiCall('save_registration', {
            id: draft.id,
            schoolId: draft.schoolId,
            competitionId: draft.competitionId,
            level: draft.level,
            students: draft.students,
            coaches: draft.coaches,
            qualifyingSong: draft.qualifyingSong,
            finalSong: draft.finalSong,
          });
          mc.innerHTML = '';
          showToast(res.message);
          renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    }

    renderEditModal();
  }

  function openAdminSchoolEditModal(sch) {
    if (!sch) return;
    const mc = document.getElementById('modalContainer');
    if (!mc) return;
    mc.innerHTML =
      '<div class="modal-backdrop" id="admSchModalBackdrop">' +
        '<div class="modal-box" style="max-width:640px;">' +
          '<div class="modal-header">' +
            '<div><div style="font-weight:800;font-size:16px;">✏ แก้ไขข้อมูลโรงเรียน</div><div style="font-size:12px;color:#d1fae5;">[' + esc(sch.schoolCode) + '] ' + esc(sch.name) + '</div></div>' +
            '<button type="button" class="btn btn-rose btn-sm" id="btnCloseAdmSchModal">✕ ปิด</button>' +
          '</div>' +
          '<div class="modal-body">' +
            '<form id="admSchModalForm" class="stack">' +
              '<div class="grid-2">' +
                '<div><label class="field-label">รหัสสถานศึกษา (User) *</label><input type="text" class="input" id="mSchCode" value="' + esc(sch.schoolCode) + '" required /></div>' +
                '<div><label class="field-label">ชื่อโรงเรียน *</label><input type="text" class="input" id="mSchName" value="' + esc(sch.name) + '" required /></div>' +
                '<div><label class="field-label">ชื่อผู้อำนวยการ *</label><input type="text" class="input" id="mSchDir" value="' + esc(sch.director) + '" required /></div>' +
                '<div><label class="field-label">เบอร์โทรศัพท์ติดต่อ</label><input type="text" class="input" id="mSchPhone" value="' + esc(sch.phone || '') + '" /></div>' +
                '<div><label class="field-label">ตำบล</label><input type="text" class="input" id="mSchSubdistrict" value="' + esc(sch.subdistrict || '') + '" /></div>' +
                '<div><label class="field-label">อำเภอ</label><input type="text" class="input" id="mSchDistrict" value="' + esc(sch.district || '') + '" /></div>' +
                '<div><label class="field-label">จังหวัด</label><input type="text" class="input" id="mSchProvince" value="' + esc(sch.province || '') + '" /></div>' +
                '<div><label class="field-label">รหัสไปรษณีย์ (5 หลัก)</label><input type="text" class="input" id="mSchPostal" inputmode="numeric" maxlength="5" value="' + esc(sch.postalCode || '') + '" /></div>' +
                '<div style="grid-column:1 / -1;"><label class="field-label">รหัสผ่านใหม่ (เว้นว่างหากไม่เปลี่ยน)</label><input type="password" class="input" id="mSchPass" placeholder="ระบุเฉพาะกรณีต้องการเปลี่ยนรหัสผ่าน" /></div>' +
              '</div>' +
              '<div class="row-between" style="justify-content:flex-end;gap:10px;padding-top:8px;border-top:1px solid #e2e8f0;">' +
                '<button type="button" class="btn btn-outline btn-sm" id="btnCancelAdmSchModal">ยกเลิก</button>' +
                '<button type="submit" class="btn btn-primary btn-sm">✓ บันทึกการแก้ไข</button>' +
              '</div>' +
            '</form>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.getElementById('admSchModalBackdrop').onclick = function (e) { if (e.target.id === 'admSchModalBackdrop') mc.innerHTML = ''; };
    document.getElementById('btnCloseAdmSchModal').onclick = function () { mc.innerHTML = ''; };
    document.getElementById('btnCancelAdmSchModal').onclick = function () { mc.innerHTML = ''; };
    document.getElementById('mSchPostal').oninput = function (e) { e.target.value = String(e.target.value || '').replace(/\D/g, '').slice(0, 5); };
    document.getElementById('admSchModalForm').onsubmit = async function (e) {
      e.preventDefault();
      const postalCode = document.getElementById('mSchPostal').value.trim();
      if (postalCode && !/^\d{5}$/.test(postalCode)) {
        showToast('รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก', 'error');
        document.getElementById('mSchPostal').focus();
        return;
      }
      try {
        const res = await apiCall('save_admin_school', {
          id: sch.id,
          schoolCode: document.getElementById('mSchCode').value,
          name: document.getElementById('mSchName').value,
          director: document.getElementById('mSchDir').value,
          phone: document.getElementById('mSchPhone').value,
          subdistrict: document.getElementById('mSchSubdistrict').value,
          district: document.getElementById('mSchDistrict').value,
          province: document.getElementById('mSchProvince').value,
          postalCode: postalCode,
          password: document.getElementById('mSchPass').value,
        });
        mc.innerHTML = '';
        showToast(res.message || 'แก้ไขข้อมูลโรงเรียนเรียบร้อยแล้ว');
        renderAll();
      } catch (err) { showToast(err.message, 'error'); }
    };
  }

  function openAdminJudgeEditModal(j) {
    if (!j) return;
    const mc = document.getElementById('modalContainer');
    if (!mc) return;
    const initialPhotoUrl = j.photoUrl || '';
    const draft = {
      id: j.id,
      username: j.username || '',
      password: '',
      pin: '',
      name: j.name || '',
      phone: j.phone || '',
      position: j.position || 'กรรมการตัดสิน',
      competitionId: (j.competitionId === 'comp-4' ? 'comp-3' : j.competitionId) || (state.competitions[0] ? state.competitions[0].id : ''),
      level: j.level || '',
      schoolId: j.schoolId || '',
      photoUrl: initialPhotoUrl,
    };
    function closeJdgModal() {
      if (draft.photoUrl && draft.photoUrl !== initialPhotoUrl) cleanupDraftUploads([draft.photoUrl]);
      mc.innerHTML = '';
    }
    function renderJdgModal() {
      const cObj = getComp(draft.competitionId) || state.competitions[0];
      if (cObj.levels.indexOf(draft.level) === -1) draft.level = cObj.levels[0] || '';
      mc.innerHTML =
        '<div class="modal-backdrop" id="admJdgModalBackdrop">' +
          '<div class="modal-box" style="max-width:680px;">' +
            '<div class="modal-header" style="background:linear-gradient(135deg,#0284c7,#4338ca);">' +
              '<div><div style="font-weight:800;font-size:16px;">✏ แก้ไขข้อมูลกรรมการตัดสิน</div><div style="font-size:12px;color:#e0f2fe;">' + esc(j.name) + ' (' + esc(j.username) + ')</div></div>' +
              '<button type="button" class="btn btn-rose btn-sm" id="btnCloseAdmJdgModal">✕ ปิด</button>' +
            '</div>' +
            '<div class="modal-body">' +
              '<form id="admJdgModalForm" class="stack">' +
                '<div class="grid-2">' +
                  '<div><label class="field-label">Username *</label><input type="text" class="input" id="mJdgUser" value="' + esc(draft.username) + '" required /></div>' +
                  '<div><label class="field-label">รหัสผ่านใหม่ (เว้นว่างหากไม่เปลี่ยน)</label><input type="password" class="input" id="mJdgPass" value="' + esc(draft.password) + '" /></div>' +
                  '<div><label class="field-label">ชื่อ-นามสกุลกรรมการ *</label><input type="text" class="input" id="mJdgName" value="' + esc(draft.name) + '" required /></div>' +
                  '<div><label class="field-label">เบอร์โทรศัพท์ (ตั้ง PIN 6 ตัวท้ายอัตโนมัติ)</label><input type="tel" inputmode="tel" maxlength="30" class="input" id="mJdgPhone" value="' + esc(draft.phone) + '" placeholder="เช่น 0812345678" /></div>' +
                  '<div><label class="field-label">PIN สแกน QR 4–6 หลักใหม่ (เว้นว่างถ้าไม่เปลี่ยน)</label><input type="text" inputmode="numeric" maxlength="6" class="input" id="mJdgPin" value="' + esc(draft.pin) + '" placeholder="อัตโนมัติจากเบอร์ 6 ตัวท้าย หรือกำหนดเอง" /></div>' +
                  '<div><label class="field-label">ตำแหน่ง</label><select class="select" id="mJdgPos">' +
                    '<option value="ประธานกรรมการตัดสิน"' + (draft.position === 'ประธานกรรมการตัดสิน' ? ' selected' : '') + '>ประธานกรรมการตัดสิน</option>' +
                    '<option value="กรรมการตัดสิน"' + (draft.position !== 'ประธานกรรมการตัดสิน' ? ' selected' : '') + '>กรรมการตัดสิน</option>' +
                  '</select></div>' +
                  '<div><label class="field-label">กิจกรรมที่รับผิดชอบ</label><select class="select" id="mJdgComp">' +
                    state.competitions.filter(function (c) { return c.id !== 'comp-4'; }).map(function (c) { return '<option value="' + esc(c.id) + '"' + ((draft.competitionId === 'comp-4' ? 'comp-3' : draft.competitionId) === c.id ? ' selected' : '') + '>' + esc(getJudgePanelSelectLabel(c)) + '</option>'; }).join('') +
                  '</select></div>' +
                  '<div><label class="field-label">ระดับชั้น</label><select class="select" id="mJdgLvl">' +
                    cObj.levels.map(function (l) { return '<option value="' + esc(l) + '"' + (draft.level === l ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') +
                  '</select></div>' +
                  '<div style="grid-column:1 / -1;"><label class="field-label">สังกัดโรงเรียน (ถ้ามี)</label><select class="select" id="mJdgSchool"><option value="">-- ไม่ระบุสังกัดโรงเรียน --</option>' +
                    state.schools.map(function (s) { return '<option value="' + esc(s.id) + '"' + (draft.schoolId === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') +
                  '</select></div>' +
                '</div>' +
                '<div class="card-compact row-between" style="background:#f8fafc;">' +
                  '<div class="row-wrap">' +
                    (safeImg(draft.photoUrl) ? '<img src="' + safeImg(draft.photoUrl) + '" style="width:44px;height:44px;border-radius:10px;object-fit:cover;border:1px solid #cbd5e1;" />' : '<span style="font-size:12px;color:#64748b;">ยังไม่มีรูปถ่ายกรรมการ</span>') +
                    '<label class="btn btn-outline btn-xs" style="cursor:pointer;">📷 ' + (draft.photoUrl ? 'เปลี่ยนรูปถ่าย' : 'อัปโหลดรูปถ่าย') + '<input type="file" accept="image/*" class="hidden" id="mJdgPhotoFile" /></label>' +
                    '<span style="font-size:10.5px;color:#94a3b8;">แนะนำ 400×500–600×750 px</span>' +
                    (draft.photoUrl ? '<button type="button" class="btn btn-rose btn-xs" id="btnClearMJdgPhoto">ลบรูป</button>' : '') +
                  '</div>' +
                '</div>' +
                '<div class="row-between" style="justify-content:flex-end;gap:10px;padding-top:8px;border-top:1px solid #e2e8f0;">' +
                  '<button type="button" class="btn btn-outline btn-sm" id="btnCancelAdmJdgModal">ยกเลิก</button>' +
                  '<button type="submit" class="btn btn-sky btn-sm">✓ บันทึกการแก้ไข</button>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>' +
        '</div>';
      document.getElementById('admJdgModalBackdrop').onclick = function (e) { if (e.target.id === 'admJdgModalBackdrop') closeJdgModal(); };
      document.getElementById('btnCloseAdmJdgModal').onclick = closeJdgModal;
      document.getElementById('btnCancelAdmJdgModal').onclick = closeJdgModal;
      document.getElementById('mJdgUser').oninput = function (e) { draft.username = e.target.value; };
      document.getElementById('mJdgPass').oninput = function (e) { draft.password = e.target.value; };
      document.getElementById('mJdgPin').oninput = function (e) { draft.pin = normalizePinInputDigits(e.target.value); e.target.value = draft.pin; };
      document.getElementById('mJdgName').oninput = function (e) { draft.name = e.target.value; };
      document.getElementById('mJdgPhone').oninput = function (e) {
        const nextPhone = e.target.value;
        const prevDigits = normalizePinInputDigits(draft.phone).replace(/\D/g, '');
        const prevAuto = prevDigits.length >= 6 ? prevDigits.slice(-6) : '';
        const nextDigits = normalizePinInputDigits(nextPhone).replace(/\D/g, '');
        const nextAuto = nextDigits.length >= 6 ? nextDigits.slice(-6) : '';
        const pinEl = document.getElementById('mJdgPin');
        const shouldSyncPin = draft.pin === '' || draft.pin === prevAuto;
        draft.phone = nextPhone;
        if (shouldSyncPin) {
          draft.pin = nextAuto;
          if (pinEl) pinEl.value = nextAuto;
        }
      };
      document.getElementById('mJdgPos').onchange = function (e) { draft.position = e.target.value; };
      document.getElementById('mJdgComp').onchange = function (e) { draft.competitionId = e.target.value; renderJdgModal(); };
      document.getElementById('mJdgLvl').onchange = function (e) { draft.level = e.target.value; };
      document.getElementById('mJdgSchool').onchange = function (e) { draft.schoolId = e.target.value; };
      document.getElementById('mJdgPhotoFile').onchange = async function (e) {
        const f = e.target.files && e.target.files[0]; if (!f) return;
        try {
          const prevDraft = draft.photoUrl !== initialPhotoUrl ? draft.photoUrl : '';
          draft.photoUrl = await uploadImageFile(f, 'judges', 600, 0.85, prevDraft);
          showToast('อัปโหลดรูปถ่ายกรรมการแล้ว');
          renderJdgModal();
        } catch (err) { showToast(err.message, 'error'); }
      };
      if (document.getElementById('btnClearMJdgPhoto')) {
        document.getElementById('btnClearMJdgPhoto').onclick = function () {
          if (draft.photoUrl && draft.photoUrl !== initialPhotoUrl) cleanupDraftUploads([draft.photoUrl]);
          draft.photoUrl = '';
          renderJdgModal();
        };
      }
      document.getElementById('admJdgModalForm').onsubmit = async function (e) {
        e.preventDefault();
        const cleanPin = normalizePinInputDigits(draft.pin);
        if (cleanPin && !/^\d{4,6}$/.test(cleanPin)) {
          showToast('รหัส PIN สำหรับสแกน QR ต้องเป็นตัวเลข 4–6 หลัก', 'error');
          document.getElementById('mJdgPin').focus();
          return;
        }
        try {
          const res = await apiCall('save_admin_judge', {
            id: draft.id,
            username: draft.username,
            password: draft.password,
            pin: cleanPin || undefined,
            name: draft.name,
            phone: draft.phone.trim(),
            position: draft.position,
            competitionId: draft.competitionId,
            level: draft.level,
            schoolId: draft.schoolId || '',
            photoUrl: draft.photoUrl || '',
          });
          mc.innerHTML = '';
          showToast(res.message || 'แก้ไขข้อมูลกรรมการเรียบร้อยแล้ว');
          renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    }
    renderJdgModal();
  }

  function openAdminAccountEditModal(kind, acc) {
    if (!acc) return;
    const mc = document.getElementById('modalContainer');
    if (!mc) return;
    const isManager = kind === 'manager';
    const title = isManager ? 'แก้ไขบัญชีผู้จัดการแข่งขัน' : 'แก้ไขบัญชีเจ้าหน้าที่ลงทะเบียน';
    const action = isManager ? 'save_admin_manager' : 'save_admin_registrar';
    const hdrGrad = isManager ? 'linear-gradient(135deg,#7c3aed,#9333ea)' : 'linear-gradient(135deg,#4f46e5,#2563eb)';
    mc.innerHTML =
      '<div class="modal-backdrop" id="admAccModalBackdrop">' +
        '<div class="modal-box" style="max-width:480px;">' +
          '<div class="modal-header" style="background:' + hdrGrad + ';">' +
            '<div style="font-weight:800;font-size:16px;">✏ ' + title + '</div>' +
            '<button type="button" class="btn btn-rose btn-sm" id="btnCloseAdmAccModal">✕ ปิด</button>' +
          '</div>' +
          '<div class="modal-body">' +
            '<form id="admAccModalForm" class="stack">' +
              '<div><label class="field-label">Username *</label><input type="text" class="input" id="mAccUser" value="' + esc(acc.username) + '" required /></div>' +
              '<div><label class="field-label">รหัสผ่านใหม่ (เว้นว่างหากไม่เปลี่ยน)</label><input type="password" class="input" id="mAccPass" placeholder="อย่างน้อย 4 ตัวอักษร" /></div>' +
              '<div><label class="field-label">ชื่อ-นามสกุล *</label><input type="text" class="input" id="mAccName" value="' + esc(acc.name) + '" required /></div>' +
              '<div><label class="field-label">เบอร์โทรศัพท์ติดต่อ</label><input type="text" class="input" id="mAccPhone" value="' + esc(acc.phone || '') + '" /></div>' +
              '<div class="row-between" style="justify-content:flex-end;gap:10px;padding-top:8px;border-top:1px solid #e2e8f0;">' +
                '<button type="button" class="btn btn-outline btn-sm" id="btnCancelAdmAccModal">ยกเลิก</button>' +
                '<button type="submit" class="btn btn-primary btn-sm">✓ บันทึกการแก้ไข</button>' +
              '</div>' +
            '</form>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.getElementById('admAccModalBackdrop').onclick = function (e) { if (e.target.id === 'admAccModalBackdrop') mc.innerHTML = ''; };
    document.getElementById('btnCloseAdmAccModal').onclick = function () { mc.innerHTML = ''; };
    document.getElementById('btnCancelAdmAccModal').onclick = function () { mc.innerHTML = ''; };
    document.getElementById('admAccModalForm').onsubmit = async function (e) {
      e.preventDefault();
      try {
        const res = await apiCall(action, {
          id: acc.id,
          username: document.getElementById('mAccUser').value,
          password: document.getElementById('mAccPass').value,
          name: document.getElementById('mAccName').value,
          phone: document.getElementById('mAccPhone').value,
        });
        mc.innerHTML = '';
        showToast(res.message || 'บันทึกการแก้ไขเรียบร้อยแล้ว');
        renderAll();
      } catch (err) { showToast(err.message, 'error'); }
    };
  }

  function openAdminAnnouncementEditModal(item) {
    if (!item) return;
    const mc = document.getElementById('modalContainer');
    if (!mc) return;
    const initialMediaUrl = item.mediaUrl || '';
    const draft = {
      id: item.id,
      title: item.title || '',
      description: item.description || '',
      mediaType: item.mediaType === 'video' ? 'video' : 'image',
      mediaUrl: initialMediaUrl,
      visible: item.visible !== false,
      uploading: false,
      saving: false,
    };
    function closeAnnModal() {
      if (draft.mediaUrl && draft.mediaUrl !== initialMediaUrl) cleanupDraftUploads([draft.mediaUrl]);
      mc.innerHTML = '';
    }
    function renderAnnModal() {
      mc.innerHTML =
        '<div class="modal-backdrop" id="admAnnModalBackdrop">' +
          '<div class="modal-box" style="max-width:640px;">' +
            '<div class="modal-header" style="background:linear-gradient(135deg,#d97706,#ea580c);">' +
              '<div style="font-weight:800;font-size:16px;">✏ แก้ไขรายการประกาศ</div>' +
              '<button type="button" class="btn btn-rose btn-sm" id="btnCloseAdmAnnModal">✕ ปิด</button>' +
            '</div>' +
            '<div class="modal-body">' +
              '<form id="admAnnModalForm" class="stack">' +
                '<div><label class="field-label">หัวข้อประกาศ *</label><input type="text" class="input" id="mAnnTitle" maxlength="180" required value="' + esc(draft.title) + '" /></div>' +
                '<div><label class="field-label">รายละเอียดเพิ่มเติม (ไม่บังคับ)</label><textarea class="input" id="mAnnDesc" rows="3" maxlength="600">' + esc(draft.description) + '</textarea></div>' +
                '<div class="row-between"><span class="field-label" style="margin:0;">ประเภทสื่อ *</span><div class="row-wrap">' +
                  '<button type="button" class="btn btn-xs ' + (draft.mediaType === 'image' ? 'btn-amber' : 'btn-outline') + '" id="btnMAnnImg">🖼 รูปภาพ</button>' +
                  '<button type="button" class="btn btn-xs ' + (draft.mediaType === 'video' ? 'btn-sky' : 'btn-outline') + '" id="btnMAnnVid">🎬 วีดีโอ</button>' +
                '</div></div>' +
                (draft.mediaType === 'image'
                  ? '<label class="btn btn-outline" style="justify-content:center;cursor:pointer;border-style:dashed;border-color:#f59e0b;background:#fffbeb;color:#92400e;">' +
                      (draft.uploading ? '⏳ กำลังอัปโหลดภาพ...' : '⬆ อัปโหลดไฟล์รูปภาพใหม่ (PNG / JPG / WebP)') +
                      '<input type="file" accept="image/png,image/jpeg,image/gif,image/webp" class="hidden" id="mAnnImgUpload" />' +
                    '</label>'
                  : '<label class="btn btn-outline" style="justify-content:center;cursor:pointer;border-style:dashed;border-color:#0284c7;background:#f0f9ff;color:#0369a1;">' +
                      (draft.uploading ? '⏳ กำลังอัปโหลดวีดีโอ...' : '⬆ อัปโหลดไฟล์วีดีโอใหม่ (MP4 / WebM / MOV ไม่เกิน 50 MB)') +
                      '<input type="file" accept="video/mp4,video/webm,video/quicktime,video/x-m4v,.mp4,.webm,.mov,.m4v" class="hidden" id="mAnnVidUpload" />' +
                    '</label>') +
                '<div><label class="field-label">ลิงก์ URL สื่อ *</label><input type="text" class="input" id="mAnnUrl" value="' + esc(draft.mediaUrl) + '" /></div>' +
                '<label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;cursor:pointer;">' +
                  '<input type="checkbox" id="mAnnVisible" ' + (draft.visible ? 'checked' : '') + ' />' +
                  '<span>แสดงประกาศนี้บนหน้าแรก</span>' +
                '</label>' +
                '<div class="row-between" style="justify-content:flex-end;gap:10px;padding-top:8px;border-top:1px solid #e2e8f0;">' +
                  '<button type="button" class="btn btn-outline btn-sm" id="btnCancelAdmAnnModal">ยกเลิก</button>' +
                  '<button type="submit" class="btn btn-amber btn-sm"' + (draft.uploading || draft.saving ? ' disabled' : '') + '>✓ บันทึกการแก้ไข</button>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>' +
        '</div>';
      document.getElementById('admAnnModalBackdrop').onclick = function (e) { if (e.target.id === 'admAnnModalBackdrop') closeAnnModal(); };
      document.getElementById('btnCloseAdmAnnModal').onclick = closeAnnModal;
      document.getElementById('btnCancelAdmAnnModal').onclick = closeAnnModal;
      document.getElementById('mAnnTitle').oninput = function (e) { draft.title = e.target.value; };
      document.getElementById('mAnnDesc').oninput = function (e) { draft.description = e.target.value; };
      document.getElementById('mAnnUrl').oninput = function (e) { draft.mediaUrl = e.target.value; };
      document.getElementById('mAnnVisible').onchange = function (e) { draft.visible = Boolean(e.target.checked); };
      document.getElementById('btnMAnnImg').onclick = function () {
        if (draft.mediaType !== 'image') { draft.mediaType = 'image'; draft.mediaUrl = ''; renderAnnModal(); }
      };
      document.getElementById('btnMAnnVid').onclick = function () {
        if (draft.mediaType !== 'video') { draft.mediaType = 'video'; draft.mediaUrl = ''; renderAnnModal(); }
      };
      if (document.getElementById('mAnnImgUpload')) {
        document.getElementById('mAnnImgUpload').onchange = async function (e) {
          const f = e.target.files && e.target.files[0]; if (!f) return;
          draft.uploading = true; renderAnnModal();
          try {
            const prevDraft = draft.mediaUrl !== initialMediaUrl ? draft.mediaUrl : '';
            draft.mediaUrl = await uploadImageFile(f, 'announcements', 1400, 0.88, prevDraft);
            showToast('อัปโหลดไฟล์รูปภาพประกาศแล้ว');
          } catch (err) { showToast(err.message, 'error'); }
          finally { draft.uploading = false; renderAnnModal(); }
        };
      }
      if (document.getElementById('mAnnVidUpload')) {
        document.getElementById('mAnnVidUpload').onchange = async function (e) {
          const f = e.target.files && e.target.files[0]; if (!f) return;
          draft.uploading = true; renderAnnModal();
          try {
            const prevDraft = draft.mediaUrl !== initialMediaUrl ? draft.mediaUrl : '';
            draft.mediaUrl = await uploadAnnouncementVideoFile(f, prevDraft);
            showToast('อัปโหลดไฟล์วีดีโอประกาศแล้ว');
          } catch (err) { showToast(err.message, 'error'); }
          finally { draft.uploading = false; renderAnnModal(); }
        };
      }
      document.getElementById('admAnnModalForm').onsubmit = async function (e) {
        e.preventDefault();
        if (!String(draft.title || '').trim()) { showToast('กรุณากรอกหัวข้อประกาศ', 'error'); return; }
        if (!String(draft.mediaUrl || '').trim()) { showToast('กรุณาอัปโหลดไฟล์สื่อหรือระบุลิงก์ URL', 'error'); return; }
        draft.saving = true; renderAnnModal();
        try {
          const res = await apiCall('save_announcement', {
            id: draft.id,
            title: String(draft.title).trim(),
            description: String(draft.description || '').trim(),
            mediaType: draft.mediaType,
            mediaUrl: String(draft.mediaUrl).trim(),
            visible: Boolean(draft.visible),
          });
          mc.innerHTML = '';
          showToast(res.message || 'แก้ไขประกาศเรียบร้อยแล้ว');
          renderAll();
        } catch (err) {
          draft.saving = false; renderAnnModal();
          showToast(err.message, 'error');
        }
      };
    }
    renderAnnModal();
  }

  function openCriterionEditModal(comp, critList, idx) {
    const target = critList[idx];
    if (!comp || !target) return;
    const mc = document.getElementById('modalContainer');
    if (!mc) return;
    mc.innerHTML =
      '<div class="modal-backdrop" id="critEditModalBackdrop">' +
        '<div class="modal-box" style="max-width:480px;">' +
          '<div class="modal-header">' +
            '<div><div style="font-weight:800;font-size:16px;">✏ แก้ไขเกณฑ์การตัดสิน (ข้อที่ ' + (idx + 1) + ')</div><div style="font-size:12px;color:#d1fae5;">' + esc(comp.name) + '</div></div>' +
            '<button type="button" class="btn btn-rose btn-sm" id="btnCloseCritEditModal">✕ ปิด</button>' +
          '</div>' +
          '<div class="modal-body">' +
            '<form id="critEditModalForm" class="stack">' +
              '<div><label class="field-label">หัวข้อเกณฑ์การตัดสิน *</label><input type="text" class="input" id="mCritLabel" value="' + esc(target.label) + '" required /></div>' +
              '<div><label class="field-label">คะแนนเต็ม *</label><input type="number" class="input" id="mCritMax" value="' + esc(target.max) + '" min="1" max="100" required /></div>' +
              '<div class="row-between" style="justify-content:flex-end;gap:10px;padding-top:8px;border-top:1px solid #e2e8f0;">' +
                '<button type="button" class="btn btn-outline btn-sm" id="btnCancelCritEditModal">ยกเลิก</button>' +
                '<button type="submit" class="btn btn-primary btn-sm">✓ บันทึกการแก้ไข</button>' +
              '</div>' +
            '</form>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.getElementById('critEditModalBackdrop').onclick = function (e) { if (e.target.id === 'critEditModalBackdrop') mc.innerHTML = ''; };
    document.getElementById('btnCloseCritEditModal').onclick = function () { mc.innerHTML = ''; };
    document.getElementById('btnCancelCritEditModal').onclick = function () { mc.innerHTML = ''; };
    document.getElementById('critEditModalForm').onsubmit = async function (e) {
      e.preventDefault();
      const label = document.getElementById('mCritLabel').value.trim();
      const max = Number(document.getElementById('mCritMax').value);
      if (!label || !max || max <= 0) return;
      const next = critList.slice();
      next[idx] = { key: target.key, label: label, max: max };
      try {
        const res = await apiCall('save_criteria', { competitionId: comp.id, criteria: next });
        mc.innerHTML = '';
        showToast(res.message || 'แก้ไขเกณฑ์การตัดสินเรียบร้อยแล้ว');
        renderAll();
      } catch (err) { showToast(err.message, 'error'); }
    };
  }

  function openCertOverrideEditModal(entry) {
    if (!entry || !entry.registryKey) return;
    const mc = document.getElementById('modalContainer');
    if (!mc) return;
    const schoolOrRole = entry.certType === 'judge' ? entry.roleLabel : (entry.schoolName || '-');
    const activityText = entry.activityName ? (entry.activityName + (entry.levelName ? (' (' + entry.levelName + ')') : '')) : (entry.line3Activity || '-');
    mc.innerHTML =
      '<div class="modal-backdrop" id="certOvModalBackdrop">' +
        '<div class="modal-box" style="max-width:500px;">' +
          '<div class="modal-header" style="background:linear-gradient(135deg,#d97706,#ea580c);">' +
            '<div><div style="font-weight:800;font-size:16px;">🏅 แก้ไขเลขที่เกียรติบัตร</div><div style="font-size:12px;color:#fef3c7;">' + esc(entry.recipientTypeLabel || '') + ' • ' + esc(entry.recipientName) + '</div></div>' +
            '<button type="button" class="btn btn-rose btn-sm" id="btnCloseCertOvModal">✕ ปิด</button>' +
          '</div>' +
          '<div class="modal-body">' +
            '<form id="certOvModalForm" class="stack">' +
              '<div class="card-compact stack-sm" style="background:#f8fafc;font-size:12.5px;">' +
                '<div><strong>ผู้รับ:</strong> ' + esc(entry.recipientName) + '</div>' +
                '<div><strong>สังกัด / ตำแหน่ง:</strong> ' + esc(schoolOrRole) + '</div>' +
                '<div><strong>รายการ:</strong> ' + esc(activityText) + '</div>' +
                '<div><strong>เลขที่อัตโนมัติ:</strong> <span style="font-weight:400;">' + esc(entry.autoCertNumber || entry.certNumber) + '</span></div>' +
              '</div>' +
              '<div>' +
                '<div class="row-between" style="margin-bottom:4px;"><label class="field-label" style="margin:0;">เลขที่เกียรติบัตร</label><button type="button" id="btnFillAutoCertNum" style="background:none;border:none;color:#b45309;font-size:11.5px;font-weight:700;cursor:pointer;text-decoration:underline;">ใช้เลขที่อัตโนมัติ</button></div>' +
                '<input type="text" class="input" id="mCertOvInput" style="font-weight:400;" value="' + esc(entry.certNumber) + '" placeholder="เว้นว่างเพื่อกลับไปใช้เลขที่อัตโนมัติ" />' +
              '</div>' +
              '<div class="row-between" style="padding-top:8px;border-top:1px solid #e2e8f0;">' +
                '<button type="button" class="btn btn-outline btn-sm" id="btnResetCertOvAuto">↺ คืนค่าอัตโนมัติ</button>' +
                '<div class="row-wrap">' +
                  '<button type="button" class="btn btn-outline btn-sm" id="btnCancelCertOvModal">ยกเลิก</button>' +
                  '<button type="submit" class="btn btn-amber btn-sm">✓ บันทึกเลขที่</button>' +
                '</div>' +
              '</div>' +
            '</form>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.getElementById('certOvModalBackdrop').onclick = function (e) { if (e.target.id === 'certOvModalBackdrop') mc.innerHTML = ''; };
    document.getElementById('btnCloseCertOvModal').onclick = function () { mc.innerHTML = ''; };
    document.getElementById('btnCancelCertOvModal').onclick = function () { mc.innerHTML = ''; };
    document.getElementById('btnFillAutoCertNum').onclick = function () {
      document.getElementById('mCertOvInput').value = entry.autoCertNumber || entry.certNumber;
    };
    document.getElementById('btnResetCertOvAuto').onclick = async function () {
      try {
        const res = await apiCall('save_cert_override', { key: entry.registryKey, certNumber: '' });
        mc.innerHTML = '';
        showToast(res.message || 'คืนค่าเลขที่อัตโนมัติเรียบร้อยแล้ว');
        renderAll();
      } catch (err) { showToast(err.message, 'error'); }
    };
    document.getElementById('certOvModalForm').onsubmit = async function (e) {
      e.preventDefault();
      const val = document.getElementById('mCertOvInput').value.trim();
      try {
        const res = await apiCall('save_cert_override', { key: entry.registryKey, certNumber: val });
        mc.innerHTML = '';
        showToast(res.message || 'อัปเดตเลขที่เกียรติบัตรเรียบร้อยแล้ว');
        renderAll();
      } catch (err) { showToast(err.message, 'error'); }
    };
  }

  function openQrCheckinScannerModal(mode) {
    const container = document.getElementById('modalContainer');
    if (!container) return;

    const isTrophyMode = mode === 'trophy';
    const trophySchedule = isTrophyMode ? buildTop5TrophySchedule(state.competitions) : null;
    const rankedByRegId = isTrophyMode ? buildRankedEntryLookup() : null;

    let stream = null;
    let scanTimer = null;
    let scanBusy = false;
    let facingMode = 'environment';
    let torchEnabled = false;
    let matchedRegId = null;
    let recipientNameDraft = '';
    const recentScans = [];
    const workCanvas = document.createElement('canvas');

    let nativeDetector = null;
    try {
      if (typeof window.BarcodeDetector === 'function') {
        nativeDetector = new window.BarcodeDetector({ formats: ['qr_code'] });
      }
    } catch (_err) {
      nativeDetector = null;
    }

    function playBeep() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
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
        setTimeout(function () { if (ctx.close) ctx.close().catch(function () {}); }, 250);
      } catch (_err) {}
    }

    function stopCamera() {
      if (scanTimer) {
        clearInterval(scanTimer);
        scanTimer = null;
      }
      scanBusy = false;
      if (stream) {
        stream.getTracks().forEach(function (t) { try { t.stop(); } catch (_e) {} });
        stream = null;
      }
      torchEnabled = false;
    }

    function closeModal() {
      stopCamera();
      container.innerHTML = '';
    }

    async function decodeSource(source) {
      const w = source instanceof HTMLVideoElement ? source.videoWidth : (source.naturalWidth || source.width);
      const h = source instanceof HTMLVideoElement ? source.videoHeight : (source.naturalHeight || source.height);
      if (!w || !h) return null;

      if (nativeDetector) {
        try {
          const hits = await nativeDetector.detect(source);
          if (hits && hits.length > 0 && hits[0].rawValue) {
            return String(hits[0].rawValue).trim();
          }
        } catch (_e) {}
      }

      if (typeof window.jsQR !== 'function') return null;
      const scale = Math.min(1, 720 / Math.max(w, h));
      const tw = Math.max(1, Math.round(w * scale));
      const th = Math.max(1, Math.round(h * scale));
      if (workCanvas.width !== tw || workCanvas.height !== th) {
        workCanvas.width = tw;
        workCanvas.height = th;
      }
      const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;
      ctx.drawImage(source, 0, 0, tw, th);
      const imgData = ctx.getImageData(0, 0, tw, th);
      const decoded = window.jsQR(imgData.data, tw, th, { inversionAttempts: 'attemptBoth' });
      return decoded && decoded.data ? String(decoded.data).trim() : null;
    }

    function selectMatchedTeam(regObj) {
      matchedRegId = regObj.id;
      recipientNameDraft = isTrophyMode && state.trophyCheckIns && state.trophyCheckIns[regObj.id]
        ? String(state.trophyCheckIns[regObj.id].recipientName || '')
        : '';
    }

    function handleDecodedText(rawText) {
      const parsedId = P.parseTeamQrPayload ? P.parseTeamQrPayload(rawText) : String(rawText || '').trim();
      if (!parsedId) {
        showScannerNotice('ไม่พบรหัสทีมใน QR Code นี้');
        return false;
      }
      const found = state.registrations.find(function (r) {
        return r.id === parsedId || r.id.toLowerCase() === parsedId.toLowerCase();
      });
      if (!found) {
        showScannerNotice('ไม่พบข้อมูลทีมรหัส "' + parsedId + '" ในระบบ');
        return false;
      }
      playBeep();
      if (navigator.vibrate) navigator.vibrate(90);
      selectMatchedTeam(found);
      const sch = getSchool(found.schoolId);
      const comp = getComp(found.competitionId);
      const idxExisting = recentScans.findIndex(function (x) { return x.regId === found.id; });
      if (idxExisting !== -1) recentScans.splice(idxExisting, 1);
      recentScans.unshift({
        regId: found.id,
        schoolName: sch ? sch.name : '-',
        compName: comp ? comp.name : '-',
        level: found.level,
        scannedAt: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      });
      if (recentScans.length > 6) recentScans.length = 6;
      stopCamera();
      renderScannerBody();
      return true;
    }

    function showScannerNotice(msg) {
      const el = document.getElementById('qrScanNoticeBox');
      if (!el) return;
      if (!msg) {
        el.style.display = 'none';
        el.textContent = '';
      } else {
        el.style.display = 'block';
        el.textContent = msg;
      }
    }

    async function startCamera() {
      stopCamera();
      const videoEl = document.getElementById('qrScannerVideo');
      const statusEl = document.getElementById('qrCamStatusBadge');
      const errBox = document.getElementById('qrCamErrBox');
      const torchBtn = document.getElementById('btnQrTorch');
      if (!videoEl) return;

      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        if (errBox) {
          errBox.style.display = 'flex';
          errBox.querySelector('.qr-err-msg').textContent = 'เบราว์เซอร์หรือการเชื่อมต่อนี้ไม่รองรับการเปิดกล้องสด กรุณาใช้ผ่าน HTTPS หรือใช้ปุ่มถ่ายภาพ/เลือกรูป QR ด้านล่าง';
        }
        return;
      }

      if (errBox) errBox.style.display = 'none';
      if (statusEl) statusEl.textContent = 'กำลังเปิดกล้องมือถือ...';

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false
        });
        videoEl.srcObject = stream;
        videoEl.setAttribute('playsinline', 'true');
        await videoEl.play().catch(function () {});

        const track = stream.getVideoTracks()[0];
        const caps = track && typeof track.getCapabilities === 'function' ? track.getCapabilities() : null;
        if (torchBtn) torchBtn.style.display = (caps && caps.torch) ? 'inline-flex' : 'none';
        if (statusEl) statusEl.textContent = 'วาง QR Code ให้อยู่ในกรอบสีเขียว';

        scanTimer = setInterval(function () {
          if (scanBusy || !videoEl || videoEl.readyState < 2 || videoEl.videoWidth === 0) return;
          scanBusy = true;
          decodeSource(videoEl).then(function (txt) {
            if (txt) handleDecodedText(txt);
          }).catch(function () {}).finally(function () {
            scanBusy = false;
          });
        }, 160);
      } catch (err) {
        stopCamera();
        if (errBox) {
          errBox.style.display = 'flex';
          errBox.querySelector('.qr-err-msg').textContent = (err && err.name === 'NotAllowedError')
            ? 'ไม่ได้รับอนุญาตให้เข้าถึงกล้อง กรุณากดอนุญาตการใช้กล้อง หรือใช้ปุ่มถ่ายภาพ/เลือกรูป QR ด้านล่าง'
            : 'ไม่สามารถเปิดกล้องได้ กรุณาใช้ปุ่มถ่ายภาพ/เลือกรูป QR หรือกรอกรหัสทีมแทน';
        }
      }
    }

    function renderScannerBody() {
      const bodyEl = document.getElementById('qrModalDynamicBody');
      if (!bodyEl) return;

      const reg = matchedRegId ? state.registrations.find(function (r) { return r.id === matchedRegId; }) : null;
      const freshRankedLookup = isTrophyMode ? buildRankedEntryLookup() : rankedByRegId;

      let contentHtml = '';
      if (!reg) {
        contentHtml =
          '<div style="position:relative;border-radius:16px;overflow:hidden;background:#020617;aspect-ratio:4/3;max-height:330px;width:100%;display:flex;align-items:center;justify-content:center;border:1px solid #cbd5e1;">' +
            '<video id="qrScannerVideo" playsinline muted autoplay style="width:100%;height:100%;object-fit:cover;"></video>' +
            '<div style="pointer-events:none;position:absolute;inset:0;display:flex;align-items:center;justify-content:center;">' +
              '<div style="width:210px;height:210px;border-radius:16px;border:2px solid #34d399;box-shadow:0 0 0 9999px rgba(15,23,42,0.38);"></div>' +
            '</div>' +
            '<div style="position:absolute;top:10px;left:10px;right:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
              '<span id="qrCamStatusBadge" style="background:rgba(15,23,42,0.78);color:#6ee7b7;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;">กำลังเปิดกล้อง...</span>' +
              '<div style="display:flex;gap:6px;">' +
                '<button type="button" id="btnQrTorch" style="display:none;background:rgba(15,23,42,0.78);color:#fff;border:none;border-radius:999px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;">🔦 ไฟฉาย</button>' +
                '<button type="button" id="btnQrFlipCam" style="background:rgba(15,23,42,0.78);color:#fff;border:none;border-radius:999px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;">🔄 สลับกล้อง</button>' +
              '</div>' +
            '</div>' +
            '<div id="qrCamErrBox" style="display:none;position:absolute;inset:0;background:rgba(15,23,42,0.88);color:#fff;padding:20px;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;">' +
              '<div class="qr-err-msg" style="font-size:13px;line-height:1.5;max-width:360px;"></div>' +
              '<button type="button" id="btnQrRetryCam" class="btn btn-primary btn-sm">ลองเปิดกล้องอีกครั้ง</button>' +
            '</div>' +
          '</div>' +
          '<div id="qrScanNoticeBox" style="display:none;background:#fff1f2;border:1px solid #fecdd3;color:#be123c;padding:10px 12px;border-radius:12px;font-size:13px;font-weight:700;"></div>' +
          '<div class="grid-2" style="gap:10px;">' +
            '<label class="btn btn-outline" style="justify-content:center;cursor:pointer;border-color:#c7d2fe;background:#eef2ff;color:#3730a3;">' +
              '🖼 ถ่ายภาพ / เลือกรูป QR Code' +
              '<input type="file" accept="image/*" capture="environment" id="qrFileInp" class="hidden" />' +
            '</label>' +
            '<form id="qrManualForm" style="display:flex;gap:8px;">' +
              '<input type="text" id="qrManualInp" class="input" placeholder="กรอก/วางรหัสทีม (เช่น reg-1)" />' +
              '<button type="submit" class="btn btn-primary btn-sm" style="white-space:nowrap;">ดึงข้อมูล</button>' +
            '</form>' +
          '</div>';
      } else {
        const sch = getSchool(reg.schoolId);
        const comp = getComp(reg.competitionId);
        const sched = state.schedules[reg.competitionId + '__' + reg.level] || { venue: 'กำหนดในวันงาน', timeRange: '08.30 น.' };
        const isAbs = Boolean(state.absentRegs[reg.id]);
        const isChk = isRegCheckedIn(reg.id);
        const chkInfo = state.checkIns[reg.id];
        const metaApproved = Boolean((state.evalMeta[reg.competitionId + '__' + reg.level] || {}).approved);

        const rankedInfo = freshRankedLookup ? freshRankedLookup[reg.id] : null;
        const isTop5Eligible = Boolean(!isAbs && rankedInfo && rankedInfo.hasScore && rankedInfo.rankNum && rankedInfo.rankNum >= 1 && rankedInfo.rankNum <= 5);
        const trophyOrderNum = (isTrophyMode && isTop5Eligible && trophySchedule)
          ? trophySchedule.lookupByKey[reg.competitionId + '__' + String(reg.level || '').trim() + '__' + rankedInfo.rankNum]
          : null;
        const tRec = (state.trophyCheckIns && state.trophyCheckIns[reg.id]) || null;
        const isTrophyReceived = Boolean(tRec && tRec.status === 'received');
        const isTrophyRegistered = Boolean(tRec && (tRec.checkedIn || tRec.status === 'registered' || tRec.status === 'received'));

        const stuHtml = (reg.students || []).map(function (st, i) {
          const pUrl = safeImg(st.photoUrl);
          return '<div style="display:flex;align-items:center;gap:8px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:6px 10px;">' +
            (pUrl
              ? '<img src="' + esc(pUrl) + '" style="width:34px;height:34px;border-radius:8px;object-fit:cover;object-position:top;" />'
              : '<span style="width:34px;height:34px;border-radius:8px;background:#e2e8f0;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;">' + (i + 1) + '</span>') +
            '<strong style="font-size:13px;">' + (i + 1) + '. ' + esc(st.name) + '</strong>' +
          '</div>';
        }).join('');

        const cardBorder = isTrophyMode
          ? (isTrophyReceived ? '#a7f3d0' : isTrophyRegistered ? '#bae6fd' : (!isTop5Eligible ? '#fecdd3' : '#fde68a'))
          : (isChk ? '#a7f3d0' : isAbs ? '#fecdd3' : '#fde68a');
        const cardBg = isTrophyMode
          ? (isTrophyReceived ? '#ecfdf5' : isTrophyRegistered ? '#f0f9ff' : (!isTop5Eligible ? '#fff1f2' : '#fffbeb'))
          : (isChk ? '#ecfdf5' : isAbs ? '#fff1f2' : '#fffbeb');

        const statusBadgeHtml = isTrophyMode
          ? (!isTop5Eligible
              ? '<span class="badge badge-rose">ไม่เข้าเกณฑ์รับโล่ 1–5</span>'
              : isTrophyReceived
              ? '<span class="badge badge-emerald">มอบโล่รางวัลเรียบร้อย</span>'
              : isTrophyRegistered
              ? '<span class="badge badge-sky">ลงทะเบียนรับโล่แล้ว</span>'
              : '<span class="badge badge-amber">รอลงทะเบียนรับโล่</span>')
          : (isAbs
              ? '<span class="badge badge-rose">ไม่เข้าร่วมแข่งขัน</span>'
              : (isChk ? '<span class="badge badge-emerald">ลงทะเบียนแล้ว</span>' : '<span class="badge badge-amber">รอลงทะเบียน</span>'));

        const trophySummaryBoxHtml = isTrophyMode
          ? '<div style="background:#fff;border:1px solid #fde68a;border-radius:12px;padding:12px;">' +
              (isTop5Eligible
                ? '<div class="row-between" style="gap:10px;align-items:center;">' +
                    '<div>' +
                      '<div style="font-size:13px;font-weight:800;color:#92400e;">🏆 ' + esc(getRankAwardLabel(rankedInfo.rankNum, false, true, 'ลำดับที่')) + '</div>' +
                      '<div style="font-size:12px;color:#475569;margin-top:2px;">คะแนนรวม: <strong class="tabular-nums" style="color:#0f172a;">' + Number(rankedInfo.score || 0).toFixed(2) + '</strong>' +
                        (trophyOrderNum ? ' · ' + (trophyOrderNum <= 15 ? 'ช่วงที่ ๑ : รางวัลชนะเลิศ ๕ กิจกรรม (โล่รางวัลประทานสมเด็จพระสังฆราชฯ)' : 'ช่วงที่ 2 (ลำดับที่เหลือ)') : '') +
                      '</div>' +
                    '</div>' +
                    '<div style="background:#fef3c7;border:1px solid #fcd34d;border-radius:12px;padding:8px 14px;text-align:center;flex-shrink:0;">' +
                      '<div style="font-size:10.5px;font-weight:700;color:#92400e;">คิวเข้ารับโล่บนเวที</div>' +
                      '<div class="tabular-nums" style="font-size:20px;font-weight:800;color:#78350f;">' + (trophyOrderNum ? '#' + trophyOrderNum : '-') + '</div>' +
                    '</div>' +
                  '</div>'
                : '<div style="font-size:13px;font-weight:700;color:#be123c;">⚠️ ' +
                    (isAbs
                      ? 'ทีมนี้ถูกบันทึกสถานะไม่เข้าร่วมแข่งขัน จึงไม่มีสิทธิ์ลงทะเบียนรับโล่รางวัล'
                      : 'ทีมนี้ยังไม่ติดอันดับที่ 1–5 หรือยังไม่มีผลคะแนน กรุณาตรวจสอบผลคะแนนก่อนลงทะเบียนรับโล่') +
                  '</div>') +
            '</div>'
          : '';

        const actionsSectionHtml = isTrophyMode
          ? (isTop5Eligible
              ? '<div class="stack-sm">' +
                  '<label class="field-label" style="margin:0;">ชื่อผู้มารับโล่ / ผู้แทนรับมอบ (ไม่บังคับ)</label>' +
                  '<input type="text" maxlength="120" id="qrTrophyRecipientInp" class="input" value="' + esc(recipientNameDraft) + '" placeholder="เช่น ชื่อนักเรียน / ครูผู้ฝึกสอน / ผู้อำนวยการ" />' +
                '</div>'
              : '') +
            '<div class="row-wrap" style="gap:8px;">' +
              '<button type="button" id="btnQrTrophyRegister" class="btn btn-sky" style="flex:1;justify-content:center;padding:11px 14px;"' + (!isTop5Eligible ? ' disabled' : '') + '>✓ ' + (isTrophyRegistered && !isTrophyReceived ? 'ลงทะเบียนรับโล่แล้ว (อัปเดต)' : 'ยืนยันลงทะเบียนเข้ารับโล่') + '</button>' +
              '<button type="button" id="btnQrTrophyReceived" class="btn btn-primary" style="flex:1;justify-content:center;padding:11px 14px;"' + (!isTop5Eligible ? ' disabled' : '') + '>🏆 ' + (isTrophyReceived ? 'มอบโล่รางวัลแล้ว (อัปเดต)' : 'บันทึกมอบโล่เรียบร้อย') + '</button>' +
            '</div>' +
            '<div class="row-between" style="flex-wrap:wrap;gap:8px;">' +
              '<div>' +
                (isTrophyRegistered ? '<button type="button" id="btnQrTrophyCancel" class="btn btn-amber btn-xs">✕ ยกเลิกการลงทะเบียนรับโล่</button>' : '') +
              '</div>' +
              '<button type="button" id="btnQrScanNext" class="btn btn-amber btn-sm">🔄 สแกนทีมถัดไป</button>' +
            '</div>'
          : '<div class="row-wrap" style="gap:8px;">' +
              '<button type="button" id="btnQrCheckinConfirm" class="btn btn-primary" style="flex:1;justify-content:center;padding:11px 16px;">✓ ' + (isChk ? 'ลงทะเบียนเข้าร่วมแล้ว (กดซ้ำเพื่ออัปเดต)' : 'ยืนยันลงทะเบียนเข้าร่วมแข่งขัน (เช็กอิน)') + '</button>' +
              ((isChk || isAbs) ? '<button type="button" id="btnQrCheckinPending" class="btn btn-amber">ยกเลิกการเช็กอิน</button>' : '') +
            '</div>' +
            '<div class="row-between" style="flex-wrap:wrap;gap:8px;">' +
              '<div class="row-wrap" style="gap:6px;">' +
                '<button type="button" id="btnQrCheckinAbsent" class="btn btn-rose btn-xs"' + (metaApproved ? ' disabled' : '') + '>ไม่เข้าร่วมแข่งขัน</button>' +
                '<button type="button" id="btnQrEditTeam" class="btn btn-outline btn-xs">✏ แก้ไขข้อมูลทีม</button>' +
              '</div>' +
              '<button type="button" id="btnQrScanNext" class="btn btn-primary btn-sm" style="background:linear-gradient(to right,#4f46e5,#0284c7);">🔄 สแกนทีมถัดไป</button>' +
            '</div>';

        contentHtml =
          '<div style="border-radius:16px;padding:16px;border:1px solid ' + cardBorder + ';background:' + cardBg + ';" class="stack">' +
            '<div class="row-between" style="align-items:flex-start;">' +
              '<div>' +
                '<div style="font-size:11px;font-weight:700;color:#64748b;">รหัสทีม: ' + esc(reg.id) + '</div>' +
                '<h4 style="margin:2px 0 0;font-size:17px;color:#0f172a;">🏫 ' + esc(sch ? sch.name : '-') + '</h4>' +
                '<div style="font-size:12px;color:#475569;">รหัสสถานศึกษา: ' + esc(sch ? sch.schoolCode : '-') + '</div>' +
              '</div>' +
              statusBadgeHtml +
            '</div>' +
            trophySummaryBoxHtml +
            '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:12px;" class="stack-sm">' +
              '<div style="font-weight:800;color:#3730a3;font-size:14px;">' + esc(comp ? comp.name : '-') + ' (' + esc(reg.level) + ')</div>' +
              '<div style="font-size:12px;color:#64748b;">สถานที่: <strong>' + esc(sched.venue) + '</strong> • เวลา: <strong>' + esc(sched.timeRange) + '</strong></div>' +
              '<div style="border-top:1px solid #f1f5f9;padding-top:8px;">' +
                '<div style="font-size:12px;font-weight:700;margin-bottom:6px;">ผู้เข้าแข่งขัน (' + (reg.students || []).length + ' คน)</div>' +
                '<div class="grid-2" style="gap:8px;">' + stuHtml + '</div>' +
              '</div>' +
              '<div style="font-size:12px;color:#475569;"><strong>ครูผู้ฝึกสอน:</strong> ' + esc((reg.coaches || []).map(function (c) { return typeof c === 'string' ? c : c.name; }).join(', ') || '-') + '</div>' +
              (comp && comp.requiresSongs ? '<div style="font-size:12px;color:#0369a1;background:#f0f9ff;padding:6px 10px;border-radius:8px;"><strong>เพลงคัดเลือก:</strong> ' + esc(reg.qualifyingSong || '-') + ' • <strong>เพลงตัดสิน:</strong> ' + esc(reg.finalSong || '-') + '</div>' : '') +
              (!isTrophyMode && isChk && chkInfo && chkInfo.updatedBy ? '<div style="font-size:11.5px;color:#047857;font-weight:700;">บันทึกเช็กอินล่าสุดโดย: ' + esc(chkInfo.updatedBy) + '</div>' : '') +
              (isTrophyMode && isTrophyRegistered && tRec && tRec.updatedBy
                ? '<div style="font-size:11.5px;color:#047857;font-weight:700;">บันทึกล่าสุดโดย: ' + esc(tRec.updatedBy) + (tRec.recipientName ? ' · ผู้รับโล่: ' + esc(tRec.recipientName) : '') + '</div>'
                : '') +
            '</div>' +
            actionsSectionHtml +
          '</div>';
      }

      const recentHtml = recentScans.length > 0
        ? '<div class="card-compact" style="background:#f8fafc;border:1px solid #e2e8f0;">' +
            '<div style="font-size:12px;font-weight:700;color:#475569;margin-bottom:6px;">รายการที่สแกนล่าสุดในรอบนี้ (' + recentScans.length + ')</div>' +
            '<div class="stack-sm" style="max-height:130px;overflow-y:auto;">' +
              recentScans.map(function (item) {
                let badgeCls = 'badge-amber';
                let badgeLabel = 'รอเช็กอิน';
                if (isTrophyMode) {
                  const rec = state.trophyCheckIns && state.trophyCheckIns[item.regId];
                  const rk = freshRankedLookup ? freshRankedLookup[item.regId] : null;
                  const elig = Boolean(!state.absentRegs[item.regId] && rk && rk.hasScore && rk.rankNum && rk.rankNum <= 5);
                  if (rec && rec.status === 'received') {
                    badgeCls = 'badge-emerald';
                    badgeLabel = 'มอบโล่แล้ว';
                  } else if (rec && rec.checkedIn) {
                    badgeCls = 'badge-sky';
                    badgeLabel = 'ลงทะเบียนรับโล่แล้ว';
                  } else if (!elig) {
                    badgeCls = 'badge-rose';
                    badgeLabel = 'ไม่ติด 1–5';
                  } else {
                    badgeCls = 'badge-amber';
                    badgeLabel = 'รอรับโล่';
                  }
                } else {
                  const done = isRegCheckedIn(item.regId);
                  badgeCls = done ? 'badge-emerald' : (state.absentRegs[item.regId] ? 'badge-rose' : 'badge-amber');
                  badgeLabel = done ? 'เช็กอินแล้ว' : (state.absentRegs[item.regId] ? 'ไม่เข้าร่วม' : 'รอเช็กอิน');
                }
                return '<button type="button" class="qr-recent-item" data-id="' + esc(item.regId) + '" style="width:100%;text-align:left;background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:7px 10px;display:flex;justify-content:space-between;align-items:center;cursor:pointer;">' +
                  '<div><div style="font-weight:700;font-size:12.5px;color:#0f172a;">' + esc(item.schoolName) + '</div><div style="font-size:11px;color:#64748b;">' + esc(item.compName) + ' (' + esc(item.level) + ') • ' + esc(item.scannedAt) + '</div></div>' +
                  '<span class="badge ' + badgeCls + '">' + esc(badgeLabel) + '</span>' +
                '</button>';
              }).join('') +
            '</div>' +
          '</div>'
        : '';

      bodyEl.innerHTML = '<div class="stack">' + contentHtml + recentHtml + '</div>';

      if (!reg) {
        if (document.getElementById('btnQrFlipCam')) {
          document.getElementById('btnQrFlipCam').onclick = function () {
            facingMode = facingMode === 'environment' ? 'user' : 'environment';
            startCamera();
          };
        }
        if (document.getElementById('btnQrTorch')) {
          document.getElementById('btnQrTorch').onclick = async function () {
            const tr = stream && stream.getVideoTracks()[0];
            if (!tr || !tr.applyConstraints) return;
            torchEnabled = !torchEnabled;
            try { await tr.applyConstraints({ advanced: [{ torch: torchEnabled }] }); } catch (_e) {}
          };
        }
        if (document.getElementById('btnQrRetryCam')) {
          document.getElementById('btnQrRetryCam').onclick = function () { startCamera(); };
        }
        if (document.getElementById('qrFileInp')) {
          document.getElementById('qrFileInp').onchange = function (e) {
            const f = e.target.files && e.target.files[0];
            e.target.value = '';
            if (!f) return;
            const objUrl = URL.createObjectURL(f);
            const img = new Image();
            img.onload = function () {
              decodeSource(img).then(function (txt) {
                URL.revokeObjectURL(objUrl);
                if (!txt) showScannerNotice('ไม่พบ QR Code ในภาพที่เลือก กรุณาลองถ่ายใหม่ให้ชัดเจน');
                else handleDecodedText(txt);
              }).catch(function () { URL.revokeObjectURL(objUrl); showScannerNotice('ไม่สามารถอ่านภาพ QR Code ได้'); });
            };
            img.onerror = function () { URL.revokeObjectURL(objUrl); showScannerNotice('ไม่สามารถอ่านไฟล์ภาพได้'); };
            img.src = objUrl;
          };
        }
        if (document.getElementById('qrManualForm')) {
          document.getElementById('qrManualForm').onsubmit = function (e) {
            e.preventDefault();
            const val = document.getElementById('qrManualInp').value;
            if (val && val.trim()) handleDecodedText(val.trim());
          };
        }
        startCamera();
      } else if (isTrophyMode) {
        if (document.getElementById('qrTrophyRecipientInp')) {
          document.getElementById('qrTrophyRecipientInp').oninput = function (e) {
            recipientNameDraft = e.target.value;
          };
        }
        async function doTrophyAction(nextStatus) {
          try {
            const res = await apiCall('save_trophy_checkin', {
              registrationId: reg.id,
              status: nextStatus,
              recipientName: recipientNameDraft.trim(),
            });
            showToast(res.message);
            renderAll();
            renderScannerBody();
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
        if (document.getElementById('btnQrTrophyRegister')) {
          document.getElementById('btnQrTrophyRegister').onclick = function () { doTrophyAction('registered'); };
        }
        if (document.getElementById('btnQrTrophyReceived')) {
          document.getElementById('btnQrTrophyReceived').onclick = function () { doTrophyAction('received'); };
        }
        if (document.getElementById('btnQrTrophyCancel')) {
          document.getElementById('btnQrTrophyCancel').onclick = function () { doTrophyAction('pending'); };
        }
        document.getElementById('btnQrScanNext').onclick = function () {
          matchedRegId = null;
          recipientNameDraft = '';
          renderScannerBody();
        };
      } else {
        async function doAction(nextStatus) {
          try {
            const res = await apiCall('save_competition_checkin', { registrationId: reg.id, status: nextStatus });
            showToast(res.message);
            renderAll();
            renderScannerBody();
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
        document.getElementById('btnQrCheckinConfirm').onclick = function () { doAction('checked_in'); };
        if (document.getElementById('btnQrCheckinPending')) {
          document.getElementById('btnQrCheckinPending').onclick = function () { doAction('pending'); };
        }
        document.getElementById('btnQrCheckinAbsent').onclick = function () { doAction('absent'); };
        document.getElementById('btnQrEditTeam').onclick = function () {
          closeModal();
          openCompManageEditModal(reg);
        };
        document.getElementById('btnQrScanNext').onclick = function () {
          matchedRegId = null;
          recipientNameDraft = '';
          renderScannerBody();
        };
      }

      bodyEl.querySelectorAll('.qr-recent-item').forEach(function (btn) {
        btn.onclick = function () {
          stopCamera();
          const targetId = btn.getAttribute('data-id');
          const rObj = state.registrations.find(function (r) { return r.id === targetId; });
          if (rObj) selectMatchedTeam(rObj);
          else matchedRegId = targetId;
          renderScannerBody();
        };
      });
    }

    const modalHeaderBg = isTrophyMode
      ? 'background:linear-gradient(to right,#b45309,#d97706,#f59e0b);'
      : 'background:linear-gradient(to right,#4338ca,#2563eb,#0284c7);';
    const modalHeaderTitle = isTrophyMode
      ? '🏆 สแกน QR Code ลงทะเบียนเข้ารับโล่รางวัล'
      : '📷 สแกน QR Code ลงทะเบียนเข้าร่วมแข่งขัน';
    const modalHeaderSub = isTrophyMode
      ? 'สแกนบัตรประจำตัวหรือเอกสารทีมเพื่อตรวจสิทธิ์ลำดับที่ 1–5 และบันทึกสถานะรับโล่'
      : 'สแกนบัตรประจำตัวผู้เข้าแข่งขัน บัตรครู หรือเอกสารใบสมัครของทีม';

    container.innerHTML =
      '<div class="modal-backdrop" id="qrScannerBackdrop">' +
        '<div class="modal-box" style="max-width:680px;">' +
          '<div class="modal-header" style="' + modalHeaderBg + '">' +
            '<div>' +
              '<div style="font-weight:800;font-size:16px;">' + modalHeaderTitle + '</div>' +
              '<div style="font-size:12px;color:#fef3c7;">' + modalHeaderSub + '</div>' +
            '</div>' +
            '<button type="button" class="login-modal-close" id="btnCloseQrModal" aria-label="ปิด">✕</button>' +
          '</div>' +
          '<div class="modal-body" id="qrModalDynamicBody"></div>' +
        '</div>' +
      '</div>';

    document.getElementById('qrScannerBackdrop').onclick = function (e) {
      if (e.target.id === 'qrScannerBackdrop') closeModal();
    };
    document.getElementById('btnCloseQrModal').onclick = closeModal;
    renderScannerBody();
  }

  function normalizePinInputDigits(val) {
    const thaiDigits = { '๐': '0', '๑': '1', '๒': '2', '๓': '3', '๔': '4', '๕': '5', '๖': '6', '๗': '7', '๘': '8', '๙': '9' };
    return String(val == null ? '' : val).replace(/[๐-๙]/g, function (ch) { return thaiDigits[ch] || ch; }).replace(/\D/g, '').slice(0, 6);
  }

  function openJudgeQrLoginModal(initialToken) {
    const container = document.getElementById('modalContainer');
    if (!container) return;

    let stream = null;
    let scanTimer = null;
    let scanBusy = false;
    let facingMode = 'environment';
    let torchEnabled = false;
    let showPin = false;
    let activeToken = '';
    let matchedJudge = null;
    let lookupBusy = false;
    const workCanvas = document.createElement('canvas');

    let nativeDetector = null;
    try {
      if (typeof window.BarcodeDetector === 'function') {
        nativeDetector = new window.BarcodeDetector({ formats: ['qr_code'] });
      }
    } catch (_err) {
      nativeDetector = null;
    }

    function playBeep() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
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
        setTimeout(function () { if (ctx.close) ctx.close().catch(function () {}); }, 250);
      } catch (_err) {}
    }

    function stopCamera() {
      if (scanTimer) {
        clearInterval(scanTimer);
        scanTimer = null;
      }
      scanBusy = false;
      if (stream) {
        stream.getTracks().forEach(function (t) { try { t.stop(); } catch (_e) {} });
        stream = null;
      }
      torchEnabled = false;
    }

    function closeModal() {
      stopCamera();
      container.innerHTML = '';
    }

    async function decodeSource(source) {
      const w = source instanceof HTMLVideoElement ? source.videoWidth : (source.naturalWidth || source.width);
      const h = source instanceof HTMLVideoElement ? source.videoHeight : (source.naturalHeight || source.height);
      if (!w || !h) return null;

      if (nativeDetector) {
        try {
          const hits = await nativeDetector.detect(source);
          if (hits && hits.length > 0 && hits[0].rawValue) {
            return String(hits[0].rawValue).trim();
          }
        } catch (_e) {}
      }

      if (typeof window.jsQR !== 'function') return null;
      const scale = Math.min(1, 720 / Math.max(w, h));
      const tw = Math.max(1, Math.round(w * scale));
      const th = Math.max(1, Math.round(h * scale));
      if (workCanvas.width !== tw || workCanvas.height !== th) {
        workCanvas.width = tw;
        workCanvas.height = th;
      }
      const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;
      ctx.drawImage(source, 0, 0, tw, th);
      const imgData = ctx.getImageData(0, 0, tw, th);
      const decoded = window.jsQR(imgData.data, tw, th, { inversionAttempts: 'attemptBoth' });
      return decoded && decoded.data ? String(decoded.data).trim() : null;
    }

    function showNotice(msg) {
      const el = document.getElementById('judgeQrNoticeBox');
      if (!el) return;
      if (!msg) {
        el.style.display = 'none';
        el.textContent = '';
      } else {
        el.style.display = 'block';
        el.textContent = msg;
      }
    }

    async function verifyToken(rawPayload, fromCamera) {
      const token = P.parseJudgeQrPayload ? P.parseJudgeQrPayload(rawPayload) : String(rawPayload || '').trim();
      if (!token) {
        if (!fromCamera) showNotice('QR Code หรือลิงก์นี้ไม่ใช่บัตรประจำตัวกรรมการตัดสิน');
        return false;
      }
      if (lookupBusy) return false;
      lookupBusy = true;
      showNotice('');
      try {
        const res = await apiCall('lookup_judge_qr', { token: token });
        if (!res || !res.judge) {
          showNotice('ไม่พบข้อมูลบัตรกรรมการหรือ QR Code นี้ถูกยกเลิกแล้ว');
          return false;
        }
        playBeep();
        if (navigator.vibrate) navigator.vibrate(90);
        stopCamera();
        activeToken = token;
        matchedJudge = res.judge;
        renderModalBody();
        return true;
      } catch (err) {
        showNotice((err && err.message) || 'ไม่พบข้อมูลบัตรกรรมการหรือ QR Code นี้ถูกยกเลิกแล้ว');
        return false;
      } finally {
        lookupBusy = false;
      }
    }

    async function startCamera() {
      stopCamera();
      const videoEl = document.getElementById('judgeQrScannerVideo');
      const statusEl = document.getElementById('judgeQrCamStatus');
      const errBox = document.getElementById('judgeQrCamErrBox');
      const torchBtn = document.getElementById('btnJudgeQrTorch');
      if (!videoEl) return;

      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        if (errBox) {
          errBox.style.display = 'flex';
          errBox.querySelector('.qr-err-msg').textContent = 'เบราว์เซอร์หรือการเชื่อมต่อนี้ไม่รองรับการเปิดกล้องสด กรุณาใช้งานผ่าน HTTPS หรือใช้ปุ่มถ่ายภาพ/เลือกรูป QR ด้านล่าง';
        }
        return;
      }

      if (errBox) errBox.style.display = 'none';
      if (statusEl) statusEl.textContent = 'กำลังเปิดกล้อง...';

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false
        });
        videoEl.srcObject = stream;
        videoEl.setAttribute('playsinline', 'true');
        await videoEl.play().catch(function () {});

        const track = stream.getVideoTracks()[0];
        const caps = track && typeof track.getCapabilities === 'function' ? track.getCapabilities() : null;
        if (torchBtn) torchBtn.style.display = (caps && caps.torch) ? 'inline-flex' : 'none';
        if (statusEl) statusEl.textContent = 'วาง QR บัตรกรรมการให้อยู่ในกรอบ';

        scanTimer = setInterval(function () {
          if (scanBusy || lookupBusy || !videoEl || videoEl.readyState < 2 || videoEl.videoWidth === 0) return;
          scanBusy = true;
          decodeSource(videoEl).then(function (txt) {
            if (txt) return verifyToken(txt, true);
            return false;
          }).catch(function () {}).finally(function () {
            scanBusy = false;
          });
        }, 160);
      } catch (err) {
        stopCamera();
        if (errBox) {
          errBox.style.display = 'flex';
          errBox.querySelector('.qr-err-msg').textContent = (err && err.name === 'NotAllowedError')
            ? 'ไม่ได้รับอนุญาตให้เข้าถึงกล้อง กรุณากดอนุญาตการใช้กล้อง หรือใช้ปุ่มถ่ายภาพ/เลือกรูป QR ด้านล่าง'
            : 'ไม่สามารถเปิดกล้องได้ กรุณาใช้ปุ่มถ่ายภาพ/เลือกรูป QR หรือวางลิงก์จากบัตรแทน';
        }
      }
    }

    function renderModalBody() {
      const titleEl = document.getElementById('judgeQrModalTitle');
      const descEl = document.getElementById('judgeQrModalDesc');
      const bodyEl = document.getElementById('judgeQrModalBody');
      if (!bodyEl) return;

      if (titleEl) titleEl.textContent = matchedJudge ? '🔑 ยืนยัน PIN เข้าสู่ระบบกรรมการ' : '📷 สแกน QR Code บัตรกรรมการ';
      if (descEl) {
        descEl.textContent = matchedJudge
          ? 'กรอกรหัส PIN 4–6 หลักเพื่อยืนยันตัวตนก่อนเข้าให้คะแนน'
          : 'สแกน QR บนบัตรประจำตัวกรรมการตัดสิน หรืออัปโหลดภาพบัตร';
      }

      if (!matchedJudge) {
        bodyEl.innerHTML =
          '<div class="stack">' +
            '<div style="position:relative;border-radius:16px;overflow:hidden;background:#020617;aspect-ratio:4/3;max-height:320px;width:100%;display:flex;align-items:center;justify-content:center;border:1px solid #cbd5e1;">' +
              '<video id="judgeQrScannerVideo" playsinline muted autoplay style="width:100%;height:100%;object-fit:cover;"></video>' +
              '<div style="pointer-events:none;position:absolute;inset:0;display:flex;align-items:center;justify-content:center;">' +
                '<div style="width:205px;height:205px;border-radius:16px;border:2px solid #34d399;box-shadow:0 0 0 9999px rgba(15,23,42,0.38);"></div>' +
              '</div>' +
              '<div style="position:absolute;top:10px;left:10px;right:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
                '<span id="judgeQrCamStatus" style="background:rgba(15,23,42,0.78);color:#6ee7b7;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;">กำลังเปิดกล้อง...</span>' +
                '<div style="display:flex;gap:6px;">' +
                  '<button type="button" id="btnJudgeQrTorch" style="display:none;background:rgba(15,23,42,0.78);color:#fff;border:none;border-radius:999px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;">🔦 ไฟฉาย</button>' +
                  '<button type="button" id="btnJudgeQrFlip" style="background:rgba(15,23,42,0.78);color:#fff;border:none;border-radius:999px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;">🔄 สลับกล้อง</button>' +
                '</div>' +
              '</div>' +
              '<div id="judgeQrCamErrBox" style="display:none;position:absolute;inset:0;background:rgba(15,23,42,0.88);color:#fff;padding:20px;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;">' +
                '<div class="qr-err-msg" style="font-size:13px;line-height:1.5;max-width:360px;"></div>' +
                '<button type="button" id="btnJudgeQrRetryCam" class="btn btn-primary btn-sm">ลองเปิดกล้องอีกครั้ง</button>' +
              '</div>' +
            '</div>' +
            '<div id="judgeQrNoticeBox" style="display:none;background:#fff1f2;border:1px solid #fecdd3;color:#be123c;padding:10px 12px;border-radius:12px;font-size:13px;font-weight:700;"></div>' +
            '<label class="btn btn-outline" style="justify-content:center;cursor:pointer;border-color:#c7d2fe;background:#eef2ff;color:#3730a3;">' +
              '🖼 ถ่ายภาพ / เลือกรูป QR Code บนบัตรกรรมการ' +
              '<input type="file" accept="image/*" capture="environment" id="judgeQrFileInp" class="hidden" />' +
            '</label>' +
            '<form id="judgeQrManualForm" style="display:flex;gap:8px;">' +
              '<input type="text" id="judgeQrManualInp" class="input" placeholder="หรือวางลิงก์ / รหัสจาก QR บัตรกรรมการ" />' +
              '<button type="submit" class="btn btn-dark btn-sm" style="white-space:nowrap;">ตรวจสอบ</button>' +
            '</form>' +
          '</div>';

        if (document.getElementById('btnJudgeQrFlip')) {
          document.getElementById('btnJudgeQrFlip').onclick = function () {
            facingMode = facingMode === 'environment' ? 'user' : 'environment';
            startCamera();
          };
        }
        if (document.getElementById('btnJudgeQrTorch')) {
          document.getElementById('btnJudgeQrTorch').onclick = async function () {
            const tr = stream && stream.getVideoTracks()[0];
            if (!tr || !tr.applyConstraints) return;
            torchEnabled = !torchEnabled;
            try { await tr.applyConstraints({ advanced: [{ torch: torchEnabled }] }); } catch (_e) {}
          };
        }
        if (document.getElementById('btnJudgeQrRetryCam')) {
          document.getElementById('btnJudgeQrRetryCam').onclick = function () { startCamera(); };
        }
        if (document.getElementById('judgeQrFileInp')) {
          document.getElementById('judgeQrFileInp').onchange = function (e) {
            const f = e.target.files && e.target.files[0];
            e.target.value = '';
            if (!f) return;
            const objUrl = URL.createObjectURL(f);
            const img = new Image();
            img.onload = function () {
              decodeSource(img).then(function (txt) {
                URL.revokeObjectURL(objUrl);
                if (!txt) showNotice('ไม่พบ QR Code ในภาพที่เลือก กรุณาลองถ่ายใหม่ให้ชัดเจน');
                else void verifyToken(txt, false);
              }).catch(function () { URL.revokeObjectURL(objUrl); showNotice('ไม่สามารถอ่านภาพ QR Code ได้'); });
            };
            img.onerror = function () { URL.revokeObjectURL(objUrl); showNotice('ไม่สามารถอ่านไฟล์ภาพได้'); };
            img.src = objUrl;
          };
        }
        if (document.getElementById('judgeQrManualForm')) {
          document.getElementById('judgeQrManualForm').onsubmit = function (e) {
            e.preventDefault();
            const val = document.getElementById('judgeQrManualInp').value;
            if (val && val.trim()) void verifyToken(val.trim(), false);
          };
        }
        if (!initialToken) {
          void startCamera();
        }
      } else {
        const compLabel = getJudgePanelCompLabel(matchedJudge.competitionId);
        const photo = safeImg(matchedJudge.photoUrl);
        bodyEl.innerHTML =
          '<form id="judgeQrPinForm" class="stack">' +
            '<div style="display:flex;align-items:center;gap:14px;padding:14px;border-radius:16px;border:1px solid #c7d2fe;background:#eef2ff;">' +
              (photo
                ? '<img src="' + esc(photo) + '" alt="" style="width:60px;height:74px;border-radius:12px;object-fit:cover;object-position:top;border:1px solid #a5b4fc;background:#fff;flex-shrink:0;" />'
                : '<div style="width:60px;height:74px;border-radius:12px;background:#e0e7ff;color:#4338ca;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:20px;border:1px solid #a5b4fc;flex-shrink:0;">ก</div>') +
              '<div style="min-width:0;">' +
                '<div style="font-size:16px;font-weight:800;color:#0f172a;">' + esc(matchedJudge.name) + '</div>' +
                '<div style="font-size:12.5px;font-weight:700;color:#4338ca;margin-top:2px;">' + esc(matchedJudge.position || 'กรรมการตัดสิน') + '</div>' +
                '<div style="font-size:12px;color:#475569;margin-top:2px;">' + esc(compLabel || matchedJudge.competitionId) + (matchedJudge.level ? ' • ' + esc(matchedJudge.level) : '') + '</div>' +
              '</div>' +
            '</div>' +
            '<div>' +
              '<label class="field-label">รหัส PIN ยืนยันตัวตน (ตัวเลข 4–6 หลัก)</label>' +
              '<div class="login-pass-wrap">' +
                '<input type="' + (showPin ? 'text' : 'password') + '" id="judgeQrPinInp" class="input" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="กรอกรหัส PIN 4–6 หลัก" style="text-align:center;font-size:18px;font-weight:800;letter-spacing:0.35em;" />' +
                '<button type="button" class="login-pass-toggle" id="btnToggleJudgePinVis" aria-label="แสดงหรือซ่อน PIN">' + (showPin ? '🙈' : '👁') + '</button>' +
              '</div>' +
              '<div style="font-size:11.5px;color:#64748b;margin-top:6px;">หากผู้ดูแลระบบไม่ได้กำหนดรหัสเอง ให้ใช้เลขท้ายเบอร์โทร 6 หลัก (หรือรหัสเริ่มต้น 1234 หากไม่มีเบอร์โทร) — ใส่ผิดครบ 5 ครั้ง ระบบจะล็อก 5 นาที</div>' +
            '</div>' +
            '<div id="judgeQrPinErrBox" style="display:none;background:#fff1f2;border:1px solid #fecdd3;color:#be123c;padding:10px 12px;border-radius:12px;font-size:13px;font-weight:700;"></div>' +
            '<div class="row-wrap" style="gap:10px;">' +
              '<button type="button" id="btnJudgeQrResetScan" class="btn btn-outline">↺ สแกนบัตรอื่น</button>' +
              '<button type="submit" id="btnJudgeQrSubmitPin" class="btn btn-primary" style="flex:1;justify-content:center;">🛡 ยืนยันเข้าสู่ระบบกรรมการ</button>' +
            '</div>' +
          '</form>';

        const pinInp = document.getElementById('judgeQrPinInp');
        const errBox = document.getElementById('judgeQrPinErrBox');
        if (pinInp) {
          pinInp.oninput = function (e) {
            e.target.value = normalizePinInputDigits(e.target.value);
            if (errBox) { errBox.style.display = 'none'; errBox.textContent = ''; }
          };
          setTimeout(function () { pinInp.focus(); }, 40);
        }
        if (document.getElementById('btnToggleJudgePinVis')) {
          document.getElementById('btnToggleJudgePinVis').onclick = function () {
            showPin = !showPin;
            if (pinInp) pinInp.type = showPin ? 'text' : 'password';
            document.getElementById('btnToggleJudgePinVis').textContent = showPin ? '🙈' : '👁';
          };
        }
        if (document.getElementById('btnJudgeQrResetScan')) {
          document.getElementById('btnJudgeQrResetScan').onclick = function () {
            matchedJudge = null;
            activeToken = '';
            renderModalBody();
          };
        }
        if (document.getElementById('judgeQrPinForm')) {
          document.getElementById('judgeQrPinForm').onsubmit = async function (e) {
            e.preventDefault();
            const cleanPin = normalizePinInputDigits(pinInp ? pinInp.value : '');
            if (!/^\d{4,6}$/.test(cleanPin)) {
              if (errBox) { errBox.style.display = 'block'; errBox.textContent = 'กรุณากรอกรหัส PIN ตัวเลข 4–6 หลัก'; }
              return;
            }
            const subBtn = document.getElementById('btnJudgeQrSubmitPin');
            if (subBtn) subBtn.disabled = true;
            try {
              const res = await apiCall('login_judge_qr', { token: activeToken, pin: cleanPin });
              closeModal();
              if (state.loginModalOpen) state.loginModalOpen = false;
              const allowed = ['judge-card', 'judge-cert', 'judge-scoring', 'judge-absent', 'results', 'competitions', 'schedule', 'documents'];
              const dest = (state.postLoginRedirect && allowed.indexOf(state.postLoginRedirect) !== -1) ? state.postLoginRedirect : 'judge-scoring';
              state.postLoginRedirect = null;
              state.activeMenu = dest;
              if (state.activeMenu === 'judge-scoring') initJudgeDrafts();
              renderAll();
              scrollPageToTop();
              showToast(res.message || 'เข้าสู่ระบบกรรมการตัดสินด้วย QR และ PIN เรียบร้อยแล้ว');
            } catch (err) {
              const msg = (err && err.message) || 'รหัส PIN ไม่ถูกต้อง';
              if (errBox) { errBox.style.display = 'block'; errBox.textContent = msg; }
              showToast(msg, 'error');
            } finally {
              if (subBtn) subBtn.disabled = false;
            }
          };
        }
      }
    }

    container.innerHTML =
      '<div class="modal-backdrop" id="judgeQrLoginBackdrop">' +
        '<div class="modal-box" style="max-width:540px;">' +
          '<div class="modal-header" style="background:linear-gradient(to right,#4338ca,#2563eb,#0284c7);">' +
            '<div>' +
              '<div id="judgeQrModalTitle" style="font-weight:800;font-size:16px;">📷 สแกน QR Code บัตรกรรมการ</div>' +
              '<div id="judgeQrModalDesc" style="font-size:12px;color:#e0f2fe;">สแกน QR บนบัตรประจำตัวกรรมการตัดสิน หรืออัปโหลดภาพบัตร</div>' +
            '</div>' +
            '<button type="button" class="login-modal-close" id="btnCloseJudgeQrModal" aria-label="ปิด">✕</button>' +
          '</div>' +
          '<div class="modal-body" id="judgeQrModalBody"></div>' +
        '</div>' +
      '</div>';

    document.getElementById('judgeQrLoginBackdrop').onclick = function (e) {
      if (e.target.id === 'judgeQrLoginBackdrop') closeModal();
    };
    document.getElementById('btnCloseJudgeQrModal').onclick = closeModal;
    renderModalBody();

    if (initialToken && String(initialToken).trim()) {
      void verifyToken(String(initialToken).trim(), false);
    }
  }

  function openAdminJudgeQrModal(judgeId) {
    if (!state.authSession || state.authSession.role !== 'admin') return;
    const jdg = getJudge(judgeId);
    const container = document.getElementById('modalContainer');
    if (!jdg || !container) return;
    const comp = getComp(jdg.competitionId);
    const qrPng = (jdg.qrToken && P.getJudgeQrDataUrl) ? P.getJudgeQrDataUrl(jdg.qrToken, 360) : '';
    const qrLink = (jdg.qrToken && P.buildJudgeQrLoginUrl) ? P.buildJudgeQrLoginUrl(jdg.qrToken) : '';

    container.innerHTML =
      '<div class="modal-backdrop" id="adminJudgeQrBackdrop">' +
        '<div class="modal-box" style="max-width:460px;">' +
          '<div class="modal-header" style="background:linear-gradient(to right,#4338ca,#2563eb,#0284c7);">' +
            '<div>' +
              '<div style="font-weight:800;font-size:16px;">QR Code บัตรประจำตัวกรรมการ</div>' +
              '<div style="font-size:12px;color:#e0f2fe;">' + esc(jdg.name) + '</div>' +
            '</div>' +
            '<button type="button" class="login-modal-close" id="btnCloseAdminJdgQr" aria-label="ปิด">✕</button>' +
          '</div>' +
          '<div class="modal-body stack">' +
            '<div class="card-compact" style="background:#f8fafc;text-align:center;">' +
              '<div style="font-weight:800;font-size:15px;color:#0f172a;">' + esc(jdg.name) + '</div>' +
              '<div style="font-size:12.5px;font-weight:700;color:#4338ca;margin-top:2px;">' + esc(jdg.position || 'กรรมการตัดสิน') + '</div>' +
              '<div style="font-size:12px;color:#475569;margin-top:2px;">' + esc(getJudgePanelCompLabel(jdg.competitionId, comp ? comp.name : '-')) + ' • ' + esc(jdg.level || '') + '</div>' +
            '</div>' +
            (qrPng
              ? '<div style="display:flex;flex-direction:column;align-items:center;gap:8px;">' +
                  '<div style="padding:12px;border-radius:16px;border:1px solid #e2e8f0;background:#fff;">' +
                    '<img src="' + qrPng + '" alt="QR กรรมการ" style="width:200px;height:200px;display:block;object-fit:contain;" />' +
                  '</div>' +
                  '<div style="font-size:11.5px;color:#64748b;text-align:center;">สแกนผ่านกล้องโทรศัพท์หรือเมนูเข้าสู่ระบบกรรมการ แล้วกรอก PIN 4–6 หลักเพื่อยืนยันตัวตน</div>' +
                '</div>'
              : '<div class="card-compact" style="background:#fffbeb;color:#92400e;text-align:center;font-size:12.5px;">ยังไม่พบรหัส QR ของกรรมการท่านนี้ กรุณากดปุ่มออกรหัสใหม่</div>') +
            '<div class="grid-2" style="gap:8px;">' +
              (qrPng ? '<a href="' + qrPng + '" download="judge-qr-' + esc(jdg.username) + '.png" class="btn btn-sky btn-sm" style="justify-content:center;">⬇ ดาวน์โหลดรูป QR</a>' : '') +
              (qrLink ? '<button type="button" id="btnCopyJdgQrLink" class="btn btn-outline btn-sm" style="justify-content:center;">📋 คัดลอกลิงก์ QR</button>' : '') +
            '</div>' +
            '<div class="row-between" style="border-top:1px solid #f1f5f9;padding-top:10px;gap:8px;">' +
              '<button type="button" id="btnRegenJdgQr" class="btn btn-rose btn-xs">🔄 ออกรหัส QR ใหม่ (ยกเลิกบัตรเดิม)</button>' +
              '<button type="button" id="btnCloseAdminJdgQrFoot" class="btn btn-dark btn-xs">ปิด</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    function closeAdmModal() { container.innerHTML = ''; }
    document.getElementById('adminJudgeQrBackdrop').onclick = function (e) {
      if (e.target.id === 'adminJudgeQrBackdrop') closeAdmModal();
    };
    document.getElementById('btnCloseAdminJdgQr').onclick = closeAdmModal;
    document.getElementById('btnCloseAdminJdgQrFoot').onclick = closeAdmModal;
    if (document.getElementById('btnCopyJdgQrLink')) {
      document.getElementById('btnCopyJdgQrLink').onclick = async function () {
        try {
          await navigator.clipboard.writeText(qrLink);
          showToast('คัดลอกลิงก์ QR บัตรกรรมการแล้ว');
        } catch (_e) {
          showToast('ไม่สามารถคัดลอกลิงก์ได้อัตโนมัติ', 'error');
        }
      };
    }
    if (document.getElementById('btnRegenJdgQr')) {
      document.getElementById('btnRegenJdgQr').onclick = function () {
        openConfirmModal(
          'ยืนยันการออกรหัส QR ใหม่',
          'ต้องการสร้าง QR Code ประจำตัวใหม่สำหรับ "' + jdg.name + '" ใช่หรือไม่? (บัตรเดิมจะใช้สแกนไม่ได้อีก)',
          async function () {
            try {
              const res = await apiCall('regenerate_judge_qr', { id: jdg.id });
              showToast(res.message || 'สร้าง QR Code ใหม่เรียบร้อยแล้ว');
              renderAll();
              openAdminJudgeQrModal(jdg.id);
            } catch (err) {
              showToast(err.message || 'ไม่สามารถสร้าง QR Code ใหม่ได้', 'error');
            }
          },
          'ยืนยันออกรหัสใหม่'
        );
      };
    }
  }

  function renderCompetitionCheckin(main) {
    if (state.authSession.role !== 'admin' && state.authSession.role !== 'manager' && state.authSession.role !== 'registrar') {
      main.innerHTML = '<div class="card">สำหรับผู้ดูแลระบบ ผู้จัดการแข่งขัน หรือเจ้าหน้าที่ลงทะเบียนเท่านั้น</div>';
      return;
    }
    const isRegistrar = state.authSession.role === 'registrar';
    const comp = getComp(state.adminCompManageId) || state.competitions[0];
    if (!state.compManageRegForm) resetCompManageRegForm(comp.id, state.adminCompManageLevel);
    const compRegs = state.registrations.filter(function (r) {
      return r.competitionId === comp.id && (state.adminCompManageLevel === 'ทั้งหมด' || r.level === state.adminCompManageLevel);
    });
    const checkedInCount = compRegs.filter(function (r) { return isRegCheckedIn(r.id); }).length;
    const absentCompCount = compRegs.filter(function (r) { return Boolean(state.absentRegs[r.id]); }).length;
    const pendingRegs = compRegs.filter(function (r) { return !isRegCheckedIn(r.id) && !state.absentRegs[r.id]; });
    const pendingCount = pendingRegs.length;
    const anyPendingApproved = pendingRegs.some(function (r) { return Boolean((state.evalMeta[r.competitionId + '__' + r.level] || {}).approved); });

    const rf = state.compManageRegForm;
    const stuInputs = rf.students.map(function (st, idx) {
      const thumb = safeImg(st.photoUrl);
      return '<div class="card-compact stack-sm" style="background:#f8fafc;">' +
        '<div class="row-between" style="gap:8px;">' +
          '<input type="text" class="input cm-stu-name" data-idx="' + idx + '" value="' + esc(st.name) + '" placeholder="ชื่อ-นามสกุล นักเรียนคนที่ ' + (idx + 1) + '" required />' +
          (rf.students.length > 1 ? '<button type="button" class="btn btn-rose btn-xs cm-stu-del" data-idx="' + idx + '">ลบ</button>' : '') +
        '</div>' +
        '<div class="row-between" style="font-size:12px;">' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<label style="cursor:pointer;color:#047857;font-weight:700;">📷 ' + (thumb ? 'เปลี่ยนรูป' : 'อัปโหลดรูป') + '<input type="file" accept="image/*" class="hidden cm-stu-photo" data-idx="' + idx + '" /></label>' +
            '<span style="font-size:10.5px;color:#94a3b8;">แนะนำ 400×500–600×750 px</span>' +
            (thumb ? '<button type="button" class="btn btn-rose btn-xs cm-stu-photo-clear" data-idx="' + idx + '">ลบรูป</button>' : '') +
          '</div>' +
          (thumb ? '<img src="' + thumb + '" alt="" style="width:32px;height:32px;border-radius:6px;object-fit:cover;" />' : '') +
        '</div>' +
      '</div>';
    }).join('');
    const coachInputs = rf.coaches.map(function (c, idx) {
      const cThumb = safeImg(c.photoUrl);
      return '<div class="card-compact stack-sm" style="background:#f8fafc;">' +
        '<div class="row-between" style="gap:8px;">' +
          '<input type="text" class="input cm-coach-name" data-idx="' + idx + '" value="' + esc(c.name) + '" placeholder="ชื่อ-นามสกุล ครูผู้ฝึกสอนท่านที่ ' + (idx + 1) + '" />' +
          (rf.coaches.length > 1 ? '<button type="button" class="btn btn-rose btn-xs cm-coach-del" data-idx="' + idx + '">ลบ</button>' : '') +
        '</div>' +
        '<div class="row-between" style="font-size:12px;">' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<label style="cursor:pointer;color:#047857;font-weight:700;">📷 ' + (cThumb ? 'เปลี่ยนรูป' : 'อัปโหลดรูป') + '<input type="file" accept="image/*" class="hidden cm-coach-photo" data-idx="' + idx + '" /></label>' +
            '<span style="font-size:10.5px;color:#94a3b8;">แนะนำ 400×500–600×750 px</span>' +
            (cThumb ? '<button type="button" class="btn btn-rose btn-xs cm-coach-photo-clear" data-idx="' + idx + '">ลบรูป</button>' : '') +
          '</div>' +
          (cThumb ? '<img src="' + cThumb + '" alt="" style="width:32px;height:32px;border-radius:6px;object-fit:cover;" />' : '') +
        '</div>' +
      '</div>';
    }).join('');

    const q = (state.compManageCheckinSearch || '').trim().toLowerCase();
    const filteredRegs = compRegs.filter(function (r) {
      const isAbs = Boolean(state.absentRegs[r.id]);
      const isChk = isRegCheckedIn(r.id);
      const stKey = isAbs ? 'absent' : (isChk ? 'checked_in' : 'pending');
      if (state.compManageCheckinFilter !== 'all' && stKey !== state.compManageCheckinFilter) return false;
      if (!q) return true;
      const sch = getSchool(r.schoolId);
      const txt = ((sch ? sch.name : '') + ' ' + r.level + ' ' + (r.students || []).map(function (s) { return s.name; }).join(' ')).toLowerCase();
      return txt.indexOf(q) !== -1;
    });

    let regListHtml = '';
    if (state.compManageRegMode === 'school') {
      const schoolBuckets = {};
      filteredRegs.forEach(function (r) {
        if (!schoolBuckets[r.schoolId]) schoolBuckets[r.schoolId] = [];
        schoolBuckets[r.schoolId].push(r);
      });
      const schoolGroups = Object.keys(schoolBuckets).map(function (sId) {
        return { school: getSchool(sId) || { id: sId, name: 'ไม่ระบุโรงเรียน', schoolCode: '-' }, regs: schoolBuckets[sId] };
      });
      regListHtml = schoolGroups.length === 0
        ? '<div style="text-align:center;padding:24px;color:#94a3b8;">ไม่พบข้อมูลโรงเรียนที่มีทีมสมัครในเงื่อนไขที่เลือก</div>'
        : '<div class="stack">' + schoolGroups.map(function (grp) {
            const sch = grp.school;
            const regs = grp.regs;
            const schChk = regs.filter(function (r) { return isRegCheckedIn(r.id); }).length;
            const schAbs = regs.filter(function (r) { return Boolean(state.absentRegs[r.id]); }).length;
            const schPend = Math.max(0, regs.length - schChk - schAbs);
            const anyApproved = regs.some(function (r) { return Boolean((state.evalMeta[r.competitionId + '__' + r.level] || {}).approved); });
            const teamItems = regs.map(function (r) {
              const isAbs = Boolean(state.absentRegs[r.id]);
              const isChk = isRegCheckedIn(r.id);
              const metaApproved = Boolean((state.evalMeta[r.competitionId + '__' + r.level] || {}).approved);
              return '<div class="row-between" style="background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;">' +
                '<div>' +
                  '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                    '<span class="badge badge-slate">' + esc(r.level) + '</span>' +
                    (isAbs ? '<span class="badge badge-rose">ไม่เข้าร่วมแข่งขัน</span>' : (isChk ? '<span class="badge badge-emerald">ลงทะเบียนแล้ว</span>' : '<span class="badge badge-amber">รอลงทะเบียน</span>')) +
                  '</div>' +
                  '<div style="font-size:13px;font-weight:600;margin-top:4px;">' + esc((r.students || []).map(function (s) { return s.name; }).join(', ') || '-') + '</div>' +
                '</div>' +
                '<div class="row-wrap">' +
                  (!isChk
                    ? '<button type="button" class="btn btn-primary btn-xs cm-chk" data-id="' + esc(r.id) + '" data-st="checked_in">ลงทะเบียนเข้าร่วม</button>'
                    : '<button type="button" class="btn btn-amber btn-xs cm-chk" data-id="' + esc(r.id) + '" data-st="pending">ยกเลิกการลงทะเบียน</button>') +
                  (isAbs ? '<button type="button" class="btn btn-amber btn-xs cm-chk" data-id="' + esc(r.id) + '" data-st="pending">ยกเลิกไม่เข้าร่วม</button>' : '') +
                  '<button type="button" class="btn btn-outline btn-xs cm-edit" data-id="' + esc(r.id) + '">✏ แก้ไข</button>' +
                  '<button type="button" class="btn btn-rose btn-xs cm-del" data-id="' + esc(r.id) + '"' + (metaApproved ? ' disabled' : '') + '>ถอนทีม</button>' +
                '</div>' +
              '</div>';
            }).join('');
            return '<div class="card-compact stack-sm" style="background:#f8fafc;">' +
              '<div class="row-between">' +
                '<div><strong>' + esc(sch.name) + '</strong> <span class="badge badge-slate">รหัส ' + esc(sch.schoolCode) + '</span> <span class="badge badge-amber">ทั้งหมด ' + regs.length + ' ทีม (เข้าร่วมแล้ว ' + schChk + ' • รอ ' + schPend + (schAbs > 0 ? ' • ไม่ร่วม ' + schAbs : '') + ')</span></div>' +
                '<div class="row-wrap">' +
                  '<button type="button" class="btn btn-primary btn-xs cm-sch-chk" data-sch="' + esc(sch.id) + '" data-st="checked_in">ลงทะเบียนทั้งโรงเรียน</button>' +
                  '<button type="button" class="btn btn-amber btn-xs cm-sch-chk" data-sch="' + esc(sch.id) + '" data-st="pending">ยกเลิกการลงทะเบียนทั้งโรงเรียน</button>' +
                  '<button type="button" class="btn btn-rose btn-xs cm-sch-chk" data-sch="' + esc(sch.id) + '" data-st="absent"' + (anyApproved ? ' disabled' : '') + '>ไม่เข้าร่วมทั้งโรงเรียน</button>' +
                '</div>' +
              '</div>' +
              '<div class="stack-sm">' + teamItems + '</div>' +
            '</div>';
          }).join('') + '</div>';
    } else {
      const checkinRows = filteredRegs.map(function (r, idx) {
        const sch = getSchool(r.schoolId);
        const isAbs = Boolean(state.absentRegs[r.id]);
        const isChk = isRegCheckedIn(r.id);
        const metaApproved = Boolean((state.evalMeta[r.competitionId + '__' + r.level] || {}).approved);
        return '<tr>' +
          '<td style="text-align:center;">' + (idx + 1) + '</td>' +
          '<td><strong>' + esc(sch ? sch.name : '-') + '</strong><div style="font-size:11.5px;color:#4f46e5;">' + esc(r.level) + '</div></td>' +
          '<td><div>' + esc((r.students || []).map(function (s) { return s.name; }).join(', ')) + '</div>' +
            '<div style="font-size:11.5px;color:#64748b;">ครู: ' + esc((r.coaches || []).map(function (c) { return typeof c === 'string' ? c : c.name; }).join(', ')) + '</div></td>' +
          '<td>' + (isAbs ? '<span class="badge badge-rose">ไม่เข้าร่วมแข่งขัน</span>' : (isChk ? '<span class="badge badge-emerald">ลงทะเบียนแล้ว</span>' : '<span class="badge badge-amber">รอลงทะเบียน</span>')) + '</td>' +
          '<td style="white-space:nowrap;">' +
            '<button type="button" class="btn ' + (isChk ? 'btn-primary' : 'btn-outline') + ' btn-xs cm-chk" data-id="' + esc(r.id) + '" data-st="checked_in">ลงทะเบียนเข้าร่วม</button> ' +
            '<button type="button" class="btn ' + (!isChk && !isAbs ? 'btn-amber' : 'btn-outline') + ' btn-xs cm-chk" data-id="' + esc(r.id) + '" data-st="pending">ยกเลิกการลงทะเบียน</button> ' +
            '<button type="button" class="btn ' + (isAbs ? 'btn-rose-solid' : 'btn-rose') + ' btn-xs cm-chk" data-id="' + esc(r.id) + '" data-st="absent"' + (metaApproved ? ' disabled' : '') + '>ไม่เข้าร่วม</button>' +
          '</td>' +
          '<td style="white-space:nowrap;">' +
            '<button type="button" class="btn btn-outline btn-xs cm-edit" data-id="' + esc(r.id) + '">✏ แก้ไข</button> ' +
            '<button type="button" class="btn btn-rose btn-xs cm-del" data-id="' + esc(r.id) + '"' + (metaApproved ? ' disabled' : '') + '>ถอนทีม</button>' +
          '</td>' +
        '</tr>';
      }).join('');
      regListHtml =
        '<div class="table-wrap"><table class="data-table"><thead><tr><th style="text-align:center;">ที่</th><th>โรงเรียน / ระดับ</th><th>ผู้เข้าแข่งขัน</th><th>สถานะการลงทะเบียน</th><th>ลงทะเบียน / ยกเลิกการลงทะเบียน</th><th>จัดการทีม</th></tr></thead><tbody>' +
          (checkinRows || '<tr><td colspan="6" style="text-align:center;padding:24px;color:#94a3b8;">ไม่พบข้อมูล</td></tr>') +
        '</tbody></table></div>';
    }

    const addFormHtml = isRegistrar
      ? ''
      : '<div class="card stack">' +
          '<div class="row-between">' +
            '<div><h3 style="margin:0;">➕ เพิ่ม / ลงทะเบียนทีมเข้าแข่งขัน — ' + esc(comp.name) + '</h3>' +
            '<p style="margin:2px 0 0;font-size:12px;color:#64748b;">ผู้ดูแลระบบและผู้จัดการแข่งขันสามารถเพิ่มทีมเข้าแข่งขันใหม่ได้ที่นี่ (หากต้องการแก้ไขทีมเดิมให้คลิกปุ่มแก้ไขในรายการด้านล่าง)</p></div>' +
          '</div>' +
          '<form id="cmRegForm" class="stack">' +
            '<div class="grid-2">' +
              '<div><label class="field-label">โรงเรียน *</label><select class="select" id="cmSchSel">' + state.schools.map(function (s) { return '<option value="' + esc(s.id) + '"' + (rf.schoolId === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></div>' +
              '<div><label class="field-label">ระดับชั้น *</label><select class="select" id="cmLvlSel">' + comp.levels.map(function (l) { return '<option value="' + esc(l) + '"' + (rf.level === l ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select></div>' +
            '</div>' +
            '<div class="stack-sm"><div class="row-between"><label class="field-label" style="margin:0;">ผู้เข้าแข่งขัน *</label><button type="button" class="btn btn-amber btn-xs" id="btnCmAddStu">+ เพิ่มนักเรียน</button></div><div class="grid-2">' + stuInputs + '</div></div>' +
            '<div class="stack-sm"><div class="row-between"><label class="field-label" style="margin:0;">ครูผู้ฝึกสอน</label><button type="button" class="btn btn-primary btn-xs" id="btnCmAddCoach">+ เพิ่มครู</button></div><div class="grid-2">' + coachInputs + '</div></div>' +
            (comp.requiresSongs
              ? '<div class="grid-2" style="background:#fffbeb;padding:12px;border-radius:12px;border:1px solid #fde68a;">' +
                  '<div><label class="field-label">เพลงรอบคัดเลือก *</label><input type="text" class="input" id="cmQSong" value="' + esc(rf.qualifyingSong) + '" required /></div>' +
                  '<div><label class="field-label">เพลงรอบตัดสิน *</label><input type="text" class="input" id="cmFSong" value="' + esc(rf.finalSong) + '" required /></div>' +
                '</div>'
              : '') +
            '<div><button type="submit" class="btn btn-primary">✓ บันทึกการลงทะเบียนเข้าร่วมแข่งขัน</button></div>' +
          '</form>' +
        '</div>';

    main.innerHTML =
      '<div class="stack">' +
        '<div class="card stack">' +
          '<div class="row-between">' +
            '<div><h2 style="margin:0;">✅ ลงทะเบียนเข้าร่วมแข่งขัน (รายงานตัวหน้างาน)</h2><p style="margin:4px 0 0;font-size:13px;color:#64748b;">บันทึกสถานะการรายงานตัวเข้าร่วมแข่งขัน ยกเลิกการลงทะเบียน หรือแจ้งไม่เข้าร่วมแข่งขัน</p></div>' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-primary btn-sm" style="background:linear-gradient(to right,#4f46e5,#0284c7);" id="btnOpenQrCheckinScanner">📷 สแกน QR Code</button>' +
              (pendingCount > 0
                ? '<button type="button" class="btn btn-rose-solid btn-sm" id="btnBatchPendingAbsent"' + (anyPendingApproved ? ' disabled' : '') + '>🚫 แจ้งไม่เข้าร่วม (ทีมที่ยังไม่ลงทะเบียน ' + pendingCount + ' ทีม)</button>'
                : '') +
            '</div>' +
          '</div>' +
          '<div class="grid-2" style="padding-top:10px;border-top:1px solid #f1f5f9;">' +
            '<div><label class="field-label">เลือกกิจกรรมการแข่งขัน</label><select class="select" id="cmRegComp">' + state.competitions.map(function (c, idx) { return '<option value="' + esc(c.id) + '"' + (comp.id === c.id ? ' selected' : '') + '>' + (idx + 1) + '. ' + esc(c.name) + ' (' + esc(c.type) + ')</option>'; }).join('') + '</select></div>' +
            '<div><label class="field-label">เลือกระดับชั้น</label><select class="select" id="cmRegFilterLvl"><option value="ทั้งหมด">ทุกระดับชั้น (' + comp.levels.length + ' ระดับ)</option>' + comp.levels.map(function (l) { return '<option value="' + esc(l) + '"' + (state.adminCompManageLevel === l ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select></div>' +
          '</div>' +
        '</div>' +
        '<div class="grid-4">' +
          '<div class="kpi-card"><div style="font-size:12px;color:#64748b;font-weight:700;">ทั้งหมด</div><div class="kpi-val">' + compRegs.length + ' ทีม</div></div>' +
          '<div class="kpi-card" style="background:#ecfdf5;border-color:#a7f3d0;"><div style="font-size:12px;color:#047857;font-weight:700;">ลงทะเบียนแล้ว</div><div class="kpi-val" style="color:#065f46;">' + checkedInCount + ' ทีม</div></div>' +
          '<div class="kpi-card" style="background:#fffbeb;border-color:#fde68a;"><div style="font-size:12px;color:#b45309;font-weight:700;">รอลงทะเบียน</div><div class="kpi-val" style="color:#92400e;">' + pendingCount + ' ทีม</div></div>' +
          '<div class="kpi-card" style="background:#fff1f2;border-color:#fecdd3;"><div style="font-size:12px;color:#be123c;font-weight:700;">ไม่เข้าร่วม</div><div class="kpi-val" style="color:#9f1239;">' + absentCompCount + ' ทีม</div></div>' +
        '</div>' +
        addFormHtml +
        '<div class="card stack">' +
          '<div class="row-between">' +
            '<div><h3 style="margin:0;">📋 รายชื่อและสถานะการรายงานตัว</h3><p style="margin:2px 0 0;font-size:12px;color:#64748b;">เลือกจัดการลงทะเบียนเข้าร่วม ยกเลิก หรือแจ้งไม่เข้าร่วมได้ทั้งแบบรายทีมและแบบรายโรงเรียน</p></div>' +
            '<div class="row-wrap">' +
              '<div class="tabs">' +
                '<button type="button" class="tab-btn ' + (state.compManageRegMode === 'team' ? 'active' : '') + '" id="btnCmModeTeam">แบบรายทีม</button>' +
                '<button type="button" class="tab-btn ' + (state.compManageRegMode === 'school' ? 'active-amber' : '') + '" id="btnCmModeSchool">แบบรายโรงเรียน</button>' +
              '</div>' +
              '<input type="text" class="input" style="width:200px;" id="cmSearchInp" value="' + esc(state.compManageCheckinSearch) + '" placeholder="ค้นหาโรงเรียน / นักเรียน..." />' +
              '<select class="select" style="width:auto;" id="cmFilterSel"><option value="all">ทั้งหมด</option><option value="checked_in"' + (state.compManageCheckinFilter === 'checked_in' ? ' selected' : '') + '>ลงทะเบียนแล้ว</option><option value="pending"' + (state.compManageCheckinFilter === 'pending' ? ' selected' : '') + '>รอลงทะเบียน</option><option value="absent"' + (state.compManageCheckinFilter === 'absent' ? ' selected' : '') + '>ไม่เข้าร่วม</option></select>' +
            '</div>' +
          '</div>' +
          regListHtml +
        '</div>' +
      '</div>';

    if (document.getElementById('btnOpenQrCheckinScanner')) {
      document.getElementById('btnOpenQrCheckinScanner').onclick = function () {
        openQrCheckinScannerModal();
      };
    }
    if (document.getElementById('btnBatchPendingAbsent')) {
      document.getElementById('btnBatchPendingAbsent').onclick = function () {
        openConfirmModal(
          'ยืนยันแจ้งไม่เข้าร่วม (ทีมที่ยังไม่ลงทะเบียน)',
          'ต้องการแจ้งไม่เข้าร่วมแข่งขันสำหรับทีมที่ยังไม่ลงทะเบียนทั้งหมด (' + pendingCount + ' ทีม) ในรายการ "' + comp.name + '" ใช่หรือไม่? (จะไม่ถูกนำมาคิดคะแนน)',
          async function () {
            try {
              const res = await apiCall('save_competition_checkin', {
                competitionId: comp.id,
                level: state.adminCompManageLevel !== 'ทั้งหมด' ? state.adminCompManageLevel : undefined,
                pendingOnly: true,
                status: 'absent',
              });
              showToast(res.message); renderAll();
            } catch (err) { showToast(err.message, 'error'); }
          },
          'ยืนยันแจ้งไม่เข้าร่วม'
        );
      };
    }
    document.getElementById('cmRegComp').onchange = function (e) { state.adminCompManageId = e.target.value; state.adminCompManageLevel = 'ทั้งหมด'; resetCompManageRegForm(e.target.value, 'ทั้งหมด'); renderAll(); };
    document.getElementById('cmRegFilterLvl').onchange = function (e) { state.adminCompManageLevel = e.target.value; if (!rf.editingId && e.target.value !== 'ทั้งหมด') rf.level = e.target.value; renderAll(); };
    if (!isRegistrar && document.getElementById('cmRegForm')) {
      document.getElementById('cmSchSel').onchange = function (e) { rf.schoolId = e.target.value; };
      document.getElementById('cmLvlSel').onchange = function (e) { rf.level = e.target.value; };
      document.getElementById('btnCmAddStu').onclick = function () { rf.students.push({ name: '', photoUrl: '' }); renderAll(); };
      document.getElementById('btnCmAddCoach').onclick = function () { rf.coaches.push({ name: '', photoUrl: '' }); renderAll(); };
      main.querySelectorAll('.cm-stu-name').forEach(function (inp) { inp.oninput = function () { rf.students[Number(inp.getAttribute('data-idx'))].name = inp.value; }; });
      main.querySelectorAll('.cm-stu-del').forEach(function (btn) {
        btn.onclick = function () {
          const idx = Number(btn.getAttribute('data-idx'));
          const targetName = rf.students[idx] && rf.students[idx].name ? rf.students[idx].name.trim() : '';
          const hasPhoto = Boolean(rf.students[idx] && rf.students[idx].photoUrl);
          openConfirmModal(
            'ยืนยันลบช่องผู้เข้าแข่งขัน',
            'ต้องการลบข้อมูล' + (targetName ? ' "' + targetName + '"' : 'ผู้เข้าแข่งขันคนที่ ' + (idx + 1)) + (hasPhoto ? ' และรูปภาพ' : '') + ' ออกจากแบบฟอร์มใช่หรือไม่?',
            function () {
              if (rf.students[idx] && rf.students[idx].photoUrl) cleanupDraftUploads([rf.students[idx].photoUrl]);
              rf.students.splice(idx, 1);
              showToast('ลบช่องผู้เข้าแข่งขันแล้ว');
              renderAll();
            }
          );
        };
      });
      main.querySelectorAll('.cm-stu-photo').forEach(function (inp) {
        inp.onchange = async function () {
          const f0 = inp.files && inp.files[0]; if (!f0) return;
          const idx = Number(inp.getAttribute('data-idx'));
          try {
            rf.students[idx].photoUrl = await uploadImageFile(f0, 'students', 600, 0.85, rf.students[idx] ? rf.students[idx].photoUrl : '');
            showToast('อัปโหลดรูปถ่ายนักเรียนแล้ว'); renderAll();
          } catch (err) { showToast(err.message, 'error'); }
        };
      });
      main.querySelectorAll('.cm-stu-photo-clear').forEach(function (btn) {
        btn.onclick = function () {
          const idx = Number(btn.getAttribute('data-idx'));
          const targetName = rf.students[idx] && rf.students[idx].name ? rf.students[idx].name.trim() : '';
          openConfirmModal(
            'ยืนยันลบรูปภาพผู้เข้าแข่งขัน',
            'ต้องการลบรูปถ่ายของ' + (targetName ? ' "' + targetName + '"' : 'ผู้เข้าแข่งขันคนที่ ' + (idx + 1)) + ' ออกใช่หรือไม่?',
            function () {
              if (rf.students[idx] && rf.students[idx].photoUrl) cleanupDraftUploads([rf.students[idx].photoUrl]);
              rf.students[idx].photoUrl = '';
              showToast('ลบรูปถ่ายผู้เข้าแข่งขันแล้ว');
              renderAll();
            },
            'ยืนยันลบรูป'
          );
        };
      });
      main.querySelectorAll('.cm-coach-name').forEach(function (inp) { inp.oninput = function () { rf.coaches[Number(inp.getAttribute('data-idx'))].name = inp.value; }; });
      main.querySelectorAll('.cm-coach-del').forEach(function (btn) {
        btn.onclick = function () {
          const idx = Number(btn.getAttribute('data-idx'));
          const targetName = rf.coaches[idx] && rf.coaches[idx].name ? rf.coaches[idx].name.trim() : '';
          const hasPhoto = Boolean(rf.coaches[idx] && rf.coaches[idx].photoUrl);
          openConfirmModal(
            'ยืนยันลบช่องครูผู้ฝึกสอน',
            'ต้องการลบข้อมูล' + (targetName ? ' "' + targetName + '"' : 'ครูผู้ฝึกสอนคนที่ ' + (idx + 1)) + (hasPhoto ? ' และรูปภาพ' : '') + ' ออกจากแบบฟอร์มใช่หรือไม่?',
            function () {
              if (rf.coaches[idx] && rf.coaches[idx].photoUrl) cleanupDraftUploads([rf.coaches[idx].photoUrl]);
              rf.coaches.splice(idx, 1);
              showToast('ลบช่องครูผู้ฝึกสอนแล้ว');
              renderAll();
            }
          );
        };
      });
      main.querySelectorAll('.cm-coach-photo').forEach(function (inp) {
        inp.onchange = async function () {
          const f0 = inp.files && inp.files[0]; if (!f0) return;
          const idx = Number(inp.getAttribute('data-idx'));
          try {
            rf.coaches[idx].photoUrl = await uploadImageFile(f0, 'coaches', 600, 0.85, rf.coaches[idx] ? rf.coaches[idx].photoUrl : '');
            showToast('อัปโหลดรูปถ่ายครูแล้ว'); renderAll();
          } catch (err) { showToast(err.message, 'error'); }
        };
      });
      main.querySelectorAll('.cm-coach-photo-clear').forEach(function (btn) {
        btn.onclick = function () {
          const idx = Number(btn.getAttribute('data-idx'));
          const targetName = rf.coaches[idx] && rf.coaches[idx].name ? rf.coaches[idx].name.trim() : '';
          openConfirmModal(
            'ยืนยันลบรูปภาพครูผู้ฝึกสอน',
            'ต้องการลบรูปถ่ายของ' + (targetName ? ' "' + targetName + '"' : 'ครูผู้ฝึกสอนคนที่ ' + (idx + 1)) + ' ออกใช่หรือไม่?',
            function () {
              if (rf.coaches[idx] && rf.coaches[idx].photoUrl) cleanupDraftUploads([rf.coaches[idx].photoUrl]);
              rf.coaches[idx].photoUrl = '';
              showToast('ลบรูปถ่ายครูผู้ฝึกสอนแล้ว');
              renderAll();
            },
            'ยืนยันลบรูป'
          );
        };
      });
      if (document.getElementById('cmQSong')) {
        document.getElementById('cmQSong').oninput = function (e) { rf.qualifyingSong = e.target.value; };
        document.getElementById('cmFSong').oninput = function (e) { rf.finalSong = e.target.value; };
      }
      document.getElementById('cmRegForm').onsubmit = async function (e) {
        e.preventDefault();
        try {
          const res = await apiCall('save_registration', {
            id: null,
            schoolId: rf.schoolId,
            competitionId: comp.id,
            level: rf.level,
            students: rf.students,
            coaches: rf.coaches,
            qualifyingSong: rf.qualifyingSong,
            finalSong: rf.finalSong,
          });
          resetCompManageRegForm(comp.id, state.adminCompManageLevel);
          showToast(res.message);
          renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    }
    document.getElementById('btnCmModeTeam').onclick = function () { state.compManageRegMode = 'team'; renderAll(); };
    document.getElementById('btnCmModeSchool').onclick = function () { state.compManageRegMode = 'school'; renderAll(); };
    document.getElementById('cmSearchInp').oninput = function (e) { state.compManageCheckinSearch = e.target.value; renderAll(); };
    document.getElementById('cmFilterSel').onchange = function (e) { state.compManageCheckinFilter = e.target.value; renderAll(); };
    main.querySelectorAll('.cm-chk').forEach(function (btn) {
      btn.onclick = async function () {
        try {
          const res = await apiCall('save_competition_checkin', { registrationId: btn.getAttribute('data-id'), status: btn.getAttribute('data-st') });
          showToast(res.message); renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    });
    main.querySelectorAll('.cm-sch-chk').forEach(function (btn) {
      btn.onclick = async function () {
        try {
          const res = await apiCall('save_competition_checkin', {
            schoolId: btn.getAttribute('data-sch'),
            competitionId: comp.id,
            level: state.adminCompManageLevel !== 'ทั้งหมด' ? state.adminCompManageLevel : undefined,
            status: btn.getAttribute('data-st'),
          });
          showToast(res.message); renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    });
    main.querySelectorAll('.cm-edit').forEach(function (btn) {
      btn.onclick = function () {
        const r = state.registrations.find(function (x) { return x.id === btn.getAttribute('data-id'); });
        if (!r) return;
        openCompManageEditModal(r);
      };
    });
    main.querySelectorAll('.cm-del').forEach(function (btn) {
      btn.onclick = function () {
        openConfirmModal('ยืนยันถอนทีม / ยกเลิกการลงทะเบียน', 'ต้องการถอนทีมและยกเลิกการลงทะเบียนรายการนี้ใช่หรือไม่?', async function () {
          try {
            const res = await apiCall('delete_registration', { id: btn.getAttribute('data-id') });
            showToast(res.message); renderAll();
          } catch (err) { showToast(err.message, 'error'); }
        });
      };
    });
  }

  function renderTrophyCheckin(main) {
    if (state.authSession.role !== 'admin' && state.authSession.role !== 'manager' && state.authSession.role !== 'registrar') {
      main.innerHTML = '<div class="card">สำหรับผู้ดูแลระบบ ผู้จัดการแข่งขัน หรือเจ้าหน้าที่ลงทะเบียนเท่านั้น</div>';
      return;
    }

    const schedule = buildTop5TrophySchedule(state.competitions);
    const rankedByCatAndRank = {};
    state.competitions.forEach(function (comp) {
      (comp.levels || []).forEach(function (lvl) {
        const normLvl = String(lvl || '').trim();
        buildCompetitionRankedList(comp.id, lvl).forEach(function (entry) {
          if (!entry.isAbsent && entry.hasScore && entry.rankNum && entry.rankNum >= 1 && entry.rankNum <= 5) {
            rankedByCatAndRank[comp.id + '__' + normLvl + '__' + entry.rankNum] = entry;
          }
        });
      });
    });

    const slotRows = schedule.slots.map(function (slot) {
      const normLvl = String(slot.level || '').trim();
      const winner = rankedByCatAndRank[slot.comp.id + '__' + normLvl + '__' + slot.rankNum] || null;
      const reg = winner ? winner.reg : null;
      const sch = reg ? getSchool(reg.schoolId) : null;
      const tRec = (reg && state.trophyCheckIns && state.trophyCheckIns[reg.id]) || null;
      const status = !reg || !tRec ? 'pending' : (tRec.status === 'received' ? 'received' : 'registered');
      const meta = state.evalMeta[slot.comp.id + '__' + normLvl] || state.evalMeta[slot.comp.id + '__' + slot.level] || {};
      return {
        slot: slot,
        winner: winner,
        reg: reg,
        schoolName: sch ? sch.name : '-',
        studentNames: reg ? (reg.students || []).map(function (s) { return s.name; }).join(', ') : '',
        tRec: tRec,
        status: status,
        isCatApproved: Boolean(meta.approved),
        awardLabel: getRankAwardLabel(slot.rankNum, false, true, 'ลำดับที่'),
      };
    });

    const qualifiedRows = slotRows.filter(function (x) { return Boolean(x.reg); });
    const regOrRecCount = qualifiedRows.filter(function (x) { return x.status === 'registered' || x.status === 'received'; }).length;
    const receivedCount = qualifiedRows.filter(function (x) { return x.status === 'received'; }).length;
    const registeredOnlyCount = qualifiedRows.filter(function (x) { return x.status === 'registered'; }).length;
    const pendingCount = Math.max(0, qualifiedRows.length - regOrRecCount);

    const searchQ = (state.trophySearch || '').trim().toLowerCase();
    const filteredRows = slotRows.filter(function (item) {
      if (!state.trophyShowUnscoredSlots && !item.reg) return false;
      if (state.trophyFilterPeriod !== 'all' && String(item.slot.period) !== state.trophyFilterPeriod) return false;
      if (state.trophyFilterComp !== 'all' && item.slot.comp.id !== state.trophyFilterComp) return false;
      if (state.trophyFilterStatus !== 'all') {
        if (!item.reg) return false;
        if (state.trophyFilterStatus === 'registered') {
          if (item.status !== 'registered' && item.status !== 'received') return false;
        } else if (item.status !== state.trophyFilterStatus) {
          return false;
        }
      }
      if (searchQ) {
        const hay = (
          item.slot.receiveOrder + ' ' +
          item.slot.comp.name + ' ' +
          item.slot.level + ' ' +
          item.awardLabel + ' ' +
          (item.reg ? item.reg.id : '') + ' ' +
          item.schoolName + ' ' +
          item.studentNames + ' ' +
          (item.tRec && item.tRec.recipientName ? item.tRec.recipientName : '')
        ).toLowerCase();
        if (hay.indexOf(searchQ) === -1) return false;
      }
      return true;
    });

    const rowsHtml = filteredRows.map(function (item) {
      const slot = item.slot;
      const reg = item.reg;
      const isBusy = Boolean(reg && state.trophyUpdatingRegId === reg.id);
      const rowCls = item.status === 'received' ? 'trophy-row-received' : (item.status === 'registered' ? 'trophy-row-registered' : '');
      const awardBadgeCls = slot.rankNum === 1 ? 'badge-amber' : (slot.rankNum <= 3 ? 'badge-emerald' : 'badge-slate');
      const statusBadge = !reg
        ? '<span style="color:#94a3b8;">-</span>'
        : item.status === 'received'
        ? '<span class="badge badge-emerald">มอบโล่แล้ว</span>'
        : item.status === 'registered'
        ? '<span class="badge badge-sky">ลงทะเบียนแล้ว</span>'
        : '<span class="badge badge-amber">รอลงทะเบียน</span>';

      const winnerCell = reg && item.winner
        ? '<div><strong style="color:#0f172a;">' + esc(item.schoolName) + '</strong></div>' +
          '<div style="font-size:12px;color:#475569;">' + esc(item.studentNames || '-') + ' <span class="tabular-nums" style="color:#94a3b8;">(' + esc(reg.id) + ')</span></div>' +
          (item.tRec && item.tRec.recipientName ? '<div style="font-size:11.5px;font-weight:700;color:#0369a1;">ผู้รับมอบ: ' + esc(item.tRec.recipientName) + '</div>' : '')
        : '<span style="color:#94a3b8;font-style:italic;">ยังไม่มีผลคะแนนในอันดับนี้</span>';

      const actionCell = reg
        ? '<div style="display:inline-flex;flex-wrap:wrap;justify-content:flex-end;gap:4px;">' +
            (item.status === 'pending' ? '<button type="button" class="btn btn-sky btn-xs tr-act"' + (isBusy ? ' disabled' : '') + ' data-id="' + esc(reg.id) + '" data-st="registered">ลงทะเบียน</button>' : '') +
            (item.status !== 'received' ? '<button type="button" class="btn btn-primary btn-xs tr-act"' + (isBusy ? ' disabled' : '') + ' data-id="' + esc(reg.id) + '" data-st="received">มอบโล่แล้ว</button>' : '') +
            (item.status !== 'pending' ? '<button type="button" class="btn btn-amber btn-xs tr-act"' + (isBusy ? ' disabled' : '') + ' data-id="' + esc(reg.id) + '" data-st="pending">ยกเลิก</button>' : '') +
          '</div>'
        : '';

      return '<tr class="' + rowCls + '">' +
        '<td style="text-align:center;white-space:nowrap;"><div class="tabular-nums" style="font-weight:800;color:#92400e;">#' + slot.receiveOrder + '</div><div style="font-size:10.5px;color:#94a3b8;">ช่วงที่ ' + slot.period + '</div></td>' +
        '<td><div style="font-weight:700;color:#1e293b;">' + esc(slot.comp.name) + '</div><div style="font-size:11.5px;color:#64748b;">' + esc(slot.level) + (!item.isCatApproved && reg ? ' · รออนุมัติผล' : '') + '</div></td>' +
        '<td style="white-space:nowrap;"><span class="badge ' + awardBadgeCls + '">' + esc(item.awardLabel) + '</span></td>' +
        '<td>' + winnerCell + '</td>' +
        '<td style="text-align:right;font-weight:700;" class="tabular-nums">' + (item.winner ? Number(item.winner.score || 0).toFixed(2) : '-') + '</td>' +
        '<td style="text-align:center;white-space:nowrap;">' + statusBadge + '</td>' +
        '<td style="text-align:right;white-space:nowrap;">' + actionCell + '</td>' +
      '</tr>';
    }).join('');

    main.innerHTML =
      '<div class="stack">' +
        '<div class="card row-between" style="flex-wrap:wrap;gap:14px;">' +
          '<div>' +
            '<h2 style="margin:0;">🏆 ลงทะเบียนเข้ารับโล่รางวัลออนไลน์ (สแกน QR รหัสทีม)</h2>' +
            '<p style="margin:4px 0 0;font-size:13px;color:#64748b;">สแกน QR Code จากบัตรประจำตัวหรือเอกสารทีมเพื่อตรวจสิทธิ์อันดับที่ 1–5 ตรวจสอบคิวเข้ารับโล่บนเวที และบันทึกสถานะการรับมอบ</p>' +
          '</div>' +
          '<button type="button" class="btn btn-amber" id="btnOpenQrTrophyScanner">📷 สแกน QR รหัสทีมเข้ารับโล่</button>' +
        '</div>' +
        '<div class="grid-4">' +
          '<div class="kpi-card"><div style="font-size:12px;color:#64748b;font-weight:700;">ทีมที่ติดอันดับ 1–5 ทั้งหมด</div><div class="kpi-val tabular-nums">' + qualifiedRows.length + ' <span class="kpi-unit">/ ' + schedule.totalReservedCount + ' ลำดับ</span></div></div>' +
          '<div class="kpi-card" style="background:#fffbeb;border-color:#fde68a;"><div style="font-size:12px;color:#b45309;font-weight:700;">รอลงทะเบียนรับโล่</div><div class="kpi-val tabular-nums" style="color:#92400e;">' + pendingCount + ' <span class="kpi-unit">ทีม</span></div></div>' +
          '<div class="kpi-card" style="background:#f0f9ff;border-color:#bae6fd;"><div style="font-size:12px;color:#0369a1;font-weight:700;">ลงทะเบียนรายงานตัวแล้ว</div><div class="kpi-val tabular-nums" style="color:#075985;">' + regOrRecCount + ' <span class="kpi-unit">ทีม' + (registeredOnlyCount > 0 ? ' (รอรับ ' + registeredOnlyCount + ')' : '') + '</span></div></div>' +
          '<div class="kpi-card" style="background:#ecfdf5;border-color:#a7f3d0;"><div style="font-size:12px;color:#047857;font-weight:700;">มอบโล่รางวัลเรียบร้อย</div><div class="kpi-val tabular-nums" style="color:#065f46;">' + receivedCount + ' <span class="kpi-unit">ทีม</span></div></div>' +
        '</div>' +
        '<div class="card stack">' +
          '<div class="grid-4" style="gap:10px;">' +
            '<input type="text" class="input" id="trSearchInp" value="' + esc(state.trophySearch) + '" placeholder="ค้นหารหัสทีม / โรงเรียน / นักเรียน / ลำดับคิว..." />' +
            '<select class="select" id="trCompSel">' +
              '<option value="all">กิจกรรม: ทั้งหมด (10 กิจกรรม)</option>' +
              state.competitions.map(function (c) { return '<option value="' + esc(c.id) + '"' + (state.trophyFilterComp === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') +
            '</select>' +
            '<select class="select" id="trPeriodSel">' +
              '<option value="all"' + (state.trophyFilterPeriod === 'all' ? ' selected' : '') + '>ช่วงพิธีรับโล่: ทั้งหมด</option>' +
              '<option value="1"' + (state.trophyFilterPeriod === '1' ? ' selected' : '') + '>ช่วงที่ ๑ : รางวัลชนะเลิศ ๕ กิจกรรม (โล่รางวัลประทานสมเด็จพระสังฆราชฯ) (1–15)</option>' +
              '<option value="2"' + (state.trophyFilterPeriod === '2' ? ' selected' : '') + '>ช่วงที่ 2 : ลำดับที่เหลือ (16–' + schedule.totalReservedCount + ')</option>' +
            '</select>' +
            '<select class="select" id="trStatusSel">' +
              '<option value="all"' + (state.trophyFilterStatus === 'all' ? ' selected' : '') + '>สถานะรับโล่: ทั้งหมด</option>' +
              '<option value="pending"' + (state.trophyFilterStatus === 'pending' ? ' selected' : '') + '>รอลงทะเบียนรับโล่</option>' +
              '<option value="registered"' + (state.trophyFilterStatus === 'registered' ? ' selected' : '') + '>ลงทะเบียนรับโล่แล้ว (รวมมอบแล้ว)</option>' +
              '<option value="received"' + (state.trophyFilterStatus === 'received' ? ' selected' : '') + '>มอบโล่รางวัลเรียบร้อย</option>' +
            '</select>' +
          '</div>' +
          '<div class="row-between" style="font-size:12px;color:#475569;">' +
            '<label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">' +
              '<input type="checkbox" id="trShowUnscoredChk"' + (state.trophyShowUnscoredSlots ? ' checked' : '') + ' />' +
              '<span>แสดงช่องลำดับที่ยังรอผลคะแนน (สำรองล่วงหน้าทั้งหมด ' + schedule.totalReservedCount + ' ลำดับ)</span>' +
            '</label>' +
            '<span class="tabular-nums">แสดงผล <strong>' + filteredRows.length + '</strong> รายการ</span>' +
          '</div>' +
          (filteredRows.length === 0
            ? '<div style="text-align:center;padding:32px;color:#94a3b8;">ไม่พบรายการผู้มีสิทธิ์เข้ารับโล่ตามเงื่อนไขที่เลือก</div>'
            : '<div class="table-wrap"><table class="data-table"><thead><tr><th style="text-align:center;">คิวรับโล่</th><th>กิจกรรม / ระดับชั้น</th><th>รางวัล</th><th>โรงเรียน / ผู้เข้าแข่งขัน</th><th style="text-align:right;">คะแนน</th><th style="text-align:center;">สถานะรับโล่</th><th style="text-align:right;">จัดการ</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>') +
        '</div>' +
      '</div>';

    document.getElementById('btnOpenQrTrophyScanner').onclick = function () {
      openQrCheckinScannerModal('trophy');
    };
    document.getElementById('trSearchInp').oninput = function (e) {
      state.trophySearch = e.target.value;
      renderTrophyCheckin(main);
      const inp = document.getElementById('trSearchInp');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(state.trophySearch.length, state.trophySearch.length);
      }
    };
    document.getElementById('trCompSel').onchange = function (e) {
      state.trophyFilterComp = e.target.value;
      renderTrophyCheckin(main);
    };
    document.getElementById('trPeriodSel').onchange = function (e) {
      state.trophyFilterPeriod = e.target.value;
      renderTrophyCheckin(main);
    };
    document.getElementById('trStatusSel').onchange = function (e) {
      state.trophyFilterStatus = e.target.value;
      renderTrophyCheckin(main);
    };
    document.getElementById('trShowUnscoredChk').onchange = function (e) {
      state.trophyShowUnscoredSlots = Boolean(e.target.checked);
      renderTrophyCheckin(main);
    };
    main.querySelectorAll('.tr-act').forEach(function (btn) {
      btn.onclick = async function () {
        const rId = btn.getAttribute('data-id');
        const nextSt = btn.getAttribute('data-st');
        if (!rId || !nextSt) return;
        state.trophyUpdatingRegId = rId;
        renderTrophyCheckin(main);
        try {
          const res = await apiCall('save_trophy_checkin', { registrationId: rId, status: nextSt });
          showToast(res.message);
        } catch (err) {
          showToast(err.message, 'error');
        } finally {
          state.trophyUpdatingRegId = null;
          renderAll();
        }
      };
    });
  }

  function openRegSummaryInspectModal(compId, lvl) {
    const inspComp = getComp(compId);
    if (!inspComp) return;
    const container = document.getElementById('modalContainer');
    if (!container) return;

    const inspLvl = lvl || 'ทั้งหมด';
    const lvlFilter = state.regSummaryLevelFilter || 'ทั้งหมด';
    const targetPrintLvl = inspLvl !== 'ทั้งหมด' ? inspLvl : lvlFilter;
    state.regSummaryInspectTarget = { compId: compId, level: inspLvl };

    const inspRegs = state.registrations.filter(function (r) {
      if (r.competitionId !== inspComp.id) return false;
      if (inspLvl !== 'ทั้งหมด') return r.level === inspLvl;
      return lvlFilter === 'ทั้งหมด' || r.level === lvlFilter;
    });
    const inspChk = inspRegs.filter(function (r) { return isRegCheckedIn(r.id); }).length;
    const inspAbs = inspRegs.filter(function (r) { return Boolean(state.absentRegs[r.id]); }).length;
    const inspPend = inspRegs.length - inspChk - inspAbs;

    const levelBreakdownHtml = (inspLvl === 'ทั้งหมด' && inspComp.levels.length > 1)
      ? '<div class="grid-3" style="margin-bottom:14px;">' + inspComp.levels.map(function (l) {
          const lRegs = state.registrations.filter(function (r) { return r.competitionId === inspComp.id && r.level === l; });
          const lc = lRegs.filter(function (r) { return isRegCheckedIn(r.id); }).length;
          const la = lRegs.filter(function (r) { return Boolean(state.absentRegs[r.id]); }).length;
          const lp = lRegs.length - lc - la;
          return '<div class="card-compact" style="background:#f8fafc;">' +
            '<div style="font-size:12px;font-weight:700;color:#1e293b;">' + esc(l) + '</div>' +
            '<div style="font-size:12px;color:#475569;margin-top:4px;" class="tabular-nums">สมัคร ' + lRegs.length + ' ทีม · มาแล้ว ' + lc + ' · รอ ' + lp + ' · ไม่ร่วม ' + la + '</div>' +
          '</div>';
        }).join('') + '</div>'
      : '';

    const inspRowsHtml = inspRegs.length === 0
      ? '<tr><td colspan="6" style="text-align:center;padding:28px;color:#94a3b8;">ยังไม่มีผู้สมัครเข้าร่วมแข่งขันในรายการนี้</td></tr>'
      : inspRegs.map(function (reg, rIdx) {
          const sch = getSchool(reg.schoolId);
          const isAbs = Boolean(state.absentRegs[reg.id]);
          const isChk = isRegCheckedIn(reg.id);
          const chkInfo = state.checkIns[reg.id];
          const stuStr = (reg.students || []).map(function (s) { return s.name; }).join(', ') || '-';
          const coStr = (reg.coaches || []).map(function (co) { return typeof co === 'string' ? co : co.name; }).join(', ') || '-';
          return '<tr>' +
            '<td style="text-align:center;font-weight:700;">' + (rIdx + 1) + '</td>' +
            '<td style="font-size:12px;font-weight:600;color:#475569;">' + esc(reg.level) + '</td>' +
            '<td><strong>' + esc(sch ? sch.name : '-') + '</strong></td>' +
            '<td>' + esc(stuStr) + '</td>' +
            '<td style="color:#475569;">' + esc(coStr) + '</td>' +
            '<td>' + (isAbs ? '<span style="color:#be123c;font-weight:700;">ไม่เข้าร่วมแข่งขัน</span>' : (isChk ? ('<span style="color:#047857;font-weight:700;">ลงทะเบียนแล้ว</span>' + (chkInfo && chkInfo.updatedBy ? (' <span style="font-size:11px;color:#64748b;">· โดย ' + esc(chkInfo.updatedBy) + '</span>') : '')) : '<span style="color:#b45309;font-weight:700;">รอลงทะเบียนหน้างาน</span>')) + '</td>' +
          '</tr>';
        }).join('');

    container.innerHTML =
      '<div class="modal-backdrop" id="regSumInspectBackdrop">' +
        '<div class="modal-box" style="max-width:980px;">' +
          '<div class="modal-header" style="background:linear-gradient(to right,#0369a1,#0284c7,#0891b2);">' +
            '<div style="min-width:0;">' +
              '<div style="font-size:11px;font-weight:700;color:#e0f2fe;text-transform:uppercase;">รายละเอียดการลงทะเบียนเพื่อตรวจสอบ</div>' +
              '<h3 style="margin:2px 0 0;font-size:17px;font-weight:800;color:#fff;">' + esc(inspComp.name) + (inspLvl !== 'ทั้งหมด' ? (' — ' + esc(inspLvl)) : (lvlFilter !== 'ทั้งหมด' ? (' — ' + esc(lvlFilter)) : ' (ทุกระดับชั้น)')) + '</h3>' +
              '<div style="font-size:12px;color:#e0f2fe;margin-top:4px;" class="tabular-nums">ทั้งหมด ' + inspRegs.length + ' ทีม · ลงทะเบียนหน้างานแล้ว ' + inspChk + ' ทีม · รอลงทะเบียน ' + inspPend + ' ทีม · ไม่เข้าร่วม ' + inspAbs + ' ทีม</div>' +
            '</div>' +
            '<button type="button" class="login-modal-close" id="btnCloseRegSumInspectX" aria-label="ปิดหน้าต่างรายละเอียดการลงทะเบียน">✕</button>' +
          '</div>' +
          '<div class="modal-body">' +
            levelBreakdownHtml +
            '<div class="table-wrap"><table class="data-table tabular-nums"><thead><tr><th style="text-align:center;">ที่</th><th>ระดับชั้น</th><th>โรงเรียน</th><th>ผู้เข้าแข่งขัน</th><th>ครูผู้ฝึกสอน</th><th>สถานะการลงทะเบียน</th></tr></thead><tbody>' + inspRowsHtml + '</tbody></table></div>' +
          '</div>' +
          '<div style="padding:14px 20px;background:#f8fafc;border-top:1px solid #e2e8f0;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;flex-shrink:0;">' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-amber btn-xs" id="btnInspPrintRegPdf">🖨 พิมพ์ใบลงทะเบียน (PDF)</button>' +
              '<button type="button" class="btn btn-primary btn-xs" id="btnInspGoCheckin">✅ ไปหน้าลงทะเบียนหน้างาน</button>' +
            '</div>' +
            '<button type="button" class="btn btn-outline btn-xs" id="btnCloseRegSumInspect">✕ ปิดหน้าต่าง</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    const closeModal = function () {
      state.regSummaryInspectTarget = null;
      container.innerHTML = '';
    };
    document.getElementById('regSumInspectBackdrop').onclick = function (e) {
      if (e.target.id === 'regSumInspectBackdrop') closeModal();
    };
    document.getElementById('btnCloseRegSumInspectX').onclick = closeModal;
    document.getElementById('btnCloseRegSumInspect').onclick = closeModal;
    document.getElementById('btnInspPrintRegPdf').onclick = function () {
      printAdminSheet('register', inspComp.id, targetPrintLvl);
    };
    document.getElementById('btnInspGoCheckin').onclick = function () {
      state.adminCompManageId = inspComp.id;
      state.adminCompManageLevel = targetPrintLvl;
      state.compManageRegForm = null;
      closeModal();
      selectMenu('competition-checkin');
    };
  }

  function renderAdminCompManage(main) {
    if (state.authSession.role !== 'admin' && state.authSession.role !== 'manager') { main.innerHTML = '<div class="card">สำหรับผู้ดูแลระบบหรือผู้จัดการแข่งขันเท่านั้น</div>'; return; }
    const comp = getComp(state.adminCompManageId) || state.competitions[0];
    const crit = getCriteria(comp.id);
    const activeTab = state.adminCompManageTab === 'criteria'
      ? 'criteria'
      : (state.adminCompManageTab === 'summary'
        ? 'summary'
        : (state.adminCompManageTab === 'judge-monitor'
          ? 'judge-monitor'
          : (state.adminCompManageTab === 'dharma-omr'
            ? 'dharma-omr'
            : (state.adminCompManageTab === 'organizing-committee'
              ? 'organizing-committee'
              : (state.adminCompManageTab === 'cert-registry' ? 'cert-registry' : 'sheets')))));
    const rawCompRegs = state.registrations.filter(function (r) {
      return r.competitionId === comp.id && (state.adminCompManageLevel === 'ทั้งหมด' || r.level === state.adminCompManageLevel);
    });
    let compRegs = rawCompRegs;
    let sheetDrawRecord = null;
    let sheetDrawnPosMap = {};
    if (state.adminCompManageLevel !== 'ทั้งหมด') {
      const sortedSheetRes = sortRegsByCompetitionOrder(rawCompRegs, comp.id, state.adminCompManageLevel, 'qualifying');
      compRegs = sortedSheetRes.orderedRegs;
      sheetDrawRecord = sortedSheetRes.drawRecord;
      sheetDrawnPosMap = sortedSheetRes.drawnPositionByRegId;
    } else if (isDrawEligibleCompetition(comp.id)) {
      const lvlOrderIdx = {};
      (comp.levels || []).forEach(function (lv, lIdx) { lvlOrderIdx[lv] = lIdx; });
      const posByLvl = {};
      (comp.levels || []).forEach(function (lv) {
        const sub = rawCompRegs.filter(function (r) { return r.level === lv; });
        const subRes = sortRegsByCompetitionOrder(sub, comp.id, lv, 'qualifying');
        Object.assign(sheetDrawnPosMap, subRes.drawnPositionByRegId);
        posByLvl[lv] = subRes.orderedRegs;
      });
      compRegs = [];
      (comp.levels || []).forEach(function (lv) {
        if (posByLvl[lv]) compRegs = compRegs.concat(posByLvl[lv]);
      });
    }
    const critRows = crit.map(function (c, idx) {
      return '<tr>' +
        '<td>' + esc(c.label) + '</td>' +
        '<td style="text-align:center;"><strong>' + esc(c.max) + '</strong></td>' +
        '<td style="white-space:nowrap;">' +
          '<button type="button" class="btn btn-outline btn-xs crit-edit" data-idx="' + idx + '">✏ แก้ไข</button> ' +
          '<button type="button" class="btn btn-rose btn-xs crit-del" data-idx="' + idx + '">ลบ</button>' +
        '</td>' +
      '</tr>';
    }).join('');

    let tabBodyHtml = '';
    let summaryExportRows = [];
    let resolvedDharmaManageLevel = '';
    if (activeTab === 'sheets') {
      const sheetRankedLookup = buildRankedEntryLookup();
      const sheetRows = compRegs.map(function (r, idx) {
        const sch = getSchool(r.schoolId);
        const drawnPos = sheetDrawnPosMap[r.id];
        const isAbs = Boolean(state.absentRegs[r.id]);
        const isChk = isRegCheckedIn(r.id);
        const rankedEntry = sheetRankedLookup[r.id];
        const rInfo = (rankedEntry && rankedEntry.roundInfo) || getRoundBreakdown(comp.id, r.id);
        const hasScore = !isAbs && Boolean(rankedEntry && rankedEntry.hasScore);
        const dispScore = hasScore ? rankedEntry.score : 0;
        return '<tr>' +
          '<td style="text-align:center;">' + (idx + 1) + '</td>' +
          '<td><strong>' + esc(sch ? sch.name : '-') + '</strong>' + (drawnPos ? ' <span class="badge badge-sky">ลำดับแข่งขัน #' + drawnPos + '</span>' : '') + '<div style="font-size:11.5px;color:#64748b;">' + esc(r.level) + '</div></td>' +
          '<td>' + esc((r.students || []).map(function (s) { return s.name; }).join(', ')) + '</td>' +
          '<td>' + (isAbs ? '<span class="badge badge-rose">ไม่เข้าร่วม</span>' : (isChk ? '<span class="badge badge-emerald">ลงทะเบียนแล้ว</span>' : '<span class="badge badge-slate">รอลงทะเบียน</span>')) + '</td>' +
          '<td style="text-align:right;">' + (isAbs ? '<span style="color:#be123c;font-weight:700;">ไม่เข้าร่วมแข่งขัน</span>' : (hasScore ? ('<strong>' + dispScore.toFixed(2) + '</strong>' + (rInfo.isTwoRound && rInfo.activeRoundLabel ? '<div style="font-size:11px;color:#b45309;">ผลล่าสุด: ' + esc(rankedEntry.roundGroup === 'qualifying_rest' ? 'รอบคัดเลือก (ไม่เข้าเกณฑ์ 1–' + getFinalistLimit(comp.id, r.level) + ')' : rInfo.activeRoundLabel) + '</div>' : '')) : 'รอคะแนน')) + '</td>' +
        '</tr>';
      }).join('');
      tabBodyHtml =
        '<div class="card stack">' +
          '<div class="row-wrap">' +
            '<select class="select" style="width:auto;" id="admSheetComp">' + state.competitions.map(function (c) { return '<option value="' + esc(c.id) + '"' + (comp.id === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select>' +
            '<select class="select" style="width:auto;" id="admSheetLvl"><option value="ทั้งหมด">ทุกระดับชั้น</option>' + comp.levels.map(function (l) { return '<option value="' + esc(l) + '"' + (state.adminCompManageLevel === l ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>' +
            (sheetDrawRecord ? '<button type="button" class="btn btn-sky" id="btnPrintCompOrderSheet">🎲 ใบลำดับจับสลาก (PDF)</button>' : '') +
            '<button type="button" class="btn btn-primary" id="btnPrintRegSheet">🖨 พิมพ์ใบลงทะเบียน (เซ็นชื่อ)</button>' +
            '<button type="button" class="btn btn-amber" id="btnPrintScoreSheet">🖨 พิมพ์ใบบันทึกคะแนนกรรมการ</button>' +
            '<button type="button" class="btn btn-sky" id="btnPrintCombinedJudgeSheet">🖨 ใบลงคะแนนรวม (กรรมการทุกท่าน)</button>' +
          '</div>' +
          (sheetDrawRecord ? '<div style="font-size:12px;color:#0369a1;font-weight:700;">🎲 เรียงลำดับตามผลการจับสลากของประธานกรรมการตัดสิน (ครั้งที่ ' + esc(sheetDrawRecord.drawCount) + ' โดย ' + esc(sheetDrawRecord.drawnByName || 'ประธานกรรมการตัดสิน') + ')</div>' : '') +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th style="text-align:center;">ที่</th><th>โรงเรียน / ระดับชั้น</th><th>ผู้เข้าแข่งขัน</th><th>สถานะลงทะเบียน</th><th style="text-align:right;">คะแนนล่าสุด</th></tr></thead><tbody>' +
            (sheetRows || '<tr><td colspan="5" style="text-align:center;padding:24px;color:#94a3b8;">ยังไม่มีรายการแข่งขัน</td></tr>') +
          '</tbody></table></div>' +
        '</div>';
    } else if (activeTab === 'dharma-omr') {
      const dharmaComp = getComp('comp-7') || comp;
      const dharmaLevels = Array.isArray(dharmaComp.levels) ? dharmaComp.levels : [];
      resolvedDharmaManageLevel = dharmaLevels.indexOf(state.dharmaManageLevel) !== -1
        ? state.dharmaManageLevel
        : (dharmaLevels[0] || '');
      const dharmaMetaKey = 'comp-7__' + resolvedDharmaManageLevel;
      const isDharmaApproved = Boolean(state.evalMeta[dharmaMetaKey] && state.evalMeta[dharmaMetaKey].approved);
      const dharmaCfg = getResolvedDharmaConfig(resolvedDharmaManageLevel);
      const dharmaKeyCount = dharmaCfg.answerKeyConfiguredCount;
      const lvlRegs = state.registrations.filter(function (r) {
        return r.competitionId === 'comp-7' && String(r.level || '').trim() === String(resolvedDharmaManageLevel || '').trim();
      });
      const activeLvlRegs = lvlRegs.filter(function (r) { return !state.absentRegs[r.id]; });
      const absentLvlCount = lvlRegs.length - activeLvlRegs.length;
      const gradedLvlCount = activeLvlRegs.filter(function (r) {
        const hasSheet = Boolean(state.dharmaQuizSheets && state.dharmaQuizSheets[r.id]);
        const hasScore = Object.keys(state.scores[r.id] || {}).some(function (k) {
          const v = state.scores[r.id][k];
          return typeof v === 'number' && !Number.isNaN(v);
        });
        return hasSheet || hasScore;
      }).length;
      const visibleDharmaRegs = state.dharmaScoreFilter === 'all'
        ? activeLvlRegs
        : activeLvlRegs.filter(function (r) {
            const hasSheet = Boolean(state.dharmaQuizSheets && state.dharmaQuizSheets[r.id]);
            const hasScore = Object.keys(state.scores[r.id] || {}).some(function (k) {
              const v = state.scores[r.id][k];
              return typeof v === 'number' && !Number.isNaN(v);
            });
            const isGraded = hasSheet || hasScore;
            return state.dharmaScoreFilter === 'graded' ? isGraded : !isGraded;
          });

      const dharmaRowsHtml = visibleDharmaRegs.map(function (r, idx) {
        const sch = getSchool(r.schoolId);
        const savedSheet = state.dharmaQuizSheets ? state.dharmaQuizSheets[r.id] : null;
        const scoreObj = state.scores[r.id] || {};
        const scoreKeys = Object.keys(scoreObj).filter(function (k) {
          const v = scoreObj[k];
          return typeof v === 'number' && !Number.isNaN(v);
        });
        const firstJudgeId = scoreKeys[0] || '';
        const firstJudgeObj = firstJudgeId ? state.judges.find(function (j) { return j.id === firstJudgeId; }) : null;
        const directScoreVal = firstJudgeId ? Number(scoreObj[firstJudgeId]) : null;
        const graderLabel = (savedSheet && savedSheet.gradedByName) || (firstJudgeObj && firstJudgeObj.name) || (firstJudgeId === 'admin' || firstJudgeId === '__direct__' ? 'ผู้ดูแลระบบ' : firstJudgeId);
        const scoreVal = savedSheet ? Number(savedSheet.score) : directScoreVal;

        return '<tr>' +
          '<td style="text-align:center;font-weight:700;" class="tabular-nums">' + (idx + 1) + '</td>' +
          '<td><strong>' + esc(sch ? sch.name : '-') + '</strong>' +
            '<div style="font-size:12px;color:#475569;margin-top:2px;">' + esc((r.students || []).map(function (s) { return s.name; }).join(', ') || '-') + ' <span style="color:#94a3b8;" class="tabular-nums">(' + esc(r.id) + ')</span></div>' +
          '</td>' +
          '<td>' +
            (savedSheet
              ? '<div style="font-size:12px;font-weight:700;color:#047857;" class="tabular-nums">ตรวจกระดาษคำตอบ · ' + savedSheet.correctCount + '/' + savedSheet.totalQuestions + ' ข้อ</div><div style="font-size:11px;color:#64748b;">โดย ' + esc(graderLabel || '-') + '</div>'
              : (directScoreVal !== null
                  ? '<div style="font-size:12px;font-weight:700;color:#0369a1;">กรอกคะแนนปกติ</div><div style="font-size:11px;color:#64748b;">โดย ' + esc(graderLabel || '-') + '</div>'
                  : '<span style="font-size:11.5px;color:#94a3b8;">รอตรวจ / กรอกคะแนน</span>')) +
          '</td>' +
          '<td style="text-align:right;font-weight:800;color:#047857;" class="tabular-nums">' + (scoreVal !== null && !Number.isNaN(scoreVal) ? scoreVal.toFixed(2) : '-') + '</td>' +
          '<td style="text-align:right;white-space:nowrap;">' +
            '<button type="button" class="btn btn-outline btn-xs dharma-omr-print-one" data-reg="' + esc(r.id) + '" style="margin-right:4px;">🖨 พิมพ์กระดาษทีมนี้</button>' +
            '<button type="button" class="btn btn-sky btn-xs dharma-omr-grade" data-reg="' + esc(r.id) + '">📝 ' + (savedSheet ? 'ดูกระดาษ' : 'ตรวจกระดาษ') + '</button>' +
          '</td>' +
        '</tr>';
      }).join('');

      tabBodyHtml =
        '<div class="stack">' +
          '<div class="card stack">' +
            '<div class="row-between" style="flex-wrap:wrap;gap:12px;">' +
              '<div class="row-wrap" style="gap:8px;align-items:center;">' +
                '<span style="font-size:12px;font-weight:700;color:#475569;">ระดับชั้น (ตอบปัญหาธรรมะ):</span>' +
                '<select class="select" style="width:auto;" id="dharmaManageLvlSel">' +
                  dharmaLevels.map(function (lvl) {
                    return '<option value="' + esc(lvl) + '"' + (lvl === resolvedDharmaManageLevel ? ' selected' : '') + '>' + esc(lvl) + '</option>';
                  }).join('') +
                '</select>' +
              '</div>' +
              '<div class="row-wrap" style="gap:8px;align-items:center;">' +
                '<button type="button" class="btn btn-outline btn-sm" id="btnDharmaManageCfg"' + (isDharmaApproved ? ' disabled' : '') + '>⚙ ตั้งค่าและเฉลย (' + dharmaCfg.questionCount + ' ข้อ)</button>' +
                '<div class="dharma-print-wrap" id="dharmaPrintMenuWrap">' +
                  '<button type="button" class="btn btn-outline btn-sm" id="btnDharmaManagePrintToggle" aria-expanded="' + (state.dharmaPrintMenuOpen ? 'true' : 'false') + '">🖨 พิมพ์กระดาษคำตอบ ▾</button>' +
                  (state.dharmaPrintMenuOpen
                    ? '<div class="dharma-print-menu" id="dharmaPrintDropdown">' +
                        '<button type="button" class="dharma-print-menu-item" id="btnDharmaManagePrintLvl">🖨 พิมพ์ทุกทีมในระดับนี้</button>' +
                        '<button type="button" class="dharma-print-menu-item" id="btnDharmaManagePrintAll">🖨 พิมพ์ทุกทีม (ทุกระดับชั้น)</button>' +
                        '<div class="dharma-print-menu-sep"></div>' +
                        '<button type="button" class="dharma-print-menu-item" id="btnDharmaManagePrintBlank">📄 พิมพ์กระดาษคำตอบเปล่า</button>' +
                      '</div>'
                    : '') +
                '</div>' +
                (!isDharmaApproved ? '<button type="button" class="btn btn-primary btn-sm" id="btnDharmaManageScanOmr">📷 สแกนตรวจ OMR</button>' : '') +
              '</div>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;padding-top:12px;border-top:1px solid #f1f5f9;">' +
              '<div><div style="font-size:11px;font-weight:700;color:#64748b;">รูปแบบกระดาษคำตอบ</div><div style="font-size:14px;font-weight:800;color:#0f172a;margin-top:2px;" class="tabular-nums">' + dharmaCfg.questionCount + ' ข้อ · ' + dharmaCfg.pointsPerQuestion + ' คะแนน/ข้อ</div></div>' +
              '<div><div style="font-size:11px;font-weight:700;color:#64748b;">เฉลยคำตอบที่บันทึกแล้ว</div><div style="font-size:14px;font-weight:800;color:#0369a1;margin-top:2px;" class="tabular-nums">' + dharmaKeyCount + ' / ' + dharmaCfg.questionCount + ' ข้อ <span style="font-size:11.5px;font-weight:600;color:#94a3b8;">(' + (dharmaCfg.choiceStyle === 'num' ? '1–4' : 'ก–ง') + ')</span></div></div>' +
              '<div><div style="font-size:11px;font-weight:700;color:#64748b;">ความคืบหน้าตรวจข้อสอบ</div><div style="font-size:14px;font-weight:800;color:#047857;margin-top:2px;" class="tabular-nums">' + gradedLvlCount + ' / ' + activeLvlRegs.length + ' ทีม' + (absentLvlCount > 0 ? ' <span style="font-size:11.5px;color:#be123c;">(ไม่เข้าร่วม ' + absentLvlCount + ')</span>' : '') + '</div></div>' +
              '<div><div style="font-size:11px;font-weight:700;color:#64748b;">สถานะระดับชั้นนี้</div><div style="font-size:14px;font-weight:800;margin-top:2px;color:' + (isDharmaApproved ? '#047857' : '#b45309') + ';">' + (isDharmaApproved ? 'อนุมัติผลแล้ว (ล็อก)' : 'เปิดแก้ไขและตรวจข้อสอบ') + '</div></div>' +
            '</div>' +
          '</div>' +
          '<div class="card stack">' +
            '<div class="row-between" style="flex-wrap:wrap;gap:10px;">' +
              '<div style="font-size:13.5px;font-weight:800;color:#0f172a;">รายชื่อทีมผู้เข้าแข่งขัน — ' + esc(resolvedDharmaManageLevel) + '</div>' +
              (activeLvlRegs.length > 0
                ? '<div class="dharma-seg-filter">' +
                    '<button type="button" class="dharma-seg-btn' + (state.dharmaScoreFilter === 'all' ? ' active' : '') + '" data-dharma-omr-filter="all">ทั้งหมด (' + activeLvlRegs.length + ')</button>' +
                    '<button type="button" class="dharma-seg-btn' + (state.dharmaScoreFilter === 'pending' ? ' active-pending' : '') + '" data-dharma-omr-filter="pending">รอตรวจ (' + Math.max(0, activeLvlRegs.length - gradedLvlCount) + ')</button>' +
                    '<button type="button" class="dharma-seg-btn' + (state.dharmaScoreFilter === 'graded' ? ' active-graded' : '') + '" data-dharma-omr-filter="graded">ตรวจแล้ว (' + gradedLvlCount + ')</button>' +
                  '</div>'
                : '') +
            '</div>' +
            (activeLvlRegs.length === 0
              ? '<div style="padding:28px;text-align:center;color:#94a3b8;font-size:13.5px;">ยังไม่มีทีมผู้เข้าแข่งขันระดับชั้นนี้</div>'
              : (visibleDharmaRegs.length === 0
                  ? '<div style="padding:28px;text-align:center;color:#94a3b8;font-size:13.5px;">ไม่พบทีมในสถานะที่เลือก</div>'
                  : '<div class="table-wrap"><table class="data-table"><thead><tr><th style="text-align:center;width:54px;">ที่</th><th>โรงเรียน / ผู้เข้าแข่งขัน</th><th>สถานะตรวจข้อสอบ</th><th style="text-align:right;">คะแนน</th><th style="text-align:right;">พิมพ์ / ตรวจกระดาษคำตอบ</th></tr></thead><tbody>' + dharmaRowsHtml + '</tbody></table></div>')) +
          '</div>' +
        '</div>';
    } else if (activeTab === 'summary') {
      const allDistinctLevels = [];
      state.competitions.forEach(function (c) {
        (c.levels || []).forEach(function (l) {
          if (allDistinctLevels.indexOf(l) === -1) allDistinctLevels.push(l);
        });
      });
      const q = String(state.regSummarySearch || '').trim().toLowerCase();
      const lvlFilter = state.regSummaryLevelFilter || 'ทั้งหมด';
      const statusFilter = state.regSummaryStatusFilter || 'all';
      const viewMode = state.regSummaryViewMode === 'level' ? 'level' : 'activity';

      function sumMatchesSearch(c, regs) {
        if (!q) return true;
        if (String(c.name || '').toLowerCase().indexOf(q) !== -1 || String(c.type || '').toLowerCase().indexOf(q) !== -1) return true;
        return regs.some(function (r) {
          const sch = getSchool(r.schoolId);
          const schName = String(sch ? sch.name : '').toLowerCase();
          const stuText = (r.students || []).map(function (s) { return s.name || ''; }).join(' ').toLowerCase();
          const coText = (r.coaches || []).map(function (co) { return typeof co === 'string' ? co : (co.name || ''); }).join(' ').toLowerCase();
          return schName.indexOf(q) !== -1 || stuText.indexOf(q) !== -1 || coText.indexOf(q) !== -1 || String(r.level || '').toLowerCase().indexOf(q) !== -1;
        });
      }

      function sumMatchesStatus(teamsCount, checkedInCount, pendingCount, absentCount) {
        if (statusFilter === 'has_pending') return pendingCount > 0;
        if (statusFilter === 'complete') return teamsCount > 0 && pendingCount === 0 && (checkedInCount > 0 || absentCount === teamsCount);
        if (statusFilter === 'empty') return teamsCount === 0;
        return true;
      }

      function computeSumMetrics(c, regs, specificLvl) {
        const teamsCount = regs.length;
        const schMap = {};
        let studentCount = 0;
        let coachCount = 0;
        let checkedInCount = 0;
        let pendingCount = 0;
        let absentCount = 0;
        regs.forEach(function (r) {
          schMap[r.schoolId] = true;
          const validStudents = (r.students || []).filter(function (s) { return String(s.name || '').trim() !== ''; }).length;
          studentCount += validStudents || (r.students || []).length;
          coachCount += (r.coaches || []).filter(function (co) { return String(typeof co === 'string' ? co : (co.name || '')).trim() !== ''; }).length;
          if (state.absentRegs[r.id]) {
            absentCount += 1;
          } else if (isRegCheckedIn(r.id)) {
            checkedInCount += 1;
          } else {
            pendingCount += 1;
          }
        });
        const schoolCount = Object.keys(schMap).length;
        const activeTeams = Math.max(0, teamsCount - absentCount);
        const checkedInPct = activeTeams > 0 ? Math.round((checkedInCount / activeTeams) * 100) : 0;
        const judgeCount = state.judges.filter(function (j) {
          if (j.competitionId !== c.id) return false;
          if (specificLvl) return String(j.level || '').trim() === specificLvl.trim();
          return lvlFilter === 'ทั้งหมด' || String(j.level || '').trim() === lvlFilter.trim();
        }).length;
        return {
          teamsCount: teamsCount,
          schoolCount: schoolCount,
          studentCount: studentCount,
          coachCount: coachCount,
          checkedInCount: checkedInCount,
          pendingCount: pendingCount,
          absentCount: absentCount,
          checkedInPct: checkedInPct,
          judgeCount: judgeCount,
        };
      }

      const activityRows = [];
      state.competitions.forEach(function (c, idx) {
        if (lvlFilter !== 'ทั้งหมด' && (c.levels || []).indexOf(lvlFilter) === -1) return;
        const cRegs = state.registrations.filter(function (r) {
          return r.competitionId === c.id && (lvlFilter === 'ทั้งหมด' || r.level === lvlFilter);
        });
        if (!sumMatchesSearch(c, cRegs)) return;
        const m = computeSumMetrics(c, cRegs, null);
        if (!sumMatchesStatus(m.teamsCount, m.checkedInCount, m.pendingCount, m.absentCount)) return;
        activityRows.push(Object.assign({ index: idx + 1, comp: c, regs: cRegs }, m));
      });

      const levelRows = [];
      state.competitions.forEach(function (c, idx) {
        const targetLvls = lvlFilter === 'ทั้งหมด' ? (c.levels || []) : (c.levels || []).filter(function (l) { return l === lvlFilter; });
        targetLvls.forEach(function (lvl) {
          const lRegs = state.registrations.filter(function (r) { return r.competitionId === c.id && r.level === lvl; });
          if (!sumMatchesSearch(c, lRegs)) return;
          const m = computeSumMetrics(c, lRegs, lvl);
          if (!sumMatchesStatus(m.teamsCount, m.checkedInCount, m.pendingCount, m.absentCount)) return;
          const sched = state.schedules[c.id + '__' + lvl] || null;
          levelRows.push(Object.assign({ index: idx + 1, comp: c, level: lvl, sched: sched, regs: lRegs }, m));
        });
      });

      const activeRows = viewMode === 'activity' ? activityRows : levelRows;
      summaryExportRows = activeRows;

      const overallFilteredRegs = state.registrations.filter(function (r) { return lvlFilter === 'ทั้งหมด' || r.level === lvlFilter; });
      const overallSchoolMap = {};
      overallFilteredRegs.forEach(function (r) { overallSchoolMap[r.schoolId] = true; });
      const overallDistinctSchools = Object.keys(overallSchoolMap).length;

      const totals = { teamsCount: 0, studentCount: 0, coachCount: 0, checkedInCount: 0, pendingCount: 0, absentCount: 0, judgeCount: 0 };
      activeRows.forEach(function (row) {
        totals.teamsCount += row.teamsCount;
        totals.studentCount += row.studentCount;
        totals.coachCount += row.coachCount;
        totals.checkedInCount += row.checkedInCount;
        totals.pendingCount += row.pendingCount;
        totals.absentCount += row.absentCount;
        totals.judgeCount += row.judgeCount;
      });
      const overallActiveTeams = Math.max(0, totals.teamsCount - totals.absentCount);
      const overallCheckedInPct = overallActiveTeams > 0 ? Math.round((totals.checkedInCount / overallActiveTeams) * 100) : 0;

      const rowsHtml = activeRows.length === 0
        ? '<tr><td colspan="' + (viewMode === 'level' ? 11 : 10) + '" style="text-align:center;padding:28px;color:#94a3b8;">ไม่พบรายการกิจกรรมที่ตรงกับเงื่อนไขการค้นหา</td></tr>'
        : activeRows.map(function (row, rIdx) {
            const rowLvlKey = viewMode === 'level' ? row.level : 'ทั้งหมด';
            return '<tr>' +
              '<td style="text-align:center;font-weight:700;">' + (viewMode === 'activity' ? row.index : (rIdx + 1)) + '</td>' +
              '<td><strong>' + esc(row.comp.name) + '</strong><div style="font-size:11.5px;color:#64748b;">' + esc(row.comp.type) + (viewMode === 'activity' ? (' · ' + row.comp.levels.length + ' ระดับชั้น') : '') + '</div></td>' +
              (viewMode === 'level' ? ('<td><strong>' + esc(row.level) + '</strong>' + (row.sched ? '<div style="font-size:11px;color:#64748b;">' + esc(row.sched.timeRange || '') + ' · ' + esc(row.sched.venue || '') + '</div>' : '') + '</td>') : '') +
              '<td style="text-align:right;font-weight:600;">' + row.schoolCount + '</td>' +
              '<td style="text-align:right;font-weight:800;">' + row.teamsCount + '</td>' +
              '<td style="text-align:right;color:#475569;">' + row.studentCount + ' / ' + row.coachCount + '</td>' +
              '<td style="text-align:right;">' +
                '<div style="font-weight:700;color:#047857;">' + row.checkedInCount + ' <span style="font-size:11px;color:#64748b;font-weight:500;">(' + row.checkedInPct + '%)</span></div>' +
                '<div class="reg-sum-progress-track"><div class="reg-sum-progress-fill" style="width:' + Math.min(100, row.checkedInPct) + '%;"></div></div>' +
              '</td>' +
              '<td style="text-align:right;font-weight:700;color:' + (row.pendingCount > 0 ? '#b45309' : '#94a3b8') + ';">' + row.pendingCount + '</td>' +
              '<td style="text-align:right;font-weight:700;color:' + (row.absentCount > 0 ? '#be123c' : '#94a3b8') + ';">' + row.absentCount + '</td>' +
              '<td style="text-align:right;font-weight:600;">' + row.judgeCount + '</td>' +
              '<td style="text-align:right;white-space:nowrap;">' +
                '<button type="button" class="btn btn-xs btn-sky reg-sum-inspect" data-comp="' + esc(row.comp.id) + '" data-lvl="' + esc(rowLvlKey) + '">👁 ดูรายชื่อ</button> ' +
                '<button type="button" class="btn btn-xs btn-outline reg-sum-go-sheets" data-comp="' + esc(row.comp.id) + '" data-lvl="' + esc(viewMode === 'level' ? row.level : lvlFilter) + '">📄 ใบลงทะเบียน</button>' +
              '</td>' +
            '</tr>';
          }).join('');

      const tfootHtml = activeRows.length > 0
        ? '<tfoot><tr style="background:#f1f5f9;font-weight:800;border-top:2px solid #cbd5e1;">' +
            '<td colspan="' + (viewMode === 'level' ? 3 : 2) + '" style="text-align:center;">รวมทั้งหมด (' + activeRows.length + ' รายการ)</td>' +
            '<td style="text-align:right;">' + overallDistinctSchools + '</td>' +
            '<td style="text-align:right;">' + totals.teamsCount + '</td>' +
            '<td style="text-align:right;">' + totals.studentCount + ' / ' + totals.coachCount + '</td>' +
            '<td style="text-align:right;color:#047857;">' + totals.checkedInCount + ' (' + overallCheckedInPct + '%)</td>' +
            '<td style="text-align:right;color:#b45309;">' + totals.pendingCount + '</td>' +
            '<td style="text-align:right;color:#be123c;">' + totals.absentCount + '</td>' +
            '<td style="text-align:right;">' + totals.judgeCount + '</td>' +
            '<td style="text-align:right;font-size:11.5px;color:#64748b;">ภาพรวมทั้งงาน</td>' +
          '</tr></tfoot>'
        : '';

      tabBodyHtml =
        '<div class="grid-5 tabular-nums">' +
          '<div class="kpi-card"><div style="font-size:12px;color:#64748b;font-weight:700;">กิจกรรมที่แสดง</div><div class="kpi-val">' + activityRows.length + ' <span style="font-size:13px;font-weight:600;color:#64748b;">/ ' + state.competitions.length + '</span></div><div style="font-size:11.5px;color:#64748b;">' + levelRows.length + ' รายการระดับชั้น</div></div>' +
          '<div class="kpi-card"><div style="font-size:12px;color:#64748b;font-weight:700;">ทีมสมัครทั้งหมด</div><div class="kpi-val">' + totals.teamsCount + ' ทีม</div><div style="font-size:11.5px;color:#64748b;">จาก ' + overallDistinctSchools + ' โรงเรียน</div></div>' +
          '<div class="kpi-card" style="border-color:#a7f3d0;"><div style="font-size:12px;color:#047857;font-weight:700;">ลงทะเบียนหน้างานแล้ว</div><div class="kpi-val" style="color:#047857;">' + totals.checkedInCount + ' <span style="font-size:13px;font-weight:600;">(' + overallCheckedInPct + '%)</span></div><div style="font-size:11.5px;color:#64748b;">นักเรียน ' + totals.studentCount + ' · ครู ' + totals.coachCount + ' คน</div></div>' +
          '<div class="kpi-card" style="border-color:#fde68a;"><div style="font-size:12px;color:#b45309;font-weight:700;">รอลงทะเบียนหน้างาน</div><div class="kpi-val" style="color:#b45309;">' + totals.pendingCount + ' ทีม</div><div style="font-size:11.5px;color:#64748b;">พร้อมให้ฝ่ายทะเบียนเช็กชื่อ</div></div>' +
          '<div class="kpi-card" style="border-color:#fecdd3;"><div style="font-size:12px;color:#be123c;font-weight:700;">ไม่เข้าร่วมแข่งขัน</div><div class="kpi-val" style="color:#be123c;">' + totals.absentCount + ' ทีม</div><div style="font-size:11.5px;color:#64748b;">กรรมการที่แต่งตั้ง ' + totals.judgeCount + ' ท่าน</div></div>' +
        '</div>' +
        '<div class="card stack">' +
          '<div class="row-between">' +
            '<div><h3 style="margin:0;">📊 สรุปภาพรวมการลงทะเบียนทั้งหมดแยกตามกิจกรรม</h3><p style="margin:4px 0 0;font-size:12.5px;color:#64748b;">ตรวจสอบยอดโรงเรียนที่สมัคร จำนวนผู้เข้าแข่งขัน ครูผู้ฝึกสอน และความคืบหน้าการลงทะเบียนหน้างานของทุกกิจกรรม</p></div>' +
            '<div class="row-wrap">' +
              '<div class="tabs" style="padding:4px;">' +
                '<button type="button" class="tab-btn ' + (viewMode === 'activity' ? 'active-sky' : '') + '" id="regSumViewAct" style="padding:6px 12px;font-size:12px;">ภาพรวมรายกิจกรรม</button>' +
                '<button type="button" class="tab-btn ' + (viewMode === 'level' ? 'active-sky' : '') + '" id="regSumViewLvl" style="padding:6px 12px;font-size:12px;">แยกตามระดับชั้นทุกกิจกรรม</button>' +
              '</div>' +
              '<button type="button" class="btn btn-outline btn-sm" id="btnExportRegSumCsv">⬇ ส่งออก Excel (CSV)</button>' +
            '</div>' +
          '</div>' +
          '<div class="grid-3">' +
            '<div><label class="field-label">กรองตามระดับชั้น</label><select class="select" id="regSumLevelSel"><option value="ทั้งหมด">ทุกระดับชั้น</option>' + allDistinctLevels.map(function (l) { return '<option value="' + esc(l) + '"' + (lvlFilter === l ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select></div>' +
            '<div><label class="field-label">สถานะการลงทะเบียนหน้างาน</label><select class="select" id="regSumStatusSel">' +
              '<option value="all"' + (statusFilter === 'all' ? ' selected' : '') + '>ทุกสถานะ</option>' +
              '<option value="has_pending"' + (statusFilter === 'has_pending' ? ' selected' : '') + '>มีทีมรอลงทะเบียนหน้างาน</option>' +
              '<option value="complete"' + (statusFilter === 'complete' ? ' selected' : '') + '>ลงทะเบียนหน้างานครบแล้ว</option>' +
              '<option value="empty"' + (statusFilter === 'empty' ? ' selected' : '') + '>ยังไม่มีผู้สมัครแข่งขัน</option>' +
            '</select></div>' +
            '<div><label class="field-label">ค้นหากิจกรรม / โรงเรียน / ผู้เข้าแข่งขัน</label><input type="text" class="input" id="regSumSearchInp" value="' + esc(state.regSummarySearch) + '" placeholder="พิมพ์ชื่อกิจกรรม, โรงเรียน, หรือนักเรียน..." /></div>' +
          '</div>' +
          '<div class="table-wrap"><table class="data-table tabular-nums"><thead><tr>' +
            '<th style="text-align:center;">ที่</th>' +
            '<th>กิจกรรมการแข่งขัน</th>' +
            (viewMode === 'level' ? '<th>ระดับชั้น</th>' : '') +
            '<th style="text-align:right;">โรงเรียน</th>' +
            '<th style="text-align:right;">สมัครทั้งหมด</th>' +
            '<th style="text-align:right;">นักเรียน / ครู</th>' +
            '<th style="text-align:right;">ลงทะเบียนแล้ว</th>' +
            '<th style="text-align:right;">รอลงทะเบียน</th>' +
            '<th style="text-align:right;">ไม่เข้าร่วม</th>' +
            '<th style="text-align:right;">กรรมการ</th>' +
            '<th style="text-align:right;">ตรวจสอบ</th>' +
          '</tr></thead><tbody>' + rowsHtml + '</tbody>' + tfootHtml + '</table></div>' +
        '</div>';
    } else if (activeTab === 'cert-registry') {
      const cfg = mergeClientCertConfig(state.certNumberConfig);
      if (!state.certConfigDraft) state.certConfigDraft = mergeClientCertConfig(cfg);
      const draft = state.certConfigDraft;
      const rankedLookup = buildRankedEntryLookup();
      const activeRegistrations = state.registrations.filter(function (r) {
        return isRegCheckedIn(r.id);
      });
      const pendingCheckinRegCount = state.registrations.filter(function (r) {
        return !state.absentRegs[r.id] && !isRegCheckedIn(r.id);
      }).length;

      const allRegistryEntries = [];
      let stSeq = Math.max(0, (Number(cfg.startSeq.student) || 1) - 1);
      let coSeq = Math.max(0, (Number(cfg.startSeq.coach) || 1) - 1);
      let drSeq = Math.max(0, (Number(cfg.startSeq.director) || 1) - 1);
      let scSeq = Math.max(0, (Number(cfg.startSeq.school) || 1) - 1);
      const seenSch = {};

      activeRegistrations.forEach(function (r) {
        const sch = getSchool(r.schoolId);
        const compObj = getComp(r.competitionId);
        const activityText = compObj ? compObj.name : '';
        const isUnl = r.competitionId === 'comp-10' || r.level === 'ไม่จำกัดระดับ';
        const levelText = !isUnl && r.level ? ('ระดับ' + r.level) : '';
        const rankedEntry = rankedLookup[r.id];
        const meta = state.evalMeta[r.competitionId + '__' + r.level] || { approved: false };
        const hasApprovedScore = Boolean(meta.approved && rankedEntry && rankedEntry.hasScore);
        const medal = P.getMedalTier(rankedEntry ? rankedEntry.score : 0, hasApprovedScore);
        const hasMedal = hasApprovedScore && (medal.label === 'เหรียญทอง' || medal.label === 'เหรียญเงิน' || medal.label === 'เหรียญทองแดง');
        const rankNum = hasApprovedScore && rankedEntry ? (rankedEntry.rankNum || 0) : 0;
        const rankAwardText = (rankNum >= 1 && rankNum <= 5) ? getRankAwardLabel(rankNum, false, true) : '';
        const awardPrefix = hasMedal ? ('ได้รับรางวัลระดับ' + medal.label + (rankAwardText ? ' ' + rankAwardText : '')) : 'ได้เข้าร่วม';
        const line3Award = (awardPrefix + ' การแข่งขัน' + activityText + (levelText ? ' ' + levelText : '')).trim();

        (r.students || []).forEach(function (st, sIdx) {
          stSeq += 1;
          const registryKey = 'student::' + r.id + '::' + sIdx;
          const autoCertNumber = P.formatCertNumber(cfg.codes.student || 'ผข', stSeq, cfg);
          const overrideNum = cfg.overrides && cfg.overrides[registryKey];
          allRegistryEntries.push({
            registryKey: registryKey,
            certNumber: overrideNum || autoCertNumber,
            autoCertNumber: autoCertNumber,
            isOverridden: Boolean(overrideNum),
            certType: 'student',
            recipientTypeLabel: 'ผู้เข้าแข่งขัน',
            recipientName: st.name,
            schoolId: sch ? sch.id : '',
            schoolName: sch ? sch.name : '',
            competitionId: r.competitionId,
            roleLabel: 'ผู้เข้าแข่งขัน',
            activityName: activityText,
            levelName: levelText,
            fitSingleLine: true,
            line1Name: st.name,
            line2Position: sch ? sch.name : '',
            line3Activity: line3Award,
          });
        });

        (r.coaches || []).forEach(function (co, cIdx) {
          coSeq += 1;
          const coName = typeof co === 'string' ? co : (co.name || '');
          const schoolText = sch ? sch.name : '';
          const registryKey = 'coach::' + r.id + '::' + cIdx;
          const autoCertNumber = P.formatCertNumber(cfg.codes.coach || 'คฝ', coSeq, cfg);
          const overrideNum = cfg.overrides && cfg.overrides[registryKey];
          allRegistryEntries.push({
            registryKey: registryKey,
            certNumber: overrideNum || autoCertNumber,
            autoCertNumber: autoCertNumber,
            isOverridden: Boolean(overrideNum),
            certType: 'coach',
            recipientTypeLabel: 'ครูผู้ฝึกสอน',
            recipientName: coName,
            schoolId: sch ? sch.id : '',
            schoolName: schoolText,
            competitionId: r.competitionId,
            roleLabel: 'ครูผู้ฝึกสอน',
            activityName: activityText,
            levelName: levelText,
            fitSingleLine: true,
            line1Name: coName,
            line2Position: (schoolText ? schoolText + '   ครูผู้ฝึกสอนนักเรียน' : 'ครูผู้ฝึกสอนนักเรียน'),
            line3Activity: line3Award,
          });
        });

        if (sch && !seenSch[sch.id]) {
          seenSch[sch.id] = true;
          drSeq += 1;
          const drKey = 'director::' + sch.id;
          const drAuto = P.formatCertNumber(cfg.codes.director || 'ผอ', drSeq, cfg);
          const drOverride = cfg.overrides && cfg.overrides[drKey];
          allRegistryEntries.push({
            registryKey: drKey,
            certNumber: drOverride || drAuto,
            autoCertNumber: drAuto,
            isOverridden: Boolean(drOverride),
            certType: 'director',
            recipientTypeLabel: 'ผู้อำนวยการโรงเรียน',
            recipientName: sch.director,
            schoolId: sch.id,
            schoolName: sch.name,
            competitionId: '',
            roleLabel: 'ผู้อำนวยการโรงเรียน',
            activityName: '',
            levelName: '',
            fitSingleLine: false,
            line1Name: sch.director,
            line2Position: 'ผู้อำนวยการ' + sch.name,
            line3Activity: 'ได้สนับสนุน ส่งเสริม  ครู บุคลากรทางการศึกษา และนักเรียนเข้าร่วมกิจกรรม',
          });

          scSeq += 1;
          const scKey = 'school::' + sch.id;
          const scAuto = P.formatCertNumber(cfg.codes.school || 'รร', scSeq, cfg);
          const scOverride = cfg.overrides && cfg.overrides[scKey];
          allRegistryEntries.push({
            registryKey: scKey,
            certNumber: scOverride || scAuto,
            autoCertNumber: scAuto,
            isOverridden: Boolean(scOverride),
            certType: 'school',
            recipientTypeLabel: 'โรงเรียน',
            recipientName: sch.name,
            schoolId: sch.id,
            schoolName: sch.name,
            competitionId: '',
            roleLabel: 'โรงเรียน',
            activityName: '',
            levelName: '',
            fitSingleLine: false,
            centerTopCm: 7.8,
            line1Name: sch.name,
            line2Position: '',
            line3Activity: 'ได้สนับสนุน ส่งเสริม  ครู บุคลากรทางการศึกษา และนักเรียนเข้าร่วมกิจกรรม',
          });
        }
      });

      const jdgStart = Math.max(1, Number(cfg.startSeq.judge) || 1);
      state.judges.forEach(function (jdg, idx) {
        const seqNum = jdgStart + idx;
        const registryKey = 'judge::' + jdg.id;
        const autoCertNumber = P.formatCertNumber(cfg.codes.judge || 'กต', seqNum, cfg);
        const overrideNum = cfg.overrides && cfg.overrides[registryKey];
        const compObj = getComp(jdg.competitionId);
        const actText = getJudgePanelCompLabel(jdg.competitionId, compObj ? compObj.name : '');
        const posText = jdg.position || 'กรรมการตัดสิน';
        const isUnl = jdg.competitionId === 'comp-10' || jdg.level === 'ไม่จำกัดระดับ';
        const lvlText = !isUnl && jdg.level ? ('ระดับ' + jdg.level) : '';
        allRegistryEntries.push({
          registryKey: registryKey,
          certNumber: overrideNum || autoCertNumber,
          autoCertNumber: autoCertNumber,
          isOverridden: Boolean(overrideNum),
          certType: 'judge',
          recipientTypeLabel: 'กรรมการตัดสิน',
          recipientName: jdg.name,
          schoolId: '',
          schoolName: '',
          competitionId: jdg.competitionId,
          roleLabel: posText,
          activityName: actText,
          levelName: lvlText,
          fitSingleLine: true,
          line1Name: jdg.name,
          line2Position: (isUnl ? ('เป็น' + posText) : (actText ? ('เป็น' + posText + '  การแข่งขัน' + actText) : ('เป็น' + posText))).trim(),
          line3Activity: isUnl ? (actText ? ('การแข่งขัน' + actText) : '') : lvlText,
        });
      });

      const orgListReg = Array.isArray(state.organizingCommittee) ? state.organizingCommittee : [];
      const orgStartSeqReg = Math.max(1, Number((cfg.startSeq && cfg.startSeq.organizer) || 1));
      const orgCodeReg = (cfg.codes && cfg.codes.organizer) || 'กจ';
      orgListReg.forEach(function (mem, idx) {
        const seqNum = orgStartSeqReg + idx;
        const registryKey = 'organizer::' + mem.id;
        const autoCertNumber = formatCertNumber(orgCodeReg, seqNum, cfg);
        const overrideNum = cfg.overrides && cfg.overrides[registryKey];
        const posText = mem.position || 'กรรมการจัดงาน';
        const dutyText = mem.duty ? ('ฝ่าย' + String(mem.duty).replace(/^ฝ่าย/, '')) : '';
        allRegistryEntries.push({
          registryKey: registryKey,
          certNumber: overrideNum || autoCertNumber,
          autoCertNumber: autoCertNumber,
          isOverridden: Boolean(overrideNum),
          certType: 'organizer',
          recipientTypeLabel: 'กรรมการจัดงาน',
          recipientName: mem.name,
          schoolId: '',
          schoolName: mem.organization || '',
          competitionId: '',
          roleLabel: posText,
          activityName: dutyText || 'งานโครงการสัปดาห์ส่งเสริมวันสำคัญทางพระพุทธศาสนา วันมาฆบูชา ครั้งที่ 14',
          levelName: '',
          fitSingleLine: true,
          line1Name: mem.name,
          line2Position: mem.organization ? mem.organization : (dutyText ? ('เป็น' + posText + '  ' + dutyText) : ('เป็น' + posText)),
          line3Activity: mem.organization ? (dutyText ? ('เป็น' + posText + '  ' + dutyText) : ('เป็น' + posText)) : 'งานโครงการสัปดาห์ส่งเสริมวันสำคัญทางพระพุทธศาสนา วันมาฆบูชา ครั้งที่ 14',
        });
      });

      const certCats = [
        { key: 'student', label: 'ผู้เข้าแข่งขัน', color: '#1e3a8a', bg: '#eff6ff', border: '#bfdbfe' },
        { key: 'coach', label: 'ครูผู้ฝึกสอน', color: '#1e293b', bg: '#f1f5f9', border: '#cbd5e1' },
        { key: 'director', label: 'ผู้อำนวยการ', color: '#581c87', bg: '#faf5ff', border: '#e9d5ff' },
        { key: 'school', label: 'โรงเรียน', color: '#78350f', bg: '#fffbeb', border: '#fde68a' },
        { key: 'judge', label: 'กรรมการตัดสิน', color: '#881337', bg: '#fff1f2', border: '#fecdd3' },
        { key: 'organizer', label: 'กรรมการจัดงาน', color: '#115e59', bg: '#f0fdfa', border: '#99f6e4' },
      ];

      const catStats = certCats.map(function (cm) {
        const list = allRegistryEntries.filter(function (it) { return it.certType === cm.key; });
        return Object.assign({ count: list.length }, cm);
      });

      const searchLower = String(state.certRegistrySearch || '').trim().toLowerCase();
      const filteredEntries = allRegistryEntries.filter(function (it) {
        if (state.certRegistryTypeFilter !== 'all' && it.certType !== state.certRegistryTypeFilter) return false;
        if (state.certRegistrySchoolFilter !== 'all' && it.schoolId !== state.certRegistrySchoolFilter) return false;
        if (state.certRegistryCompFilter !== 'all' && it.competitionId !== state.certRegistryCompFilter) return false;
        if (searchLower) {
          const hay = [it.certNumber, it.recipientName, it.schoolName, it.roleLabel, it.activityName, it.levelName, it.line3Activity].join(' ').toLowerCase();
          if (hay.indexOf(searchLower) === -1) return false;
        }
        return true;
      });

      const kpiHtml = '<div class="grid-5 tabular-nums">' +
        catStats.map(function (st) {
          const isAct = state.certRegistryTypeFilter === st.key;
          const endSeq = st.count > 0 ? (cfg.startSeq[st.key] + st.count - 1) : cfg.startSeq[st.key];
          return '<button type="button" class="kpi-card cert-cat-filter" data-cat="' + esc(st.key) + '" style="text-align:left;cursor:pointer;border-color:' + (isAct ? '#f59e0b' : st.border) + ';' + (isAct ? 'box-shadow:0 0 0 2px rgba(245,158,11,0.35);' : '') + '">' +
            '<div class="row-between"><span style="font-size:12px;font-weight:700;color:' + st.color + ';">' + esc(st.label) + '</span><span style="font-size:11px;font-weight:800;padding:1px 6px;border-radius:4px;background:' + st.bg + ';color:' + st.color + ';border:1px solid ' + st.border + ';">' + esc(cfg.codes[st.key]) + '</span></div>' +
            '<div class="kpi-val" style="color:' + st.color + ';">' + st.count + ' <span style="font-size:12px;color:#64748b;">ฉบับ</span></div>' +
            '<div style="font-size:11px;color:#64748b;">' + (st.count > 0 ? ('เริ่ม ' + esc(cfg.codes[st.key]) + '.' + String(cfg.startSeq[st.key]).padStart(cfg.digits, '0') + ' · ถึง ' + String(endSeq).padStart(cfg.digits, '0')) : ('เริ่ม ' + esc(cfg.codes[st.key]) + '.' + String(cfg.startSeq[st.key]).padStart(cfg.digits, '0') + ' (ยังไม่มีรายการ)')) + '</div>' +
          '</button>';
        }).join('') +
      '</div>';

      const pendingNoteHtml = pendingCheckinRegCount > 0
        ? '<div class="card" style="background:#fffbeb;border-color:#fde68a;color:#92400e;font-size:13px;">⚠ มีทีมที่สมัครไว้อีก <strong>' + pendingCheckinRegCount + '</strong> ทีมที่ยังไม่ได้ลงทะเบียนรายงานตัวหน้างาน (ระบบจะรันเลขที่เกียรติบัตรเฉพาะทีมที่รายงานตัวแล้ว เพื่อไม่ให้เกิดเลขเว้นว่าง)</div>'
        : '';

      const catCfgInputsHtml = '<div class="grid-5">' +
        certCats.map(function (cm) {
          const codeVal = draft.codes[cm.key] || '';
          const startVal = draft.startSeq[cm.key] || 1;
          const ex = P.formatCertNumber(codeVal || cm.key, startVal, draft);
          return '<div style="border:1px solid #e2e8f0;background:#f8fafc;border-radius:12px;padding:10px;">' +
            '<div style="font-size:12px;font-weight:800;color:' + cm.color + ';margin-bottom:6px;">' + esc(cm.label) + '</div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">' +
              '<div><label style="font-size:10.5px;color:#64748b;display:block;">รหัส</label><input type="text" class="input cert-cfg-code" data-cat="' + esc(cm.key) + '" value="' + esc(codeVal) + '" style="padding:5px 8px;font-size:12px;font-weight:700;" /></div>' +
              '<div><label style="font-size:10.5px;color:#64748b;display:block;">เริ่มที่</label><input type="number" min="1" max="999999" class="input cert-cfg-start" data-cat="' + esc(cm.key) + '" value="' + esc(startVal) + '" style="padding:5px 8px;font-size:12px;font-weight:700;" /></div>' +
            '</div>' +
            '<div class="cert-cfg-preview" data-cat="' + esc(cm.key) + '" style="font-size:10.5px;color:#64748b;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(ex) + '</div>' +
          '</div>';
        }).join('') +
      '</div>';

      const regRowsHtml = filteredEntries.length === 0
        ? '<tr><td colspan="7" style="text-align:center;padding:28px;color:#94a3b8;">ไม่พบข้อมูลในทะเบียนเลขที่เกียรติบัตรตามเงื่อนไขที่เลือก</td></tr>'
        : filteredEntries.map(function (it, idx) {
            const cm = certCats.find(function (m) { return m.key === it.certType; }) || certCats[0];
            return '<tr>' +
              '<td style="text-align:center;color:#64748b;font-weight:600;">' + (idx + 1) + '</td>' +
              '<td style="white-space:nowrap;">' +
                '<span style="font-size:12px;font-weight:400;color:#0f172a;">' + esc(it.certNumber) + '</span>' + (it.isOverridden ? ' <span class="badge badge-amber">กำหนดเอง</span>' : '') +
              '</td>' +
              '<td style="white-space:nowrap;"><span style="display:inline-block;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:700;background:' + cm.bg + ';color:' + cm.color + ';border:1px solid ' + cm.border + ';">' + esc(it.recipientTypeLabel) + '</span></td>' +
              '<td><strong>' + esc(it.recipientName) + '</strong></td>' +
              '<td>' + esc(it.certType === 'judge' ? it.roleLabel : (it.schoolName || '-')) + '</td>' +
              '<td>' + esc(it.activityName ? (it.activityName + (it.levelName ? (' (' + it.levelName + ')') : '')) : it.line3Activity) + '</td>' +
              '<td style="text-align:right;white-space:nowrap;">' +
                '<button type="button" class="btn btn-sky btn-xs cert-ov-edit" data-key="' + esc(it.registryKey) + '">✏ แก้ไขเลข</button> ' +
                (it.isOverridden ? '<button type="button" class="btn btn-outline btn-xs cert-ov-reset" data-key="' + esc(it.registryKey) + '">↺ อัตโนมัติ</button> ' : '') +
                '<button type="button" class="btn btn-amber btn-xs cert-reg-print-one" data-rkey="' + esc(it.registryKey) + '">🖨 พิมพ์ใบ</button>' +
              '</td>' +
            '</tr>';
          }).join('');

      tabBodyHtml =
        kpiHtml +
        pendingNoteHtml +
        '<form id="certConfigForm" class="card stack">' +
          '<div class="row-between">' +
            '<div><h3 style="margin:0;">⚙ ตั้งค่ารูปแบบเลขที่เกียรติบัตร (รันลำดับแยกตามประเภท)</h3><p style="margin:4px 0 0;font-size:12px;color:#64748b;">กำหนดคำนำหน้า ปี พ.ศ. รหัสย่อ และเลขลำดับเริ่มต้นของแต่ละประเภทได้จากที่นี่ มีผลทันทีทั้งทะเบียนคุมและหน้าพิมพ์เกียรติบัตร</p></div>' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-outline btn-sm" id="btnResetCertConfig">↺ คืนค่ามาตรฐาน</button>' +
              '<button type="submit" class="btn btn-amber btn-sm">✓ บันทึกการตั้งค่า</button>' +
            '</div>' +
          '</div>' +
          '<div class="grid-3">' +
            '<div><label class="field-label">คำนำหน้าเลขหนังสือ</label><input type="text" class="input" id="certCfgPrefix" value="' + esc(draft.prefix) + '" /></div>' +
            '<div><label class="field-label">ปี พ.ศ.</label><input type="text" class="input" id="certCfgYear" value="' + esc(draft.year) + '" /></div>' +
            '<div><label class="field-label">จำนวนหลักของเลขลำดับ</label><select class="select" id="certCfgDigits">' +
              '<option value="2"' + (draft.digits === 2 ? ' selected' : '') + '>2 หลัก (01)</option>' +
              '<option value="3"' + (draft.digits === 3 ? ' selected' : '') + '>3 หลัก (001)</option>' +
              '<option value="4"' + (draft.digits === 4 ? ' selected' : '') + '>4 หลัก (0001)</option>' +
              '<option value="5"' + (draft.digits === 5 ? ' selected' : '') + '>5 หลัก (00001)</option>' +
            '</select></div>' +
          '</div>' +
          catCfgInputsHtml +
        '</form>' +
        '<div class="card stack">' +
          '<div class="row-between">' +
            '<div><h3 style="margin:0;">🏅 ทะเบียนคุมเลขที่เกียรติบัตรทั้งหมด (' + filteredEntries.length + ' / ' + allRegistryEntries.length + ' ฉบับ)</h3></div>' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-amber btn-sm" id="btnPrintCertRegistry">🖨 พิมพ์รายงานทะเบียนคุม (A4)</button>' +
              '<button type="button" class="btn btn-outline btn-sm" id="btnExportCertRegistryCsv">⬇ ส่งออก CSV (Excel)</button>' +
            '</div>' +
          '</div>' +
          '<div class="grid-4">' +
            '<div><label class="field-label">ประเภทเกียรติบัตร</label><select class="select" id="certRegTypeSel"><option value="all">ทุกประเภท (' + allRegistryEntries.length + ')</option>' +
              catStats.map(function (st) { return '<option value="' + esc(st.key) + '"' + (state.certRegistryTypeFilter === st.key ? ' selected' : '') + '>' + esc(st.label) + ' (' + st.count + ')</option>'; }).join('') +
            '</select></div>' +
            '<div><label class="field-label">กรองตามโรงเรียน</label><select class="select" id="certRegSchSel"><option value="all">ทุกโรงเรียน</option>' +
              state.schools.map(function (s) { return '<option value="' + esc(s.id) + '"' + (state.certRegistrySchoolFilter === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') +
            '</select></div>' +
            '<div><label class="field-label">กรองตามกิจกรรม</label><select class="select" id="certRegCompSel"><option value="all">ทุกกิจกรรม</option>' +
              state.competitions.map(function (c) { return '<option value="' + esc(c.id) + '"' + (state.certRegistryCompFilter === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') +
            '</select></div>' +
            '<div><label class="field-label">ค้นหาเลขที่ / ชื่อ / โรงเรียน</label><input type="text" class="input" id="certRegSearchInp" value="' + esc(state.certRegistrySearch) + '" placeholder="พิมพ์เลขที่ หรือชื่อผู้รับ..." /></div>' +
          '</div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th style="text-align:center;">ลำดับ</th><th>เลขที่เกียรติบัตร</th><th>ประเภท</th><th>ชื่อผู้ได้รับเกียรติบัตร</th><th>โรงเรียน / ตำแหน่ง</th><th>กิจกรรม / รายละเอียด</th><th style="text-align:right;">จัดการ</th></tr></thead><tbody>' + regRowsHtml + '</tbody></table></div>' +
        '</div>';

      state._certRegFiltered = filteredEntries;
    } else {
      tabBodyHtml =
        '<div class="card stack">' +
          '<div class="row-between">' +
            '<select class="select" style="width:auto;" id="admCritComp">' + state.competitions.map(function (c) { return '<option value="' + esc(c.id) + '"' + (comp.id === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select>' +
            '<button type="button" class="btn btn-outline btn-sm" id="btnResetCrit">↺ คืนค่ามาตรฐาน</button>' +
          '</div>' +
          '<form id="addCritForm" class="row-wrap">' +
            '<input type="text" class="input" style="flex:1;" id="newCritLabel" value="" placeholder="หัวข้อเกณฑ์การให้คะแนน..." required />' +
            '<input type="number" class="input" style="width:120px;" id="newCritMax" value="10" min="1" max="100" required />' +
            '<button type="submit" class="btn btn-primary">+ เพิ่มเกณฑ์</button>' +
          '</form>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>หัวข้อเกณฑ์</th><th style="text-align:center;">คะแนนเต็ม</th><th>จัดการ</th></tr></thead><tbody>' + (critRows || '<tr><td colspan="3" style="text-align:center;padding:18px;">ไม่มีเกณฑ์ย่อย</td></tr>') + '</tbody></table></div>' +
        '</div>';
    }
    if (activeTab === 'organizing-committee') {
      const cfg = mergeClientCertConfig(state.certNumberConfig);
      const orgStartSeq = Math.max(1, Number((cfg.startSeq && cfg.startSeq.organizer) || 1));
      const orgCode = (cfg.codes && cfg.codes.organizer) || 'กจ';
      const allOrg = Array.isArray(state.organizingCommittee) ? state.organizingCommittee : [];
      const buildOrgCert = function (mem) {
        const gIdx = allOrg.findIndex(function (it) { return it.id === mem.id; });
        const seqNum = orgStartSeq + (gIdx >= 0 ? gIdx : 0);
        const registryKey = 'organizer::' + mem.id;
        const autoCertNumber = formatCertNumber(orgCode, seqNum, cfg);
        const overrideNum = cfg.overrides && cfg.overrides[registryKey];
        const posText = mem.position || 'กรรมการจัดงาน';
        const dutyText = mem.duty ? ('ฝ่าย' + String(mem.duty).replace(/^ฝ่าย/, '')) : '';
        return {
          registryKey: registryKey,
          certNumber: overrideNum || autoCertNumber,
          autoCertNumber: autoCertNumber,
          isOverridden: Boolean(overrideNum),
          certType: 'organizer',
          recipientTypeLabel: 'กรรมการจัดงาน',
          recipientName: mem.name,
          schoolName: mem.organization || '',
          roleLabel: posText,
          activityName: dutyText || 'งานโครงการสัปดาห์ส่งเสริมวันสำคัญทางพระพุทธศาสนา วันมาฆบูชา ครั้งที่ 14',
          levelName: '',
          fitSingleLine: true,
          line1Name: mem.name,
          line2Position: mem.organization ? mem.organization : (dutyText ? ('เป็น' + posText + '  ' + dutyText) : ('เป็น' + posText)),
          line3Activity: mem.organization ? (dutyText ? ('เป็น' + posText + '  ' + dutyText) : ('เป็น' + posText)) : 'งานโครงการสัปดาห์ส่งเสริมวันสำคัญทางพระพุทธศาสนา วันมาฆบูชา ครั้งที่ 14',
        };
      };
      const q = String(state.orgCommitteeSearch || '').trim().toLowerCase();
      const filteredOrg = q
        ? allOrg.filter(function (m) {
            return [m.name, m.position, m.duty, m.organization, m.phone].join(' ').toLowerCase().indexOf(q) !== -1;
          })
        : allOrg;
      const orgRows = filteredOrg.map(function (m, idx) {
        const cItem = buildOrgCert(m);
        const ph = safeImg(m.photoUrl);
        return '<tr>' +
          '<td style="text-align:center;">' + (idx + 1) + '</td>' +
          '<td style="text-align:center;"><div style="width:38px;height:46px;border-radius:8px;overflow:hidden;border:1px solid #cbd5e1;background:#f1f5f9;margin:0 auto;display:flex;align-items:center;justify-content:center;">' +
            (ph ? '<img src="' + esc(ph) + '" style="width:100%;height:100%;object-fit:cover;object-position:top;" />' : '👤') +
          '</div></td>' +
          '<td style="white-space:nowrap;font-family:monospace;font-size:12px;">' + esc(cItem.certNumber) + '</td>' +
          '<td style="font-weight:700;white-space:nowrap;">' + esc(m.name) + '</td>' +
          '<td style="white-space:nowrap;">' + esc(m.position || 'กรรมการจัดงาน') + '</td>' +
          '<td>' + esc(m.duty || '-') + '</td>' +
          '<td>' + esc(m.organization || '-') + '</td>' +
          '<td style="white-space:nowrap;font-size:12px;">' + esc(m.phone || '-') + '</td>' +
          '<td style="text-align:right;white-space:nowrap;">' +
            '<div style="display:inline-flex;gap:6px;align-items:center;">' +
              '<button type="button" class="btn btn-sm" style="background:#f0fdfa;color:#115e59;border:1px solid #99f6e4;" data-org-card="' + esc(m.id) + '">🪪 บัตร</button>' +
              '<button type="button" class="btn btn-sm" style="background:#fffbeb;color:#92400e;border:1px solid #fde68a;" data-org-cert="' + esc(m.id) + '">🏅 เกียรติบัตร</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-org-edit="' + esc(m.id) + '">แก้ไข</button>' +
              '<button type="button" class="btn btn-sm" style="background:#fff1f2;color:#be123c;border:1px solid #fecdd3;" data-org-del="' + esc(m.id) + '">ลบ</button>' +
            '</div>' +
          '</td>' +
        '</tr>';
      }).join('');
      const modalForm = state.orgCommitteeModalOpen
        ? '<div class="modal-backdrop" id="orgModalBackdrop" style="position:fixed;inset:0;z-index:100;background:rgba(15,23,42,.5);display:flex;align-items:center;justify-content:center;padding:16px;">' +
            '<div class="card" style="width:100%;max-width:520px;padding:0;overflow:hidden;">' +
              '<div style="padding:14px 18px;background:#f0fdfa;border-bottom:1px solid #ccfbf1;display:flex;justify-content:space-between;align-items:center;">' +
                '<strong style="color:#115e59;">🪪 ' + (state.orgCommitteeForm.id ? 'แก้ไขข้อมูลกรรมการจัดงาน' : 'เพิ่มกรรมการจัดงาน') + '</strong>' +
                '<button type="button" class="btn btn-outline btn-sm" id="btnOrgModalClose">✕</button>' +
              '</div>' +
              '<form id="orgCommitteeForm" style="padding:18px;display:flex;flex-direction:column;gap:12px;">' +
                '<div style="display:flex;gap:14px;align-items:flex-start;">' +
                  '<div style="width:88px;height:106px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;overflow:hidden;display:flex;align-items:center;justify-content:center;flex-shrink:0;">' +
                    (state.orgCommitteeForm.photoUrl ? '<img src="' + esc(safeImg(state.orgCommitteeForm.photoUrl)) + '" style="width:100%;height:100%;object-fit:cover;object-position:top;" />' : '<span style="font-size:11px;color:#94a3b8;">ไม่มีรูป</span>') +
                  '</div>' +
                  '<div style="display:flex;flex-direction:column;gap:6px;flex:1;">' +
                    '<label class="field-label">รูปติดบัตรประจำตัว (ไม่บังคับ)</label>' +
                    '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                      '<label class="btn btn-sm" style="background:#f0fdfa;color:#115e59;border:1px solid #99f6e4;cursor:pointer;">อัปโหลดรูปภาพ<input type="file" accept="image/*" id="orgPhotoInp" style="display:none;" /></label>' +
                      (state.orgCommitteeForm.photoUrl ? '<button type="button" class="btn btn-sm" style="background:#fff1f2;color:#be123c;border:1px solid #fecdd3;" id="btnOrgRemovePhoto">ลบรูป</button>' : '') +
                    '</div>' +
                    '<span style="font-size:11px;color:#64748b;">แนะนำภาพแนวตั้งหน้าตรง 400×500–600×750 px (ย่อขนาดอัตโนมัติ)</span>' +
                  '</div>' +
                '</div>' +
                '<div><label class="field-label">ชื่อ-นามสกุล *</label><input type="text" class="input" id="orgNameInp" value="' + esc(state.orgCommitteeForm.name) + '" placeholder="เช่น นายสมชาย ใจดี" required /></div>' +
                '<div class="grid-2">' +
                  '<div><label class="field-label">ตำแหน่งในคณะกรรมการ</label><input type="text" class="input" id="orgPosInp" value="' + esc(state.orgCommitteeForm.position) + '" placeholder="เช่น ประธานกรรมการ, กรรมการ" /></div>' +
                  '<div><label class="field-label">โทรศัพท์ (ไม่บังคับ)</label><input type="text" class="input" id="orgPhoneInp" value="' + esc(state.orgCommitteeForm.phone) + '" placeholder="เช่น 08x-xxx-xxxx" /></div>' +
                '</div>' +
                '<div><label class="field-label">ฝ่าย / หน้าที่ความรับผิดชอบ</label><input type="text" class="input" id="orgDutyInp" value="' + esc(state.orgCommitteeForm.duty) + '" placeholder="เช่น ฝ่ายพิธีการ, ฝ่ายสถานที่, ฝ่ายลงทะเบียน" /></div>' +
                '<div><label class="field-label">ตำแหน่ง / หน่วยงาน (แสดงบนบัตรและเกียรติบัตร)</label><input type="text" class="input" id="orgSchoolInp" value="' + esc(state.orgCommitteeForm.organization) + '" placeholder="เช่น วัดหนองบัว / โรงเรียนบ้านหนองบัว" /></div>' +
                '<div style="display:flex;justify-content:flex-end;gap:8px;padding-top:10px;border-top:1px solid #e2e8f0;">' +
                  '<button type="button" class="btn btn-outline" id="btnOrgCancel">ยกเลิก</button>' +
                  '<button type="submit" class="btn btn-primary" style="background:#0f766e;"' + (state.orgCommitteeSaving ? ' disabled' : '') + '>' + (state.orgCommitteeSaving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล') + '</button>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>'
        : '';
      const delModal = state.orgCommitteeDeleteTarget
        ? '<div style="position:fixed;inset:0;z-index:105;background:rgba(15,23,42,.5);display:flex;align-items:center;justify-content:center;padding:16px;">' +
            '<div class="card" style="width:100%;max-width:380px;display:flex;flex-direction:column;gap:12px;">' +
              '<strong style="font-size:15px;">ยืนยันลบรายชื่อกรรมการจัดงาน</strong>' +
              '<p style="margin:0;font-size:13px;color:#475569;">ต้องการลบ <strong>' + esc(state.orgCommitteeDeleteTarget.name) + '</strong> ออกจากทะเบียนกรรมการจัดงานหรือไม่?</p>' +
              '<div style="display:flex;justify-content:flex-end;gap:8px;padding-top:8px;border-top:1px solid #e2e8f0;">' +
                '<button type="button" class="btn btn-outline btn-sm" id="btnOrgDelCancel">ยกเลิก</button>' +
                '<button type="button" class="btn btn-sm" style="background:#e11d48;color:#fff;" id="btnOrgDelConfirm">ยืนยันลบ</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        : '';
      tabBodyHtml =
        '<div class="card stack">' +
          '<div class="row-between" style="flex-wrap:wrap;gap:12px;">' +
            '<div>' +
              '<div style="display:inline-block;padding:2px 8px;border-radius:6px;background:#f0fdfa;color:#115e59;border:1px solid #99f6e4;font-size:11px;font-weight:700;margin-bottom:4px;">รหัสทะเบียนเกียรติบัตร: ' + esc(orgCode) + '</div>' +
              '<h3 style="margin:0;">รายชื่อ พิมพ์บัตรประจำตัว และเกียรติบัตรกรรมการจัดงาน</h3>' +
              '<p style="margin:4px 0 0;font-size:12.5px;color:#64748b;">จัดการรายชื่อคณะกรรมการจัดงาน แยกจากกรรมการตัดสิน เพื่อพิมพ์บัตรประจำตัวและเกียรติบัตร (A4 แนวนอน) ได้ทันที</p>' +
            '</div>' +
            '<div class="row-wrap" style="gap:8px;">' +
              '<button type="button" class="btn btn-success" id="btnOrgPrintAllCards"' + (filteredOrg.length === 0 ? ' disabled' : '') + '>🖨 พิมพ์บัตรทั้งหมด (' + filteredOrg.length + ')</button>' +
              '<button type="button" class="btn btn-warning" id="btnOrgPrintAllCerts"' + (filteredOrg.length === 0 ? ' disabled' : '') + '>🏅 พิมพ์เกียรติบัตรทั้งหมด (' + filteredOrg.length + ')</button>' +
            '</div>' +
          '</div>' +
          '<div class="row-between" style="flex-wrap:wrap;gap:10px;padding-top:10px;border-top:1px solid #e2e8f0;">' +
            '<input type="text" class="input" style="max-width:340px;" id="orgSearchInp" value="' + esc(state.orgCommitteeSearch) + '" placeholder="ค้นหาชื่อ, ตำแหน่ง, ฝ่าย/หน้าที่, สังกัด..." />' +
            '<div style="display:flex;align-items:center;gap:8px;font-size:12px;">' +
              '<span style="font-weight:700;color:#475569;">รูปแบบพิมพ์บัตร:</span>' +
              '<button type="button" class="btn btn-sm ' + (state.cardPrintLayout === '4-up' ? 'btn-primary' : 'btn-outline') + '" id="btnOrgLayout4">4 ใบ / A4</button>' +
              '<button type="button" class="btn btn-sm ' + (state.cardPrintLayout === '1-up' ? 'btn-primary' : 'btn-outline') + '" id="btnOrgLayout1">1 ใบ / หน้า</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="row-between" style="flex-wrap:wrap;gap:10px;margin-bottom:10px;">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><strong>ทะเบียนรายชื่อกรรมการจัดงาน</strong><span class="badge" style="background:#f0fdfa;color:#115e59;border:1px solid #99f6e4;">ทั้งหมด ' + filteredOrg.length + ' ท่าน</span></div>' +
            '<button type="button" class="btn btn-primary btn-sm" style="background:#0f766e;" id="btnOrgAdd">+ เพิ่มกรรมการจัดงาน</button>' +
          '</div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th style="text-align:center;">#</th><th style="text-align:center;">รูป</th><th>เลขที่เกียรติบัตร</th><th>ชื่อ-นามสกุล</th><th>ตำแหน่ง</th><th>ฝ่าย / หน้าที่</th><th>สังกัด</th><th>โทรศัพท์</th><th style="text-align:right;">จัดการ / พิมพ์</th></tr></thead><tbody>' +
            (orgRows || '<tr><td colspan="9" style="text-align:center;padding:24px;color:#64748b;">' + (allOrg.length === 0 ? 'ยังไม่มีรายชื่อกรรมการจัดงาน กดปุ่ม "+ เพิ่มกรรมการจัดงาน" เพื่อเริ่มต้น' : 'ไม่พบรายชื่อที่ตรงกับคำค้นหา') + '</td></tr>') +
          '</tbody></table></div>' +
        '</div>' + modalForm + delModal;
    } else if (activeTab === 'judge-monitor') {
      function fmtMonTime(iso) {
        if (!iso) return '-';
        try {
          const d = new Date(iso);
          if (isNaN(d.getTime())) return '-';
          return d.toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' });
        } catch (_e) { return '-'; }
      }
      const monRows = [];
      (state.judges || []).forEach(function (j) {
        const targetComps = isTwoRoundComp(j.competitionId) ? ['comp-3', 'comp-4'] : [j.competitionId];
        targetComps.forEach(function (cId) {
          const cObj = getComp(cId);
          const normLv = String(j.level || '').trim();
          const lvRegs = (state.registrations || []).filter(function (r) {
            return r.competitionId === cId && String(r.level || '').trim() === normLv;
          });
          const isTwoR = isTwoRoundComp(cId);
          const isDharma = cId === 'comp-7';
          const absentCnt = lvRegs.filter(function (r) { return Boolean(state.absentRegs && state.absentRegs[r.id]); }).length;
          const exclCnt = lvRegs.filter(function (r) {
            if (state.absentRegs && state.absentRegs[r.id]) return false;
            const rec = state.recusedJudges && state.recusedJudges[r.id] && state.recusedJudges[r.id][j.id];
            const own = !isDharma && j.schoolId && r.schoolId && j.schoolId === r.schoolId;
            return Boolean(rec || own);
          }).length;
          const actRegs = lvRegs.filter(function (r) {
            if (state.absentRegs && state.absentRegs[r.id]) return false;
            if (state.recusedJudges && state.recusedJudges[r.id] && state.recusedJudges[r.id][j.id]) return false;
            if (!isDharma && j.schoolId && r.schoolId && j.schoolId === r.schoolId) return false;
            return true;
          });
          const expCnt = actRegs.length;
          let scCnt = 0;
          let finExpCnt = 0;
          let finScCnt = 0;
          if (isDharma) {
            scCnt = actRegs.filter(function (r) {
              const sm = (state.scores && state.scores[r.id]) || {};
              return Object.keys(sm).some(function (k) { return sm[k] !== undefined && sm[k] !== null && !isNaN(Number(sm[k])); });
            }).length;
          } else if (isTwoR) {
            scCnt = actRegs.filter(function (r) {
              const rs = state.roundScores && state.roundScores[r.id];
              const hasRS = Boolean(rs && (rs.qualifying || rs.final));
              const qv = (hasRS && rs.qualifying && rs.qualifying[j.id] !== undefined)
                ? rs.qualifying[j.id]
                : (!hasRS && state.scores && state.scores[r.id] ? state.scores[r.id][j.id] : undefined);
              return qv !== undefined && qv !== null && !isNaN(Number(qv));
            }).length;
            const anyFin = lvRegs.some(function (r) {
              const fm = state.roundScores && state.roundScores[r.id] && state.roundScores[r.id].final;
              return fm && Object.keys(fm).length > 0;
            });
            if (anyFin) {
              const ranked = buildCompetitionRankedList(cId, normLv);
              const finSet = {};
              ranked.forEach(function (e) { if (e.roundGroup === 'final_top10') finSet[e.reg.id] = true; });
              const finLim = getFinalistLimit(cId, normLv);
              const finRegs = actRegs.filter(function (r) { return Boolean(finSet[r.id]); }).slice(0, finLim);
              finExpCnt = finRegs.length;
              finScCnt = finRegs.filter(function (r) {
                const fv = state.roundScores && state.roundScores[r.id] && state.roundScores[r.id].final ? state.roundScores[r.id].final[j.id] : undefined;
                return fv !== undefined && fv !== null && !isNaN(Number(fv));
              }).length;
            }
          } else {
            scCnt = actRegs.filter(function (r) {
              const sv = state.scores && state.scores[r.id] ? state.scores[r.id][j.id] : undefined;
              return sv !== undefined && sv !== null && !isNaN(Number(sv));
            }).length;
          }
          const mKey = cId + '__' + j.level;
          const metaObj = (state.evalMeta && state.evalMeta[mKey]) || {};
          const isAppr = Boolean(metaObj.approved);
          const conf = (metaObj.judgeConfirmations && metaObj.judgeConfirmations[j.id]) || null;
          const isConf = Boolean(conf && conf.confirmedAt);
          const hasLogin = Boolean(j.lastLoginAt) || Number(j.loginCount || 0) > 0;
          const pendCnt = Math.max(0, expCnt - scCnt);
          const finPendCnt = Math.max(0, finExpCnt - finScCnt);
          const isComp = expCnt > 0 && pendCnt === 0 && finPendCnt === 0;
          const pct = (expCnt + finExpCnt) > 0 ? Math.round(((scCnt + finScCnt) / (expCnt + finExpCnt)) * 100) : 0;
          const schObj = j.schoolId ? getSchool(j.schoolId) : null;
          let stKey = 'in-progress';
          if (isConf) stKey = 'confirmed';
          else if (isComp) stKey = 'ready';
          else if (!hasLogin && scCnt === 0) stKey = 'not-logged-in';
          monRows.push({
            judge: j,
            compId: cId,
            compName: cObj ? cObj.name : cId,
            level: j.level,
            schoolName: schObj ? schObj.name : '',
            isDharma: isDharma,
            isTwoR: isTwoR,
            expCnt: expCnt,
            scCnt: scCnt,
            pendCnt: pendCnt,
            finExpCnt: finExpCnt,
            finScCnt: finScCnt,
            finPendCnt: finPendCnt,
            absentCnt: absentCnt,
            exclCnt: exclCnt,
            pct: pct,
            hasLogin: hasLogin,
            isOnline: Boolean(j.isOnline),
            isComp: isComp,
            isConf: isConf,
            conf: conf,
            isAppr: isAppr,
            stKey: stKey,
          });
        });
      });

      const qTxt = String(state.judgeMonitorSearch || '').trim().toLowerCase();
      const filteredMon = monRows.filter(function (row) {
        if (state.judgeMonitorCompFilter !== 'all' && row.compId !== state.judgeMonitorCompFilter) return false;
        if (state.judgeMonitorLevelFilter !== 'ทั้งหมด' && row.level !== state.judgeMonitorLevelFilter) return false;
        if (state.judgeMonitorStatusFilter !== 'all' && row.stKey !== state.judgeMonitorStatusFilter) return false;
        if (qTxt) {
          const hay = (row.judge.name + ' ' + row.judge.username + ' ' + row.judge.position + ' ' + row.compName + ' ' + row.level + ' ' + row.schoolName).toLowerCase();
          if (hay.indexOf(qTxt) === -1) return false;
        }
        return true;
      });
      const uniqJ = {}; const logJ = {}; const onlJ = {};
      let compRowsCnt = 0; let confRowsCnt = 0;
      filteredMon.forEach(function (r) {
        uniqJ[r.judge.id] = true;
        if (r.hasLogin) logJ[r.judge.id] = true;
        if (r.isOnline) onlJ[r.judge.id] = true;
        if (r.isComp || r.isConf) compRowsCnt++;
        if (r.isConf) confRowsCnt++;
      });
      const uniqJCnt = Object.keys(uniqJ).length;
      const logJCnt = Object.keys(logJ).length;
      const onlJCnt = Object.keys(onlJ).length;
      const lvOpts = [];
      (state.judges || []).forEach(function (j) {
        if (j.level && lvOpts.indexOf(j.level) === -1) lvOpts.push(j.level);
      });
      const rowsHtml = filteredMon.map(function (row) {
        const loginHtml = row.isOnline
          ? '<span class="badge badge-emerald">● กำลังออนไลน์</span>' +
            (row.judge.lastLoginAt ? '<div style="font-size:11px;color:#64748b;margin-top:3px;">ล่าสุด ' + esc(fmtMonTime(row.judge.lastLoginAt)) + (row.judge.lastLoginMethod ? (' (' + (row.judge.lastLoginMethod === 'qr' ? 'QR' : 'รหัสผ่าน') + ')') : '') + '</div>' : '') +
            '<div style="font-size:11px;color:#94a3b8;">เข้าสะสม ' + Number(row.judge.loginCount || 0) + ' ครั้ง</div>'
          : (row.hasLogin
              ? '<span class="badge badge-sky">✓ เข้าสู่ระบบแล้ว</span>' +
                '<div style="font-size:11px;color:#64748b;margin-top:3px;">' + esc(fmtMonTime(row.judge.lastLoginAt)) + (row.judge.lastLoginMethod ? (' (' + (row.judge.lastLoginMethod === 'qr' ? 'QR' : 'รหัสผ่าน') + ')') : '') + '</div>' +
                '<div style="font-size:11px;color:#94a3b8;">เข้าสะสม ' + Number(row.judge.loginCount || 0) + ' ครั้ง</div>'
              : '<span class="badge badge-slate">ยังไม่เคยเข้าระบบ</span>');
        const progHtml = row.expCnt === 0
          ? '<span style="font-size:12px;color:#94a3b8;">ยังไม่มีทีมที่ต้องลงคะแนน</span>'
          : '<div style="min-width:165px;">' +
              '<div class="row-between" style="font-size:12px;font-weight:700;"><span>' + (row.isTwoR ? 'คัดเลือก ' : '') + row.scCnt + ' / ' + row.expCnt + ' ทีม</span><span style="color:' + (row.isComp ? '#047857' : '#b45309') + ';">' + row.pct + '%</span></div>' +
              '<div style="height:6px;background:#e2e8f0;border-radius:99px;overflow:hidden;margin:4px 0;"><div style="height:100%;width:' + Math.min(100, row.pct) + '%;background:' + (row.isComp ? '#10b981' : '#f59e0b') + ';border-radius:99px;"></div></div>' +
              (row.finExpCnt > 0 ? '<div style="font-size:11px;font-weight:700;color:#6d28d9;">รอบตัดสิน ' + row.finScCnt + ' / ' + row.finExpCnt + ' ทีม</div>' : '') +
              '<div style="font-size:11px;color:#94a3b8;">' +
                (row.pendCnt > 0 ? ('เหลืออีก ' + row.pendCnt + ' ทีม') : (row.finPendCnt > 0 ? ('เหลือรอบตัดสิน ' + row.finPendCnt + ' ทีม') : 'ลงคะแนนครบแล้ว')) +
                (row.isDharma ? ' • นับทั้งกลุ่ม' : '') +
                ((row.absentCnt > 0 || row.exclCnt > 0) ? (' • หักขาด ' + row.absentCnt + '/งด ' + row.exclCnt) : '') +
              '</div>' +
            '</div>';
        const confHtml = row.isAppr
          ? '<span class="badge badge-emerald">🔒 อนุมัติผลแล้ว</span>' + (row.isConf ? '<div style="font-size:11px;color:#64748b;margin-top:3px;">ยืนยัน ' + esc(fmtMonTime(row.conf.confirmedAt)) + '</div>' : '')
          : (row.isConf
              ? '<span class="badge badge-emerald">✓ ยืนยันแล้ว (ล็อก)</span><div style="font-size:11px;color:#64748b;margin-top:3px;">' + esc(fmtMonTime(row.conf.confirmedAt)) + '</div>'
              : (row.isComp ? '<span class="badge badge-sky">ครบแล้ว รอยืนยัน</span>' : '<span class="badge badge-slate">ยังไม่ยืนยัน</span>'));
        const actHtml = (row.isConf && !row.isAppr)
          ? '<button type="button" class="btn btn-amber btn-xs btn-mon-unlock" data-comp="' + esc(row.compId) + '" data-comp-name="' + esc(row.compName) + '" data-level="' + esc(row.level) + '" data-judge="' + esc(row.judge.id) + '" data-judge-name="' + esc(row.judge.name) + '">🔓 ปลดล็อก</button>'
          : '<span style="color:#cbd5e1;">—</span>';
        return '<tr>' +
          '<td><strong>' + esc(row.judge.name) + '</strong><div style="font-size:11px;color:#64748b;">' + esc(row.judge.position) + ' • <code>' + esc(row.judge.username) + '</code></div></td>' +
          '<td><div style="font-weight:600;">' + esc(row.compName) + '</div><div style="font-size:11px;color:#64748b;">' + esc(row.level) + '</div></td>' +
          '<td>' + loginHtml + '</td>' +
          '<td>' + progHtml + '</td>' +
          '<td>' + confHtml + '</td>' +
          '<td style="text-align:right;">' + actHtml + '</td>' +
        '</tr>';
      }).join('');

      tabBodyHtml =
        '<div class="grid-4">' +
          '<div class="kpi-card"><div class="kpi-label">กรรมการตัดสิน</div><div class="kpi-val">' + uniqJCnt + ' <span class="kpi-unit">ท่าน</span></div><div class="kpi-foot">รวม ' + filteredMon.length + ' ชุดคะแนน</div></div>' +
          '<div class="kpi-card"><div class="kpi-label">เข้าสู่ระบบแล้ว</div><div class="kpi-val" style="color:#0369a1;">' + logJCnt + ' <span class="kpi-unit">/ ' + uniqJCnt + '</span></div><div class="kpi-foot" style="color:#047857;">กำลังออนไลน์ ' + onlJCnt + ' ท่าน</div></div>' +
          '<div class="kpi-card"><div class="kpi-label">ลงคะแนนครบทุกทีม</div><div class="kpi-val" style="color:#b45309;">' + compRowsCnt + ' <span class="kpi-unit">/ ' + filteredMon.length + '</span></div><div class="kpi-foot">หักขาดสอบและงดให้คะแนนแล้ว</div></div>' +
          '<div class="kpi-card"><div class="kpi-label">ยืนยันการลงคะแนนแล้ว</div><div class="kpi-val" style="color:#047857;">' + confRowsCnt + ' <span class="kpi-unit">/ ' + filteredMon.length + '</span></div><div class="kpi-foot">ล็อกคะแนนอัตโนมัติ</div></div>' +
        '</div>' +
        '<div class="card stack-sm">' +
          '<div class="row-between"><strong>ตัวกรองติดตามการทำงานกรรมการ</strong><button type="button" class="btn btn-sky btn-xs" id="btnMonRefresh">🔄 รีเฟรชสถานะล่าสุด</button></div>' +
          '<div class="grid-4">' +
            '<input type="text" class="input" id="monSearchInp" placeholder="ค้นหาชื่อกรรมการ / Username..." value="' + esc(state.judgeMonitorSearch || '') + '" />' +
            '<select class="select" id="monCompSel"><option value="all">ทุกรายการแข่งขัน</option>' +
              state.competitions.map(function (c) { return '<option value="' + esc(c.id) + '"' + (state.judgeMonitorCompFilter === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') +
            '</select>' +
            '<select class="select" id="monLvSel"><option value="ทั้งหมด">ทุกระดับชั้น</option>' +
              lvOpts.map(function (lv) { return '<option value="' + esc(lv) + '"' + (state.judgeMonitorLevelFilter === lv ? ' selected' : '') + '>' + esc(lv) + '</option>'; }).join('') +
            '</select>' +
            '<select class="select" id="monStatusSel">' +
              '<option value="all"' + (state.judgeMonitorStatusFilter === 'all' ? ' selected' : '') + '>ทุกสถานะ</option>' +
              '<option value="not-logged-in"' + (state.judgeMonitorStatusFilter === 'not-logged-in' ? ' selected' : '') + '>ยังไม่เข้าระบบ</option>' +
              '<option value="in-progress"' + (state.judgeMonitorStatusFilter === 'in-progress' ? ' selected' : '') + '>กำลังลงคะแนน (ยังไม่ครบ)</option>' +
              '<option value="ready"' + (state.judgeMonitorStatusFilter === 'ready' ? ' selected' : '') + '>ลงคะแนนครบแล้ว (รอยืนยัน)</option>' +
              '<option value="confirmed"' + (state.judgeMonitorStatusFilter === 'confirmed' ? ' selected' : '') + '>ยืนยันคะแนนแล้ว</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>กรรมการตัดสิน</th><th>รายการ / ระดับชั้น</th><th>สถานะเข้าระบบ</th><th>ความคืบหน้าการลงคะแนน</th><th>ยืนยันการลงคะแนน</th><th style="text-align:right;">จัดการ</th></tr></thead><tbody>' +
            (rowsHtml || '<tr><td colspan="6" style="text-align:center;padding:24px;color:#64748b;">ไม่พบข้อมูลกรรมการตามเงื่อนไขที่เลือก</td></tr>') +
          '</tbody></table></div>' +
        '</div>';
    }

    const activeCompSubMeta = COMP_MANAGE_SUBMENUS.find(function (s) { return s.id === activeTab; }) || COMP_MANAGE_SUBMENUS[0];
    main.innerHTML =
      '<div class="stack">' +
        '<div class="card row-between">' +
          '<div style="display:flex;align-items:center;gap:12px;min-width:0;">' +
            '<div style="width:40px;height:40px;border-radius:12px;background:#fffbeb;border:1px solid #fde68a;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;">' + activeCompSubMeta.icon + '</div>' +
            '<div style="min-width:0;">' +
              '<div style="font-size:11px;font-weight:800;color:#b45309;text-transform:uppercase;">การจัดการแข่งขัน</div>' +
              '<h2 style="margin:2px 0 0;font-size:18px;">' + esc(activeCompSubMeta.label) + (activeCompSubMeta.subtitle ? (' (' + esc(activeCompSubMeta.subtitle) + ')') : '') + '</h2>' +
            '</div>' +
          '</div>' +
          '<div style="font-size:12px;color:#64748b;">เลือกหัวข้อการจัดการได้จากเมนูย่อยด้านซ้าย</div>' +
        '</div>' +
        tabBodyHtml +
      '</div>';
    if (activeTab === 'judge-monitor') {
      const mSrch = document.getElementById('monSearchInp');
      if (mSrch) mSrch.oninput = function (e) {
        const pos = e.target.selectionStart;
        state.judgeMonitorSearch = e.target.value;
        renderAll();
        const nextInp = document.getElementById('monSearchInp');
        if (nextInp) {
          nextInp.focus();
          try { if (typeof pos === 'number') nextInp.setSelectionRange(pos, pos); } catch (_e) {}
        }
      };
      const mComp = document.getElementById('monCompSel');
      if (mComp) mComp.onchange = function (e) { state.judgeMonitorCompFilter = e.target.value; renderAll(); };
      const mLv = document.getElementById('monLvSel');
      if (mLv) mLv.onchange = function (e) { state.judgeMonitorLevelFilter = e.target.value; renderAll(); };
      const mSt = document.getElementById('monStatusSel');
      if (mSt) mSt.onchange = function (e) { state.judgeMonitorStatusFilter = e.target.value; renderAll(); };
      const mRef = document.getElementById('btnMonRefresh');
      if (mRef) {
        mRef.onclick = async function () {
          mRef.disabled = true;
          try {
            const resp = await fetch('api.php?action=bootstrap', { credentials: 'include' });
            const data = await resp.json();
            if (data && data.ok && data.state) {
              applyServerState(data.state);
              showToast('อัปเดตสถานะกรรมการล่าสุดแล้ว');
              renderAll();
            }
          } catch (_err) {
            showToast('ไม่สามารถรีเฟรชข้อมูลได้', 'error');
          } finally { mRef.disabled = false; }
        };
      }
      main.querySelectorAll('.btn-mon-unlock').forEach(function (btn) {
        btn.onclick = function () {
          const cId = btn.getAttribute('data-comp');
          const cName = btn.getAttribute('data-comp-name');
          const lv = btn.getAttribute('data-level');
          const jId = btn.getAttribute('data-judge');
          const jName = btn.getAttribute('data-judge-name');
          const mc = document.getElementById('modalContainer');
          if (!mc) return;
          mc.innerHTML =
            '<div class="modal-backdrop" id="monUnlockBackdrop"><div class="modal-box" style="max-width:440px;">' +
              '<div class="card stack-sm">' +
                '<h3 style="margin:0;">🔓 ปลดล็อกการลงคะแนนกรรมการ</h3>' +
                '<p style="margin:0;font-size:13.5px;color:#475569;">ต้องการปลดล็อกการลงคะแนนของ <strong>' + esc(jName) + '</strong> ในรายการ <strong>' + esc(cName) + '</strong> (' + esc(lv) + ') เพื่อให้สามารถแก้ไขคะแนนและยืนยันใหม่ได้ใช่หรือไม่?</p>' +
                '<div class="row-wrap" style="justify-content:flex-end;margin-top:8px;">' +
                  '<button type="button" class="btn btn-outline" id="btnCancelMonUnlock">ยกเลิก</button>' +
                  '<button type="button" class="btn btn-amber" id="btnDoMonUnlock">ยืนยันปลดล็อก</button>' +
                '</div>' +
              '</div>' +
            '</div></div>';
          document.getElementById('btnCancelMonUnlock').onclick = function () { mc.innerHTML = ''; };
          document.getElementById('monUnlockBackdrop').onclick = function (ev) { if (ev.target.id === 'monUnlockBackdrop') mc.innerHTML = ''; };
          document.getElementById('btnDoMonUnlock').onclick = async function () {
            const doBtn = document.getElementById('btnDoMonUnlock');
            if (doBtn) doBtn.disabled = true;
            try {
              const res = await apiCall('unlock_judge_confirmation', { competitionId: cId, level: lv, judgeId: jId });
              mc.innerHTML = '';
              showToast(res.message || 'ปลดล็อกการลงคะแนนเรียบร้อยแล้ว');
              renderAll();
            } catch (err) {
              showToast(err.message || 'ไม่สามารถปลดล็อกกรรมการได้', 'error');
              if (doBtn) doBtn.disabled = false;
            }
          };
        };
      });
    }
    if (document.getElementById('admSheetComp')) {
      document.getElementById('admSheetComp').onchange = function (e) { state.adminCompManageId = e.target.value; state.adminCompManageLevel = 'ทั้งหมด'; state.editingCriterionIdx = null; renderAll(); };
      document.getElementById('admSheetLvl').onchange = function (e) { state.adminCompManageLevel = e.target.value; renderAll(); };
      if (document.getElementById('btnPrintCompOrderSheet')) {
        document.getElementById('btnPrintCompOrderSheet').onclick = function () { printCompetitionOrderSheet(state.adminCompManageId, state.adminCompManageLevel, 'qualifying'); };
      }
      document.getElementById('btnPrintRegSheet').onclick = function () { printAdminSheet('register', state.adminCompManageId, state.adminCompManageLevel); };
      document.getElementById('btnPrintScoreSheet').onclick = function () { printAdminSheet('score', state.adminCompManageId, state.adminCompManageLevel); };
      document.getElementById('btnPrintCombinedJudgeSheet').onclick = function () { printAdminSheet('combined-judge', state.adminCompManageId, state.adminCompManageLevel); };
    }
    if (activeTab === 'organizing-committee') {
      const cfg = mergeClientCertConfig(state.certNumberConfig);
      const orgStartSeq = Math.max(1, Number((cfg.startSeq && cfg.startSeq.organizer) || 1));
      const orgCode = (cfg.codes && cfg.codes.organizer) || 'กจ';
      const allOrg = Array.isArray(state.organizingCommittee) ? state.organizingCommittee : [];
      const buildOrgCert = function (mem) {
        const gIdx = allOrg.findIndex(function (it) { return it.id === mem.id; });
        const seqNum = orgStartSeq + (gIdx >= 0 ? gIdx : 0);
        const registryKey = 'organizer::' + mem.id;
        const autoCertNumber = formatCertNumber(orgCode, seqNum, cfg);
        const overrideNum = cfg.overrides && cfg.overrides[registryKey];
        const posText = mem.position || 'กรรมการจัดงาน';
        const dutyText = mem.duty ? ('ฝ่าย' + String(mem.duty).replace(/^ฝ่าย/, '')) : '';
        return {
          registryKey: registryKey,
          certNumber: overrideNum || autoCertNumber,
          autoCertNumber: autoCertNumber,
          isOverridden: Boolean(overrideNum),
          certType: 'organizer',
          recipientTypeLabel: 'กรรมการจัดงาน',
          recipientName: mem.name,
          schoolName: mem.organization || '',
          roleLabel: posText,
          activityName: dutyText || 'งานโครงการสัปดาห์ส่งเสริมวันสำคัญทางพระพุทธศาสนา วันมาฆบูชา ครั้งที่ 14',
          levelName: '',
          fitSingleLine: true,
          line1Name: mem.name,
          line2Position: mem.organization ? mem.organization : (dutyText ? ('เป็น' + posText + '  ' + dutyText) : ('เป็น' + posText)),
          line3Activity: mem.organization ? (dutyText ? ('เป็น' + posText + '  ' + dutyText) : ('เป็น' + posText)) : 'งานโครงการสัปดาห์ส่งเสริมวันสำคัญทางพระพุทธศาสนา วันมาฆบูชา ครั้งที่ 14',
        };
      };
      const q = String(state.orgCommitteeSearch || '').trim().toLowerCase();
      const filteredOrg = q
        ? allOrg.filter(function (m) {
            return [m.name, m.position, m.duty, m.organization, m.phone].join(' ').toLowerCase().indexOf(q) !== -1;
          })
        : allOrg;
      if (document.getElementById('btnOrgAdd')) {
        document.getElementById('btnOrgAdd').onclick = function () {
          state.orgCommitteeForm = { id: null, name: '', position: 'กรรมการจัดงาน', duty: '', organization: '', phone: '', photoUrl: '' };
          state.orgCommitteeModalOpen = true;
          renderAdminCompManage(main);
        };
      }
      if (document.getElementById('btnOrgLayout4')) {
        document.getElementById('btnOrgLayout4').onclick = function () { state.cardPrintLayout = '4-up'; renderAdminCompManage(main); };
      }
      if (document.getElementById('btnOrgLayout1')) {
        document.getElementById('btnOrgLayout1').onclick = function () { state.cardPrintLayout = '1-up'; renderAdminCompManage(main); };
      }
      if (document.getElementById('btnOrgPrintAllCards')) {
        document.getElementById('btnOrgPrintAllCards').onclick = function () { printOrganizingCommitteeCards(filteredOrg, state.cardPrintLayout); };
      }
      if (document.getElementById('btnOrgPrintAllCerts')) {
        document.getElementById('btnOrgPrintAllCerts').onclick = function () { printCertificates(filteredOrg.map(buildOrgCert), 'เกียรติบัตรกรรมการจัดงาน (A4 แนวนอน)'); };
      }
      if (document.getElementById('orgSearchInp')) {
        document.getElementById('orgSearchInp').oninput = function (e) {
          const val = e.target.value;
          const pos = e.target.selectionStart || val.length;
          state.orgCommitteeSearch = val;
          renderAdminCompManage(main);
          const inp = document.getElementById('orgSearchInp');
          if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (err) {} }
        };
      }
      main.querySelectorAll('[data-org-card]').forEach(function (btn) {
        btn.onclick = function () {
          const found = allOrg.find(function (m) { return m.id === btn.getAttribute('data-org-card'); });
          if (found) printOrganizingCommitteeCards([found], state.cardPrintLayout);
        };
      });
      main.querySelectorAll('[data-org-cert]').forEach(function (btn) {
        btn.onclick = function () {
          const found = allOrg.find(function (m) { return m.id === btn.getAttribute('data-org-cert'); });
          if (found) printCertificates([buildOrgCert(found)], 'เกียรติบัตรกรรมการจัดงาน - ' + found.name);
        };
      });
      main.querySelectorAll('[data-org-edit]').forEach(function (btn) {
        btn.onclick = function () {
          const found = allOrg.find(function (m) { return m.id === btn.getAttribute('data-org-edit'); });
          if (!found) return;
          state.orgCommitteeForm = {
            id: found.id,
            name: found.name || '',
            position: found.position || 'กรรมการจัดงาน',
            duty: found.duty || '',
            organization: found.organization || '',
            phone: found.phone || '',
            photoUrl: found.photoUrl || '',
          };
          state.orgCommitteeModalOpen = true;
          renderAdminCompManage(main);
        };
      });
      main.querySelectorAll('[data-org-del]').forEach(function (btn) {
        btn.onclick = function () {
          const found = allOrg.find(function (m) { return m.id === btn.getAttribute('data-org-del'); });
          if (!found) return;
          state.orgCommitteeDeleteTarget = found;
          renderAdminCompManage(main);
        };
      });
      if (document.getElementById('btnOrgModalClose')) {
        document.getElementById('btnOrgModalClose').onclick = function () { state.orgCommitteeModalOpen = false; renderAdminCompManage(main); };
      }
      if (document.getElementById('btnOrgCancel')) {
        document.getElementById('btnOrgCancel').onclick = function () { state.orgCommitteeModalOpen = false; renderAdminCompManage(main); };
      }
      if (document.getElementById('orgPhotoInp')) {
        document.getElementById('orgPhotoInp').onchange = async function (e) {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          try {
            state.orgCommitteeForm.name = (document.getElementById('orgNameInp') || {}).value || state.orgCommitteeForm.name;
            state.orgCommitteeForm.position = (document.getElementById('orgPosInp') || {}).value || state.orgCommitteeForm.position;
            state.orgCommitteeForm.phone = (document.getElementById('orgPhoneInp') || {}).value || state.orgCommitteeForm.phone;
            state.orgCommitteeForm.duty = (document.getElementById('orgDutyInp') || {}).value || state.orgCommitteeForm.duty;
            state.orgCommitteeForm.organization = (document.getElementById('orgSchoolInp') || {}).value || state.orgCommitteeForm.organization;
            state.orgCommitteeForm.photoUrl = await compressImageFile(f, 640, 0.82);
            renderAdminCompManage(main);
          } catch (err) {
            showToast('ไม่สามารถอ่านไฟล์รูปภาพได้', 'error');
          }
        };
      }
      if (document.getElementById('btnOrgRemovePhoto')) {
        document.getElementById('btnOrgRemovePhoto').onclick = function () {
          state.orgCommitteeForm.photoUrl = '';
          renderAdminCompManage(main);
        };
      }
      if (document.getElementById('orgCommitteeForm')) {
        document.getElementById('orgCommitteeForm').onsubmit = async function (e) {
          e.preventDefault();
          const nameVal = ((document.getElementById('orgNameInp') || {}).value || '').trim();
          if (!nameVal) { showToast('กรุณากรอกชื่อ-นามสกุลกรรมการจัดงาน', 'error'); return; }
          state.orgCommitteeSaving = true;
          try {
            const res = await apiCall('save_organizing_committee', {
              id: state.orgCommitteeForm.id || undefined,
              name: nameVal,
              position: ((document.getElementById('orgPosInp') || {}).value || '').trim() || 'กรรมการจัดงาน',
              phone: ((document.getElementById('orgPhoneInp') || {}).value || '').trim(),
              duty: ((document.getElementById('orgDutyInp') || {}).value || '').trim(),
              organization: ((document.getElementById('orgSchoolInp') || {}).value || '').trim(),
              photoUrl: state.orgCommitteeForm.photoUrl || '',
            });
            state.orgCommitteeModalOpen = false;
            showToast(res.message || 'บันทึกข้อมูลกรรมการจัดงานเรียบร้อยแล้ว');
          } catch (err) {
            showToast(err.message || 'ไม่สามารถบันทึกข้อมูลกรรมการจัดงานได้', 'error');
          } finally {
            state.orgCommitteeSaving = false;
            renderAll();
          }
        };
      }
      if (document.getElementById('btnOrgDelCancel')) {
        document.getElementById('btnOrgDelCancel').onclick = function () { state.orgCommitteeDeleteTarget = null; renderAdminCompManage(main); };
      }
      if (document.getElementById('btnOrgDelConfirm')) {
        document.getElementById('btnOrgDelConfirm').onclick = async function () {
          const target = state.orgCommitteeDeleteTarget;
          state.orgCommitteeDeleteTarget = null;
          if (!target) { renderAdminCompManage(main); return; }
          try {
            const res = await apiCall('delete_organizing_committee', { id: target.id });
            showToast(res.message || 'ลบรายชื่อกรรมการจัดงานเรียบร้อยแล้ว');
          } catch (err) {
            showToast(err.message || 'ไม่สามารถลบรายชื่อได้', 'error');
          }
          renderAll();
        };
      }
    }
    if (activeTab === 'dharma-omr') {
      if (document.getElementById('dharmaManageLvlSel')) {
        document.getElementById('dharmaManageLvlSel').onchange = function (e) {
          state.dharmaManageLevel = e.target.value;
          state.dharmaPrintMenuOpen = false;
          renderAdminCompManage(main);
        };
      }
      if (document.getElementById('btnDharmaManageCfg')) {
        document.getElementById('btnDharmaManageCfg').onclick = function () {
          state.dharmaPrintMenuOpen = false;
          openDharmaConfigModal(resolvedDharmaManageLevel);
        };
      }
      if (document.getElementById('btnDharmaManagePrintToggle')) {
        document.getElementById('btnDharmaManagePrintToggle').onclick = function (e) {
          e.stopPropagation();
          state.dharmaPrintMenuOpen = !state.dharmaPrintMenuOpen;
          renderAdminCompManage(main);
        };
      }
      if (document.getElementById('btnDharmaManagePrintLvl')) {
        document.getElementById('btnDharmaManagePrintLvl').onclick = function () {
          state.dharmaPrintMenuOpen = false;
          renderAdminCompManage(main);
          printAllDharmaTeamAnswerSheets(resolvedDharmaManageLevel);
        };
      }
      if (document.getElementById('btnDharmaManagePrintAll')) {
        document.getElementById('btnDharmaManagePrintAll').onclick = function () {
          state.dharmaPrintMenuOpen = false;
          renderAdminCompManage(main);
          printAllDharmaTeamAnswerSheets('ทั้งหมด');
        };
      }
      if (document.getElementById('btnDharmaManagePrintBlank')) {
        document.getElementById('btnDharmaManagePrintBlank').onclick = function () {
          state.dharmaPrintMenuOpen = false;
          renderAdminCompManage(main);
          printBlankDharmaAnswerSheet(resolvedDharmaManageLevel);
        };
      }
      if (document.getElementById('btnDharmaManageScanOmr')) {
        document.getElementById('btnDharmaManageScanOmr').onclick = function () {
          state.dharmaPrintMenuOpen = false;
          openDharmaOmrScannerForLevel(resolvedDharmaManageLevel, null);
        };
      }
      main.querySelectorAll('[data-dharma-omr-filter]').forEach(function (btn) {
        btn.onclick = function () {
          state.dharmaScoreFilter = btn.getAttribute('data-dharma-omr-filter') || 'all';
          renderAdminCompManage(main);
        };
      });
      main.querySelectorAll('.dharma-omr-print-one').forEach(function (btn) {
        btn.onclick = function () {
          const regId = btn.getAttribute('data-reg');
          const regItem = state.registrations.find(function (r) { return r.id === regId; });
          if (regItem) printBlankDharmaAnswerSheet(resolvedDharmaManageLevel, regItem);
        };
      });
      main.querySelectorAll('.dharma-omr-grade').forEach(function (btn) {
        btn.onclick = function () {
          const regId = btn.getAttribute('data-reg');
          if (regId) openAdminDharmaGradeModal(regId);
        };
      });
    }
    if (activeTab === 'summary') {
      document.getElementById('regSumViewAct').onclick = function () { state.regSummaryViewMode = 'activity'; state.regSummaryInspectTarget = null; renderAll(); };
      document.getElementById('regSumViewLvl').onclick = function () { state.regSummaryViewMode = 'level'; state.regSummaryInspectTarget = null; renderAll(); };
      document.getElementById('regSumLevelSel').onchange = function (e) { state.regSummaryLevelFilter = e.target.value; state.regSummaryInspectTarget = null; renderAll(); };
      document.getElementById('regSumStatusSel').onchange = function (e) { state.regSummaryStatusFilter = e.target.value; renderAll(); };
      document.getElementById('regSumSearchInp').oninput = function (e) {
        state.regSummarySearch = e.target.value;
        const pos = e.target.selectionStart || 0;
        renderAll();
        const inp = document.getElementById('regSumSearchInp');
        if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
      };
      document.getElementById('btnExportRegSumCsv').onclick = function () {
        const isLvlMode = state.regSummaryViewMode === 'level';
        const escCsv = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; };
        const hdr = isLvlMode
          ? ['ลำดับ', 'กิจกรรมการแข่งขัน', 'ระดับชั้น', 'โรงเรียนที่สมัคร', 'ทีมสมัครทั้งหมด', 'ผู้เข้าแข่งขัน (คน)', 'ครูผู้ฝึกสอน (คน)', 'ลงทะเบียนแล้ว (ทีม)', 'รอลงทะเบียน (ทีม)', 'ไม่เข้าร่วม (ทีม)', 'ร้อยละลงทะเบียน (%)', 'กรรมการ (ท่าน)']
          : ['ลำดับ', 'กิจกรรมการแข่งขัน', 'ประเภท', 'จำนวนระดับ', 'โรงเรียนที่สมัคร', 'ทีมสมัครทั้งหมด', 'ผู้เข้าแข่งขัน (คน)', 'ครูผู้ฝึกสอน (คน)', 'ลงทะเบียนแล้ว (ทีม)', 'รอลงทะเบียน (ทีม)', 'ไม่เข้าร่วม (ทีม)', 'ร้อยละลงทะเบียน (%)', 'กรรมการ (ท่าน)'];
        const lines = [hdr.map(escCsv).join(',')];
        summaryExportRows.forEach(function (row, idx) {
          const vals = isLvlMode
            ? [idx + 1, row.comp.name, row.level, row.schoolCount, row.teamsCount, row.studentCount, row.coachCount, row.checkedInCount, row.pendingCount, row.absentCount, row.checkedInPct, row.judgeCount]
            : [row.index, row.comp.name, row.comp.type, row.comp.levels.length, row.schoolCount, row.teamsCount, row.studentCount, row.coachCount, row.checkedInCount, row.pendingCount, row.absentCount, row.checkedInPct, row.judgeCount];
          lines.push(vals.map(escCsv).join(','));
        });
        const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'registration-summary-' + state.regSummaryViewMode + '.csv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('ส่งออกไฟล์สรุปการลงทะเบียน (CSV) เรียบร้อยแล้ว');
      };
      main.querySelectorAll('.reg-sum-inspect').forEach(function (btn) {
        btn.onclick = function () {
          const cId = btn.getAttribute('data-comp');
          const lv = btn.getAttribute('data-lvl');
          openRegSummaryInspectModal(cId, lv);
        };
      });
      main.querySelectorAll('.reg-sum-go-sheets').forEach(function (btn) {
        btn.onclick = function () {
          state.adminCompManageId = btn.getAttribute('data-comp');
          state.adminCompManageLevel = btn.getAttribute('data-lvl') || 'ทั้งหมด';
          state.adminCompManageTab = 'sheets';
          renderAll();
        };
      });
    }
    if (document.getElementById('admCritComp')) {
      document.getElementById('admCritComp').onchange = function (e) { state.adminCompManageId = e.target.value; state.editingCriterionIdx = null; renderAll(); };
      document.getElementById('btnResetCrit').onclick = function () {
        openConfirmModal(
          'ยืนยันคืนค่าเกณฑ์เริ่มต้น',
          'ต้องการคืนค่าเกณฑ์การตัดสินของ "' + comp.name + '" กลับเป็นค่าเริ่มต้นใช่หรือไม่?',
          async function () {
            try { const res = await apiCall('reset_criteria', { competitionId: comp.id }); state.editingCriterionIdx = null; showToast(res.message); renderAll(); }
            catch (err) { showToast(err.message, 'error'); }
          },
          'ยืนยันคืนค่าเริ่มต้น'
        );
      };
      if (document.getElementById('btnCancelCritEdit')) {
        document.getElementById('btnCancelCritEdit').onclick = function () { state.editingCriterionIdx = null; renderAll(); };
      }
      document.getElementById('addCritForm').onsubmit = async function (e) {
        e.preventDefault();
        const label = document.getElementById('newCritLabel').value.trim();
        const max = Number(document.getElementById('newCritMax').value);
        if (!label || !max || max <= 0) return;
        let next = crit.slice();
        if (state.editingCriterionIdx !== null && next[state.editingCriterionIdx]) {
          next[state.editingCriterionIdx] = { key: next[state.editingCriterionIdx].key, label: label, max: max };
        } else {
          next.push({ key: 'c_' + Date.now(), label: label, max: max });
        }
        try {
          const res = await apiCall('save_criteria', { competitionId: comp.id, criteria: next });
          state.editingCriterionIdx = null;
          showToast(res.message); renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
      main.querySelectorAll('.crit-edit').forEach(function (btn) {
        btn.onclick = function () {
          const idx = Number(btn.getAttribute('data-idx'));
          openCriterionEditModal(comp, crit, idx);
        };
      });
      main.querySelectorAll('.crit-del').forEach(function (btn) {
        btn.onclick = function () {
          const idx = Number(btn.getAttribute('data-idx'));
          const targetCrit = crit[idx];
          openConfirmModal(
            'ยืนยันลบเกณฑ์การตัดสิน',
            'ต้องการลบหัวข้อเกณฑ์ "' + (targetCrit ? targetCrit.label : ('ข้อที่ ' + (idx + 1))) + '" ใช่หรือไม่?',
            async function () {
              const next = crit.filter(function (_x, i) { return i !== idx; });
              try {
                const res = await apiCall('save_criteria', { competitionId: comp.id, criteria: next });
                if (state.editingCriterionIdx === idx) state.editingCriterionIdx = null;
                showToast(res.message); renderAll();
              } catch (err) { showToast(err.message, 'error'); }
            }
          );
        };
      });
    }
    if (activeTab === 'cert-registry') {
      const cfg = mergeClientCertConfig(state.certNumberConfig);
      const filteredEntries = state._certRegFiltered || [];
      const updateCertPreview = function () {
        if (!state.certConfigDraft) state.certConfigDraft = mergeClientCertConfig(cfg);
        state.certConfigDraft.prefix = document.getElementById('certCfgPrefix').value;
        state.certConfigDraft.year = document.getElementById('certCfgYear').value;
        state.certConfigDraft.digits = Number(document.getElementById('certCfgDigits').value) || 3;
        main.querySelectorAll('.cert-cfg-code').forEach(function (inp) {
          state.certConfigDraft.codes[inp.getAttribute('data-cat')] = inp.value;
        });
        main.querySelectorAll('.cert-cfg-start').forEach(function (inp) {
          state.certConfigDraft.startSeq[inp.getAttribute('data-cat')] = Math.max(1, Number(inp.value) || 1);
        });
        main.querySelectorAll('.cert-cfg-preview').forEach(function (el) {
          const cat = el.getAttribute('data-cat');
          el.textContent = P.formatCertNumber(state.certConfigDraft.codes[cat] || cat, state.certConfigDraft.startSeq[cat] || 1, state.certConfigDraft);
        });
      };
      document.getElementById('certCfgPrefix').oninput = updateCertPreview;
      document.getElementById('certCfgYear').oninput = updateCertPreview;
      document.getElementById('certCfgDigits').onchange = updateCertPreview;
      main.querySelectorAll('.cert-cfg-code, .cert-cfg-start').forEach(function (inp) {
        inp.oninput = updateCertPreview;
      });
      document.getElementById('certConfigForm').onsubmit = async function (e) {
        e.preventDefault();
        updateCertPreview();
        try {
          const res = await apiCall('save_cert_config', state.certConfigDraft);
          showToast(res.message); renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
      document.getElementById('btnResetCertConfig').onclick = function () {
        openConfirmModal(
          'ยืนยันคืนค่ารูปแบบเลขที่มาตรฐาน',
          'ต้องการคืนค่าคำนำหน้า (จอ.0010.มฆ), ปี (2570), รหัสประเภท (ผข/คฝ/ผอ/รร/กต) และเลขเริ่มต้น (1) ใช่หรือไม่?',
          async function () {
            try {
              const res = await apiCall('reset_cert_config', { clearOverrides: false });
              showToast(res.message); renderAll();
            } catch (err) { showToast(err.message, 'error'); }
          },
          'ยืนยันคืนค่ามาตรฐาน'
        );
      };
      main.querySelectorAll('.cert-cat-filter').forEach(function (btn) {
        btn.onclick = function () {
          const cat = btn.getAttribute('data-cat');
          state.certRegistryTypeFilter = state.certRegistryTypeFilter === cat ? 'all' : cat;
          renderAll();
        };
      });
      document.getElementById('certRegTypeSel').onchange = function (e) { state.certRegistryTypeFilter = e.target.value; renderAll(); };
      document.getElementById('certRegSchSel').onchange = function (e) { state.certRegistrySchoolFilter = e.target.value; renderAll(); };
      document.getElementById('certRegCompSel').onchange = function (e) { state.certRegistryCompFilter = e.target.value; renderAll(); };
      document.getElementById('certRegSearchInp').oninput = function (e) {
        state.certRegistrySearch = e.target.value;
        const pos = e.target.selectionStart || 0;
        renderAll();
        const inp = document.getElementById('certRegSearchInp');
        if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
      };
      document.getElementById('btnExportCertRegistryCsv').onclick = function () {
        const escCsv = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
        const hdr = ['ลำดับ', 'เลขที่เกียรติบัตร', 'ประเภท', 'ชื่อผู้ได้รับเกียรติบัตร', 'โรงเรียน / ตำแหน่ง', 'กิจกรรมการแข่งขัน', 'ระดับชั้น', 'รายละเอียด / ผลการแข่งขัน', 'รูปแบบเลขที่'];
        const lines = [hdr.map(escCsv).join(',')];
        filteredEntries.forEach(function (it, idx) {
          lines.push([
            idx + 1,
            it.certNumber,
            it.recipientTypeLabel || '',
            it.recipientName,
            it.certType === 'judge' ? it.roleLabel : (it.schoolName || '-'),
            it.activityName || '-',
            it.levelName || '-',
            it.line3Activity || '-',
            it.isOverridden ? 'กำหนดเอง' : 'อัตโนมัติ'
          ].map(escCsv).join(','));
        });
        const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'certificate-registry-' + state.certRegistryTypeFilter + '.csv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('ส่งออกทะเบียนเลขที่เกียรติบัตร (' + filteredEntries.length + ' รายการ) เรียบร้อยแล้ว');
      };
      document.getElementById('btnPrintCertRegistry').onclick = function () {
        if (filteredEntries.length === 0) { showToast('ไม่มีรายการทะเบียนเลขที่เกียรติบัตรสำหรับพิมพ์', 'error'); return; }
        const typeLabelMap = { all: 'ทุกประเภท', student: 'ผู้เข้าแข่งขัน', coach: 'ครูผู้ฝึกสอน', director: 'ผู้อำนวยการโรงเรียน', school: 'โรงเรียน', judge: 'กรรมการตัดสิน', organizer: 'กรรมการจัดงาน' };
        const tLabel = typeLabelMap[state.certRegistryTypeFilter] || 'ทุกประเภท';
        const rowsHtml = filteredEntries.map(function (it, idx) {
          return '<tr>' +
            '<td style="text-align:center;">' + (idx + 1) + '</td>' +
            '<td style="white-space:nowrap;font-weight:400;">' + esc(it.certNumber) + (it.isOverridden ? ' <span style="font-size:9pt;color:#b45309;">(กำหนดเอง)</span>' : '') + '</td>' +
            '<td style="white-space:nowrap;">' + esc(it.recipientTypeLabel || '') + '</td>' +
            '<td style="font-weight:600;">' + esc(it.recipientName) + '</td>' +
            '<td>' + esc(it.certType === 'judge' ? it.roleLabel : (it.schoolName || '-')) + '</td>' +
            '<td>' + esc(it.activityName ? (it.activityName + (it.levelName ? (' (' + it.levelName + ')') : '')) : it.line3Activity) + '</td>' +
          '</tr>';
        }).join('');
        const bodyHtml =
          '<div style="font-family:\'Sarabun\',sans-serif;color:#0f172a;">' +
            '<div style="text-align:center;margin-bottom:14px;">' +
              '<div style="font-size:16pt;font-weight:700;">ทะเบียนคุมเลขที่เกียรติบัตร (' + esc(tLabel) + ')</div>' +
              '<div style="font-size:11.5pt;color:#475569;margin-top:2px;">งานสัปดาห์ส่งเสริมวันสำคัญทางพระพุทธศาสนา วันมาฆบูชา ครั้งที่ ๑๔ ประจำปี ' + esc(cfg.year) + ' • รวมทั้งหมด ' + filteredEntries.length + ' ฉบับ</div>' +
            '</div>' +
            '<table style="width:100%;border-collapse:collapse;font-size:10.5pt;">' +
              '<thead><tr style="background:#f1f5f9;">' +
                '<th style="border:1px solid #cbd5e1;padding:6px 8px;width:48px;text-align:center;">ลำดับ</th>' +
                '<th style="border:1px solid #cbd5e1;padding:6px 8px;text-align:left;">เลขที่เกียรติบัตร</th>' +
                '<th style="border:1px solid #cbd5e1;padding:6px 8px;text-align:left;">ประเภท</th>' +
                '<th style="border:1px solid #cbd5e1;padding:6px 8px;text-align:left;">ชื่อผู้ได้รับเกียรติบัตร</th>' +
                '<th style="border:1px solid #cbd5e1;padding:6px 8px;text-align:left;">โรงเรียน / ตำแหน่ง</th>' +
                '<th style="border:1px solid #cbd5e1;padding:6px 8px;text-align:left;">รายการ / รายละเอียด</th>' +
              '</tr></thead>' +
              '<tbody>' + rowsHtml + '</tbody>' +
            '</table>' +
          '</div>';
        openPreview('ทะเบียนคุมเลขที่เกียรติบัตร (' + tLabel + ')', bodyHtml, 'A4 landscape', 'td{border:1px solid #cbd5e1;padding:5px 8px;vertical-align:top;}');
      };
      main.querySelectorAll('.cert-ov-edit').forEach(function (btn) {
        btn.onclick = function () {
          const key = btn.getAttribute('data-key');
          const found = filteredEntries.find(function (x) { return x.registryKey === key; });
          if (found) openCertOverrideEditModal(found);
        };
      });
      main.querySelectorAll('.cert-ov-reset').forEach(function (btn) {
        btn.onclick = async function () {
          const key = btn.getAttribute('data-key');
          try {
            const res = await apiCall('save_cert_override', { key: key, certNumber: '' });
            showToast(res.message); renderAll();
          } catch (err) { showToast(err.message, 'error'); }
        };
      });
      main.querySelectorAll('.cert-reg-print-one').forEach(function (btn) {
        btn.onclick = function () {
          const rKey = btn.getAttribute('data-rkey');
          const found = filteredEntries.find(function (x) { return x.registryKey === rKey; });
          if (found) printCertificates([found], 'เกียรติบัตร' + (found.recipientTypeLabel || '') + ' - ' + found.recipientName);
        };
      });
    }
  }

  function renderScoreEntry(main) {
    if (state.authSession.role !== 'admin' && state.authSession.role !== 'manager') {
      main.innerHTML = '<div class="card">สำหรับผู้ดูแลระบบหรือผู้จัดการแข่งขันเท่านั้น</div>';
      return;
    }
    const comp = getComp(state.scoreEntryCompId) || state.competitions[0];
    const resolvedLevel = (comp.levels || []).indexOf(state.scoreEntryLevel) !== -1 ? state.scoreEntryLevel : (comp.levels[0] || '');
    state.scoreEntryCompId = comp.id;
    state.scoreEntryLevel = resolvedLevel;
    const isTwoRound = isTwoRoundComp(comp.id);
    const seFinalistLimit = isTwoRound ? getFinalistLimit(comp.id, resolvedLevel) : 10;
    const isDharmaQuiz = comp.id === 'comp-7';
    const activeRound = state.scoreEntryRound === 'final' ? 'final' : 'qualifying';
    const metaKey = comp.id + '__' + resolvedLevel;
    const currentMeta = state.evalMeta[metaKey] || { status: 'pending', approved: false };
    const isApproved = Boolean(currentMeta.approved);

    const assignedJudges = state.judges.filter(function (j) {
      return isSameJudgePanelComp(j.competitionId, comp.id) && String(j.level || '').trim() === resolvedLevel.trim();
    });
    const scoreEntryJudges = assignedJudges;
    const dharmaCfg = isDharmaQuiz ? getResolvedDharmaConfig(resolvedLevel) : null;
    const levelRegs = state.registrations.filter(function (r) {
      return r.competitionId === comp.id && String(r.level || '').trim() === resolvedLevel.trim();
    });
    const rawActiveRegs = levelRegs.filter(function (r) { return !state.absentRegs[r.id]; });
    const absentCount = levelRegs.length - rawActiveRegs.length;
    const activeOrderRound = (isTwoRound && activeRound === 'final') ? 'final' : 'qualifying';
    const seOrderRes = sortRegsByCompetitionOrder(rawActiveRegs, comp.id, resolvedLevel, activeOrderRound);
    const activeRegs = seOrderRes.orderedRegs;
    const seDrawRecord = seOrderRes.drawRecord;
    const seDrawnPosByRegId = seOrderRes.drawnPositionByRegId;

    const rankedList = buildCompetitionRankedList(comp.id, resolvedLevel);
    const scoreEntryTies = detectTop5Ties(rankedList);
    const qualRankMap = {};
    rankedList.forEach(function (e) { if (e.qualifyingRank !== null) qualRankMap[e.reg.id] = e.qualifyingRank; });

    function getStoredScore(regId, judgeId) {
      if (isDharmaQuiz) {
        const obj = state.scores[regId] || {};
        const keys = Object.keys(obj);
        if (keys.length === 0) return undefined;
        return obj[keys[0]];
      }
      if (isTwoRound) {
        const rs = state.roundScores[regId] || {};
        const hasRoundStore = Boolean(state.roundScores[regId]);
        return activeRound === 'final'
          ? (rs.final ? rs.final[judgeId] : undefined)
          : ((rs.qualifying && rs.qualifying[judgeId] !== undefined) ? rs.qualifying[judgeId] : (!hasRoundStore && state.scores[regId] ? state.scores[regId][judgeId] : undefined));
      }
      return state.scores[regId] ? state.scores[regId][judgeId] : undefined;
    }
    function getCellVal(regId, judgeId) {
      if (state.scoreEntryDrafts[regId] && Object.prototype.hasOwnProperty.call(state.scoreEntryDrafts[regId], judgeId)) {
        return String(state.scoreEntryDrafts[regId][judgeId]);
      }
      const s = getStoredScore(regId, judgeId);
      return s !== undefined && s !== null ? String(s) : '';
    }
    function calcRowAvg(regId) {
      if (isDharmaQuiz) {
        const vStr = getCellVal(regId, '__direct__').trim();
        if (vStr !== '' && Number.isFinite(Number(vStr))) return Number(vStr).toFixed(2);
        return '-';
      }
      const targetReg = activeRegs.find(function (x) { return x.id === regId; });
      let sum = 0; let cnt = 0;
      scoreEntryJudges.forEach(function (j) {
        if ((state.recusedJudges[regId] && state.recusedJudges[regId][j.id]) || isJudgeOwnSchoolRestricted(j, targetReg)) return;
        const vStr = getCellVal(regId, j.id).trim();
        if (vStr !== '') {
          const n = Number(vStr);
          if (Number.isFinite(n)) {
            sum += n;
            cnt += 1;
          }
        }
      });
      return cnt > 0 ? (sum / cnt).toFixed(2) : '-';
    }

    const dharmaGradedCount = isDharmaQuiz
      ? activeRegs.filter(function (r) {
          const hasSheet = Boolean(state.dharmaQuizSheets && state.dharmaQuizSheets[r.id]);
          const hasScore = Object.keys(state.scores[r.id] || {}).some(function (k) {
            const v = state.scores[r.id][k];
            return typeof v === 'number' && !Number.isNaN(v);
          });
          return hasSheet || hasScore;
        }).length
      : 0;

    const filteredScoreEntryRegs =
      isDharmaQuiz && state.dharmaScoreFilter !== 'all'
        ? activeRegs.filter(function (r) {
            const hasSheet = Boolean(state.dharmaQuizSheets && state.dharmaQuizSheets[r.id]);
            const hasScore = Object.keys(state.scores[r.id] || {}).some(function (k) {
              const v = state.scores[r.id][k];
              return typeof v === 'number' && !Number.isNaN(v);
            });
            const isGraded = hasSheet || hasScore;
            return state.dharmaScoreFilter === 'graded' ? isGraded : !isGraded;
          })
        : activeRegs;

    const judgeHeaders = isDharmaQuiz
      ? '<th style="min-width:170px;">สถานะ / ผู้ตรวจข้อสอบ</th><th style="text-align:center;min-width:140px;">กรอกคะแนนปกติ (0–100)</th>'
      : scoreEntryJudges.map(function (j, jIdx) {
          return '<th style="text-align:center;min-width:135px;">กรรมการ ' + (jIdx + 1) + '<div style="font-size:11px;font-weight:500;color:#64748b;">' + esc(j.name) + '</div></th>';
        }).join('');

    const rowsHtml = filteredScoreEntryRegs.map(function (r, idx) {
      const sch = getSchool(r.schoolId);
      const isChk = isRegCheckedIn(r.id);
      const qRank = qualRankMap[r.id];
      const rowTieGroup = scoreEntryTies.tiedByRegId[r.id] || null;
      const savedTieNote = String(state.tieBreakNotes[r.id] || '');
      const draftTieNote = Object.prototype.hasOwnProperty.call(state.tieNoteDrafts, r.id)
        ? state.tieNoteDrafts[r.id]
        : savedTieNote;
      const savedSheet = isDharmaQuiz && state.dharmaQuizSheets ? state.dharmaQuizSheets[r.id] : null;
      const dharmaScoreKeys = isDharmaQuiz ? Object.keys(state.scores[r.id] || {}) : [];
      const dharmaFirstGraderId = dharmaScoreKeys[0] || '';
      const dharmaFirstGraderObj = dharmaFirstGraderId ? state.judges.find(function (j) { return j.id === dharmaFirstGraderId; }) : null;
      const dharmaGraderLabel = (savedSheet && savedSheet.gradedByName) || (dharmaFirstGraderObj && dharmaFirstGraderObj.name) || (dharmaFirstGraderId === '__direct__' ? 'ผู้ดูแลระบบ' : (dharmaFirstGraderId === 'admin' ? 'ผู้ดูแลระบบ' : dharmaFirstGraderId));
      const dharmaStatusCell = isDharmaQuiz
        ? '<td id="seDharmaLive_' + esc(r.id) + '">' + buildSeDharmaLiveHtml(r.id) + '</td>'
        : '';
      const seLiveInfo = isDharmaQuiz ? getDharmaTeamGradingStatus(r.id) : null;
      const seClaimDisabled = Boolean(seLiveInfo && seLiveInfo.isClaimedByOther);
      const judgeInputs = isDharmaQuiz
        ? dharmaStatusCell + '<td style="text-align:center;"><input type="number" min="0" max="100" step="0.01" class="input se-inp" style="width:104px;text-align:center;font-weight:700;" data-reg="' + esc(r.id) + '" data-jdg="__direct__" value="' + esc(getCellVal(r.id, '__direct__')) + '" placeholder="0-100"' + ((isApproved || seClaimDisabled) ? ' disabled' : '') + ' /></td>'
        : scoreEntryJudges.map(function (j) {
            const isRestrictedJudge = Boolean((state.recusedJudges[r.id] && state.recusedJudges[r.id][j.id]) || isJudgeOwnSchoolRestricted(j, r));
            if (isRestrictedJudge) {
              return '<td style="text-align:center;"><span class="badge badge-amber">จำกัดสิทธิ์ (โรงเรียนตน)</span></td>';
            }
            return '<td style="text-align:center;"><input type="number" min="0" max="100" step="0.01" class="input se-inp" style="width:96px;text-align:center;font-weight:700;" data-reg="' + esc(r.id) + '" data-jdg="' + esc(j.id) + '" value="' + esc(getCellVal(r.id, j.id)) + '" placeholder="0-100"' + (isApproved ? ' disabled' : '') + ' /></td>';
          }).join('');
      const tieNoteBlock = (rowTieGroup || savedTieNote !== '')
        ? '<div style="margin-top:8px;padding:8px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;">' +
            '<div style="font-size:11px;font-weight:700;color:#92400e;margin-bottom:4px;">หมายเหตุการตัดสิน (กรณีคะแนนเท่ากัน):</div>' +
            '<div class="row-wrap" style="gap:6px;">' +
              '<input type="text" maxlength="500" class="input se-tie-note-inp" data-reg="' + esc(r.id) + '" style="flex:1;min-width:170px;padding:5px 8px;font-size:12px;" value="' + esc(draftTieNote) + '" placeholder="ระบุเหตุผล/ผลการตัดสินชี้ขาด..."' + (isApproved ? ' disabled' : '') + ' />' +
              (!isApproved ? '<button type="button" class="btn btn-amber btn-xs se-save-tie-note" data-reg="' + esc(r.id) + '">💾 บันทึกหมายเหตุ</button>' : '') +
            '</div>' +
          '</div>'
        : '';
      const seDrawnPos = seDrawnPosByRegId[r.id];
      return '<tr style="' + (rowTieGroup ? 'background:#fff1f2;' : '') + '">' +
        '<td style="text-align:center;font-weight:700;">' + (idx + 1) + '</td>' +
        '<td><strong>' + esc(sch ? sch.name : '-') + '</strong> ' +
          (seDrawnPos ? '<span class="badge badge-sky">ลำดับแข่งขันที่ ' + seDrawnPos + '</span> ' : '') +
          (isChk ? '<span class="badge badge-emerald">รายงานตัวแล้ว</span>' : '<span class="badge badge-slate">ยังไม่รายงานตัว</span>') +
          (isTwoRound && qRank ? ' <span class="badge badge-amber">คัดเลือก #' + qRank + '</span>' : '') +
          (rowTieGroup ? ' <span class="badge badge-rose">⚠️ คะแนน 1–5 เท่ากัน (' + esc(rowTieGroup.scoreText) + ')</span>' : '') +
          '<div style="font-size:12px;color:#475569;margin-top:2px;">' + esc((r.students || []).map(function (s) { return s.name; }).join(', ') || '-') + '</div>' +
          tieNoteBlock +
        '</td>' +
        judgeInputs +
        '<td style="text-align:center;font-weight:800;color:#047857;" class="tabular-nums" id="seAvg_' + esc(r.id) + '">' + calcRowAvg(r.id) + '</td>' +
        '<td style="text-align:right;white-space:nowrap;">' +
          (isDharmaQuiz
            ? '<button type="button" class="btn btn-sky btn-xs se-dharma-grade" data-reg="' + esc(r.id) + '" style="margin-right:4px;">📝 ' + (savedSheet ? 'ดูกระดาษ' : 'ตรวจกระดาษ') + '</button>'
            : '') +
          '<button type="button" class="btn btn-primary btn-xs se-save-one" data-reg="' + esc(r.id) + '"' + (isApproved ? ' disabled' : '') + '>💾 บันทึก</button>' +
        '</td>' +
      '</tr>';
    }).join('');

    const seTieAlertHtml = (scoreEntryTies.hasTop5Tie && !isApproved)
      ? '<div class="card-compact stack-sm" style="background:#fff1f2;border-color:#fda4af;color:#881337;">' +
          '<div style="font-size:13.5px;font-weight:800;">⚠️ พบคะแนนลำดับที่ 1–5 เท่ากัน — กรุณาแจ้งประธานกรรมการตัดสินจัดลำดับ 1–5 โดยคะแนนไม่เท่ากัน</div>' +
          '<div style="font-size:12px;">ระบบไม่อนุญาตให้แจ้งขออนุมัติหรืออนุมัติผลจนกว่าลำดับที่ 1–5 จะมีคะแนนไม่เท่ากันทุกทีม และสามารถระบุหมายเหตุการตัดสินในแต่ละทีมที่คะแนนเท่ากันได้ด้านล่าง</div>' +
          '<div class="row-wrap">' +
            scoreEntryTies.groups.map(function (grp) {
              return '<span class="badge badge-rose" style="background:#fff;color:#9f1239;border:1px solid #fecdd3;">คะแนน ' + esc(grp.scoreText) + ' (อันดับ ' + esc(grp.ranks.join(', ')) + '): ' +
                esc(grp.entries.map(function (e) { const s = getSchool(e.reg.schoolId); return s ? s.name : '-'; }).join(' / ')) + '</span>';
            }).join('') +
          '</div>' +
        '</div>'
      : '';

    const canSaveAnyScore = !isApproved && activeRegs.length > 0 && (isDharmaQuiz || scoreEntryJudges.length > 0);

    main.innerHTML =
      '<div class="stack">' +
        '<div class="card stack">' +
          '<div class="row-between">' +
            '<div><h2 style="margin:0;">📝 บันทึกผลคะแนนการแข่งขัน (รายทีม แยกตามกรรมการ)</h2><p style="margin:4px 0 0;font-size:13px;color:#64748b;">ผู้ดูแลระบบและผู้จัดการแข่งขันสามารถบันทึกหรือแก้ไขคะแนนรายทีมตามจำนวนกรรมการได้ จนกว่าจะอนุมัติผลการแข่งขัน</p></div>' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-primary" id="btnSaveAllScoreEntry"' + (canSaveAnyScore ? '' : ' disabled') + '>✓ บันทึกผลคะแนนทั้งหมด</button>' +
              (state.authSession.role === 'manager'
                ? '<button type="button" class="btn ' + (currentMeta.judgeCompleted ? 'btn-amber' : 'btn-dark') + '" id="btnManagerReqApprove"' + (isApproved ? ' disabled' : '') + '>' +
                    (currentMeta.judgeCompleted ? '🔔 แจ้งขออนุมัติแล้ว (คลิกยกเลิก)' : '🔔 แจ้งอนุมัติประกาศผลคะแนน') +
                  '</button>'
                : '') +
            '</div>' +
          '</div>' +
          '<div class="grid-2">' +
            '<div><label class="field-label">เลือกกิจกรรมการแข่งขัน</label><select class="select" id="seCompSel">' + state.competitions.map(function (c, i) { return '<option value="' + esc(c.id) + '"' + (c.id === comp.id ? ' selected' : '') + '>' + (i + 1) + '. ' + esc(c.name) + ' (' + esc(c.type) + ')</option>'; }).join('') + '</select></div>' +
            '<div><label class="field-label">เลือกระดับชั้น</label><select class="select" id="seLvlSel">' + comp.levels.map(function (l) { return '<option value="' + esc(l) + '"' + (l === resolvedLevel ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select></div>' +
          '</div>' +
          (isTwoRound
            ? '<div class="stack-sm" style="padding-top:4px;">' +
                '<div class="row-wrap">' +
                  '<span style="font-size:12.5px;font-weight:700;color:#475569;">รอบการบันทึกคะแนน:</span>' +
                  '<button type="button" class="tab-btn ' + (activeRound === 'qualifying' ? 'active-amber' : '') + '" id="btnSeRoundQual">รอบที่ 1: รอบคัดเลือก</button>' +
                  '<button type="button" class="tab-btn ' + (activeRound === 'final' ? 'active' : '') + '" id="btnSeRoundFinal">รอบที่ 2: รอบตัดสิน (ลำดับ 1–' + seFinalistLimit + ')</button>' +
                '</div>' +
                '<div class="row-wrap" style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:8px 12px;gap:8px;align-items:center;">' +
                  '<span style="font-size:12px;font-weight:700;color:#78350f;">🎯 จำนวนทีมเข้ารอบตัดสินจากรอบคัดเลือก:</span>' +
                  ALLOWED_FINALIST_LIMITS.map(function (lim) {
                    return '<button type="button" class="btn btn-xs ' + (seFinalistLimit === lim ? 'btn-amber' : 'btn-outline') + ' btn-se-finalist-limit" data-limit="' + lim + '"' + (isApproved ? ' disabled' : '') + '>' + lim + ' ทีม</button>';
                  }).join('') +
                  '<span style="font-size:11.5px;color:#92400e;">' + (isApproved ? 'ล็อกแล้ว (อนุมัติผลแล้ว)' : 'ปัจจุบันคัดเลือกอันดับ 1–' + seFinalistLimit + ' เข้ารอบตัดสิน') + '</span>' +
                '</div>' +
              '</div>'
            : '') +
          (isDharmaQuiz && dharmaCfg
            ? '<div class="dharma-toolbar">' +
                '<div class="dharma-toolbar-meta">' +
                  '<span class="dharma-toolbar-icon">📝</span>' +
                  '<div>' +
                    '<div style="font-size:13px;font-weight:800;color:#0f172a;">ตรวจข้อสอบตอบปัญหาธรรมะ <span class="badge badge-emerald" style="margin-left:6px;">🟢 ซิงค์สถานะทีมเรียลไทม์</span> <span id="dharmaLiveSyncClock" style="font-size:11px;font-weight:600;color:#047857;margin-left:4px;"></span></div>' +
                    '<div style="font-size:12px;color:#475569;margin-top:2px;" class="tabular-nums">' +
                      'ข้อสอบ <strong>' + dharmaCfg.questionCount + ' ข้อ</strong> (' + dharmaCfg.pointsPerQuestion + ' คะแนน/ข้อ) · เฉลยแล้ว <strong>' + dharmaCfg.answerKeyConfiguredCount + '/' + dharmaCfg.questionCount + ' ข้อ</strong> · ตรวจแล้ว <strong>' + dharmaGradedCount + '/' + activeRegs.length + ' ทีม</strong>' +
                    '</div>' +
                  '</div>' +
                '</div>' +
                '<div class="dharma-toolbar-actions">' +
                  (!isApproved ? '<button type="button" class="btn btn-primary btn-xs" id="btnSeDharmaOmrScan">📷 สแกนตรวจ OMR</button>' : '') +
                  '<button type="button" class="btn btn-outline btn-xs" id="btnSeGoDharmaManage">📋 ตั้งค่า/เฉลย/พิมพ์กระดาษคำตอบ</button>' +
                '</div>' +
              '</div>'
            : '') +
          (isApproved ? '<div class="card-compact" style="background:#ecfdf5;border-color:#a7f3d0;color:#065f46;font-weight:700;">🔒 ผู้ดูแลระบบอนุมัติผลการแข่งขันรายการนี้แล้ว ระบบล็อกการบันทึกและแก้ไขคะแนน</div>' : '') +
          ((currentMeta.judgeCompleted && !isApproved) ? '<div class="card-compact" style="background:#f0fdfa;border-color:#99f6e4;color:#0f766e;font-weight:700;">✓ แจ้งผลการตัดสิน/บันทึกคะแนนเสร็จสมบูรณ์แล้ว' + (currentMeta.judgeCompletedBy ? ' (โดย ' + esc(currentMeta.judgeCompletedBy) + ')' : '') + ' — รอผู้ดูแลระบบอนุมัติประกาศผล</div>' : '') +
          seTieAlertHtml +
        '</div>' +
        '<div class="card stack">' +
          '<div class="row-between" style="font-size:13px;color:#475569;flex-wrap:wrap;gap:10px;">' +
            '<div class="row-wrap" style="gap:10px;align-items:center;">' +
              '<div>ทีมที่เข้าร่วมบันทึกคะแนน: <strong class="tabular-nums">' + activeRegs.length + '</strong> ทีม' + (absentCount > 0 ? ' <span style="color:#be123c;font-weight:700;">(งดคิดคะแนน/ไม่เข้าร่วม ' + absentCount + ' ทีม)</span>' : '') +
                (seDrawRecord ? ' <span class="badge badge-sky">เรียงลำดับตามผลจับสลากของประธานกรรมการ</span>' : '') +
              '</div>' +
              (seDrawRecord ? '<button type="button" class="btn btn-outline btn-xs" id="btnSePrintCompOrder">🖨 พิมพ์ใบลำดับจับสลาก</button>' : '') +
              (isDharmaQuiz && activeRegs.length > 0
                ? '<div class="dharma-seg-filter">' +
                    '<button type="button" class="dharma-seg-btn' + (state.dharmaScoreFilter === 'all' ? ' active' : '') + '" data-dharma-filter="all">ทั้งหมด (' + activeRegs.length + ')</button>' +
                    '<button type="button" class="dharma-seg-btn' + (state.dharmaScoreFilter === 'pending' ? ' active-pending' : '') + '" data-dharma-filter="pending">รอตรวจ (' + Math.max(0, activeRegs.length - dharmaGradedCount) + ')</button>' +
                    '<button type="button" class="dharma-seg-btn' + (state.dharmaScoreFilter === 'graded' ? ' active-graded' : '') + '" data-dharma-filter="graded">ตรวจแล้ว (' + dharmaGradedCount + ')</button>' +
                  '</div>'
                : '') +
            '</div>' +
            '<div>' + (isDharmaQuiz ? 'กรรมการประจำกิจกรรม/ระดับนี้ (ช่วยกันตรวจได้ทุกท่าน): ' : 'กรรมการประจำกิจกรรม/ระดับนี้: ') + '<strong>' + assignedJudges.length + '</strong> ท่าน</div>' +
          '</div>' +
          (!isDharmaQuiz && scoreEntryJudges.length === 0
            ? '<div class="card-compact" style="background:#fffbeb;border-color:#fde68a;color:#92400e;text-align:center;padding:20px;font-weight:700;">ยังไม่มีรายชื่อกรรมการตัดสินในกิจกรรมและระดับชั้นนี้ กรุณาเพิ่มกรรมการที่เมนู &quot;จัดการระบบ (Admin)&quot; ก่อนบันทึกคะแนน</div>'
            : activeRegs.length === 0
            ? '<div class="card-compact" style="background:#f8fafc;color:#64748b;text-align:center;padding:20px;">ยังไม่มีทีมผู้เข้าแข่งขัน (หรือถูกแจ้งไม่เข้าร่วมทั้งหมด) ในกิจกรรมและระดับชั้นนี้</div>'
            : filteredScoreEntryRegs.length === 0
            ? '<div class="card-compact" style="background:#f8fafc;color:#64748b;text-align:center;padding:20px;">ไม่พบทีมในสถานะที่เลือก</div>'
            : '<div class="table-wrap"><table class="data-table"><thead><tr><th style="text-align:center;">ที่</th><th>โรงเรียน / ผู้เข้าแข่งขัน</th>' + judgeHeaders + '<th style="text-align:center;">' + (isDharmaQuiz ? 'คะแนนรวม (ไม่ต้องเฉลี่ย)' : 'คะแนนเฉลี่ย') + '</th><th style="text-align:right;">' + (isDharmaQuiz ? 'จัดการ / บันทึก' : 'บันทึก') + '</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>') +
        '</div>' +
      '</div>';

    document.getElementById('seCompSel').onchange = function (e) {
      const nextComp = getComp(e.target.value) || state.competitions[0];
      state.scoreEntryCompId = nextComp.id;
      state.scoreEntryLevel = nextComp.levels[0] || '';
      state.scoreEntryRound = 'qualifying';
      state.scoreEntryDrafts = {};
      state.dharmaPrintMenuOpen = false;
      state.dharmaScoreFilter = 'all';
      renderAll();
    };
    document.getElementById('seLvlSel').onchange = function (e) {
      state.scoreEntryLevel = e.target.value;
      state.scoreEntryDrafts = {};
      state.dharmaPrintMenuOpen = false;
      state.dharmaScoreFilter = 'all';
      renderAll();
    };
    if (isTwoRound) {
      document.getElementById('btnSeRoundQual').onclick = function () { state.scoreEntryRound = 'qualifying'; state.scoreEntryDrafts = {}; renderAll(); };
      document.getElementById('btnSeRoundFinal').onclick = function () { state.scoreEntryRound = 'final'; state.scoreEntryDrafts = {}; renderAll(); };
      main.querySelectorAll('.btn-se-finalist-limit').forEach(function (btn) {
        btn.onclick = async function () {
          if (isApproved) return;
          const nextLimit = Number(btn.getAttribute('data-limit'));
          if (nextLimit !== 5 && nextLimit !== 7 && nextLimit !== 10) return;
          if (nextLimit === seFinalistLimit) return;
          const allLimitBtns = main.querySelectorAll('.btn-se-finalist-limit');
          allLimitBtns.forEach(function (b) { b.disabled = true; });
          try {
            const res = await apiCall('set_finalist_limit', {
              competitionId: comp.id,
              level: resolvedLevel,
              finalistLimit: nextLimit,
            });
            showToast(res.message || ('กำหนดจำนวนผู้เข้ารอบตัดสินเป็น ' + nextLimit + ' ทีมเรียบร้อยแล้ว'));
            renderAll();
          } catch (err) {
            showToast(err.message || 'ไม่สามารถบันทึกจำนวนทีมเข้ารอบตัดสินได้', 'error');
            allLimitBtns.forEach(function (b) { b.disabled = false; });
          }
        };
      });
    }
    if (document.getElementById('btnSePrintCompOrder')) {
      document.getElementById('btnSePrintCompOrder').onclick = function () {
        printCompetitionOrderSheet(comp.id, resolvedLevel, activeOrderRound);
      };
    }
    if (document.getElementById('btnSeDharmaOmrScan')) {
      document.getElementById('btnSeDharmaOmrScan').onclick = function () {
        state.dharmaPrintMenuOpen = false;
        openDharmaOmrScannerForLevel(resolvedLevel, null);
      };
    }
    if (document.getElementById('btnSeGoDharmaManage')) {
      document.getElementById('btnSeGoDharmaManage').onclick = function () {
        state.dharmaPrintMenuOpen = false;
        state.dharmaManageLevel = resolvedLevel;
        state.adminCompManageTab = 'dharma-omr';
        state.compManageMenuExpanded = true;
        selectMenu('admin-competition-manage');
      };
    }
    main.querySelectorAll('[data-dharma-filter]').forEach(function (btn) {
      btn.onclick = function () {
        state.dharmaScoreFilter = btn.getAttribute('data-dharma-filter') || 'all';
        renderScoreEntry(main);
      };
    });
    main.querySelectorAll('.se-dharma-grade').forEach(function (btn) {
      btn.onclick = function () {
        const regId = btn.getAttribute('data-reg');
        if (regId) openAdminDharmaGradeModal(regId);
      };
    });
    main.querySelectorAll('.se-inp').forEach(function (inp) {
      inp.oninput = function () {
        const regId = inp.getAttribute('data-reg');
        const jdgId = inp.getAttribute('data-jdg');
        if (!state.scoreEntryDrafts[regId]) state.scoreEntryDrafts[regId] = {};
        state.scoreEntryDrafts[regId][jdgId] = inp.value;
        if (isDharmaQuiz && regId && !state.activeLocalDharmaClaims[regId]) {
          void claimDharmaTeam(regId, 'manual', { showModalOnConflict: true });
        }
        const avgEl = document.getElementById('seAvg_' + regId);
        if (avgEl) avgEl.textContent = calcRowAvg(regId);
      };
    });
    main.querySelectorAll('.se-tie-note-inp').forEach(function (inp) {
      inp.oninput = function () {
        state.tieNoteDrafts[inp.getAttribute('data-reg')] = inp.value;
      };
    });
    main.querySelectorAll('.se-save-tie-note').forEach(function (btn) {
      btn.onclick = function () {
        const regId = btn.getAttribute('data-reg');
        void saveTieBreakNote(regId);
      };
    });
    async function saveScoreRows(targetRegs, confirmOverwrite) {
      if (isApproved) { showToast('ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถบันทึกหรือแก้ไขคะแนนได้', 'error'); return; }
      if (!isDharmaQuiz && scoreEntryJudges.length === 0) {
        showToast('ยังไม่มีรายชื่อกรรมการตัดสินในระดับชั้นนี้', 'error');
        return;
      }
      const effectiveRegs = (isDharmaQuiz && targetRegs.length > 1)
        ? targetRegs.filter(function (reg) {
            return Boolean(state.scoreEntryDrafts[reg.id]);
          })
        : targetRegs;
      if (effectiveRegs.length === 0) {
        showToast('ยังไม่มีรายการคะแนนที่แก้ไขใหม่', 'error');
        return;
      }
      const entries = effectiveRegs.map(function (reg) {
        const payloadScores = {};
        if (isDharmaQuiz) {
          const raw = getCellVal(reg.id, '__direct__').trim();
          const existingKey = Object.keys(state.scores[reg.id] || {})[0] || '__direct__';
          if (raw === '') {
            payloadScores[existingKey] = '';
          } else {
            const num = Number(raw);
            if (!Number.isFinite(num) || num < 0 || num > 100) {
              throw new Error('คะแนนต้องอยู่ระหว่าง 0 - 100');
            }
            payloadScores[existingKey] = num;
          }
        } else {
          scoreEntryJudges.forEach(function (j) {
            if ((state.recusedJudges[reg.id] && state.recusedJudges[reg.id][j.id]) || isJudgeOwnSchoolRestricted(j, reg)) return;
            const raw = getCellVal(reg.id, j.id).trim();
            if (raw === '') {
              payloadScores[j.id] = '';
            } else {
              const num = Number(raw);
              if (!Number.isFinite(num) || num < 0 || num > 100) {
                throw new Error('คะแนนต้องอยู่ระหว่าง 0 - 100 (' + j.name + ')');
              }
              payloadScores[j.id] = num;
            }
          });
        }
        return { registrationId: reg.id, judgeScores: payloadScores };
      });
      const res = await apiCall('save_admin_scores', {
        competitionId: comp.id,
        level: resolvedLevel,
        round: isTwoRound ? activeRound : undefined,
        entries: entries,
        confirmOverwrite: Boolean(confirmOverwrite),
      });
      effectiveRegs.forEach(function (r) {
        delete state.scoreEntryDrafts[r.id];
        delete state.activeLocalDharmaClaims[r.id];
      });
      showToast(res.message);
      renderAll();
    }
    async function trySaveScoreRowsWithConflictModal(targetRegs) {
      try {
        await saveScoreRows(targetRegs, false);
      } catch (err) {
        if (err && err.status === 409 && err.conflictData && err.conflictData.conflict) {
          showDharmaConflictModal({
            conflictType: err.conflictData.conflictType,
            message: err.message,
            confirmLabel: '✓ ยืนยันบันทึกคะแนนทับ',
            onConfirm: async function () {
              try {
                await saveScoreRows(targetRegs, true);
              } catch (e2) {
                showToast(e2.message, 'error');
              }
            },
          });
        } else {
          showToast(err.message, 'error');
        }
      }
    }
    main.querySelectorAll('.se-save-one').forEach(function (btn) {
      btn.onclick = function () {
        const r = activeRegs.find(function (x) { return x.id === btn.getAttribute('data-reg'); });
        if (!r) return;
        void trySaveScoreRowsWithConflictModal([r]);
      };
    });
    document.getElementById('btnSaveAllScoreEntry').onclick = function () {
      void trySaveScoreRowsWithConflictModal(activeRegs);
    };
    if (document.getElementById('btnManagerReqApprove')) {
      document.getElementById('btnManagerReqApprove').onclick = async function () {
        if (isApproved) { showToast('ผู้ดูแลระบบอนุมัติผลการแข่งขันรายการนี้แล้ว', 'error'); return; }
        try {
          const res = await apiCall('manager_request_approval', {
            competitionId: comp.id,
            level: resolvedLevel,
            completed: !Boolean(currentMeta.judgeCompleted),
          });
          showToast(res.message);
          renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    }
  }

  function renderAdminManage(main) {
    if (state.authSession.role !== 'admin') { main.innerHTML = '<div class="card">สำหรับผู้ดูแลระบบเท่านั้น</div>'; return; }

    const permLabels = {
      'student-card': 'พิมพ์บัตรผู้เข้าแข่งขัน',
      'coach-card': 'พิมพ์บัตรครูผู้ฝึกสอน',
      'judge-card': 'พิมพ์บัตรกรรมการตัดสิน',
      'judge-cert': 'เกียรติบัตรกรรมการ',
      'school-cert': 'เกียรติบัตรนักเรียน/ครู/ผอ./โรงเรียน',
      'school-results': 'ผลคะแนนของโรงเรียน',
      'results': 'ประกาศผลคะแนน',
    };

    const bgLabels = [
      { key: 'cardLogoUrl', label: 'ตราสัญลักษณ์หัวบัตรทุกชนิด (PNG โปร่งใส)', hint: 'แนะนำ 400×400 – 512×512 px (PNG/WebP โปร่งใส)', isLogo: true },
      { key: 'bannerBgUrl', label: 'รูปแบนเนอร์หน้าแรก', hint: 'แนะนำแนวนอน 1600×500 px (แปลงเป็น WebP อัตโนมัติ)' },
      { key: 'studentCardBgUrl', label: 'พื้นหลังบัตรผู้เข้าแข่งขัน', hint: 'แนะนำแนวตั้ง 650×1000 px (แปลงเป็น WebP อัตโนมัติ)' },
      { key: 'coachCardBgUrl', label: 'พื้นหลังบัตรครูผู้ฝึกสอน', hint: 'แนะนำแนวตั้ง 650×1000 px (แปลงเป็น WebP อัตโนมัติ)' },
      { key: 'judgeCardBgUrl', label: 'พื้นหลังบัตรกรรมการ', hint: 'แนะนำแนวตั้ง 650×1000 px (แปลงเป็น WebP อัตโนมัติ)' },
      { key: 'organizerCardBgUrl', label: 'พื้นหลังบัตรกรรมการจัดงาน', hint: 'แนะนำแนวตั้ง 650×1000 px (แปลงเป็น WebP อัตโนมัติ)' },
      { key: 'certBgUrl', label: 'พื้นหลังเกียรติบัตร (A4 แนวนอน)', hint: 'แนะนำ 1600×1130 px (แปลงเป็น WebP อัตโนมัติ)' },
    ];

    const editSch = state.editingSchoolId ? getSchool(state.editingSchoolId) : null;
    const editJdg = state.editingJudgeId ? getJudge(state.editingJudgeId) : null;
    const editMgr = state.editingManagerId ? getManager(state.editingManagerId) : null;
    const editRegUser = state.editingRegistrarId ? getRegistrar(state.editingRegistrarId) : null;
    const jdgComp = getComp(editJdg ? editJdg.competitionId : 'comp-1') || state.competitions[0];

    const subId = state.activeAdminSubmenu || 'permissions';
    const activeSubMeta = ADMIN_SUBMENUS.find(function (s) { return s.id === subId; }) || ADMIN_SUBMENUS[0];

    const headerBannerHtml =
      '<div class="card row-between" style="padding:16px 20px;">' +
        '<div style="display:flex;align-items:center;gap:12px;min-width:0;">' +
          '<div style="width:40px;height:40px;border-radius:12px;background:#fffbeb;border:1px solid #fde68a;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;">' + activeSubMeta.icon + '</div>' +
          '<div style="min-width:0;">' +
            '<div style="font-size:11px;font-weight:800;color:#b45309;text-transform:uppercase;letter-spacing:0.04em;">จัดการระบบ (Admin)</div>' +
            '<h2 style="margin:2px 0 0;font-size:18px;font-weight:800;">' + esc(activeSubMeta.label) + '</h2>' +
          '</div>' +
        '</div>' +
        '<div style="font-size:12px;color:#64748b;">เลือกหัวข้อการจัดการได้จากเมนูย่อยด้านซ้าย</div>' +
      '</div>' +
      (state.isDefaultAdminPassword
        ? '<div class="admin-warn-banner">' +
            '<div>' +
              '<div class="admin-warn-banner-title">⚠️ คำเตือนความปลอดภัย: บัญชีผู้ดูแลระบบยังคงใช้รหัสผ่านเริ่มต้น</div>' +
              '<div class="admin-warn-banner-desc">แนะนำให้เปลี่ยนรหัสผ่านผู้ดูแลระบบทันทีในเมนู &quot;ตั้งค่าพื้นฐานระบบ&quot; ก่อนเปิดให้โรงเรียนและกรรมการใช้งานจริง</div>' +
            '</div>' +
            (subId !== 'system-settings'
              ? '<button type="button" class="btn btn-rose btn-sm" id="btnJumpSystemSettingsPass">🔑 เปลี่ยนรหัสผ่านทันที</button>'
              : '') +
          '</div>'
        : '');

    let sectionHtml = '';
    if (subId === 'permissions') {
      sectionHtml =
        '<div class="card stack">' +
          '<h3 style="margin:0;">⚙️ กำหนดเปิด-ปิดเมนูการใช้งาน (สิทธิ์ผู้ดูแลระบบ)</h3>' +
          '<div class="grid-3">' +
            Object.keys(permLabels).map(function (k) {
              const open = Boolean(state.menuPermissions[k]);
              return '<div class="card-compact row-between"><span style="font-size:13px;font-weight:700;">' + esc(permLabels[k]) + '</span><button type="button" class="btn btn-xs perm-toggle ' + (open ? 'btn-primary' : 'btn-rose') + '" data-key="' + esc(k) + '">' + (open ? 'เปิด' : 'ปิด') + '</button></div>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="card stack">' +
          '<h3 style="margin:0;">🎛 สถานะรับสมัคร &amp; แถบข่าวสารหน้าแรก</h3>' +
          '<div class="row-between card-compact" style="background:#f8fafc;">' +
            '<div><strong>สถานะระบบสมัครแข่งขัน</strong><div style="font-size:12px;color:#64748b;">' + (state.registrationOpen ? 'กำลังเปิดรับสมัคร' : 'ปิดรับสมัครแล้ว') + '</div></div>' +
            '<button type="button" class="btn ' + (state.registrationOpen ? 'btn-rose' : 'btn-primary') + '" id="btnToggleRegOpen">' + (state.registrationOpen ? '🔒 ปิดรับสมัคร' : '🔓 เปิดรับสมัคร') + '</button>' +
          '</div>' +
          '<div class="card-compact stack-sm" style="background:#fffbeb;border-color:#fde68a;">' +
            '<div class="row-between">' +
              '<strong>📢 แถบข่าวสารตัวอักษรวิ่ง (หน้าแรก)</strong>' +
              '<button type="button" class="btn btn-xs ' + (state.newsTicker && state.newsTicker.enabled !== false ? 'btn-rose' : 'btn-primary') + '" id="btnToggleNewsTicker">' + (state.newsTicker && state.newsTicker.enabled !== false ? 'ซ่อนแถบข่าวสาร' : 'แสดงแถบข่าวสาร') + '</button>' +
            '</div>' +
            '<textarea id="admNewsTickerInput" rows="2" class="input" placeholder="พิมพ์ข้อความข่าวสารประชาสัมพันธ์ที่ต้องการให้วิ่งบนหน้าแรก...">' + esc((state.newsTicker && state.newsTicker.text) || '') + '</textarea>' +
            '<div class="row-between">' +
              '<span style="font-size:11.5px;color:#78350f;">ใช้สัญลักษณ์ • คั่นระหว่างแต่ละประกาศได้</span>' +
              '<button type="button" class="btn btn-amber btn-xs" id="btnSaveNewsTicker">บันทึกข่าวสาร</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-compact row-between" style="background:#fff7ed;border-color:#fed7aa;">' +
            '<div><strong>📢 ข่าวสารและประกาศหน้าแรก (ภาพ / วีดีโอ)</strong><div style="font-size:12px;color:#64748b;">' + (state.announcementBoard && state.announcementBoard.enabled !== false ? 'เปิดแสดงผลหน้าแรก' : 'ปิดการแสดงผลชั่วคราว') + ' • มีประกาศ ' + ((state.announcementBoard && state.announcementBoard.items) ? state.announcementBoard.items.length : 0) + ' รายการ</div></div>' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-outline btn-xs" id="btnPermGoAnnouncements">จัดการประกาศ</button>' +
              '<button type="button" class="btn btn-xs ' + (state.announcementBoard && state.announcementBoard.enabled !== false ? 'btn-rose' : 'btn-primary') + '" id="btnToggleAnnBoardPerm">' + (state.announcementBoard && state.announcementBoard.enabled !== false ? 'ปิดข่าวสารและประกาศ' : 'เปิดข่าวสารและประกาศ') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>';
    } else if (subId === 'announcements') {
      const board = state.announcementBoard || { enabled: true, items: [] };
      const af = state.announcementForm || { id: null, title: '', description: '', mediaType: 'image', mediaUrl: '', visible: true };
      const previewMedia = af.mediaUrl && safeMedia(af.mediaUrl)
        ? '<div class="ann-media-box" style="border-radius:12px;border:1px solid #cbd5e1;margin-top:8px;">' + renderAnnouncementMediaHtml({ id: 'preview', title: af.title || 'ตัวอย่างประกาศ', mediaType: af.mediaType, mediaUrl: af.mediaUrl }, false) + '</div>'
        : '';
      sectionHtml =
        '<div class="card row-between">' +
          '<div><h3 style="margin:0;">📢 ข่าวสารและประกาศหน้าแรก (ภาพ / วีดีโอ)</h3><p style="margin:4px 0 0;font-size:12.5px;color:#64748b;">แสดงผลถัดลงมาจากส่วนสรุปยอดหน้าแรก รองรับการเปิด-ปิดการแสดงผลและการเพิ่มสื่อรูปภาพหรือวีดีโอ</p></div>' +
          '<div class="row-wrap">' +
            '<span style="font-size:12px;font-weight:700;color:' + (board.enabled !== false ? '#047857' : '#be123c') + ';">สถานะ: ' + (board.enabled !== false ? 'เปิดแสดงผล' : 'ปิดชั่วคราว') + '</span>' +
            '<button type="button" class="btn ' + (board.enabled !== false ? 'btn-rose' : 'btn-primary') + ' btn-sm" id="btnToggleAnnBoard">' + (board.enabled !== false ? '🙈 ปิดข่าวสารและประกาศ' : '👁 เปิดข่าวสารและประกาศ') + '</button>' +
          '</div>' +
        '</div>' +
        '<form class="card stack" id="admAnnForm">' +
          '<div class="row-between">' +
            '<h4 style="margin:0;">' + (af.id ? '✏ แก้ไขรายการประกาศ' : '➕ เพิ่มประกาศใหม่') + '</h4>' +
            (af.id ? '<button type="button" class="btn btn-outline btn-xs" id="btnCancelAnnEdit">ยกเลิกแก้ไข</button>' : '') +
          '</div>' +
          '<div class="grid-2">' +
            '<div class="stack-sm">' +
              '<div><label class="field-label">หัวข้อประกาศ *</label><input type="text" class="input" id="admAnnTitle" maxlength="180" required value="' + esc(af.title) + '" placeholder="เช่น ประชาสัมพันธ์กำหนดการลงทะเบียนหน้างาน" /></div>' +
              '<div><label class="field-label">รายละเอียดเพิ่มเติม (ไม่บังคับ)</label><textarea class="input" id="admAnnDesc" rows="3" maxlength="600" placeholder="คำอธิบายหรือข้อความประกอบประกาศ...">' + esc(af.description) + '</textarea></div>' +
              '<div class="row-between"><span class="field-label" style="margin:0;">ประเภทสื่อ *</span><div class="row-wrap">' +
                '<button type="button" class="btn btn-xs ' + (af.mediaType === 'image' ? 'btn-amber' : 'btn-outline') + '" id="btnAnnTypeImg">🖼 รูปภาพ</button>' +
                '<button type="button" class="btn btn-xs ' + (af.mediaType === 'video' ? 'btn-sky' : 'btn-outline') + '" id="btnAnnTypeVid">🎬 วีดีโอ</button>' +
              '</div></div>' +
              '<label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;cursor:pointer;">' +
                '<input type="checkbox" id="admAnnVisible" ' + (af.visible !== false ? 'checked' : '') + ' />' +
                '<span>แสดงประกาศนี้บนหน้าแรก</span>' +
              '</label>' +
            '</div>' +
            '<div class="stack-sm">' +
              (af.mediaType === 'image'
                ? '<label class="btn btn-outline" style="justify-content:center;cursor:pointer;border-style:dashed;border-color:#f59e0b;background:#fffbeb;color:#92400e;">' +
                    (state.announcementUploading ? '⏳ กำลังอัปโหลดภาพ...' : '⬆ อัปโหลดไฟล์รูปภาพ (PNG / JPG / WebP)') +
                    '<input type="file" accept="image/png,image/jpeg,image/gif,image/webp" class="hidden" id="admAnnImgUpload" />' +
                  '</label>' +
                  '<div><label class="field-label">หรือระบุลิงก์ URL รูปภาพ (HTTPS)</label><input type="text" class="input" id="admAnnUrlInput" value="' + esc(af.mediaUrl) + '" placeholder="https://example.com/banner.jpg" /></div>'
                : '<label class="btn btn-outline" style="justify-content:center;cursor:pointer;border-style:dashed;border-color:#0284c7;background:#f0f9ff;color:#0369a1;">' +
                    (state.announcementUploading ? '⏳ กำลังอัปโหลดวีดีโอ...' : '⬆ อัปโหลดไฟล์วีดีโอ (MP4 / WebM / MOV ไม่เกิน 50 MB)') +
                    '<input type="file" accept="video/mp4,video/webm,video/quicktime,video/x-m4v,.mp4,.webm,.mov,.m4v" class="hidden" id="admAnnVidUpload" />' +
                  '</label>' +
                  '<div><label class="field-label">หรือระบุลิงก์ YouTube / ไฟล์วีดีโอ MP4 (HTTPS)</label><input type="text" class="input" id="admAnnUrlInput" value="' + esc(af.mediaUrl) + '" placeholder="https://www.youtube.com/watch?v=... หรือ https://example.com/video.mp4" /></div>') +
              previewMedia +
            '</div>' +
          '</div>' +
          '<div style="display:flex;justify-content:flex-end;">' +
            '<button type="submit" class="btn btn-amber" id="btnSaveAnn" ' + (state.announcementSaving || state.announcementUploading ? 'disabled' : '') + '>' + (af.id ? '✓ บันทึกการแก้ไข' : '✓ เพิ่มประกาศ') + '</button>' +
          '</div>' +
        '</form>' +
        '<div class="card stack">' +
          '<h4 style="margin:0;">รายการประกาศทั้งหมด (' + board.items.length + ' รายการ)</h4>' +
          (board.items.length === 0
            ? '<div style="text-align:center;padding:24px;color:#94a3b8;border:1px dashed #cbd5e1;border-radius:12px;">ยังไม่มีประกาศในระบบ — กรอกข้อมูลด้านบนเพื่อเพิ่มประกาศแรก</div>'
            : '<div class="stack-sm">' +
                board.items.map(function (item, idx) {
                  return '<div class="ann-admin-row ' + (item.visible !== false ? '' : 'hidden-item') + '">' +
                    '<div class="ann-admin-thumb">' + renderAnnouncementMediaHtml(item, false) + '</div>' +
                    '<div style="flex:1;min-width:0;">' +
                      '<div style="font-size:11.5px;font-weight:700;margin-bottom:4px;">' +
                        '<span style="color:' + (item.mediaType === 'video' ? '#0369a1' : '#b45309') + ';">' + (item.mediaType === 'video' ? 'วีดีโอ' : 'รูปภาพ') + '</span> • ' +
                        '<span style="color:' + (item.visible !== false ? '#047857' : '#be123c') + ';">' + (item.visible !== false ? 'กำลังแสดงหน้าแรก' : 'ซ่อนอยู่') + '</span>' +
                      '</div>' +
                      '<div style="font-size:14px;font-weight:800;color:#0f172a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(item.title) + '</div>' +
                      (item.description ? '<div style="font-size:12px;color:#475569;margin-top:3px;">' + esc(item.description) + '</div>' : '') +
                    '</div>' +
                    '<div class="row-wrap" style="flex-shrink:0;">' +
                      '<button type="button" class="btn btn-outline btn-xs ann-move-btn" data-id="' + esc(item.id) + '" data-dir="up" ' + (idx === 0 ? 'disabled' : '') + '>▲</button>' +
                      '<button type="button" class="btn btn-outline btn-xs ann-move-btn" data-id="' + esc(item.id) + '" data-dir="down" ' + (idx === board.items.length - 1 ? 'disabled' : '') + '>▼</button>' +
                      '<button type="button" class="btn btn-xs ' + (item.visible !== false ? 'btn-dark' : 'btn-primary') + ' ann-vis-btn" data-id="' + esc(item.id) + '" data-visible="' + (item.visible !== false ? '1' : '0') + '">' + (item.visible !== false ? 'ซ่อน' : 'แสดง') + '</button>' +
                      '<button type="button" class="btn btn-amber btn-xs ann-edit-btn" data-id="' + esc(item.id) + '">แก้ไข</button>' +
                      '<button type="button" class="btn btn-rose btn-xs ann-del-btn" data-id="' + esc(item.id) + '">ลบ</button>' +
                    '</div>' +
                  '</div>';
                }).join('') +
              '</div>') +
        '</div>';
    } else if (subId === 'backgrounds') {
      sectionHtml =
        '<div class="card stack">' +
          '<h3 style="margin:0;">🖼 อัปโหลดตราสัญลักษณ์หัวบัตร รูปพื้นหลังเอกสาร และแบนเนอร์</h3>' +
          '<div class="grid-3">' +
            bgLabels.map(function (b) {
              const url = safeImg(state.backgrounds[b.key]);
              const imgStyle = b.isLogo
                ? 'width:100%;height:90px;object-fit:contain;background:#fff;padding:6px;border-radius:10px;border:1px solid #e2e8f0;'
                : 'width:100%;height:90px;object-fit:cover;border-radius:10px;';
              return '<div class="card-compact stack-sm"><strong style="font-size:13px;">' + esc(b.label) + '</strong>' +
                (url ? '<img src="' + url + '" style="' + imgStyle + '" />' : '<div style="height:90px;background:#f1f5f9;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:12px;color:#94a3b8;">' + (b.isLogo ? 'ยังไม่ได้อัปโหลดตราสัญลักษณ์' : 'ใช้ค่าเริ่มต้น') + '</div>') +
                '<div class="row-between"><label class="btn btn-outline btn-xs" style="cursor:pointer;">อัปโหลด<input type="file" accept="image/*" class="hidden bg-upload" data-key="' + esc(b.key) + '" /></label>' +
                (url ? '<button type="button" class="btn btn-rose btn-xs bg-clear" data-key="' + esc(b.key) + '">ลบ</button>' : '') + '</div>' +
                (b.hint ? '<div style="font-size:10.5px;color:#64748b;line-height:1.35;">' + esc(b.hint) + '</div>' : '') + '</div>';
            }).join('') +
          '</div>' +
        '</div>';
    } else if (subId === 'documents') {
      sectionHtml =
        '<div class="card stack">' +
          '<div class="row-between">' +
            '<div><h3 style="margin:0;">📥 อัปโหลดและกำหนดการมองเห็นเมนู "ดาวน์โหลดเอกสาร"</h3><p style="margin:4px 0 0;font-size:12.5px;color:#64748b;">สูจิบัตร • แผนผังจัดงาน • กำหนดการ • คำสั่ง • หนังสือเชิญ • คู่มือการใช้ระบบ (รองรับ PDF และรูปภาพไม่เกิน 15 MB)</p></div>' +
            '<button type="button" class="btn btn-outline btn-xs" id="btnGoDocumentsPage">👁 ไปที่หน้าดาวน์โหลดเอกสาร</button>' +
          '</div>' +
          '<div class="grid-3">' +
            DOCUMENT_META.map(function (meta) {
              const doc = (state.documents && state.documents[meta.key]) || {};
              const hasFile = Boolean(doc.fileUrl);
              const isVisible = doc.visible !== false;
              return '<div class="card-compact stack-sm" style="' + (isVisible ? '' : 'border-color:#fecdd3;background:#fff1f2;') + '">' +
                '<div class="row-between"><strong style="font-size:13px;">' + esc(meta.title) + '</strong><span class="badge ' + (hasFile ? 'badge-emerald' : 'badge-slate') + '">' + (hasFile ? 'อัปโหลดแล้ว' : 'ยังไม่มีไฟล์') + '</span></div>' +
                '<div class="row-between" style="font-size:11.5px;"><span style="font-weight:700;color:' + (isVisible ? '#0369a1' : '#be123c') + ';">' + (isVisible ? '👁 แสดงในเมนู' : '🙈 ซ่อนจากผู้ใช้') + '</span><button type="button" class="btn btn-xs ' + (isVisible ? 'btn-rose' : 'btn-primary') + ' doc-vis-toggle" data-key="' + esc(meta.key) + '" data-visible="' + (isVisible ? '1' : '0') + '">' + (isVisible ? 'ซ่อน' : 'แสดง') + '</button></div>' +
                '<div style="font-size:12px;color:#64748b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + (hasFile ? esc(doc.fileName + ' (' + formatDocBytes(doc.fileSize) + ')') : 'รองรับไฟล์ PDF หรือรูปภาพ') + '</div>' +
                (hasFile
                  ? '<div class="row-wrap" style="gap:6px;font-size:11.5px;font-weight:700;">' +
                      '<span class="badge badge-emerald">⬇ ดาวน์โหลด <span class="doc-dl-count" data-key="' + esc(meta.key) + '">' + Number(doc.downloadCount || 0).toLocaleString() + '</span> ครั้ง</span>' +
                      '<span class="badge badge-sky">👁 ดูตัวอย่าง <span class="doc-pv-count" data-key="' + esc(meta.key) + '">' + Number(doc.previewCount || 0).toLocaleString() + '</span> ครั้ง</span>' +
                    '</div>'
                  : '') +
                '<div class="row-wrap">' +
                  '<label class="btn btn-primary btn-xs" style="flex:1;text-align:center;cursor:pointer;">⬆ ' + (hasFile ? 'เปลี่ยนไฟล์' : 'อัปโหลดไฟล์') + '<input type="file" accept=".pdf,application/pdf,image/png,image/jpeg,image/gif,image/webp" class="hidden doc-upload" data-key="' + esc(meta.key) + '" /></label>' +
                  (hasFile ? '<button type="button" class="btn btn-sky btn-xs doc-preview" data-key="' + esc(meta.key) + '">ดูตัวอย่าง</button>' : '') +
                  (hasFile ? '<a href="' + esc(getPhpDocUrl(meta.key, true)) + '" download="' + esc(doc.fileName || meta.title) + '" class="btn btn-outline btn-xs doc-download-link" data-key="' + esc(meta.key) + '">ดาวน์โหลด</a>' : '') +
                  (hasFile ? '<button type="button" class="btn btn-rose btn-xs doc-del" data-key="' + esc(meta.key) + '">ลบ</button>' : '') +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>';
    } else if (subId === 'schools') {
      sectionHtml =
        '<div class="card stack">' +
          '<h3 style="margin:0;">🏫 จัดการข้อมูลโรงเรียน (' + state.schools.length + ' แห่ง)</h3>' +
          '<form id="admSchForm" class="grid-3">' +
            '<input type="text" class="input" id="admSchCode" value="' + esc(editSch ? editSch.schoolCode : '') + '" placeholder="รหัสสถานศึกษา *" required />' +
            '<input type="text" class="input" id="admSchName" value="' + esc(editSch ? editSch.name : '') + '" placeholder="ชื่อโรงเรียน *" required />' +
            '<input type="text" class="input" id="admSchDir" value="' + esc(editSch ? editSch.director : '') + '" placeholder="ชื่อผู้อำนวยการ *" required />' +
            '<input type="text" class="input" id="admSchPhone" value="' + esc(editSch ? editSch.phone : '') + '" placeholder="เบอร์โทรศัพท์" />' +
            '<input type="text" class="input" id="admSchSubdistrict" value="' + esc(editSch && editSch.subdistrict ? editSch.subdistrict : '') + '" placeholder="ตำบล" />' +
            '<input type="text" class="input" id="admSchDistrict" value="' + esc(editSch && editSch.district ? editSch.district : '') + '" placeholder="อำเภอ" />' +
            '<input type="text" class="input" id="admSchProvince" value="' + esc(editSch && editSch.province ? editSch.province : '') + '" placeholder="จังหวัด" />' +
            '<input type="text" class="input" id="admSchPostal" value="' + esc(editSch && editSch.postalCode ? editSch.postalCode : '') + '" placeholder="รหัสไปรษณีย์ (5 หลัก)" inputmode="numeric" maxlength="5" />' +
            '<input type="password" class="input" id="admSchPass" placeholder="' + (editSch ? 'รหัสผ่านใหม่ (เว้นว่างหากไม่เปลี่ยน)' : 'รหัสผ่าน (ค่าเริ่มต้น 1234)') + '" />' +
            '<div class="row-wrap"><button type="submit" class="btn btn-primary">' + (editSch ? 'บันทึกแก้ไข' : '+ เพิ่มโรงเรียน') + '</button>' + (editSch ? '<button type="button" class="btn btn-outline" id="btnCancelSchEdit">ยกเลิก</button>' : '') + '</div>' +
          '</form>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>รหัส</th><th>ชื่อโรงเรียน</th><th>ผู้อำนวยการ</th><th>ที่อยู่โรงเรียน</th><th>จัดการ</th></tr></thead><tbody>' +
            state.schools.map(function (s) {
              const addrParts = [];
              if (s.subdistrict) addrParts.push('ต.' + s.subdistrict);
              if (s.district) addrParts.push('อ.' + s.district);
              if (s.province) addrParts.push('จ.' + s.province);
              if (s.postalCode) addrParts.push(s.postalCode);
              const addrText = addrParts.length ? addrParts.join(' ') : '-';
              return '<tr><td>' + esc(s.schoolCode) + '</td><td><strong>' + esc(s.name) + '</strong></td><td>' + esc(s.director) + '</td><td style="font-size:12px;color:#475569;">' + esc(addrText) + '</td><td><button type="button" class="btn btn-outline btn-xs adm-sch-edit" data-id="' + esc(s.id) + '">แก้ไข</button> <button type="button" class="btn btn-rose btn-xs adm-sch-del" data-id="' + esc(s.id) + '">ลบ</button></td></tr>';
            }).join('') +
          '</tbody></table></div>' +
        '</div>';
    } else if (subId === 'judges') {
      sectionHtml =
        '<div class="card stack">' +
          '<h3 style="margin:0;">⚖ จัดการข้อมูลกรรมการตัดสิน (' + state.judges.length + ' ท่าน)</h3>' +
          '<form id="admJdgForm" class="grid-3">' +
            '<input type="text" class="input" id="admJdgUser" value="' + esc(editJdg ? editJdg.username : '') + '" placeholder="Username *" required />' +
            '<input type="password" class="input" id="admJdgPass" placeholder="' + (editJdg ? 'รหัสผ่านใหม่ (เว้นว่างหากไม่เปลี่ยน)' : 'รหัสผ่าน (ค่าเริ่มต้น 1234)') + '" />' +
            '<input type="text" class="input" id="admJdgName" value="' + esc(editJdg ? editJdg.name : '') + '" placeholder="ชื่อ-นามสกุลกรรมการ *" required />' +
            '<input type="tel" inputmode="tel" maxlength="30" class="input" id="admJdgPhone" value="' + esc(editJdg ? (editJdg.phone || '') : '') + '" placeholder="เบอร์โทร (ตั้ง PIN 6 ตัวท้ายอัตโนมัติ)" />' +
            '<input type="text" inputmode="numeric" maxlength="6" class="input" id="admJdgPin" placeholder="' + (editJdg ? 'PIN 4–6 หลักใหม่ (เว้นว่างถ้าไม่เปลี่ยน)' : 'PIN สแกน QR (อัตโนมัติจากเบอร์ 6 ตัวท้าย)') + '" />' +
            '<input type="text" class="input" id="admJdgPos" value="' + esc(editJdg ? editJdg.position : 'กรรมการตัดสิน') + '" placeholder="ตำแหน่ง" />' +
            '<select class="select" id="admJdgComp">' + state.competitions.filter(function (c) { return c.id !== 'comp-4'; }).map(function (c) { return '<option value="' + esc(c.id) + '"' + ((jdgComp.id === 'comp-4' ? 'comp-3' : jdgComp.id) === c.id ? ' selected' : '') + '>' + esc(getJudgePanelSelectLabel(c)) + '</option>'; }).join('') + '</select>' +
            '<select class="select" id="admJdgLvl">' + jdgComp.levels.map(function (l) { return '<option value="' + esc(l) + '"' + (editJdg && editJdg.level === l ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>' +
            '<select class="select" id="admJdgSchool"><option value="">-- ไม่ระบุสังกัดโรงเรียน (หากเป็นครู/บุคลากรจากโรงเรียนให้เลือก) --</option>' +
              state.schools.map(function (s) { return '<option value="' + esc(s.id) + '"' + ((state.editingJudgeSchoolId || '') === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') +
            '</select>' +
            '<div class="card-compact row-between" style="grid-column:1 / -1;background:#f8fafc;">' +
              '<div class="row-wrap">' +
                (safeImg(state.editingJudgePhotoDraft)
                  ? '<img src="' + safeImg(state.editingJudgePhotoDraft) + '" style="width:44px;height:44px;border-radius:10px;object-fit:cover;border:1px solid #cbd5e1;" />'
                  : '<span style="font-size:12.5px;color:#64748b;">ยังไม่มีรูปถ่ายกรรมการ</span>') +
                '<label class="btn btn-outline btn-xs" style="cursor:pointer;">📷 ' + (state.editingJudgePhotoDraft ? 'เปลี่ยนรูปถ่ายกรรมการ' : 'อัปโหลดรูปถ่ายกรรมการ') + '<input type="file" accept="image/*" class="hidden" id="admJdgPhotoFile" /></label>' +
                '<span style="font-size:10.5px;color:#94a3b8;">แนะนำแนวตั้ง 400×500–600×750 px</span>' +
                (state.editingJudgePhotoDraft ? '<button type="button" class="btn btn-rose btn-xs" id="btnClearJdgPhoto">ลบรูป</button>' : '') +
              '</div>' +
              '<div class="row-wrap"><button type="submit" class="btn btn-sky">' + (editJdg ? 'บันทึกแก้ไขกรรมการ' : '+ เพิ่มกรรมการ') + '</button>' + (editJdg ? '<button type="button" class="btn btn-outline" id="btnCancelJdgEdit">ยกเลิก</button>' : '') + '</div>' +
            '</div>' +
          '</form>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Username</th><th>ชื่อ-สกุล</th><th>กิจกรรม / ระดับ / สังกัด</th><th>จัดการ</th></tr></thead><tbody>' +
            state.judges.map(function (j) {
              const jc = getComp(j.competitionId);
              const js = j.schoolId ? getSchool(j.schoolId) : null;
              return '<tr><td><div>' + esc(j.username) + '</div><div style="font-size:11px;font-weight:700;color:#4338ca;">' + (j.qrToken ? 'QR + PIN พร้อมใช้' : 'ตั้งค่า PIN แล้ว') + '</div></td><td><strong>' + esc(j.name) + '</strong>' + (j.phone ? '<div style="font-size:11.5px;color:#475569;">โทร: ' + esc(j.phone) + '</div>' : '') + '<div style="font-size:11.5px;color:#64748b;">' + esc(j.position || 'กรรมการตัดสิน') + '</div></td><td>' + esc(getJudgePanelCompLabel(j.competitionId, jc ? jc.name : '-')) + ' • ' + esc(j.level) + (js ? '<div style="font-size:11.5px;color:#0369a1;">สังกัด: ' + esc(js.name) + '</div>' : '') + '</td><td style="white-space:nowrap;"><button type="button" class="btn btn-outline btn-xs adm-jdg-qr" data-id="' + esc(j.id) + '" style="border-color:#c7d2fe;background:#eef2ff;color:#4338ca;">QR</button> <button type="button" class="btn btn-outline btn-xs adm-jdg-edit" data-id="' + esc(j.id) + '">แก้ไข</button> <button type="button" class="btn btn-rose btn-xs adm-jdg-del" data-id="' + esc(j.id) + '">ลบ</button></td></tr>';
            }).join('') +
          '</tbody></table></div>' +
        '</div>';
    } else if (subId === 'managers') {
      sectionHtml =
        '<div class="card stack">' +
          '<div><h3 style="margin:0;">📄 จัดการบัญชีผู้จัดการแข่งขัน (' + state.managers.length + ' ท่าน)</h3><p style="margin:4px 0 0;font-size:12.5px;color:#64748b;">ผู้จัดการแข่งขันสามารถจัดการเอกสาร เกณฑ์การตัดสิน ลงทะเบียนเข้าร่วม และบันทึกผลคะแนนได้</p></div>' +
          '<form id="admMgrForm" class="grid-3">' +
            '<input type="text" class="input" id="admMgrUser" value="' + esc(editMgr ? editMgr.username : '') + '" placeholder="Username *" required />' +
            '<input type="password" class="input" id="admMgrPass" placeholder="' + (editMgr ? 'รหัสผ่านใหม่ (เว้นว่างหากไม่เปลี่ยน)' : 'รหัสผ่าน (อย่างน้อย 4 ตัว) *') + '" />' +
            '<input type="text" class="input" id="admMgrName" value="' + esc(editMgr ? editMgr.name : '') + '" placeholder="ชื่อ-นามสกุลผู้จัดการแข่งขัน *" required />' +
            '<input type="text" class="input" id="admMgrPhone" value="' + esc(editMgr ? editMgr.phone : '') + '" placeholder="เบอร์โทรศัพท์ติดต่อ" />' +
            '<div class="row-wrap"><button type="submit" class="btn btn-primary">' + (editMgr ? 'บันทึกแก้ไขผู้จัดการแข่งขัน' : '+ เพิ่มผู้จัดการแข่งขัน') + '</button>' + (editMgr ? '<button type="button" class="btn btn-outline" id="btnCancelMgrEdit">ยกเลิก</button>' : '') + '</div>' +
          '</form>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Username</th><th>ชื่อ-นามสกุล</th><th>เบอร์ติดต่อ</th><th>สิทธิ์การใช้งาน</th><th>จัดการ</th></tr></thead><tbody>' +
            (state.managers.map(function (m) {
              return '<tr><td>' + esc(m.username) + '</td><td><strong>' + esc(m.name) + '</strong></td><td>' + esc(m.phone || '-') + '</td><td><span class="badge badge-sky">การจัดการแข่งขัน &amp; กรอกคะแนน</span></td><td><button type="button" class="btn btn-outline btn-xs adm-mgr-edit" data-id="' + esc(m.id) + '">แก้ไข</button> <button type="button" class="btn btn-rose btn-xs adm-mgr-del" data-id="' + esc(m.id) + '">ลบ</button></td></tr>';
            }).join('') || '<tr><td colspan="5" style="text-align:center;padding:18px;color:#94a3b8;">ยังไม่มีผู้จัดการแข่งขันในระบบ</td></tr>') +
          '</tbody></table></div>' +
        '</div>';
    } else if (subId === 'registrars') {
      sectionHtml =
        '<div class="card stack">' +
          '<div><h3 style="margin:0;">📋 จัดการบัญชีเจ้าหน้าที่ลงทะเบียน (' + state.registrars.length + ' ท่าน)</h3><p style="margin:4px 0 0;font-size:12.5px;color:#64748b;">เจ้าหน้าที่ลงทะเบียนสามารถเข้าใช้งานเมนูลงทะเบียนเข้าร่วมแข่งขัน (รายงานตัว) สมัครแข่งขัน และดูตาราง/ผลคะแนนได้</p></div>' +
          '<form id="admRegUserForm" class="grid-3">' +
            '<input type="text" class="input" id="admRegUser" value="' + esc(editRegUser ? editRegUser.username : '') + '" placeholder="Username *" required />' +
            '<input type="password" class="input" id="admRegPass" placeholder="' + (editRegUser ? 'รหัสผ่านใหม่ (เว้นว่างหากไม่เปลี่ยน)' : 'รหัสผ่าน (อย่างน้อย 4 ตัว) *') + '" />' +
            '<input type="text" class="input" id="admRegName" value="' + esc(editRegUser ? editRegUser.name : '') + '" placeholder="ชื่อ-นามสกุลเจ้าหน้าที่ลงทะเบียน *" required />' +
            '<input type="text" class="input" id="admRegPhone" value="' + esc(editRegUser ? editRegUser.phone : '') + '" placeholder="เบอร์โทรศัพท์ติดต่อ" />' +
            '<div class="row-wrap"><button type="submit" class="btn btn-primary">' + (editRegUser ? 'บันทึกแก้ไขเจ้าหน้าที่ลงทะเบียน' : '+ เพิ่มเจ้าหน้าที่ลงทะเบียน') + '</button>' + (editRegUser ? '<button type="button" class="btn btn-outline" id="btnCancelRegUserEdit">ยกเลิก</button>' : '') + '</div>' +
          '</form>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Username</th><th>ชื่อ-นามสกุล</th><th>เบอร์ติดต่อ</th><th>สิทธิ์การใช้งาน</th><th>จัดการ</th></tr></thead><tbody>' +
            (state.registrars.map(function (ru) {
              return '<tr><td>' + esc(ru.username) + '</td><td><strong>' + esc(ru.name) + '</strong></td><td>' + esc(ru.phone || '-') + '</td><td><span class="badge badge-emerald">เฉพาะ ลงทะเบียนเข้าร่วมแข่งขัน</span></td><td><button type="button" class="btn btn-outline btn-xs adm-regu-edit" data-id="' + esc(ru.id) + '">แก้ไข</button> <button type="button" class="btn btn-rose btn-xs adm-regu-del" data-id="' + esc(ru.id) + '">ลบ</button></td></tr>';
            }).join('') || '<tr><td colspan="5" style="text-align:center;padding:18px;color:#94a3b8;">ยังไม่มีเจ้าหน้าที่ลงทะเบียนในระบบ</td></tr>') +
          '</tbody></table></div>' +
        '</div>';
    } else {
      const uploadedDocsCount = DOCUMENT_META.filter(function (d) { return Boolean(state.documents[d.key] && state.documents[d.key].fileUrl); }).length;
      const totalDocsCount = DOCUMENT_META.length;
      const bgKeysReady = ['cardLogoUrl', 'studentCardBgUrl', 'coachCardBgUrl', 'judgeCardBgUrl', 'organizerCardBgUrl', 'certBgUrl'].filter(function (k) {
        return Boolean(state.backgrounds && state.backgrounds[k] && String(state.backgrounds[k]).trim());
      }).length;
      const totalSchedSlots = state.competitions.reduce(function (acc, c) { return acc + (c.levels || []).length; }, 0);
      const readySchedSlots = state.competitions.reduce(function (acc, c) {
        return acc + (c.levels || []).filter(function (lvl) {
          const sc = state.schedules[c.id + '__' + lvl];
          return Boolean(sc && sc.venue && sc.timeRange);
        }).length;
      }, 0);
      const accountsReady = state.schools.length > 0 && state.judges.length > 0 && state.managers.length > 0 && state.registrars.length > 0;
      const readinessItems = [
        {
          key: 'admin-pass',
          title: 'ความปลอดภัยรหัสผ่าน Admin',
          ok: !state.isDefaultAdminPassword,
          detail: !state.isDefaultAdminPassword ? 'เปลี่ยนรหัสผ่านจากค่าเริ่มต้นแล้ว' : 'ยังใช้รหัสผ่านเริ่มต้น ควรเปลี่ยนทันที',
          actionSub: '',
        },
        {
          key: 'accounts',
          title: 'บัญชีผู้ใช้งานทุกบทบาท',
          ok: accountsReady,
          detail: 'รร. ' + state.schools.length + ' • กรรมการ ' + state.judges.length + ' • ผู้จัดการ ' + state.managers.length + ' • ลงทะเบียน ' + state.registrars.length,
          actionSub: state.judges.length === 0 ? 'judges' : state.managers.length === 0 ? 'managers' : state.registrars.length === 0 ? 'registrars' : 'schools',
          actionLabel: state.judges.length === 0 ? 'จัดการกรรมการ' : state.managers.length === 0 ? 'จัดการผู้จัดการ' : state.registrars.length === 0 ? 'จัดการ จนท.ลงทะเบียน' : 'จัดการโรงเรียน',
        },
        {
          key: 'documents',
          title: 'เอกสารดาวน์โหลดหน้าแรก',
          ok: uploadedDocsCount === totalDocsCount,
          detail: 'อัปโหลดแล้ว ' + uploadedDocsCount + ' / ' + totalDocsCount + ' รายการ',
          actionSub: 'documents',
          actionLabel: 'จัดการเอกสาร',
        },
        {
          key: 'backgrounds',
          title: 'โลโก้และพื้นหลังบัตร/เกียรติบัตร',
          ok: bgKeysReady === 6,
          detail: 'ตั้งค่าแล้ว ' + bgKeysReady + ' / 6 รายการ',
          actionSub: 'backgrounds',
          actionLabel: 'ตั้งค่าพื้นหลัง',
        },
        {
          key: 'schedules',
          title: 'สถานที่และเวลาการแข่งขัน',
          ok: readySchedSlots === totalSchedSlots && totalSchedSlots > 0,
          detail: 'กำหนดครบแล้ว ' + readySchedSlots + ' / ' + totalSchedSlots + ' รายการ',
          actionMenu: 'schedule',
          actionLabel: 'ดูตารางแข่งขัน',
        },
      ];
      const passedReadiness = readinessItems.filter(function (it) { return it.ok; }).length;
      const readinessHtml =
        '<div class="card stack">' +
          '<div class="row-between">' +
            '<div><h3 style="margin:0;">🛡️ ตรวจสอบความพร้อมก่อนเปิดระบบ (System Readiness Checklist)</h3><p style="margin:4px 0 0;font-size:13px;color:#64748b;">สรุปความสมบูรณ์ของการตั้งค่าระบบและข้อมูลพื้นฐานทั้งหมดก่อนเริ่มงานจริง</p></div>' +
            '<span class="badge ' + (passedReadiness === readinessItems.length ? 'badge-emerald' : 'badge-amber') + '">พร้อมแล้ว ' + passedReadiness + ' / ' + readinessItems.length + ' หัวข้อ</span>' +
          '</div>' +
          '<div class="readiness-grid">' +
            readinessItems.map(function (it) {
              return '<div class="readiness-card ' + (it.ok ? 'ok' : '') + '">' +
                '<div>' +
                  '<div style="font-size:13.5px;font-weight:800;color:#1e293b;">' + (it.ok ? '✅ ' : '⚠️ ') + esc(it.title) + '</div>' +
                  '<div style="font-size:12px;color:#475569;margin-top:4px;">' + esc(it.detail) + '</div>' +
                '</div>' +
                '<div class="readiness-card-foot">' +
                  '<span style="font-weight:700;color:' + (it.ok ? '#047857' : '#b45309') + ';">' + (it.ok ? 'พร้อมใช้งาน' : 'ควรตรวจสอบเพิ่มเติม') + '</span>' +
                  (it.actionSub
                    ? '<button type="button" class="btn btn-outline btn-xs readiness-jump-sub" data-sub="' + esc(it.actionSub) + '">' + esc(it.actionLabel) + ' →</button>'
                    : it.actionMenu
                    ? '<button type="button" class="btn btn-outline btn-xs readiness-jump-menu" data-menu="' + esc(it.actionMenu) + '">' + esc(it.actionLabel) + ' →</button>'
                    : '') +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>';

      sectionHtml =
        readinessHtml +
        '<div class="card stack">' +
          '<h3 style="margin:0;">🔐 เปลี่ยนรหัสผ่านผู้ดูแลระบบ (Admin)</h3>' +
          '<form id="admCredForm" class="grid-2">' +
            '<input type="password" class="input" id="admCurPass" placeholder="รหัสผ่านปัจจุบัน *" required />' +
            '<input type="text" class="input" id="admNewUser" value="' + esc(state.adminProfile.username || 'admin') + '" placeholder="ชื่อผู้ใช้ Admin ใหม่ *" required />' +
            '<input type="text" class="input" id="admNewDisplay" value="' + esc(state.adminProfile.displayName || '') + '" placeholder="ชื่อที่แสดง" />' +
            '<input type="password" class="input" id="admNewPass" placeholder="รหัสผ่านใหม่ (อย่างน้อย 4 ตัวอักษร)" />' +
            '<div><button type="submit" class="btn btn-dark">บันทึกบัญชีผู้ดูแลระบบ</button></div>' +
          '</form>' +
        '</div>' +
        '<div class="card stack">' +
          '<div class="row-between">' +
            '<div><h3 style="margin:0;">💾 ระบบจัดเก็บข้อมูลและไฟล์ภาพบนเซิร์ฟเวอร์</h3><p style="margin:4px 0 0;font-size:13px;color:#64748b;">จัดเก็บแยกหมวดหมู่ใน data/*.json และ uploads/{students,coaches,judges,backgrounds}/</p></div>' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-rose btn-sm" id="btnCleanupUnusedUploads">🧹 ล้างไฟล์รูปภาพที่ไม่ได้ใช้</button>' +
              '<input type="file" id="admRestoreBackupFile" accept=".json,application/json" style="display:none;" />' +
              '<button type="button" class="btn btn-primary btn-sm" id="btnRestoreBackup">⬆ นำเข้าไฟล์สำรอง (.json)</button>' +
              '<a href="api.php?action=export_backup" class="btn btn-amber btn-sm" download>⬇ สำรองข้อมูลระบบ (.json)</a>' +
            '</div>' +
          '</div>' +
          (state.storageStats
            ? '<div class="grid-4">' +
                '<div class="kpi-card"><div style="font-size:12px;color:#64748b;font-weight:700;">ภาพนักเรียน (uploads/students)</div><div class="kpi-val">' + ((state.storageStats.categories && state.storageStats.categories.students && state.storageStats.categories.students.files) || 0) + ' ไฟล์</div></div>' +
                '<div class="kpi-card"><div style="font-size:12px;color:#64748b;font-weight:700;">ภาพครูผู้ฝึกสอน (uploads/coaches)</div><div class="kpi-val">' + ((state.storageStats.categories && state.storageStats.categories.coaches && state.storageStats.categories.coaches.files) || 0) + ' ไฟล์</div></div>' +
                '<div class="kpi-card"><div style="font-size:12px;color:#64748b;font-weight:700;">ภาพกรรมการ & เอกสารดาวน์โหลด</div><div class="kpi-val">' + (((state.storageStats.categories && state.storageStats.categories.judges && state.storageStats.categories.judges.files) || 0) + ((state.storageStats.categories && state.storageStats.categories.documents && state.storageStats.categories.documents.files) || 0)) + ' ไฟล์</div></div>' +
                '<div class="kpi-card"><div style="font-size:12px;color:#64748b;font-weight:700;">พื้นหลัง &amp; สื่อข่าวสารและประกาศ</div><div class="kpi-val">' + (((state.storageStats.categories && state.storageStats.categories.backgrounds && state.storageStats.categories.backgrounds.files) || 0) + ((state.storageStats.categories && state.storageStats.categories.announcements && state.storageStats.categories.announcements.files) || 0)) + ' ไฟล์</div></div>' +
              '</div>'
            : '') +
        '</div>';
    }

    main.innerHTML = '<div class="stack">' + headerBannerHtml + sectionHtml + '</div>';

    if (document.getElementById('btnJumpSystemSettingsPass')) {
      document.getElementById('btnJumpSystemSettingsPass').onclick = function () {
        state.activeAdminSubmenu = 'system-settings';
        renderAll();
      };
    }
    main.querySelectorAll('.readiness-jump-sub').forEach(function (btn) {
      btn.onclick = function () {
        state.activeAdminSubmenu = btn.dataset.sub;
        renderAll();
      };
    });
    main.querySelectorAll('.readiness-jump-menu').forEach(function (btn) {
      btn.onclick = function () {
        selectMenu(btn.dataset.menu);
      };
    });

    if (document.getElementById('btnToggleRegOpen')) {
      document.getElementById('btnToggleRegOpen').onclick = async function () {
        try { const res = await apiCall('save_admin_settings', { registrationOpen: !state.registrationOpen }); showToast(res.message); renderAll(); }
        catch (err) { showToast(err.message, 'error'); }
      };
    }
    if (document.getElementById('btnToggleNewsTicker')) {
      document.getElementById('btnToggleNewsTicker').onclick = async function () {
        const cur = state.newsTicker || { enabled: true, text: '' };
        const draftEl = document.getElementById('admNewsTickerInput');
        try {
          const res = await apiCall('save_admin_settings', {
            newsTicker: { enabled: cur.enabled === false, text: draftEl ? draftEl.value : cur.text }
          });
          showToast(res.message);
          renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    }
    if (document.getElementById('btnSaveNewsTicker')) {
      document.getElementById('btnSaveNewsTicker').onclick = async function () {
        const cur = state.newsTicker || { enabled: true, text: '' };
        const draftEl = document.getElementById('admNewsTickerInput');
        try {
          const res = await apiCall('save_admin_settings', {
            newsTicker: { enabled: cur.enabled !== false, text: draftEl ? draftEl.value : cur.text }
          });
          showToast(res.message);
          renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    }
    if (document.getElementById('btnPermGoAnnouncements')) {
      document.getElementById('btnPermGoAnnouncements').onclick = function () {
        state.activeAdminSubmenu = 'announcements';
        renderAll();
      };
    }
    if (document.getElementById('btnToggleAnnBoardPerm')) {
      document.getElementById('btnToggleAnnBoardPerm').onclick = async function () {
        const nextEnabled = !(state.announcementBoard && state.announcementBoard.enabled !== false);
        try {
          await apiCall('save_admin_settings', { announcementBoardEnabled: nextEnabled });
          showToast(nextEnabled ? 'เปิดแสดงข่าวสารและประกาศหน้าแรกแล้ว' : 'ปิดการแสดงข่าวสารและประกาศหน้าแรกแล้ว');
          renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    }
    if (document.getElementById('btnToggleAnnBoard')) {
      document.getElementById('btnToggleAnnBoard').onclick = async function () {
        const nextEnabled = !(state.announcementBoard && state.announcementBoard.enabled !== false);
        try {
          await apiCall('save_admin_settings', { announcementBoardEnabled: nextEnabled });
          showToast(nextEnabled ? 'เปิดแสดงข่าวสารและประกาศหน้าแรกแล้ว' : 'ปิดการแสดงข่าวสารและประกาศหน้าแรกแล้ว');
          renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    }
    if (document.getElementById('admAnnTitle')) {
      document.getElementById('admAnnTitle').oninput = function (e) { state.announcementForm.title = e.target.value; };
    }
    if (document.getElementById('admAnnDesc')) {
      document.getElementById('admAnnDesc').oninput = function (e) { state.announcementForm.description = e.target.value; };
    }
    if (document.getElementById('admAnnVisible')) {
      document.getElementById('admAnnVisible').onchange = function (e) { state.announcementForm.visible = Boolean(e.target.checked); };
    }
    if (document.getElementById('admAnnUrlInput')) {
      document.getElementById('admAnnUrlInput').oninput = function (e) { state.announcementForm.mediaUrl = e.target.value; };
      document.getElementById('admAnnUrlInput').onchange = function () { renderAll(); };
    }
    if (document.getElementById('btnAnnTypeImg')) {
      document.getElementById('btnAnnTypeImg').onclick = function () {
        if (state.announcementForm.mediaType !== 'image') {
          state.announcementForm.mediaType = 'image';
          state.announcementForm.mediaUrl = '';
          renderAll();
        }
      };
    }
    if (document.getElementById('btnAnnTypeVid')) {
      document.getElementById('btnAnnTypeVid').onclick = function () {
        if (state.announcementForm.mediaType !== 'video') {
          state.announcementForm.mediaType = 'video';
          state.announcementForm.mediaUrl = '';
          renderAll();
        }
      };
    }
    if (document.getElementById('btnCancelAnnEdit')) {
      document.getElementById('btnCancelAnnEdit').onclick = function () {
        state.announcementForm = { id: null, title: '', description: '', mediaType: 'image', mediaUrl: '', visible: true };
        renderAll();
      };
    }
    if (document.getElementById('admAnnImgUpload')) {
      document.getElementById('admAnnImgUpload').onchange = async function (e) {
        const f = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!f) return;
        state.announcementUploading = true;
        renderAll();
        try {
          const url = await uploadImageFile(f, 'announcements', 1400, 0.88, state.announcementForm.mediaUrl || '');
          state.announcementForm.mediaUrl = url;
          showToast('อัปโหลดไฟล์รูปภาพประกาศเรียบร้อยแล้ว');
        } catch (err) {
          showToast(err.message, 'error');
        } finally {
          state.announcementUploading = false;
          renderAll();
        }
      };
    }
    if (document.getElementById('admAnnVidUpload')) {
      document.getElementById('admAnnVidUpload').onchange = async function (e) {
        const f = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!f) return;
        state.announcementUploading = true;
        renderAll();
        try {
          const url = await uploadAnnouncementVideoFile(f, state.announcementForm.mediaUrl || '');
          state.announcementForm.mediaUrl = url;
          showToast('อัปโหลดไฟล์วีดีโอประกาศเรียบร้อยแล้ว');
        } catch (err) {
          showToast(err.message, 'error');
        } finally {
          state.announcementUploading = false;
          renderAll();
        }
      };
    }
    if (document.getElementById('admAnnForm')) {
      document.getElementById('admAnnForm').onsubmit = async function (e) {
        e.preventDefault();
        const f = state.announcementForm;
        if (!String(f.title || '').trim()) { showToast('กรุณากรอกหัวข้อประกาศ', 'error'); return; }
        if (!String(f.mediaUrl || '').trim()) { showToast('กรุณาอัปโหลดไฟล์สื่อหรือระบุลิงก์ URL', 'error'); return; }
        state.announcementSaving = true;
        renderAll();
        try {
          const res = await apiCall('save_announcement', {
            id: f.id,
            title: String(f.title).trim(),
            description: String(f.description || '').trim(),
            mediaType: f.mediaType,
            mediaUrl: String(f.mediaUrl).trim(),
            visible: Boolean(f.visible),
          });
          state.announcementForm = { id: null, title: '', description: '', mediaType: 'image', mediaUrl: '', visible: true };
          showToast(res.message);
        } catch (err) {
          showToast(err.message, 'error');
        } finally {
          state.announcementSaving = false;
          renderAll();
        }
      };
    }
    main.querySelectorAll('.ann-move-btn').forEach(function (btn) {
      btn.onclick = async function () {
        try {
          await apiCall('move_announcement', { id: btn.getAttribute('data-id'), direction: btn.getAttribute('data-dir') });
          renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    });
    main.querySelectorAll('.ann-vis-btn').forEach(function (btn) {
      btn.onclick = async function () {
        const nextVis = btn.getAttribute('data-visible') !== '1';
        try {
          const res = await apiCall('toggle_announcement_visibility', { id: btn.getAttribute('data-id'), visible: nextVis });
          showToast(res.message);
          renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    });
    main.querySelectorAll('.ann-edit-btn').forEach(function (btn) {
      btn.onclick = function () {
        const id = btn.getAttribute('data-id');
        const found = (state.announcementBoard.items || []).find(function (x) { return x.id === id; });
        if (!found) return;
        openAdminAnnouncementEditModal(found);
      };
    });
    main.querySelectorAll('.ann-del-btn').forEach(function (btn) {
      btn.onclick = function () {
        const id = btn.getAttribute('data-id');
        openConfirmModal('ยืนยันลบประกาศ', 'ต้องการลบประกาศรายการนี้ออกจากข่าวสารและประกาศใช่หรือไม่?', async function () {
          try {
            const res = await apiCall('delete_announcement', { id: id });
            if (state.announcementForm.id === id) {
              state.announcementForm = { id: null, title: '', description: '', mediaType: 'image', mediaUrl: '', visible: true };
            }
            showToast(res.message);
            renderAll();
          } catch (err) { showToast(err.message, 'error'); }
        });
      };
    });
    main.querySelectorAll('.perm-toggle').forEach(function (btn) {
      btn.onclick = async function () {
        const k = btn.getAttribute('data-key');
        const next = {}; next[k] = !state.menuPermissions[k];
        try { const res = await apiCall('save_admin_settings', { menuPermissions: next }); showToast(res.message); renderAll(); }
        catch (err) { showToast(err.message, 'error'); }
      };
    });
    main.querySelectorAll('.bg-upload').forEach(function (inp) {
      inp.onchange = async function () {
        const file = inp.files && inp.files[0];
        if (!file) return;
        const bgKey = inp.getAttribute('data-key');
        const bgCfgMap = {
          cardLogoUrl: { maxDim: 512, quality: 0.9, preferWebp: false },
          bannerBgUrl: { maxDim: 1600, quality: 0.82, preferWebp: true },
          studentCardBgUrl: { maxDim: 1000, quality: 0.8, preferWebp: true },
          coachCardBgUrl: { maxDim: 1000, quality: 0.8, preferWebp: true },
          judgeCardBgUrl: { maxDim: 1000, quality: 0.8, preferWebp: true },
          organizerCardBgUrl: { maxDim: 1000, quality: 0.8, preferWebp: true },
          certBgUrl: { maxDim: 1600, quality: 0.82, preferWebp: true },
        };
        const bgCfg = bgCfgMap[bgKey] || { maxDim: 1000, quality: 0.8, preferWebp: true };
        try {
          const prevBgUrl = state.backgrounds[bgKey] || '';
          const uploadedUrl = await uploadImageFile(file, 'backgrounds', bgCfg.maxDim, bgCfg.quality, prevBgUrl, bgCfg.preferWebp);
          const res = await apiCall('save_background', { key: bgKey, dataUrl: uploadedUrl });
          showToast(res.message); renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    });
    main.querySelectorAll('.bg-clear').forEach(function (btn) {
      btn.onclick = function () {
        const bgKey = btn.getAttribute('data-key');
        const bgMeta = bgLabels.find(function (b) { return b.key === bgKey; });
        openConfirmModal(
          'ยืนยันลบรูปภาพ',
          'ต้องการลบ' + (bgMeta ? bgMeta.label : 'รูปภาพพื้นหลัง') + ' ออกจากระบบใช่หรือไม่?',
          async function () {
            try { const res = await apiCall('save_background', { key: bgKey, dataUrl: '' }); showToast(res.message); renderAll(); }
            catch (err) { showToast(err.message, 'error'); }
          },
          'ยืนยันลบรูป'
        );
      };
    });
    if (document.getElementById('btnGoDocumentsPage')) {
      document.getElementById('btnGoDocumentsPage').onclick = function () { selectMenu('documents'); };
    }
    main.querySelectorAll('.doc-upload').forEach(function (inp) {
      inp.onchange = async function () {
        const f = inp.files && inp.files[0];
        inp.value = '';
        if (!f) return;
        try {
          const res = await uploadDocumentFile(inp.getAttribute('data-key'), f);
          showToast(res.message || 'อัปโหลดเอกสารเรียบร้อยแล้ว');
          renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    });
    main.querySelectorAll('.doc-preview').forEach(function (btn) {
      btn.onclick = function () { openDocumentPreviewModal(btn.getAttribute('data-key')); };
    });
    main.querySelectorAll('.doc-download-link').forEach(function (lnk) {
      lnk.onclick = function () { trackPhpDocDownloadLocal(lnk.getAttribute('data-key')); };
    });
    main.querySelectorAll('.doc-del').forEach(function (btn) {
      btn.onclick = function () {
        const docKey = btn.getAttribute('data-key');
        openConfirmModal('ยืนยันลบไฟล์เอกสาร', 'ต้องการลบไฟล์เอกสารรายการนี้ออกจากระบบใช่หรือไม่?', async function () {
          try {
            const res = await deleteDocumentFile(docKey);
            showToast(res.message || 'ลบไฟล์เอกสารเรียบร้อยแล้ว');
            renderAll();
          } catch (err) { showToast(err.message, 'error'); }
        });
      };
    });
    main.querySelectorAll('.doc-vis-toggle').forEach(function (btn) {
      btn.onclick = async function () {
        const key = btn.getAttribute('data-key');
        const nextVisible = btn.getAttribute('data-visible') !== '1';
        try {
          const res = await toggleDocumentVisibility(key, nextVisible);
          showToast(res.message || 'อัปเดตการมองเห็นเอกสารเรียบร้อยแล้ว');
          renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    });

    if (document.getElementById('admSchPostal')) {
      document.getElementById('admSchPostal').oninput = function (e) {
        e.target.value = String(e.target.value || '').replace(/\D/g, '').slice(0, 5);
      };
    }
    if (document.getElementById('admSchForm')) {
      document.getElementById('admSchForm').onsubmit = async function (e) {
        e.preventDefault();
        const postalCode = document.getElementById('admSchPostal').value.trim();
        if (postalCode && !/^\d{5}$/.test(postalCode)) {
          showToast('รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก', 'error');
          document.getElementById('admSchPostal').focus();
          return;
        }
        try {
          const res = await apiCall('save_admin_school', {
            id: state.editingSchoolId,
            schoolCode: document.getElementById('admSchCode').value,
            name: document.getElementById('admSchName').value,
            director: document.getElementById('admSchDir').value,
            phone: document.getElementById('admSchPhone').value,
            subdistrict: document.getElementById('admSchSubdistrict').value,
            district: document.getElementById('admSchDistrict').value,
            province: document.getElementById('admSchProvince').value,
            postalCode: postalCode,
            password: document.getElementById('admSchPass').value,
          });
          state.editingSchoolId = null; showToast(res.message); renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    }
    if (document.getElementById('btnCancelSchEdit')) document.getElementById('btnCancelSchEdit').onclick = function () { state.editingSchoolId = null; renderAll(); };
    main.querySelectorAll('.adm-sch-edit').forEach(function (b) {
      b.onclick = function () {
        const sch = getSchool(b.getAttribute('data-id'));
        if (sch) openAdminSchoolEditModal(sch);
      };
    });
    main.querySelectorAll('.adm-sch-del').forEach(function (b) {
      b.onclick = function () {
        const sId = b.getAttribute('data-id');
        openConfirmModal('ยืนยันลบโรงเรียน', 'ต้องการลบข้อมูลโรงเรียนนี้และรายการสมัครของโรงเรียนนี้ทั้งหมดใช่หรือไม่?', async function () {
          try { const res = await apiCall('delete_admin_school', { id: sId }); showToast(res.message); renderAll(); }
          catch (err) { showToast(err.message, 'error'); }
        });
      };
    });

    if (document.getElementById('admJdgComp')) {
      document.getElementById('admJdgComp').onchange = function (e) {
        const c = getComp(e.target.value) || state.competitions[0];
        document.getElementById('admJdgLvl').innerHTML = c.levels.map(function (l) { return '<option value="' + esc(l) + '">' + esc(l) + '</option>'; }).join('');
      };
    }
    if (document.getElementById('admJdgPhotoFile')) {
      document.getElementById('admJdgPhotoFile').onchange = async function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          state.editingJudgePhotoDraft = await uploadImageFile(file, 'judges', 600, 0.85, state.editingJudgePhotoDraft || '');
          showToast('อัปโหลดรูปถ่ายกรรมการลงเซิร์ฟเวอร์เรียบร้อยแล้ว');
          renderAll();
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
    }
    if (document.getElementById('btnClearJdgPhoto')) {
      document.getElementById('btnClearJdgPhoto').onclick = function () {
        openConfirmModal(
          'ยืนยันลบรูปภาพกรรมการ',
          'ต้องการลบรูปถ่ายกรรมการออกจากแบบฟอร์มใช่หรือไม่?',
          function () {
            if (state.editingJudgePhotoDraft) cleanupDraftUploads([state.editingJudgePhotoDraft]);
            state.editingJudgePhotoDraft = '';
            showToast('ลบรูปถ่ายกรรมการแล้ว');
            renderAll();
          },
          'ยืนยันลบรูป'
        );
      };
    }
    if (document.getElementById('admJdgSchool')) {
      document.getElementById('admJdgSchool').onchange = function (e) {
        state.editingJudgeSchoolId = e.target.value;
      };
    }
    if (document.getElementById('admJdgPhone')) {
      const phoneInputEl = document.getElementById('admJdgPhone');
      let prevPhoneAutoVal = (function () {
        const d = normalizePinInputDigits(phoneInputEl.value).replace(/\D/g, '');
        return d.length >= 6 ? d.slice(-6) : '';
      })();
      phoneInputEl.oninput = function (e) {
        const nextDigits = normalizePinInputDigits(e.target.value).replace(/\D/g, '');
        const nextAuto = nextDigits.length >= 6 ? nextDigits.slice(-6) : '';
        const pinEl = document.getElementById('admJdgPin');
        if (pinEl) {
          const curPin = normalizePinInputDigits(pinEl.value);
          if (curPin === '' || curPin === prevPhoneAutoVal) {
            pinEl.value = nextAuto;
          }
        }
        prevPhoneAutoVal = nextAuto;
      };
    }
    if (document.getElementById('admJdgPin')) {
      document.getElementById('admJdgPin').oninput = function (e) {
        e.target.value = normalizePinInputDigits(e.target.value);
      };
    }
    if (document.getElementById('admJdgForm')) {
      document.getElementById('admJdgForm').onsubmit = async function (e) {
        e.preventDefault();
        const pinEl = document.getElementById('admJdgPin');
        const phoneEl = document.getElementById('admJdgPhone');
        const cleanPin = pinEl ? normalizePinInputDigits(pinEl.value) : '';
        if (cleanPin && !/^\d{4,6}$/.test(cleanPin)) {
          showToast('รหัส PIN สำหรับสแกน QR ต้องเป็นตัวเลข 4–6 หลัก', 'error');
          if (pinEl) pinEl.focus();
          return;
        }
        try {
          const res = await apiCall('save_admin_judge', {
            id: state.editingJudgeId,
            username: document.getElementById('admJdgUser').value,
            password: document.getElementById('admJdgPass').value,
            pin: cleanPin || undefined,
            name: document.getElementById('admJdgName').value,
            phone: phoneEl ? phoneEl.value.trim() : '',
            position: document.getElementById('admJdgPos').value,
            competitionId: document.getElementById('admJdgComp').value,
            level: document.getElementById('admJdgLvl').value,
            schoolId: document.getElementById('admJdgSchool').value || '',
            photoUrl: state.editingJudgePhotoDraft || '',
          });
          state.editingJudgeId = null;
          state.editingJudgePhotoDraft = '';
          state.editingJudgeSchoolId = '';
          showToast(res.message); renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    }
    if (document.getElementById('btnCancelJdgEdit')) {
      document.getElementById('btnCancelJdgEdit').onclick = function () {
        if (state.editingJudgePhotoDraft) cleanupDraftUploads([state.editingJudgePhotoDraft]);
        state.editingJudgeId = null;
        state.editingJudgePhotoDraft = '';
        state.editingJudgeSchoolId = '';
        renderAll();
      };
    }
    main.querySelectorAll('.adm-jdg-qr').forEach(function (b) {
      b.onclick = function () {
        openAdminJudgeQrModal(b.getAttribute('data-id'));
      };
    });
    main.querySelectorAll('.adm-jdg-edit').forEach(function (b) {
      b.onclick = function () {
        const jId = b.getAttribute('data-id');
        const target = getJudge(jId);
        if (target) openAdminJudgeEditModal(target);
      };
    });
    main.querySelectorAll('.adm-jdg-del').forEach(function (b) {
      b.onclick = function () {
        const jId = b.getAttribute('data-id');
        openConfirmModal('ยืนยันลบกรรมการ', 'ต้องการลบรายชื่อกรรมการตัดสินท่านนี้ใช่หรือไม่?', async function () {
          try { const res = await apiCall('delete_admin_judge', { id: jId }); showToast(res.message); renderAll(); }
          catch (err) { showToast(err.message, 'error'); }
        });
      };
    });

    if (document.getElementById('admMgrForm')) {
      document.getElementById('admMgrForm').onsubmit = async function (e) {
        e.preventDefault();
        try {
          const res = await apiCall('save_admin_manager', {
            id: state.editingManagerId,
            username: document.getElementById('admMgrUser').value,
            password: document.getElementById('admMgrPass').value,
            name: document.getElementById('admMgrName').value,
            phone: document.getElementById('admMgrPhone').value,
          });
          state.editingManagerId = null;
          showToast(res.message); renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    }
    if (document.getElementById('btnCancelMgrEdit')) document.getElementById('btnCancelMgrEdit').onclick = function () { state.editingManagerId = null; renderAll(); };
    main.querySelectorAll('.adm-mgr-edit').forEach(function (b) {
      b.onclick = function () {
        const m = getManager(b.getAttribute('data-id'));
        if (m) openAdminAccountEditModal('manager', m);
      };
    });
    main.querySelectorAll('.adm-mgr-del').forEach(function (b) {
      b.onclick = function () {
        const mId = b.getAttribute('data-id');
        openConfirmModal('ยืนยันลบผู้จัดการแข่งขัน', 'ต้องการลบบัญชีผู้จัดการแข่งขันท่านนี้ใช่หรือไม่?', async function () {
          try { const res = await apiCall('delete_admin_manager', { id: mId }); showToast(res.message); renderAll(); }
          catch (err) { showToast(err.message, 'error'); }
        });
      };
    });

    if (document.getElementById('admRegUserForm')) {
      document.getElementById('admRegUserForm').onsubmit = async function (e) {
        e.preventDefault();
        try {
          const res = await apiCall('save_admin_registrar', {
            id: state.editingRegistrarId,
            username: document.getElementById('admRegUser').value,
            password: document.getElementById('admRegPass').value,
            name: document.getElementById('admRegName').value,
            phone: document.getElementById('admRegPhone').value,
          });
          state.editingRegistrarId = null;
          showToast(res.message); renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    }
    if (document.getElementById('btnCancelRegUserEdit')) document.getElementById('btnCancelRegUserEdit').onclick = function () { state.editingRegistrarId = null; renderAll(); };
    main.querySelectorAll('.adm-regu-edit').forEach(function (b) {
      b.onclick = function () {
        const ru = getRegistrar(b.getAttribute('data-id'));
        if (ru) openAdminAccountEditModal('registrar', ru);
      };
    });
    main.querySelectorAll('.adm-regu-del').forEach(function (b) {
      b.onclick = function () {
        const ruId = b.getAttribute('data-id');
        openConfirmModal('ยืนยันลบเจ้าหน้าที่ลงทะเบียน', 'ต้องการลบบัญชีเจ้าหน้าที่ลงทะเบียนท่านนี้ใช่หรือไม่?', async function () {
          try { const res = await apiCall('delete_admin_registrar', { id: ruId }); showToast(res.message); renderAll(); }
          catch (err) { showToast(err.message, 'error'); }
        });
      };
    });

    if (document.getElementById('admCredForm')) {
      document.getElementById('admCredForm').onsubmit = async function (e) {
        e.preventDefault();
        try {
          const res = await apiCall('save_admin_settings', {
            adminCredentials: {
              currentPass: document.getElementById('admCurPass').value,
              newUsername: document.getElementById('admNewUser').value,
              newDisplayName: document.getElementById('admNewDisplay').value,
              newPass: document.getElementById('admNewPass').value,
            },
          });
          showToast(res.message); renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    }

    if (document.getElementById('btnCleanupUnusedUploads')) {
      document.getElementById('btnCleanupUnusedUploads').onclick = function () {
        openConfirmModal(
          'ยืนยันล้างไฟล์รูปภาพที่ไม่ได้ใช้',
          'ต้องการตรวจสอบและลบไฟล์รูปภาพที่ไม่ได้ถูกใช้งานในระบบออกจากเซิร์ฟเวอร์ใช่หรือไม่?',
          async function () {
            try {
              const res = await apiCall('cleanup_unused_uploads', {});
              showToast(res.message);
              renderAll();
            } catch (err) { showToast(err.message, 'error'); }
          },
          'ยืนยันล้างไฟล์'
        );
      };
    }

    const restoreBtn = document.getElementById('btnRestoreBackup');
    const restoreFileInp = document.getElementById('admRestoreBackupFile');
    if (restoreBtn && restoreFileInp) {
      restoreBtn.onclick = function () { restoreFileInp.click(); };
      restoreFileInp.onchange = function () {
        const file = restoreFileInp.files && restoreFileInp.files[0];
        restoreFileInp.value = '';
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function () {
          try {
            const parsed = JSON.parse(String(reader.result || ''));
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
              throw new Error('รูปแบบไฟล์ JSON ไม่ถูกต้อง');
            }
            const hasCore = Array.isArray(parsed.schools) || Array.isArray(parsed.registrations) || (parsed.schedules && typeof parsed.schedules === 'object');
            if (!hasCore) {
              throw new Error('ไฟล์นี้ไม่ใช่ไฟล์สำรองข้อมูลของระบบการแข่งขัน');
            }
            const schCnt = Array.isArray(parsed.schools) ? parsed.schools.length : 0;
            const regCnt = Array.isArray(parsed.registrations) ? parsed.registrations.length : 0;
            const jdgCnt = Array.isArray(parsed.judges) ? parsed.judges.length : 0;
            openConfirmModal(
              'ยืนยันการนำเข้าไฟล์สำรองข้อมูล',
              'ไฟล์: ' + file.name + ' (โรงเรียน ' + schCnt + ' แห่ง, ทีมสมัคร ' + regCnt + ' ทีม, กรรมการ ' + jdgCnt + ' ท่าน) — ข้อมูลปัจจุบันบนเซิร์ฟเวอร์จะถูกแทนที่ด้วยไฟล์สำรอง (บัญชีผู้ดูแลระบบปัจจุบันจะยังคงอยู่)',
              async function () {
                try {
                  const res = await apiCall('restore_backup', { backup: parsed });
                  showToast(res.message); renderAll();
                } catch (err) { showToast(err.message, 'error'); }
              },
              'ยืนยันกู้คืนข้อมูล'
            );
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'ไม่สามารถอ่านไฟล์ JSON สำรองข้อมูลได้', 'error');
          }
        };
        reader.readAsText(file);
      };
    }
  }

  function renderJudgeScoring(main) {
    const jdg = getCurrentJudge();
    if (!jdg) { main.innerHTML = '<div class="card">สำหรับกรรมการตัดสินเท่านั้น</div>'; return; }
    const isSharedLukthungPanel = isTwoRoundComp(jdg.competitionId);
    const activeJudgeCompId = getEffectiveJudgeCompId(jdg);
    const comp = getComp(activeJudgeCompId);
    const crit = getCriteria(activeJudgeCompId);
    const isTwoRound = isTwoRoundComp(activeJudgeCompId);
    const judgeFinalistLimit = isTwoRound ? getFinalistLimit(activeJudgeCompId, jdg.level) : 10;
    const isDharmaQuiz = activeJudgeCompId === 'comp-7';
    const activeRound = state.judgeScoringRound || 'qualifying';
    const activeRoundLabel = activeRound === 'final' ? 'รอบตัดสิน' : 'รอบคัดเลือก';
    const isChairman = isChairmanJudgePosition(jdg.position);
    const isDharmaLockedNonChairman = false;
    const dharmaLevelConfig = isDharmaQuiz ? getResolvedDharmaConfig(jdg.level) : null;
    const dharmaLevelKeyCount = dharmaLevelConfig ? dharmaLevelConfig.answerKeyConfiguredCount : 0;
    const levelChairmanJudges = state.judges.filter(function (j) {
      return isSameJudgePanelComp(j.competitionId, activeJudgeCompId) && String(j.level || '').trim() === String(jdg.level || '').trim() && isChairmanJudgePosition(j.position);
    });
    const metaKey = activeJudgeCompId + '__' + jdg.level;
    const meta = state.evalMeta[metaKey] || {};
    const isAdminApproved = Boolean(meta.approved);
    const ownJudgeConfirmation = (meta.judgeConfirmations && meta.judgeConfirmations[jdg.id]) || null;
    const isJudgeScoreLocked = Boolean(ownJudgeConfirmation && ownJudgeConfirmation.confirmedAt);
    const isApproved = isAdminApproved || isJudgeScoreLocked;
    const isJudgeCompleted = Boolean(meta.judgeCompleted);
    const ownSchool = jdg.schoolId ? getSchool(jdg.schoolId) : null;

    const maleDivCount = isSharedLukthungPanel
      ? state.registrations.filter(function (r) { return r.competitionId === 'comp-3' && r.level === jdg.level; }).length
      : 0;
    const femaleDivCount = isSharedLukthungPanel
      ? state.registrations.filter(function (r) { return r.competitionId === 'comp-4' && r.level === jdg.level; }).length
      : 0;
    const baseRegs = state.registrations.filter(function (r) { return r.competitionId === activeJudgeCompId && r.level === jdg.level; });
    const isDrawEligible = isDrawEligibleCompetition(activeJudgeCompId);
    const activeDrawRound = (isTwoRound && activeRound === 'final') ? 'final' : 'qualifying';
    const allRankedForLevel = buildCompetitionRankedList(activeJudgeCompId, jdg.level);
    const top5Ties = detectTop5Ties(allRankedForLevel);
    const rankedList = isTwoRound ? allRankedForLevel : [];
    const qualRankMap = {};
    rankedList.forEach(function (e) {
      if (e.qualifyingRank !== null) qualRankMap[e.reg.id] = e.qualifyingRank;
    });
    const baseSortedRegs = (isTwoRound && activeRound === 'final')
      ? baseRegs.slice().sort(function (a, b) {
          const qa = qualRankMap[a.id] !== undefined ? qualRankMap[a.id] : 9999;
          const qb = qualRankMap[b.id] !== undefined ? qualRankMap[b.id] : 9999;
          const aTop = qa <= judgeFinalistLimit ? 0 : 1;
          const bTop = qb <= judgeFinalistLimit ? 0 : 1;
          if (aTop !== bTop) return aTop - bTop;
          return qa - qb;
        })
      : baseRegs;
    const judgeOrderRes = sortRegsByCompetitionOrder(baseSortedRegs, activeJudgeCompId, jdg.level, activeDrawRound);
    const regs = judgeOrderRes.orderedRegs;
    const currentDrawRecord = isDrawEligible ? judgeOrderRes.drawRecord : null;
    const drawnPositionByRegId = isDrawEligible ? judgeOrderRes.drawnPositionByRegId : {};
    const drawCandidateRegs = baseRegs.filter(function (r) {
      if (state.absentRegs[r.id]) return false;
      if (isTwoRound && activeDrawRound === 'final') {
        const qr = qualRankMap[r.id];
        return qr !== undefined && qr <= judgeFinalistLimit;
      }
      return true;
    });
    const checkedInDrawCandidateCount = drawCandidateRegs.filter(function (r) { return isRegCheckedIn(r.id); }).length;

    const regOrderIndexMap = {};
    const schoolStatsMap = {};
    const schoolOptions = [];
    regs.forEach(function (r, idx) {
      regOrderIndexMap[r.id] = idx;
      const sch = getSchool(r.schoolId);
      const schName = (sch && sch.name) ? sch.name : 'ไม่ระบุโรงเรียน';
      if (!schoolStatsMap[r.schoolId]) {
        schoolStatsMap[r.schoolId] = {
          schoolId: r.schoolId,
          schoolName: schName,
          teamCount: 0,
          scoredCount: 0,
          absentCount: 0,
          recusedCount: 0,
          isOwnSchool: Boolean(jdg.schoolId && r.schoolId === jdg.schoolId),
        };
        schoolOptions.push(schoolStatsMap[r.schoolId]);
      }
      const st = schoolStatsMap[r.schoolId];
      st.teamCount += 1;
      const isAb = Boolean(state.absentRegs[r.id]);
      const isRec = Boolean((state.recusedJudges[r.id] && state.recusedJudges[r.id][jdg.id]) || isJudgeOwnSchoolRestricted(jdg, r));
      const hasRoundStore = Boolean(state.roundScores[r.id] || state.roundScoreCriteriaDetails[r.id]);
      const dharmaScoreKeys = isDharmaQuiz ? Object.keys(state.scores[r.id] || {}) : [];
      const savedScoreVal = isTwoRound
        ? ((state.roundScores[r.id] && state.roundScores[r.id][activeRound] ? state.roundScores[r.id][activeRound][jdg.id] : undefined)
          !== undefined
            ? state.roundScores[r.id][activeRound][jdg.id]
            : (activeRound === 'qualifying' && !hasRoundStore && state.scores[r.id] ? state.scores[r.id][jdg.id] : undefined))
        : (isDharmaQuiz
            ? (dharmaScoreKeys.length > 0 ? state.scores[r.id][dharmaScoreKeys[0]] : undefined)
            : (state.scores[r.id] ? state.scores[r.id][jdg.id] : undefined));
      if (isAb) st.absentCount += 1;
      else if (isRec) st.recusedCount += 1;
      else if (savedScoreVal !== undefined && savedScoreVal !== null) st.scoredCount += 1;
    });

    const activeSchoolFilter = schoolStatsMap[state.judgeScoringSchoolFilter] ? state.judgeScoringSchoolFilter : 'all';
    const filteredRegs = activeSchoolFilter === 'all'
      ? regs
      : regs.filter(function (r) { return r.schoolId === activeSchoolFilter; });
    const activeSchoolIdx = activeSchoolFilter === 'all'
      ? -1
      : schoolOptions.findIndex(function (o) { return o.schoolId === activeSchoolFilter; });
    const activeSchoolOpt = activeSchoolIdx >= 0 ? schoolOptions[activeSchoolIdx] : null;

    const cards = filteredRegs.map(function (reg) {
      const idx = regOrderIndexMap[reg.id] !== undefined ? regOrderIndexMap[reg.id] : 0;
      const sch = getSchool(reg.schoolId);
      const isAbsent = Boolean(state.absentRegs[reg.id]);
      const isCheckedIn = isRegCheckedIn(reg.id);
      const isOwnSchool = Boolean(jdg.schoolId && reg.schoolId === jdg.schoolId);
      const isOwnSchoolRestricted = isJudgeOwnSchoolRestricted(jdg, reg);
      const isRecused = Boolean((state.recusedJudges[reg.id] && state.recusedJudges[reg.id][jdg.id]) || isOwnSchoolRestricted);
      const qRank = qualRankMap[reg.id] !== undefined ? qualRankMap[reg.id] : null;
      const isTop10Qual = qRank !== null && qRank <= judgeFinalistLimit;
      const hasRoundStore = Boolean(state.roundScores[reg.id] || state.roundScoreCriteriaDetails[reg.id]);
      const regScoreObj = state.scores[reg.id] || {};
      const dharmaScoreKeys = isDharmaQuiz ? Object.keys(regScoreObj) : [];
      const savedScore = isTwoRound
        ? ((state.roundScores[reg.id] && state.roundScores[reg.id][activeRound] ? state.roundScores[reg.id][activeRound][jdg.id] : undefined)
          !== undefined
            ? state.roundScores[reg.id][activeRound][jdg.id]
            : (activeRound === 'qualifying' && !hasRoundStore && state.scores[reg.id] ? state.scores[reg.id][jdg.id] : undefined))
        : (isDharmaQuiz
            ? (dharmaScoreKeys.length > 0 ? regScoreObj[dharmaScoreKeys[0]] : undefined)
            : (state.scores[reg.id] ? state.scores[reg.id][jdg.id] : undefined));
      const isLocked = savedScore !== undefined && !state.unlockedScoreCards[reg.id];
      const isUncheckedLock = !isAbsent && !isRecused && !isCheckedIn && !isLocked && !isApproved;
      const dharmaLiveInfo = isDharmaQuiz ? getDharmaTeamGradingStatus(reg.id) : null;
      const isClaimedByOther = Boolean(dharmaLiveInfo && dharmaLiveInfo.isClaimedByOther);
      const isClaimedByMe = Boolean(dharmaLiveInfo && dharmaLiveInfo.isClaimedByMe);
      const draft = state.draftCriteriaScores[reg.id] || {};
      const uncheckedNoticeHtml = (!isAbsent && !isRecused && !isCheckedIn)
        ? '<div style="padding:10px 14px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:12.5px;font-weight:700;">⚠️ นักเรียน / โรงเรียน ยังไม่ได้ลงทะเบียน กรุณาลงทะเบียนกับเจ้าหน้าที่ก่อนลงคะแนน</div>'
        : '';

      const dharmaClaimBannerHtml = isDharmaQuiz
        ? '<div id="dharmaClaimBanner_' + esc(reg.id) + '">' +
            buildJudgeDharmaClaimBannerHtml(reg.id, { isAbsent: isAbsent, isRecused: isRecused, isApproved: isApproved }) +
          '</div>'
        : '';

      const dharmaSavedSheet = (isDharmaQuiz && state.dharmaQuizSheets) ? (state.dharmaQuizSheets[reg.id] || null) : null;
      const dharmaGraderId = (dharmaSavedSheet && dharmaSavedSheet.gradedByJudgeId) || (dharmaScoreKeys[0] || '');
      const dharmaGraderObj = dharmaGraderId ? state.judges.find(function (j) { return j.id === dharmaGraderId; }) : null;
      const dharmaGraderLabel = (dharmaSavedSheet && dharmaSavedSheet.gradedByName) || (dharmaGraderObj && dharmaGraderObj.name) || ((dharmaGraderId === '__direct__' || dharmaGraderId === 'admin') ? 'ผู้ดูแลระบบ' : dharmaGraderId);
      const activeDharmaMode = isDharmaQuiz
        ? (state.judgeDharmaModeByReg[reg.id] || ((savedScore !== undefined && !dharmaSavedSheet) ? 'direct' : 'sheet'))
        : 'direct';
      const currentDharmaAnswers = (isDharmaQuiz && dharmaLevelConfig)
        ? (state.dharmaSheetDrafts[reg.id] || (dharmaSavedSheet && dharmaSavedSheet.answers) || [])
        : [];
      const dharmaBulkStr = (isDharmaQuiz && dharmaLevelConfig)
        ? (state.dharmaBulkInputByReg[reg.id] !== undefined
            ? state.dharmaBulkInputByReg[reg.id]
            : answersToBulkString(currentDharmaAnswers, dharmaLevelConfig.choiceStyle, dharmaLevelConfig.questionCount))
        : '';
      const dharmaPreview = (isDharmaQuiz && dharmaLevelConfig)
        ? gradeDharmaQuizPreview(dharmaLevelConfig, currentDharmaAnswers)
        : { correctCount: 0, answeredCount: 0, score: 0 };
      const dharmaLabels = (isDharmaQuiz && dharmaLevelConfig)
        ? getDharmaChoiceLabels(dharmaLevelConfig.choiceStyle)
        : { A: 'ก', B: 'ข', C: 'ค', D: 'ง' };

      const dharmaModeTabsHtml = (isDharmaQuiz && !isAbsent && !isRecused)
        ? '<div class="row-between" style="gap:8px;padding-bottom:6px;border-bottom:1px solid #f1f5f9;">' +
            '<div class="tabs">' +
              '<button type="button" class="tab-btn jdg-dharma-mode ' + (activeDharmaMode === 'sheet' ? 'active' : '') + '" data-reg="' + esc(reg.id) + '" data-mode="sheet">📝 คีย์คำตอบจากกระดาษคำตอบ (ตรวจอัตโนมัติ)</button>' +
              '<button type="button" class="tab-btn jdg-dharma-mode ' + (activeDharmaMode === 'direct' ? 'active-amber' : '') + '" data-reg="' + esc(reg.id) + '" data-mode="direct">✏️ กรอกคะแนนจากการตรวจปกติ</button>' +
            '</div>' +
            '<div class="row-wrap" style="gap:6px;">' +
              (!(isAbsent || isLocked || isApproved || isRecused || isClaimedByOther) ? '<button type="button" class="btn btn-primary btn-xs jdg-dharma-scan" data-reg="' + esc(reg.id) + '">📷 สแกนตรวจด้วยกล้อง</button>' : '') +
              '<button type="button" class="btn btn-outline btn-xs jdg-dharma-print-team" data-reg="' + esc(reg.id) + '">🖨 พิมพ์กระดาษคำตอบทีมนี้</button>' +
              (dharmaSavedSheet
                ? '<span class="badge badge-sky">ตรวจกระดาษแล้ว (' + dharmaSavedSheet.correctCount + '/' + dharmaSavedSheet.totalQuestions + ' ข้อ)</span>'
                : (savedScore !== undefined ? '<span class="badge badge-emerald">กรอกคะแนนปกติแล้ว</span>' : '')) +
              (dharmaGraderLabel ? '<span class="badge badge-slate">ผู้ตรวจ: ' + esc(dharmaGraderLabel) + '</span>' : '') +
            '</div>' +
          '</div>'
        : '';

      let inputsHtml = '';
      if (isRecused) {
        inputsHtml = '<div style="padding:12px 14px;border-radius:10px;background:#fffbeb;border:1px solid #fcd34d;color:#92400e;font-size:13px;font-weight:600;">🔒 จำกัดสิทธิ์การลงคะแนน: ท่านสังกัดโรงเรียนเดียวกับผู้เข้าแข่งขัน จึงไม่มีสิทธิ์ลงคะแนนตัดสินให้ทีมโรงเรียนของตนเองในกิจกรรมนี้ (ยกเว้นกิจกรรมตอบปัญหาธรรมะ) ระบบจะคำนวณผลจากคะแนนของกรรมการท่านอื่นแทน</div>';
      } else if (isDharmaQuiz && activeDharmaMode === 'sheet' && dharmaLevelConfig) {
        const sheetDisabled = isAbsent || isLocked || isApproved || isRecused || isClaimedByOther;
        const bulkReadonlyAttr = isUncheckedLock ? ' readonly data-unchecked="1" placeholder="รอลงทะเบียน"' : '';
        const bulkExtraStyle = isUncheckedLock ? 'background:#fffbeb;border-color:#fde68a;color:#b45309;cursor:not-allowed;' : '';
        inputsHtml = uncheckedNoticeHtml + dharmaClaimBannerHtml + dharmaModeTabsHtml +
          '<div class="stack-sm" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;">' +
            (dharmaLevelKeyCount === 0
              ? '<div style="padding:8px 12px;border-radius:8px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:12px;font-weight:700;">⚠️ ยังไม่ได้ตั้งค่าเฉลยข้อสอบ (สามารถคีย์คำตอบของนักเรียนไว้ก่อนได้ ระบบจะคำนวณคะแนนให้ทันทีเมื่อประธานตั้งค่าเฉลย)</div>'
              : '') +
            '<div class="row-wrap" style="gap:8px;align-items:center;">' +
              '<input type="text" class="input jdg-dharma-bulk" data-reg="' + esc(reg.id) + '" style="flex:1;min-width:220px;font-family:monospace;letter-spacing:1.2px;' + bulkExtraStyle + '" value="' + esc(isUncheckedLock ? '' : dharmaBulkStr) + '"' + (bulkReadonlyAttr ? bulkReadonlyAttr : ' placeholder="พิมพ์คำตอบรวดเดียว เช่น ' + esc(dharmaLabels.A + dharmaLabels.B + dharmaLabels.C + dharmaLabels.D) + '..."') + (sheetDisabled ? ' disabled' : '') + ' />' +
              '<button type="button" class="btn btn-rose btn-xs jdg-dharma-clear" data-reg="' + esc(reg.id) + '"' + ((sheetDisabled || isUncheckedLock) ? ' disabled' : '') + '>ล้างคำตอบ</button>' +
            '</div>' +
            '<div id="dharmaGrid_' + esc(reg.id) + '">' +
              renderDharmaBubbleGridHtml({
                questionCount: dharmaLevelConfig.questionCount,
                choiceStyle: dharmaLevelConfig.choiceStyle,
                answers: currentDharmaAnswers,
                answerKey: dharmaLevelConfig.answerKey,
                disabled: sheetDisabled,
                dataAttr: 'data-jdg-q="' + esc(reg.id) + '" data-qidx',
              }) +
            '</div>' +
            '<div id="dharmaPreview_' + esc(reg.id) + '" class="row-between" style="font-size:12.5px;font-weight:700;padding:8px 10px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;">' +
              '<span>ตอบแล้ว ' + dharmaPreview.answeredCount + '/' + dharmaLevelConfig.questionCount + ' ข้อ • ถูก <span style="color:#047857;">' + dharmaPreview.correctCount + '</span> ข้อ (ข้อละ ' + dharmaLevelConfig.pointsPerQuestion + ')</span>' +
              '<span style="font-size:14px;color:#047857;">คะแนนอัตโนมัติ: ' + dharmaPreview.score.toFixed(2) + ' คะแนน</span>' +
            '</div>' +
          '</div>';
      } else {
        inputsHtml = uncheckedNoticeHtml + dharmaClaimBannerHtml + dharmaModeTabsHtml + crit.map(function (c) {
          const val = (!isUncheckedLock && draft[c.key] !== undefined) ? draft[c.key] : '';
          const inputDisabledAttr = (isAbsent || isLocked || isApproved || isRecused || isClaimedByOther) ? ' disabled' : '';
          const inputReadonlyAttr = isUncheckedLock ? ' readonly data-unchecked="1" placeholder="รอลงทะเบียน"' : '';
          const extraStyle = isUncheckedLock ? 'background:#fffbeb;border-color:#fde68a;color:#b45309;cursor:not-allowed;' : '';
          return '<div class="row-between crit-row-wrap" data-reg="' + esc(reg.id) + '" data-unchecked="' + (isUncheckedLock ? '1' : '0') + '" style="gap:10px;padding:6px 0;border-bottom:1px solid #f1f5f9;">' +
            '<span style="font-size:13px;">' + esc(c.label) + ' <strong style="color:#b45309;">(เต็ม ' + esc(c.max) + ')</strong></span>' +
            '<input type="number" min="0" max="' + esc(c.max) + '" step="0.5" class="input crit-inp" style="width:110px;text-align:right;' + extraStyle + '" data-reg="' + esc(reg.id) + '" data-key="' + esc(c.key) + '" data-max="' + esc(c.max) + '" value="' + esc(val) + '"' + inputDisabledAttr + inputReadonlyAttr + ' />' +
          '</div>';
        }).join('');
      }

      const sumVal = (isDharmaQuiz && activeDharmaMode === 'sheet')
        ? ((isLocked && savedScore !== undefined) ? Number(savedScore) : dharmaPreview.score)
        : crit.reduce(function (acc, c) {
            const v = Number(draft[c.key]);
            return acc + (Number.isNaN(v) ? 0 : v);
          }, 0);

      const songMetaHtml = isTwoRound
        ? '<div style="font-size:12px;color:#b45309;margin-top:4px;">🎵 ' +
            esc(activeRound === 'final' ? ('เพลงรอบตัดสิน: ' + (reg.finalSong || '-')) : ('เพลงรอบคัดเลือก: ' + (reg.qualifyingSong || '-'))) +
          '</div>'
        : '';

      const qualRankBadge = isTwoRound && qRank !== null
        ? (isTop10Qual
            ? '<span class="badge badge-emerald">🏆 เข้ารอบตัดสิน (คัดเลือกอันดับที่ ' + qRank + ')</span> '
            : '<span class="badge badge-slate">คัดเลือกอันดับที่ ' + qRank + ' (ไม่เข้าเกณฑ์ 1–' + judgeFinalistLimit + ')</span> ')
        : '';

      const tiedGroup = top5Ties.tiedByRegId[reg.id] || null;
      const savedTieNote = String(state.tieBreakNotes[reg.id] || '');
      const draftTieNote = Object.prototype.hasOwnProperty.call(state.tieNoteDrafts, reg.id)
        ? state.tieNoteDrafts[reg.id]
        : savedTieNote;

      const cardBgStyle = isAbsent
        ? 'opacity:0.65;background:#fff1f2;'
        : (isRecused ? 'background:#fffbeb;border-color:#fde68a;' : (isClaimedByOther ? 'background:#fff1f2;border-color:#fda4af;' : (isClaimedByMe ? 'border-color:#38bdf8;' : (tiedGroup ? 'background:#fff1f2;border-color:#fda4af;' : ''))));

      const cardTieNoteHtml = (!isAbsent && (tiedGroup || savedTieNote !== ''))
        ? '<div style="margin-top:8px;padding:10px 12px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;" class="stack-sm">' +
            '<div style="font-size:12px;font-weight:800;color:#78350f;">📝 หมายเหตุการตัดสิน (สำหรับทีมที่คะแนนลำดับที่ 1–5 เท่ากัน)</div>' +
            (isChairman && !isApproved
              ? '<div class="row-wrap" style="gap:8px;">' +
                  '<input type="text" maxlength="500" class="input jdg-tie-note-inp" data-reg="' + esc(reg.id) + '" style="flex:1;min-width:200px;" value="' + esc(draftTieNote) + '" placeholder="ระบุเหตุผล/ผลการตัดสินชี้ขาดของประธานกรรมการตัดสิน..." />' +
                  '<button type="button" class="btn btn-amber btn-xs jdg-save-tie-note" data-reg="' + esc(reg.id) + '">💾 บันทึกหมายเหตุ</button>' +
                '</div>'
              : '<div style="font-size:12.5px;font-weight:600;color:#78350f;">' + esc(savedTieNote || 'รอประธานกรรมการตัดสินระบุหมายเหตุและจัดลำดับ 1–5') + '</div>') +
          '</div>'
        : '';

      const saveBtnHtml = (!isAbsent && !isRecused && !isLocked && !isClaimedByOther)
        ? ((isDharmaQuiz && activeDharmaMode === 'sheet')
            ? '<button type="button" class="btn btn-primary btn-xs jdg-dharma-save-sheet" data-reg="' + esc(reg.id) + '"' + (isApproved ? ' disabled' : '') + '>✓ ตรวจและบันทึกคะแนน (' + dharmaPreview.score.toFixed(2) + ')</button>'
            : '<button type="button" class="btn btn-primary btn-xs jdg-save-one" data-reg="' + esc(reg.id) + '"' + (isApproved ? ' disabled' : '') + '>💾 บันทึกทีมนี้</button>')
        : '';

      const drawnPos = drawnPositionByRegId[reg.id];
      return '<div class="card stack-sm" style="' + cardBgStyle + '">' +
        '<div class="row-between">' +
          '<div>' +
          (drawnPos ? '<span class="badge" style="background:#0284c7;color:#fff;border-color:#0284c7;">🎲 ลำดับแข่งขันที่ ' + drawnPos + '</span> ' : '') +
          '<span class="badge badge-sky">ทีมที่ ' + (idx + 1) + '</span> ' +
          (isDharmaQuiz
            ? '<span id="dharmaTopClaimBadge_' + esc(reg.id) + '">' +
                (isClaimedByOther
                  ? '<span class="badge badge-rose">⏳ กำลังตรวจโดย ' + esc(dharmaLiveInfo.claim.judgeName || 'กรรมการ') + '</span> '
                  : (isClaimedByMe ? '<span class="badge badge-sky">● คุณกำลังตรวจ</span> ' : '')) +
              '</span>'
            : '') +
          (!isAbsent
            ? (isCheckedIn
                ? '<span class="badge badge-emerald">ลงทะเบียนรายงานตัวแล้ว</span> '
                : '<span class="badge badge-slate">ยังไม่รายงานตัว</span> ')
            : '') +
          (tiedGroup ? '<span class="badge badge-rose">⚠️ คะแนนลำดับ 1–5 เท่ากัน (' + esc(tiedGroup.scoreText) + ')</span> ' : '') +
          (isTwoRound ? '<span class="badge badge-amber">' + esc(activeRoundLabel) + '</span> ' : '') +
          qualRankBadge +
          (isOwnSchool ? '<span class="badge badge-amber">🏫 ทีมโรงเรียนของตน</span> ' : '') +
          (isRecused ? '<span class="badge badge-rose">จำกัดสิทธิ์ลงคะแนน (โรงเรียนของตน)</span> ' : '') +
          '<h3 style="margin:6px 0 2px;">' + esc(sch ? sch.name : '-') + '</h3>' +
          '<div style="font-size:13px;color:#475569;">ผู้เข้าแข่งขัน: ' + esc((reg.students || []).map(function (s) { return s.name; }).join(', ')) + '</div>' +
          songMetaHtml + '</div>' +
          '<div class="row-wrap">' +
            (isAbsent
              ? '<span class="badge badge-rose">ไม่เข้าร่วมแข่งขัน</span>'
              : (isRecused
                  ? '<span class="badge badge-amber" style="font-size:13px;">จำกัดสิทธิ์ (โรงเรียนตน)</span>'
                  : '<span class="badge badge-amber" style="font-size:14px;">รวม: <span id="sum_' + esc(reg.id) + '">' + sumVal.toFixed(2) + '</span> / 100</span>')) +
            (!isAbsent && !isRecused && isLocked ? '<button type="button" class="btn btn-outline btn-xs jdg-unlock" data-reg="' + esc(reg.id) + '"' + (isApproved ? ' disabled' : '') + '>' + (isDharmaQuiz ? '✏ แก้ไขคำตอบ / คะแนน' : '✏ แก้ไขคะแนน') + '</button>' : '') +
            saveBtnHtml +
          '</div>' +
        '</div>' +
        inputsHtml +
        cardTieNoteHtml +
      '</div>';
    }).join('');

    const tieAlertPanelHtml = (top5Ties.hasTop5Tie && !isApproved)
      ? '<div class="card stack-sm" style="background:#fff1f2;border:2px solid #fda4af;color:#881337;">' +
          '<div class="row-between">' +
            '<div>' +
              '<h3 style="margin:0;color:#881337;">⚠️ ' + (isChairman ? 'แจ้งเตือนประธานกรรมการตัดสิน: พบคะแนนลำดับที่ 1–5 เท่ากัน!' : 'แจ้งเตือน: พบคะแนนลำดับที่ 1–5 เท่ากัน (รอประธานกรรมการตัดสินจัดลำดับ 1–5)') + '</h3>' +
              '<p style="margin:4px 0 0;font-size:12.5px;line-height:1.5;color:#9f1239;">' +
                (isChairman
                  ? 'กรุณาพิจารณาตัดสินและปรับคะแนนให้ลำดับที่ 1–5 มีคะแนนไม่เท่ากันทุกทีม พร้อมระบุหมายเหตุการตัดสินในทีมที่คะแนนเท่ากันด้านล่าง (ระบบจะไม่อนุญาตให้แจ้งเสร็จสมบูรณ์จนกว่าคะแนนลำดับ 1–5 จะไม่เท่ากัน)'
                  : 'ขณะนี้มีทีมในลำดับที่ 1–5 ได้คะแนนรวมเท่ากัน ระบบได้แจ้งประธานกรรมการตัดสินเพื่อจัดลำดับ 1–5 ให้คะแนนไม่เท่ากันและบันทึกหมายเหตุการตัดสินแล้ว') +
              '</p>' +
            '</div>' +
            '<span class="badge badge-rose">พบ ' + top5Ties.groups.length + ' กลุ่มที่คะแนนเท่ากัน</span>' +
          '</div>' +
          top5Ties.groups.map(function (grp) {
            return '<div class="card-compact stack-sm" style="background:#fff;border-color:#fecdd3;">' +
              '<div class="row-between" style="font-size:12.5px;font-weight:800;color:#881337;border-bottom:1px solid #ffe4e6;padding-bottom:6px;">' +
                '<span>คะแนนเท่ากันที่ <strong style="color:#e11d48;">' + esc(grp.scoreText) + '</strong> คะแนน (อันดับที่ ' + esc(grp.ranks.join(', ')) + ')</span>' +
                '<span class="badge badge-amber">จำนวน ' + grp.entries.length + ' ทีม</span>' +
              '</div>' +
              grp.entries.map(function (entry) {
                const sch = getSchool(entry.reg.schoolId);
                const savedTieNote = String(state.tieBreakNotes[entry.reg.id] || '');
                const draftTieNote = Object.prototype.hasOwnProperty.call(state.tieNoteDrafts, entry.reg.id)
                  ? state.tieNoteDrafts[entry.reg.id]
                  : savedTieNote;
                const roundAttr = (isTwoRound && entry.roundGroup === 'final_top10') ? 'final' : '';
                return '<div style="padding:8px 10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;" class="stack-sm">' +
                  '<div class="row-between">' +
                    '<div style="font-size:12.5px;"><strong>' + esc(sch ? sch.name : '-') + '</strong> • ' + esc((entry.reg.students || []).map(function (s) { return s.name; }).join(', ') || '-') + '</div>' +
                    '<button type="button" class="btn btn-sky btn-xs jdg-jump-tie-team" data-school="' + esc(entry.reg.schoolId) + '" data-reg="' + esc(entry.reg.id) + '" data-round="' + esc(roundAttr) + '">✏ ไปที่ทีมนี้ / แก้ไขคะแนน</button>' +
                  '</div>' +
                  (isChairman
                    ? '<div class="row-wrap" style="gap:6px;">' +
                        '<input type="text" maxlength="500" class="input jdg-tie-note-inp" data-reg="' + esc(entry.reg.id) + '" style="flex:1;min-width:200px;" value="' + esc(draftTieNote) + '" placeholder="ระบุหมายเหตุการตัดสินสำหรับทีมนี้..." />' +
                        '<button type="button" class="btn btn-amber btn-xs jdg-save-tie-note" data-reg="' + esc(entry.reg.id) + '">💾 บันทึกหมายเหตุ</button>' +
                      '</div>'
                    : (savedTieNote ? '<div style="font-size:12px;color:#92400e;font-weight:600;">หมายเหตุการตัดสิน: ' + esc(savedTieNote) + '</div>' : '')) +
                '</div>';
              }).join('') +
            '</div>';
          }).join('') +
        '</div>'
      : '';

    const ownEligibleRegs = baseRegs.filter(function (r) {
      if (state.absentRegs && state.absentRegs[r.id]) return false;
      if (state.recusedJudges && state.recusedJudges[r.id] && state.recusedJudges[r.id][jdg.id]) return false;
      if (!isDharmaQuiz && jdg.schoolId && r.schoolId && jdg.schoolId === r.schoolId) return false;
      return true;
    });
    const ownExpCnt = ownEligibleRegs.length;
    let ownScCnt = 0;
    let ownFinExpCnt = 0;
    let ownFinScCnt = 0;
    if (isDharmaQuiz) {
      ownScCnt = ownEligibleRegs.filter(function (r) {
        const sm = (state.scores && state.scores[r.id]) || {};
        return Object.keys(sm).some(function (k) { return sm[k] !== undefined && sm[k] !== null && !isNaN(Number(sm[k])); });
      }).length;
    } else if (isTwoRound) {
      ownScCnt = ownEligibleRegs.filter(function (r) {
        const rs = state.roundScores && state.roundScores[r.id];
        const hasRS = Boolean(rs && (rs.qualifying || rs.final));
        const qv = (hasRS && rs.qualifying && rs.qualifying[jdg.id] !== undefined)
          ? rs.qualifying[jdg.id]
          : (!hasRS && state.scores && state.scores[r.id] ? state.scores[r.id][jdg.id] : undefined);
        return qv !== undefined && qv !== null && !isNaN(Number(qv));
      }).length;
      const anyFinOwn = baseRegs.some(function (r) {
        const fm = state.roundScores && state.roundScores[r.id] && state.roundScores[r.id].final;
        return fm && Object.keys(fm).length > 0;
      });
      if (anyFinOwn) {
        const finSetOwn = {};
        allRankedForLevel.forEach(function (e) { if (e.roundGroup === 'final_top10') finSetOwn[e.reg.id] = true; });
        const finRegsOwn = ownEligibleRegs.filter(function (r) { return Boolean(finSetOwn[r.id]); }).slice(0, judgeFinalistLimit);
        ownFinExpCnt = finRegsOwn.length;
        ownFinScCnt = finRegsOwn.filter(function (r) {
          const fv = state.roundScores && state.roundScores[r.id] && state.roundScores[r.id].final ? state.roundScores[r.id].final[jdg.id] : undefined;
          return fv !== undefined && fv !== null && !isNaN(Number(fv));
        }).length;
      }
    } else {
      ownScCnt = ownEligibleRegs.filter(function (r) {
        const sv = state.scores && state.scores[r.id] ? state.scores[r.id][jdg.id] : undefined;
        return sv !== undefined && sv !== null && !isNaN(Number(sv));
      }).length;
    }
    const ownPendCnt = Math.max(0, ownExpCnt - ownScCnt);
    const ownFinPendCnt = Math.max(0, ownFinExpCnt - ownFinScCnt);
    const canOwnConfirm = !isApproved && ownExpCnt > 0 && ownPendCnt === 0 && ownFinPendCnt === 0;

    let ownConfirmDateLabel = '-';
    if (ownJudgeConfirmation && ownJudgeConfirmation.confirmedAt) {
      try {
        ownConfirmDateLabel = new Date(ownJudgeConfirmation.confirmedAt).toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' });
      } catch (_e) { ownConfirmDateLabel = String(ownJudgeConfirmation.confirmedAt); }
    }

    const statusBannersHtml =
      (isAdminApproved
        ? '<div class="card" style="border-color:#cbd5e1;background:#f8fafc;color:#334155;"><strong>🔒 ผู้ดูแลระบบอนุมัติผลคะแนนรายการและระดับชั้นนี้แล้ว</strong> จึงไม่สามารถบันทึกหรือแก้ไขคะแนนเพิ่มเติมได้</div>'
        : '') +
      (!isAdminApproved && isJudgeScoreLocked
        ? '<div class="card" style="border-color:#a7f3d0;background:#ecfdf5;color:#065f46;"><strong>🔒 ท่านยืนยันการลงคะแนนเรียบร้อยแล้ว (ระบบล็อกคะแนนไว้แล้ว)</strong><div style="font-size:12px;margin-top:4px;">ยืนยันเมื่อ ' + esc(ownConfirmDateLabel) + ' • จำนวน ' + (ownJudgeConfirmation.scoredCount !== undefined ? ownJudgeConfirmation.scoredCount : ownScCnt) + '/' + (ownJudgeConfirmation.expectedCount !== undefined ? ownJudgeConfirmation.expectedCount : ownExpCnt) + ' ทีม' + (ownJudgeConfirmation.finalExpectedCount ? (' (รอบตัดสิน ' + (ownJudgeConfirmation.finalScoredCount || 0) + '/' + ownJudgeConfirmation.finalExpectedCount + ' ทีม)') : '') + ' — หากต้องการแก้ไขกรุณาแจ้งผู้ดูแลระบบหรือผู้จัดการแข่งขันเพื่อปลดล็อก</div></div>'
        : '') +
      (!isAdminApproved && isJudgeCompleted
        ? '<div class="card" style="border-color:#a7f3d0;background:#ecfdf5;color:#065f46;"><strong>✓ ประธานกรรมการตัดสินได้แจ้งการตัดสินเสร็จสมบูรณ์ทุกโรงเรียนไปยังผู้ดูแลระบบแล้ว</strong> (รอผู้ดูแลระบบตรวจสอบและอนุมัติผลคะแนน)</div>'
        : '') +
      tieAlertPanelHtml;

    const roundSwitcherHtml = isTwoRound
      ? '<div class="card stack-sm" style="border-color:#fde68a;background:#fffbeb;">' +
          '<div class="row-between">' +
            '<div><strong>🎵 เลือกรอบการลงคะแนน (2 รอบ)</strong><div style="font-size:12px;color:#92400e;">รอบตัดสินจะนำลำดับที่ 1–' + judgeFinalistLimit + ' ของรอบคัดเลือกมาแข่งขัน และประกาศผลรวม 2 รอบ (รอบตัดสิน 1–' + judgeFinalistLimit + ' ตามด้วยรอบคัดเลือกที่เหลือต่อท้าย)</div></div>' +
            '<div class="tabs">' +
              '<button type="button" class="tab-btn ' + (activeRound === 'qualifying' ? 'active-amber' : '') + '" id="btnRoundQual">1. รอบคัดเลือก</button>' +
              '<button type="button" class="tab-btn ' + (activeRound === 'final' ? 'active' : '') + '" id="btnRoundFinal">2. รอบตัดสิน (1–' + judgeFinalistLimit + ')</button>' +
            '</div>' +
          '</div>' +
          '<div class="row-wrap" style="padding-top:8px;border-top:1px solid #fde68a;gap:8px;align-items:center;">' +
            '<span style="font-size:12px;font-weight:700;color:#78350f;">🎯 จำนวนทีมเข้ารอบตัดสิน:</span>' +
            ALLOWED_FINALIST_LIMITS.map(function (lim) {
              return '<button type="button" class="btn btn-xs ' + (judgeFinalistLimit === lim ? 'btn-amber' : 'btn-outline') + ' btn-jdg-finalist-limit" data-limit="' + lim + '"' + (isApproved ? ' disabled' : '') + '>' + lim + ' ทีม</button>';
            }).join('') +
            '<span style="font-size:11.5px;color:#92400e;">' + (isApproved ? 'ล็อกแล้ว' : 'กำหนดได้ 5 / 7 / 10 ทีม (ปัจจุบัน ' + judgeFinalistLimit + ' ทีม)') + '</span>' +
          '</div>' +
        '</div>'
      : '';

    const ownConfirmBtnHtml =
      '<button type="button" class="btn ' + (isJudgeScoreLocked ? 'btn-emerald' : (canOwnConfirm ? 'btn-emerald' : 'btn-outline')) + '" id="btnOwnConfirmScores"' + (isApproved ? ' disabled' : '') + '>' +
        (isJudgeScoreLocked ? '🔒 ยืนยันการลงคะแนนแล้ว' : ('✓ ยืนยันการลงคะแนน (' + ownScCnt + '/' + ownExpCnt + ')')) +
      '</button>';

    const chairmanBtnHtml =
      ownConfirmBtnHtml +
      (isChairman
        ? '<button type="button" class="btn ' + (isJudgeCompleted ? 'btn-emerald' : 'btn-amber') + '" id="btnToggleChairmanComplete"' + (isAdminApproved ? ' disabled' : '') + '>' +
            (isJudgeCompleted ? '✓ แจ้งเสร็จสมบูรณ์แล้ว (คลิกยกเลิก)' : '📢 แจ้งการตัดสินว่าเสร็จสมบูรณ์ทุกโรงเรียน') +
          '</button>'
        : '');

    const schoolSelectorHtml = regs.length > 0
      ? '<div class="card stack-sm" style="border-color:#bae6fd;">' +
          '<div class="row-between">' +
            '<div>' +
              '<strong style="font-size:14px;color:#0f172a;">🏫 แถบเลือกโรงเรียนที่จะลงคะแนน (' + esc(comp ? comp.name : '-') + ')</strong>' +
              '<div style="font-size:12px;color:#64748b;margin-top:2px;">เลือกโรงเรียนที่ต้องการลงคะแนนได้ทันที หรือแสดงทั้งหมด (' + schoolOptions.length + ' โรงเรียน • ' + regs.length + ' ทีม)</div>' +
            '</div>' +
            '<div class="row-wrap">' +
              '<span class="badge badge-sky">กำลังแสดง ' + filteredRegs.length + ' / ' + regs.length + ' ทีม</span>' +
              (activeSchoolIdx >= 0
                ? '<button type="button" class="btn btn-outline btn-xs" id="btnJudgeSchoolPrev"' + (activeSchoolIdx <= 0 ? ' disabled' : '') + '>‹ ก่อนหน้า</button>' +
                  '<button type="button" class="btn btn-outline btn-xs" id="btnJudgeSchoolNext"' + (activeSchoolIdx >= schoolOptions.length - 1 ? ' disabled' : '') + '>ถัดไป ›</button>' +
                  '<button type="button" class="btn btn-sky btn-xs" id="btnJudgeSchoolAll">แสดงทั้งหมด</button>'
                : '') +
            '</div>' +
          '</div>' +
          '<div class="row-wrap">' +
            '<select class="select" id="judgeSchoolSelect" style="flex:1;min-width:240px;">' +
              '<option value="all">-- แสดงทุกโรงเรียน (' + schoolOptions.length + ' โรงเรียน / ' + regs.length + ' ทีม) --</option>' +
              schoolOptions.map(function (opt, oIdx) {
                const activeCnt = Math.max(0, opt.teamCount - opt.absentCount - opt.recusedCount);
                let stLabel = 'รอลงคะแนน (' + opt.scoredCount + '/' + activeCnt + ' ทีม)';
                if (opt.absentCount === opt.teamCount) stLabel = 'ไม่เข้าร่วมแข่งขัน';
                else if (opt.recusedCount === opt.teamCount) stLabel = 'จำกัดสิทธิ์ (โรงเรียนตน)';
                else if (activeCnt > 0 && opt.scoredCount >= activeCnt) stLabel = 'ลงคะแนนแล้ว (' + opt.scoredCount + '/' + activeCnt + ')';
                return '<option value="' + esc(opt.schoolId) + '"' + (activeSchoolFilter === opt.schoolId ? ' selected' : '') + '>' + (oIdx + 1) + '. ' + esc(opt.schoolName) + ' — ' + esc(stLabel) + (opt.isOwnSchool ? ' [โรงเรียนของตน]' : '') + '</option>';
              }).join('') +
            '</select>' +
            (activeSchoolOpt ? '<span class="badge badge-sky">โรงเรียนที่เลือก: ' + esc(activeSchoolOpt.schoolName) + '</span>' : '') +
          '</div>' +
          '<div class="row-wrap" style="max-height:150px;overflow-y:auto;">' +
            '<button type="button" class="btn btn-xs jdg-school-btn ' + (activeSchoolFilter === 'all' ? 'btn-sky' : 'btn-outline') + '" data-school="all">ทุกโรงเรียน (' + regs.length + ')</button>' +
            schoolOptions.map(function (opt) {
              const isSel = activeSchoolFilter === opt.schoolId;
              const activeCnt = Math.max(0, opt.teamCount - opt.absentCount - opt.recusedCount);
              const isDone = activeCnt > 0 && opt.scoredCount >= activeCnt;
              const isAllAb = opt.absentCount === opt.teamCount;
              const isAllRec = opt.recusedCount === opt.teamCount;
              const cls = isSel ? 'btn-sky' : (isDone ? 'btn-emerald' : (isAllRec ? 'btn-amber' : (isAllAb ? 'btn-rose' : 'btn-outline')));
              const suffix = isDone ? ' ✓' : (isAllRec ? ' (จำกัดสิทธิ์)' : (isAllAb ? ' (ไม่มา)' : ' (' + opt.scoredCount + '/' + activeCnt + ')'));
              return '<button type="button" class="btn btn-xs jdg-school-btn ' + cls + '" data-school="' + esc(opt.schoolId) + '">' + esc(opt.schoolName) + esc(suffix) + '</button>';
            }).join('') +
          '</div>' +
        '</div>'
      : '';

    const dharmaInfoBarHtml = (isDharmaQuiz && dharmaLevelConfig)
      ? '<div class="card row-between" style="border-color:#bae6fd;background:#f0f9ff;color:#0c4a6e;">' +
          '<div style="font-size:12.5px;line-height:1.5;">' +
            '<div>📝 <strong>ระบบช่วยตรวจกระดาษคำตอบตอบปัญหาธรรมะ (ร่วมตรวจได้ทุกกรรมการในระดับ)</strong> <span class="badge badge-emerald" style="margin-left:6px;">🟢 ซิงค์สถานะเรียลไทม์อัตโนมัติ</span> <span id="dharmaLiveSyncClock" style="font-size:11px;font-weight:700;color:#047857;margin-left:4px;"></span></div>' +
            '<div>กระดาษคำตอบ: <strong>' + dharmaLevelConfig.questionCount + ' ข้อ</strong> (ข้อละ ' + dharmaLevelConfig.pointsPerQuestion + ' คะแนน) • ตั้งค่าเฉลยแล้ว <strong>' + dharmaLevelKeyCount + '/' + dharmaLevelConfig.questionCount + '</strong> ข้อ • ระบบแจ้งสถานะ &quot;กำลังตรวจโดย...&quot; และป้องกันบันทึกทับให้อัตโนมัติ</div>' +
          '</div>' +
          '<div class="row-wrap">' +
            (!isApproved ? '<button type="button" class="btn btn-primary btn-xs" id="btnJdgDharmaOmrScan">📷 สแกนตรวจจากกล้อง / ภาพ</button>' : '') +
            '<button type="button" class="btn btn-outline btn-xs" id="btnJdgDharmaPrintBlank">🖨 พิมพ์กระดาษคำตอบเปล่า</button>' +
            (isChairman && !isApproved ? '<button type="button" class="btn btn-sky btn-xs" id="btnJdgDharmaConfig">⚙ ตั้งค่ากระดาษคำตอบและเฉลย</button>' : '') +
          '</div>' +
        '</div>'
      : '';

    const drawOrderPanelHtml = isDrawEligible
      ? '<div class="card stack-sm" style="border-color:#7dd3fc;background:linear-gradient(to right,#f0f9ff,#eef2ff);">' +
          '<div class="row-between" style="flex-wrap:wrap;gap:12px;">' +
            '<div style="flex:1;min-width:240px;">' +
              '<div class="row-wrap" style="gap:6px;align-items:center;margin-bottom:4px;">' +
                '<strong style="font-size:14px;color:#0f172a;">🎲 จับสลากสุ่มลำดับทีมแข่งขัน' + (isTwoRound ? (' (' + esc(activeRoundLabel) + ')') : '') + '</strong>' +
                '<span class="badge badge-amber">เฉพาะประธานกรรมการตัดสินต่อหน้าทีมที่เข้าแข่งขันเท่านั้น</span>' +
              '</div>' +
              '<div style="font-size:12.5px;color:#475569;line-height:1.5;">' +
                (currentDrawRecord
                  ? ('จับสลากแล้ว <strong>' + currentDrawRecord.order.length + ' ทีม</strong> (ครั้งที่ ' + esc(currentDrawRecord.drawCount) + ') โดย <strong>' + esc(currentDrawRecord.drawnByName || 'ประธานกรรมการตัดสิน') + '</strong> • ระบบเรียงลำดับทีมด้านล่างตามผลจับสลากให้อัตโนมัติ')
                  : (isChairman
                      ? 'กดเปิดหน้าต่างจับสลากเพื่อแสดงบนหน้าจอต่อหน้าผู้เข้าแข่งขัน และสุ่มลำดับคิวการแข่งขันอย่างโปร่งใส'
                      : 'รอประธานกรรมการตัดสินกดจับสลากสุ่มลำดับทีมต่อหน้าผู้เข้าแข่งขัน (กรรมการท่านอื่นจะเห็นผลลำดับโดยอัตโนมัติ)')) +
              '</div>' +
            '</div>' +
            '<div class="row-wrap" style="gap:8px;align-items:center;">' +
              (isChairman
                ? '<button type="button" class="btn ' + ((isApproved || isJudgeCompleted || drawCandidateRegs.length === 0) ? 'btn-outline' : 'btn-sky') + '" id="btnOpenCompDrawModal"' + ((isApproved || isJudgeCompleted || drawCandidateRegs.length === 0) ? ' disabled' : '') + '>🎲 ' + (currentDrawRecord ? 'เปิดจอจับสลาก / สุ่มใหม่' : 'จับสลากลำดับทีมต่อหน้าผู้เข้าแข่งขัน') + '</button>'
                : '') +
              (currentDrawRecord
                ? '<button type="button" class="btn btn-outline btn-sm" id="btnPrintCompOrderJudge">🖨 พิมพ์ใบลำดับการแข่งขัน</button>'
                : '') +
            '</div>' +
          '</div>' +
          (currentDrawRecord
            ? '<div class="row-wrap" style="gap:6px;padding-top:8px;border-top:1px solid #bae6fd;">' +
                currentDrawRecord.order.slice(0, 12).map(function (rid, idx) {
                  const regObj = baseRegs.find(function (x) { return x.id === rid; });
                  if (!regObj || state.absentRegs[rid]) return '';
                  const sObj = getSchool(regObj.schoolId);
                  return '<span class="badge" style="background:#fff;border:1px solid #bae6fd;color:#0f172a;font-weight:600;"><strong style="color:#0369a1;margin-right:4px;">#' + (idx + 1) + '</strong>' + esc(sObj ? sObj.name : '-') + '</span>';
                }).join('') +
                (currentDrawRecord.order.length > 12 ? '<span class="badge badge-sky">+' + (currentDrawRecord.order.length - 12) + ' ทีม</span>' : '') +
              '</div>'
            : '') +
        '</div>'
      : '';

    main.innerHTML =
      '<div class="stack">' +
        '<div class="card row-between">' +
          '<div><h2 style="margin:0;">⚖ ลงคะแนนตัดสิน: ' + esc(comp ? comp.name : '-') + '</h2><p style="margin:4px 0 0;font-size:13px;color:#64748b;">ระดับ: ' + esc(jdg.level) + ' • กรรมการ: ' + esc(jdg.name) + (jdg.position ? ' (' + esc(jdg.position) + ')' : '') + (ownSchool ? ' • สังกัด: ' + esc(ownSchool.name) : '') + (isDharmaQuiz ? ' • ตอบปัญหาธรรมะ (ตรวจกระดาษคำตอบอัตโนมัติร่วมกันทุกกรรมการ / กรอกคะแนนปกติ • ไม่ต้องเฉลี่ย)' : '') + (isTwoRound ? ' • ' + activeRoundLabel : '') + '</p></div>' +
          '<div class="row-wrap">' +
            chairmanBtnHtml +
            '<button type="button" class="btn btn-primary" id="btnSaveAllScores"' + (isApproved ? ' disabled' : '') + '>' + (activeSchoolOpt ? '💾 บันทึกคะแนน (' + esc(activeSchoolOpt.schoolName) + ')' : (isDharmaQuiz ? '💾 บันทึกคะแนนที่กรอกปกติทั้งหมด' : '💾 บันทึกคะแนนทั้งหมด')) + '</button>' +
          '</div>' +
        '</div>' +
        statusBannersHtml +
        dharmaInfoBarHtml +
        (isSharedLukthungPanel
          ? '<div class="card" style="border:1px solid #bae6fd;background:#f0f9ff;display:flex;flex-direction:column;gap:10px;">' +
              '<div class="row-between" style="flex-wrap:wrap;gap:8px;">' +
                '<strong style="font-size:13.5px;color:#0f172a;">👥 เลือกประเภทการแข่งขัน (คณะกรรมการร่วมชาย–หญิง)</strong>' +
                '<span class="badge badge-sky">กำลังตัดสิน: ' + (activeJudgeCompId === 'comp-4' ? 'หญิง' : 'ชาย') + '</span>' +
              '</div>' +
              '<div class="grid-2" style="gap:10px;">' +
                '<button type="button" class="btn ' + (activeJudgeCompId === 'comp-3' ? 'btn-sky' : 'btn-outline') + '" id="btnJudgeDivMale" style="justify-content:center;padding:10px 14px;">ร้องเพลงไทยลูกทุ่งฯ (ชาย) • ' + maleDivCount + ' รายการ</button>' +
                '<button type="button" class="btn ' + (activeJudgeCompId === 'comp-4' ? 'btn-rose' : 'btn-outline') + '" id="btnJudgeDivFemale" style="justify-content:center;padding:10px 14px;">ร้องเพลงไทยลูกทุ่งฯ (หญิง) • ' + femaleDivCount + ' รายการ</button>' +
              '</div>' +
            '</div>'
          : '') +
        roundSwitcherHtml +
        drawOrderPanelHtml +
        schoolSelectorHtml +
        (cards || '<div class="card" style="text-align:center;color:#94a3b8;">ยังไม่มีทีมสมัครแข่งขันในระดับนี้</div>') +
      '</div>';

    if (document.getElementById('btnJudgeDivMale')) {
      document.getElementById('btnJudgeDivMale').onclick = function () {
        if (activeJudgeCompId === 'comp-3') return;
        state.judgeScoringDivision = 'comp-3';
        state.judgeScoringRound = 'qualifying';
        state.judgeScoringSchoolFilter = 'all';
        state.unlockedScoreCards = {};
        initJudgeDrafts('qualifying', 'comp-3');
        renderAll();
      };
    }
    if (document.getElementById('btnJudgeDivFemale')) {
      document.getElementById('btnJudgeDivFemale').onclick = function () {
        if (activeJudgeCompId === 'comp-4') return;
        state.judgeScoringDivision = 'comp-4';
        state.judgeScoringRound = 'qualifying';
        state.judgeScoringSchoolFilter = 'all';
        state.unlockedScoreCards = {};
        initJudgeDrafts('qualifying', 'comp-4');
        renderAll();
      };
    }

    if (document.getElementById('btnOpenCompDrawModal')) {
      document.getElementById('btnOpenCompDrawModal').onclick = function () {
        openCompetitionDrawModal(activeDrawRound);
      };
    }
    if (document.getElementById('btnPrintCompOrderJudge')) {
      document.getElementById('btnPrintCompOrderJudge').onclick = function () {
        printCompetitionOrderSheet(activeJudgeCompId, jdg.level, activeDrawRound);
      };
    }

    if (document.getElementById('btnJdgDharmaOmrScan')) {
      document.getElementById('btnJdgDharmaOmrScan').onclick = function () { openDharmaOmrScannerForLevel(jdg.level, null); };
    }
    if (document.getElementById('btnJdgDharmaPrintBlank')) {
      document.getElementById('btnJdgDharmaPrintBlank').onclick = function () { printBlankDharmaAnswerSheet(jdg.level); };
    }
    if (document.getElementById('btnJdgDharmaConfig')) {
      document.getElementById('btnJdgDharmaConfig').onclick = function () {
        openDharmaConfigModal(jdg.level, function () { initJudgeDrafts(); });
      };
    }

    if (document.getElementById('judgeSchoolSelect')) {
      document.getElementById('judgeSchoolSelect').onchange = function (e) {
        state.judgeScoringSchoolFilter = e.target.value || 'all';
        renderAll();
      };
    }
    main.querySelectorAll('.jdg-school-btn').forEach(function (btn) {
      btn.onclick = function () {
        state.judgeScoringSchoolFilter = btn.getAttribute('data-school') || 'all';
        renderAll();
      };
    });
    if (document.getElementById('btnJudgeSchoolPrev')) {
      document.getElementById('btnJudgeSchoolPrev').onclick = function () {
        if (activeSchoolIdx > 0) {
          state.judgeScoringSchoolFilter = schoolOptions[activeSchoolIdx - 1].schoolId;
          renderAll();
        }
      };
    }
    if (document.getElementById('btnJudgeSchoolNext')) {
      document.getElementById('btnJudgeSchoolNext').onclick = function () {
        if (activeSchoolIdx >= 0 && activeSchoolIdx < schoolOptions.length - 1) {
          state.judgeScoringSchoolFilter = schoolOptions[activeSchoolIdx + 1].schoolId;
          renderAll();
        }
      };
    }
    if (document.getElementById('btnJudgeSchoolAll')) {
      document.getElementById('btnJudgeSchoolAll').onclick = function () {
        state.judgeScoringSchoolFilter = 'all';
        renderAll();
      };
    }

    if (isTwoRound) {
      document.getElementById('btnRoundQual').onclick = function () {
        state.judgeScoringRound = 'qualifying';
        state.unlockedScoreCards = {};
        initJudgeDrafts('qualifying');
        renderAll();
      };
      document.getElementById('btnRoundFinal').onclick = function () {
        state.judgeScoringRound = 'final';
        state.unlockedScoreCards = {};
        initJudgeDrafts('final');
        renderAll();
      };
      main.querySelectorAll('.btn-jdg-finalist-limit').forEach(function (btn) {
        btn.onclick = async function () {
          if (isApproved) return;
          const nextLimit = Number(btn.getAttribute('data-limit'));
          if (nextLimit !== 5 && nextLimit !== 7 && nextLimit !== 10) return;
          if (nextLimit === judgeFinalistLimit) return;
          const allLimitBtns = main.querySelectorAll('.btn-jdg-finalist-limit');
          allLimitBtns.forEach(function (b) { b.disabled = true; });
          try {
            const res = await apiCall('set_finalist_limit', {
              competitionId: activeJudgeCompId,
              level: jdg.level,
              finalistLimit: nextLimit,
            });
            showToast(res.message || ('กำหนดจำนวนผู้เข้ารอบตัดสินเป็น ' + nextLimit + ' ทีมเรียบร้อยแล้ว'));
            renderAll();
          } catch (err) {
            showToast(err.message || 'ไม่สามารถบันทึกจำนวนทีมเข้ารอบตัดสินได้', 'error');
            allLimitBtns.forEach(function (b) { b.disabled = false; });
          }
        };
      });
    }

    function openChairmanCompleteReviewModal() {
      const mc = document.getElementById('modalContainer');
      if (!mc) return;

      const levelReviewJudges = state.judges
        .filter(function (j) {
          return (
            isSameJudgePanelComp(j.competitionId, activeJudgeCompId) &&
            String(j.level || '').trim() === String(jdg.level || '').trim()
          );
        })
        .sort(function (a, b) {
          return (isChairmanJudgePosition(a.position) ? 0 : 1) - (isChairmanJudgePosition(b.position) ? 0 : 1);
        });

      const pendingTeams = allRankedForLevel.filter(function (e) { return !e.isAbsent && !e.hasScore; });
      const absentTeams = allRankedForLevel.filter(function (e) { return e.isAbsent; });
      const scoredTeams = allRankedForLevel.filter(function (e) { return !e.isAbsent && e.hasScore; });
      const someFinalScored = isTwoRound && allRankedForLevel.some(function (e) {
        return e.roundGroup === 'final_top10' && e.roundInfo.finalCalc.judgeCount > 0;
      });
      const missingFinalTeams = someFinalScored
        ? allRankedForLevel.filter(function (e) {
            return e.roundGroup === 'final_top10' && e.roundInfo.finalCalc.judgeCount === 0;
          })
        : [];

      const chairmanUnscoredCount = allRankedForLevel.filter(function (e) {
        if (e.isAbsent) return false;
        const isRecForChair = Boolean((state.recusedJudges[e.reg.id] && state.recusedJudges[e.reg.id][jdg.id]) || isJudgeOwnSchoolRestricted(jdg, e.reg));
        if (isRecForChair) return false;
        if (isTwoRound) {
          const hasRS = Boolean(state.roundScores[e.reg.id] || state.roundScoreCriteriaDetails[e.reg.id]);
          if (someFinalScored && e.roundGroup === 'final_top10') {
            const fv = state.roundScores[e.reg.id] && state.roundScores[e.reg.id].final ? state.roundScores[e.reg.id].final[jdg.id] : undefined;
            return fv === undefined || fv === null;
          }
          const qv = (state.roundScores[e.reg.id] && state.roundScores[e.reg.id].qualifying && state.roundScores[e.reg.id].qualifying[jdg.id] !== undefined)
            ? state.roundScores[e.reg.id].qualifying[jdg.id]
            : (!hasRS && state.scores[e.reg.id] ? state.scores[e.reg.id][jdg.id] : undefined);
          return qv === undefined || qv === null;
        }
        const sv = state.scores[e.reg.id] ? state.scores[e.reg.id][jdg.id] : undefined;
        return sv === undefined || sv === null;
      }).length;

      let goldCount = 0;
      let silverCount = 0;
      let bronzeCount = 0;
      let participantCount = 0;
      scoredTeams.forEach(function (e) {
        const mLbl = P.getMedalTier(e.score, true).label;
        if (mLbl === 'เหรียญทอง') goldCount += 1;
        else if (mLbl === 'เหรียญเงิน') silverCount += 1;
        else if (mLbl === 'เหรียญทองแดง') bronzeCount += 1;
        else participantCount += 1;
      });

      const canConfirm =
        allRankedForLevel.length > 0 &&
        pendingTeams.length === 0 &&
        missingFinalTeams.length === 0 &&
        !top5Ties.hasTop5Tie;

      const alertsHtml =
        (pendingTeams.length > 0
          ? '<div class="card-compact" style="background:#fff1f2;border-color:#fda4af;color:#881337;font-size:13px;">' +
              '<strong>⚠️ ยังตัดสินไม่ครบทุกโรงเรียน: พบ ' + pendingTeams.length + ' ทีมที่ยังไม่ได้บันทึกคะแนน (และยังไม่ได้แจ้งไม่เข้าร่วมแข่งขัน)</strong>' +
              '<div style="font-size:12px;margin-top:4px;color:#9f1239;">โรงเรียนที่ค้าง: ' +
                esc(pendingTeams.map(function (e) { const s = getSchool(e.reg.schoolId); return s ? s.name : '-'; }).join(', ')) +
              '</div>' +
            '</div>'
          : '') +
        (missingFinalTeams.length > 0
          ? '<div class="card-compact" style="background:#fff1f2;border-color:#fda4af;color:#881337;font-size:13px;">' +
              '<strong>⚠️ ยังมีทีมผู้เข้ารอบตัดสิน (1–' + judgeFinalistLimit + ') ที่ยังไม่ได้บันทึกคะแนนรอบตัดสินจำนวน ' + missingFinalTeams.length + ' ทีม</strong>' +
              '<div style="font-size:12px;margin-top:4px;color:#9f1239;">โรงเรียนที่ค้างรอบตัดสิน: ' +
                esc(missingFinalTeams.map(function (e) { const s = getSchool(e.reg.schoolId); return s ? s.name : '-'; }).join(', ')) +
              '</div>' +
            '</div>'
          : '') +
        (top5Ties.hasTop5Tie
          ? '<div class="card-compact" style="background:#fff1f2;border-color:#fda4af;color:#881337;font-size:13px;">' +
              '<strong>⚠️ พบคะแนนลำดับที่ 1–5 เท่ากัน (' + esc(top5Ties.groups.map(function (g) { return g.scoreText; }).join(', ')) + ')</strong>' +
              '<div style="font-size:12px;margin-top:4px;color:#9f1239;">กรุณากลับไปปรับคะแนนให้ลำดับที่ 1–5 มีคะแนนไม่เท่ากัน และบันทึกหมายเหตุการตัดสินก่อนยืนยันแจ้งอนุมัติผล</div>' +
            '</div>'
          : '') +
        (canConfirm && chairmanUnscoredCount > 0 && !isDharmaQuiz
          ? '<div class="card-compact" style="background:#fffbeb;border-color:#fde68a;color:#92400e;font-size:12.5px;">' +
              'หมายเหตุ: พบ ' + chairmanUnscoredCount + ' ทีมที่ท่าน (ประธานกรรมการ) ยังไม่ได้บันทึกคะแนนส่วนตัว แต่มีคะแนนจากกรรมการท่านอื่นแล้ว ท่านสามารถตรวจสอบผลคะแนนรวมและยืนยันแจ้งอนุมัติผลได้ หรือปิดหน้าต่างเพื่อกลับไปบันทึกคะแนนเพิ่มเติม' +
            '</div>'
          : '') +
        (canConfirm
          ? '<div class="card-compact" style="background:#ecfdf5;border-color:#a7f3d0;color:#065f46;font-size:13px;font-weight:700;">' +
              '✓ ตัดสินครบทุกโรงเรียนแล้ว กรุณาตรวจสอบรายละเอียดผลคะแนนทั้งหมดด้านล่าง แล้วกดปุ่ม “ยืนยันแจ้งอนุมัติผลไปยังผู้ดูแลระบบ”' +
            '</div>'
          : '');

      let lastGroup = '';
      const tableRowsHtml = allRankedForLevel.map(function (entry) {
        const sch = getSchool(entry.reg.schoolId);
        const isOwnTeam = Boolean(jdg.schoolId && entry.reg.schoolId === jdg.schoolId);
        const medal = entry.isAbsent
          ? { label: 'ไม่เข้าร่วมแข่งขัน', badgeCls: 'badge-rose' }
          : P.getMedalTier(entry.score, entry.hasScore);
        let sectionRow = '';
        if (isTwoRound && entry.hasScore && entry.roundGroup !== lastGroup) {
          if (entry.roundGroup === 'final_top10') {
            sectionRow = '<tr style="background:#ecfdf5;"><td colspan="5" style="font-weight:800;color:#065f46;font-size:12px;">รอบตัดสิน (คัดเลือกอันดับที่ 1–' + judgeFinalistLimit + ' จากรอบคัดเลือก เรียงตามคะแนนรอบตัดสิน)</td></tr>';
          } else if (entry.roundGroup === 'qualifying_rest') {
            sectionRow = '<tr style="background:#fffbeb;"><td colspan="5" style="font-weight:800;color:#92400e;font-size:12px;">รอบคัดเลือก (ไม่เข้าเกณฑ์ 1–' + judgeFinalistLimit + ' ต่อท้าย เรียงตามคะแนนรอบคัดเลือก)</td></tr>';
          }
          lastGroup = entry.roundGroup;
        }

        const rankCell = entry.isAbsent
          ? '<span class="badge badge-rose">ไม่เข้าร่วม</span>'
          : (entry.hasScore && entry.rankNum
              ? '<span class="badge ' + (entry.rankNum === 1 ? 'badge-amber' : entry.rankNum <= 3 ? 'badge-emerald' : 'badge-slate') + '">' + esc(getRankAwardLabel(entry.rankNum, false, true, 'อันดับที่')) + '</span>'
              : '<button type="button" class="btn btn-rose-solid btn-xs jdg-review-jump" data-school="' + esc(entry.reg.schoolId) + '">รอคะแนน (ไปกรอก)</button>');

        let roundDetail = '';
        if (entry.hasScore && entry.roundInfo.isTwoRound) {
          if (entry.roundGroup === 'final_top10') {
            roundDetail = '<div style="font-size:11px;color:#047857;margin-top:3px;font-weight:600;">' +
              'คัดเลือก #' + (entry.qualifyingRank || '-') + ' (' + entry.roundInfo.qualifyingCalc.average100.toFixed(2) + ')' +
              (entry.roundInfo.finalCalc.judgeCount > 0 ? ' • รอบตัดสิน (' + entry.roundInfo.finalCalc.average100.toFixed(2) + ')' : ' • รอคะแนนรอบตัดสิน') +
            '</div>';
          } else {
            roundDetail = '<div style="font-size:11px;color:#b45309;margin-top:3px;font-weight:600;">' +
              'รอบคัดเลือก #' + (entry.qualifyingRank || '-') + ' (' + entry.roundInfo.qualifyingCalc.average100.toFixed(2) + ')' +
            '</div>';
          }
        }

        const tieNoteText = String(state.tieBreakNotes[entry.reg.id] || '').trim();
        const tieNoteHtml = tieNoteText
          ? '<div style="margin-top:4px;display:inline-block;background:#fffbeb;border:1px solid #fde68a;color:#92400e;border-radius:6px;padding:2px 8px;font-size:11px;font-weight:600;">หมายเหตุการตัดสิน: ' + esc(tieNoteText) + '</div>'
          : '';

        let judgeBreakdownHtml = '<span style="color:#94a3b8;">-</span>';
        if (!entry.isAbsent) {
          if (isDharmaQuiz) {
            const sheet = state.dharmaQuizSheets ? state.dharmaQuizSheets[entry.reg.id] : null;
            const graderIds = Object.keys(entry.judgeScores || {});
            const firstGraderId = graderIds[0] || '';
            const graderObj = firstGraderId ? (levelReviewJudges.find(function (j) { return j.id === firstGraderId; }) || state.judges.find(function (j) { return j.id === firstGraderId; })) : null;
            const graderLabel = (sheet && sheet.gradedByName) || (graderObj && graderObj.name) || (firstGraderId === '__direct__' ? 'ผู้ดูแลระบบ' : firstGraderId);
            if (sheet) {
              judgeBreakdownHtml = '<span class="badge badge-sky" style="font-size:11px;">ตรวจกระดาษ (ถูก ' + sheet.correctCount + '/' + sheet.totalQuestions + ' ข้อ)' + (graderLabel ? ' • โดย ' + esc(graderLabel) : '') + '</span>';
            } else if (entry.hasScore) {
              judgeBreakdownHtml = '<span class="badge badge-emerald" style="font-size:11px;">กรอกคะแนนปกติ' + (graderLabel ? ' • โดย ' + esc(graderLabel) : '') + '</span>';
            } else {
              judgeBreakdownHtml = '<span class="badge" style="font-size:11px;background:#f8fafc;color:#94a3b8;border-color:#e2e8f0;">รอตรวจ / รอคะแนน</span>';
            }
          } else {
            judgeBreakdownHtml = '<div class="row-wrap" style="gap:4px;">' +
              levelReviewJudges.map(function (jdgItem) {
                const restricted = Boolean((state.recusedJudges[entry.reg.id] && state.recusedJudges[entry.reg.id][jdgItem.id]) || isJudgeOwnSchoolRestricted(jdgItem, entry.reg));
                if (restricted) {
                  return '<span class="badge badge-amber" style="font-size:11px;">' + esc(jdgItem.name) + ': จำกัดสิทธิ์ (โรงเรียนตน)</span>';
                }
                const sc = entry.judgeScores[jdgItem.id];
                if (typeof sc === 'number' && !Number.isNaN(sc)) {
                  return '<span class="badge badge-slate" style="font-size:11px;">' + esc(jdgItem.name) + ': ' + sc.toFixed(2) + '</span>';
                }
                return '<span class="badge" style="font-size:11px;background:#f8fafc;color:#94a3b8;border-color:#e2e8f0;">' + esc(jdgItem.name) + ': รอคะแนน</span>';
              }).join('') +
            '</div>';
          }
        }

        const totalCellHtml = entry.isAbsent
          ? '<span style="color:#94a3b8;">-</span>'
          : (entry.hasScore
              ? '<strong style="color:#b45309;">' + entry.score.toFixed(2) + '</strong>' +
                (entry.roundInfo.isTwoRound
                  ? '<div style="font-size:10.5px;font-weight:600;color:' + (entry.roundGroup === 'final_top10' ? '#047857' : '#b45309') + ';">' +
                      (entry.roundGroup === 'final_top10' ? (entry.roundInfo.finalCalc.judgeCount > 0 ? 'รอบตัดสิน' : 'รอบคัดเลือก (1–' + judgeFinalistLimit + ')') : 'รอบคัดเลือก') +
                    '</div>'
                  : '')
              : '<span style="color:#be123c;font-weight:700;font-size:12px;">รอคะแนน</span>');

        const rowStyle = !entry.isAbsent && !entry.hasScore
          ? 'background:#fff1f2;'
          : (entry.isAbsent ? 'background:#f8fafc;opacity:0.75;' : '');

        return sectionRow +
          '<tr style="' + rowStyle + '">' +
            '<td style="white-space:nowrap;vertical-align:top;">' + rankCell + '</td>' +
            '<td style="vertical-align:top;">' +
              '<div style="font-weight:700;color:#0f172a;">' + esc(sch ? sch.name : 'ไม่ระบุโรงเรียน') +
                (isOwnTeam ? ' <span class="badge badge-amber" style="font-size:10px;">โรงเรียนของตน</span>' : '') +
              '</div>' +
              '<div style="font-size:12px;color:#475569;margin-top:2px;">' + esc((entry.reg.students || []).map(function (s) { return s.name; }).join(', ') || '-') + '</div>' +
              roundDetail +
              tieNoteHtml +
            '</td>' +
            '<td style="vertical-align:top;">' + judgeBreakdownHtml + '</td>' +
            '<td style="text-align:right;white-space:nowrap;vertical-align:top;">' + totalCellHtml + '</td>' +
            '<td style="text-align:center;white-space:nowrap;vertical-align:top;"><span class="badge ' + medal.badgeCls + '">' + esc(medal.label) + '</span></td>' +
          '</tr>';
      }).join('');

      mc.innerHTML =
        '<div class="modal-backdrop z-results" id="chairmanReviewBackdrop">' +
          '<div class="modal-box wide" style="display:flex;flex-direction:column;">' +
            '<div class="modal-header" style="background:linear-gradient(to right,#0284c7,#4f46e5,#059669);color:#fff;flex-shrink:0;">' +
              '<div>' +
                '<div style="font-size:11.5px;font-weight:700;opacity:0.9;">📋 ตรวจสอบผลคะแนนก่อนแจ้งอนุมัติผลไปยังผู้ดูแลระบบ</div>' +
                '<strong style="font-size:16px;">' + esc(comp ? comp.name : '-') + ' (' + esc(jdg.level) + ')</strong>' +
                '<div style="font-size:12px;opacity:0.92;margin-top:2px;">ประธานกรรมการตัดสิน: <strong>' + esc(jdg.name) + '</strong>' +
                  (isDharmaQuiz ? ' • ตอบปัญหาธรรมะ (ตรวจกระดาษคำตอบ / กรอกคะแนนปกติ • เต็ม 100)' : (isTwoRound ? ' • ระบบ 2 รอบ (รอบตัดสิน 1–' + judgeFinalistLimit + ' + รอบคัดเลือกต่อท้าย)' : ' • คะแนนเฉลี่ยจากคณะกรรมการตัดสิน (เต็ม 100)')) +
                '</div>' +
              '</div>' +
              '<button type="button" class="btn btn-outline btn-xs" style="background:rgba(255,255,255,0.2);color:#fff;border-color:rgba(255,255,255,0.35);" id="btnCloseChairmanReviewX">✕</button>' +
            '</div>' +
            '<div class="modal-body stack" style="overflow-y:auto;flex:1;">' +
              '<div class="grid-4" style="gap:10px;">' +
                '<div class="kpi-card"><div style="font-size:11.5px;color:#64748b;font-weight:600;">ทีม / โรงเรียนทั้งหมด</div><div class="kpi-val">' + allRankedForLevel.length + ' ทีม</div><div style="font-size:11px;color:#64748b;">' + schoolOptions.length + ' โรงเรียน</div></div>' +
                '<div class="kpi-card" style="background:#f0fdf4;border-color:#bbf7d0;"><div style="font-size:11.5px;color:#166534;font-weight:600;">ตัดสินมีคะแนนแล้ว</div><div class="kpi-val" style="color:#14532d;">' + scoredTeams.length + ' ทีม</div><div style="font-size:11px;color:#15803d;">ไม่เข้าร่วม ' + absentTeams.length + ' • รอคะแนน ' + pendingTeams.length + '</div></div>' +
                '<div class="kpi-card" style="background:#fffbeb;border-color:#fde68a;"><div style="font-size:11.5px;color:#92400e;font-weight:600;">สรุประดับเหรียญรางวัล</div><div style="font-size:12.5px;font-weight:800;color:#78350f;margin-top:4px;line-height:1.5;">ทอง ' + goldCount + ' • เงิน ' + silverCount + '<br/>ทองแดง ' + bronzeCount + ' • เข้าร่วม ' + participantCount + '</div></div>' +
                '<div class="kpi-card" style="background:' + (canConfirm ? '#f0f9ff' : '#fff1f2') + ';border-color:' + (canConfirm ? '#bae6fd' : '#fecdd3') + ';"><div style="font-size:11.5px;color:' + (canConfirm ? '#075985' : '#9f1239') + ';font-weight:600;">สถานะความพร้อม</div><div style="font-size:14px;font-weight:800;margin-top:4px;color:' + (canConfirm ? '#0c4a6e' : '#881337') + ';">' + (canConfirm ? '✓ พร้อมแจ้งอนุมัติผล' : '⚠️ ยังไม่พร้อมยืนยัน') + '</div><div style="font-size:11px;color:' + (canConfirm ? '#0369a1' : '#be123c') + ';margin-top:2px;">' + (canConfirm ? 'ตรวจสอบผลคะแนนทั้งหมดด้านล่าง' : 'กรุณาตรวจสอบรายการที่ค้าง') + '</div></div>' +
              '</div>' +
              alertsHtml +
              '<div class="table-wrap"><table class="data-table"><thead><tr>' +
                '<th>ลำดับที่</th>' +
                '<th>โรงเรียน / ผู้เข้าแข่งขัน</th>' +
                '<th>' + (isDharmaQuiz ? 'วิธีตรวจ / ผู้ตรวจ' : 'คะแนนกรรมการแต่ละท่าน') + '</th>' +
                '<th style="text-align:right;">คะแนนรวม (เต็ม 100)</th>' +
                '<th style="text-align:center;">ระดับรางวัล</th>' +
              '</tr></thead><tbody>' + tableRowsHtml + '</tbody></table></div>' +
            '</div>' +
            '<div style="padding:14px 20px;border-top:1px solid #e2e8f0;background:#f8fafc;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;flex-shrink:0;">' +
              '<div style="font-size:12px;color:#475569;">เมื่อกดยืนยัน ระบบจะส่งแจ้งเตือนผลการตัดสินไปยังผู้ดูแลระบบเพื่ออนุมัติประกาศผลอย่างเป็นทางการ</div>' +
              '<div class="row-wrap">' +
                '<button type="button" class="btn btn-outline btn-sm" id="btnCancelChairmanReview">ปิด / กลับไปแก้ไข</button>' +
                '<button type="button" class="btn btn-primary btn-sm" id="btnConfirmChairmanReview"' + (canConfirm ? '' : ' disabled') + '>✓ ยืนยันแจ้งอนุมัติผลไปยังผู้ดูแลระบบ</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      const closeModal = function () { mc.innerHTML = ''; };
      document.getElementById('chairmanReviewBackdrop').onclick = function (e) {
        if (e.target.id === 'chairmanReviewBackdrop') closeModal();
      };
      document.getElementById('btnCloseChairmanReviewX').onclick = closeModal;
      document.getElementById('btnCancelChairmanReview').onclick = closeModal;
      mc.querySelectorAll('.jdg-review-jump').forEach(function (btn) {
        btn.onclick = function () {
          state.judgeScoringSchoolFilter = btn.getAttribute('data-school') || 'all';
          closeModal();
          renderAll();
        };
      });
      const confirmBtn = document.getElementById('btnConfirmChairmanReview');
      if (confirmBtn) {
        confirmBtn.onclick = async function () {
          if (!canConfirm) return;
          confirmBtn.disabled = true;
          confirmBtn.textContent = 'กำลังส่งแจ้งอนุมัติผล...';
          try {
            const res = await apiCall('toggle_judge_complete', { completed: true, competitionId: activeJudgeCompId });
            closeModal();
            showToast(res.message);
            renderAll();
          } catch (err) {
            confirmBtn.disabled = false;
            confirmBtn.textContent = '✓ ยืนยันแจ้งอนุมัติผลไปยังผู้ดูแลระบบ';
            showToast(err.message, 'error');
          }
        };
      }
    }

    function openCompetitionDrawModal(targetRound) {
      if (!isChairman || !isDrawEligible) return;
      const mc = document.getElementById('modalContainer');
      if (!mc) return;
      let rolling = false;
      let tick = 0;
      let confirmRedraw = false;
      let modalError = '';
      let tickTimer = null;

      function getLatestDrawRec() {
        const key = getCompetitionOrderKey(activeJudgeCompId, jdg.level, targetRound);
        return (state.competitionOrders && state.competitionOrders[key]) || null;
      }

      function getEffectiveCandidates() {
        return (state.drawOrderOnlyCheckedIn && checkedInDrawCandidateCount > 0)
          ? drawCandidateRegs.filter(function (r) { return isRegCheckedIn(r.id); })
          : drawCandidateRegs;
      }

      function renderDrawModal() {
        const latestRec = getLatestDrawRec();
        const effectiveCandidates = getEffectiveCandidates();
        const latestMeta = state.evalMeta[activeJudgeCompId + '__' + jdg.level] || {};
        const lockedByEval = Boolean(latestMeta.approved) || Boolean(latestMeta.judgeCompleted);
        let latestDateText = '';
        if (latestRec && latestRec.drawnAt) {
          latestDateText = latestRec.drawnAt;
          try {
            latestDateText = new Date(latestRec.drawnAt).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' });
          } catch (_e) {}
        }

        let bodyContentHtml = '';
        if (rolling) {
          const slotCount = Math.min(4, Math.max(1, effectiveCandidates.length));
          const slotsHtml = [];
          for (let sIdx = 0; sIdx < slotCount; sIdx += 1) {
            const pick = effectiveCandidates.length > 0 ? effectiveCandidates[(tick * 3 + sIdx * 7) % effectiveCandidates.length] : null;
            const pickSch = pick ? getSchool(pick.schoolId) : null;
            slotsHtml.push(
              '<div style="background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.22);border-radius:14px;padding:12px 14px;text-align:left;">' +
                '<div style="font-size:11px;font-weight:700;color:#fde68a;">กำลังสุ่มลำดับที่ ' + (sIdx + 1) + '...</div>' +
                '<div id="drawRollSch_' + sIdx + '" style="font-size:15px;font-weight:800;color:#fff;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(pickSch ? pickSch.name : '-') + '</div>' +
                '<div id="drawRollStu_' + sIdx + '" style="font-size:12px;color:#bae6fd;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(pick ? ((pick.students || []).map(function (st) { return st.name; }).join(', ') || '-') : '-') + '</div>' +
              '</div>'
            );
          }
          bodyContentHtml =
            '<div style="background:linear-gradient(135deg,#0c4a6e,#312e81,#0f172a);color:#fff;border-radius:18px;padding:28px 20px;text-align:center;">' +
              '<div style="display:inline-block;background:rgba(251,191,36,0.2);border:1px solid rgba(253,224,71,0.45);color:#fef08a;padding:5px 14px;border-radius:8px;font-size:12px;font-weight:800;margin-bottom:18px;">🔄 กำลังจับสลากสุ่มลำดับทีมเข้าแข่งขันต่อหน้าผู้เข้าแข่งขัน...</div>' +
              '<div class="grid-2" style="gap:12px;max-width:640px;margin:0 auto;">' + slotsHtml.join('') + '</div>' +
            '</div>';
        } else if (latestRec && Array.isArray(latestRec.order) && latestRec.order.length > 0) {
          const cardItemsHtml = latestRec.order.map(function (rid, idx) {
            const regObj = baseRegs.find(function (x) { return x.id === rid; });
            if (!regObj) return '';
            const sch = getSchool(regObj.schoolId);
            const isChk = isRegCheckedIn(rid);
            return '<div style="background:#fff;border:1px solid #cbd5e1;border-radius:14px;padding:12px;display:flex;align-items:center;gap:12px;">' +
              '<div style="width:46px;height:46px;border-radius:12px;background:linear-gradient(135deg,#0284c7,#4338ca);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0;">' +
                '<span style="font-size:9px;font-weight:700;opacity:0.9;">ลำดับ</span>' +
                '<span style="font-size:18px;font-weight:800;line-height:1;">' + (idx + 1) + '</span>' +
              '</div>' +
              '<div style="min-width:0;flex:1;">' +
                '<div style="font-size:13.5px;font-weight:800;color:#0f172a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(sch ? sch.name : '-') + '</div>' +
                '<div style="font-size:12px;color:#475569;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc((regObj.students || []).map(function (st) { return st.name; }).join(', ') || '-') + '</div>' +
                '<div class="row-wrap" style="gap:4px;margin-top:4px;">' +
                  '<span class="badge ' + (isChk ? 'badge-emerald' : 'badge-slate') + '" style="font-size:10px;">' + (isChk ? 'รายงานตัวแล้ว' : 'ยังไม่รายงานตัว') + '</span>' +
                  (comp && comp.requiresSongs ? '<span class="badge badge-amber" style="font-size:10px;">เพลง: ' + esc(targetRound === 'final' ? (regObj.finalSong || '-') : (regObj.qualifyingSong || '-')) + '</span>' : '') +
                '</div>' +
              '</div>' +
            '</div>';
          }).join('');
          bodyContentHtml =
            '<div class="stack-sm">' +
              '<div class="row-between" style="font-size:12px;font-weight:700;color:#475569;">' +
                '<span>ผลการจับสลากลำดับการแข่งขัน (' + latestRec.order.length + ' ทีม)</span>' +
                '<span style="color:#047857;">บันทึกเข้าระบบและเรียงลำดับให้กรรมการทุกท่านแล้ว</span>' +
              '</div>' +
              '<div class="grid-2" style="gap:10px;">' + cardItemsHtml + '</div>' +
            '</div>';
        } else {
          bodyContentHtml =
            '<div style="background:#fff;border:1.5px dashed #7dd3fc;border-radius:16px;padding:28px 20px;text-align:center;">' +
              '<div style="font-size:34px;margin-bottom:8px;">🎲</div>' +
              '<div style="font-size:15px;font-weight:800;color:#0f172a;">ยังไม่ได้จับสลากลำดับทีมแข่งขันในรอบนี้</div>' +
              '<p style="margin:6px auto 0;max-width:480px;font-size:13px;color:#64748b;">เปิดหน้าต่างนี้ต่อหน้าผู้เข้าแข่งขันทุกทีม แล้วให้ประธานกรรมการตัดสินกดปุ่ม “เริ่มสุ่มจับสลากลำดับทีม” ด้านล่าง ระบบจะสุ่มและประกาศลำดับที่ 1–' + effectiveCandidates.length + ' อย่างยุติธรรม</p>' +
            '</div>';
        }

        mc.innerHTML =
          '<div class="modal-backdrop z-results" id="compDrawBackdrop">' +
            '<div class="modal-box wide" style="display:flex;flex-direction:column;">' +
              '<div class="modal-header" style="background:linear-gradient(to right,#0369a1,#4338ca,#0284c7);color:#fff;flex-shrink:0;">' +
                '<div>' +
                  '<div style="font-size:11px;font-weight:800;color:#fef08a;">🛡 ดำเนินการโดยประธานกรรมการตัดสินต่อหน้าทีมผู้เข้าแข่งขัน</div>' +
                  '<strong style="font-size:17px;">จับสลากสุ่มลำดับการแข่งขัน — ' + esc(comp ? comp.name : '-') + '</strong>' +
                  '<div style="font-size:12px;opacity:0.92;margin-top:2px;">ระดับ: <strong>' + esc(jdg.level) + '</strong>' + (isTwoRound ? (' • รอบ: <strong>' + esc(targetRound === 'final' ? 'รอบตัดสิน' : 'รอบคัดเลือก') + '</strong>') : '') + ' • ประธานกรรมการ: <strong>' + esc(jdg.name) + '</strong></div>' +
                '</div>' +
                '<button type="button" class="btn btn-outline btn-xs" style="background:rgba(255,255,255,0.2);color:#fff;border-color:rgba(255,255,255,0.35);" id="btnCloseCompDrawX"' + (rolling ? ' disabled' : '') + '>✕</button>' +
              '</div>' +
              '<div class="modal-body stack" style="overflow-y:auto;flex:1;background:#f8fafc;">' +
                '<div class="card-compact row-between" style="flex-wrap:wrap;gap:10px;background:#fff;">' +
                  '<div style="font-size:13px;color:#334155;">' +
                    '<div>ทีมที่มีสิทธิ์จับสลากในรอบนี้: <strong style="color:#0369a1;font-size:15px;">' + effectiveCandidates.length + ' ทีม</strong> <span style="font-size:12px;color:#64748b;">(รายงานตัวแล้ว ' + checkedInDrawCandidateCount + '/' + drawCandidateRegs.length + ' ทีม)</span></div>' +
                    (checkedInDrawCandidateCount > 0
                      ? '<label style="display:inline-flex;align-items:center;gap:6px;margin-top:6px;font-size:12px;font-weight:700;cursor:pointer;">' +
                          '<input type="checkbox" id="chkDrawOnlyCheckedIn"' + (state.drawOrderOnlyCheckedIn ? ' checked' : '') + ((rolling || lockedByEval) ? ' disabled' : '') + ' />' +
                          '<span>สุ่มเฉพาะทีมที่ลงทะเบียนรายงานตัวแล้ว (' + checkedInDrawCandidateCount + ' ทีม)</span>' +
                        '</label>'
                      : '') +
                  '</div>' +
                  (latestRec
                    ? '<div style="text-align:right;background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;padding:6px 12px;font-size:12px;">' +
                        '<div style="font-weight:800;color:#0c4a6e;">จับสลากล่าสุดครั้งที่ ' + esc(latestRec.drawCount) + '</div>' +
                        '<div style="color:#475569;">' + esc(latestDateText) + '</div>' +
                      '</div>'
                    : '') +
                '</div>' +
                (modalError ? '<div class="card-compact" style="background:#fff1f2;border-color:#fda4af;color:#9f1239;font-size:13px;font-weight:700;">⚠️ ' + esc(modalError) + '</div>' : '') +
                bodyContentHtml +
                (confirmRedraw && latestRec && !rolling
                  ? '<div class="card-compact row-between" style="flex-wrap:wrap;gap:10px;background:#fffbeb;border:2px solid #fbbf24;">' +
                      '<div style="font-size:13px;font-weight:800;color:#78350f;">ยืนยันการสุ่มจับสลากใหม่? ผลลำดับเดิม (ครั้งที่ ' + esc(latestRec.drawCount) + ') จะถูกแทนที่ด้วยลำดับใหม่ทันที</div>' +
                      '<div class="row-wrap">' +
                        '<button type="button" class="btn btn-outline btn-xs" id="btnDrawCancelRedraw">ยกเลิก</button>' +
                        '<button type="button" class="btn btn-amber btn-xs" id="btnDrawConfirmRedraw">ยืนยันสุ่มใหม่ต่อหน้าทีม</button>' +
                      '</div>' +
                    '</div>'
                  : '') +
              '</div>' +
              '<div style="padding:14px 20px;border-top:1px solid #e2e8f0;background:#fff;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;flex-shrink:0;">' +
                '<div class="row-wrap">' +
                  (latestRec
                    ? '<button type="button" class="btn btn-sky btn-sm" id="btnDrawModalPrint"' + (rolling ? ' disabled' : '') + '>🖨 พิมพ์ใบลำดับการแข่งขัน (PDF)</button>' +
                      '<button type="button" class="btn btn-rose btn-sm" id="btnDrawModalClear"' + ((rolling || lockedByEval) ? ' disabled' : '') + '>🗑 ล้างผลลำดับ</button>'
                    : '') +
                '</div>' +
                '<div class="row-wrap">' +
                  '<button type="button" class="btn btn-outline btn-sm" id="btnCloseCompDraw"' + (rolling ? ' disabled' : '') + '>ปิดหน้าต่าง</button>' +
                  '<button type="button" class="btn btn-primary btn-sm" id="btnTriggerCompDraw"' + ((rolling || lockedByEval || effectiveCandidates.length === 0) ? ' disabled' : '') + '>' +
                    (rolling ? '⏳ กำลังสุ่มลำดับ...' : (latestRec ? '🎲 สุ่มจับสลากใหม่' : ('🎲 เริ่มสุ่มจับสลากลำดับ (' + effectiveCandidates.length + ' ทีม)'))) +
                  '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>';

        const closeDrawModal = function () {
          if (rolling) return;
          if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
          mc.innerHTML = '';
        };
        document.getElementById('compDrawBackdrop').onclick = function (e) {
          if (e.target.id === 'compDrawBackdrop') closeDrawModal();
        };
        document.getElementById('btnCloseCompDrawX').onclick = closeDrawModal;
        document.getElementById('btnCloseCompDraw').onclick = closeDrawModal;
        if (document.getElementById('chkDrawOnlyCheckedIn')) {
          document.getElementById('chkDrawOnlyCheckedIn').onchange = function (e) {
            state.drawOrderOnlyCheckedIn = Boolean(e.target.checked);
            renderDrawModal();
          };
        }
        if (document.getElementById('btnDrawModalPrint')) {
          document.getElementById('btnDrawModalPrint').onclick = function () {
            printCompetitionOrderSheet(activeJudgeCompId, jdg.level, targetRound);
          };
        }
        if (document.getElementById('btnDrawModalClear')) {
          document.getElementById('btnDrawModalClear').onclick = async function () {
            if (rolling || lockedByEval) return;
            rolling = true;
            modalError = '';
            renderDrawModal();
            try {
              const res = await apiCall('draw_competition_order', { competitionId: activeJudgeCompId, mode: 'clear', round: targetRound });
              confirmRedraw = false;
              showToast(res.message || 'ล้างผลการจับสลากลำดับทีมแข่งขันเรียบร้อยแล้ว');
              renderAll();
            } catch (err) {
              modalError = (err && err.message) || 'ไม่สามารถล้างผลการจับสลากได้';
              showToast(modalError, 'error');
            } finally {
              rolling = false;
              renderDrawModal();
            }
          };
        }
        if (document.getElementById('btnDrawCancelRedraw')) {
          document.getElementById('btnDrawCancelRedraw').onclick = function () {
            confirmRedraw = false;
            renderDrawModal();
          };
        }
        async function executeDrawAction() {
          if (rolling || lockedByEval) return;
          const eff = getEffectiveCandidates();
          if (eff.length === 0) {
            modalError = (isTwoRound && targetRound === 'final')
              ? 'ยังไม่มีทีมผู้เข้ารอบตัดสิน (อันดับ 1–' + judgeFinalistLimit + ' จากรอบคัดเลือก) สำหรับจับสลาก'
              : 'ไม่พบทีมผู้เข้าแข่งขันสำหรับจับสลากสุ่มลำดับในระดับชั้นนี้';
            showToast(modalError, 'error');
            renderDrawModal();
            return;
          }
          confirmRedraw = false;
          modalError = '';
          rolling = true;
          tick = 0;
          renderDrawModal();
          tickTimer = setInterval(function () {
            tick += 1;
            const slotCount = Math.min(4, Math.max(1, eff.length));
            for (let sIdx = 0; sIdx < slotCount; sIdx += 1) {
              const pick = eff[(tick * 3 + sIdx * 7) % eff.length];
              const pickSch = pick ? getSchool(pick.schoolId) : null;
              const schEl = document.getElementById('drawRollSch_' + sIdx);
              const stuEl = document.getElementById('drawRollStu_' + sIdx);
              if (schEl) schEl.textContent = pickSch ? pickSch.name : '-';
              if (stuEl) stuEl.textContent = pick ? ((pick.students || []).map(function (st) { return st.name; }).join(', ') || '-') : '-';
            }
          }, 90);
          try {
            const delayPromise = new Promise(function (resolve) { setTimeout(resolve, 1350); });
            const apiPromise = apiCall('draw_competition_order', {
              competitionId: activeJudgeCompId,
              mode: 'draw',
              round: targetRound,
              onlyCheckedIn: Boolean(state.drawOrderOnlyCheckedIn && checkedInDrawCandidateCount > 0),
            });
            const results = await Promise.all([apiPromise, delayPromise]);
            const res = results[0];
            showToast((res && res.message) || 'ประธานกรรมการตัดสินจับสลากสุ่มลำดับทีมแข่งขันเรียบร้อยแล้ว');
            renderAll();
          } catch (err) {
            modalError = (err && err.message) || 'ไม่สามารถจับสลากสุ่มลำดับทีมได้';
            showToast(modalError, 'error');
          } finally {
            if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
            rolling = false;
            renderDrawModal();
          }
        }
        if (document.getElementById('btnDrawConfirmRedraw')) {
          document.getElementById('btnDrawConfirmRedraw').onclick = function () {
            void executeDrawAction();
          };
        }
        if (document.getElementById('btnTriggerCompDraw')) {
          document.getElementById('btnTriggerCompDraw').onclick = function () {
            if (getLatestDrawRec()) {
              confirmRedraw = true;
              renderDrawModal();
            } else {
              void executeDrawAction();
            }
          };
        }
      }

      renderDrawModal();
    }

    if (document.getElementById('btnOwnConfirmScores')) {
      document.getElementById('btnOwnConfirmScores').onclick = function () {
        if (isApproved) return;
        if (!canOwnConfirm) {
          showToast(
            ownExpCnt === 0
              ? 'ยังไม่มีทีมผู้เข้าแข่งขันที่ต้องลงคะแนนในรายการและระดับชั้นนี้'
              : (ownPendCnt > 0
                  ? ('ท่านยังลงคะแนนไม่ครบ เหลืออีก ' + ownPendCnt + ' ทีม (' + ownScCnt + '/' + ownExpCnt + ' ทีม)')
                  : ('ท่านยังลงคะแนนรอบตัดสินไม่ครบ เหลืออีก ' + ownFinPendCnt + ' ทีม')),
            'error'
          );
          return;
        }
        const mc = document.getElementById('modalContainer');
        if (!mc) return;
        mc.innerHTML =
          '<div class="modal-backdrop" id="ownConfBackdrop"><div class="modal-box" style="max-width:440px;">' +
            '<div class="card stack-sm">' +
              '<h3 style="margin:0;">✓ ยืนยันการลงคะแนนตัดสิน</h3>' +
              '<p style="margin:0;font-size:13.5px;color:#475569;">รายการ: <strong>' + esc(comp ? comp.name : '-') + '</strong> (' + esc(jdg.level) + ')<br/>ลงคะแนนแล้ว <strong>' + ownScCnt + ' / ' + ownExpCnt + ' ทีม</strong>' + (ownFinExpCnt > 0 ? (' (รอบตัดสิน <strong>' + ownFinScCnt + ' / ' + ownFinExpCnt + ' ทีม</strong>)') : '') + '</p>' +
              '<div style="font-size:12px;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:10px;">เมื่อกดยืนยันแล้ว ระบบจะล็อกคะแนนของท่านไว้ หากต้องการแก้ไขภายหลังต้องแจ้งผู้ดูแลระบบหรือผู้จัดการแข่งขันเพื่อปลดล็อก</div>' +
              '<div class="row-wrap" style="justify-content:flex-end;margin-top:8px;">' +
                '<button type="button" class="btn btn-outline" id="btnCancelOwnConf">ยกเลิก</button>' +
                '<button type="button" class="btn btn-emerald" id="btnDoOwnConf">🔒 ยืนยันและล็อกคะแนน</button>' +
              '</div>' +
            '</div>' +
          '</div></div>';
        document.getElementById('btnCancelOwnConf').onclick = function () { mc.innerHTML = ''; };
        document.getElementById('ownConfBackdrop').onclick = function (ev) { if (ev.target.id === 'ownConfBackdrop') mc.innerHTML = ''; };
        document.getElementById('btnDoOwnConf').onclick = async function () {
          const doBtn = document.getElementById('btnDoOwnConf');
          if (doBtn) doBtn.disabled = true;
          try {
            const res = await apiCall('confirm_judge_scores', { competitionId: activeJudgeCompId });
            mc.innerHTML = '';
            showToast(res.message || 'ยืนยันการลงคะแนนเรียบร้อยแล้ว ระบบล็อกคะแนนของท่านไว้แล้ว');
            renderAll();
          } catch (err) {
            showToast(err.message || 'ไม่สามารถยืนยันการลงคะแนนได้', 'error');
            if (doBtn) doBtn.disabled = false;
          }
        };
      };
    }

    if (isChairman && document.getElementById('btnToggleChairmanComplete')) {
      document.getElementById('btnToggleChairmanComplete').onclick = async function () {
        const nextCompleted = !isJudgeCompleted;
        if (nextCompleted) {
          if (baseRegs.length === 0) {
            showToast('ยังไม่มีผู้เข้าแข่งขันในรายการและระดับชั้นนี้', 'error');
            return;
          }
          openChairmanCompleteReviewModal();
          return;
        }
        try {
          const res = await apiCall('toggle_judge_complete', { completed: false, competitionId: activeJudgeCompId });
          showToast(res.message); renderAll();
        } catch (err) { showToast(err.message, 'error'); }
      };
    }

    main.querySelectorAll('.jdg-jump-tie-team').forEach(function (btn) {
      btn.onclick = function () {
        const targetRound = btn.getAttribute('data-round');
        const schId = btn.getAttribute('data-school') || 'all';
        const rId = btn.getAttribute('data-reg');
        if (isTwoRound && targetRound === 'final' && state.judgeScoringRound !== 'final') {
          state.judgeScoringRound = 'final';
          initJudgeDrafts('final');
        }
        state.judgeScoringSchoolFilter = schId;
        if (rId) state.unlockedScoreCards[rId] = true;
        renderAll();
      };
    });

    main.querySelectorAll('.jdg-tie-note-inp').forEach(function (inp) {
      inp.oninput = function () {
        state.tieNoteDrafts[inp.getAttribute('data-reg')] = inp.value;
      };
    });

    main.querySelectorAll('.jdg-save-tie-note').forEach(function (btn) {
      btn.onclick = function () {
        const rId = btn.getAttribute('data-reg');
        void saveTieBreakNote(rId);
      };
    });

    function openUncheckedModalForReg(regId) {
      const target = regs.find(function (x) { return x.id === regId; });
      const schObj = target ? getSchool(target.schoolId) : null;
      const stNames = target ? (target.students || []).map(function (s) { return s.name; }).join(', ') : '-';
      showJudgeUncheckedCheckinModal(schObj ? schObj.name : '-', stNames || '-');
    }

    main.querySelectorAll('.crit-row-wrap[data-unchecked="1"]').forEach(function (rowEl) {
      rowEl.onclick = function () {
        openUncheckedModalForReg(rowEl.getAttribute('data-reg'));
      };
    });

    main.querySelectorAll('.crit-inp').forEach(function (inp) {
      if (inp.getAttribute('data-unchecked') === '1') {
        const triggerAlert = function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          inp.blur();
          openUncheckedModalForReg(inp.getAttribute('data-reg'));
        };
        inp.onfocus = triggerAlert;
        inp.onclick = triggerAlert;
      }
      inp.oninput = function () {
        const rId = inp.getAttribute('data-reg');
        if (!isRegCheckedIn(rId)) {
          inp.value = '';
          inp.blur();
          openUncheckedModalForReg(rId);
          return;
        }
        const cKey = inp.getAttribute('data-key');
        const max = Number(inp.getAttribute('data-max'));
        let val = inp.value === '' ? '' : Number(inp.value);
        if (val !== '' && !Number.isNaN(val)) {
          if (val < 0) val = 0;
          if (val > max) val = max;
          inp.value = String(val);
        }
        if (!state.draftCriteriaScores[rId]) state.draftCriteriaScores[rId] = {};
        state.draftCriteriaScores[rId][cKey] = val;
        if (isDharmaQuiz && rId && !state.activeLocalDharmaClaims[rId]) {
          void claimDharmaTeam(rId, 'manual', { showModalOnConflict: true });
        }
        const total = crit.reduce(function (acc, c) {
          const n = Number(state.draftCriteriaScores[rId][c.key]);
          return acc + (Number.isNaN(n) ? 0 : n);
        }, 0);
        const sumEl = document.getElementById('sum_' + rId);
        if (sumEl) sumEl.textContent = total.toFixed(2);
      };
    });

    if (isDharmaQuiz && dharmaLevelConfig) {
      bindJudgeDharmaClaimActionButtons(main);

      async function submitJudgeDharmaSheet(rId, ans, confirmOverwrite) {
        if (!rId) return;
        const info = getDharmaTeamGradingStatus(rId);
        if (!confirmOverwrite && (info.isClaimedByOther || info.isGradedByOther)) {
          showDharmaConflictModal({
            conflictType: info.isClaimedByOther ? 'in_progress' : 'already_graded',
            message: info.isClaimedByOther
              ? ('ขณะนี้ "' + (info.claim.judgeName || 'กรรมการท่านอื่น') + '" กำลังตรวจทีมนี้อยู่ (' + getDharmaModeLabel(info.claim.mode) + ')')
              : ('ทีมนี้ถูกตรวจและบันทึกคะแนนแล้ว โดย "' + (info.graderLabel || '-') + '" (' + Number(info.savedScoreVal).toFixed(2) + ' คะแนน) ต้องการบันทึกทับหรือไม่?'),
            confirmLabel: '✓ ยืนยันบันทึกคะแนนทับ',
            onConfirm: function () { return submitJudgeDharmaSheet(rId, ans, true); },
          });
          return;
        }
        try {
          const res = await apiCall('grade_dharma_quiz_sheet', {
            registrationId: rId,
            answers: ans,
            confirmOverwrite: Boolean(confirmOverwrite),
          });
          delete state.unlockedScoreCards[rId];
          delete state.activeLocalDharmaClaims[rId];
          if (state.draftCriteriaScores[rId] && res.sheet) {
            state.draftCriteriaScores[rId].correctAnswers = res.sheet.score;
          }
          showToast(res.message || 'ตรวจกระดาษคำตอบเรียบร้อยแล้ว');
          renderAll();
        } catch (err) {
          if (err && err.status === 409 && err.conflictData && err.conflictData.conflict) {
            showDharmaConflictModal({
              conflictType: err.conflictData.conflictType,
              message: err.message,
              confirmLabel: '✓ ยืนยันบันทึกคะแนนทับ',
              onConfirm: function () { return submitJudgeDharmaSheet(rId, ans, true); },
            });
          } else {
            showToast(err.message, 'error');
          }
          renderAll();
        }
      }

      main.querySelectorAll('.jdg-dharma-scan').forEach(function (btn) {
        btn.onclick = function () {
          const rId = btn.getAttribute('data-reg');
          if (!rId || !isRegCheckedIn(rId)) {
            openUncheckedModalForReg(rId);
            return;
          }
          openDharmaOmrScannerForLevel(jdg.level, rId);
        };
      });
      main.querySelectorAll('.jdg-dharma-print-team').forEach(function (btn) {
        btn.onclick = function () {
          const rId = btn.getAttribute('data-reg');
          const rObj = regs.find(function (x) { return x.id === rId; });
          printBlankDharmaAnswerSheet(jdg.level, rObj || null);
        };
      });
      main.querySelectorAll('.jdg-dharma-mode').forEach(function (btn) {
        btn.onclick = function () {
          const rId = btn.getAttribute('data-reg');
          const mode = btn.getAttribute('data-mode') === 'direct' ? 'direct' : 'sheet';
          if (rId) {
            state.judgeDharmaModeByReg[rId] = mode;
            if (state.activeLocalDharmaClaims[rId]) {
              void claimDharmaTeam(rId, mode === 'direct' ? 'manual' : 'sheet', { forceTakeover: true, silent: true });
            }
            renderAll();
          }
        };
      });
      main.querySelectorAll('.jdg-dharma-bulk').forEach(function (inp) {
        if (inp.getAttribute('data-unchecked') === '1') {
          const trigger = function (e) {
            if (e && e.stopPropagation) e.stopPropagation();
            inp.blur();
            openUncheckedModalForReg(inp.getAttribute('data-reg'));
          };
          inp.onfocus = trigger;
          inp.onclick = trigger;
        }
        inp.oninput = function () {
          const rId = inp.getAttribute('data-reg');
          if (!rId || !isRegCheckedIn(rId)) {
            inp.value = '';
            openUncheckedModalForReg(rId);
            return;
          }
          if (!state.activeLocalDharmaClaims[rId]) {
            void claimDharmaTeam(rId, 'sheet', { showModalOnConflict: true });
          }
          state.dharmaBulkInputByReg[rId] = inp.value;
          const nextArr = parseDharmaAnswerString(inp.value, dharmaLevelConfig.questionCount);
          state.dharmaSheetDrafts[rId] = nextArr;
          const gridEl = document.getElementById('dharmaGrid_' + rId);
          if (gridEl) {
            gridEl.innerHTML = renderDharmaBubbleGridHtml({
              questionCount: dharmaLevelConfig.questionCount,
              choiceStyle: dharmaLevelConfig.choiceStyle,
              answers: nextArr,
              answerKey: dharmaLevelConfig.answerKey,
              disabled: isApproved,
              dataAttr: 'data-jdg-q="' + esc(rId) + '" data-qidx',
            });
            bindDharmaGridForReg(rId);
          }
          const prev = gradeDharmaQuizPreview(dharmaLevelConfig, nextArr);
          const prevEl = document.getElementById('dharmaPreview_' + rId);
          if (prevEl) {
            prevEl.innerHTML = '<span>ตอบแล้ว ' + prev.answeredCount + '/' + dharmaLevelConfig.questionCount + ' ข้อ • ถูก <span style="color:#047857;">' + prev.correctCount + '</span> ข้อ (ข้อละ ' + dharmaLevelConfig.pointsPerQuestion + ')</span><span style="font-size:14px;color:#047857;">คะแนนอัตโนมัติ: ' + prev.score.toFixed(2) + ' คะแนน</span>';
          }
          const sumEl = document.getElementById('sum_' + rId);
          if (sumEl) sumEl.textContent = prev.score.toFixed(2);
          const saveSheetBtn = main.querySelector('.jdg-dharma-save-sheet[data-reg="' + rId + '"]');
          if (saveSheetBtn) saveSheetBtn.textContent = '✓ ตรวจและบันทึกคะแนน (' + prev.score.toFixed(2) + ')';
        };
      });
      main.querySelectorAll('.jdg-dharma-clear').forEach(function (btn) {
        btn.onclick = function () {
          const rId = btn.getAttribute('data-reg');
          if (!rId) return;
          if (!state.activeLocalDharmaClaims[rId]) {
            void claimDharmaTeam(rId, 'sheet', { showModalOnConflict: true });
          }
          state.dharmaSheetDrafts[rId] = [];
          state.dharmaBulkInputByReg[rId] = '';
          renderAll();
        };
      });
      function bindDharmaGridForReg(targetRegId) {
        const sel = targetRegId ? '.dharma-bubble-btn[data-jdg-q="' + targetRegId + '"]' : '.dharma-bubble-btn[data-jdg-q]';
        main.querySelectorAll(sel).forEach(function (btn) {
          btn.onclick = function () {
            const rId = btn.getAttribute('data-jdg-q');
            const qIdx = Number(btn.getAttribute('data-qidx'));
            const choice = btn.getAttribute('data-choice') || '';
            if (!rId || !isRegCheckedIn(rId)) {
              openUncheckedModalForReg(rId);
              return;
            }
            if (!state.activeLocalDharmaClaims[rId]) {
              void claimDharmaTeam(rId, 'sheet', { showModalOnConflict: true });
            }
            const cur = Array.isArray(state.dharmaSheetDrafts[rId]) ? state.dharmaSheetDrafts[rId].slice() : [];
            while (cur.length < dharmaLevelConfig.questionCount) cur.push('');
            cur[qIdx] = cur[qIdx] === choice ? '' : choice;
            state.dharmaSheetDrafts[rId] = cur;
            state.dharmaBulkInputByReg[rId] = answersToBulkString(cur, dharmaLevelConfig.choiceStyle, dharmaLevelConfig.questionCount);
            renderAll();
          };
        });
      }
      bindDharmaGridForReg('');
      main.querySelectorAll('.jdg-dharma-save-sheet').forEach(function (btn) {
        btn.onclick = function () {
          const rId = btn.getAttribute('data-reg');
          if (!rId) return;
          if (!isRegCheckedIn(rId)) {
            openUncheckedModalForReg(rId);
            return;
          }
          const ans = Array.isArray(state.dharmaSheetDrafts[rId]) ? state.dharmaSheetDrafts[rId] : [];
          btn.disabled = true;
          void submitJudgeDharmaSheet(rId, ans, false);
        };
      });
    }

    main.querySelectorAll('.jdg-unlock').forEach(function (btn) {
      btn.onclick = function () {
        const rId = btn.getAttribute('data-reg');
        if (!rId) return;
        if (isDharmaQuiz) {
          const info = getDharmaTeamGradingStatus(rId);
          const mode = state.judgeDharmaModeByReg[rId] === 'direct' ? 'manual' : 'sheet';
          if (info.isClaimedByOther || info.isGradedByOther) {
            showDharmaConflictModal({
              conflictType: info.isClaimedByOther ? 'in_progress' : 'already_graded',
              title: info.isClaimedByOther ? '⚠️ ทีมนี้กำลังถูกตรวจโดยกรรมการท่านอื่น' : '⚠️ ทีมนี้ถูกตรวจและบันทึกคะแนนแล้ว',
              message: info.isClaimedByOther
                ? ('ขณะนี้ "' + (info.claim.judgeName || 'กรรมการท่านอื่น') + '" กำลังตรวจทีมนี้อยู่ (' + getDharmaModeLabel(info.claim.mode) + ') ต้องการรับช่วงแก้ไขต่อหรือไม่?')
                : ('ทีมนี้ถูกตรวจและบันทึกคะแนนแล้ว โดย "' + (info.graderLabel || '-') + '" (' + Number(info.savedScoreVal).toFixed(2) + ' คะแนน) ต้องการปลดล็อกเพื่อแก้ไขหรือไม่?'),
              confirmLabel: '✓ ยืนยันปลดล็อกและรับช่วงตรวจ',
              onConfirm: async function () {
                await claimDharmaTeam(rId, mode, { forceTakeover: true, silent: true });
                state.unlockedScoreCards[rId] = true;
                renderAll();
              },
            });
            return;
          }
          void claimDharmaTeam(rId, mode, { silent: true });
        }
        state.unlockedScoreCards[rId] = true;
        renderAll();
      };
    });

    async function submitJudgeSingleScore(rId, confirmOverwrite) {
      if (isDharmaQuiz && !confirmOverwrite) {
        const info = getDharmaTeamGradingStatus(rId);
        if (info.isClaimedByOther || info.isGradedByOther) {
          showDharmaConflictModal({
            conflictType: info.isClaimedByOther ? 'in_progress' : 'already_graded',
            message: info.isClaimedByOther
              ? ('ขณะนี้ "' + (info.claim.judgeName || 'กรรมการท่านอื่น') + '" กำลังตรวจทีมนี้อยู่ (' + getDharmaModeLabel(info.claim.mode) + ')')
              : ('ทีมนี้ถูกตรวจและบันทึกคะแนนแล้ว โดย "' + (info.graderLabel || '-') + '" (' + Number(info.savedScoreVal).toFixed(2) + ' คะแนน) ต้องการบันทึกทับหรือไม่?'),
            confirmLabel: '✓ ยืนยันบันทึกคะแนนทับ',
            onConfirm: function () { return submitJudgeSingleScore(rId, true); },
          });
          return;
        }
      }
      try {
        const res = await apiCall('save_judge_scores', {
          competitionId: activeJudgeCompId,
          entries: [{ registrationId: rId, criteria: state.draftCriteriaScores[rId] || {} }],
          round: isTwoRound ? activeRound : undefined,
          confirmOverwrite: Boolean(confirmOverwrite),
        });
        delete state.unlockedScoreCards[rId];
        delete state.activeLocalDharmaClaims[rId];
        showToast(res.message); renderAll();
      } catch (err) {
        if (err && err.status === 409 && err.conflictData && err.conflictData.conflict) {
          showDharmaConflictModal({
            conflictType: err.conflictData.conflictType,
            message: err.message,
            confirmLabel: '✓ ยืนยันบันทึกคะแนนทับ',
            onConfirm: function () { return submitJudgeSingleScore(rId, true); },
          });
        } else {
          showToast(err.message, 'error');
        }
      }
    }

    main.querySelectorAll('.jdg-save-one').forEach(function (btn) {
      btn.onclick = function () {
        const rId = btn.getAttribute('data-reg');
        const targetReg = regs.find(function (x) { return x.id === rId; });
        if (targetReg && isJudgeOwnSchoolRestricted(jdg, targetReg)) {
          showToast('กรรมการที่สังกัดโรงเรียนเดียวกับผู้เข้าแข่งขันไม่มีสิทธิ์ลงคะแนนให้ทีมโรงเรียนของตนเอง (ยกเว้นกิจกรรมตอบปัญหาธรรมะ)', 'error');
          return;
        }
        if (!isRegCheckedIn(rId)) {
          openUncheckedModalForReg(rId);
          return;
        }
        void submitJudgeSingleScore(rId, false);
      };
    });

    async function submitJudgeBulkScores(entries, confirmOverwrite) {
      try {
        const res = await apiCall('save_judge_scores', {
          competitionId: activeJudgeCompId,
          entries: entries,
          round: isTwoRound ? activeRound : undefined,
          confirmOverwrite: Boolean(confirmOverwrite),
        });
        state.unlockedScoreCards = {};
        if (isDharmaQuiz) {
          entries.forEach(function (e) { delete state.activeLocalDharmaClaims[e.registrationId]; });
        }
        showToast(res.message); renderAll();
      } catch (err) {
        if (err && err.status === 409 && err.conflictData && err.conflictData.conflict) {
          showDharmaConflictModal({
            conflictType: err.conflictData.conflictType,
            message: err.message,
            confirmLabel: '✓ ยืนยันบันทึกคะแนนทับ',
            onConfirm: function () { return submitJudgeBulkScores(entries, true); },
          });
        } else {
          showToast(err.message, 'error');
        }
      }
    }

    if (document.getElementById('btnSaveAllScores')) {
      document.getElementById('btnSaveAllScores').onclick = function () {
        let firstUncheckedActiveReg = null;
        let hasEligibleActive = false;
        let hasRestrictedActive = false;
        const entries = [];
        for (let i = 0; i < filteredRegs.length; i++) {
          const r = filteredRegs[i];
          if (state.absentRegs[r.id]) continue;
          if ((state.recusedJudges[r.id] && state.recusedJudges[r.id][jdg.id]) || isJudgeOwnSchoolRestricted(jdg, r)) {
            hasRestrictedActive = true;
            continue;
          }
          if (isDharmaQuiz) {
            const regObj = state.scores[r.id] || {};
            const hasSavedSheet = Boolean(state.dharmaQuizSheets && state.dharmaQuizSheets[r.id]);
            const hasSavedAny = Object.keys(regObj).length > 0;
            const rMode = state.judgeDharmaModeByReg[r.id] || ((hasSavedAny && !hasSavedSheet) ? 'direct' : 'sheet');
            if (rMode !== 'direct') continue;
            if (hasSavedAny && !state.unlockedScoreCards[r.id]) continue;
            if (getDharmaTeamGradingStatus(r.id).isClaimedByOther) continue;
          }
          hasEligibleActive = true;
          const row = state.draftCriteriaScores[r.id] || {};
          const hasVal = crit.some(function (c) {
            return row[c.key] !== '' && row[c.key] !== undefined && row[c.key] !== null && !Number.isNaN(Number(row[c.key]));
          });
          if (!isRegCheckedIn(r.id)) {
            if (!firstUncheckedActiveReg) firstUncheckedActiveReg = r;
            if (hasVal) {
              openUncheckedModalForReg(r.id);
              return;
            }
            continue;
          }
          if (hasVal) {
            entries.push({ registrationId: r.id, criteria: row });
          }
        }
        if (entries.length === 0) {
          if (firstUncheckedActiveReg) {
            openUncheckedModalForReg(firstUncheckedActiveReg.id);
            return;
          }
          if (!hasEligibleActive && hasRestrictedActive) {
            showToast('กรรมการที่สังกัดโรงเรียนเดียวกับผู้เข้าแข่งขันไม่มีสิทธิ์ลงคะแนนให้ทีมโรงเรียนของตนเอง (ยกเว้นกิจกรรมตอบปัญหาธรรมะ)', 'error');
            return;
          }
          showToast(isDharmaQuiz ? 'ไม่มีรายการคะแนนใหม่ที่รอการบันทึก (ทีมที่ตรวจแล้วต้องกดแก้ไขก่อน)' : 'กรุณากรอกคะแนนอย่างน้อย 1 รายการก่อนบันทึก', 'error');
          return;
        }
        void submitJudgeBulkScores(entries, false);
      };
    }
  }

  function renderJudgeAbsent(main) {
    const jdg = getCurrentJudge();
    if (!jdg) { main.innerHTML = '<div class="card">สำหรับกรรมการตัดสินเท่านั้น</div>'; return; }
    const isSharedLukthungPanel = isTwoRoundComp(jdg.competitionId);
    const activeJudgeCompId = getEffectiveJudgeCompId(jdg);
    const comp = getComp(activeJudgeCompId);
    const allRegs = state.registrations.filter(function (r) { return r.competitionId === activeJudgeCompId && r.level === jdg.level; });

    function getFilteredAbsentRows() {
      const filtered = allRegs.filter(function (r) {
        const sch = getSchool(r.schoolId);
        const isAb = Boolean(state.absentRegs[r.id]);
        if (state.judgeAbsentFilter === 'absent' && !isAb) return false;
        if (state.judgeAbsentFilter === 'present' && isAb) return false;
        if (state.judgeAbsentSearch) {
          const txt = ((sch ? sch.name : '') + ' ' + (r.students || []).map(function (s) { return s.name; }).join(' ')).toLowerCase();
          if (txt.indexOf(state.judgeAbsentSearch.toLowerCase()) === -1) return false;
        }
        return true;
      });
      return filtered.map(function (r, idx) {
        const sch = getSchool(r.schoolId);
        const isAb = Boolean(state.absentRegs[r.id]);
        return '<tr>' +
          '<td style="text-align:center;">' + (idx + 1) + '</td>' +
          '<td><strong>' + esc(sch ? sch.name : '-') + '</strong></td>' +
          '<td>' + esc((r.students || []).map(function (s) { return s.name; }).join(', ')) + '</td>' +
          '<td>' + (isAb ? '<span class="badge badge-rose">ไม่เข้าร่วมแข่งขัน</span>' : '<span class="badge badge-emerald">เข้าร่วมแข่งขัน</span>') + '</td>' +
          '<td><button type="button" class="btn ' + (isAb ? 'btn-primary' : 'btn-rose') + ' btn-xs toggle-ab" data-reg="' + esc(r.id) + '" data-next="' + (isAb ? '0' : '1') + '">' + (isAb ? '✓ ยกเลิกแจ้งไม่เข้าร่วม' : '🚫 แจ้งไม่เข้าร่วมแข่งขัน') + '</button></td>' +
        '</tr>';
      }).join('') || '<tr><td colspan="5" style="text-align:center;padding:24px;color:#94a3b8;">ไม่พบข้อมูล</td></tr>';
    }

    function bindAbsentButtons() {
      main.querySelectorAll('.toggle-ab').forEach(function (btn) {
        btn.onclick = async function () {
          try {
            const res = await apiCall('toggle_absent', { registrationId: btn.getAttribute('data-reg'), absent: btn.getAttribute('data-next') === '1' });
            showToast(res.message); renderAll();
          } catch (err) { showToast(err.message, 'error'); }
        };
      });
    }

    main.innerHTML =
      '<div class="stack">' +
        '<div class="card row-between">' +
          '<div><h2 style="margin:0;">🚫 แจ้งไม่เข้าร่วมแข่งขัน</h2><p style="margin:4px 0 0;font-size:13px;color:#64748b;">' + esc(comp ? comp.name : '-') + ' • ' + esc(jdg.level) + '</p></div>' +
          '<div class="row-wrap">' +
            (isSharedLukthungPanel
              ? '<button type="button" class="btn btn-sm ' + (activeJudgeCompId === 'comp-3' ? 'btn-sky' : 'btn-outline') + '" id="btnAbsDivMale">ชาย (' + state.registrations.filter(function (r) { return r.competitionId === 'comp-3' && r.level === jdg.level; }).length + ')</button>' +
                '<button type="button" class="btn btn-sm ' + (activeJudgeCompId === 'comp-4' ? 'btn-rose' : 'btn-outline') + '" id="btnAbsDivFemale">หญิง (' + state.registrations.filter(function (r) { return r.competitionId === 'comp-4' && r.level === jdg.level; }).length + ')</button>'
              : '') +
            '<input type="text" class="input" style="width:200px;" id="abSearch" value="' + esc(state.judgeAbsentSearch) + '" placeholder="ค้นหาโรงเรียน / นักเรียน" />' +
            '<select class="select" style="width:auto;" id="abFilter"><option value="all">ทั้งหมด</option><option value="present"' + (state.judgeAbsentFilter === 'present' ? ' selected' : '') + '>เข้าร่วมแข่งขัน</option><option value="absent"' + (state.judgeAbsentFilter === 'absent' ? ' selected' : '') + '>ไม่เข้าร่วมแข่งขัน</option></select>' +
          '</div>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th style="text-align:center;">ที่</th><th>โรงเรียน</th><th>ผู้เข้าแข่งขัน</th><th>สถานะ</th><th>ดำเนินการ</th></tr></thead><tbody id="abTableBody">' +
          getFilteredAbsentRows() +
        '</tbody></table></div>' +
      '</div>';

    if (document.getElementById('btnAbsDivMale')) {
      document.getElementById('btnAbsDivMale').onclick = function () {
        state.judgeScoringDivision = 'comp-3';
        renderAll();
      };
    }
    if (document.getElementById('btnAbsDivFemale')) {
      document.getElementById('btnAbsDivFemale').onclick = function () {
        state.judgeScoringDivision = 'comp-4';
        renderAll();
      };
    }
    document.getElementById('abSearch').oninput = function (e) {
      state.judgeAbsentSearch = e.target.value;
      document.getElementById('abTableBody').innerHTML = getFilteredAbsentRows();
      bindAbsentButtons();
    };
    document.getElementById('abFilter').onchange = function (e) { state.judgeAbsentFilter = e.target.value; renderAll(); };
    bindAbsentButtons();
  }

  function getLoginRoleMeta(roleKey) {
    if (roleKey === 'admin') {
      return { icon: '🛡', title: 'เข้าสู่ระบบ: ผู้ดูแลระบบ', desc: 'สำหรับผู้ดูแลระบบในการบริหารจัดการข้อมูลและอนุมัติผล', btnClass: 'btn-amber' };
    }
    if (roleKey === 'manager') {
      return { icon: '📄', title: 'เข้าสู่ระบบ: ผู้จัดการแข่งขัน', desc: 'สำหรับผู้จัดการแข่งขันในการจัดการเอกสาร เกณฑ์ และบันทึกคะแนน', btnClass: 'btn-primary' };
    }
    if (roleKey === 'registrar') {
      return { icon: '📋', title: 'เข้าสู่ระบบ: เจ้าหน้าที่ลงทะเบียน', desc: 'สำหรับเจ้าหน้าที่ลงทะเบียนรายงานตัวผู้เข้าแข่งขันหน้างาน', btnClass: 'btn-primary' };
    }
    if (roleKey === 'judge') {
      return { icon: '⚖', title: 'เข้าสู่ระบบ: ระบบกรรมการ', desc: 'สำหรับคณะกรรมการตัดสินเพื่อบันทึกคะแนนและพิมพ์เอกสาร', btnClass: 'btn-primary' };
    }
    return { icon: '🏫', title: 'เข้าสู่ระบบ: ระบบโรงเรียน', desc: 'สำหรับสถานศึกษาในการสมัครแข่งขันและดาวน์โหลดเอกสาร', btnClass: 'btn-primary' };
  }

  function closeLoginModal() {
    state.loginModalOpen = false;
    state.loginModalError = '';
    state.loginShowPass = false;
    state.schoolAuthMode = 'login';
    if (document.getElementById('signupForm')) document.getElementById('signupForm').reset();
    const container = document.getElementById('modalContainer');
    if (container) container.innerHTML = '';
    renderLayoutChrome();
  }

  function buildLoginInnerHtml(activeRoleTab, showHub) {
    const currentRole = state.authSession ? state.authSession.role : 'guest';
    const roleDefaultMenu =
      currentRole === 'admin'
        ? 'admin-manage'
        : currentRole === 'manager'
        ? 'admin-competition-manage'
        : currentRole === 'registrar'
        ? 'competition-checkin'
        : currentRole === 'school'
        ? 'by-school'
        : currentRole === 'judge'
        ? 'judge-scoring'
        : 'home';
    const currentRoleLabel =
      currentRole === 'admin'
        ? 'ผู้ดูแลระบบ'
        : currentRole === 'manager'
        ? 'ผู้จัดการแข่งขัน'
        : currentRole === 'registrar'
        ? 'เจ้าหน้าที่ลงทะเบียน'
        : currentRole === 'school'
        ? 'โรงเรียน'
        : 'กรรมการตัดสิน';

    const sessionBannerHtml = currentRole !== 'guest'
      ? '<div style="border-radius:16px;background:linear-gradient(to right,#ecfdf5,#f0fdfa);border:1px solid #a7f3d0;padding:12px 14px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:16px;">' +
          '<div style="min-width:0;">' +
            '<div style="font-size:11.5px;font-weight:700;color:#047857;">เข้าสู่ระบบอยู่แล้ว (' + esc(currentRoleLabel) + ')</div>' +
            '<div style="font-size:13.5px;font-weight:800;color:#1e293b;">' + esc(state.authSession.displayName || '') + '</div>' +
          '</div>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-primary btn-xs" id="btnLoginGoManage">ไปยังหน้าจัดการ</button>' +
            '<button type="button" class="btn btn-outline btn-xs" style="color:#be123c;border-color:#fecdd3;" id="btnLoginModalLogout">ออกจากระบบ</button>' +
          '</div>' +
        '</div>'
      : '';

    if (showHub) {
      return sessionBannerHtml +
        '<div class="login-hub-modal-grid">' +
          '<button type="button" class="role-choice-card" id="btnChooseAdminLogin">' +
            '<div style="width:48px;height:48px;border-radius:14px;background:#fff7ed;color:#ea580c;display:flex;align-items:center;justify-content:center;font-size:22px;">🛡</div>' +
            '<strong style="font-size:15px;color:#1e293b;">ผู้ดูแลระบบ</strong>' +
            '<span style="font-size:12px;color:#64748b;">จัดการระบบ กรรมการ และอนุมัติผลการแข่งขัน</span>' +
          '</button>' +
          '<button type="button" class="role-choice-card" id="btnChooseManagerLogin">' +
            '<div style="width:48px;height:48px;border-radius:14px;background:#f5f3ff;color:#7c3aed;display:flex;align-items:center;justify-content:center;font-size:22px;">📄</div>' +
            '<strong style="font-size:15px;color:#1e293b;">ผู้จัดการแข่งขัน</strong>' +
            '<span style="font-size:12px;color:#64748b;">จัดการเอกสาร เกณฑ์ และบันทึกผลคะแนน</span>' +
          '</button>' +
          '<button type="button" class="role-choice-card" id="btnChooseRegistrarLogin">' +
            '<div style="width:48px;height:48px;border-radius:14px;background:#eef2ff;color:#4f46e5;display:flex;align-items:center;justify-content:center;font-size:22px;">📋</div>' +
            '<strong style="font-size:15px;color:#1e293b;">เจ้าหน้าที่ลงทะเบียน</strong>' +
            '<span style="font-size:12px;color:#64748b;">ลงทะเบียนรายงานตัวผู้เข้าแข่งขันหน้างาน</span>' +
          '</button>' +
          '<button type="button" class="role-choice-card" id="btnChooseSchoolLogin">' +
            '<div style="width:48px;height:48px;border-radius:14px;background:#ecfdf5;color:#059669;display:flex;align-items:center;justify-content:center;font-size:22px;">🏫</div>' +
            '<strong style="font-size:15px;color:#1e293b;">ระบบโรงเรียน</strong>' +
            '<span style="font-size:12px;color:#64748b;">ลงทะเบียนแข่งขัน พิมพ์บัตร และเกียรติบัตร</span>' +
          '</button>' +
          '<button type="button" class="role-choice-card" id="btnChooseJudgeLogin">' +
            '<div style="width:48px;height:48px;border-radius:14px;background:#f0f9ff;color:#0284c7;display:flex;align-items:center;justify-content:center;font-size:22px;">⚖</div>' +
            '<strong style="font-size:15px;color:#1e293b;">ระบบกรรมการ</strong>' +
            '<span style="font-size:12px;color:#64748b;">บันทึกคะแนนตัดสินและพิมพ์บัตรกรรมการ</span>' +
          '</button>' +
        '</div>' +
        '<div style="display:none" data-default-menu="' + esc(roleDefaultMenu) + '"></div>';
    }

    const errHtml = state.loginModalError
      ? '<div class="login-error-alert" style="margin-bottom:14px;">⚠ ' + esc(state.loginModalError) + '</div>'
      : '';

    const formBody = activeRoleTab === 'school' && state.schoolAuthMode === 'register'
      ? '<form id="signupForm" class="stack-sm" autocomplete="off">' +
          '<div><label class="field-label">รหัสสถานศึกษา (8 หลัก) *</label><input type="text" class="input" id="suCode" name="signup-school-code" autocomplete="off" required /></div>' +
          '<div><label class="field-label">ชื่อโรงเรียน *</label><input type="text" class="input" id="suName" name="signup-school-name" autocomplete="off" required /></div>' +
          '<div><label class="field-label">ชื่อผู้อำนวยการโรงเรียน *</label><input type="text" class="input" id="suDir" name="signup-school-director" autocomplete="off" required /></div>' +
          '<div><label class="field-label">เบอร์โทรศัพท์ติดต่อ</label><input type="text" class="input" id="suPhone" name="signup-school-phone" autocomplete="off" /></div>' +
          '<div style="padding:10px 12px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0;">' +
            '<div style="font-size:12.5px;font-weight:700;color:#334155;margin-bottom:8px;">📍 ที่อยู่ของโรงเรียน *</div>' +
            '<div class="grid-2">' +
              '<div><label class="field-label">ตำบล *</label><input type="text" class="input" id="suSubdistrict" name="signup-school-subdistrict" autocomplete="off" placeholder="เช่น ในเมือง" required /></div>' +
              '<div><label class="field-label">อำเภอ *</label><input type="text" class="input" id="suDistrict" name="signup-school-district" autocomplete="off" placeholder="เช่น เมือง" required /></div>' +
              '<div><label class="field-label">จังหวัด *</label><input type="text" class="input" id="suProvince" name="signup-school-province" autocomplete="off" placeholder="เช่น นครราชสีมา" required /></div>' +
              '<div><label class="field-label">รหัสไปรษณีย์ *</label><input type="text" class="input" id="suPostal" name="signup-school-postal" autocomplete="off" inputmode="numeric" maxlength="5" placeholder="เช่น 30000" required /></div>' +
            '</div>' +
          '</div>' +
          '<div><label class="field-label">กำหนดรหัสผ่าน (อย่างน้อย 4 ตัว) *</label><input type="password" class="input" id="suPass" name="signup-school-password" autocomplete="new-password" required /></div>' +
          '<div class="row-wrap" style="margin-top:8px;">' +
            '<button type="submit" class="btn btn-amber" style="flex:1;">สมัครสมาชิกและเข้าสู่ระบบ</button>' +
            '<button type="button" class="btn btn-outline" id="btnResetSignupForm">ล้างข้อมูล</button>' +
          '</div>' +
        '</form>'
      : (activeRoleTab === 'judge'
          ? '<div style="margin-bottom:14px;">' +
              '<button type="button" class="btn btn-primary" id="btnOpenJudgeQrLogin" style="width:100%;justify-content:center;background:linear-gradient(to right,#4338ca,#2563eb,#0284c7);padding:11px 16px;">📷 สแกน QR Code บัตรกรรมการ (ใส่ PIN ยืนยัน)</button>' +
              '<div style="display:flex;align-items:center;gap:8px;margin:12px 0 4px;">' +
                '<span style="flex:1;height:1px;background:#e2e8f0;"></span>' +
                '<span style="font-size:11px;font-weight:700;color:#94a3b8;">หรือเข้าสู่ระบบด้วย Username และ Password</span>' +
                '<span style="flex:1;height:1px;background:#e2e8f0;"></span>' +
              '</div>' +
            '</div>'
          : '') +
        '<form id="loginForm" class="stack-sm">' +
          '<div><label class="field-label">' + (activeRoleTab === 'school' ? 'รหัสสถานศึกษา' : 'ชื่อผู้ใช้ (Username)') + '</label><input type="text" class="input" id="loginUser" required autocomplete="username" placeholder="' + (activeRoleTab === 'school' ? 'เช่น 10112201' : activeRoleTab === 'judge' ? 'เช่น judge1' : activeRoleTab === 'manager' ? 'เช่น manager1' : activeRoleTab === 'registrar' ? 'เช่น reg1' : 'admin') + '" /></div>' +
          '<div><label class="field-label">รหัสผ่าน (Password)</label>' +
            '<div class="login-pass-wrap">' +
              '<input type="' + (state.loginShowPass ? 'text' : 'password') + '" class="input" id="loginPass" required autocomplete="current-password" placeholder="••••••••" />' +
              '<button type="button" class="login-pass-toggle" id="btnToggleLoginPass" aria-label="แสดงหรือซ่อนรหัสผ่าน">' + (state.loginShowPass ? '🙈' : '👁') + '</button>' +
            '</div>' +
          '</div>' +
          '<button type="submit" class="btn ' + getLoginRoleMeta(activeRoleTab).btnClass + '" style="width:100%;margin-top:8px;">เข้าสู่ระบบ</button>' +
          (activeRoleTab !== 'admin'
            ? '<button type="button" class="btn btn-outline btn-xs" id="btnForgotPasswordTrigger" style="width:100%;margin-top:6px;border-style:dashed;color:#b45309;">🔑 ลืมรหัสผ่าน? ส่งคำขอรีเซ็ตรหัสผ่านถึงผู้ดูแลระบบ</button>'
            : '') +
        '</form>';

    return sessionBannerHtml +
      '<div style="margin-bottom:14px;">' +
        '<button type="button" class="btn btn-outline btn-xs" id="btnBackLoginHub">← เลือกประเภทเข้าสู่ระบบอื่น</button>' +
      '</div>' +
      (activeRoleTab === 'school'
        ? '<div class="row-wrap" style="margin-bottom:14px;">' +
            '<button type="button" class="btn btn-sm ' + (state.schoolAuthMode === 'login' ? 'btn-primary' : 'btn-outline') + '" id="btnSchModeLogin">เข้าสู่ระบบโรงเรียน</button>' +
            '<button type="button" class="btn btn-sm ' + (state.schoolAuthMode === 'register' ? 'btn-amber' : 'btn-outline') + '" id="btnSchModeReg">ลงทะเบียนบัญชีโรงเรียนใหม่</button>' +
          '</div>'
        : '') +
      errHtml +
      formBody +
      '<div style="margin-top:14px;padding:9px 12px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;font-size:12px;color:#475569;">🔒 เมื่อเข้าสู่ระบบเมื่อปิดเว็บเบราว์เซอร์ระบบจะออกอัตโนมัติ</div>';
  }

  function bindLoginInteractiveEvents(isModal, activeRoleTab, showHub) {
    const currentRole = state.authSession ? state.authSession.role : 'guest';
    const roleDefaultMenu =
      currentRole === 'admin'
        ? 'admin-manage'
        : currentRole === 'manager'
        ? 'admin-competition-manage'
        : currentRole === 'registrar'
        ? 'competition-checkin'
        : currentRole === 'school'
        ? 'by-school'
        : currentRole === 'judge'
        ? 'judge-scoring'
        : 'home';

    if (document.getElementById('btnLoginGoManage')) {
      document.getElementById('btnLoginGoManage').onclick = function () {
        if (isModal) closeLoginModal();
        selectMenu(roleDefaultMenu);
      };
    }
    if (document.getElementById('btnLoginModalLogout')) {
      document.getElementById('btnLoginModalLogout').onclick = function () {
        if (isModal) closeLoginModal();
        doLogout();
      };
    }

    if (showHub) {
      const pick = function (roleKey) {
        state.loginTab = roleKey;
        state.loginModalView = 'role';
        state.loginModalError = '';
        state.loginShowPass = false;
        state.schoolAuthMode = 'login';
        if (document.getElementById('signupForm')) document.getElementById('signupForm').reset();
        if (isModal) {
          openLoginModal();
          renderLayoutChrome();
        } else {
          selectMenu('login-' + roleKey);
        }
      };
      if (document.getElementById('btnChooseAdminLogin')) document.getElementById('btnChooseAdminLogin').onclick = function () { pick('admin'); };
      if (document.getElementById('btnChooseManagerLogin')) document.getElementById('btnChooseManagerLogin').onclick = function () { pick('manager'); };
      if (document.getElementById('btnChooseRegistrarLogin')) document.getElementById('btnChooseRegistrarLogin').onclick = function () { pick('registrar'); };
      if (document.getElementById('btnChooseSchoolLogin')) document.getElementById('btnChooseSchoolLogin').onclick = function () { pick('school'); };
      if (document.getElementById('btnChooseJudgeLogin')) document.getElementById('btnChooseJudgeLogin').onclick = function () { pick('judge'); };
      return;
    }

    if (document.getElementById('btnBackLoginHub')) {
      document.getElementById('btnBackLoginHub').onclick = function () {
        state.loginModalError = '';
        state.loginModalView = 'hub';
        state.schoolAuthMode = 'login';
        if (document.getElementById('signupForm')) document.getElementById('signupForm').reset();
        if (isModal) {
          openLoginModal();
          renderLayoutChrome();
        } else {
          selectMenu('login');
        }
      };
    }
    if (document.getElementById('btnSchModeLogin')) {
      document.getElementById('btnSchModeLogin').onclick = function () {
        state.schoolAuthMode = 'login';
        state.loginModalError = '';
        if (document.getElementById('signupForm')) document.getElementById('signupForm').reset();
        if (isModal) openLoginModal();
        else renderAll();
      };
      document.getElementById('btnSchModeReg').onclick = function () {
        state.schoolAuthMode = 'register';
        state.loginModalError = '';
        if (document.getElementById('signupForm')) document.getElementById('signupForm').reset();
        if (isModal) openLoginModal();
        else renderAll();
      };
    }
    if (document.getElementById('btnToggleLoginPass')) {
      document.getElementById('btnToggleLoginPass').onclick = function () {
        const passInput = document.getElementById('loginPass');
        state.loginShowPass = !state.loginShowPass;
        if (passInput) {
          passInput.type = state.loginShowPass ? 'text' : 'password';
          document.getElementById('btnToggleLoginPass').textContent = state.loginShowPass ? '🙈' : '👁';
        }
      };
    }

    if (document.getElementById('btnOpenJudgeQrLogin')) {
      document.getElementById('btnOpenJudgeQrLogin').onclick = function () {
        if (isModal) state.loginModalOpen = false;
        openJudgeQrLoginModal(null);
      };
    }

    if (document.getElementById('btnForgotPasswordTrigger')) {
      document.getElementById('btnForgotPasswordTrigger').onclick = function () {
        const curUserInp = document.getElementById('loginUser');
        const prefillCode = curUserInp ? String(curUserInp.value || '').trim() : '';
        if (isModal) state.loginModalOpen = false;
        openForgotPasswordModal(activeRoleTab, prefillCode);
      };
    }

    if (document.getElementById('loginForm')) {
      document.getElementById('loginForm').onsubmit = async function (e) {
        e.preventDefault();
        state.loginModalError = '';
        try {
          const res = await apiCall('login', {
            loginTab: activeRoleTab,
            username: document.getElementById('loginUser').value,
            password: document.getElementById('loginPass').value,
          });
          showToast(res.message);
          const role = state.authSession.role;
          const fallback = role === 'admin'
            ? 'admin-manage'
            : role === 'manager'
            ? 'admin-competition-manage'
            : role === 'registrar'
            ? 'competition-checkin'
            : role === 'school'
            ? 'by-school'
            : 'judge-scoring';
          let resolvedPost = state.postLoginRedirect || fallback;
          if (role === 'manager') {
            resolvedPost = (state.postLoginRedirect && MANAGER_ALLOWED_MENUS.indexOf(state.postLoginRedirect) !== -1)
              ? state.postLoginRedirect
              : 'admin-competition-manage';
          } else if (role === 'registrar') {
            resolvedPost = (state.postLoginRedirect && REGISTRAR_ALLOWED_MENUS.indexOf(state.postLoginRedirect) !== -1)
              ? state.postLoginRedirect
              : 'competition-checkin';
          }
          state.activeMenu = resolvedPost;
          state.postLoginRedirect = null;
          if (state.activeMenu === 'judge-scoring') initJudgeDrafts();
          if (isModal) closeLoginModal();
          renderAll();
          scrollPageToTop();
        } catch (err) {
          state.loginModalError = err.message || 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
          showToast(state.loginModalError, 'error');
          if (isModal) openLoginModal();
        }
      };
    }

    if (document.getElementById('suPostal')) {
      document.getElementById('suPostal').oninput = function (e) {
        e.target.value = String(e.target.value || '').replace(/\D/g, '').slice(0, 5);
      };
    }

    if (document.getElementById('btnResetSignupForm')) {
      document.getElementById('btnResetSignupForm').onclick = function () {
        state.loginModalError = '';
        const formEl = document.getElementById('signupForm');
        if (formEl) formEl.reset();
        ['suCode', 'suName', 'suDir', 'suPhone', 'suSubdistrict', 'suDistrict', 'suProvince', 'suPostal', 'suPass'].forEach(function (id) {
          const el = document.getElementById(id);
          if (el) el.value = '';
        });
      };
    }

    if (document.getElementById('signupForm')) {
      document.getElementById('signupForm').onsubmit = async function (e) {
        e.preventDefault();
        const formEl = e.target;
        state.loginModalError = '';
        const subdistrict = document.getElementById('suSubdistrict').value.trim();
        const district = document.getElementById('suDistrict').value.trim();
        const province = document.getElementById('suProvince').value.trim();
        const postalCode = document.getElementById('suPostal').value.trim();
        if (!subdistrict || !district || !province || !postalCode) {
          showToast('กรุณากรอกข้อมูลที่อยู่ของโรงเรียน (ตำบล อำเภอ จังหวัด รหัสไปรษณีย์) ให้ครบถ้วน', 'error');
          return;
        }
        if (!/^\d{5}$/.test(postalCode)) {
          showToast('รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก', 'error');
          document.getElementById('suPostal').focus();
          return;
        }
        try {
          const res = await apiCall('school_signup', {
            schoolCode: document.getElementById('suCode').value,
            name: document.getElementById('suName').value,
            director: document.getElementById('suDir').value,
            phone: document.getElementById('suPhone').value,
            subdistrict: subdistrict,
            district: district,
            province: province,
            postalCode: postalCode,
            password: document.getElementById('suPass').value,
          });
          if (formEl && typeof formEl.reset === 'function') formEl.reset();
          ['suCode', 'suName', 'suDir', 'suPhone', 'suSubdistrict', 'suDistrict', 'suProvince', 'suPostal', 'suPass'].forEach(function (id) {
            const el = document.getElementById(id);
            if (el) el.value = '';
          });
          state.schoolAuthMode = 'login';
          showToast(res.message);
          state.postLoginRedirect = null;
          state.activeMenu = 'register';
          if (isModal) closeLoginModal();
          renderAll();
          scrollPageToTop();
        } catch (err) {
          state.loginModalError = err.message || 'ไม่สามารถสมัครสมาชิกโรงเรียนได้';
          showToast(state.loginModalError, 'error');
          if (isModal) openLoginModal();
        }
      };
    }
  }

  function openLoginModal() {
    const container = document.getElementById('modalContainer');
    if (!container) return;
    state.loginModalOpen = true;
    const showHub = state.loginModalView === 'hub';
    const activeRoleTab = state.loginTab || 'school';
    const roleMeta = getLoginRoleMeta(activeRoleTab);
    const headerCls = showHub ? 'hub' : activeRoleTab;
    const headerIcon = showHub ? '🔑' : roleMeta.icon;
    const headerTitle = showHub ? 'เข้าสู่ระบบ' : roleMeta.title;
    const headerDesc = showHub ? 'กรุณาเลือกบทบาทหรือประเภทระบบที่ต้องการเข้าสู่ระบบ' : roleMeta.desc;

    container.innerHTML =
      '<div class="modal-backdrop" id="loginModalBackdrop">' +
        '<div class="modal-box ' + (showHub ? 'login-hub' : 'login-role') + '" id="loginModalBox">' +
          '<div class="login-modal-header ' + esc(headerCls) + '">' +
            '<div class="login-modal-title-wrap">' +
              '<div class="login-modal-icon">' + headerIcon + '</div>' +
              '<div style="min-width:0;">' +
                '<h2 style="margin:0;font-size:18px;font-weight:800;line-height:1.25;">' + esc(headerTitle) + '</h2>' +
                '<p style="margin:3px 0 0;font-size:12.5px;color:rgba(255,255,255,0.92);line-height:1.35;">' + esc(headerDesc) + '</p>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="login-modal-close" id="btnCloseLoginModal" aria-label="ปิดหน้าต่างเข้าสู่ระบบ">✕</button>' +
          '</div>' +
          '<div class="modal-body">' +
            buildLoginInnerHtml(activeRoleTab, showHub) +
          '</div>' +
        '</div>' +
      '</div>';

    document.getElementById('loginModalBackdrop').onclick = function (e) {
      if (e.target.id === 'loginModalBackdrop') closeLoginModal();
    };
    document.getElementById('btnCloseLoginModal').onclick = closeLoginModal;
    bindLoginInteractiveEvents(true, activeRoleTab, showHub);

    if (!showHub) {
      const focusTarget = document.getElementById('loginUser') || document.getElementById('suCode');
      if (focusTarget) {
        setTimeout(function () { focusTarget.focus(); }, 20);
      }
    }
  }

  function renderLogin(main) {
    const showHub = state.activeMenu === 'login';
    const activeRoleTab = state.activeMenu === 'login-admin'
      ? 'admin'
      : state.activeMenu === 'login-manager'
      ? 'manager'
      : state.activeMenu === 'login-registrar'
      ? 'registrar'
      : state.activeMenu === 'login-judge'
      ? 'judge'
      : 'school';
    state.loginTab = activeRoleTab;
    const roleMeta = getLoginRoleMeta(activeRoleTab);

    main.innerHTML =
      '<div class="card" style="max-width:' + (showHub ? '960px' : '520px') + ';margin:20px auto;">' +
        '<div style="text-align:center;margin-bottom:18px;">' +
          '<h2 style="margin:0;">' + (showHub ? '🔑 เข้าสู่ระบบบริหารจัดการการแข่งขัน' : roleMeta.icon + ' ' + roleMeta.title) + '</h2>' +
          '<p style="margin:6px 0 0;font-size:13.5px;color:#64748b;">' + (showHub ? 'กรุณาเลือกประเภทระบบที่ต้องการเข้าสู่ระบบ' : roleMeta.desc) + '</p>' +
        '</div>' +
        buildLoginInnerHtml(activeRoleTab, showHub) +
      '</div>';

    bindLoginInteractiveEvents(false, activeRoleTab, showHub);
  }

  function renderSchoolSettings(main) {
    if (state.authSession.role !== 'school') {
      main.innerHTML = '<div class="card" style="text-align:center;">กรุณาเข้าสู่ระบบด้วยบัญชีโรงเรียนเพื่อแก้ไขข้อมูลโรงเรียน</div>';
      return;
    }
    const school = getSchool(state.authSession.schoolId);
    if (!school) {
      main.innerHTML = '<div class="card" style="text-align:center;">ไม่พบข้อมูลโรงเรียน</div>';
      return;
    }
    const phoneVal = school.phone && school.phone !== '-' ? school.phone : '';
    main.innerHTML =
      '<div class="stack" style="max-width:760px;margin:0 auto;">' +
        '<div class="card" style="background:linear-gradient(135deg,#065f46,#0f766e);color:#fff;">' +
          '<div class="row-between">' +
            '<div><h2 style="margin:0;color:#fff;">⚙️ ตั้งค่าและแก้ไขข้อมูลโรงเรียน</h2><p style="margin:6px 0 0;font-size:13px;color:#d1fae5;">ปรับปรุงชื่อสถานศึกษา ชื่อผู้อำนวยการ ที่อยู่ของโรงเรียน เบอร์โทรศัพท์ติดต่อ และรหัสผ่านเข้าสู่ระบบ</p></div>' +
            '<div style="background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.25);padding:8px 14px;border-radius:12px;text-align:right;"><div style="font-size:11px;color:#d1fae5;">รหัสโรงเรียน</div><div style="font-size:16px;font-weight:800;">' + esc(school.schoolCode) + '</div></div>' +
          '</div>' +
        '</div>' +
        '<form class="card stack" id="schoolSettingsForm">' +
          '<div><label class="field-label">รหัสโรงเรียน (ใช้เข้าสู่ระบบ)</label><input type="text" class="input" value="' + esc(school.schoolCode) + '" disabled readonly style="background:#f1f5f9;font-weight:700;" /></div>' +
          '<div><label class="field-label">ชื่อโรงเรียน / สถานศึกษา *</label><input type="text" class="input" id="ssName" required value="' + esc(school.name || '') + '" /></div>' +
          '<div class="grid-2">' +
            '<div><label class="field-label">ชื่อ-สกุล ผู้อำนวยการสถานศึกษา *</label><input type="text" class="input" id="ssDirector" required value="' + esc(school.director || '') + '" /></div>' +
            '<div><label class="field-label">เบอร์โทรศัพท์ติดต่อ</label><input type="text" class="input" id="ssPhone" value="' + esc(phoneVal) + '" placeholder="เช่น 081-234-5678" /></div>' +
          '</div>' +
          '<hr style="border:none;border-top:1px solid #e2e8f0;margin:4px 0;" />' +
          '<div style="font-size:13px;font-weight:700;color:#334155;">📍 ที่อยู่ของโรงเรียน</div>' +
          '<div class="grid-2">' +
            '<div><label class="field-label">ตำบล *</label><input type="text" class="input" id="ssSubdistrict" required value="' + esc(school.subdistrict || '') + '" placeholder="เช่น ในเมือง" /></div>' +
            '<div><label class="field-label">อำเภอ *</label><input type="text" class="input" id="ssDistrict" required value="' + esc(school.district || '') + '" placeholder="เช่น เมือง" /></div>' +
            '<div><label class="field-label">จังหวัด *</label><input type="text" class="input" id="ssProvince" required value="' + esc(school.province || '') + '" placeholder="เช่น นครราชสีมา" /></div>' +
            '<div><label class="field-label">รหัสไปรษณีย์ *</label><input type="text" class="input" id="ssPostal" required inputmode="numeric" maxlength="5" value="' + esc(school.postalCode || '') + '" placeholder="เช่น 30000" /></div>' +
          '</div>' +
          '<hr style="border:none;border-top:1px solid #e2e8f0;margin:4px 0;" />' +
          '<div style="font-size:13px;font-weight:700;color:#334155;">🔑 เปลี่ยนรหัสผ่านเข้าสู่ระบบ (เว้นว่างไว้หากไม่ต้องการเปลี่ยน)</div>' +
          '<div class="grid-2">' +
            '<div><label class="field-label">รหัสผ่านใหม่ (อย่างน้อย 4 ตัวอักษร)</label><input type="password" class="input" id="ssPass" autocomplete="new-password" placeholder="เว้นว่างหากไม่เปลี่ยน" /></div>' +
            '<div><label class="field-label">ยืนยันรหัสผ่านใหม่</label><input type="password" class="input" id="ssConfirmPass" autocomplete="new-password" placeholder="พิมพ์รหัสผ่านใหม่อีกครั้ง" /></div>' +
          '</div>' +
          '<div class="row-wrap" style="justify-content:flex-end;">' +
            '<button type="submit" class="btn btn-primary" id="btnSaveSchoolSettings">✓ บันทึกข้อมูลโรงเรียน</button>' +
          '</div>' +
        '</form>' +
      '</div>';

    if (document.getElementById('ssPostal')) {
      document.getElementById('ssPostal').oninput = function (e) {
        e.target.value = String(e.target.value || '').replace(/\D/g, '').slice(0, 5);
      };
    }

    document.getElementById('schoolSettingsForm').onsubmit = async function (e) {
      e.preventDefault();
      const name = document.getElementById('ssName').value.trim();
      const director = document.getElementById('ssDirector').value.trim();
      const phone = document.getElementById('ssPhone').value.trim();
      const subdistrict = document.getElementById('ssSubdistrict').value.trim();
      const district = document.getElementById('ssDistrict').value.trim();
      const province = document.getElementById('ssProvince').value.trim();
      const postalCode = document.getElementById('ssPostal').value.trim();
      const password = document.getElementById('ssPass').value.trim();
      const confirmPassword = document.getElementById('ssConfirmPass').value.trim();
      if (!name || !director) { showToast('กรุณากรอกชื่อโรงเรียนและชื่อผู้อำนวยการสถานศึกษาให้ครบถ้วน', 'error'); return; }
      if (!subdistrict || !district || !province || !postalCode) { showToast('กรุณากรอกข้อมูลที่อยู่ของโรงเรียน (ตำบล อำเภอ จังหวัด รหัสไปรษณีย์) ให้ครบถ้วน', 'error'); return; }
      if (!/^\d{5}$/.test(postalCode)) { showToast('รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก', 'error'); document.getElementById('ssPostal').focus(); return; }
      if (password) {
        if (password.length < 4) { showToast('รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 4 ตัวอักษร', 'error'); return; }
        if (password !== confirmPassword) { showToast('รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน', 'error'); return; }
      }
      try {
        const res = await apiCall('save_school_profile', { name: name, director: director, phone: phone, subdistrict: subdistrict, district: district, province: province, postalCode: postalCode, password: password });
        showToast(res.message);
        renderAll();
      } catch (err) { showToast(err.message, 'error'); }
    };
  }

  function renderMainContent() {
    const main = document.getElementById('appMain');
    if (!main) return;
    if (state.authSession.role === 'manager' && MANAGER_ALLOWED_MENUS.indexOf(state.activeMenu) === -1 && state.activeMenu.indexOf('login') !== 0) {
      return renderAdminCompManage(main);
    }
    if (state.authSession.role === 'registrar' && REGISTRAR_ALLOWED_MENUS.indexOf(state.activeMenu) === -1 && state.activeMenu.indexOf('login') !== 0) {
      return renderCompetitionCheckin(main);
    }
    switch (state.activeMenu) {
      case 'home': return renderHome(main);
      case 'register': return renderRegister(main);
      case 'competitions': return renderCompetitions(main);
      case 'schedule': return renderSchedule(main);
      case 'documents': return renderDocuments(main);
      case 'by-school': return renderBySchool(main);
      case 'by-activity': return renderByActivity(main);
      case 'student-card': return renderCardsPage(main, 'student');
      case 'coach-card': return renderCardsPage(main, 'coach');
      case 'judge-card': return renderCardsPage(main, 'judge');
      case 'judge-cert': return renderJudgeCert(main);
      case 'school-cert': return renderSchoolCert(main);
      case 'school-results': return renderSchoolResults(main);
      case 'school-settings': return renderSchoolSettings(main);
      case 'results': return renderResults(main);
      case 'school-reg-summary': return renderSchoolRegistrationSummary(main);
      case 'competition-checkin': return renderCompetitionCheckin(main);
      case 'trophy-checkin': return renderTrophyCheckin(main);
      case 'score-entry': return renderScoreEntry(main);
      case 'admin-competition-manage': return renderAdminCompManage(main);
      case 'admin-manage': return renderAdminManage(main);
      case 'judge-scoring': return renderJudgeScoring(main);
      case 'judge-absent': return renderJudgeAbsent(main);
      case 'login':
      case 'login-admin':
      case 'login-manager':
      case 'login-registrar':
      case 'login-school':
      case 'login-judge':
        return renderLogin(main);
      default: return renderHome(main);
    }
  }

  function updateCountdown() {
    const target = new Date('2027-02-18T08:30:00+07:00').getTime();
    const diff = target - Date.now();
    const txtEl = document.getElementById('countdownText');
    const badgeEl = document.getElementById('countdownBadge');
    const daysEl = document.getElementById('countdownDays');
    if (diff <= 0) {
      if (txtEl) txtEl.textContent = 'ถึงวันจัดการแข่งขันวันมาฆบูชา ครั้งที่ 14 แล้ว!';
      if (badgeEl) badgeEl.classList.add('hidden');
    } else {
      if (txtEl) txtEl.textContent = 'นับถอยหลังสู่วันแข่งขัน (18 กุมภาพันธ์ 2570):';
      if (badgeEl) badgeEl.classList.remove('hidden');
      if (daysEl) daysEl.textContent = String(Math.floor(diff / (1000 * 60 * 60 * 24)));
    }
  }

  function renderAll() {
    renderLayoutChrome();
    renderMainContent();
  }

  // Bind global header/sidebar controls
  document.addEventListener('pointerdown', function (e) {
    if (state.topLoginMenuOpen) {
      const wrap = document.getElementById('topbarLoginWrap');
      if (!wrap || !e.target || !wrap.contains(e.target)) {
        state.topLoginMenuOpen = false;
        renderLayoutChrome();
      }
    }
    if (state.adminNotifOpen || state.resultNotifOpen) {
      const notifWrap = document.getElementById('topbarAdminNotifWrap');
      if (!notifWrap || !e.target || !notifWrap.contains(e.target)) {
        state.adminNotifOpen = false;
        state.resultNotifOpen = false;
        renderTopbarAdminNotif();
      }
    }
    if (state.dharmaPrintMenuOpen) {
      const printWrap = document.getElementById('dharmaPrintMenuWrap');
      if (!printWrap || !e.target || !printWrap.contains(e.target)) {
        state.dharmaPrintMenuOpen = false;
        if (state.activeMenu === 'admin-competition-manage') {
          const mainEl = document.getElementById('appMain');
          if (mainEl) renderAdminCompManage(mainEl);
        }
      }
    }
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (state.topLoginMenuOpen) {
        state.topLoginMenuOpen = false;
        renderLayoutChrome();
      }
      if (state.adminNotifOpen || state.resultNotifOpen) {
        state.adminNotifOpen = false;
        state.resultNotifOpen = false;
        renderTopbarAdminNotif();
      }
      if (state.dharmaPrintMenuOpen) {
        state.dharmaPrintMenuOpen = false;
        if (state.activeMenu === 'admin-competition-manage') {
          const mainEl = document.getElementById('appMain');
          if (mainEl) renderAdminCompManage(mainEl);
        }
      }
      if (state.loginModalOpen) {
        closeLoginModal();
      }
      if (state.supportChatOpen) {
        state.supportChatOpen = false;
        renderSupportChatWidget();
      }
      if (document.getElementById('forgotPassBackdrop')) {
        const mcForgot = document.getElementById('modalContainer');
        if (mcForgot) mcForgot.innerHTML = '';
      }
      if (document.getElementById('regSumInspectBackdrop')) {
        state.regSummaryInspectTarget = null;
        const mc = document.getElementById('modalContainer');
        if (mc) mc.innerHTML = '';
      }
    }
  });
  function syncSidebarBounds() {
    const sidebarEl = document.getElementById('appSidebar');
    if (!sidebarEl) return;
    if (window.innerWidth < 1024 || !state.desktopSidebarOpen) {
      sidebarEl.style.removeProperty('--sidebar-sticky-top');
      sidebarEl.style.removeProperty('--sidebar-offset');
      return;
    }
    const topbarEl = document.querySelector('.topbar');
    const headerHeight = topbarEl ? Math.ceil(topbarEl.getBoundingClientRect().height) : 65;
    const rect = sidebarEl.getBoundingClientRect();
    const visibleTop = Math.max(headerHeight, Math.min(window.innerHeight - 160, Math.round(rect.top)));
    sidebarEl.style.setProperty('--sidebar-sticky-top', headerHeight + 'px');
    sidebarEl.style.setProperty('--sidebar-offset', visibleTop + 'px');
  }

  let sidebarSyncRafId = 0;
  function scheduleSidebarBoundsSync() {
    if (sidebarSyncRafId) cancelAnimationFrame(sidebarSyncRafId);
    sidebarSyncRafId = requestAnimationFrame(syncSidebarBounds);
  }
  window.addEventListener('scroll', scheduleSidebarBoundsSync, { passive: true });
  window.addEventListener('resize', scheduleSidebarBoundsSync, { passive: true });

  document.getElementById('btnMobileMenu').onclick = function () { state.mobileMenuOpen = !state.mobileMenuOpen; renderLayoutChrome(); };
  document.getElementById('mobileOverlay').onclick = function () { state.mobileMenuOpen = false; renderLayoutChrome(); };
  document.getElementById('btnDesktopSidebar').onclick = function () { state.desktopSidebarOpen = !state.desktopSidebarOpen; renderLayoutChrome(); };
  document.getElementById('btnHideSidebarInner').onclick = function () { state.desktopSidebarOpen = false; renderLayoutChrome(); };
  document.getElementById('brandLogoBtn').onclick = function () { selectMenu('home'); };

  function initBrowserSessionGuard() {
    const TAB_ID_KEY = 'mb_php_tab_id';
    const OPEN_TABS_KEY = 'mb_php_open_tabs';
    const ALL_CLOSED_AT_KEY = 'mb_php_all_closed_at';

    function getNavType() {
      try {
        const entries = performance.getEntriesByType ? performance.getEntriesByType('navigation') : [];
        if (entries && entries.length > 0 && entries[0].type) {
          return entries[0].type;
        }
      } catch (_e) {}
      return 'navigate';
    }

    function getOrCreateTabId() {
      try {
        let id = sessionStorage.getItem(TAB_ID_KEY) || '';
        if (!id) {
          id = String(Date.now()) + '_' + Math.random().toString(36).slice(2, 8);
          sessionStorage.setItem(TAB_ID_KEY, id);
        }
        return id;
      } catch (_e) {
        return String(Date.now()) + '_fallback';
      }
    }

    function readOpenTabsMap() {
      try {
        const raw = localStorage.getItem(OPEN_TABS_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
        const now = Date.now();
        const clean = {};
        Object.keys(parsed).forEach(function (k) {
          const v = parsed[k];
          if (typeof v === 'number' && now - v < 12 * 60 * 60 * 1000) {
            clean[k] = v;
          }
        });
        return clean;
      } catch (_e) {
        return {};
      }
    }

    function writeOpenTabsMap(map) {
      try {
        localStorage.setItem(OPEN_TABS_KEY, JSON.stringify(map));
      } catch (_e) {}
    }

    const navType = getNavType();
    const myTabId = getOrCreateTabId();
    const existingTabs = readOpenTabsMap();
    let allClosedAt = 0;
    try {
      allClosedAt = Number(localStorage.getItem(ALL_CLOSED_AT_KEY) || '0');
    } catch (_e) {
      allClosedAt = 0;
    }

    const hadBrowserClosedBeforeReopen =
      navType !== 'reload' &&
      allClosedAt > 0 &&
      Object.keys(existingTabs).length === 0 &&
      Date.now() - allClosedAt > 3000;

    existingTabs[myTabId] = Date.now();
    writeOpenTabsMap(existingTabs);
    try {
      localStorage.removeItem(ALL_CLOSED_AT_KEY);
    } catch (_e) {}

    function touchTab() {
      const tabs = readOpenTabsMap();
      tabs[myTabId] = Date.now();
      writeOpenTabsMap(tabs);
      try {
        localStorage.removeItem(ALL_CLOSED_AT_KEY);
      } catch (_e) {}
    }

    function handleTabUnload() {
      const tabs = readOpenTabsMap();
      delete tabs[myTabId];
      writeOpenTabsMap(tabs);
      if (Object.keys(tabs).length === 0) {
        try {
          localStorage.setItem(ALL_CLOSED_AT_KEY, String(Date.now()));
        } catch (_e) {}
      }
    }

    window.addEventListener('pagehide', handleTabUnload);
    window.addEventListener('beforeunload', handleTabUnload);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') touchTab();
    });
    setInterval(touchTab, 15000);

    if (hadBrowserClosedBeforeReopen && state.authSession && state.authSession.role !== 'guest') {
      state.authSession = { role: 'guest', userId: null, displayName: 'ผู้เยี่ยมชมทั่วไป', schoolId: null, judgeId: null };
      state.activeMenu = 'home';
      showToast('ออกจากระบบอัตโนมัติเนื่องจากมีการปิดเว็บเบราว์เซอร์ก่อนหน้านี้');
      apiCall('logout', {}).then(function () { renderAll(); }).catch(function () { renderAll(); });
    }
  }

  let lastAdminPollAt = 0;
  async function pollAdminNotifications() {
    if (!state.authSession) return;
    const isAdminPoll = state.authSession.role === 'admin';
    const isSchoolOrManagerPoll = state.authSession.role === 'school' || state.authSession.role === 'manager';
    const curJdg = state.authSession.role === 'judge' ? getCurrentJudge() : null;
    const isChairmanJudgePoll = Boolean(curJdg && isChairmanJudgePosition(curJdg.position));
    if (!isAdminPoll && !isChairmanJudgePoll && !isSchoolOrManagerPoll) return;
    if (document.visibilityState !== 'visible') return;
    const now = Date.now();
    if (now - lastAdminPollAt < 4000) return;
    lastAdminPollAt = now;
    try {
      const fetchHeaders = {};
      const chatTok = getOrCreateSupportChatToken();
      if (chatTok) fetchHeaders['X-Chat-Token'] = chatTok;
      const resp = await fetch('api.php?action=bootstrap', {
        method: 'GET',
        credentials: 'same-origin',
        headers: fetchHeaders,
      });
      if (!resp.ok) return;
      const data = await resp.json();
      if (data && data.ok && data.state && data.state.authSession && data.state.authSession.role === state.authSession.role) {
        applyServerState(data.state);
        checkAdminNewCompletedNotifications();
        checkRoleApprovalNotifications();
        checkChairmanTop5TieNotification();
        renderTopbarAdminNotif();
        renderSupportChatWidget({ preserveFocus: true });
      }
    } catch (_err) {
      // ignore transient network errors
    }
  }
  setInterval(function () { void pollAdminNotifications(); }, 12000);
  setInterval(function () { void pollDharmaLiveSync(false); }, 3000);
  setInterval(function () {
    if (state.supportChatOpen && document.visibilityState === 'visible') {
      void refreshSupportChat({ markRead: true, preserveFocus: true });
    }
  }, 5000);
  setInterval(function () {
    if (!isDharmaLiveEligible() || document.visibilityState !== 'visible') return;
    const activeIds = Object.keys(state.activeLocalDharmaClaims || {});
    activeIds.forEach(function (rId) {
      const mode = state.activeLocalDharmaClaims[rId];
      if (!mode) return;
      void apiCall('claim_dharma_quiz_team', {
        registrationId: rId,
        mode: mode,
        forceTakeover: false,
      }).catch(function () {});
    });
  }, 25000);
  window.addEventListener('focus', function () {
    void pollAdminNotifications();
    void pollDharmaLiveSync(true);
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      void pollAdminNotifications();
      void pollDharmaLiveSync(true);
    }
  });
  window.addEventListener('pagehide', releaseMyDharmaClaimsKeepalive);

  function initVisitorTracking() {
    const VISITOR_ID_KEY = 'mb_visitor_uid';
    const VISIT_COUNTED_KEY = 'mb_visit_counted_date';

    function getOrCreateVisitorId() {
      try {
        let uid = localStorage.getItem(VISITOR_ID_KEY) || '';
        if (!/^[A-Za-z0-9_-]{8,80}$/.test(uid)) {
          uid = 'v_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
          localStorage.setItem(VISITOR_ID_KEY, uid);
        }
        return uid;
      } catch (_e) {
        return 'v_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
      }
    }

    function getBangkokDateLocal() {
      try {
        return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
      } catch (_e) {
        return '';
      }
    }

    function updateVisitorDom() {
      const vs = state.visitorStats || {};
      const fEl = document.getElementById('footerVisitorStats');
      if (fEl) {
        fEl.innerHTML = buildFooterVisitorHtml(vs);
      }
      const tEl = document.getElementById('homeVisTotal');
      const dEl = document.getElementById('homeVisToday');
      const oEl = document.getElementById('homeVisOnline');
      const dmEl = document.getElementById('homeVisDateMobile');
      const ddEl = document.getElementById('homeVisDateDesktop');
      if (tEl) tEl.textContent = Number(vs.totalVisits || 0).toLocaleString();
      if (dEl) dEl.textContent = Number(vs.todayVisits || 0).toLocaleString();
      if (oEl) oEl.textContent = Number(vs.onlineCount || 0).toLocaleString();
      if (dmEl || ddEl) {
        const dtLabel = formatVisitorTodayThai(vs.todayDate);
        if (dmEl) dmEl.textContent = dtLabel;
        if (ddEl) ddEl.textContent = '· ' + dtLabel;
      }
    }

    async function pingVisitor(isInitial) {
      const uid = getOrCreateVisitorId();
      const todayKey = getBangkokDateLocal();
      let shouldCount = false;
      if (isInitial) {
        try {
          const prevDate = sessionStorage.getItem(VISIT_COUNTED_KEY) || '';
          shouldCount = prevDate !== todayKey;
        } catch (_e) {
          shouldCount = true;
        }
      }
      try {
        const res = await apiCall('track_visitor', { visitorId: uid, countVisit: shouldCount });
        if (res && res.visitorStats) {
          state.visitorStats = Object.assign({}, state.visitorStats, res.visitorStats);
          updateVisitorDom();
        }
        if (shouldCount && todayKey) {
          try { sessionStorage.setItem(VISIT_COUNTED_KEY, todayKey); } catch (_e) {}
        }
      } catch (_err) {
        // ignore transient network errors
      }
    }

    void pingVisitor(true);
    setInterval(function () {
      if (document.visibilityState === 'visible') {
        void pingVisitor(true);
      }
    }, 120000);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') {
        void pingVisitor(true);
      }
    });
  }

  function openForgotPasswordModal(defaultRole, prefillCode) {
    const container = document.getElementById('modalContainer');
    if (!container) return;
    const validRoles = ['school', 'judge', 'manager', 'registrar'];
    const roleVal = validRoles.indexOf(defaultRole) !== -1 ? defaultRole : 'school';
    container.innerHTML =
      '<div class="modal-backdrop" id="forgotPassBackdrop">' +
        '<div class="modal-box" style="max-width:460px;">' +
          '<div class="login-modal-header admin">' +
            '<div class="login-modal-title-wrap">' +
              '<div class="login-modal-icon">🔑</div>' +
              '<div style="min-width:0;">' +
                '<h2 style="margin:0;font-size:17px;font-weight:800;">แจ้งลืมรหัสผ่าน / ขอรีเซ็ตรหัสผ่าน</h2>' +
                '<p style="margin:2px 0 0;font-size:12px;color:rgba(255,255,255,0.9);">ส่งคำขอไปยังกล่องข้อความของผู้ดูแลระบบอย่างปลอดภัย</p>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="login-modal-close" id="btnCloseForgotModal" aria-label="ปิด">✕</button>' +
          '</div>' +
          '<form id="forgotPassForm" class="modal-body stack-sm">' +
            '<div><label class="field-label">ประเภทบัญชีที่ต้องการรีเซ็ต</label>' +
              '<select class="select" id="fpTargetRole">' +
                '<option value="school"' + (roleVal === 'school' ? ' selected' : '') + '>บัญชีโรงเรียน</option>' +
                '<option value="judge"' + (roleVal === 'judge' ? ' selected' : '') + '>บัญชีกรรมการตัดสิน</option>' +
                '<option value="manager"' + (roleVal === 'manager' ? ' selected' : '') + '>บัญชีผู้จัดการแข่งขัน</option>' +
                '<option value="registrar"' + (roleVal === 'registrar' ? ' selected' : '') + '>บัญชีเจ้าหน้าที่ลงทะเบียน</option>' +
              '</select>' +
            '</div>' +
            '<div><label class="field-label">รหัสสถานศึกษา หรือ Username *</label>' +
              '<input type="text" class="input" id="fpAccountCode" required value="' + esc(prefillCode || '') + '" placeholder="ระบุรหัสสถานศึกษา / Username" />' +
            '</div>' +
            '<div><label class="field-label">ชื่อผู้ติดต่อ / ชื่อโรงเรียน *</label>' +
              '<input type="text" class="input" id="fpRequesterName" required placeholder="ระบุชื่อผู้แจ้ง หรือชื่อโรงเรียน" />' +
            '</div>' +
            '<div><label class="field-label">เบอร์โทรศัพท์ติดต่อกลับ</label>' +
              '<input type="tel" class="input" id="fpContactPhone" placeholder="เช่น 08x-xxx-xxxx" />' +
            '</div>' +
            '<div><label class="field-label">รายละเอียดเพิ่มเติม (ถ้ามี)</label>' +
              '<textarea class="textarea" id="fpNote" rows="2" placeholder="ระบุข้อมูลเพิ่มเติมที่ต้องการแจ้งผู้ดูแลระบบ"></textarea>' +
            '</div>' +
            '<div class="row-wrap" style="justify-content:flex-end;margin-top:6px;">' +
              '<button type="button" class="btn btn-outline btn-sm" id="btnCancelForgotModal">ยกเลิก</button>' +
              '<button type="submit" class="btn btn-amber btn-sm" id="btnSubmitForgotModal">📨 ส่งคำขอรีเซ็ตรหัสผ่าน</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>';

    const closeModal = function () {
      container.innerHTML = '';
    };
    document.getElementById('btnCloseForgotModal').onclick = closeModal;
    document.getElementById('btnCancelForgotModal').onclick = closeModal;
    document.getElementById('forgotPassBackdrop').onclick = function (e) {
      if (e.target.id === 'forgotPassBackdrop') closeModal();
    };
    document.getElementById('forgotPassForm').onsubmit = async function (e) {
      e.preventDefault();
      const submitBtn = document.getElementById('btnSubmitForgotModal');
      if (submitBtn) submitBtn.disabled = true;
      try {
        const res = await apiCall('support_chat_send', {
          kind: 'password_reset',
          targetRole: document.getElementById('fpTargetRole').value,
          accountCode: document.getElementById('fpAccountCode').value.trim(),
          requesterName: document.getElementById('fpRequesterName').value.trim(),
          contactPhone: document.getElementById('fpContactPhone').value.trim(),
          note: document.getElementById('fpNote').value.trim(),
          chatToken: getOrCreateSupportChatToken(),
        });
        applySupportChatPayload(res);
        closeModal();
        state.supportChatOpen = true;
        renderSupportChatWidget();
        showToast(res.message || 'ส่งคำขอรีเซ็ตรหัสผ่านเรียบร้อยแล้ว');
      } catch (err) {
        showToast(err.message || 'ไม่สามารถส่งคำขอได้', 'error');
        if (submitBtn) submitBtn.disabled = false;
      }
    };
  }

  async function markSupportChatRead(threadId) {
    try {
      const res = await apiCall('support_chat_read', {
        threadId: threadId || '',
        chatToken: getOrCreateSupportChatToken(),
      });
      applySupportChatPayload(res);
      renderSupportChatWidget({ preserveFocus: true });
    } catch (_err) {}
  }

  async function refreshSupportChat(opts) {
    const options = opts || {};
    try {
      const chatTok = getOrCreateSupportChatToken();
      const resp = await fetch('api.php?action=support_chat_fetch', {
        method: 'GET',
        credentials: 'same-origin',
        headers: chatTok ? { 'X-Chat-Token': chatTok } : {},
      });
      if (!resp.ok) return;
      const data = await resp.json();
      if (!data || !data.ok) return;
      applySupportChatPayload(data);
      if (options.markRead && state.supportChatOpen) {
        if (state.authSession.role === 'admin') {
          const threads = Array.isArray(state.supportThreads) ? state.supportThreads : [];
          const activeId = (state.supportChatActiveThreadId && threads.some(function (t) { return t.id === state.supportChatActiveThreadId; }))
            ? state.supportChatActiveThreadId
            : (threads[0] ? threads[0].id : '');
          if (activeId) state.supportChatActiveThreadId = activeId;
          const activeThr = threads.find(function (t) { return t.id === activeId; });
          if (activeThr && activeThr.unreadByAdmin > 0) {
            void markSupportChatRead(activeThr.id);
          }
        } else if (state.supportChatUnreadUser > 0) {
          void markSupportChatRead('');
        }
      }
      renderSupportChatWidget({ preserveFocus: Boolean(options.preserveFocus) });
    } catch (_err) {}
  }

  function formatSupportTime(isoStr) {
    try {
      return new Date(isoStr).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    } catch (_e) {
      return '';
    }
  }

  function buildSupportMessagesHtml(messages, isAdminView) {
    if (!Array.isArray(messages) || messages.length === 0) {
      return '<div style="margin:auto;text-align:center;color:#94a3b8;padding:18px;font-size:12.5px;">💬 เริ่มต้นสนทนากับผู้ดูแลระบบ<br/>สอบถามปัญหาหรือติดตามคำขอรีเซ็ตรหัสผ่านได้ที่นี่</div>';
    }
    return messages.map(function (msg) {
      const isSelf = isAdminView ? (msg.senderRole === 'admin') : (msg.senderRole !== 'admin');
      const senderLabel = isAdminView ? esc(msg.senderName) : (isSelf ? esc(msg.senderName) : 'ผู้ดูแลระบบ');
      return '<div class="support-chat-msg-wrap ' + (isSelf ? 'self' : '') + '">' +
        '<div style="font-size:10px;color:#94a3b8;margin-bottom:2px;">' + senderLabel + ' • ' + esc(formatSupportTime(msg.createdAt)) + '</div>' +
        '<div class="support-chat-msg-bubble">' + esc(msg.text) + '</div>' +
      '</div>';
    }).join('');
  }

  function renderSupportChatWidget(opts) {
    const options = opts || {};
    const root = document.getElementById('supportChatRoot');
    if (!root) return;
    const isAdmin = state.authSession && state.authSession.role === 'admin';
    const unread = isAdmin ? Number(state.supportChatUnreadAdmin || 0) : Number(state.supportChatUnreadUser || 0);

    if (!state.supportChatOpen) {
      root.innerHTML =
        '<button type="button" class="support-chat-fab" id="btnOpenSupportChat">' +
          '<span>💬</span>' +
          '<span>' + (isAdmin ? 'กล่องข้อความช่วยเหลือ' : 'ติดต่อผู้ดูแลระบบ') + '</span>' +
          (unread > 0 ? '<span class="support-chat-badge">' + unread + '</span>' : '') +
        '</button>';
      document.getElementById('btnOpenSupportChat').onclick = function () {
        state.supportChatOpen = true;
        renderSupportChatWidget();
        void refreshSupportChat({ markRead: true });
      };
      return;
    }

    const activeThreads = Array.isArray(state.supportThreads) ? state.supportThreads : [];
    const activeThread = isAdmin
      ? (activeThreads.find(function (t) { return t.id === state.supportChatActiveThreadId; }) || activeThreads[0] || null)
      : (state.supportThread || null);
    if (isAdmin && activeThread && activeThread.id !== state.supportChatActiveThreadId) {
      state.supportChatActiveThreadId = activeThread.id;
    }

    // Preserve active typing input if drawer is already mounted with the same mode
    const existingDrawer = document.getElementById('supportChatDrawer');
    const draftEl = document.getElementById('supportChatDraftInput');
    if (options.preserveFocus && existingDrawer && draftEl && document.activeElement === draftEl) {
      const msgListEl = document.getElementById('supportChatMessagesList');
      if (msgListEl) {
        const msgs = activeThread ? (activeThread.messages || []) : [];
        msgListEl.innerHTML = buildSupportMessagesHtml(msgs, isAdmin);
        msgListEl.scrollTop = msgListEl.scrollHeight;
      }
      const subEl = document.getElementById('supportChatHeaderSub');
      if (subEl && isAdmin) {
        subEl.textContent = 'ทั้งหมด ' + activeThreads.length + ' ห้องสนทนา • ยังไม่อ่าน ' + state.supportChatUnreadAdmin + ' ข้อความ';
      }
      return;
    }

    const jumpSubMap = { school: 'schools', judge: 'judges', manager: 'managers', registrar: 'registrars' };
    const jumpNameMap = { school: 'บัญชีโรงเรียน', judge: 'บัญชีกรรมการ', manager: 'ผู้จัดการแข่งขัน', registrar: 'จนท.ลงทะเบียน' };

    const bodyHtml = isAdmin
      ? '<div class="support-chat-inbox">' +
          '<div class="support-chat-threads">' +
            (activeThreads.length === 0
              ? '<div style="padding:18px;text-align:center;font-size:12px;color:#94a3b8;">ยังไม่มีข้อความติดต่อ</div>'
              : activeThreads.map(function (thr) {
                  const isAct = activeThread && thr.id === activeThread.id;
                  return '<button type="button" class="support-chat-thread-item ' + (isAct ? 'active' : '') + '" data-thr-id="' + esc(thr.id) + '">' +
                    '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">' +
                      '<strong style="font-size:12.5px;color:#1e293b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(thr.senderName) + '</strong>' +
                      (thr.unreadByAdmin > 0 ? '<span class="support-chat-badge" style="min-width:18px;height:18px;font-size:10px;">' + thr.unreadByAdmin + '</span>' : '') +
                    '</div>' +
                    (thr.kind === 'password_reset' ? '<div style="margin-top:3px;"><span class="badge badge-rose" style="font-size:10px;padding:1px 6px;">คำขอรีเซ็ตรหัสผ่าน</span></div>' : '') +
                    '<div style="font-size:11px;color:#64748b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:2px;">' + esc(thr.senderMeta || '') + '</div>' +
                  '</button>';
                }).join('')) +
          '</div>' +
          (!activeThread
            ? '<div class="support-chat-pane" style="align-items:center;justify-content:center;color:#94a3b8;font-size:12.5px;padding:20px;text-align:center;">เลือกห้องสนทนาทางซ้ายเพื่อดูข้อความและตอบกลับ</div>'
            : '<div class="support-chat-pane">' +
                '<div style="padding:10px 12px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;gap:8px;background:#f8fafc;">' +
                  '<div style="min-width:0;">' +
                    '<div style="font-size:12.5px;font-weight:800;color:#1e293b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(activeThread.senderName) + '</div>' +
                    '<div style="font-size:11px;color:#64748b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(activeThread.senderMeta || activeThread.senderRole) + '</div>' +
                  '</div>' +
                  '<div class="row-wrap">' +
                    (activeThread.kind === 'password_reset' && activeThread.targetRole
                      ? '<button type="button" class="btn btn-amber btn-xs" id="btnChatJumpAccountReset">🔑 ไปรีเซ็ต' + esc(jumpNameMap[activeThread.targetRole] || 'บัญชี') + '</button>'
                      : '') +
                    '<button type="button" class="btn btn-rose btn-xs" id="btnChatDeleteThread" title="ลบห้องสนทนา">🗑</button>' +
                  '</div>' +
                '</div>' +
                '<div class="support-chat-messages" id="supportChatMessagesList">' + buildSupportMessagesHtml(activeThread.messages || [], true) + '</div>' +
                '<form class="support-chat-form" id="supportChatReplyForm">' +
                  '<input type="text" class="input" id="supportChatDraftInput" value="' + esc(state.supportChatDraft || '') + '" placeholder="พิมพ์ข้อความตอบกลับผู้ติดต่อ..." style="flex:1;padding:7px 11px;font-size:12.5px;" />' +
                  '<button type="submit" class="btn btn-primary btn-xs">ส่ง</button>' +
                '</form>' +
              '</div>') +
        '</div>'
      : '<div class="support-chat-pane">' +
          (state.authSession.role === 'guest' && (!activeThread || !activeThread.messages || activeThread.messages.length === 0)
            ? '<div style="padding:8px 12px;background:#f8fafc;border-bottom:1px solid #e2e8f0;display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
                '<input type="text" class="input" id="supportChatGuestNameInp" value="' + esc(state.supportChatGuestName || '') + '" placeholder="ชื่อผู้ติดต่อ / โรงเรียน" style="padding:6px 9px;font-size:12px;" />' +
                '<input type="tel" class="input" id="supportChatGuestPhoneInp" value="' + esc(state.supportChatGuestPhone || '') + '" placeholder="เบอร์โทรติดต่อกลับ" style="padding:6px 9px;font-size:12px;" />' +
              '</div>'
            : '') +
          '<div class="support-chat-messages" id="supportChatMessagesList">' + buildSupportMessagesHtml(activeThread ? activeThread.messages : [], false) + '</div>' +
          '<form class="support-chat-form" id="supportChatReplyForm">' +
            '<input type="text" class="input" id="supportChatDraftInput" value="' + esc(state.supportChatDraft || '') + '" placeholder="พิมพ์ข้อความถึงผู้ดูแลระบบ..." style="flex:1;padding:7px 11px;font-size:12.5px;" />' +
            '<button type="submit" class="btn btn-primary btn-xs">ส่ง</button>' +
          '</form>' +
        '</div>';

    root.innerHTML =
      '<div class="support-chat-drawer ' + (isAdmin ? 'admin-mode' : '') + '" id="supportChatDrawer">' +
        '<div class="support-chat-head">' +
          '<div style="min-width:0;">' +
            '<div style="font-size:14px;font-weight:800;">' + (isAdmin ? '💬 กล่องข้อความ & คำขอรีเซ็ตรหัสผ่าน' : '💬 ติดต่อสอบถามผู้ดูแลระบบ') + '</div>' +
            '<div id="supportChatHeaderSub" style="font-size:11px;color:rgba(255,255,255,0.88);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' +
              (isAdmin
                ? ('ทั้งหมด ' + activeThreads.length + ' ห้องสนทนา • ยังไม่อ่าน ' + state.supportChatUnreadAdmin + ' ข้อความ')
                : (state.authSession.role === 'guest' ? 'สอบถามปัญหาการใช้งานหรือติดตามคำขอรีเซ็ตรหัสผ่าน' : ('เข้าสู่ระบบในนาม ' + esc(state.authSession.displayName)))) +
            '</div>' +
          '</div>' +
          '<button type="button" class="login-modal-close" id="btnCloseSupportChat" aria-label="ปิดหน้าต่างแชท">✕</button>' +
        '</div>' +
        bodyHtml +
      '</div>';

    const msgBox = document.getElementById('supportChatMessagesList');
    if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;

    document.getElementById('btnCloseSupportChat').onclick = function () {
      state.supportChatOpen = false;
      renderSupportChatWidget();
    };

    root.querySelectorAll('.support-chat-thread-item').forEach(function (btn) {
      btn.onclick = function () {
        const tid = btn.dataset.thrId || '';
        state.supportChatActiveThreadId = tid;
        const found = activeThreads.find(function (t) { return t.id === tid; });
        renderSupportChatWidget();
        if (found && found.unreadByAdmin > 0) {
          void markSupportChatRead(tid);
        }
      };
    });

    if (document.getElementById('btnChatJumpAccountReset') && activeThread) {
      document.getElementById('btnChatJumpAccountReset').onclick = function () {
        state.activeMenu = 'admin-manage';
        state.adminMenuExpanded = true;
        state.activeAdminSubmenu = jumpSubMap[activeThread.targetRole] || 'schools';
        state.supportChatOpen = false;
        renderAll();
      };
    }

    if (document.getElementById('btnChatDeleteThread') && activeThread) {
      document.getElementById('btnChatDeleteThread').onclick = function () {
        openConfirmModal(
          'ยืนยันลบห้องสนทนา',
          'ต้องการลบประวัติข้อความของ "' + activeThread.senderName + '" ออกจากระบบใช่หรือไม่?',
          async function () {
            try {
              const res = await apiCall('support_chat_delete', { threadId: activeThread.id });
              applySupportChatPayload(res);
              state.supportChatActiveThreadId = '';
              showToast(res.message || 'ลบห้องสนทนาเรียบร้อยแล้ว');
              renderSupportChatWidget();
            } catch (err) {
              showToast(err.message || 'ไม่สามารถลบห้องสนทนาได้', 'error');
            }
          },
          'ลบห้องสนทนา'
        );
      };
    }

    if (document.getElementById('supportChatGuestNameInp')) {
      document.getElementById('supportChatGuestNameInp').oninput = function (e) {
        state.supportChatGuestName = e.target.value;
      };
    }
    if (document.getElementById('supportChatGuestPhoneInp')) {
      document.getElementById('supportChatGuestPhoneInp').oninput = function (e) {
        state.supportChatGuestPhone = e.target.value;
      };
    }

    const replyInp = document.getElementById('supportChatDraftInput');
    if (replyInp) {
      replyInp.oninput = function (e) {
        state.supportChatDraft = e.target.value;
      };
    }

    const replyForm = document.getElementById('supportChatReplyForm');
    if (replyForm) {
      replyForm.onsubmit = async function (e) {
        e.preventDefault();
        const text = String(state.supportChatDraft || (replyInp ? replyInp.value : '') || '').trim();
        if (!text || state.supportChatSending) return;
        state.supportChatSending = true;
        try {
          const res = await apiCall('support_chat_send', isAdmin
            ? { threadId: activeThread ? activeThread.id : '', text: text }
            : {
                kind: 'general',
                text: text,
                guestName: String(state.supportChatGuestName || '').trim(),
                contactPhone: String(state.supportChatGuestPhone || '').trim(),
                chatToken: getOrCreateSupportChatToken(),
              });
          applySupportChatPayload(res);
          state.supportChatDraft = '';
          renderSupportChatWidget();
          const nextInp = document.getElementById('supportChatDraftInput');
          if (nextInp) nextInp.focus();
        } catch (err) {
          showToast(err.message || 'ส่งข้อความไม่สำเร็จ', 'error');
        } finally {
          state.supportChatSending = false;
        }
      };
    }
  }

  initBrowserSessionGuard();
  updateCountdown();
  setInterval(updateCountdown, 60000);
  renderAll();
  if (state.authSession && state.authSession.role === 'guest' && hasExistingSupportChatToken()) {
    void refreshSupportChat({ markRead: false });
  }
  initVisitorTracking();

  try {
    const bootParams = new URLSearchParams(window.location.search);
    const scannedJudgeQr = (bootParams.get('judgeQr') || '').trim();
    if (scannedJudgeQr) {
      bootParams.delete('judgeQr');
      const nextSearch = bootParams.toString();
      const cleanUrl = window.location.pathname + (nextSearch ? '?' + nextSearch : '') + (window.location.hash || '');
      window.history.replaceState({}, document.title, cleanUrl);
      openJudgeQrLoginModal(scannedJudgeQr);
    }
  } catch (_err) {}
})();
