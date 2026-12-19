import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';
import { handleFirestoreError, OperationType } from '../firestoreErrors';

export const BOOTSTRAP_ADMIN_EMAIL = 'jiad_1983@hotmail.com';
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const SAFE_POSTAL_REGEX = /^(|[0-9]{5})$/;

export type FirebaseUserRole = 'pending' | 'school' | 'judge' | 'manager' | 'registrar' | 'admin';

export interface FirebaseUserProfile {
  uid: string;
  displayName: string;
  role: FirebaseUserRole;
  linkedSchoolId: string;
  linkedJudgeId: string;
}

export interface CloudSyncSnapshotInput {
  registrationOpen: boolean;
  newsTicker?: unknown;
  announcementBoard?: unknown;
  certNumberConfig?: unknown;
  menuPermissions?: Record<string, any>;
  backgrounds?: Record<string, any>;
  documents?: Record<string, any>;
  schedules?: Record<string, any>;
  customCriteriaByComp?: Record<string, any>;
  evalMeta?: Record<string, any>;
  competitionOrders?: Record<string, any>;
  visitorStats?: unknown;
  schools: Array<Record<string, any>>;
  judges: Array<Record<string, any>>;
  registrations: Array<Record<string, any>>;
  scores: Record<string, Record<string, number>>;
  scoreCriteriaDetails?: Record<string, Record<string, Record<string, number>>>;
  roundScores?: Record<string, { qualifying?: Record<string, number>; final?: Record<string, number> }>;
  roundScoreCriteriaDetails?: Record<string, Record<string, any>>;
  checkIns: Record<string, Record<string, any>>;
  trophyCheckIns: Record<string, Record<string, any>>;
}

function sanitizeDocId(raw: unknown, fallbackPrefix = 'item'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  if (cleaned && SAFE_ID_REGEX.test(cleaned)) {
    return cleaned.slice(0, 128);
  }
  return `${fallbackPrefix}_${Date.now()}`;
}

function clipStr(raw: unknown, maxLen: number): string {
  return String(raw ?? '').trim().slice(0, maxLen);
}

function sanitizePostal(raw: unknown): string {
  const val = clipStr(raw, 10);
  return SAFE_POSTAL_REGEX.test(val) ? val : '';
}

function sanitizePlainMap(obj: unknown): Record<string, unknown> {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return {};
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (v === undefined) continue;
    if (Array.isArray(v)) {
      out[k] = v.filter((item) => item !== undefined);
    } else if (v && typeof v === 'object') {
      out[k] = sanitizePlainMap(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function subscribeFirebaseAuth(
  cb: (state: { ready: boolean; user: User | null }) => void
): Unsubscribe {
  return onAuthStateChanged(auth, (user) => {
    cb({ ready: true, user });
  });
}

export async function signInWithGooglePopup(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  await ensureSignedInUserProfile(cred.user);
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export function isFirebaseBootstrapAdmin(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      String(user.email || '').toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()
  );
}

export async function ensureSignedInUserProfile(user: User): Promise<FirebaseUserProfile> {
  const uid = sanitizeDocId(user.uid, 'user');
  const userPath = `users/${uid}`;
  const isBootstrapAdmin = isFirebaseBootstrapAdmin(user);

  let existingProfile: FirebaseUserProfile | null = null;
  let existingData: Record<string, any> | null = null;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      existingData = snap.data();
      existingProfile = {
        uid,
        displayName: clipStr(existingData.displayName || user.displayName || 'ผู้ใช้งาน', 120),
        role: (existingData.role as FirebaseUserRole) || 'pending',
        linkedSchoolId: clipStr(existingData.linkedSchoolId || '', 128),
        linkedJudgeId: clipStr(existingData.linkedJudgeId || '', 128),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (isBootstrapAdmin) {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', uid));
      if (!adminSnap.exists()) {
        await setDoc(doc(db, 'admins', uid), {
          uid,
          email: clipStr(user.email || BOOTSTRAP_ADMIN_EMAIL, 160),
          displayName: clipStr(user.displayName || 'ผู้ดูแลระบบ', 120) || 'ผู้ดูแลระบบ',
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `admins/${uid}`);
    }
  }

  if (!existingProfile) {
    const role: FirebaseUserRole = isBootstrapAdmin ? 'admin' : 'pending';
    const displayName = clipStr(user.displayName || user.email || 'ผู้ใช้งาน', 120) || 'ผู้ใช้งาน';
    try {
      await setDoc(doc(db, 'users', uid), {
        uid,
        displayName,
        role,
        linkedSchoolId: '',
        linkedJudgeId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }

    const privatePath = `users/${uid}/private/info`;
    try {
      await setDoc(doc(db, 'users', uid, 'private', 'info'), {
        ownerUid: uid,
        email: clipStr(user.email || '', 160),
        phone: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, privatePath);
    }

    return {
      uid,
      displayName,
      role,
      linkedSchoolId: '',
      linkedJudgeId: '',
    };
  }

  if (isBootstrapAdmin && existingProfile.role !== 'admin') {
    try {
      await setDoc(
        doc(db, 'users', uid),
        {
          uid,
          displayName: existingProfile.displayName,
          role: 'admin',
          linkedSchoolId: existingProfile.linkedSchoolId,
          linkedJudgeId: existingProfile.linkedJudgeId,
          createdAt: existingData?.createdAt || serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: false }
      );
      existingProfile.role = 'admin';
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }

  return existingProfile;
}

export async function fetchPublicSnapshotFromFirestore(): Promise<Record<string, any>> {
  const keys = ['settings', 'schedules', 'announcements', 'documents', 'criteria', 'competition_orders'];
  const result: Record<string, any> = {};
  for (const k of keys) {
    const docPath = `public_state/${k}`;
    try {
      const snap = await getDoc(doc(db, 'public_state', k));
      if (snap.exists()) {
        result[k] = snap.data()?.payload || {};
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, docPath);
    }
  }
  return result;
}

async function commitBatchedOps(
  ops: Array<(batch: ReturnType<typeof writeBatch>) => void>,
  opType: OperationType,
  pathDesc: string
): Promise<number> {
  let committed = 0;
  for (let i = 0; i < ops.length; i += 350) {
    const chunk = ops.slice(i, i + 350);
    const batch = writeBatch(db);
    chunk.forEach((fn) => fn(batch));
    try {
      await batch.commit();
      committed += chunk.length;
    } catch (error) {
      handleFirestoreError(error, opType, pathDesc);
    }
  }
  return committed;
}

export async function syncStateToFirestore(
  user: User,
  snapshot: CloudSyncSnapshotInput
): Promise<{ syncedDocs: number }> {
  if (!user.emailVerified) {
    throw new Error('บัญชี Google ยังไม่ได้ยืนยันอีเมล');
  }
  const uid = sanitizeDocId(user.uid, 'admin');
  await ensureSignedInUserProfile(user);

  const publicDocs: Array<{ key: string; payload: Record<string, unknown> }> = [
    {
      key: 'settings',
      payload: sanitizePlainMap({
        registrationOpen: Boolean(snapshot.registrationOpen),
        newsTicker: snapshot.newsTicker || {},
        certNumberConfig: snapshot.certNumberConfig || {},
        menuPermissions: snapshot.menuPermissions || {},
        backgrounds: snapshot.backgrounds || {},
      }),
    },
    { key: 'schedules', payload: sanitizePlainMap(snapshot.schedules || {}) },
    { key: 'announcements', payload: sanitizePlainMap(snapshot.announcementBoard || {}) },
    { key: 'documents', payload: sanitizePlainMap(snapshot.documents || {}) },
    { key: 'criteria', payload: sanitizePlainMap(snapshot.customCriteriaByComp || {}) },
    {
      key: 'competition_orders',
      payload: sanitizePlainMap({
        competitionOrders: snapshot.competitionOrders || {},
        evalMeta: snapshot.evalMeta || {},
      }),
    },
    { key: 'visitor_stats', payload: sanitizePlainMap(snapshot.visitorStats || {}) },
  ];

  // Check existing docs lightly to preserve createdAt timestamps where already stored
  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

  for (const pd of publicDocs) {
    const ref = doc(db, 'public_state', pd.key);
    let existingCreatedAt: unknown = null;
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) existingCreatedAt = snap.data()?.createdAt || null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `public_state/${pd.key}`);
    }
    ops.push((batch) => {
      batch.set(ref, {
        docKey: pd.key,
        payload: pd.payload,
        updatedByUid: uid,
        createdAt: existingCreatedAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  }

  const existingSchoolCreatedAt = new Map<string, unknown>();
  try {
    const existingSchools = await getDocs(query(collection(db, 'schools'), limit(500)));
    existingSchools.forEach((d) => existingSchoolCreatedAt.set(d.id, d.data()?.createdAt || null));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'schools');
  }

  for (const sch of snapshot.schools || []) {
    const schoolId = sanitizeDocId(sch.id, 'sch');
    const ref = doc(db, 'schools', schoolId);
    const createdAtVal = existingSchoolCreatedAt.get(schoolId) || serverTimestamp();
    ops.push((batch) => {
      batch.set(ref, {
        id: schoolId,
        schoolCode: clipStr(sch.schoolCode || schoolId, 40) || schoolId,
        name: clipStr(sch.name || 'สถานศึกษา', 200) || 'สถานศึกษา',
        director: clipStr(sch.director || '', 150),
        phone: clipStr(sch.phone || '', 40),
        subdistrict: clipStr(sch.subdistrict || '', 100),
        district: clipStr(sch.district || '', 100),
        province: clipStr(sch.province || '', 100),
        postalCode: sanitizePostal(sch.postalCode),
        ownerUid: uid,
        createdAt: createdAtVal,
        updatedAt: serverTimestamp(),
      });
    });
  }

  const existingJudgeCreatedAt = new Map<string, unknown>();
  try {
    const existingJudges = await getDocs(query(collection(db, 'judges'), limit(500)));
    existingJudges.forEach((d) => existingJudgeCreatedAt.set(d.id, d.data()?.createdAt || null));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'judges');
  }

  for (const jd of snapshot.judges || []) {
    const judgeId = sanitizeDocId(jd.id, 'jdg');
    const ref = doc(db, 'judges', judgeId);
    const createdAtVal = existingJudgeCreatedAt.get(judgeId) || serverTimestamp();
    ops.push((batch) => {
      batch.set(ref, {
        id: judgeId,
        username: clipStr(jd.username || judgeId, 80) || judgeId,
        name: clipStr(jd.name || 'กรรมการ', 150) || 'กรรมการ',
        phone: clipStr(jd.phone || '', 40),
        position: clipStr(jd.position || 'กรรมการตัดสิน', 120) || 'กรรมการตัดสิน',
        competitionId: sanitizeDocId(jd.competitionId || 'comp-1', 'comp').slice(0, 40),
        level: clipStr(jd.level || 'ประถมศึกษาตอนปลาย (ป.4-ป.6)', 120) || 'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
        schoolId: clipStr(jd.schoolId || '', 128),
        photoUrl: clipStr(jd.photoUrl || '', 500),
        ownerUid: uid,
        createdAt: createdAtVal,
        updatedAt: serverTimestamp(),
      });
    });
  }

  const existingRegCreatedAt = new Map<string, unknown>();
  try {
    const existingRegs = await getDocs(query(collection(db, 'registrations'), limit(1000)));
    existingRegs.forEach((d) => existingRegCreatedAt.set(d.id, d.data()?.createdAt || null));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'registrations');
  }

  const existingCheckinCreatedAt = new Map<string, unknown>();
  try {
    const existingCheckins = await getDocs(query(collection(db, 'checkins'), limit(1000)));
    existingCheckins.forEach((d) => existingCheckinCreatedAt.set(d.id, d.data()?.createdAt || null));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'checkins');
  }

  // Push schools first so exists(/schools/$(schoolId)) succeeds cleanly if registrations execute after
  const preSchoolRegCount = await commitBatchedOps(ops, OperationType.WRITE, 'public_state,schools,judges');
  const regAndScoreOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

  for (const reg of snapshot.registrations || []) {
    const regId = sanitizeDocId(reg.id, 'reg');
    const schoolId = sanitizeDocId(reg.schoolId, 'sch');
    const compId = sanitizeDocId(reg.competitionId, 'comp').slice(0, 40);
    const students = (Array.isArray(reg.students) ? reg.students : [])
      .slice(0, 10)
      .map((st: any) => ({
        name: clipStr(st?.name || 'ผู้เข้าแข่งขัน', 150) || 'ผู้เข้าแข่งขัน',
        photoUrl: clipStr(st?.photoUrl || '', 500),
      }));
    if (students.length === 0) {
      students.push({ name: 'ผู้เข้าแข่งขัน', photoUrl: '' });
    }
    const coaches = (Array.isArray(reg.coaches) ? reg.coaches : [])
      .slice(0, 5)
      .map((co: any) =>
        typeof co === 'string'
          ? { name: clipStr(co, 150) || 'ครูผู้ฝึกสอน', photoUrl: '' }
          : {
              name: clipStr(co?.name || 'ครูผู้ฝึกสอน', 150) || 'ครูผู้ฝึกสอน',
              photoUrl: clipStr(co?.photoUrl || '', 500),
            }
      );
    if (coaches.length === 0) {
      coaches.push({ name: 'ครูผู้ฝึกสอน', photoUrl: '' });
    }

    const regRef = doc(db, 'registrations', regId);
    const createdAtVal = existingRegCreatedAt.get(regId) || serverTimestamp();
    regAndScoreOps.push((batch) => {
      batch.set(regRef, {
        id: regId,
        schoolId,
        ownerUid: uid,
        competitionId: compId,
        level: clipStr(reg.level || 'ประถมศึกษาตอนปลาย (ป.4-ป.6)', 120),
        students,
        coaches,
        qualifyingSong: clipStr(reg.qualifyingSong || '', 200),
        finalSong: clipStr(reg.finalSong || '', 200),
        createdAt: createdAtVal,
        updatedAt: serverTimestamp(),
      });
    });

    const compCheck = snapshot.checkIns?.[reg.id];
    const trophyCheck = snapshot.trophyCheckIns?.[reg.id];
    if (compCheck || trophyCheck) {
      const checkRef = doc(db, 'checkins', regId);
      const checkinCreatedAtVal = existingCheckinCreatedAt.get(regId) || serverTimestamp();
      const trophyStatus =
        trophyCheck?.status === 'received'
          ? 'received'
          : trophyCheck?.checkedIn
          ? 'registered'
          : 'none';
      regAndScoreOps.push((batch) => {
        batch.set(checkRef, {
          registrationId: regId,
          schoolId,
          ownerUid: uid,
          compCheckedIn: Boolean(compCheck?.checkedIn),
          compCheckedInAt: clipStr(compCheck?.checkedInAt || '', 64),
          trophyStatus,
          trophyRecipient: clipStr(trophyCheck?.recipientName || '', 120),
          trophyNote: clipStr(trophyCheck?.note || '', 250),
          updatedByUid: uid,
          createdAt: checkinCreatedAtVal,
          updatedAt: serverTimestamp(),
        });
      });
    }
  }

  const committedRegs = await commitBatchedOps(regAndScoreOps, OperationType.WRITE, 'registrations,checkins');

  const existingScoreCreatedAt = new Map<string, unknown>();
  try {
    const existingScores = await getDocs(query(collection(db, 'scores'), limit(2000)));
    existingScores.forEach((d) => existingScoreCreatedAt.set(d.id, d.data()?.createdAt || null));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'scores');
  }

  const regById = new Map((snapshot.registrations || []).map((r) => [String(r.id), r]));
  const scoreOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

  for (const [rawRegId, judgeMap] of Object.entries(snapshot.scores || {})) {
    const reg = regById.get(rawRegId);
    if (!reg || !judgeMap || typeof judgeMap !== 'object') continue;
    const regId = sanitizeDocId(rawRegId, 'reg');
    const compId = sanitizeDocId(reg.competitionId, 'comp').slice(0, 40);
    const metaKey = `${reg.competitionId}__${reg.level}`;
    const evalLocked = Boolean(snapshot.evalMeta?.[metaKey]?.approved);

    for (const [rawJudgeId, rawVal] of Object.entries(judgeMap)) {
      const scoreVal = Number(rawVal);
      if (!Number.isFinite(scoreVal) || scoreVal < 0 || scoreVal > 100) continue;
      const judgeId = sanitizeDocId(rawJudgeId, 'jdg');
      const scoreId = sanitizeDocId(`${regId}__${judgeId}__single`, 'scr');
      const details = sanitizePlainMap(snapshot.scoreCriteriaDetails?.[rawRegId]?.[rawJudgeId] || {});
      const scoreRef = doc(db, 'scores', scoreId);
      const scoreCreatedAtVal = existingScoreCreatedAt.get(scoreId) || serverTimestamp();
      scoreOps.push((batch) => {
        batch.set(scoreRef, {
          id: scoreId,
          registrationId: regId,
          competitionId: compId,
          level: clipStr(reg.level || '', 120) || 'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
          judgeId,
          judgeUid: uid,
          round: 'single',
          totalScore: scoreVal,
          criteriaDetails: details,
          evalLocked,
          createdAt: scoreCreatedAtVal,
          updatedAt: serverTimestamp(),
        });
      });
    }
  }

  for (const [rawRegId, roundMap] of Object.entries(snapshot.roundScores || {})) {
    const reg = regById.get(rawRegId);
    if (!reg || !roundMap || typeof roundMap !== 'object') continue;
    const regId = sanitizeDocId(rawRegId, 'reg');
    const compId = sanitizeDocId(reg.competitionId, 'comp').slice(0, 40);
    const metaKey = `${reg.competitionId}__${reg.level}`;
    const evalLocked = Boolean(snapshot.evalMeta?.[metaKey]?.approved);

    for (const roundKey of ['qualifying', 'final'] as const) {
      const judgeMap = roundMap[roundKey];
      if (!judgeMap || typeof judgeMap !== 'object') continue;
      for (const [rawJudgeId, rawVal] of Object.entries(judgeMap)) {
        const scoreVal = Number(rawVal);
        if (!Number.isFinite(scoreVal) || scoreVal < 0 || scoreVal > 100) continue;
        const judgeId = sanitizeDocId(rawJudgeId, 'jdg');
        const scoreId = sanitizeDocId(`${regId}__${judgeId}__${roundKey}`, 'scr');
        const details = sanitizePlainMap(
          (snapshot.roundScoreCriteriaDetails?.[rawRegId] as any)?.[roundKey]?.[rawJudgeId] || {}
        );
        const scoreRef = doc(db, 'scores', scoreId);
        const scoreCreatedAtVal = existingScoreCreatedAt.get(scoreId) || serverTimestamp();
        scoreOps.push((batch) => {
          batch.set(scoreRef, {
            id: scoreId,
            registrationId: regId,
            competitionId: compId,
            level: clipStr(reg.level || '', 120) || 'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
            judgeId,
            judgeUid: uid,
            round: roundKey,
            totalScore: scoreVal,
            criteriaDetails: details,
            evalLocked,
            createdAt: scoreCreatedAtVal,
            updatedAt: serverTimestamp(),
          });
        });
      }
    }
  }

  const committedScores = await commitBatchedOps(scoreOps, OperationType.WRITE, 'scores');
  return { syncedDocs: preSchoolRegCount + committedRegs + committedScores };
}

export async function pullCloudRestoreBundleFromFirestore(user: User): Promise<Record<string, any>> {
  if (!user.emailVerified) {
    throw new Error('กรุณายืนยันอีเมลในบัญชี Google ก่อน');
  }
  const publicData = await fetchPublicSnapshotFromFirestore();

  let schools: any[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'schools'), limit(500)));
    schools = snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'schools');
  }

  let judges: any[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'judges'), limit(500)));
    judges = snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'judges');
  }

  let registrations: any[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'registrations'), limit(1000)));
    registrations = snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'registrations');
  }

  const scores: Record<string, Record<string, number>> = {};
  const scoreCriteriaDetails: Record<string, Record<string, Record<string, number>>> = {};
  const roundScores: Record<string, { qualifying?: Record<string, number>; final?: Record<string, number> }> = {};
  const roundScoreCriteriaDetails: Record<string, { qualifying?: Record<string, any>; final?: Record<string, any> }> = {};
  try {
    const snap = await getDocs(query(collection(db, 'scores'), limit(2000)));
    snap.docs.forEach((d) => {
      const data = d.data();
      const regId = String(data.registrationId || '');
      const judgeId = String(data.judgeId || '');
      if (!regId || !judgeId) return;
      if (data.round === 'single') {
        if (!scores[regId]) scores[regId] = {};
        scores[regId][judgeId] = Number(data.totalScore || 0);
        if (data.criteriaDetails && typeof data.criteriaDetails === 'object') {
          if (!scoreCriteriaDetails[regId]) scoreCriteriaDetails[regId] = {};
          scoreCriteriaDetails[regId][judgeId] = data.criteriaDetails;
        }
      } else if (data.round === 'qualifying' || data.round === 'final') {
        const rk: 'qualifying' | 'final' = data.round;
        if (!roundScores[regId]) roundScores[regId] = {};
        if (!roundScores[regId][rk]) roundScores[regId][rk] = {};
        roundScores[regId][rk]![judgeId] = Number(data.totalScore || 0);
        if (data.criteriaDetails && typeof data.criteriaDetails === 'object') {
          if (!roundScoreCriteriaDetails[regId]) roundScoreCriteriaDetails[regId] = {};
          if (!roundScoreCriteriaDetails[regId][rk]) roundScoreCriteriaDetails[regId][rk] = {};
          roundScoreCriteriaDetails[regId][rk]![judgeId] = data.criteriaDetails;
        }
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'scores');
  }

  const checkIns: Record<string, any> = {};
  const trophyCheckIns: Record<string, any> = {};
  try {
    const snap = await getDocs(query(collection(db, 'checkins'), limit(1000)));
    snap.docs.forEach((d) => {
      const data = d.data();
      const regId = String(data.registrationId || d.id);
      if (data.compCheckedIn) {
        checkIns[regId] = {
          checkedIn: true,
          checkedInAt: data.compCheckedInAt || '',
        };
      }
      if (data.trophyStatus === 'registered' || data.trophyStatus === 'received') {
        trophyCheckIns[regId] = {
          status: data.trophyStatus,
          checkedIn: true,
          recipientName: data.trophyRecipient || '',
          note: data.trophyNote || '',
        };
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'checkins');
  }

  const settings = publicData.settings || {};
  const ordersDoc = publicData.competition_orders || {};

  return {
    registrationOpen: typeof settings.registrationOpen === 'boolean' ? settings.registrationOpen : true,
    newsTicker: settings.newsTicker,
    certNumberConfig: settings.certNumberConfig,
    menuPermissions: settings.menuPermissions,
    backgrounds: settings.backgrounds,
    schedules: publicData.schedules,
    announcementBoard: publicData.announcements,
    documents: publicData.documents,
    customCriteriaByComp: publicData.criteria,
    competitionOrders: ordersDoc.competitionOrders,
    evalMeta: ordersDoc.evalMeta,
    schools,
    judges,
    registrations,
    scores,
    scoreCriteriaDetails,
    roundScores,
    roundScoreCriteriaDetails,
    checkIns,
    trophyCheckIns,
  };
}

export function subscribeDharmaClaimsFirestore(
  user: User | null,
  onClaims: (claims: Array<{ registrationId: string; judgeName: string; expiresAtMs: number }>) => void
): Unsubscribe {
  if (!user || !user.emailVerified) {
    return () => {};
  }
  const path = 'dharma_claims';
  const q = query(
    collection(db, path),
    where('competitionId', '==', 'comp-7'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => {
        const data = d.data();
        return {
          registrationId: String(data.registrationId || d.id),
          judgeName: String(data.judgeName || ''),
          expiresAtMs: Number(data.expiresAtMs || 0),
        };
      });
      onClaims(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
