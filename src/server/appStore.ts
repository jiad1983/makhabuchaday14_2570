import crypto from 'crypto';
import express, { type Request, type Response, type Router } from 'express';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { createStoreBackendDriver, type StoreDomainKey } from './sqliteStore.ts';

export const UPLOAD_CATEGORIES = ['students', 'coaches', 'judges', 'backgrounds', 'documents', 'announcements'] as const;
export type UploadCategory = (typeof UPLOAD_CATEGORIES)[number];

export const DOCUMENT_KEYS = ['suthibat', 'sitemap', 'schedule', 'orders', 'invitation', 'manual'] as const;
export type DocumentKey = (typeof DOCUMENT_KEYS)[number];

export interface AppDocumentRecord {
  key: DocumentKey;
  title: string;
  fileUrl: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  updatedAt: string;
  visible: boolean;
  downloadCount?: number;
  previewCount?: number;
}

const EVENT_DATE_TH = 'วันพฤหัสบดีที่ 18 กุมภาพันธ์ พ.ศ. 2570';
const EVENT_TITLE_TH = 'งานสัปดาห์ส่งเสริมวันสำคัญทางพระพุทธศาสนาวันมาฆบูชา ครั้งที่ 14 ประจำปี 2570';
const EVENT_VENUE_TH = 'วัดหนองบัว และโรงเรียนบ้านหนองบัว ตำบลหนองบัว อำเภอศีขรภูมิ จังหวัดสุรินทร์';
const EVENT_SHORT_DATE_TH = '18 กุมภาพันธ์ 2570';
const EVENT_EDITION_DEFAULT = '14';
const EVENT_YEAR_DEFAULT = '2570';
const EVENT_CARD_BADGE_TH = 'วันมาฆบูชา ครั้งที่ 14 ปี 2570';
const EVENT_ORGANIZER_TH = 'คณะกรรมการจัดงานโครงการวันมาฆบูชา ครั้งที่ 14';
const EVENT_COUNTDOWN_DEFAULT = '2027-02-18T08:30:00+07:00';

const LEVELS_STANDARD = [
  'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
  'มัธยมศึกษาตอนต้น (ม.1-ม.3)',
  'มัธยมศึกษาตอนปลาย (ม.4-ม.6)',
];
const LEVELS_UNLIMITED = ['ไม่จำกัดระดับ'];

export interface AppCompetitionDef {
  id: string;
  name: string;
  type: string;
  teamSize: number;
  levels: string[];
  requiresSongs: boolean;
}

export const APP_COMPETITIONS: AppCompetitionDef[] = [
  { id: 'comp-1', name: 'การบรรยายธรรม', type: 'เดี่ยว', teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: 'comp-2', name: 'การเล่านิทานธรรม', type: 'เดี่ยว', teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: 'comp-3', name: 'การร้องเพลงไทยลูกทุ่งส่งเสริมคุณธรรม (ชาย)', type: 'เดี่ยว', teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: true },
  { id: 'comp-4', name: 'การร้องเพลงไทยลูกทุ่งส่งเสริมคุณธรรม (หญิง)', type: 'เดี่ยว', teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: true },
  { id: 'comp-5', name: 'การวาดภาพลายเส้น', type: 'เดี่ยว', teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: 'comp-6', name: 'การเขียนเรียงความแก้กระทู้ธรรม ธรรมศึกษาชั้นตรี', type: 'เดี่ยว', teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: 'comp-7', name: 'ตอบปัญหาธรรมะ', type: 'ทีมละ 2 คน', teamSize: 2, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: 'comp-8', name: 'การกล่าวคำอาราธนาและถวายทานในพุทธศาสนพิธี', type: 'ทีมละ 5 คน', teamSize: 5, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: 'comp-9', name: 'การสวดมนต์หมู่สรรเสริญพระรัตนตรัย  ทำนองสรภัญญะ (หญิงล้วน)', type: 'ทีมละ 5 คน', teamSize: 5, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: 'comp-10', name: 'การจัดโต๊ะหมู่บูชา หมู่ 7', type: 'ทีมละ 10 คน', teamSize: 10, levels: LEVELS_UNLIMITED, requiresSongs: false },
];

export interface CriterionDef {
  key: string;
  label: string;
  max: number;
  maxLabel?: string;
}

export interface StoredAppSchool {
  id: string;
  schoolCode: string;
  passwordHash: string;
  name: string;
  director: string;
  phone: string;
  subdistrict?: string;
  district?: string;
  province?: string;
  postalCode?: string;
}

export interface StoredAppJudge {
  id: string;
  username: string;
  passwordHash: string;
  name: string;
  phone?: string;
  position: string;
  competitionId: string;
  level: string;
  photoUrl: string;
  schoolId?: string;
  qrToken?: string;
  pinHash?: string;
  lastLoginAt?: string;
  lastLoginMethod?: 'password' | 'qr';
  loginCount?: number;
}

export interface StoredAppManager {
  id: string;
  username: string;
  passwordHash: string;
  name: string;
  phone: string;
}

export interface StoredOrganizingCommitteeMember {
  id: string;
  name: string;
  position: string;
  duty: string;
  organization: string;
  phone: string;
  photoUrl: string;
  createdAt: string;
}

export interface StoredAppRegistrar {
  id: string;
  username: string;
  passwordHash: string;
  name: string;
  phone: string;
}

export interface AppScheduleItem {
  venue: string;
  dateLabel: string;
  timeRange: string;
  notes: string;
}

export interface AppStudentMember {
  name: string;
  photoUrl: string;
}

export interface AppCoachMember {
  name: string;
  photoUrl: string;
}

export interface AppRegistration {
  id: string;
  schoolId: string;
  competitionId: string;
  level: string;
  students: AppStudentMember[];
  coaches: AppCoachMember[];
  qualifyingSong: string;
  finalSong: string;
}

export interface AppBackgrounds {
  bannerBgUrl: string;
  cardLogoUrl: string;
  studentCardBgUrl: string;
  coachCardBgUrl: string;
  judgeCardBgUrl: string;
  organizerCardBgUrl: string;
  certBgUrl: string;
}

export interface AppSessionUser {
  role: 'guest' | 'admin' | 'manager' | 'registrar' | 'school' | 'judge';
  userId: string | null;
  displayName: string;
  schoolId: string | null;
  judgeId: string | null;
}

export type SingingRound = 'qualifying' | 'final';

export interface CheckInRecord {
  checkedIn: boolean;
  checkedInAt?: string;
  updatedBy?: string;
}

export interface TrophyCheckInRecord {
  status: 'registered' | 'received';
  checkedIn: boolean;
  checkedInAt?: string;
  receivedAt?: string;
  updatedBy?: string;
  recipientName?: string;
  note?: string;
}

export interface VisitorStatsRecord {
  totalVisits: number;
  todayVisits: number;
  todayDate: string;
  dailyCounts: Record<string, number>;
  updatedAt?: string;
}

export const DRAW_ELIGIBLE_COMPETITION_IDS = [
  'comp-1',
  'comp-2',
  'comp-3',
  'comp-4',
  'comp-8',
  'comp-9',
] as const;

export function isDrawEligibleCompetition(compId: string): boolean {
  return (DRAW_ELIGIBLE_COMPETITION_IDS as readonly string[]).includes(String(compId || '').trim());
}

export interface CompetitionDrawOrderRecord {
  order: string[];
  drawnAt: string;
  drawnByJudgeId: string;
  drawnByName: string;
  drawCount: number;
  round?: 'qualifying' | 'final';
  onlyCheckedIn?: boolean;
}

export function isTwoRoundCompetition(compId: string): boolean {
  return compId === 'comp-3' || compId === 'comp-4';
}

export const LUKTHUNG_SHARED_PANEL_LABEL = 'การร้องเพลงไทยลูกทุ่งส่งเสริมคุณธรรม (ชาย–หญิง)';

export function isSameJudgePanelCompetition(compIdA: string, compIdB: string): boolean {
  const a = String(compIdA || '').trim();
  const b = String(compIdB || '').trim();
  if (!a || !b) return false;
  return a === b || (isTwoRoundCompetition(a) && isTwoRoundCompetition(b));
}

export function normalizeJudgePanelCompetitionId(compId: string): string {
  const clean = String(compId || '').trim();
  return clean === 'comp-4' ? 'comp-3' : clean;
}

export function isChairmanJudgePosition(position?: string): boolean {
  const pos = String(position || '');
  return pos.includes('ประธาน') && !pos.includes('รองประธาน');
}

export const ALLOWED_FINALIST_LIMITS = [5, 7, 10] as const;
export type FinalistLimit = (typeof ALLOWED_FINALIST_LIMITS)[number];

export function normalizeFinalistLimit(raw: unknown): FinalistLimit {
  const n = Number(raw);
  if (n === 5 || n === 7 || n === 10) return n;
  return 10;
}

export interface JudgeScoreConfirmationRecord {
  confirmedAt: string;
  confirmedBy: string;
  scoredCount: number;
  expectedCount: number;
  finalScoredCount?: number;
  finalExpectedCount?: number;
}

export interface EvalMetaRecord {
  status: string;
  approved: boolean;
  approvedAt?: string;
  approvedBy?: string;
  judgeCompleted?: boolean;
  judgeCompletedAt?: string;
  judgeCompletedBy?: string;
  finalistLimit?: FinalistLimit;
  judgeConfirmations?: Record<string, JudgeScoreConfirmationRecord>;
}

export interface AppNewsTicker {
  enabled: boolean;
  text: string;
}

export type AnnouncementMediaType = 'image' | 'video';

export interface AppAnnouncementItem {
  id: string;
  title: string;
  description: string;
  mediaType: AnnouncementMediaType;
  mediaUrl: string;
  visible: boolean;
  createdAt: string;
}

export interface AppAnnouncementBoard {
  enabled: boolean;
  items: AppAnnouncementItem[];
}

export type CertCategoryKey = 'student' | 'coach' | 'director' | 'school' | 'judge' | 'organizer';

export interface AppEventConfig {
  edition: string;
  year: string;
  eventTitle: string;
  eventDateLabel: string;
  eventShortDateLabel: string;
  cardBadgeText: string;
  organizerLabel: string;
  venueLabel: string;
  countdownTarget: string;
}

export interface AppCertNumberConfig {
  prefix: string;
  year: string;
  digits: number;
  codes: Record<CertCategoryKey, string>;
  startSeq: Record<CertCategoryKey, number>;
  overrides: Record<string, string>;
}

export type DharmaChoiceCode = '' | 'A' | 'B' | 'C' | 'D';
export type DharmaChoiceStyle = 'thai' | 'num';

export interface DharmaQuizConfigRecord {
  questionCount: number;
  pointsPerQuestion: number;
  choiceStyle: DharmaChoiceStyle;
  answerKey: DharmaChoiceCode[];
  updatedAt?: string;
  updatedBy?: string;
}

export interface DharmaQuizSheetRecord {
  answers: DharmaChoiceCode[];
  correctCount: number;
  answeredCount: number;
  totalQuestions: number;
  pointsPerQuestion: number;
  score: number;
  gradedByJudgeId: string;
  gradedByActorId?: string;
  gradedByName: string;
  gradedAt: string;
}

export type DharmaClaimMode = 'sheet' | 'scan' | 'manual';

export interface DharmaQuizClaimRecord {
  registrationId: string;
  actorId: string;
  judgeId: string;
  judgeName: string;
  mode: DharmaClaimMode;
  claimedAt: string;
  updatedAt: string;
  expiresAt: number;
}

function normalizeDharmaChoice(raw: unknown): DharmaChoiceCode {
  const s = String(raw || '').trim().toUpperCase();
  if (s === 'A' || s === '1' || s === '๑' || s === 'ก') return 'A';
  if (s === 'B' || s === '2' || s === '๒' || s === 'ข') return 'B';
  if (s === 'C' || s === '3' || s === '๓' || s === 'ค') return 'C';
  if (s === 'D' || s === '4' || s === '๔' || s === 'ง') return 'D';
  return '';
}

function normalizeDharmaQuizConfig(raw: any): DharmaQuizConfigRecord {
  const rawCount = Number(raw?.questionCount);
  const questionCount = Number.isFinite(rawCount) ? Math.min(100, Math.max(1, Math.floor(rawCount))) : 50;
  const defaultPts = Number((100 / questionCount).toFixed(2));
  const rawPts = Number(raw?.pointsPerQuestion);
  const pointsPerQuestion =
    Number.isFinite(rawPts) && rawPts > 0 ? Math.min(100, Number(rawPts.toFixed(2))) : defaultPts;
  const choiceStyle: DharmaChoiceStyle = raw?.choiceStyle === 'num' ? 'num' : 'thai';
  const rawKey = Array.isArray(raw?.answerKey) ? raw.answerKey : [];
  const answerKey: DharmaChoiceCode[] = Array.from({ length: questionCount }, (_, idx) =>
    normalizeDharmaChoice(rawKey[idx])
  );
  return {
    questionCount,
    pointsPerQuestion,
    choiceStyle,
    answerKey,
    updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : undefined,
    updatedBy: typeof raw?.updatedBy === 'string' ? raw.updatedBy : undefined,
  };
}

function gradeDharmaQuizAnswers(
  cfg: DharmaQuizConfigRecord,
  rawAnswers: unknown[]
): {
  answers: DharmaChoiceCode[];
  correctCount: number;
  answeredCount: number;
  score: number;
} {
  const answers: DharmaChoiceCode[] = Array.from({ length: cfg.questionCount }, (_, idx) =>
    normalizeDharmaChoice(rawAnswers[idx])
  );
  let correctCount = 0;
  let answeredCount = 0;
  for (let i = 0; i < cfg.questionCount; i++) {
    const ans = answers[i];
    if (ans) answeredCount += 1;
    const key = cfg.answerKey[i] || '';
    if (ans && key && ans === key) {
      correctCount += 1;
    }
  }
  const score = Math.min(100, Number((correctCount * cfg.pointsPerQuestion).toFixed(2)));
  return { answers, correctCount, answeredCount, score };
}

interface AppStoreState {
  adminCredentials: {
    username: string;
    passwordHash: string;
    displayName: string;
  };
  registrationOpen: boolean;
  newsTicker: AppNewsTicker;
  announcementBoard: AppAnnouncementBoard;
  eventConfig: AppEventConfig;
  certNumberConfig: AppCertNumberConfig;
  menuPermissions: Record<string, boolean>;
  backgrounds: AppBackgrounds;
  documents: Record<DocumentKey, AppDocumentRecord>;
  schools: StoredAppSchool[];
  judges: StoredAppJudge[];
  managers: StoredAppManager[];
  registrars: StoredAppRegistrar[];
  organizingCommittee: StoredOrganizingCommitteeMember[];
  schedules: Record<string, AppScheduleItem>;
  registrations: AppRegistration[];
  scores: Record<string, Record<string, number>>;
  scoreCriteriaDetails: Record<string, Record<string, Record<string, number>>>;
  roundScores: Record<string, { qualifying?: Record<string, number>; final?: Record<string, number> }>;
  roundScoreCriteriaDetails: Record<
    string,
    {
      qualifying?: Record<string, Record<string, number>>;
      final?: Record<string, Record<string, number>>;
    }
  >;
  checkIns: Record<string, CheckInRecord>;
  trophyCheckIns: Record<string, TrophyCheckInRecord>;
  visitorStats: VisitorStatsRecord;
  evalMeta: Record<string, EvalMetaRecord>;
  absentRegs: Record<string, boolean>;
  recusedJudges: Record<string, Record<string, boolean>>;
  tieBreakNotes: Record<string, string>;
  dharmaQuizConfigs: Record<string, DharmaQuizConfigRecord>;
  dharmaQuizSheets: Record<string, DharmaQuizSheetRecord>;
  competitionOrders: Record<string, CompetitionDrawOrderRecord>;
  customCriteriaByComp: Record<string, CriterionDef[]>;
  supportThreads: SupportChatThread[];
}

type SupportChatSenderRole = 'guest' | 'school' | 'judge' | 'manager' | 'registrar' | 'admin';
type SupportChatAccountRole = 'school' | 'judge' | 'manager' | 'registrar';
type SupportChatKind = 'general' | 'password_reset';

interface SupportChatMessage {
  id: string;
  senderRole: SupportChatSenderRole;
  senderName: string;
  text: string;
  createdAt: string;
}

interface SupportChatThread {
  id: string;
  ownerKey: string;
  senderRole: 'guest' | SupportChatAccountRole;
  senderName: string;
  senderMeta: string;
  kind: SupportChatKind;
  targetRole: SupportChatAccountRole | '';
  accountCode: string;
  contactPhone: string;
  unreadByAdmin: number;
  unreadByUser: number;
  createdAt: string;
  updatedAt: string;
  messages: SupportChatMessage[];
}

function mergeSupportThreads(raw: unknown): SupportChatThread[] {
  if (!Array.isArray(raw)) return [];
  const validSenderRoles = new Set(['guest', 'school', 'judge', 'manager', 'registrar']);
  const validMsgRoles = new Set(['guest', 'school', 'judge', 'manager', 'registrar', 'admin']);
  const validTargetRoles = new Set(['school', 'judge', 'manager', 'registrar']);
  const out: SupportChatThread[] = [];
  const seenIds = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const id = String((item as any).id || '').trim().slice(0, 80);
    const ownerKey = String((item as any).ownerKey || '').trim().slice(0, 120);
    if (!id || !ownerKey || seenIds.has(id)) continue;
    seenIds.add(id);
    const rawSenderRole = String((item as any).senderRole || 'guest').trim();
    const senderRole = (validSenderRoles.has(rawSenderRole) ? rawSenderRole : 'guest') as
      | 'guest'
      | SupportChatAccountRole;
    const rawTargetRole = String((item as any).targetRole || '').trim();
    const targetRole = (validTargetRoles.has(rawTargetRole) ? rawTargetRole : '') as
      | SupportChatAccountRole
      | '';
    const kind: SupportChatKind = (item as any).kind === 'password_reset' ? 'password_reset' : 'general';
    const rawMsgs = Array.isArray((item as any).messages) ? (item as any).messages : [];
    const messages: SupportChatMessage[] = [];
    for (const m of rawMsgs.slice(-100)) {
      if (!m || typeof m !== 'object' || Array.isArray(m)) continue;
      const mText = String((m as any).text || '').trim().slice(0, 600);
      if (!mText) continue;
      const mRoleRaw = String((m as any).senderRole || 'guest').trim();
      const mRole = (validMsgRoles.has(mRoleRaw) ? mRoleRaw : 'guest') as SupportChatSenderRole;
      messages.push({
        id: String((m as any).id || crypto.randomUUID()).trim().slice(0, 80),
        senderRole: mRole,
        senderName: String((m as any).senderName || 'ผู้ใช้งาน').trim().slice(0, 120),
        text: mText,
        createdAt: typeof (m as any).createdAt === 'string' && (m as any).createdAt ? (m as any).createdAt : new Date().toISOString(),
      });
    }
    if (messages.length === 0) continue;
    const createdAt =
      typeof (item as any).createdAt === 'string' && (item as any).createdAt
        ? (item as any).createdAt
        : messages[0].createdAt;
    const updatedAt =
      typeof (item as any).updatedAt === 'string' && (item as any).updatedAt
        ? (item as any).updatedAt
        : messages[messages.length - 1].createdAt;
    out.push({
      id,
      ownerKey,
      senderRole,
      senderName: String((item as any).senderName || 'ผู้ใช้งาน').trim().slice(0, 120),
      senderMeta: String((item as any).senderMeta || '').trim().slice(0, 160),
      kind,
      targetRole,
      accountCode: String((item as any).accountCode || '').trim().slice(0, 80),
      contactPhone: String((item as any).contactPhone || '').trim().slice(0, 40),
      unreadByAdmin: Math.max(0, Math.floor(Number((item as any).unreadByAdmin || 0))),
      unreadByUser: Math.max(0, Math.floor(Number((item as any).unreadByUser || 0))),
      createdAt,
      updatedAt,
      messages,
    });
  }
  out.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
  return out.slice(0, 200);
}

function normalizeCompetitionOrdersMap(raw: unknown): Record<string, CompetitionDrawOrderRecord> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, CompetitionDrawOrderRecord> = {};
  Object.entries(raw as Record<string, any>).forEach(([k, val]) => {
    if (!val || typeof val !== 'object' || Array.isArray(val)) return;
    const compId = k.split('__')[0] || '';
    if (!isDrawEligibleCompetition(compId)) return;
    const rawOrder = Array.isArray(val.order) ? val.order : [];
    const seen = new Set<string>();
    const order: string[] = [];
    rawOrder.forEach((rid: unknown) => {
      const s = String(rid || '').trim();
      if (s && !seen.has(s)) {
        seen.add(s);
        order.push(s);
      }
    });
    if (order.length === 0) return;
    const drawCountNum = Number(val.drawCount);
    out[k] = {
      order,
      drawnAt: typeof val.drawnAt === 'string' ? val.drawnAt : new Date().toISOString(),
      drawnByJudgeId: String(val.drawnByJudgeId || ''),
      drawnByName: String(val.drawnByName || ''),
      drawCount: Number.isFinite(drawCountNum) && drawCountNum >= 1 ? Math.floor(drawCountNum) : 1,
      round: val.round === 'final' ? 'final' : 'qualifying',
      onlyCheckedIn: Boolean(val.onlyCheckedIn),
    };
  });
  return out;
}

function getBangkokDateString(now = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // fallback UTC+7
  }
  return new Date(now.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function createDefaultVisitorStats(): VisitorStatsRecord {
  const today = getBangkokDateString();
  return {
    totalVisits: 0,
    todayVisits: 0,
    todayDate: today,
    dailyCounts: {},
    updatedAt: '',
  };
}

function mergeVisitorStats(raw: unknown): VisitorStatsRecord {
  const def = createDefaultVisitorStats();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return def;
  }
  const obj = raw as Record<string, unknown>;
  const today = getBangkokDateString();
  const dailyCounts: Record<string, number> = {};
  if (obj.dailyCounts && typeof obj.dailyCounts === 'object' && !Array.isArray(obj.dailyCounts)) {
    Object.entries(obj.dailyCounts as Record<string, unknown>)
      .filter(([k]) => /^\d{4}-\d{2}-\d{2}$/.test(k))
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-60)
      .forEach(([k, v]) => {
        const n = Number(v);
        if (Number.isFinite(n) && n >= 0) {
          dailyCounts[k] = Math.floor(n);
        }
      });
  }
  const rawTotal = Number(obj.totalVisits);
  const parsedTotal = Number.isFinite(rawTotal) && rawTotal >= 0 ? Math.floor(rawTotal) : 0;
  const rawTodayDate = typeof obj.todayDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.todayDate)
    ? obj.todayDate
    : today;
  const rawTodayVisits = Number(obj.todayVisits);
  const todayVisits = rawTodayDate === today
    ? (Number.isFinite(rawTodayVisits) && rawTodayVisits >= 0 ? Math.floor(rawTodayVisits) : (dailyCounts[today] || 0))
    : (dailyCounts[today] || 0);
  const totalVisits = Math.max(parsedTotal, todayVisits);
  return {
    totalVisits,
    todayVisits,
    todayDate: today,
    dailyCounts,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : '',
  };
}

function mergeTrophyCheckIns(raw: unknown): Record<string, TrophyCheckInRecord> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, TrophyCheckInRecord> = {};
  Object.entries(raw as Record<string, unknown>).forEach(([regId, val]) => {
    const cleanId = String(regId || '').trim();
    if (!cleanId || !val || typeof val !== 'object' || Array.isArray(val)) return;
    const item = val as Record<string, unknown>;
    const status: 'registered' | 'received' = item.status === 'received' ? 'received' : 'registered';
    out[cleanId] = {
      status,
      checkedIn: item.checkedIn !== false,
      checkedInAt: typeof item.checkedInAt === 'string' ? item.checkedInAt : undefined,
      receivedAt: typeof item.receivedAt === 'string' ? item.receivedAt : undefined,
      updatedBy: typeof item.updatedBy === 'string' ? item.updatedBy.slice(0, 120) : undefined,
      recipientName: typeof item.recipientName === 'string' ? item.recipientName.slice(0, 120) : undefined,
      note: typeof item.note === 'string' ? item.note.slice(0, 250) : undefined,
    };
  });
  return out;
}

const COOKIE_NAME = 'mb_app_session';

function getDefaultAppCriteria(compId: string): CriterionDef[] {
  switch (compId) {
    case 'comp-1':
      return [
        { key: 'dt1', label: '๑) การปรากฏตัวและมารยาทไทย', max: 10, maxLabel: '๑๐ คะแนน' },
        { key: 'dt2', label: '๒) กล่าวทักทายที่ประชุม และอารัมภบท', max: 10, maxLabel: '๑๐ คะแนน' },
        { key: 'dt3', label: '๓) เนื้อหาของการบรรยายมีความต่อเนื่อง มีเหตุผลและความเหมาะสมกลมกลืน', max: 30, maxLabel: '๓๐ คะแนน' },
        { key: 'dt4', label: '๔) การใช้ภาษา ถ้อยคำสำเนียง และออกเสียงอักขระควบกล้ำชัดเจน', max: 20, maxLabel: '๒๐ คะแนน' },
        { key: 'dt5', label: '๕) บุคลิกลักษณะ การใช้สายตา และลีลาท่าทาง', max: 10, maxLabel: '๑๐ คะแนน' },
        { key: 'dt6', label: '๖) การกล่าวสรุปจบ', max: 10, maxLabel: '๑๐ คะแนน' },
        { key: 'dt7', label: '๗) การรักษาเวลา', max: 10, maxLabel: '๑๐ คะแนน' },
      ];
    case 'comp-2':
      return [
        { key: 'st1', label: '๑) มารยาทไทย กล่าวทักทายที่ประชุม และอารัมภบท', max: 10, maxLabel: '๑๐ คะแนน' },
        { key: 'st2', label: '๒) เนื้อหาสาระเน้นคุณธรรม จริยธรรม มีข้อคิด คติเตือนใจ', max: 30, maxLabel: '๓๐ คะแนน' },
        { key: 'st3', label: '๓) การใช้ภาษาถูกต้องตามอักขระและความต่อเนื่องในการเล่า', max: 20, maxLabel: '๒๐ คะแนน' },
        { key: 'st4', label: '๔) บุคลิกภาพ น้ำเสียง และลีลาท่าทาง', max: 20, maxLabel: '๒๐ คะแนน' },
        { key: 'st6', label: '๖) ความคิดริเริ่มสร้างสรรค์ การใช้สื่อ อุปกรณ์เหมาะสม', max: 15, maxLabel: '๑๕ คะแนน' },
        { key: 'st7', label: '๗) ใช้เวลาตามกำหนด', max: 5, maxLabel: '๕ คะแนน' },
      ];
    case 'comp-3':
    case 'comp-4':
      return [
        { key: 'fs1', label: '๑) น้ำเสียง ความไพเราะของเสียง', max: 30, maxLabel: '30 คะแนน' },
        { key: 'fs2', label: '๒) เทคนิคการขับร้อง', max: 20, maxLabel: '20 คะแนน' },
        { key: 'fs3', label: '3) จังหวะ ทำนอง ถูกต้อง', max: 25, maxLabel: '25 คะแนน' },
        { key: 'fs4', label: '4) อักขระวิธีถูกต้อง', max: 15, maxLabel: '15 คะแนน' },
        { key: 'fs5', label: '5) บุคลิก ลีลา อารมณ์', max: 10, maxLabel: '10 คะแนน' },
      ];
    case 'comp-5':
      return [
        { key: 'ld1', label: '๑) ลักษณะความสมบูรณ์ของเส้น ความถูกต้องของแสงเงา', max: 30, maxLabel: '30 คะแนน' },
        { key: 'ld2', label: '๒) การจัดภาพ / องค์ประกอบ', max: 20, maxLabel: '20 คะแนน' },
        { key: 'ld3', label: '๓) ความคิดสร้างสรรค์', max: 20, maxLabel: '20 คะแนน' },
        { key: 'ld4', label: '๔) ความสมบูรณ์ ความประณีตของชิ้นงาน', max: 20, maxLabel: '20 คะแนน' },
        { key: 'ld5', label: '๕) ความสอดคล้องกับหัวข้อที่กำหนด', max: 10, maxLabel: '10 คะแนน' },
      ];
    case 'comp-6':
      return [
        { key: 'es1', label: '1) แต่งได้ครบตามกำหนด', max: 15, maxLabel: '๑๕ คะแนน' },
        { key: 'es2', label: '2) อ้างสุภาษิตที่เชื่อมได้ตามกฎ และบอกที่มาได้ถูกต้อง', max: 10, maxLabel: '๑๐ คะแนน' },
        { key: 'es3', label: '3) ใช้ตัวอักษรแบบกระทรวงศึกษาธิการ', max: 20, maxLabel: '๒๐ คะแนน' },
        { key: 'es4', label: '4) อธิบายความสมกับกระทู้ที่ตั้งไว้', max: 30, maxLabel: '๓๐ คะแนน' },
        { key: 'es5', label: '5) ใช้ตัวสะกดการันต์ถูกต้อง (เขียนผิดซํ้าให้นับเป็น ๑ คํา)', max: 15, maxLabel: '๑๕ คะแนน' },
        { key: 'es6', label: '6) สะอาดไม่เปรอะเปื้อน', max: 10, maxLabel: '๑๐ คะแนน' },
      ];
    case 'comp-7':
      return [];
    case 'comp-8':
      return [
        { key: 'co1', label: '1) มารยาทเรียบร้อยถูกต้องตามหลักศาสนพิธี', max: 10, maxLabel: 'จำนวน ๑๐ คะแนน' },
        { key: 'co2', label: '2) ความถูกต้องของอักขระ', max: 20, maxLabel: 'จำนวน ๒๐ คะแนน' },
        { key: 'co3', label: '3) ความถูกต้องของจังหวะ และวรรคตอน', max: 15, maxLabel: 'จำนวน ๑๕ คะแนน' },
        { key: 'co4', label: '4) ความถูกต้องของทำนอง (ธรรมวัตร)', max: 15, maxLabel: 'จำนวน ๑๕ คะแนน' },
        { key: 'co5', label: '5) ความไพเราะของน้ำเสียง', max: 15, maxLabel: 'จำนวน ๑๕ คะแนน' },
        { key: 'co6', label: '6) ลำดับขั้นตอนถูกต้อง', max: 15, maxLabel: 'จำนวน ๑๕ คะแนน' },
        { key: 'co7', label: '7) ความพร้อมเพรียงโดยรวม', max: 10, maxLabel: 'จำนวน ๑๐ คะแนน' },
      ];
    case 'comp-9':
      return [
        { key: 'ch1', label: '๑) ความถูกต้องของอักขระ', max: 20, maxLabel: '๒๐ คะแนน' },
        { key: 'ch2', label: '๒) ความถูกต้องของจังหวะ', max: 20, maxLabel: '๒๐ คะแนน' },
        { key: 'ch3', label: '๓) ความถูกต้องของทำนอง', max: 20, maxLabel: '๒๐ คะแนน' },
        { key: 'ch4', label: '๔) ความไพเราะของน้ำเสียง', max: 20, maxLabel: '๒๐ คะแนน' },
        { key: 'ch5', label: '๕) มารยาทและท่าทาง', max: 10, maxLabel: '๑๐ คะแนน' },
        { key: 'ch6', label: '๖) ความพร้อมเพียงโดยรวม', max: 10, maxLabel: '๑๐ คะแนน' },
      ];
    case 'comp-10':
      return [
        { key: 'al1', label: '๑) ขั้นตอนกระบวนการการทำงาน', max: 10, maxLabel: '๑๐ คะแนน' },
        { key: 'al2', label: '๒) ความถูกต้องของโต๊ะหมู่ตามชนิดที่กำหนด และการจัดวางโต๊ะหมู่บูชา จะต้องประกอบไปด้วย พระพุทธรูปแจกัน พานพุ่ม ดอกไม้สด เชิงเทียน กระถางธูป', max: 20, maxLabel: '๒๐ คะแนน' },
        { key: 'al3', label: '๓) ความประณีต สวยงาม ของเครื่องประดับตกแต่งและการจัดดอกไม้สด', max: 30, maxLabel: '๓๐ คะแนน' },
        { key: 'al4', label: '๔) ความถูกต้องในการจัดโต๊ะหมู่บูชาตามแบบธรรมเนียมพิธีการ', max: 20, maxLabel: '๒๐ คะแนน' },
        { key: 'al5', label: '๕) ความคิดสร้างสรรค์', max: 10, maxLabel: '๑๐ คะแนน' },
        { key: 'al6', label: '๖) สำเร็จทันเวลา', max: 10, maxLabel: '๑๐ คะแนน' },
        { key: 'al7', label: '๗) ความสะอาดเรียบร้อย', max: 10, maxLabel: '๑๐ คะแนน' },
      ];
    default:
      return [];
  }
}

function buildInitialSchedules(): Record<string, AppScheduleItem> {
  const map: Record<string, AppScheduleItem> = {};
  APP_COMPETITIONS.forEach((comp, idx) => {
    comp.levels.forEach((lvl, lIdx) => {
      const startHour = 8 + (idx % 4);
      const startMin = lIdx === 1 ? '30' : '00';
      const endHour = startHour + 1;
      map[`${comp.id}__${lvl}`] = {
        venue: `${EVENT_VENUE_TH} — ห้องที่ ${idx + 1}.${lIdx + 1}`,
        dateLabel: EVENT_DATE_TH,
        timeRange: `${String(startHour).padStart(2, '0')}.${startMin} - ${String(endHour).padStart(2, '0')}.${startMin} น.`,
        notes: 'รายงานตัวก่อนเวลาแข่งขัน 20 นาที',
      };
    });
  });
  return map;
}

function hashSecret(secret: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(secret, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifySecret(secret: string, storedHash: string): boolean {
  const parts = String(storedHash || '').split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const derived = crypto.scryptSync(secret, salt, 64);
    const original = Buffer.from(originalHex, 'hex');
    return derived.length === original.length && crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

function generateJudgeQrToken(): string {
  return crypto.randomBytes(18).toString('base64url');
}

function normalizePinDigits(raw: unknown): string {
  return String(raw || '')
    .trim()
    .replace(/[๐-๙]/g, (ch) => String('๐๑๒๓๔๕๖๗๘๙'.indexOf(ch)));
}

function derivePinFromPhoneLast6(rawPhone: unknown): string {
  const digits = normalizePinDigits(rawPhone).replace(/\D/g, '');
  return digits.length >= 6 ? digits.slice(-6) : '';
}

function extractJudgeQrTokenInput(raw: unknown): string | null {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;

  let candidate = '';
  if (trimmed.toUpperCase().startsWith('MAKHA70:JDG:')) {
    candidate = trimmed.slice('MAKHA70:JDG:'.length).trim();
  } else if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      candidate = String(parsed.searchParams.get('judgeQr') || parsed.searchParams.get('jqr') || '').trim();
      if (!candidate && parsed.hash) {
        const hm = parsed.hash.match(/(?:judgeQr|jqr)=([^&]+)/i);
        if (hm && hm[1]) candidate = decodeURIComponent(hm[1]).trim();
      }
    } catch {
      return null;
    }
  } else {
    candidate = trimmed;
  }

  if (!/^[A-Za-z0-9_-]{12,128}$/.test(candidate)) {
    return null;
  }
  return candidate;
}

function detectImageExtension(buf: Buffer): 'png' | 'jpg' | 'gif' | 'webp' | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'png';
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  // GIF: GIF87a / GIF89a
  const hdr = buf.subarray(0, 6).toString('ascii');
  if (hdr === 'GIF87a' || hdr === 'GIF89a') {
    return 'gif';
  }
  // WEBP: RIFF....WEBP
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
    return 'webp';
  }
  return null;
}

function detectDocumentFileType(buf: Buffer): { ext: 'pdf' | 'png' | 'jpg' | 'gif' | 'webp'; mime: string } | null {
  if (buf.length >= 5 && buf.subarray(0, Math.min(buf.length, 16)).includes('%PDF-')) {
    return { ext: 'pdf', mime: 'application/pdf' };
  }
  const imgExt = detectImageExtension(buf);
  if (!imgExt) return null;
  const mimeMap: Record<'png' | 'jpg' | 'gif' | 'webp', string> = {
    png: 'image/png',
    jpg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
  };
  return { ext: imgExt, mime: mimeMap[imgExt] };
}

function detectVideoFileType(buf: Buffer): { ext: 'mp4' | 'webm' | 'mov'; mime: string } | null {
  if (buf.length < 12) return null;
  // WebM / Matroska EBML header: 1A 45 DF A3
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
    return { ext: 'webm', mime: 'video/webm' };
  }
  // ISO BMFF (MP4 / QuickTime MOV / M4V): bytes 4..7 === 'ftyp'
  if (buf.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buf.subarray(8, 12).toString('ascii').toLowerCase();
    if (brand === 'qt  ') {
      return { ext: 'mov', mime: 'video/quicktime' };
    }
    return { ext: 'mp4', mime: 'video/mp4' };
  }
  return null;
}

function sanitizeAnnouncementMediaUrl(rawUrl: unknown, mediaType: AnnouncementMediaType): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (/["'<>`\\]/.test(trimmed) || /^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return '';
  }
  if (mediaType === 'image') {
    const localImg = trimmed.match(/^\/?(uploads\/announcements\/[a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp))$/i);
    if (localImg) return `/${localImg[1]}`;
  } else {
    const localVid = trimmed.match(/^\/?(uploads\/announcements\/[a-zA-Z0-9_-]+\.(mp4|webm|mov|m4v))$/i);
    if (localVid) return `/${localVid[1]}`;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

function getDefaultDocuments(): Record<DocumentKey, AppDocumentRecord> {
  return {
    suthibat: {
      key: 'suthibat',
      title: 'สูจิบัตร',
      fileUrl: '',
      fileName: '',
      mimeType: '',
      fileSize: 0,
      updatedAt: '',
      visible: true,
      downloadCount: 0,
      previewCount: 0,
    },
    sitemap: {
      key: 'sitemap',
      title: 'แผนผังจัดงาน',
      fileUrl: '',
      fileName: '',
      mimeType: '',
      fileSize: 0,
      updatedAt: '',
      visible: true,
      downloadCount: 0,
      previewCount: 0,
    },
    schedule: {
      key: 'schedule',
      title: 'กำหนดการ',
      fileUrl: '',
      fileName: '',
      mimeType: '',
      fileSize: 0,
      updatedAt: '',
      visible: true,
      downloadCount: 0,
      previewCount: 0,
    },
    orders: {
      key: 'orders',
      title: 'คำสั่ง',
      fileUrl: '',
      fileName: '',
      mimeType: '',
      fileSize: 0,
      updatedAt: '',
      visible: true,
      downloadCount: 0,
      previewCount: 0,
    },
    invitation: {
      key: 'invitation',
      title: 'หนังสือเชิญ',
      fileUrl: '',
      fileName: '',
      mimeType: '',
      fileSize: 0,
      updatedAt: '',
      visible: true,
      downloadCount: 0,
      previewCount: 0,
    },
    manual: {
      key: 'manual',
      title: 'คู่มือการใช้ระบบ',
      fileUrl: '',
      fileName: '',
      mimeType: '',
      fileSize: 0,
      updatedAt: '',
      visible: true,
      downloadCount: 0,
      previewCount: 0,
    },
  };
}

function mergeDocumentsMap(rawDocs: unknown): Record<DocumentKey, AppDocumentRecord> {
  const defaults = getDefaultDocuments();
  if (!rawDocs || typeof rawDocs !== 'object' || Array.isArray(rawDocs)) {
    return defaults;
  }
  const src = rawDocs as Record<string, any>;
  for (const k of DOCUMENT_KEYS) {
    const item = src[k];
    if (item && typeof item === 'object') {
      const fileUrl = typeof item.fileUrl === 'string' ? item.fileUrl.trim() : '';
      defaults[k] = {
        key: k,
        title: defaults[k].title,
        fileUrl,
        fileName: typeof item.fileName === 'string' ? item.fileName.trim() : '',
        mimeType: typeof item.mimeType === 'string' ? item.mimeType.trim() : '',
        fileSize: Number.isFinite(Number(item.fileSize)) ? Math.max(0, Number(item.fileSize)) : 0,
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt.trim() : '',
        visible: typeof item.visible === 'boolean' ? item.visible : true,
        downloadCount: Number.isFinite(Number(item.downloadCount))
          ? Math.max(0, Math.floor(Number(item.downloadCount)))
          : 0,
        previewCount: Number.isFinite(Number(item.previewCount))
          ? Math.max(0, Math.floor(Number(item.previewCount)))
          : 0,
      };
    }
  }
  return defaults;
}

const DEFAULT_NEWS_TICKER_TEXT =
  'ขอเชิญชวนสถานศึกษาในเขตอำเภอศีขรภูมิ ส่งนักเรียนเข้าร่วมการแข่งขันทักษะทางพระพุทธศาสนา เนื่องในเทศกาลวันมาฆบูชา ครั้งที่ 14 ประจำปี 2570 ณ วัดจอมพระ • ติดตามตารางการแข่งขัน ดาวน์โหลดเอกสาร และตรวจสอบประกาศผลคะแนนได้ผ่านระบบนี้';

function getDefaultNewsTicker(): AppNewsTicker {
  return {
    enabled: true,
    text: DEFAULT_NEWS_TICKER_TEXT,
  };
}

function mergeNewsTicker(raw: unknown): AppNewsTicker {
  const def = getDefaultNewsTicker();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return def;
  }
  const obj = raw as Record<string, unknown>;
  const enabled = typeof obj.enabled === 'boolean' ? obj.enabled : def.enabled;
  const rawText = typeof obj.text === 'string' ? obj.text.replace(/\s+/g, ' ').trim() : def.text;
  return {
    enabled,
    text: rawText.slice(0, 800),
  };
}

function getDefaultAnnouncementBoard(): AppAnnouncementBoard {
  return {
    enabled: true,
    items: [],
  };
}

function mergeAnnouncementBoard(raw: unknown): AppAnnouncementBoard {
  const def = getDefaultAnnouncementBoard();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return def;
  }
  const obj = raw as Record<string, unknown>;
  const enabled = typeof obj.enabled === 'boolean' ? obj.enabled : def.enabled;
  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const items: AppAnnouncementItem[] = [];
  for (const rawItem of rawItems.slice(0, 30)) {
    if (!rawItem || typeof rawItem !== 'object') continue;
    const itemObj = rawItem as Record<string, unknown>;
    const mediaType: AnnouncementMediaType = itemObj.mediaType === 'video' ? 'video' : 'image';
    const mediaUrl = sanitizeAnnouncementMediaUrl(itemObj.mediaUrl, mediaType);
    if (!mediaUrl) continue;
    const id = String(itemObj.id || '').trim() || `ann_${crypto.randomBytes(6).toString('hex')}`;
    const title = String(itemObj.title || '').trim().slice(0, 180) || 'ประกาศประชาสัมพันธ์';
    const description = String(itemObj.description || '').trim().slice(0, 600);
    const visible = typeof itemObj.visible === 'boolean' ? itemObj.visible : true;
    const createdAt = String(itemObj.createdAt || '').trim() || new Date().toISOString();
    items.push({ id, title, description, mediaType, mediaUrl, visible, createdAt });
  }
  return { enabled, items };
}

function getDefaultEventConfig(): AppEventConfig {
  return {
    edition: EVENT_EDITION_DEFAULT,
    year: EVENT_YEAR_DEFAULT,
    eventTitle: EVENT_TITLE_TH,
    eventDateLabel: EVENT_DATE_TH,
    eventShortDateLabel: EVENT_SHORT_DATE_TH,
    cardBadgeText: EVENT_CARD_BADGE_TH,
    organizerLabel: EVENT_ORGANIZER_TH,
    venueLabel: EVENT_VENUE_TH,
    countdownTarget: EVENT_COUNTDOWN_DEFAULT,
  };
}

function normalizeCountdownTarget(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  const normalized = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)
    ? `${trimmed}:00+07:00`
    : /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
      ? `${trimmed}T08:30:00+07:00`
      : trimmed;
  const parsed = Date.parse(normalized);
  if (!Number.isFinite(parsed)) return fallback;
  return normalized.slice(0, 40);
}

function mergeEventConfig(raw: unknown): AppEventConfig {
  const def = getDefaultEventConfig();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return def;
  }
  const obj = raw as Record<string, unknown>;
  const cleanStr = (v: unknown, fallback: string, maxLen: number) => {
    if (typeof v !== 'string') return fallback;
    const trimmed = v.replace(/\s+/g, ' ').trim();
    return (trimmed || fallback).slice(0, maxLen);
  };
  const compactStr = (v: unknown, fallback: string, maxLen: number) => {
    if (typeof v !== 'string') return fallback;
    const trimmed = v.replace(/\s+/g, '').trim();
    return (trimmed || fallback).slice(0, maxLen);
  };
  return {
    edition: compactStr(obj.edition, def.edition, 12),
    year: compactStr(obj.year, def.year, 12),
    eventTitle: cleanStr(obj.eventTitle, def.eventTitle, 260),
    eventDateLabel: cleanStr(obj.eventDateLabel, def.eventDateLabel, 140),
    eventShortDateLabel: cleanStr(obj.eventShortDateLabel, def.eventShortDateLabel, 80),
    cardBadgeText: cleanStr(obj.cardBadgeText, def.cardBadgeText, 120),
    organizerLabel: cleanStr(obj.organizerLabel, def.organizerLabel, 180),
    venueLabel: cleanStr(obj.venueLabel, def.venueLabel, 260),
    countdownTarget: normalizeCountdownTarget(obj.countdownTarget, def.countdownTarget),
  };
}

function getDefaultCertNumberConfig(): AppCertNumberConfig {
  return {
    prefix: 'จอ.0010.มฆ',
    year: '2570',
    digits: 3,
    codes: {
      student: 'ผข',
      coach: 'คฝ',
      director: 'ผอ',
      school: 'รร',
      judge: 'กต',
      organizer: 'กจ',
    },
    startSeq: {
      student: 1,
      coach: 1,
      director: 1,
      school: 1,
      judge: 1,
      organizer: 1,
    },
    overrides: {},
  };
}

function mergeCertNumberConfig(raw: unknown): AppCertNumberConfig {
  const def = getDefaultCertNumberConfig();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return def;
  }
  const obj = raw as Record<string, unknown>;
  const cleanStr = (v: unknown, fallback: string, maxLen: number) => {
    if (typeof v !== 'string') return fallback;
    const trimmed = v.replace(/\s+/g, ' ').trim();
    return (trimmed || fallback).slice(0, maxLen);
  };
  const prefix = typeof obj.prefix === 'string'
    ? obj.prefix.replace(/\s+/g, ' ').trim().slice(0, 60) || def.prefix
    : def.prefix;
  const year = typeof obj.year === 'string'
    ? obj.year.replace(/\s+/g, '').trim().slice(0, 12) || def.year
    : def.year;
  const rawDigits = Number(obj.digits);
  const digits = Number.isFinite(rawDigits) ? Math.min(6, Math.max(2, Math.floor(rawDigits))) : def.digits;

  const rawCodes = obj.codes && typeof obj.codes === 'object' && !Array.isArray(obj.codes)
    ? (obj.codes as Record<string, unknown>)
    : {};
  const rawStart = obj.startSeq && typeof obj.startSeq === 'object' && !Array.isArray(obj.startSeq)
    ? (obj.startSeq as Record<string, unknown>)
    : {};
  const cleanStart = (v: unknown, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 1 ? Math.min(999999, Math.floor(n)) : fallback;
  };

  const overrides: Record<string, string> = {};
  if (obj.overrides && typeof obj.overrides === 'object' && !Array.isArray(obj.overrides)) {
    Object.entries(obj.overrides as Record<string, unknown>).forEach(([k, v]) => {
      const key = String(k || '').trim().slice(0, 120);
      const val = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 100) : '';
      if (key && val) {
        overrides[key] = val;
      }
    });
  }

  return {
    prefix,
    year,
    digits,
    codes: {
      student: cleanStr(rawCodes.student, def.codes.student, 20),
      coach: cleanStr(rawCodes.coach, def.codes.coach, 20),
      director: cleanStr(rawCodes.director, def.codes.director, 20),
      school: cleanStr(rawCodes.school, def.codes.school, 20),
      judge: cleanStr(rawCodes.judge, def.codes.judge, 20),
      organizer: cleanStr(rawCodes.organizer, def.codes.organizer, 20),
    },
    startSeq: {
      student: cleanStart(rawStart.student, def.startSeq.student),
      coach: cleanStart(rawStart.coach, def.startSeq.coach),
      director: cleanStart(rawStart.director, def.startSeq.director),
      school: cleanStart(rawStart.school, def.startSeq.school),
      judge: cleanStart(rawStart.judge, def.startSeq.judge),
      organizer: cleanStart(rawStart.organizer, def.startSeq.organizer),
    },
    overrides,
  };
}

function createInitialAppStore(): AppStoreState {
  const defaultHash = hashSecret('1234');
  const adminDefaultHash = hashSecret(process.env.ADMIN_PASSCODE || 'admin258456');
  const criteriaMap: Record<string, CriterionDef[]> = {};
  APP_COMPETITIONS.forEach((c) => {
    criteriaMap[c.id] = getDefaultAppCriteria(c.id);
  });

  return {
    adminCredentials: {
      username: 'admin',
      passwordHash: adminDefaultHash,
      displayName: 'ผู้ดูแลระบบ',
    },
    registrationOpen: true,
    newsTicker: getDefaultNewsTicker(),
    announcementBoard: getDefaultAnnouncementBoard(),
    eventConfig: getDefaultEventConfig(),
    certNumberConfig: getDefaultCertNumberConfig(),
    menuPermissions: {
      'student-card': true,
      'coach-card': true,
      'judge-card': true,
      'judge-cert': true,
      'school-cert': true,
      'school-results': true,
      results: true,
    },
    backgrounds: {
      bannerBgUrl: '',
      cardLogoUrl: '',
      studentCardBgUrl: '',
      coachCardBgUrl: '',
      judgeCardBgUrl: '',
      organizerCardBgUrl: '',
      certBgUrl: '',
    },
    documents: getDefaultDocuments(),
    organizingCommittee: [],
    schools: [
      {
        id: 'sch-10112201',
        schoolCode: '10112201',
        passwordHash: defaultHash,
        name: 'โรงเรียนสุรินทร์ธรรมวิทยาคม',
        director: 'นายสมชาย ใจดีมีธรรม',
        phone: '044-511-234',
        subdistrict: 'ในเมือง',
        district: 'เมืองสุรินทร์',
        province: 'สุรินทร์',
        postalCode: '32000',
      },
      {
        id: 'sch-10112202',
        schoolCode: '10112202',
        passwordHash: defaultHash,
        name: 'โรงเรียนศรีณรงค์พุทธอุปถัมภ์',
        director: 'นางสาววิภาดา รักสงบ',
        phone: '044-512-890',
        subdistrict: 'ระแงง',
        district: 'ศีขรภูมิ',
        province: 'สุรินทร์',
        postalCode: '32110',
      },
      {
        id: 'sch-10112203',
        schoolCode: '10112203',
        passwordHash: defaultHash,
        name: 'โรงเรียนปราสาทปัญญาคุณ',
        director: 'นายเกรียงไกร บุญญารักษ์',
        phone: '044-513-456',
        subdistrict: 'กังแอน',
        district: 'ปราสาท',
        province: 'สุรินทร์',
        postalCode: '32140',
      },
    ],
    judges: [
      {
        id: 'jdg-1',
        username: 'judge1',
        passwordHash: defaultHash,
        name: 'พระมหาสมปอง ปัญญาธโร',
        position: 'ประธานกรรมการตัดสิน',
        competitionId: 'comp-1',
        level: 'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
        photoUrl: '',
        qrToken: generateJudgeQrToken(),
        pinHash: defaultHash,
      },
      {
        id: 'jdg-2',
        username: 'judge2',
        passwordHash: defaultHash,
        name: 'ดร.กัญญาณี สุนทรธรรม',
        position: 'กรรมการตัดสิน',
        competitionId: 'comp-1',
        level: 'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
        photoUrl: '',
        qrToken: generateJudgeQrToken(),
        pinHash: defaultHash,
      },
      {
        id: 'jdg-3',
        username: 'judge3',
        passwordHash: defaultHash,
        name: 'อาจารย์ธนวัฒน์ ศรีสวัสดิ์',
        position: 'กรรมการตัดสิน',
        competitionId: 'comp-1',
        level: 'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
        photoUrl: '',
        qrToken: generateJudgeQrToken(),
        pinHash: defaultHash,
      },
      {
        id: 'jdg-4',
        username: 'judge4',
        passwordHash: defaultHash,
        name: 'นางสาวพิมพ์ชนก วรรณศิลป์',
        position: 'กรรมการตัดสิน',
        competitionId: 'comp-1',
        level: 'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
        photoUrl: '',
        qrToken: generateJudgeQrToken(),
        pinHash: defaultHash,
      },
      {
        id: 'jdg-5',
        username: 'judge5',
        passwordHash: defaultHash,
        name: 'ครูสุรศักดิ์ เสียงไพเราะ',
        position: 'ประธานกรรมการตัดสิน',
        competitionId: 'comp-3',
        level: 'มัธยมศึกษาตอนต้น (ม.1-ม.3)',
        photoUrl: '',
        qrToken: generateJudgeQrToken(),
        pinHash: defaultHash,
      },
    ],
    schedules: buildInitialSchedules(),
    registrations: [
      {
        id: 'reg-1',
        schoolId: 'sch-10112201',
        competitionId: 'comp-1',
        level: 'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
        students: [{ name: 'ด.ช.ปวริศร์ เจริญสุข', photoUrl: '' }],
        coaches: [{ name: 'นายอดิศร มีเมตตา', photoUrl: '' }],
        qualifyingSong: '',
        finalSong: '',
      },
      {
        id: 'reg-2',
        schoolId: 'sch-10112202',
        competitionId: 'comp-1',
        level: 'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
        students: [{ name: 'ด.ญ.ณัฐนิชา งามสง่า', photoUrl: '' }],
        coaches: [{ name: 'นางนภาภรณ์ สอนดี', photoUrl: '' }],
        qualifyingSong: '',
        finalSong: '',
      },
      {
        id: 'reg-3',
        schoolId: 'sch-10112203',
        competitionId: 'comp-1',
        level: 'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
        students: [{ name: 'ด.ช.กิตติภพ พัฒนธรรม', photoUrl: '' }],
        coaches: [{ name: 'นายวัฒนา แสงธรรม', photoUrl: '' }],
        qualifyingSong: '',
        finalSong: '',
      },
      {
        id: 'reg-4',
        schoolId: 'sch-10112201',
        competitionId: 'comp-3',
        level: 'มัธยมศึกษาตอนต้น (ม.1-ม.3)',
        students: [{ name: 'ด.ช.ธีรภัทร ขับขาน', photoUrl: '' }],
        coaches: [{ name: 'ครูสุเมธ ดนตรีไทย', photoUrl: '' }],
        qualifyingSong: 'วอนลมฝากข่าว (เพลงส่งเสริมคุณธรรม)',
        finalSong: 'จดหมายจากแนวหน้า / น้ำตาแม่',
      },
      {
        id: 'reg-5',
        schoolId: 'sch-10112201',
        competitionId: 'comp-7',
        level: 'มัธยมศึกษาตอนปลาย (ม.4-ม.6)',
        students: [
          { name: 'นายภูมิพัฒน์ ใฝ่รู้', photoUrl: '' },
          { name: 'นางสาวอารยา ปัญญาดี', photoUrl: '' },
        ],
        coaches: [{ name: 'นางสมฤดี วิชาการ', photoUrl: '' }],
        qualifyingSong: '',
        finalSong: '',
      },
      {
        id: 'reg-6',
        schoolId: 'sch-10112202',
        competitionId: 'comp-10',
        level: 'ไม่จำกัดระดับ',
        students: Array.from({ length: 10 }, (_, i) => ({
          name: `นักเรียนสมาชิกโต๊ะหมู่ที่ ${i + 1}`,
          photoUrl: '',
        })),
        coaches: [
          { name: 'นายประเสริฐ ศิลป์ไทย', photoUrl: '' },
          { name: 'นางสาวดวงใจ พุทธศิลป์', photoUrl: '' },
        ],
        qualifyingSong: '',
        finalSong: '',
      },
    ],
    scores: {
      'reg-1': { 'jdg-1': 92, 'jdg-2': 90, 'jdg-3': 89, 'jdg-4': 93 },
      'reg-2': { 'jdg-1': 95, 'jdg-2': 94, 'jdg-3': 96, 'jdg-4': 95 },
    },
    scoreCriteriaDetails: {},
    roundScores: {},
    roundScoreCriteriaDetails: {},
    checkIns: {},
    trophyCheckIns: {},
    visitorStats: createDefaultVisitorStats(),
    evalMeta: {
      'comp-1__ประถมศึกษาตอนปลาย (ป.4-ป.6)': { status: 'completed', approved: true },
      'comp-3__มัธยมศึกษาตอนต้น (ม.1-ม.3)': { status: 'judging', approved: false },
    },
    absentRegs: {},
    recusedJudges: {},
    tieBreakNotes: {},
    dharmaQuizConfigs: {},
    dharmaQuizSheets: {},
    competitionOrders: {},
    customCriteriaByComp: criteriaMap,
    supportThreads: [],
    managers: [],
    registrars: [],
  };
}

function writeAtomicJson(filePath: string, data: unknown): void {
  const tmpFile = `${filePath}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpFile, filePath);
}

function readJsonSafe<T>(filePath: string, fallback: T): T {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
  } catch {
    return fallback;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  });
  return out;
}

export function createAppStoreRouter(options: {
  dataDir: string;
  uploadsDir: string;
  sessionSecret: string;
}): Router {
  const { dataDir, uploadsDir, sessionSecret } = options;
  const storeDir = path.resolve(dataDir, 'store');

  fs.mkdirSync(storeDir, { recursive: true });
  fs.mkdirSync(uploadsDir, { recursive: true });
  for (const cat of UPLOAD_CATEGORIES) {
    fs.mkdirSync(path.resolve(uploadsDir, cat), { recursive: true });
  }

  const storeFiles: Record<StoreDomainKey, string> = {
    system: path.resolve(storeDir, 'system.json'),
    schools: path.resolve(storeDir, 'schools.json'),
    judges: path.resolve(storeDir, 'judges.json'),
    managers: path.resolve(storeDir, 'managers.json'),
    registrars: path.resolve(storeDir, 'registrars.json'),
    schedules: path.resolve(storeDir, 'schedules.json'),
    registrations: path.resolve(storeDir, 'registrations.json'),
    scores: path.resolve(storeDir, 'scores.json'),
    criteria: path.resolve(storeDir, 'criteria.json'),
  };

  const backendDriver = createStoreBackendDriver({
    dataDir,
    storeDir,
    legacyJsonFiles: storeFiles,
  });

  const APP_PUBLIC_BOOTSTRAP_CACHE_TTL_MS = 12000;
  let appPublicBootstrapCache: { json: Buffer; gzip: Buffer; etag: string; expiresAt: number } | null = null;

  function invalidateAppPublicBootstrapCache(): void {
    appPublicBootstrapCache = null;
  }

  function buildSystemDomainPayload(state: AppStoreState) {
    return {
      adminCredentials: state.adminCredentials,
      registrationOpen: state.registrationOpen,
      newsTicker: state.newsTicker,
      announcementBoard: state.announcementBoard,
      eventConfig: mergeEventConfig(state.eventConfig),
      certNumberConfig: state.certNumberConfig,
      menuPermissions: state.menuPermissions,
      backgrounds: state.backgrounds,
      documents: state.documents,
      organizingCommittee: Array.isArray(state.organizingCommittee) ? state.organizingCommittee : [],
      visitorStats: state.visitorStats,
      supportThreads: state.supportThreads,
    };
  }

  let visitorStatsSaveTimer: ReturnType<typeof setTimeout> | null = null;
  function flushVisitorStatsSave(): void {
    if (visitorStatsSaveTimer) {
      clearTimeout(visitorStatsSaveTimer);
      visitorStatsSaveTimer = null;
    }
    try {
      backendDriver.saveDomains({ system: buildSystemDomainPayload(appState) });
    } catch {
      // ignore transient flush error
    }
  }
  function scheduleVisitorStatsSave(): void {
    if (visitorStatsSaveTimer) return;
    visitorStatsSaveTimer = setTimeout(() => {
      visitorStatsSaveTimer = null;
      try {
        backendDriver.saveDomains({ system: buildSystemDomainPayload(appState) });
      } catch {
        // ignore transient background save error
      }
    }, 2000);
    if (typeof visitorStatsSaveTimer.unref === 'function') {
      visitorStatsSaveTimer.unref();
    }
  }

  function buildScoresDomainPayload(state: AppStoreState) {
    return {
      scores: state.scores,
      scoreCriteriaDetails: state.scoreCriteriaDetails,
      roundScores: state.roundScores,
      roundScoreCriteriaDetails: state.roundScoreCriteriaDetails,
      checkIns: state.checkIns,
      trophyCheckIns: state.trophyCheckIns,
      evalMeta: state.evalMeta,
      absentRegs: state.absentRegs,
      recusedJudges: state.recusedJudges,
      tieBreakNotes: state.tieBreakNotes,
      dharmaQuizConfigs: state.dharmaQuizConfigs,
      dharmaQuizSheets: state.dharmaQuizSheets,
      competitionOrders: state.competitionOrders,
    };
  }

  function saveScoresDomain(state: AppStoreState, invalidatePublic = false): void {
    backendDriver.saveDomains({
      scores: buildScoresDomainPayload(state),
    });
    if (invalidatePublic) {
      invalidateAppPublicBootstrapCache();
    }
  }

  function saveStore(state: AppStoreState): void {
    if (visitorStatsSaveTimer) {
      clearTimeout(visitorStatsSaveTimer);
      visitorStatsSaveTimer = null;
    }
    backendDriver.saveDomains({
      system: buildSystemDomainPayload(state),
      schools: state.schools,
      judges: state.judges,
      managers: state.managers,
      registrars: state.registrars,
      schedules: state.schedules,
      registrations: state.registrations,
      scores: buildScoresDomainPayload(state),
      criteria: state.customCriteriaByComp,
    });
    invalidateAppPublicBootstrapCache();
  }

  function loadStore(): AppStoreState {
    if (!backendDriver.hasInitialized()) {
      const initial = createInitialAppStore();
      saveStore(initial);
      return initial;
    }
    const defaults = createInitialAppStore();
    const sys = backendDriver.loadDomain<Partial<AppStoreState>>('system', {});
    const schools = backendDriver.loadDomain<StoredAppSchool[]>('schools', defaults.schools);
    const judges = backendDriver.loadDomain<StoredAppJudge[]>('judges', defaults.judges);
    const managers = backendDriver.loadDomain<StoredAppManager[]>('managers', defaults.managers);
    const registrars = backendDriver.loadDomain<StoredAppRegistrar[]>('registrars', defaults.registrars);
    const schedules = backendDriver.loadDomain<Record<string, AppScheduleItem>>('schedules', {});
    const registrations = backendDriver.loadDomain<AppRegistration[]>('registrations', defaults.registrations);
    const scoreBundle = backendDriver.loadDomain<Partial<AppStoreState>>('scores', {});
    const criteria = backendDriver.loadDomain<Record<string, CriterionDef[]>>('criteria', defaults.customCriteriaByComp);

    const rawJudges = Array.isArray(judges) ? judges : defaults.judges;
    let judgeMigrated = false;
    const hydratedJudges: StoredAppJudge[] = rawJudges.map((j) => {
      const next = { ...j };
      if (!next.qrToken || !/^[A-Za-z0-9_-]{12,128}$/.test(next.qrToken)) {
        next.qrToken = generateJudgeQrToken();
        judgeMigrated = true;
      }
      if (!next.pinHash) {
        next.pinHash = hashSecret('1234');
        judgeMigrated = true;
      }
      return next;
    });

    const loaded: AppStoreState = {
      adminCredentials: sys.adminCredentials || defaults.adminCredentials,
      registrationOpen: typeof sys.registrationOpen === 'boolean' ? sys.registrationOpen : true,
      newsTicker: mergeNewsTicker(sys.newsTicker),
      announcementBoard: mergeAnnouncementBoard(sys.announcementBoard),
      eventConfig: mergeEventConfig((sys as any).eventConfig),
      certNumberConfig: mergeCertNumberConfig((sys as any).certNumberConfig),
      menuPermissions: { ...defaults.menuPermissions, ...(sys.menuPermissions || {}) },
      backgrounds: { ...defaults.backgrounds, ...(sys.backgrounds || {}) },
      documents: mergeDocumentsMap(sys.documents),
      schools: Array.isArray(schools) ? schools : defaults.schools,
      judges: hydratedJudges,
      managers: Array.isArray(managers) ? managers : defaults.managers,
      registrars: Array.isArray(registrars) ? registrars : defaults.registrars,
      organizingCommittee: Array.isArray((sys as any).organizingCommittee)
        ? (sys as any).organizingCommittee
            .filter((m: any) => m && typeof m === 'object' && String(m.name || '').trim() !== '')
            .map((m: any) => ({
              id: String(m.id || `org-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`).trim(),
              name: String(m.name || '').trim().slice(0, 120),
              position: String(m.position || 'กรรมการจัดงาน').trim().slice(0, 120) || 'กรรมการจัดงาน',
              duty: String(m.duty || '').trim().slice(0, 200),
              organization: String(m.organization || '').trim().slice(0, 180),
              phone: String(m.phone || '').trim().slice(0, 30),
              photoUrl: String(m.photoUrl || '').trim(),
              createdAt: String(m.createdAt || new Date().toISOString()),
            }))
        : [],
      schedules: { ...defaults.schedules, ...(schedules || {}) },
      registrations: Array.isArray(registrations) ? registrations : defaults.registrations,
      scores: scoreBundle.scores || {},
      scoreCriteriaDetails: scoreBundle.scoreCriteriaDetails || {},
      roundScores: scoreBundle.roundScores || {},
      roundScoreCriteriaDetails: scoreBundle.roundScoreCriteriaDetails || {},
      checkIns: scoreBundle.checkIns || {},
      trophyCheckIns: mergeTrophyCheckIns((scoreBundle as any).trophyCheckIns),
      visitorStats: mergeVisitorStats((sys as any).visitorStats),
      evalMeta: scoreBundle.evalMeta || {},
      absentRegs: scoreBundle.absentRegs || {},
      recusedJudges: scoreBundle.recusedJudges || {},
      tieBreakNotes: scoreBundle.tieBreakNotes || {},
      dharmaQuizConfigs: scoreBundle.dharmaQuizConfigs || {},
      dharmaQuizSheets: scoreBundle.dharmaQuizSheets || {},
      competitionOrders: normalizeCompetitionOrdersMap((scoreBundle as any).competitionOrders),
      customCriteriaByComp: criteria && Object.keys(criteria).length > 0 ? criteria : defaults.customCriteriaByComp,
      supportThreads: mergeSupportThreads((sys as any).supportThreads),
    };
    let scheduleMigrated = false;
    Object.keys(loaded.schedules).forEach((k) => {
      const entry = loaded.schedules[k];
      if (entry && typeof entry.notes === 'string' && entry.notes.trim() === 'รายงานตัวก่อนเวลาแข่งขัน 30 นาที') {
        loaded.schedules[k] = {
          ...entry,
          notes: 'รายงานตัวก่อนเวลาแข่งขัน 20 นาที',
        };
        scheduleMigrated = true;
      }
    });
    if (judgeMigrated || scheduleMigrated) {
      saveStore(loaded);
    }
    return loaded;
  }

  let appState: AppStoreState = loadStore();

  const VISITOR_ACTIVE_TTL_MS = 5 * 60 * 1000;
  const visitorDailyFile = path.resolve(dataDir, 'visitor_daily.json');
  const visitorActiveFile = path.resolve(dataDir, 'visitor_active.json');
  const activeVisitors = new Map<string, number>();
  let countedVisitDay = getBangkokDateString();
  const countedVisitIds = new Set<string>();
  let visitorActiveSaveTimer: ReturnType<typeof setTimeout> | null = null;

  function writeJsonFileAtomic(filePath: string, data: unknown): void {
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data), 'utf8');
    fs.renameSync(tmpPath, filePath);
  }

  function loadVisitorRuntimeFiles(): void {
    try {
      if (fs.existsSync(visitorDailyFile)) {
        const parsed = JSON.parse(fs.readFileSync(visitorDailyFile, 'utf8'));
        if (parsed && typeof parsed === 'object' && parsed.date === countedVisitDay && Array.isArray(parsed.ids)) {
          for (const id of parsed.ids) {
            if (typeof id === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(id)) {
              countedVisitIds.add(id);
            }
          }
        }
      }
    } catch {
      // ignore corrupted daily visitor file
    }
    try {
      if (fs.existsSync(visitorActiveFile)) {
        const parsed = JSON.parse(fs.readFileSync(visitorActiveFile, 'utf8'));
        const now = Date.now();
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          for (const [vid, ts] of Object.entries(parsed as Record<string, unknown>)) {
            const num = Number(ts);
            if (/^[A-Za-z0-9_-]{8,80}$/.test(vid) && Number.isFinite(num) && now - num <= VISITOR_ACTIVE_TTL_MS) {
              activeVisitors.set(vid, num);
            }
          }
        }
      }
    } catch {
      // ignore corrupted active visitor file
    }
  }

  function persistVisitorDailyFile(): void {
    try {
      if (countedVisitIds.size > 50000) {
        const trimmed = Array.from(countedVisitIds).slice(-25000);
        countedVisitIds.clear();
        trimmed.forEach((id) => countedVisitIds.add(id));
      }
      writeJsonFileAtomic(visitorDailyFile, {
        date: countedVisitDay,
        ids: Array.from(countedVisitIds),
      });
    } catch {
      // ignore transient write error
    }
  }

  function flushVisitorActiveFile(): void {
    if (visitorActiveSaveTimer) {
      clearTimeout(visitorActiveSaveTimer);
      visitorActiveSaveTimer = null;
    }
    try {
      pruneActiveVisitors();
      const obj: Record<string, number> = {};
      activeVisitors.forEach((ts, vid) => {
        obj[vid] = ts;
      });
      writeJsonFileAtomic(visitorActiveFile, obj);
    } catch {
      // ignore transient write error
    }
  }

  function scheduleVisitorActiveSave(): void {
    if (visitorActiveSaveTimer) return;
    visitorActiveSaveTimer = setTimeout(() => {
      visitorActiveSaveTimer = null;
      flushVisitorActiveFile();
    }, 10000);
    if (typeof visitorActiveSaveTimer.unref === 'function') {
      visitorActiveSaveTimer.unref();
    }
  }

  loadVisitorRuntimeFiles();

  const DHARMA_CLAIM_TTL_MS = 90 * 1000;
  const dharmaClaimsCache = new Map<string, DharmaQuizClaimRecord>();
  for (const [k, c] of backendDriver.getDharmaClaims().entries()) {
    dharmaClaimsCache.set(k, {
      registrationId: c.registrationId,
      actorId: c.actorId,
      judgeId: c.judgeId,
      judgeName: c.judgeName,
      mode: 'sheet',
      claimedAt: new Date(c.claimedAt || Date.now()).toISOString(),
      updatedAt: new Date(c.claimedAt || Date.now()).toISOString(),
      expiresAt: c.expiresAt,
    });
  }
  const judgeActiveFile = path.resolve(dataDir, 'judge_active.json');
  const judgeLastSeenAt = new Map<string, number>();
  const JUDGE_ONLINE_TTL_MS = 5 * 60 * 1000;
  let judgeActiveSaveTimer: ReturnType<typeof setTimeout> | null = null;

  function loadJudgeActiveFile(): void {
    try {
      if (fs.existsSync(judgeActiveFile)) {
        const parsed = JSON.parse(fs.readFileSync(judgeActiveFile, 'utf8'));
        const now = Date.now();
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          for (const [jid, ts] of Object.entries(parsed as Record<string, unknown>)) {
            const num = Number(ts);
            if (jid && Number.isFinite(num) && now - num <= JUDGE_ONLINE_TTL_MS) {
              judgeLastSeenAt.set(jid, num);
            }
          }
        }
      }
    } catch {
      // ignore corrupted judge active file
    }
  }

  function flushJudgeActiveFile(): void {
    if (judgeActiveSaveTimer) {
      clearTimeout(judgeActiveSaveTimer);
      judgeActiveSaveTimer = null;
    }
    try {
      const now = Date.now();
      const obj: Record<string, number> = {};
      judgeLastSeenAt.forEach((ts, jid) => {
        if (now - ts <= JUDGE_ONLINE_TTL_MS) {
          obj[jid] = ts;
        } else {
          judgeLastSeenAt.delete(jid);
        }
      });
      writeJsonFileAtomic(judgeActiveFile, obj);
    } catch {
      // ignore transient write error
    }
  }

  function scheduleJudgeActiveSave(): void {
    if (judgeActiveSaveTimer) return;
    judgeActiveSaveTimer = setTimeout(() => {
      judgeActiveSaveTimer = null;
      flushJudgeActiveFile();
    }, 5000);
    if (typeof judgeActiveSaveTimer.unref === 'function') {
      judgeActiveSaveTimer.unref();
    }
  }

  loadJudgeActiveFile();

  function touchJudgePresence(judgeId: string | null | undefined): void {
    if (!judgeId) return;
    judgeLastSeenAt.set(judgeId, Date.now());
    scheduleJudgeActiveSave();
  }

  function clearJudgePresence(judgeId: string | null | undefined): void {
    if (!judgeId) return;
    if (judgeLastSeenAt.delete(judgeId)) {
      flushJudgeActiveFile();
    }
  }
  const dharmaQuizClaims = {
    get(regId: string): DharmaQuizClaimRecord | undefined {
      return dharmaClaimsCache.get(regId);
    },
    set(regId: string, claim: DharmaQuizClaimRecord): void {
      dharmaClaimsCache.set(regId, claim);
      const regObj = appState.registrations.find((r) => r.id === regId);
      backendDriver.upsertDharmaClaim({
        registrationId: claim.registrationId,
        actorId: claim.actorId,
        judgeId: claim.judgeId,
        judgeName: claim.judgeName,
        competitionId: regObj?.competitionId || 'comp-7',
        level: regObj?.level || '',
        claimedAt: Date.parse(claim.claimedAt) || Date.now(),
        expiresAt: claim.expiresAt,
      });
    },
    delete(regId: string): boolean {
      const existed = dharmaClaimsCache.delete(regId);
      backendDriver.deleteDharmaClaim(regId);
      return existed;
    },
    forEach(cb: (claim: DharmaQuizClaimRecord, regId: string) => void): void {
      dharmaClaimsCache.forEach((v, k) => cb(v, k));
    },
  };
  const dharmaSseClients = new Set<Response>();

  function pruneDharmaClaims(): void {
    const now = Date.now();
    dharmaClaimsCache.forEach((claim, regId) => {
      if (!claim || claim.expiresAt <= now) {
        dharmaClaimsCache.delete(regId);
      }
    });
    backendDriver.purgeExpiredDharmaClaims(now);
  }

  function getClientDharmaClaims(): Record<string, DharmaQuizClaimRecord> {
    pruneDharmaClaims();
    const out: Record<string, DharmaQuizClaimRecord> = {};
    dharmaQuizClaims.forEach((claim, regId) => {
      out[regId] = claim;
    });
    return out;
  }

  function resolveDharmaActor(
    user: AppSessionUser,
    judge?: StoredAppJudge | null
  ): { actorId: string; judgeId: string; judgeName: string } {
    if (user.role === 'judge' && judge) {
      return {
        actorId: `judge:${judge.id}`,
        judgeId: judge.id,
        judgeName: judge.name,
      };
    }
    if (user.role === 'manager') {
      return {
        actorId: `manager:${user.userId || 'manager'}`,
        judgeId: 'manager',
        judgeName: user.displayName || 'ผู้จัดการแข่งขัน',
      };
    }
    return {
      actorId: `admin:${user.userId || 'admin'}`,
      judgeId: 'admin',
      judgeName: user.displayName || 'ผู้ดูแลระบบ',
    };
  }

  function findExistingDharmaGrader(regId: string): {
    hasGraded: boolean;
    actorId: string;
    judgeId: string;
    graderName: string;
    score: number | null;
    method: 'sheet' | 'manual' | null;
    gradedAt: string;
  } {
    const sheet = appState.dharmaQuizSheets[regId];
    if (sheet) {
      const fallbackActor =
        sheet.gradedByJudgeId === 'admin'
          ? 'admin:admin'
          : sheet.gradedByJudgeId === 'manager'
          ? 'manager:manager'
          : `judge:${sheet.gradedByJudgeId}`;
      return {
        hasGraded: true,
        actorId: sheet.gradedByActorId || fallbackActor,
        judgeId: sheet.gradedByJudgeId || '',
        graderName: sheet.gradedByName || 'กรรมการ',
        score: typeof sheet.score === 'number' ? sheet.score : null,
        method: 'sheet',
        gradedAt: sheet.gradedAt || '',
      };
    }
    const scMap = appState.scores[regId];
    if (scMap && typeof scMap === 'object') {
      const firstEntry = Object.entries(scMap).find(([, val]) => typeof val === 'number' && !Number.isNaN(val));
      if (firstEntry) {
        const [jid, val] = firstEntry;
        const jObj = appState.judges.find((j) => j.id === jid);
        const actorId =
          jid === 'admin' || jid === '__direct__'
            ? 'admin:admin'
            : jid === 'manager'
            ? 'manager:manager'
            : `judge:${jid}`;
        const graderName =
          jObj?.name ||
          (jid === 'manager' ? 'ผู้จัดการแข่งขัน' : jid === 'admin' || jid === '__direct__' ? 'ผู้ดูแลระบบ' : jid);
        return {
          hasGraded: true,
          actorId,
          judgeId: jid,
          graderName,
          score: Number(val),
          method: 'manual',
          gradedAt: '',
        };
      }
    }
    return {
      hasGraded: false,
      actorId: '',
      judgeId: '',
      graderName: '',
      score: null,
      method: null,
      gradedAt: '',
    };
  }

  function buildDharmaLivePayload() {
    const comp7RegIds = new Set(
      appState.registrations.filter((r) => r.competitionId === 'comp-7').map((r) => r.id)
    );
    const comp7Scores: Record<string, Record<string, number>> = {};
    const comp7CheckIns: Record<string, CheckInRecord> = {};
    const comp7AbsentRegs: Record<string, boolean> = {};
    const comp7EvalMeta: Record<string, EvalMetaRecord> = {};
    comp7RegIds.forEach((rId) => {
      if (appState.scores[rId]) comp7Scores[rId] = appState.scores[rId];
      if (appState.checkIns[rId]) comp7CheckIns[rId] = appState.checkIns[rId];
      if (appState.absentRegs[rId]) comp7AbsentRegs[rId] = true;
    });
    Object.entries(appState.evalMeta || {}).forEach(([k, v]) => {
      if (k.startsWith('comp-7__') && v) comp7EvalMeta[k] = v;
    });
    return {
      dharmaQuizClaims: getClientDharmaClaims(),
      dharmaQuizSheets: appState.dharmaQuizSheets,
      dharmaQuizConfigs: appState.dharmaQuizConfigs,
      comp7Scores,
      comp7CheckIns,
      comp7AbsentRegs,
      comp7EvalMeta,
      ts: Date.now(),
    };
  }

  function broadcastDharmaSync(): void {
    if (dharmaSseClients.size === 0) return;
    const payloadStr = `event: dharma-sync\ndata: ${JSON.stringify(buildDharmaLivePayload())}\n\n`;
    dharmaSseClients.forEach((clientRes) => {
      try {
        clientRes.write(payloadStr);
      } catch {
        dharmaSseClients.delete(clientRes);
      }
    });
  }

  function releaseDharmaClaimsByActor(actorId: string): boolean {
    let changed = false;
    dharmaQuizClaims.forEach((claim, regId) => {
      if (claim.actorId === actorId) {
        dharmaQuizClaims.delete(regId);
        changed = true;
      }
    });
    return changed;
  }

  function pruneActiveVisitors(): number {
    const now = Date.now();
    activeVisitors.forEach((lastSeen, vid) => {
      if (now - lastSeen > VISITOR_ACTIVE_TTL_MS) {
        activeVisitors.delete(vid);
      }
    });
    return activeVisitors.size;
  }

  function getClientVisitorStats() {
    const today = getBangkokDateString();
    const vs = appState.visitorStats || createDefaultVisitorStats();
    const isSameDay = vs.todayDate === today;
    return {
      totalVisits: vs.totalVisits || 0,
      todayVisits: isSameDay ? (vs.todayVisits || 0) : (vs.dailyCounts?.[today] || 0),
      todayDate: today,
      onlineCount: pruneActiveVisitors(),
      dailyCounts: vs.dailyCounts || {},
      updatedAt: vs.updatedAt || '',
    };
  }

  const JUDGE_PIN_MAX_ATTEMPTS = 5;
  const JUDGE_PIN_LOCK_MS = 5 * 60 * 1000;
  const judgePinFailures = new Map<string, { count: number; lockedUntil: number }>();

  function getJudgePinLockRemainingMs(judgeId: string): number {
    const rec = judgePinFailures.get(judgeId);
    if (!rec) return 0;
    const rem = rec.lockedUntil - Date.now();
    if (rem <= 0) {
      if (rec.lockedUntil > 0) {
        judgePinFailures.delete(judgeId);
      }
      return 0;
    }
    return rem;
  }

  function recordJudgePinFailure(judgeId: string): { count: number; lockedUntil: number } {
    const prev = judgePinFailures.get(judgeId);
    const now = Date.now();
    const baseCount = prev && (!prev.lockedUntil || prev.lockedUntil > now) ? prev.count : 0;
    const nextCount = baseCount + 1;
    const lockedUntil = nextCount >= JUDGE_PIN_MAX_ATTEMPTS ? now + JUDGE_PIN_LOCK_MS : 0;
    const next = { count: nextCount, lockedUntil };
    judgePinFailures.set(judgeId, next);
    return next;
  }

  function clearJudgePinFailures(judgeId: string): void {
    judgePinFailures.delete(judgeId);
  }

  function findJudgeByQrToken(token: string): StoredAppJudge | null {
    const targetBuf = Buffer.from(token, 'utf-8');
    let matched: StoredAppJudge | null = null;
    for (const j of appState.judges) {
      const jt = String(j.qrToken || '');
      if (!jt) continue;
      const candBuf = Buffer.from(jt, 'utf-8');
      if (candBuf.length === targetBuf.length && crypto.timingSafeEqual(candBuf, targetBuf)) {
        matched = j;
      }
    }
    return matched;
  }

  const SESSION_TTL_SEC = 60 * 60 * 12;

  function signAppToken(sessionUser: AppSessionUser): string {
    const payload = { user: sessionUser, exp: Date.now() + SESSION_TTL_SEC * 1000 };
    const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
    const sig = crypto.createHmac('sha256', sessionSecret).update(`app:${encoded}`).digest('base64url');
    return `${encoded}.${sig}`;
  }

  function verifyAppToken(token: string): AppSessionUser | null {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;
    const expected = crypto.createHmac('sha256', sessionSecret).update(`app:${encoded}`).digest('base64url');
    const sigBuf = Buffer.from(sig, 'utf-8');
    const expBuf = Buffer.from(expected, 'utf-8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as { user: AppSessionUser; exp: number };
      if (!parsed.exp || parsed.exp < Date.now()) return null;
      return parsed.user;
    } catch {
      return null;
    }
  }

  function isHttpsRequest(req: Request): boolean {
    const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
    return Boolean(req.secure || proto.includes('https') || req.headers['x-forwarded-ssl'] === 'on');
  }

  function buildCookieSameSite(req: Request): string {
    const isHttps = isHttpsRequest(req);
    const secFetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
    if (isHttps && secFetchSite === 'cross-site') {
      return 'SameSite=None; Secure; Partitioned';
    }
    return isHttps ? 'SameSite=Lax; Secure' : 'SameSite=Lax';
  }

  function setSessionCookie(req: Request, res: Response, token: string): void {
    // Omit Max-Age/Expires so the cookie behaves as a Browser Session Cookie (auto-clears on browser close)
    const attrs = [
      `${COOKIE_NAME}=${encodeURIComponent(token)}`,
      'Path=/',
      'HttpOnly',
      buildCookieSameSite(req),
    ];
    res.setHeader('Set-Cookie', attrs.join('; '));
  }

  function clearSessionCookie(req: Request, res: Response): void {
    const attrs = [
      `${COOKIE_NAME}=`,
      'Path=/',
      'HttpOnly',
      'Max-Age=0',
      buildCookieSameSite(req),
    ];
    res.setHeader('Set-Cookie', attrs.join('; '));
  }

  function getSessionFromReq(req: Request, isMutation: boolean): AppSessionUser {
    const guest: AppSessionUser = {
      role: 'guest',
      userId: null,
      displayName: 'ผู้เยี่ยมชมทั่วไป',
      schoolId: null,
      judgeId: null,
    };

    const candidates: string[] = [];

    const xAppToken = typeof req.headers['x-app-token'] === 'string' ? req.headers['x-app-token'].trim() : '';
    if (xAppToken) {
      candidates.push(xAppToken);
    }

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const bearer = authHeader.slice(7).trim();
      if (bearer && !candidates.includes(bearer)) {
        candidates.push(bearer);
      }
    }

    if (!isMutation && typeof req.query?.token === 'string' && req.query.token.trim()) {
      const qTok = req.query.token.trim();
      if (!candidates.includes(qTok)) {
        candidates.push(qTok);
      }
    }

    const cookies = parseCookies(req.headers.cookie);
    const cookieToken = cookies[COOKIE_NAME] || '';
    if (cookieToken && (!isMutation || req.headers['x-requested-with'] === 'XMLHttpRequest')) {
      if (!candidates.includes(cookieToken)) {
        candidates.push(cookieToken);
      }
    }

    let verified: AppSessionUser | null = null;
    for (const cand of candidates) {
      const parsed = verifyAppToken(cand);
      if (parsed) {
        verified = parsed;
        break;
      }
    }
    if (!verified) return guest;

    // Validate active record
    if (verified.role === 'school') {
      const found = appState.schools.find((s) => s.id === verified.schoolId);
      if (!found) return guest;
      return { ...verified, displayName: found.name };
    }
    if (verified.role === 'judge') {
      const found = appState.judges.find((j) => j.id === verified.judgeId);
      if (!found) return guest;
      touchJudgePresence(found.id);
      return { ...verified, displayName: found.name };
    }
    if (verified.role === 'manager') {
      const found = appState.managers.find((m) => m.id === verified.userId);
      if (!found) return guest;
      return { ...verified, displayName: found.name };
    }
    if (verified.role === 'registrar') {
      const found = appState.registrars.find((r) => r.id === verified.userId);
      if (!found) return guest;
      return { ...verified, displayName: found.name };
    }
    if (verified.role === 'admin') {
      return { ...verified, displayName: appState.adminCredentials.displayName };
    }
    return guest;
  }

  function normalizeCategory(raw: unknown): UploadCategory {
    const val = String(raw || '').trim().toLowerCase();
    return (UPLOAD_CATEGORIES as readonly string[]).includes(val) ? (val as UploadCategory) : 'students';
  }

  function isSafeUploadUrl(url: string): boolean {
    return /^\/uploads\/(?:(?:students|coaches|judges|backgrounds|announcements)\/)?[a-zA-Z0-9_\-]+\.(png|jpg|jpeg|gif|webp|mp4|webm|mov|m4v)$/i.test(url.trim());
  }

  function saveImageToUploadFolder(dataUrl: string, category: UploadCategory, prefix: string): string {
    const trimmed = String(dataUrl || '').trim();
    if (!trimmed) return '';
    if (isSafeUploadUrl(trimmed)) return trimmed;

    const match = trimmed.match(/^data:image\/(png|jpeg|jpg|gif|webp);base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) return '';

    const buffer = Buffer.from(match[2], 'base64');
    if (!buffer.length || buffer.length > 6 * 1024 * 1024) {
      return '';
    }
    const detectedExt = detectImageExtension(buffer);
    if (!detectedExt) return '';

    const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '') || 'img';
    const filename = `${safePrefix}_${crypto.randomBytes(8).toString('hex')}.${detectedExt}`;
    const catDir = path.resolve(uploadsDir, category);
    fs.mkdirSync(catDir, { recursive: true });
    const targetPath = path.resolve(catDir, filename);
    if (!targetPath.startsWith(catDir + path.sep)) return '';
    fs.writeFileSync(targetPath, buffer);
    return `/uploads/${category}/${filename}`;
  }

  function saveVideoToUploadFolder(buffer: Buffer): string {
    if (!buffer.length || buffer.length > 50 * 1024 * 1024) {
      return '';
    }
    const detected = detectVideoFileType(buffer);
    if (!detected) return '';
    const filename = `ann_${crypto.randomBytes(8).toString('hex')}.${detected.ext}`;
    const annDir = path.resolve(uploadsDir, 'announcements');
    fs.mkdirSync(annDir, { recursive: true });
    const targetPath = path.resolve(annDir, filename);
    if (!targetPath.startsWith(annDir + path.sep)) return '';
    fs.writeFileSync(targetPath, buffer);
    return `/uploads/announcements/${filename}`;
  }

  function saveDocumentToUploadFolder(
    dataUrl: string,
    key: DocumentKey
  ): { fileUrl: string; mimeType: string; ext: string; fileSize: number } | null {
    const trimmed = String(dataUrl || '').trim();
    const match = trimmed.match(/^data:(?:application\/(?:pdf|x-pdf|octet-stream)|image\/(?:png|jpeg|jpg|gif|webp))?;base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) return null;

    const buffer = Buffer.from(match[1], 'base64');
    if (!buffer.length || buffer.length > 15 * 1024 * 1024) {
      return null;
    }
    const detected = detectDocumentFileType(buffer);
    if (!detected) return null;

    const filename = `doc_${key}_${crypto.randomBytes(8).toString('hex')}.${detected.ext}`;
    const docsDir = path.resolve(uploadsDir, 'documents');
    fs.mkdirSync(docsDir, { recursive: true });
    const targetPath = path.resolve(docsDir, filename);
    if (!targetPath.startsWith(docsDir + path.sep)) return null;
    fs.writeFileSync(targetPath, buffer);
    return {
      fileUrl: `/uploads/documents/${filename}`,
      mimeType: detected.mime,
      ext: detected.ext,
      fileSize: buffer.length,
    };
  }

  function sanitizeDownloadFilename(rawName: string, fallbackBase: string, ext: string): string {
    const cleaned = path.basename(String(rawName || '')).replace(/[\r\n"\\/:*?<>|]+/g, '_').trim();
    const base = cleaned || fallbackBase;
    const expectedExt = `.${ext.toLowerCase()}`;
    return base.toLowerCase().endsWith(expectedExt) ? base : `${base}${expectedExt}`;
  }

  function deleteUploadIfUnused(url: string): void {
    const trimmed = String(url || '').trim();
    const match = trimmed.match(/^\/uploads\/(?:(students|coaches|judges|backgrounds|documents|announcements)\/)?([a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp|pdf|mp4|webm|mov|m4v))$/i);
    if (!match) return;

    const serialized = JSON.stringify({
      backgrounds: appState.backgrounds,
      documents: appState.documents,
      announcements: appState.announcementBoard.items.map((a) => a.mediaUrl),
      judges: appState.judges.map((j) => j.photoUrl),
      organizingCommittee: (appState.organizingCommittee || []).map((m) => m.photoUrl),
      registrations: appState.registrations.map((r) => ({
        s: r.students.map((st) => st.photoUrl),
        c: r.coaches.map((co) => co.photoUrl),
      })),
    });
    if (serialized.includes(trimmed)) return;

    const sub = match[1] ? match[1].toLowerCase() : '';
    const target = sub
      ? path.resolve(uploadsDir, sub, path.basename(match[2]))
      : path.resolve(uploadsDir, path.basename(match[2]));
    if (!target.startsWith(uploadsDir + path.sep)) return;
    if (fs.existsSync(target) && fs.statSync(target).isFile()) {
      try {
        fs.unlinkSync(target);
      } catch {
        // ignore cleanup error
      }
    }
  }

  function collectActiveUploadSet(): Set<string> {
    const active = new Set<string>();
    const add = (val: unknown) => {
      const s = String(val || '').trim();
      if (s.startsWith('/uploads/')) active.add(s);
    };
    Object.values(appState.backgrounds).forEach(add);
    Object.values(appState.documents).forEach((d) => add(d?.fileUrl));
    (appState.announcementBoard?.items || []).forEach((a) => add(a?.mediaUrl));
    appState.judges.forEach((j) => add(j.photoUrl));
    (appState.organizingCommittee || []).forEach((m) => add(m.photoUrl));
    appState.registrations.forEach((r) => {
      r.students.forEach((st) => add(st.photoUrl));
      r.coaches.forEach((co) => add(co.photoUrl));
    });
    return active;
  }

  function pruneOrphanPersonUploads(graceMs = 30 * 60 * 1000, includeAllCategories = false): number {
    const active = collectActiveUploadSet();
    const targetCats: readonly UploadCategory[] = includeAllCategories
      ? UPLOAD_CATEGORIES
      : ['students', 'coaches', 'judges'];
    const now = Date.now();
    let removedCount = 0;

    for (const cat of targetCats) {
      const dir = path.resolve(uploadsDir, cat);
      if (!fs.existsSync(dir)) continue;
      for (const name of fs.readdirSync(dir)) {
        const full = path.resolve(dir, name);
        if (!full.startsWith(dir + path.sep)) continue;
        let stat: fs.Stats;
        try {
          stat = fs.statSync(full);
        } catch {
          continue;
        }
        if (!stat.isFile()) continue;
        const urlPath = `/uploads/${cat}/${name}`;
        if (active.has(urlPath)) continue;
        if (graceMs > 0 && now - stat.mtimeMs < graceMs) continue;
        try {
          fs.unlinkSync(full);
          removedCount += 1;
        } catch {
          // ignore cleanup error
        }
      }
    }
    return removedCount;
  }

  function extractUploadCategoryFromUrl(url: string): UploadCategory | null {
    const match = String(url || '')
      .trim()
      .match(/^\/uploads\/(students|coaches|judges|backgrounds|announcements)\/[a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp|mp4|webm|mov|m4v)$/i);
    if (!match) return null;
    return match[1].toLowerCase() as UploadCategory;
  }

  function isUserAllowedForImageCategory(user: AppSessionUser, category: UploadCategory): boolean {
    if (category === 'backgrounds' || category === 'announcements') return user.role === 'admin';
    if (category === 'judges') return user.role === 'admin' || user.role === 'judge';
    if (category === 'students' || category === 'coaches') {
      return user.role === 'admin' || user.role === 'manager' || user.role === 'registrar' || user.role === 'school';
    }
    return false;
  }

  function getStorageStats() {
    const categories: Record<string, { files: number; bytes: number }> = {};
    let totalUploadFiles = 0;
    let totalUploadBytes = 0;

    for (const cat of UPLOAD_CATEGORIES) {
      const dir = path.resolve(uploadsDir, cat);
      let files = 0;
      let bytes = 0;
      if (fs.existsSync(dir)) {
        for (const name of fs.readdirSync(dir)) {
          const full = path.resolve(dir, name);
          if (fs.statSync(full).isFile()) {
            files += 1;
            bytes += fs.statSync(full).size;
          }
        }
      }
      categories[cat] = { files, bytes };
      totalUploadFiles += files;
      totalUploadBytes += bytes;
    }

    return {
      engine: backendDriver.engine,
      totalUploadFiles,
      totalUploadBytes,
      categories,
      collections: {
        schools: appState.schools.length,
        judges: appState.judges.length,
        managers: appState.managers.length,
        registrars: appState.registrars.length,
        registrations: appState.registrations.length,
        schedules: Object.keys(appState.schedules).length,
        scores: Object.keys(appState.scores).length,
      },
    };
  }

  function sanitizeSupportChatToken(raw: unknown): string {
    const val = String(raw || '').trim();
    return /^[A-Za-z0-9_-]{16,80}$/.test(val) ? val : '';
  }

  function resolveSupportChatIdentity(
    sessionUser: AppSessionUser,
    rawChatToken?: unknown
  ): {
    isAdmin: boolean;
    ownerKey: string;
    senderRole: 'guest' | SupportChatAccountRole;
    senderName: string;
    senderMeta: string;
  } {
    if (sessionUser.role === 'admin') {
      return {
        isAdmin: true,
        ownerKey: 'admin',
        senderRole: 'guest',
        senderName: sessionUser.displayName || 'ผู้ดูแลระบบ',
        senderMeta: 'ผู้ดูแลระบบ',
      };
    }
    if (sessionUser.role === 'school' && sessionUser.schoolId) {
      const sch = appState.schools.find((s) => s.id === sessionUser.schoolId);
      if (sch) {
        return {
          isAdmin: false,
          ownerKey: `school:${sch.id}`,
          senderRole: 'school',
          senderName: sch.name,
          senderMeta: `รหัสสถานศึกษา ${sch.schoolCode}${sch.phone ? ` • โทร ${sch.phone}` : ''}`,
        };
      }
    }
    if (sessionUser.role === 'judge' && sessionUser.judgeId) {
      const jdg = appState.judges.find((j) => j.id === sessionUser.judgeId);
      if (jdg) {
        return {
          isAdmin: false,
          ownerKey: `judge:${jdg.id}`,
          senderRole: 'judge',
          senderName: jdg.name,
          senderMeta: `${jdg.username}${jdg.phone ? ` • โทร ${jdg.phone}` : ''}`,
        };
      }
    }
    if (sessionUser.role === 'manager' && sessionUser.userId) {
      const mgr = appState.managers.find((m) => m.id === sessionUser.userId);
      if (mgr) {
        return {
          isAdmin: false,
          ownerKey: `manager:${mgr.id}`,
          senderRole: 'manager',
          senderName: mgr.name,
          senderMeta: `${mgr.username}${mgr.phone ? ` • โทร ${mgr.phone}` : ''}`,
        };
      }
    }
    if (sessionUser.role === 'registrar' && sessionUser.userId) {
      const reg = appState.registrars.find((r) => r.id === sessionUser.userId);
      if (reg) {
        return {
          isAdmin: false,
          ownerKey: `registrar:${reg.id}`,
          senderRole: 'registrar',
          senderName: reg.name,
          senderMeta: `${reg.username}${reg.phone ? ` • โทร ${reg.phone}` : ''}`,
        };
      }
    }
    const cleanTok = sanitizeSupportChatToken(rawChatToken);
    return {
      isAdmin: false,
      ownerKey: cleanTok ? `guest:${cleanTok}` : '',
      senderRole: 'guest',
      senderName: 'ผู้เยี่ยมชม / ผู้ติดต่อ',
      senderMeta: 'ผู้ติดต่อทั่วไป',
    };
  }

  function buildSupportChatStateForCaller(sessionUser: AppSessionUser, rawChatToken?: unknown) {
    const isAdmin = sessionUser.role === 'admin';
    if (isAdmin) {
      const sorted = [...(appState.supportThreads || [])].sort((a, b) =>
        String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
      );
      const unreadAdmin = sorted.reduce((acc, t) => acc + Math.max(0, Number(t.unreadByAdmin || 0)), 0);
      return {
        supportThreads: sorted,
        supportThread: null as SupportChatThread | null,
        supportChatUnreadAdmin: unreadAdmin,
        supportChatUnreadUser: 0,
      };
    }
    const ident = resolveSupportChatIdentity(sessionUser, rawChatToken);
    const myThread = ident.ownerKey
      ? (appState.supportThreads || []).find((t) => t.ownerKey === ident.ownerKey) || null
      : null;
    return {
      supportThreads: [] as SupportChatThread[],
      supportThread: myThread,
      supportChatUnreadAdmin: 0,
      supportChatUnreadUser: myThread ? Math.max(0, Number(myThread.unreadByUser || 0)) : 0,
    };
  }

  function buildClientState(sessionUser: AppSessionUser, rawChatToken?: unknown) {
    const isAdmin = sessionUser.role === 'admin';
    const supportView = buildSupportChatStateForCaller(sessionUser, rawChatToken);
    const visibleDocuments = Object.fromEntries(
      DOCUMENT_KEYS.map((k) => {
        const item = appState.documents[k];
        if (!isAdmin && item && item.visible === false) {
          return [
            k,
            {
              key: k,
              title: item.title,
              fileUrl: '',
              fileName: '',
              mimeType: '',
              fileSize: 0,
              updatedAt: '',
              visible: false,
              downloadCount: 0,
              previewCount: 0,
            },
          ];
        }
        return [
          k,
          {
            ...item,
            downloadCount: Math.max(0, Math.floor(Number(item?.downloadCount || 0))),
            previewCount: Math.max(0, Math.floor(Number(item?.previewCount || 0))),
          },
        ];
      })
    ) as Record<DocumentKey, AppDocumentRecord>;
    return {
      authSession: sessionUser,
      adminCredentials: {
        username: isAdmin ? appState.adminCredentials.username : '',
        password: '',
        displayName: appState.adminCredentials.displayName,
      },
      registrationOpen: appState.registrationOpen,
      newsTicker: mergeNewsTicker(appState.newsTicker),
      announcementBoard: (() => {
        const board = mergeAnnouncementBoard(appState.announcementBoard);
        if (isAdmin) return board;
        return {
          enabled: board.enabled,
          items: board.enabled ? board.items.filter((it) => it.visible !== false) : [],
        };
      })(),
      eventConfig: mergeEventConfig(appState.eventConfig),
      certNumberConfig: mergeCertNumberConfig(appState.certNumberConfig),
      menuPermissions: appState.menuPermissions,
      backgrounds: appState.backgrounds,
      documents: visibleDocuments,
      schools: appState.schools.map((s) => ({
        id: s.id,
        schoolCode: s.schoolCode,
        password: '',
        name: s.name,
        director: s.director,
        phone: s.phone,
        subdistrict: s.subdistrict || '',
        district: s.district || '',
        province: s.province || '',
        postalCode: s.postalCode || '',
      })),
      judges: appState.judges.map((j) => {
        const canViewOwnQr = isAdmin || (sessionUser.role === 'judge' && sessionUser.judgeId === j.id);
        const canViewActivity =
          isAdmin || sessionUser.role === 'manager' || (sessionUser.role === 'judge' && sessionUser.judgeId === j.id);
        const seenMs = canViewActivity ? judgeLastSeenAt.get(j.id) : undefined;
        const isOnline = typeof seenMs === 'number' && Date.now() - seenMs <= JUDGE_ONLINE_TTL_MS;
        return {
          id: j.id,
          username: j.username,
          password: '',
          name: j.name,
          phone: canViewOwnQr ? (j.phone || '') : '',
          position: j.position,
          competitionId: j.competitionId,
          level: j.level,
          photoUrl: j.photoUrl,
          schoolId: j.schoolId || '',
          qrToken: canViewOwnQr ? (j.qrToken || '') : '',
          hasPin: Boolean(j.pinHash),
          ...(canViewActivity
            ? {
                lastLoginAt: j.lastLoginAt || '',
                lastLoginMethod: j.lastLoginMethod || undefined,
                loginCount: typeof j.loginCount === 'number' ? j.loginCount : 0,
                lastSeenAt: typeof seenMs === 'number' ? new Date(seenMs).toISOString() : '',
                isOnline,
              }
            : {}),
        };
      }),
      managers: isAdmin
        ? appState.managers.map((m) => ({
            id: m.id,
            username: m.username,
            password: '',
            name: m.name,
            phone: m.phone,
          }))
        : [],
      registrars: isAdmin
        ? appState.registrars.map((r) => ({
            id: r.id,
            username: r.username,
            password: '',
            name: r.name,
            phone: r.phone,
          }))
        : [],
      organizingCommittee:
        isAdmin || sessionUser.role === 'manager'
          ? (appState.organizingCommittee || []).map((m) => ({
              id: m.id,
              name: m.name,
              position: m.position,
              duty: m.duty || '',
              organization: m.organization || '',
              phone: m.phone || '',
              photoUrl: m.photoUrl || '',
              createdAt: m.createdAt || '',
            }))
          : [],
      schedules: appState.schedules,
      registrations: appState.registrations,
      scores: appState.scores,
      scoreCriteriaDetails: appState.scoreCriteriaDetails,
      roundScores: appState.roundScores,
      roundScoreCriteriaDetails: appState.roundScoreCriteriaDetails,
      checkIns: appState.checkIns,
      trophyCheckIns: appState.trophyCheckIns,
      visitorStats: getClientVisitorStats(),
      evalMeta: appState.evalMeta,
      absentRegs: appState.absentRegs,
      recusedJudges: appState.recusedJudges,
      tieBreakNotes: appState.tieBreakNotes,
      dharmaQuizConfigs: (() => {
        const isDharmaGrader =
          isAdmin ||
          sessionUser.role === 'manager' ||
          (sessionUser.role === 'judge' &&
            Boolean(sessionUser.judgeId) &&
            appState.judges.find((j) => j.id === sessionUser.judgeId)?.competitionId === 'comp-7');
        if (isDharmaGrader) {
          return appState.dharmaQuizConfigs;
        }
        const safeConfigs: Record<string, any> = {};
        Object.entries(appState.dharmaQuizConfigs || {}).forEach(([k, cfg]) => {
          if (!cfg) return;
          safeConfigs[k] = {
            questionCount: cfg.questionCount,
            pointsPerQuestion: cfg.pointsPerQuestion,
            choiceStyle: cfg.choiceStyle,
            answerKey: [],
            answerKeyConfiguredCount: Array.isArray(cfg.answerKey) ? cfg.answerKey.filter(Boolean).length : 0,
            updatedAt: cfg.updatedAt,
            updatedBy: cfg.updatedBy,
          };
        });
        return safeConfigs;
      })(),
      dharmaQuizSheets: (() => {
        const isDharmaGrader =
          isAdmin ||
          sessionUser.role === 'manager' ||
          (sessionUser.role === 'judge' &&
            Boolean(sessionUser.judgeId) &&
            appState.judges.find((j) => j.id === sessionUser.judgeId)?.competitionId === 'comp-7');
        return isDharmaGrader ? appState.dharmaQuizSheets : {};
      })(),
      dharmaQuizClaims: (() => {
        const isDharmaGrader =
          isAdmin ||
          sessionUser.role === 'manager' ||
          (sessionUser.role === 'judge' &&
            Boolean(sessionUser.judgeId) &&
            appState.judges.find((j) => j.id === sessionUser.judgeId)?.competitionId === 'comp-7');
        return isDharmaGrader ? getClientDharmaClaims() : {};
      })(),
      competitionOrders: appState.competitionOrders,
      customCriteriaByComp: appState.customCriteriaByComp,
      storageStats: isAdmin ? getStorageStats() : null,
      isDefaultAdminPassword: isAdmin
        ? verifySecret(process.env.ADMIN_PASSCODE || 'admin258456', appState.adminCredentials.passwordHash)
        : false,
      supportThreads: supportView.supportThreads,
      supportThread: supportView.supportThread,
      supportChatUnreadAdmin: supportView.supportChatUnreadAdmin,
      supportChatUnreadUser: supportView.supportChatUnreadUser,
    };
  }

  function removeRegFromCompetitionOrders(regId: string): void {
    Object.keys(appState.competitionOrders || {}).forEach((orderKey) => {
      const rec = appState.competitionOrders[orderKey];
      if (!rec || !Array.isArray(rec.order)) return;
      if (!rec.order.includes(regId)) return;
      const filtered = rec.order.filter((id) => id !== regId);
      if (filtered.length === 0) {
        delete appState.competitionOrders[orderKey];
      } else {
        appState.competitionOrders[orderKey] = {
          ...rec,
          order: filtered,
        };
      }
    });
  }

  function isJudgeOwnSchoolRestricted(
    judge?: { schoolId?: string; competitionId?: string } | null,
    reg?: { schoolId?: string; competitionId?: string } | null
  ): boolean {
    if (!judge || !reg) return false;
    if (!judge.schoolId || !reg.schoolId) return false;
    if (reg.competitionId === 'comp-7') return false;
    return judge.schoolId === reg.schoolId;
  }

  function buildExcludedJudgesForReg(
    reg: Pick<AppRegistration, 'id' | 'schoolId' | 'competitionId'>,
    judgeById: Map<string, StoredAppJudge>
  ): Record<string, boolean> | undefined {
    const rec = appState.recusedJudges[reg.id];
    if (reg.competitionId === 'comp-7' || !reg.schoolId) {
      return rec;
    }
    let merged: Record<string, boolean> | undefined = rec ? { ...rec } : undefined;
    judgeById.forEach((j, jid) => {
      if (isJudgeOwnSchoolRestricted(j, reg)) {
        if (!merged) merged = {};
        merged[jid] = true;
      }
    });
    return merged;
  }

  function calcNormalizedAvg100(
    scoresObj?: Record<string, number>,
    recusedMap?: Record<string, boolean>
  ): { average100: number; judgeCount: number } {
    if (!scoresObj) return { average100: 0, judgeCount: 0 };
    const vals = Object.entries(scoresObj)
      .filter(([jid, v]) => !recusedMap?.[jid] && typeof v === 'number' && !Number.isNaN(v))
      .map(([, v]) => v);
    if (vals.length === 0) return { average100: 0, judgeCount: 0 };
    const rawSum = vals.reduce((acc, cur) => acc + cur, 0);
    return { average100: Number((rawSum / vals.length).toFixed(2)), judgeCount: vals.length };
  }

  function computeAppQualifyingRankLookup(compId: string, level: string): Record<string, number> {
    const normalizedLevel = String(level || '').trim();
    const levelRegs = appState.registrations.filter(
      (r) => r.competitionId === compId && String(r.level || '').trim() === normalizedLevel
    );
    const judgeById = new Map(appState.judges.map((j) => [j.id, j]));
    const baseItems = levelRegs.map((reg, idx) => {
      const isAbsent = Boolean(appState.absentRegs[reg.id]);
      const excludedForReg = buildExcludedJudgesForReg(reg, judgeById);
      const rs = appState.roundScores[reg.id] || {};
      const finalScores = isAbsent ? {} : rs.final || {};
      const hasRoundStore = Boolean(appState.roundScores[reg.id]);
      const qualScores = isAbsent
        ? {}
        : rs.qualifying || (!hasRoundStore || Object.keys(finalScores).length === 0 ? appState.scores[reg.id] || {} : {});
      const qualCalc = calcNormalizedAvg100(qualScores, excludedForReg);
      return { reg, idx, isAbsent, qualCalc };
    });

    const qualifyingRanked = baseItems
      .filter((it) => !it.isAbsent && it.qualCalc.judgeCount > 0)
      .sort((a, b) =>
        b.qualCalc.average100 !== a.qualCalc.average100
          ? b.qualCalc.average100 - a.qualCalc.average100
          : a.idx - b.idx
      );
    const qRankMap: Record<string, number> = {};
    qualifyingRanked.forEach((it, qIdx) => {
      qRankMap[it.reg.id] = qIdx + 1;
    });
    return qRankMap;
  }

  function getAppFinalistLimit(compId: string, level: string): FinalistLimit {
    const levelTrim = String(level || '').trim();
    const meta = appState.evalMeta[`${compId}__${level}`] || appState.evalMeta[`${compId}__${levelTrim}`];
    return normalizeFinalistLimit(meta?.finalistLimit);
  }

  function computeAppTop5Ties(compId: string, level: string): {
    hasTop5Tie: boolean;
    summaryText: string;
    totalRegs: number;
    pendingCount: number;
    missingFinalCount: number;
    finalistLimit: FinalistLimit;
  } {
    const normalizedLevel = String(level || '').trim();
    const levelRegs = appState.registrations.filter(
      (r) => r.competitionId === compId && String(r.level || '').trim() === normalizedLevel
    );
    const judgeById = new Map(appState.judges.map((j) => [j.id, j]));
    const isTwoRound = isTwoRoundCompetition(compId);
    const finalistLimit = isTwoRound ? getAppFinalistLimit(compId, level) : 10;
    const isDharmaQuiz = compId === 'comp-7';

    const scoredEntries: Array<{ reg: AppRegistration; score: number }> = [];
    let pendingCount = 0;
    let missingFinalCount = 0;

    if (!isTwoRound) {
      const items = levelRegs
        .map((reg, idx) => {
          if (appState.absentRegs[reg.id]) return null;
          const excludedForReg = buildExcludedJudgesForReg(reg, judgeById);
          const rawScores = appState.scores[reg.id] || {};
          const filtered: Record<string, number> = {};
          Object.entries(rawScores).forEach(([jid, val]) => {
            if (excludedForReg?.[jid]) return;
            filtered[jid] = val;
          });
          if (isDharmaQuiz) {
            const vals = Object.values(filtered).filter((v) => typeof v === 'number' && !Number.isNaN(v));
            if (vals.length === 0) {
              pendingCount += 1;
              return null;
            }
            return { reg, idx, score: Number(vals[0].toFixed(2)) };
          }
          const calc = calcNormalizedAvg100(filtered, excludedForReg);
          if (calc.judgeCount === 0) {
            pendingCount += 1;
            return null;
          }
          return { reg, idx, score: calc.average100 };
        })
        .filter((x): x is { reg: AppRegistration; idx: number; score: number } => Boolean(x))
        .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx));

      items.forEach((it) => scoredEntries.push({ reg: it.reg, score: it.score }));
    } else {
      const baseItems = levelRegs.map((reg, idx) => {
        const isAbsent = Boolean(appState.absentRegs[reg.id]);
        const excludedForReg = buildExcludedJudgesForReg(reg, judgeById);
        const rs = appState.roundScores[reg.id] || {};
        const finalScores = isAbsent ? {} : rs.final || {};
        const hasRoundStore = Boolean(appState.roundScores[reg.id]);
        const qualScores = isAbsent
          ? {}
          : rs.qualifying || (!hasRoundStore || Object.keys(finalScores).length === 0 ? appState.scores[reg.id] || {} : {});
        const qualCalc = calcNormalizedAvg100(qualScores, excludedForReg);
        const finalCalc = calcNormalizedAvg100(finalScores, excludedForReg);
        return { reg, idx, isAbsent, qualCalc, finalCalc };
      });

      const qualifyingRanked = baseItems
        .filter((it) => !it.isAbsent && it.qualCalc.judgeCount > 0)
        .sort((a, b) =>
          b.qualCalc.average100 !== a.qualCalc.average100
            ? b.qualCalc.average100 - a.qualCalc.average100
            : a.idx - b.idx
        );
      const qRankMap: Record<string, number> = {};
      qualifyingRanked.forEach((it, qIdx) => {
        qRankMap[it.reg.id] = qIdx + 1;
      });
      const hasAnyQual = qualifyingRanked.length > 0;

      const finalTop10: Array<{ reg: AppRegistration; idx: number; score: number; qualAvg: number; hasFinal: number }> = [];
      const qualRest: Array<{ reg: AppRegistration; idx: number; score: number }> = [];

      baseItems.forEach((it) => {
        if (it.isAbsent) return;
        const hasQual = it.qualCalc.judgeCount > 0;
        const hasFinal = it.finalCalc.judgeCount > 0;
        if (!hasQual && !hasFinal) {
          pendingCount += 1;
          return;
        }
        const qRank = qRankMap[it.reg.id] ?? null;
        const isTop10 = (qRank !== null && qRank <= finalistLimit) || (!hasAnyQual && hasFinal);
        if (isTop10) {
          finalTop10.push({
            reg: it.reg,
            idx: it.idx,
            score: hasFinal ? it.finalCalc.average100 : it.qualCalc.average100,
            qualAvg: it.qualCalc.average100,
            hasFinal: hasFinal ? 1 : 0,
          });
        } else {
          qualRest.push({ reg: it.reg, idx: it.idx, score: it.qualCalc.average100 });
        }
      });

      const someFinalScored = finalTop10.some((it) => it.hasFinal === 1);
      if (someFinalScored) {
        missingFinalCount = finalTop10.filter((it) => it.hasFinal === 0).length;
      }

      finalTop10.sort((a, b) => {
        if (b.hasFinal !== a.hasFinal) return b.hasFinal - a.hasFinal;
        if (b.score !== a.score) return b.score - a.score;
        if (b.qualAvg !== a.qualAvg) return b.qualAvg - a.qualAvg;
        return a.idx - b.idx;
      });
      qualRest.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx));

      [...finalTop10, ...qualRest].forEach((it) => scoredEntries.push({ reg: it.reg, score: it.score }));
    }

    const groupsMap = new Map<string, { scoreText: string; firstIdx: number; regIds: string[]; schoolNames: string[] }>();
    scoredEntries.forEach((entry, idx) => {
      const scoreText = entry.score.toFixed(2);
      const schName = appState.schools.find((s) => s.id === entry.reg.schoolId)?.name || 'ไม่ระบุโรงเรียน';
      const existing = groupsMap.get(scoreText);
      if (existing) {
        existing.regIds.push(entry.reg.id);
        existing.schoolNames.push(schName);
      } else {
        groupsMap.set(scoreText, { scoreText, firstIdx: idx, regIds: [entry.reg.id], schoolNames: [schName] });
      }
    });

    const tieParts: string[] = [];
    groupsMap.forEach((grp) => {
      if (grp.regIds.length >= 2 && grp.firstIdx < 5) {
        tieParts.push(`คะแนน ${grp.scoreText} (${grp.schoolNames.join(', ')})`);
      }
    });

    return {
      hasTop5Tie: tieParts.length > 0,
      summaryText: tieParts.join(' / '),
      totalRegs: levelRegs.length,
      pendingCount,
      missingFinalCount,
      finalistLimit,
    };
  }

  function getRankedEntryForRegistration(regId: string): { reg: AppRegistration; rankNum: number; score: number } | null {
    const targetReg = appState.registrations.find((r) => r.id === regId);
    if (!targetReg || appState.absentRegs[targetReg.id]) return null;
    const compId = targetReg.competitionId;
    const normalizedLevel = String(targetReg.level || '').trim();
    const levelRegs = appState.registrations.filter(
      (r) => r.competitionId === compId && String(r.level || '').trim() === normalizedLevel
    );
    const judgeById = new Map(appState.judges.map((j) => [j.id, j]));
    const isTwoRound = isTwoRoundCompetition(compId);
    const finalistLimit = isTwoRound ? getAppFinalistLimit(compId, normalizedLevel) : 10;
    const isDharmaQuiz = compId === 'comp-7';

    if (!isTwoRound) {
      const items = levelRegs
        .map((reg, idx) => {
          if (appState.absentRegs[reg.id]) return null;
          const excludedForReg = buildExcludedJudgesForReg(reg, judgeById);
          const rawScores = appState.scores[reg.id] || {};
          const filtered: Record<string, number> = {};
          Object.entries(rawScores).forEach(([jid, val]) => {
            if (excludedForReg?.[jid]) return;
            filtered[jid] = val;
          });
          if (isDharmaQuiz) {
            const vals = Object.values(filtered).filter((v) => typeof v === 'number' && !Number.isNaN(v));
            const sheetScore = appState.dharmaQuizSheets[reg.id]?.score;
            const resolvedScore =
              vals.length > 0
                ? Number(vals[0].toFixed(2))
                : typeof sheetScore === 'number' && !Number.isNaN(sheetScore)
                ? Number(sheetScore.toFixed(2))
                : null;
            if (resolvedScore === null) return null;
            return { reg, idx, score: resolvedScore };
          }
          const calc = calcNormalizedAvg100(filtered, excludedForReg);
          if (calc.judgeCount === 0) return null;
          return { reg, idx, score: calc.average100 };
        })
        .filter((x): x is { reg: AppRegistration; idx: number; score: number } => Boolean(x))
        .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx));

      const foundIdx = items.findIndex((it) => it.reg.id === regId);
      if (foundIdx === -1) return null;
      return { reg: items[foundIdx].reg, rankNum: foundIdx + 1, score: items[foundIdx].score };
    }

    const baseItems = levelRegs.map((reg, idx) => {
      const isAbsent = Boolean(appState.absentRegs[reg.id]);
      const excludedForReg = buildExcludedJudgesForReg(reg, judgeById);
      const rs = appState.roundScores[reg.id] || {};
      const finalScores = isAbsent ? {} : rs.final || {};
      const hasRoundStore = Boolean(appState.roundScores[reg.id]);
      const qualScores = isAbsent
        ? {}
        : rs.qualifying || (!hasRoundStore || Object.keys(finalScores).length === 0 ? appState.scores[reg.id] || {} : {});
      const qualCalc = calcNormalizedAvg100(qualScores, excludedForReg);
      const finalCalc = calcNormalizedAvg100(finalScores, excludedForReg);
      return { reg, idx, isAbsent, qualCalc, finalCalc };
    });

    const qualifyingRanked = baseItems
      .filter((it) => !it.isAbsent && it.qualCalc.judgeCount > 0)
      .sort((a, b) =>
        b.qualCalc.average100 !== a.qualCalc.average100
          ? b.qualCalc.average100 - a.qualCalc.average100
          : a.idx - b.idx
      );
    const qRankMap: Record<string, number> = {};
    qualifyingRanked.forEach((it, qIdx) => {
      qRankMap[it.reg.id] = qIdx + 1;
    });
    const hasAnyQual = qualifyingRanked.length > 0;

    const finalTop10: Array<{ reg: AppRegistration; idx: number; score: number; qualAvg: number; hasFinal: number }> = [];
    const qualRest: Array<{ reg: AppRegistration; idx: number; score: number }> = [];

    baseItems.forEach((it) => {
      if (it.isAbsent) return;
      const hasQual = it.qualCalc.judgeCount > 0;
      const hasFinal = it.finalCalc.judgeCount > 0;
      if (!hasQual && !hasFinal) return;
      const qRank = qRankMap[it.reg.id] ?? null;
      const isTop10 = (qRank !== null && qRank <= finalistLimit) || (!hasAnyQual && hasFinal);
      if (isTop10) {
        finalTop10.push({
          reg: it.reg,
          idx: it.idx,
          score: hasFinal ? it.finalCalc.average100 : it.qualCalc.average100,
          qualAvg: it.qualCalc.average100,
          hasFinal: hasFinal ? 1 : 0,
        });
      } else {
        qualRest.push({ reg: it.reg, idx: it.idx, score: it.qualCalc.average100 });
      }
    });

    finalTop10.sort((a, b) => {
      if (b.hasFinal !== a.hasFinal) return b.hasFinal - a.hasFinal;
      if (b.score !== a.score) return b.score - a.score;
      if (b.qualAvg !== a.qualAvg) return b.qualAvg - a.qualAvg;
      return a.idx - b.idx;
    });
    qualRest.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx));

    const combined = [...finalTop10, ...qualRest];
    const foundIdx = combined.findIndex((it) => it.reg.id === regId);
    if (foundIdx === -1) return null;
    return { reg: combined[foundIdx].reg, rankNum: foundIdx + 1, score: combined[foundIdx].score };
  }

  function collectRegImages(reg: AppRegistration): string[] {
    const list: string[] = [];
    reg.students.forEach((s) => { if (s.photoUrl) list.push(s.photoUrl); });
    reg.coaches.forEach((c) => { if (c.photoUrl) list.push(c.photoUrl); });
    return list;
  }

  pruneOrphanPersonUploads(30 * 60 * 1000);

  const router = express.Router();

  router.get('/bootstrap', (req: Request, res: Response) => {
    const sessionUser = getSessionFromReq(req, false);
    const chatToken = req.headers['x-chat-token'] || req.query?.chatToken;
    if (sessionUser.role !== 'guest') {
      const refreshedToken = signAppToken(sessionUser);
      setSessionCookie(req, res, refreshedToken);
      res.setHeader('Cache-Control', 'no-store');
      res.json({ ok: true, token: refreshedToken, state: buildClientState(sessionUser, chatToken) });
      return;
    }

    const hasChatToken = Boolean(String(Array.isArray(chatToken) ? chatToken[0] || '' : chatToken || '').trim());
    if (hasChatToken) {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ ok: true, state: buildClientState(sessionUser, chatToken) });
      return;
    }

    const now = Date.now();
    if (!appPublicBootstrapCache || now >= appPublicBootstrapCache.expiresAt) {
      const jsonBuf = Buffer.from(
        JSON.stringify({ ok: true, state: buildClientState(sessionUser, undefined) }),
        'utf-8'
      );
      const etag = `W/"${crypto.createHash('sha1').update(jsonBuf).digest('hex').slice(0, 16)}"`;
      appPublicBootstrapCache = {
        json: jsonBuf,
        gzip: zlib.gzipSync(jsonBuf, { level: 3 }),
        etag,
        expiresAt: now + APP_PUBLIC_BOOTSTRAP_CACHE_TTL_MS,
      };
      res.setHeader('X-Cache', 'MISS');
    } else {
      res.setHeader('X-Cache', 'HIT');
    }

    res.setHeader('Cache-Control', 'public, max-age=5, stale-while-revalidate=10');
    res.setHeader('ETag', appPublicBootstrapCache.etag);
    res.vary('Accept-Encoding');
    if (String(req.headers['if-none-match'] || '').trim() === appPublicBootstrapCache.etag) {
      res.status(304).end();
      return;
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (/\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''))) {
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Content-Length', String(appPublicBootstrapCache.gzip.length));
      res.end(appPublicBootstrapCache.gzip);
    } else {
      res.setHeader('Content-Length', String(appPublicBootstrapCache.json.length));
      res.end(appPublicBootstrapCache.json);
    }
  });

  router.post('/login', (req: Request, res: Response) => {
    const tab = String(req.body?.loginTab || 'school');
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '').trim();

    if (!username || !password) {
      res.status(400).json({ ok: false, error: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่านให้ครบถ้วน' });
      return;
    }

    if (tab === 'admin') {
      if (
        username === appState.adminCredentials.username &&
        verifySecret(password, appState.adminCredentials.passwordHash)
      ) {
        const user: AppSessionUser = {
          role: 'admin',
          userId: 'admin-01',
          displayName: appState.adminCredentials.displayName,
          schoolId: null,
          judgeId: null,
        };
        const token = signAppToken(user);
        setSessionCookie(req, res, token);
        res.json({
          ok: true,
          token,
          message: `เข้าสู่ระบบผู้ดูแลระบบสำเร็จ (${user.displayName})`,
          state: buildClientState(user),
        });
        return;
      }
      res.status(401).json({ ok: false, error: 'ชื่อผู้ใช้หรือรหัสผ่านผู้ดูแลระบบไม่ถูกต้อง' });
      return;
    }

    if (tab === 'school') {
      const found = appState.schools.find(
        (s) => s.schoolCode.trim() === username && verifySecret(password, s.passwordHash)
      );
      if (found) {
        const user: AppSessionUser = {
          role: 'school',
          userId: found.id,
          displayName: found.name,
          schoolId: found.id,
          judgeId: null,
        };
        const token = signAppToken(user);
        setSessionCookie(req, res, token);
        res.json({
          ok: true,
          token,
          message: `ยินดีต้อนรับ ${found.name}`,
          state: buildClientState(user),
        });
        return;
      }
      res.status(401).json({ ok: false, error: 'รหัสสถานศึกษาหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง' });
      return;
    }

    if (tab === 'judge') {
      const foundJudge = appState.judges.find(
        (j) => j.username.trim() === username && verifySecret(password, j.passwordHash)
      );
      if (foundJudge) {
        const nowIso = new Date().toISOString();
        foundJudge.lastLoginAt = nowIso;
        foundJudge.lastLoginMethod = 'password';
        foundJudge.loginCount = (Number(foundJudge.loginCount) || 0) + 1;
        touchJudgePresence(foundJudge.id);
        saveStore(appState);
        const user: AppSessionUser = {
          role: 'judge',
          userId: foundJudge.id,
          displayName: foundJudge.name,
          schoolId: null,
          judgeId: foundJudge.id,
        };
        const token = signAppToken(user);
        setSessionCookie(req, res, token);
        res.json({
          ok: true,
          token,
          message: `เข้าสู่ระบบกรรมการตัดสิน: ${foundJudge.name}`,
          state: buildClientState(user),
        });
        return;
      }
      res.status(401).json({ ok: false, error: 'Username หรือ Password ของกรรมการไม่ถูกต้อง' });
      return;
    }

    if (tab === 'manager') {
      const foundManager = appState.managers.find(
        (m) => m.username.trim() === username && verifySecret(password, m.passwordHash)
      );
      if (foundManager) {
        const user: AppSessionUser = {
          role: 'manager',
          userId: foundManager.id,
          displayName: foundManager.name,
          schoolId: null,
          judgeId: null,
        };
        const token = signAppToken(user);
        setSessionCookie(req, res, token);
        res.json({
          ok: true,
          token,
          message: `เข้าสู่ระบบผู้จัดการแข่งขัน: ${foundManager.name}`,
          state: buildClientState(user),
        });
        return;
      }
      res.status(401).json({ ok: false, error: 'ชื่อผู้ใช้หรือรหัสผ่านผู้จัดการแข่งขันไม่ถูกต้อง' });
      return;
    }

    if (tab === 'registrar') {
      const foundRegistrar = appState.registrars.find(
        (r) => r.username.trim() === username && verifySecret(password, r.passwordHash)
      );
      if (foundRegistrar) {
        const user: AppSessionUser = {
          role: 'registrar',
          userId: foundRegistrar.id,
          displayName: foundRegistrar.name,
          schoolId: null,
          judgeId: null,
        };
        const token = signAppToken(user);
        setSessionCookie(req, res, token);
        res.json({
          ok: true,
          token,
          message: `เข้าสู่ระบบเจ้าหน้าที่ลงทะเบียน: ${foundRegistrar.name}`,
          state: buildClientState(user),
        });
        return;
      }
      res.status(401).json({ ok: false, error: 'ชื่อผู้ใช้หรือรหัสผ่านเจ้าหน้าที่ลงทะเบียนไม่ถูกต้อง' });
      return;
    }

    res.status(400).json({ ok: false, error: 'ประเภทการเข้าสู่ระบบไม่ถูกต้อง' });
  });

  router.post('/judge-qr/lookup', (req: Request, res: Response) => {
    const token = extractJudgeQrTokenInput(req.body?.token);
    if (!token) {
      res.status(400).json({ ok: false, error: 'รูปแบบ QR Code บัตรกรรมการไม่ถูกต้อง' });
      return;
    }
    const foundJudge = findJudgeByQrToken(token);
    if (!foundJudge) {
      res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลบัตรกรรมการหรือ QR Code นี้ถูกยกเลิกแล้ว' });
      return;
    }
    res.json({
      ok: true,
      judge: {
        id: foundJudge.id,
        name: foundJudge.name,
        position: foundJudge.position,
        competitionId: foundJudge.competitionId,
        level: foundJudge.level,
        photoUrl: foundJudge.photoUrl || '',
      },
    });
  });

  router.post('/judge-qr/login', (req: Request, res: Response) => {
    const token = extractJudgeQrTokenInput(req.body?.token);
    const pin = normalizePinDigits(req.body?.pin);
    if (!token) {
      res.status(400).json({ ok: false, error: 'รูปแบบ QR Code บัตรกรรมการไม่ถูกต้อง' });
      return;
    }
    if (!/^\d{4,6}$/.test(pin)) {
      res.status(400).json({ ok: false, error: 'กรุณากรอกรหัส PIN ตัวเลข 4–6 หลัก' });
      return;
    }

    const foundJudge = findJudgeByQrToken(token);
    if (!foundJudge) {
      res.status(401).json({ ok: false, error: 'QR Code ไม่ถูกต้องหรือถูกยกเลิกแล้ว' });
      return;
    }

    const remainingMs = getJudgePinLockRemainingMs(foundJudge.id);
    if (remainingMs > 0) {
      const waitMinutes = Math.max(1, Math.ceil(remainingMs / 60000));
      res.status(429).json({
        ok: false,
        error: `ใส่รหัส PIN ผิดเกิน 5 ครั้ง ระบบล็อกชั่วคราว กรุณารออีกประมาณ ${waitMinutes} นาที แล้วลองใหม่อีกครั้ง`,
      });
      return;
    }

    const pinValid = Boolean(foundJudge.pinHash) && verifySecret(pin, String(foundJudge.pinHash));
    if (!pinValid) {
      const fail = recordJudgePinFailure(foundJudge.id);
      if (fail.lockedUntil > Date.now()) {
        res.status(429).json({
          ok: false,
          error: 'ใส่รหัส PIN ผิดครบ 5 ครั้ง ระบบล็อกชั่วคราว 5 นาที กรุณารอสักครู่แล้วลองใหม่',
        });
        return;
      }
      const left = Math.max(0, JUDGE_PIN_MAX_ATTEMPTS - fail.count);
      res.status(401).json({
        ok: false,
        error: `รหัส PIN ไม่ถูกต้อง (เหลือโอกาสอีก ${left} ครั้ง)`,
      });
      return;
    }

    clearJudgePinFailures(foundJudge.id);
    const nowIso = new Date().toISOString();
    foundJudge.lastLoginAt = nowIso;
    foundJudge.lastLoginMethod = 'qr';
    foundJudge.loginCount = (Number(foundJudge.loginCount) || 0) + 1;
    touchJudgePresence(foundJudge.id);
    saveStore(appState);
    const user: AppSessionUser = {
      role: 'judge',
      userId: foundJudge.id,
      displayName: foundJudge.name,
      schoolId: null,
      judgeId: foundJudge.id,
    };
    const sessionToken = signAppToken(user);
    setSessionCookie(req, res, sessionToken);
    res.json({
      ok: true,
      token: sessionToken,
      message: `เข้าสู่ระบบกรรมการตัดสิน: ${foundJudge.name}`,
      state: buildClientState(user),
    });
  });

  router.post('/signup', (req: Request, res: Response) => {
    const schoolCode = String(req.body?.schoolCode || '').trim();
    const name = String(req.body?.name || '').trim().slice(0, 200);
    const director = String(req.body?.director || '').trim().slice(0, 200);
    const phone = String(req.body?.phone || '').trim().slice(0, 60) || '-';
    const subdistrict = String(req.body?.subdistrict || '').trim().slice(0, 120);
    const district = String(req.body?.district || '').trim().slice(0, 120);
    const province = String(req.body?.province || '').trim().slice(0, 120);
    const postalCode = String(req.body?.postalCode || '').trim().slice(0, 10);
    const password = String(req.body?.password || '').trim();

    if (!schoolCode || !name || !director || !password) {
      res.status(400).json({ ok: false, error: 'กรุณากรอกข้อมูลโรงเรียนให้ครบถ้วน' });
      return;
    }
    if (!subdistrict || !district || !province || !postalCode) {
      res.status(400).json({
        ok: false,
        error: 'กรุณากรอกข้อมูลที่อยู่โรงเรียน (ตำบล อำเภอ จังหวัด รหัสไปรษณีย์) ให้ครบถ้วน',
      });
      return;
    }
    if (!/^\d{5}$/.test(postalCode)) {
      res.status(400).json({ ok: false, error: 'กรุณากรอกรหัสไปรษณีย์เป็นตัวเลข 5 หลัก' });
      return;
    }
    if (password.length < 4) {
      res.status(400).json({ ok: false, error: 'กรุณากำหนดรหัสผ่านอย่างน้อย 4 ตัวอักษร' });
      return;
    }
    if (appState.schools.some((s) => s.schoolCode.trim() === schoolCode)) {
      res.status(409).json({ ok: false, error: 'รหัสสถานศึกษานี้มีในระบบแล้ว (จำกัดโรงเรียนละ ๑ User)' });
      return;
    }

    const safeSlug = schoolCode.replace(/[^a-zA-Z0-9_-]/g, '') || crypto.randomBytes(3).toString('hex');
    const created: StoredAppSchool = {
      id: `sch-${safeSlug}-${Date.now()}`,
      schoolCode,
      passwordHash: hashSecret(password),
      name,
      director,
      phone,
      subdistrict,
      district,
      province,
      postalCode,
    };
    appState.schools.push(created);
    saveStore(appState);

    const user: AppSessionUser = {
      role: 'school',
      userId: created.id,
      displayName: created.name,
      schoolId: created.id,
      judgeId: null,
    };
    const token = signAppToken(user);
    setSessionCookie(req, res, token);
    res.status(201).json({
      ok: true,
      token,
      message: `สมัครสมาชิกโรงเรียน "${created.name}" สำเร็จ และเข้าสู่ระบบแล้ว`,
      state: buildClientState(user),
    });
  });

  router.post('/logout', (req: Request, res: Response) => {
    const prevUser = getSessionFromReq(req, false);
    if (prevUser.role === 'judge' && prevUser.judgeId) {
      clearJudgePresence(prevUser.judgeId);
    }
    if (prevUser.role === 'judge' || prevUser.role === 'admin' || prevUser.role === 'manager') {
      const prevJudge = prevUser.judgeId ? appState.judges.find((j) => j.id === prevUser.judgeId) : null;
      const actor = resolveDharmaActor(prevUser, prevJudge);
      if (releaseDharmaClaimsByActor(actor.actorId)) {
        broadcastDharmaSync();
      }
    }
    clearSessionCookie(req, res);
    const guest: AppSessionUser = {
      role: 'guest',
      userId: null,
      displayName: 'ผู้เยี่ยมชมทั่วไป',
      schoolId: null,
      judgeId: null,
    };
    res.json({ ok: true, message: 'ออกจากระบบเรียบร้อยแล้ว', state: buildClientState(guest) });
  });

  router.post('/upload-image', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role === 'guest') {
      res.status(403).json({ ok: false, error: 'กรุณาเข้าสู่ระบบก่อนอัปโหลดรูปภาพ' });
      return;
    }
    const category = normalizeCategory(req.body?.category);
    if ((category === 'backgrounds' || category === 'announcements') && user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้นที่อัปโหลดภาพในหมวดนี้ได้' });
      return;
    }
    if (category === 'judges' && user.role !== 'admin' && user.role !== 'judge') {
      res.status(403).json({ ok: false, error: 'ไม่มีสิทธิ์อัปโหลดภาพกรรมการ' });
      return;
    }
    if ((category === 'students' || category === 'coaches') && user.role !== 'admin' && user.role !== 'manager' && user.role !== 'registrar' && user.role !== 'school') {
      res.status(403).json({ ok: false, error: 'ไม่มีสิทธิ์อัปโหลดภาพผู้เข้าแข่งขันหรือครูผู้ฝึกสอน' });
      return;
    }

    const prefixMap: Record<UploadCategory, string> = {
      students: 'stu',
      coaches: 'coach',
      judges: 'jdg',
      backgrounds: 'bg',
      documents: 'doc',
      announcements: 'ann',
    };
    const savedUrl = saveImageToUploadFolder(String(req.body?.dataUrl || ''), category, prefixMap[category]);
    if (!savedUrl) {
      res.status(400).json({ ok: false, error: 'ไฟล์รูปภาพไม่ถูกต้อง รองรับ PNG, JPG, GIF, WebP ขนาดไม่เกิน 6 MB' });
      return;
    }

    const replaceUrl = String(req.body?.replaceUrl || '').trim();
    if (replaceUrl && replaceUrl !== savedUrl && isSafeUploadUrl(replaceUrl)) {
      const replaceCat = extractUploadCategoryFromUrl(replaceUrl);
      if (replaceCat === category) {
        deleteUploadIfUnused(replaceUrl);
      }
    }

    res.json({
      ok: true,
      url: savedUrl,
      category,
      message: 'อัปโหลดและจัดเก็บไฟล์รูปภาพลงบนเซิร์ฟเวอร์เรียบร้อยแล้ว',
    });
  });

  router.post(
    '/admin/announcements/upload-video',
    express.raw({
      type: ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v', 'application/octet-stream'],
      limit: '52mb',
    }),
    (req: Request, res: Response) => {
      const user = getSessionFromReq(req, true);
      if (user.role !== 'admin') {
        res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้นที่อัปโหลดวีดีโอประกาศได้' });
        return;
      }
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (!buf.length) {
        res.status(400).json({ ok: false, error: 'ไม่พบข้อมูลไฟล์วีดีโอที่อัปโหลด' });
        return;
      }
      if (buf.length > 50 * 1024 * 1024) {
        res.status(400).json({ ok: false, error: 'ไฟล์วีดีโอต้องมีขนาดไม่เกิน 50 MB' });
        return;
      }
      const savedUrl = saveVideoToUploadFolder(buf);
      if (!savedUrl) {
        res.status(400).json({
          ok: false,
          error: 'รูปแบบไฟล์วีดีโอไม่ถูกต้อง (รองรับ MP4, WebM, MOV ขนาดไม่เกิน 50 MB)',
        });
        return;
      }
      const replaceUrl = String(req.headers['x-replace-url'] || '').trim();
      if (replaceUrl && replaceUrl !== savedUrl && isSafeUploadUrl(replaceUrl)) {
        if (extractUploadCategoryFromUrl(replaceUrl) === 'announcements') {
          deleteUploadIfUnused(replaceUrl);
        }
      }
      res.json({
        ok: true,
        url: savedUrl,
        category: 'announcements',
        message: 'อัปโหลดไฟล์วีดีโอประกาศเรียบร้อยแล้ว',
      });
    }
  );

  router.post('/admin/announcements/save', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้นที่จัดการข่าวสารและประกาศได้' });
      return;
    }
    const id = typeof req.body?.id === 'string' && req.body.id.trim() ? req.body.id.trim() : null;
    const title = String(req.body?.title || '').trim().slice(0, 180);
    const description = String(req.body?.description || '').trim().slice(0, 600);
    const mediaType: AnnouncementMediaType = req.body?.mediaType === 'video' ? 'video' : 'image';
    const rawMediaUrl = String(req.body?.mediaUrl || '').trim();
    const visible = typeof req.body?.visible === 'boolean' ? req.body.visible : true;

    if (!title) {
      res.status(400).json({ ok: false, error: 'กรุณาระบุหัวข้อประกาศ' });
      return;
    }
    let resolvedMediaUrl = '';
    if (mediaType === 'image' && /^data:image\/(png|jpeg|jpg|gif|webp);base64,/i.test(rawMediaUrl)) {
      resolvedMediaUrl = saveImageToUploadFolder(rawMediaUrl, 'announcements', 'ann');
    } else {
      resolvedMediaUrl = sanitizeAnnouncementMediaUrl(rawMediaUrl, mediaType);
    }
    if (!resolvedMediaUrl) {
      res.status(400).json({
        ok: false,
        error:
          mediaType === 'image'
            ? 'กรุณาอัปโหลดรูปภาพหรือระบุลิงก์รูปภาพ (HTTPS) ที่ถูกต้อง'
            : 'กรุณาอัปโหลดไฟล์วีดีโอ (MP4/WebM/MOV) หรือระบุลิงก์วีดีโอ/YouTube (HTTPS) ที่ถูกต้อง',
      });
      return;
    }

    const board = mergeAnnouncementBoard(appState.announcementBoard);
    let oldMediaUrl = '';
    if (id) {
      const idx = board.items.findIndex((it) => it.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'ไม่พบประกาศที่ต้องการแก้ไข' });
        return;
      }
      oldMediaUrl = board.items[idx].mediaUrl;
      board.items[idx] = {
        ...board.items[idx],
        title,
        description,
        mediaType,
        mediaUrl: resolvedMediaUrl,
        visible,
      };
    } else {
      board.items.unshift({
        id: `ann-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        title,
        description,
        mediaType,
        mediaUrl: resolvedMediaUrl,
        visible,
        createdAt: new Date().toISOString(),
      });
    }

    appState.announcementBoard = board;
    saveStore(appState);
    if (oldMediaUrl && oldMediaUrl !== resolvedMediaUrl) {
      deleteUploadIfUnused(oldMediaUrl);
    }
    res.json({
      ok: true,
      message: id ? 'แก้ไขประกาศเรียบร้อยแล้ว' : 'เพิ่มประกาศลงข่าวสารและประกาศเรียบร้อยแล้ว',
      state: buildClientState(user),
    });
  });

  router.post('/admin/announcements/delete', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const id = String(req.body?.id || '').trim();
    const board = mergeAnnouncementBoard(appState.announcementBoard);
    const target = board.items.find((it) => it.id === id);
    if (!target) {
      res.status(404).json({ ok: false, error: 'ไม่พบประกาศที่ต้องการลบ' });
      return;
    }
    board.items = board.items.filter((it) => it.id !== id);
    appState.announcementBoard = board;
    saveStore(appState);
    deleteUploadIfUnused(target.mediaUrl);
    res.json({
      ok: true,
      message: 'ลบประกาศเรียบร้อยแล้ว',
      state: buildClientState(user),
    });
  });

  router.post('/admin/announcements/visibility', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const id = String(req.body?.id || '').trim();
    const board = mergeAnnouncementBoard(appState.announcementBoard);
    const idx = board.items.findIndex((it) => it.id === id);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: 'ไม่พบประกาศที่ต้องการปรับสถานะ' });
      return;
    }
    const nextVisible = typeof req.body?.visible === 'boolean' ? req.body.visible : !board.items[idx].visible;
    board.items[idx].visible = nextVisible;
    appState.announcementBoard = board;
    saveStore(appState);
    res.json({
      ok: true,
      message: nextVisible ? 'แสดงประกาศบนหน้าแรกแล้ว' : 'ซ่อนประกาศนี้ชั่วคราวแล้ว',
      state: buildClientState(user),
    });
  });

  router.post('/admin/announcements/move', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const id = String(req.body?.id || '').trim();
    const dir = req.body?.direction === 'down' ? 1 : -1;
    const board = mergeAnnouncementBoard(appState.announcementBoard);
    const idx = board.items.findIndex((it) => it.id === id);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: 'ไม่พบประกาศ' });
      return;
    }
    const swapIdx = idx + dir;
    if (swapIdx >= 0 && swapIdx < board.items.length) {
      const tmp = board.items[idx];
      board.items[idx] = board.items[swapIdx];
      board.items[swapIdx] = tmp;
      appState.announcementBoard = board;
      saveStore(appState);
    }
    res.json({
      ok: true,
      message: 'จัดลำดับประกาศเรียบร้อยแล้ว',
      state: buildClientState(user),
    });
  });

  router.post('/uploads/cleanup-draft', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role === 'guest') {
      res.status(403).json({ ok: false, error: 'กรุณาเข้าสู่ระบบก่อนดำเนินการ' });
      return;
    }
    const rawUrls = Array.isArray(req.body?.urls) ? req.body.urls.slice(0, 30) : [];
    for (const raw of rawUrls) {
      const candidate = String(raw || '').trim();
      if (!candidate || !isSafeUploadUrl(candidate)) continue;
      const cat = extractUploadCategoryFromUrl(candidate);
      if (!cat || !isUserAllowedForImageCategory(user, cat)) continue;
      deleteUploadIfUnused(candidate);
    }
    res.json({ ok: true });
  });

  router.get('/documents/:key/file', (req: Request, res: Response) => {
    const key = String(req.params.key || '').trim() as DocumentKey;
    if (!DOCUMENT_KEYS.includes(key)) {
      res.status(404).json({ ok: false, error: 'ไม่พบประเภทเอกสารที่ร้องขอ' });
      return;
    }
    const sessionUser = getSessionFromReq(req, false);
    const doc = appState.documents[key];
    if (doc && doc.visible === false && sessionUser.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เอกสารรายการนี้ถูกปิดการแสดงผลชั่วคราว' });
      return;
    }
    const match = String(doc?.fileUrl || '').trim().match(/^\/uploads\/documents\/([a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp|pdf))$/i);
    if (!doc || !match) {
      res.status(404).json({ ok: false, error: 'ยังไม่มีการอัปโหลดเอกสารรายการนี้' });
      return;
    }
    const docsDir = path.resolve(uploadsDir, 'documents');
    const resolved = path.resolve(docsDir, path.basename(match[1]));
    if (!resolved.startsWith(docsDir + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ ok: false, error: 'ไม่พบไฟล์เอกสารบนเซิร์ฟเวอร์' });
      return;
    }
    const ext = match[2].toLowerCase();
    const mimeByExt: Record<string, string> = {
      pdf: 'application/pdf',
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      gif: 'image/gif',
      webp: 'image/webp',
    };
    const contentType = doc.mimeType || mimeByExt[ext] || 'application/octet-stream';
    const isDownload = String(req.query.download || '') === '1';
    if (isDownload && !req.headers.range) {
      appState.documents[key] = {
        ...doc,
        downloadCount: Math.max(0, Math.floor(Number(doc.downloadCount || 0))) + 1,
      };
      saveStore(appState);
    }
    const safeDownloadName = sanitizeDownloadFilename(doc.fileName, doc.key, ext);
    const asciiFallback = `document_${doc.key}.${ext}`;
    const dispositionType = isDownload ? 'attachment' : 'inline';

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', contentType);
    res.setHeader(
      'Content-Disposition',
      `${dispositionType}; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(safeDownloadName)}`
    );
    res.sendFile(resolved);
  });

  router.post('/documents/:key/preview', (req: Request, res: Response) => {
    const key = String(req.params.key || '').trim() as DocumentKey;
    if (!DOCUMENT_KEYS.includes(key)) {
      res.status(404).json({ ok: false, error: 'ไม่พบประเภทเอกสารที่ร้องขอ' });
      return;
    }
    const sessionUser = getSessionFromReq(req, false);
    const doc = appState.documents[key];
    if (!doc || !doc.fileUrl) {
      res.status(404).json({ ok: false, error: 'ยังไม่มีการอัปโหลดเอกสารรายการนี้' });
      return;
    }
    if (doc.visible === false && sessionUser.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เอกสารรายการนี้ถูกปิดการแสดงผลชั่วคราว' });
      return;
    }
    const nextPreviewCount = Math.max(0, Math.floor(Number(doc.previewCount || 0))) + 1;
    appState.documents[key] = {
      ...doc,
      previewCount: nextPreviewCount,
    };
    saveStore(appState);
    res.json({
      ok: true,
      key,
      previewCount: nextPreviewCount,
      downloadCount: Math.max(0, Math.floor(Number(doc.downloadCount || 0))),
    });
  });

  router.post('/registrations/save', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin' && user.role !== 'manager' && user.role !== 'registrar' && user.role !== 'school') {
      res.status(403).json({ ok: false, error: 'กรุณาเข้าสู่ระบบโรงเรียน ผู้จัดการแข่งขัน เจ้าหน้าที่ลงทะเบียน หรือผู้ดูแลระบบก่อนดำเนินการ' });
      return;
    }

    const editingId = typeof req.body?.id === 'string' && req.body.id.trim() ? req.body.id.trim() : null;
    if (user.role === 'registrar' && !editingId) {
      res.status(403).json({ ok: false, error: 'เจ้าหน้าที่ลงทะเบียนไม่สามารถเพิ่มทีมใหม่ได้ (สามารถแก้ไขข้อมูลทีมเดิมได้เท่านั้น)' });
      return;
    }
    if (user.role === 'school' && !appState.registrationOpen && !editingId) {
      res.status(403).json({ ok: false, error: 'ขณะนี้ระบบปิดรับสมัครแข่งขันแล้ว' });
      return;
    }

    const schoolId = user.role === 'school' ? String(user.schoolId || '') : String(req.body?.schoolId || '').trim();
    const compId = String(req.body?.competitionId || '').trim();
    const comp = APP_COMPETITIONS.find((c) => c.id === compId);
    const level = String(req.body?.level || '').trim();

    if (!comp || !comp.levels.includes(level)) {
      res.status(400).json({ ok: false, error: 'รายการแข่งขันหรือระดับชั้นไม่ถูกต้อง' });
      return;
    }
    if (!appState.schools.some((s) => s.id === schoolId)) {
      res.status(400).json({ ok: false, error: 'ไม่พบข้อมูลโรงเรียนที่เลือก' });
      return;
    }

    const rawStudents = Array.isArray(req.body?.students) ? req.body.students : [];
    const students: AppStudentMember[] = [];
    for (const st of rawStudents) {
      const name = String(st?.name || '').trim();
      if (!name) continue;
      const photoUrl = saveImageToUploadFolder(String(st?.photoUrl || ''), 'students', 'stu');
      students.push({ name, photoUrl });
    }
    if (students.length === 0 || students.length > comp.teamSize) {
      res.status(400).json({ ok: false, error: `กรุณาระบุผู้เข้าแข่งขันให้ถูกต้อง (${comp.type})` });
      return;
    }

    const rawCoaches = Array.isArray(req.body?.coaches) ? req.body.coaches : [];
    const coaches: AppCoachMember[] = [];
    for (const c of rawCoaches) {
      const cName = typeof c === 'string' ? c.trim() : String(c?.name || '').trim();
      if (!cName) continue;
      const cPhoto = typeof c === 'object' && c ? saveImageToUploadFolder(String(c.photoUrl || ''), 'coaches', 'coach') : '';
      coaches.push({ name: cName, photoUrl: cPhoto });
    }
    if (coaches.length === 0) {
      coaches.push({ name: 'ครูผู้ฝึกสอน', photoUrl: '' });
    } else if (coaches.length > 3) {
      res.status(400).json({ ok: false, error: 'กำหนดครูผู้ฝึกสอนได้สูงสุด 3 ท่าน' });
      return;
    }

    const qualifyingSong = comp.requiresSongs ? String(req.body?.qualifyingSong || '').trim() : '';
    const finalSong = comp.requiresSongs ? String(req.body?.finalSong || '').trim() : '';
    if (comp.requiresSongs && (!qualifyingSong || !finalSong)) {
      res.status(400).json({ ok: false, error: 'รายการร้องเพลงไทยลูกทุ่งต้องระบุเพลงรอบคัดเลือกและรอบตัดสินให้ครบถ้วน' });
      return;
    }

    if (user.role !== 'admin' && user.role !== 'manager') {
      const duplicateReg = appState.registrations.find(
        (r) =>
          r.id !== editingId &&
          r.schoolId === schoolId &&
          r.competitionId === compId &&
          r.level === level
      );
      if (duplicateReg) {
        res.status(409).json({
          ok: false,
          error: `โรงเรียนนี้สมัครกิจกรรม "${comp.name}" ระดับ "${level}" ไปแล้ว (จำกัด 1 ทีมต่อกิจกรรมต่อระดับชั้น)`,
        });
        return;
      }
    }

    let removedImages: string[] = [];
    let existingReg: AppRegistration | null = null;
    let msg = '';
    if (editingId) {
      const idx = appState.registrations.findIndex((r) => r.id === editingId);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'ไม่พบรายการสมัครที่ต้องการแก้ไข' });
        return;
      }
      const existing = appState.registrations[idx];
      if (user.role === 'school' && existing.schoolId !== schoolId) {
        res.status(403).json({ ok: false, error: 'ไม่มีสิทธิ์แก้ไขข้อมูลการสมัครของโรงเรียนอื่น' });
        return;
      }
      if (user.role === 'registrar') {
        const maxAllowedStudents = Math.max(1, Array.isArray(existing.students) ? existing.students.length : 0);
        const maxAllowedCoaches = Math.max(1, Array.isArray(existing.coaches) ? existing.coaches.length : 0);
        if (students.length > maxAllowedStudents) {
          res.status(403).json({ ok: false, error: 'เจ้าหน้าที่ลงทะเบียนไม่สามารถเพิ่มจำนวนผู้เข้าแข่งขันได้ (แก้ไขข้อมูลรายชื่อเดิมได้เท่านั้น)' });
          return;
        }
        if (coaches.length > maxAllowedCoaches) {
          res.status(403).json({ ok: false, error: 'เจ้าหน้าที่ลงทะเบียนไม่สามารถเพิ่มจำนวนครูผู้ฝึกสอนได้ (แก้ไขข้อมูลรายชื่อเดิมได้เท่านั้น)' });
          return;
        }
      }
      existingReg = existing;
      removedImages = collectRegImages(existing);
      appState.registrations[idx] = {
        id: editingId,
        schoolId: (user.role === 'admin' || user.role === 'manager' || user.role === 'registrar') ? schoolId : existing.schoolId,
        competitionId: compId,
        level,
        students,
        coaches,
        qualifyingSong,
        finalSong,
      };
      msg = 'แก้ไขข้อมูลการสมัครแข่งขันเรียบร้อยแล้ว';
    } else {
      const newReg: AppRegistration = {
        id: `reg-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        schoolId,
        competitionId: compId,
        level,
        students,
        coaches,
        qualifyingSong,
        finalSong,
      };
      appState.registrations.push(newReg);
      msg = 'บันทึกการสมัครแข่งขันเรียบร้อยแล้ว';
    }

    const effectiveSchoolId = existingReg && user.role === 'school' ? existingReg.schoolId : schoolId;
    const savedId = editingId || appState.registrations[appState.registrations.length - 1]?.id;
    const oldStudentPhotoSet = new Set((existingReg?.students || []).map((s) => s.photoUrl).filter(Boolean));
    const oldCoachPhotoSet = new Set((existingReg?.coaches || []).map((c) => c.photoUrl).filter(Boolean));

    const latestStudentByName = new Map<string, string>();
    students.forEach((st) => {
      const key = st.name.trim();
      if (key && st.photoUrl && (!existingReg || !oldStudentPhotoSet.has(st.photoUrl))) {
        latestStudentByName.set(key, st.photoUrl);
      }
    });
    const latestCoachByName = new Map<string, string>();
    coaches.forEach((co) => {
      const key = co.name.trim();
      if (key && co.photoUrl && (!existingReg || !oldCoachPhotoSet.has(co.photoUrl))) {
        latestCoachByName.set(key, co.photoUrl);
      }
    });

    if (latestStudentByName.size > 0 || latestCoachByName.size > 0) {
      appState.registrations.forEach((r) => {
        if (r.id === savedId || r.schoolId !== effectiveSchoolId) return;
        r.students.forEach((st) => {
          const nextUrl = latestStudentByName.get(st.name.trim());
          if (nextUrl && st.photoUrl !== nextUrl) {
            if (st.photoUrl) removedImages.push(st.photoUrl);
            st.photoUrl = nextUrl;
          }
        });
        r.coaches.forEach((co) => {
          const nextUrl = latestCoachByName.get(co.name.trim());
          if (nextUrl && co.photoUrl !== nextUrl) {
            if (co.photoUrl) removedImages.push(co.photoUrl);
            co.photoUrl = nextUrl;
          }
        });
      });
    }

    saveStore(appState);
    removedImages.forEach(deleteUploadIfUnused);
    pruneOrphanPersonUploads(30 * 60 * 1000);
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });

  router.post('/registrations/delete', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin' && user.role !== 'manager' && user.role !== 'registrar' && user.role !== 'school') {
      res.status(403).json({ ok: false, error: 'ไม่มีสิทธิ์ลบรายการสมัคร' });
      return;
    }
    const id = String(req.body?.id || '').trim();
    const idx = appState.registrations.findIndex((r) => r.id === id);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: 'ไม่พบรายการสมัครที่ต้องการลบ' });
      return;
    }
    const target = appState.registrations[idx];
    if (user.role === 'school' && target.schoolId !== user.schoolId) {
      res.status(403).json({ ok: false, error: 'ไม่สามารถลบรายการสมัครของโรงเรียนอื่นได้' });
      return;
    }

    const removedImages = collectRegImages(target);
    appState.registrations.splice(idx, 1);
    delete appState.absentRegs[id];
    delete appState.recusedJudges[id];
    delete appState.tieBreakNotes[id];
    delete appState.scores[id];
    delete appState.scoreCriteriaDetails[id];
    delete appState.roundScores[id];
    delete appState.roundScoreCriteriaDetails[id];
    delete appState.checkIns[id];
    delete appState.trophyCheckIns[id];
    delete appState.dharmaQuizSheets[id];
    removeRegFromCompetitionOrders(id);
    saveStore(appState);
    removedImages.forEach(deleteUploadIfUnused);
    res.json({ ok: true, message: 'ยกเลิกการสมัครแข่งขันเรียบร้อยแล้ว', state: buildClientState(user) });
  });

  router.post('/competition/checkin', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin' && user.role !== 'manager' && user.role !== 'registrar') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบ ผู้จัดการแข่งขัน หรือเจ้าหน้าที่ลงทะเบียนเท่านั้น' });
      return;
    }
    const status = String(req.body?.status || '').trim();
    if (!['checked_in', 'pending', 'absent'].includes(status)) {
      res.status(400).json({ ok: false, error: 'สถานะการลงทะเบียนเข้าร่วมแข่งขันไม่ถูกต้อง' });
      return;
    }

    const regId = String(req.body?.registrationId || '').trim();
    const rawRegIds = Array.isArray(req.body?.registrationIds)
      ? req.body.registrationIds.map((id: unknown) => String(id || '').trim()).filter(Boolean)
      : [];
    const batchSchoolId = String(req.body?.schoolId || '').trim();
    const batchCompId = String(req.body?.competitionId || '').trim();
    const batchLevel = String(req.body?.level || '').trim();
    const pendingOnly = Boolean(req.body?.pendingOnly);

    let targetRegs: AppRegistration[] = [];
    if (regId) {
      const found = appState.registrations.find((r) => r.id === regId);
      if (found) targetRegs = [found];
    } else if (rawRegIds.length > 0) {
      const idSet = new Set(rawRegIds);
      targetRegs = appState.registrations.filter((r) => idSet.has(r.id));
    } else if (pendingOnly) {
      targetRegs = appState.registrations.filter((r) => {
        if (batchSchoolId && r.schoolId !== batchSchoolId) return false;
        if (batchCompId && batchCompId !== 'all' && r.competitionId !== batchCompId) return false;
        if (batchLevel && batchLevel !== 'ทั้งหมด' && String(r.level || '').trim() !== batchLevel) return false;
        const isCheckedIn = Boolean(appState.checkIns[r.id]?.checkedIn);
        const isAbsent = Boolean(appState.absentRegs[r.id]);
        return !isCheckedIn && !isAbsent;
      });
    } else if (batchSchoolId && batchCompId) {
      targetRegs = appState.registrations.filter(
        (r) =>
          r.schoolId === batchSchoolId &&
          r.competitionId === batchCompId &&
          (!batchLevel || batchLevel === 'ทั้งหมด' || String(r.level || '').trim() === batchLevel)
      );
    }

    if (targetRegs.length === 0) {
      res.status(404).json({ ok: false, error: pendingOnly ? 'ไม่พบทีมที่ยังไม่ได้ลงทะเบียนรายงานตัว' : 'ไม่พบรายการผู้เข้าแข่งขันที่ต้องการลงทะเบียน' });
      return;
    }

    if (status === 'absent') {
      const lockedReg = targetRegs.find((reg) => {
        const metaKey = `${reg.competitionId}__${reg.level}`;
        return Boolean(appState.evalMeta[metaKey]?.approved);
      });
      if (lockedReg) {
        res.status(403).json({ ok: false, error: 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถปรับสถานะไม่เข้าร่วมได้' });
        return;
      }
    }

    const nowIso = new Date().toISOString();
    targetRegs.forEach((reg) => {
      if (status === 'absent') {
        appState.absentRegs[reg.id] = true;
        delete appState.scores[reg.id];
        delete appState.scoreCriteriaDetails[reg.id];
        delete appState.roundScores[reg.id];
        delete appState.roundScoreCriteriaDetails[reg.id];
        delete appState.checkIns[reg.id];
        delete appState.trophyCheckIns[reg.id];
        delete appState.dharmaQuizSheets[reg.id];
        removeRegFromCompetitionOrders(reg.id);
      } else if (status === 'checked_in') {
        delete appState.absentRegs[reg.id];
        appState.checkIns[reg.id] = {
          checkedIn: true,
          checkedInAt: nowIso,
          updatedBy: user.displayName,
        };
      } else {
        delete appState.absentRegs[reg.id];
        delete appState.checkIns[reg.id];
      }
    });

    saveScoresDomain(appState);
    const isBatch = targetRegs.length > 1 || Boolean(batchSchoolId) || pendingOnly;
    const msg =
      status === 'checked_in'
        ? isBatch
          ? `ลงทะเบียนรายงานตัวเข้าร่วมแข่งขันแบบโรงเรียนเรียบร้อยแล้ว (${targetRegs.length} ทีม)`
          : 'ลงทะเบียนรายงานตัวเข้าร่วมแข่งขันเรียบร้อยแล้ว'
        : status === 'absent'
        ? pendingOnly
          ? `แจ้งสถานะไม่เข้าร่วมแข่งขันสำหรับทีมที่ยังไม่ลงทะเบียนเรียบร้อยแล้ว (${targetRegs.length} ทีม)`
          : isBatch
          ? `บันทึกสถานะไม่เข้าร่วมแข่งขันทั้งโรงเรียนเรียบร้อยแล้ว (${targetRegs.length} ทีม)`
          : 'บันทึกสถานะไม่เข้าร่วมแข่งขันเรียบร้อยแล้ว'
        : isBatch
        ? `ยกเลิกการลงทะเบียนรายงานตัวทั้งโรงเรียนเรียบร้อยแล้ว (${targetRegs.length} ทีม)`
        : 'ยกเลิกการลงทะเบียนรายงานตัวเรียบร้อยแล้ว';
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });

  router.post('/trophy/checkin', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin' && user.role !== 'manager' && user.role !== 'registrar') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบ ผู้จัดการแข่งขัน หรือเจ้าหน้าที่ลงทะเบียนเท่านั้น' });
      return;
    }
    const regId = String(req.body?.registrationId || '').trim();
    const status = String(req.body?.status || '').trim();
    if (!regId) {
      res.status(400).json({ ok: false, error: 'กรุณาระบุรหัสทีม' });
      return;
    }
    if (!['registered', 'received', 'pending'].includes(status)) {
      res.status(400).json({ ok: false, error: 'สถานะการลงทะเบียนเข้ารับโล่ไม่ถูกต้อง' });
      return;
    }
    const reg = appState.registrations.find((r) => r.id === regId);
    if (!reg) {
      res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลทีมในระบบ' });
      return;
    }
    if (appState.absentRegs[regId]) {
      res.status(400).json({ ok: false, error: 'ทีมนี้แจ้งไม่เข้าร่วมแข่งขัน ไม่สามารถลงทะเบียนเข้ารับโล่ได้' });
      return;
    }

    if (status === 'pending') {
      delete appState.trophyCheckIns[regId];
      saveScoresDomain(appState);
      res.json({
        ok: true,
        message: 'ยกเลิกการลงทะเบียนเข้ารับโล่รางวัลเรียบร้อยแล้ว',
        state: buildClientState(user),
      });
      return;
    }

    const ranked = getRankedEntryForRegistration(regId);
    if (!ranked || ranked.rankNum < 1 || ranked.rankNum > 5) {
      res.status(400).json({
        ok: false,
        error: 'ทีมนี้ยังไม่มีผลคะแนนติดลำดับที่ 1–5 ในกิจกรรมและระดับชั้นนี้ ไม่สามารถลงทะเบียนเข้ารับโล่รางวัลได้',
      });
      return;
    }

    const recipientName = String(req.body?.recipientName || '').replace(/\s+/g, ' ').trim().slice(0, 120);
    const note = String(req.body?.note || '').replace(/\s+/g, ' ').trim().slice(0, 250);
    const nowIso = new Date().toISOString();
    const prev = appState.trophyCheckIns[regId];

    appState.trophyCheckIns[regId] = {
      status: status as 'registered' | 'received',
      checkedIn: true,
      checkedInAt: prev?.checkedInAt || nowIso,
      receivedAt: status === 'received' ? (prev?.receivedAt || nowIso) : undefined,
      updatedBy: user.displayName,
      recipientName: recipientName || prev?.recipientName || undefined,
      note: note || prev?.note || undefined,
    };
    saveScoresDomain(appState);

    res.json({
      ok: true,
      message:
        status === 'received'
          ? 'บันทึกการมอบโล่รางวัลเรียบร้อยแล้ว'
          : 'ลงทะเบียนเข้ารับโล่รางวัลเรียบร้อยแล้ว',
      state: buildClientState(user),
    });
  });

  router.post('/visitors/track', (req: Request, res: Response) => {
    const visitorId = String(req.body?.visitorId || '').trim();
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(visitorId)) {
      res.status(400).json({ ok: false, error: 'รหัสผู้เยี่ยมชมไม่ถูกต้อง' });
      return;
    }
    const countVisit = Boolean(req.body?.countVisit);
    const today = getBangkokDateString();
    if (countedVisitDay !== today) {
      countedVisitDay = today;
      countedVisitIds.clear();
      persistVisitorDailyFile();
    }

    activeVisitors.set(visitorId, Date.now());
    scheduleVisitorActiveSave();
    getSessionFromReq(req, false);
    let statsChanged = false;
    let countedNewVisit = false;
    const prev = mergeVisitorStats(appState.visitorStats);
    if (prev.todayDate !== today) {
      prev.todayDate = today;
      prev.todayVisits = prev.dailyCounts[today] || 0;
      statsChanged = true;
    }

    if (countVisit && !countedVisitIds.has(visitorId)) {
      countedVisitIds.add(visitorId);
      prev.totalVisits = Math.max(prev.totalVisits + 1, prev.todayVisits + 1);
      prev.todayVisits += 1;
      prev.dailyCounts[today] = prev.todayVisits;
      const prunedDaily: Record<string, number> = {};
      Object.entries(prev.dailyCounts)
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-60)
        .forEach(([k, v]) => {
          prunedDaily[k] = v;
        });
      prev.dailyCounts = prunedDaily;
      prev.updatedAt = new Date().toISOString();
      statsChanged = true;
      countedNewVisit = true;
      persistVisitorDailyFile();
    }

    if (statsChanged) {
      appState.visitorStats = prev;
      if (countedNewVisit) {
        flushVisitorStatsSave();
      } else {
        scheduleVisitorStatsSave();
      }
    }

    res.json({
      ok: true,
      visitorStats: getClientVisitorStats(),
    });
  });

  // Expose graceful shutdown hook (server.ts closes HTTP server and exits cleanly on SIGTERM/SIGINT)
  const gState = globalThis as Record<string, unknown>;
  gState.__mbShutdownHook = () => {
    flushVisitorStatsSave();
    flushVisitorActiveFile();
    flushJudgeActiveFile();
    for (const client of dharmaSseClients) {
      try {
        client.end();
      } catch {
        // ignore client close error
      }
    }
    dharmaSseClients.clear();
    try {
      backendDriver.close?.();
    } catch {
      // ignore close error
    }
  };

  router.post('/schedules/save', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const key = String(req.body?.key || '').trim();
    if (!key) {
      res.status(400).json({ ok: false, error: 'ไม่พบรหัสตารางแข่งขัน' });
      return;
    }
    appState.schedules[key] = {
      venue: String(req.body?.venue || '').trim() || EVENT_VENUE_TH,
      dateLabel: String(req.body?.dateLabel || '').trim() || EVENT_DATE_TH,
      timeRange: String(req.body?.timeRange || '').trim() || '08.30 - 12.00 น.',
      notes: String(req.body?.notes || '').trim(),
    };
    saveStore(appState);
    res.json({ ok: true, message: 'บันทึกตารางการแข่งขันเรียบร้อยแล้ว', state: buildClientState(user) });
  });

  router.post('/criteria/save', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin' && user.role !== 'manager') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบหรือผู้จัดการแข่งขันเท่านั้น' });
      return;
    }
    const competitionId = String(req.body?.competitionId || '').trim();
    if (!APP_COMPETITIONS.some((c) => c.id === competitionId)) {
      res.status(400).json({ ok: false, error: 'ไม่พบรายการแข่งขัน' });
      return;
    }
    const items = Array.isArray(req.body?.criteria) ? req.body.criteria : [];
    const cleaned: CriterionDef[] = [];
    items.forEach((it: any, idx: number) => {
      const label = String(it?.label || '').trim();
      const max = Number(it?.max || 0);
      if (!label || !Number.isFinite(max) || max <= 0) return;
      const key = String(it?.key || '').trim() || `crit_${competitionId}_${Date.now()}_${idx + 1}`;
      cleaned.push({ key, label, max, maxLabel: `${max} คะแนน` });
    });
    if (cleaned.length === 0) {
      res.status(400).json({ ok: false, error: 'ต้องมีเกณฑ์การตัดสินอย่างน้อย 1 ข้อ' });
      return;
    }
    appState.customCriteriaByComp[competitionId] = cleaned;
    saveStore(appState);
    res.json({ ok: true, message: 'บันทึกเกณฑ์การให้คะแนนเรียบร้อยแล้ว', state: buildClientState(user) });
  });

  router.post('/criteria/reset', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin' && user.role !== 'manager') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบหรือผู้จัดการแข่งขันเท่านั้น' });
      return;
    }
    const competitionId = String(req.body?.competitionId || '').trim();
    if (!APP_COMPETITIONS.some((c) => c.id === competitionId)) {
      res.status(400).json({ ok: false, error: 'ไม่พบรายการแข่งขัน' });
      return;
    }
    appState.customCriteriaByComp[competitionId] = getDefaultAppCriteria(competitionId);
    saveStore(appState);
    res.json({ ok: true, message: 'คืนค่าเกณฑ์เริ่มต้นเรียบร้อยแล้ว', state: buildClientState(user) });
  });

  router.post('/cert-config/save', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin' && user.role !== 'manager') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบหรือผู้จัดการแข่งขันเท่านั้น' });
      return;
    }
    const current = mergeCertNumberConfig(appState.certNumberConfig);
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const merged = mergeCertNumberConfig({
      ...current,
      ...body,
      codes: {
        ...current.codes,
        ...(body.codes && typeof body.codes === 'object' ? body.codes : {}),
      },
      startSeq: {
        ...current.startSeq,
        ...(body.startSeq && typeof body.startSeq === 'object' ? body.startSeq : {}),
      },
      overrides:
        body.overrides && typeof body.overrides === 'object' && !Array.isArray(body.overrides)
          ? body.overrides
          : current.overrides,
    });
    appState.certNumberConfig = merged;
    saveStore(appState);
    res.json({ ok: true, message: 'บันทึกการตั้งค่าทะเบียนเลขที่เกียรติบัตรเรียบร้อยแล้ว', state: buildClientState(user) });
  });

  router.post('/cert-config/override', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin' && user.role !== 'manager') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบหรือผู้จัดการแข่งขันเท่านั้น' });
      return;
    }
    const key = String(req.body?.key || '').trim().slice(0, 120);
    if (!key) {
      res.status(400).json({ ok: false, error: 'ไม่พบรหัสรายการเกียรติบัตร' });
      return;
    }
    const value = String(req.body?.certNumber || '').replace(/\s+/g, ' ').trim().slice(0, 100);
    const current = mergeCertNumberConfig(appState.certNumberConfig);
    const nextOverrides = { ...current.overrides };
    if (value) {
      nextOverrides[key] = value;
    } else {
      delete nextOverrides[key];
    }
    appState.certNumberConfig = { ...current, overrides: nextOverrides };
    saveStore(appState);
    res.json({
      ok: true,
      message: value ? 'บันทึกเลขที่เกียรติบัตรที่กำหนดเองเรียบร้อยแล้ว' : 'คืนค่าเลขที่เกียรติบัตรอัตโนมัติเรียบร้อยแล้ว',
      state: buildClientState(user),
    });
  });

  router.post('/cert-config/reset', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin' && user.role !== 'manager') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบหรือผู้จัดการแข่งขันเท่านั้น' });
      return;
    }
    const clearOverrides = Boolean(req.body?.clearOverrides);
    const def = getDefaultCertNumberConfig();
    const current = mergeCertNumberConfig(appState.certNumberConfig);
    appState.certNumberConfig = clearOverrides ? def : { ...def, overrides: current.overrides };
    saveStore(appState);
    res.json({ ok: true, message: 'คืนค่ารูปแบบเลขที่เกียรติบัตรมาตรฐานเรียบร้อยแล้ว', state: buildClientState(user) });
  });

  router.post('/admin/event-config', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const current = mergeEventConfig(appState.eventConfig);
    const merged = mergeEventConfig({ ...current, ...body });
    appState.eventConfig = merged;
    if (body.syncCertYear) {
      const curCert = mergeCertNumberConfig(appState.certNumberConfig);
      appState.certNumberConfig = mergeCertNumberConfig({ ...curCert, year: merged.year });
    }
    saveStore(appState);
    res.json({
      ok: true,
      message: body.syncCertYear
        ? `บันทึกการตั้งค่าประจำปี ${merged.year} และซิงค์ปีเลขที่เกียรติบัตรเรียบร้อยแล้ว`
        : `บันทึกการตั้งค่าประจำปี ${merged.year} เรียบร้อยแล้ว`,
      state: buildClientState(user),
    });
  });

  router.post('/admin/reset-year', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const confirmText = String(body.confirmText || '').trim();
    if (confirmText !== 'เริ่มปีใหม่') {
      res.status(400).json({ ok: false, error: 'กรุณาพิมพ์คำยืนยัน "เริ่มปีใหม่" ให้ถูกต้องก่อนดำเนินการ' });
      return;
    }

    const clearRegistrations = body.clearRegistrations !== false;
    const clearDharmaConfigs = Boolean(body.clearDharmaConfigs);
    const clearCertOverrides = body.clearCertOverrides !== false;
    const clearJudges = Boolean(body.clearJudges);
    const clearAnnouncements = Boolean(body.clearAnnouncements);
    const clearSupportThreads = Boolean(body.clearSupportThreads);
    const clearVisitorStats = Boolean(body.clearVisitorStats);
    const closeRegistration = body.closeRegistration !== false;

    const cleared = {
      registrations: 0,
      judges: 0,
      announcements: 0,
      supportThreads: 0,
      certOverrides: 0,
    };

    if (clearRegistrations) {
      cleared.registrations = appState.registrations.length;
      appState.registrations = [];
      appState.scores = {};
      appState.scoreCriteriaDetails = {};
      appState.roundScores = {};
      appState.roundScoreCriteriaDetails = {};
      appState.checkIns = {};
      appState.trophyCheckIns = {};
      appState.evalMeta = {};
      appState.absentRegs = {};
      appState.recusedJudges = {};
      appState.tieBreakNotes = {};
      appState.dharmaQuizSheets = {};
      appState.competitionOrders = {};
      const claimIds: string[] = [];
      dharmaQuizClaims.forEach((_claim, regId) => claimIds.push(regId));
      claimIds.forEach((regId) => dharmaQuizClaims.delete(regId));
    }
    if (clearDharmaConfigs) {
      appState.dharmaQuizConfigs = {};
    }
    if (clearCertOverrides) {
      const curCert = mergeCertNumberConfig(appState.certNumberConfig);
      cleared.certOverrides = Object.keys(curCert.overrides || {}).length;
      appState.certNumberConfig = { ...curCert, overrides: {} };
    }
    if (clearJudges) {
      cleared.judges = appState.judges.length;
      appState.judges = [];
      judgePinFailures.clear();
      judgeLastSeenAt.clear();
      flushJudgeActiveFile();
    }
    if (clearAnnouncements) {
      const curBoard = mergeAnnouncementBoard(appState.announcementBoard);
      cleared.announcements = curBoard.items.length;
      appState.announcementBoard = { ...curBoard, items: [] };
    }
    if (clearSupportThreads) {
      cleared.supportThreads = appState.supportThreads.length;
      appState.supportThreads = [];
    }
    if (clearVisitorStats) {
      appState.visitorStats = createDefaultVisitorStats();
    }
    if (closeRegistration) {
      appState.registrationOpen = false;
    }

    saveStore(appState);
    if (clearRegistrations || clearDharmaConfigs) {
      broadcastDharmaSync();
    }
    res.json({
      ok: true,
      message: `รีเซ็ตข้อมูลสำหรับเริ่มปีใหม่เรียบร้อยแล้ว (ล้างทีมสมัคร ${cleared.registrations} ทีม${clearJudges ? `, กรรมการ ${cleared.judges} ท่าน` : ''})`,
      cleared,
      state: buildClientState(user),
    });
  });

  router.post('/admin/schools/save', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const id = typeof req.body?.id === 'string' && req.body.id.trim() ? req.body.id.trim() : null;
    const schoolCode = String(req.body?.schoolCode || '').trim();
    const name = String(req.body?.name || '').trim().slice(0, 200);
    const director = String(req.body?.director || '').trim().slice(0, 200) || '-';
    const phone = String(req.body?.phone || '').trim().slice(0, 60) || '-';
    const subdistrict = String(req.body?.subdistrict || '').trim().slice(0, 120);
    const district = String(req.body?.district || '').trim().slice(0, 120);
    const province = String(req.body?.province || '').trim().slice(0, 120);
    const postalCode = String(req.body?.postalCode || '').trim().slice(0, 10);
    const password = String(req.body?.password || '').trim();

    if (!schoolCode || !name) {
      res.status(400).json({ ok: false, error: 'กรุณากรอกรหัสสถานศึกษาและชื่อโรงเรียน' });
      return;
    }
    if (postalCode && !/^\d{5}$/.test(postalCode)) {
      res.status(400).json({ ok: false, error: 'กรุณากรอกรหัสไปรษณีย์เป็นตัวเลข 5 หลัก' });
      return;
    }
    if (appState.schools.some((s) => s.id !== id && s.schoolCode.trim() === schoolCode)) {
      res.status(409).json({ ok: false, error: 'รหัสสถานศึกษานี้มีในระบบแล้ว' });
      return;
    }

    let msg = '';
    if (id) {
      const idx = appState.schools.findIndex((s) => s.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลโรงเรียน' });
        return;
      }
      appState.schools[idx] = {
        ...appState.schools[idx],
        schoolCode,
        name,
        director,
        phone,
        subdistrict,
        district,
        province,
        postalCode,
        passwordHash: password ? hashSecret(password) : appState.schools[idx].passwordHash,
      };
      msg = 'แก้ไขข้อมูลโรงเรียนเรียบร้อยแล้ว';
    } else {
      const safeSlug = schoolCode.replace(/[^a-zA-Z0-9_-]/g, '') || crypto.randomBytes(3).toString('hex');
      appState.schools.push({
        id: `sch-${safeSlug}-${Date.now()}`,
        schoolCode,
        passwordHash: hashSecret(password || '1234'),
        name,
        director,
        phone,
        subdistrict,
        district,
        province,
        postalCode,
      });
      msg = 'เพิ่มโรงเรียนเข้าสู่ระบบเรียบร้อยแล้ว';
    }

    saveStore(appState);
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });

  router.post('/school/profile/save', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'school' || !user.schoolId) {
      res.status(403).json({ ok: false, error: 'เฉพาะบัญชีโรงเรียนที่เข้าสู่ระบบแล้วเท่านั้น' });
      return;
    }
    const idx = appState.schools.findIndex((s) => s.id === user.schoolId);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลโรงเรียนของท่าน' });
      return;
    }
    const name = String(req.body?.name || '').trim().slice(0, 200);
    const director = String(req.body?.director || '').trim().slice(0, 200);
    const phone = String(req.body?.phone || '').trim().slice(0, 60);
    const subdistrict = String(req.body?.subdistrict || '').trim().slice(0, 120);
    const district = String(req.body?.district || '').trim().slice(0, 120);
    const province = String(req.body?.province || '').trim().slice(0, 120);
    const postalCode = String(req.body?.postalCode || '').trim().slice(0, 10);
    const newPassword = String(req.body?.password || '').trim();

    if (!name || !director) {
      res.status(400).json({ ok: false, error: 'กรุณากรอกชื่อโรงเรียนและชื่อผู้อำนวยการให้ครบถ้วน' });
      return;
    }
    if (!subdistrict || !district || !province || !postalCode) {
      res.status(400).json({
        ok: false,
        error: 'กรุณากรอกข้อมูลที่อยู่โรงเรียน (ตำบล อำเภอ จังหวัด รหัสไปรษณีย์) ให้ครบถ้วน',
      });
      return;
    }
    if (!/^\d{5}$/.test(postalCode)) {
      res.status(400).json({ ok: false, error: 'กรุณากรอกรหัสไปรษณีย์เป็นตัวเลข 5 หลัก' });
      return;
    }
    if (newPassword && newPassword.length < 4) {
      res.status(400).json({ ok: false, error: 'รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 4 ตัวอักษร' });
      return;
    }

    appState.schools[idx] = {
      ...appState.schools[idx],
      name,
      director,
      phone: phone || '-',
      subdistrict,
      district,
      province,
      postalCode,
      passwordHash: newPassword ? hashSecret(newPassword) : appState.schools[idx].passwordHash,
    };

    const nextUser: AppSessionUser = {
      ...user,
      displayName: name,
    };
    const nextToken = signAppToken(nextUser);
    setSessionCookie(req, res, nextToken);
    saveStore(appState);
    res.json({
      ok: true,
      token: nextToken,
      message: newPassword
        ? 'บันทึกข้อมูลโรงเรียนและเปลี่ยนรหัสผ่านเรียบร้อยแล้ว'
        : 'บันทึกข้อมูลโรงเรียนเรียบร้อยแล้ว',
      state: buildClientState(nextUser),
    });
  });

  router.post('/admin/schools/delete', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const id = String(req.body?.id || '').trim();
    const before = appState.schools.length;
    appState.schools = appState.schools.filter((s) => s.id !== id);
    if (appState.schools.length === before) {
      res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลโรงเรียน' });
      return;
    }
    const removedImages: string[] = [];
    appState.registrations = appState.registrations.filter((r) => {
      if (r.schoolId === id) {
        removedImages.push(...collectRegImages(r));
        delete appState.scores[r.id];
        delete appState.scoreCriteriaDetails[r.id];
        delete appState.roundScores[r.id];
        delete appState.roundScoreCriteriaDetails[r.id];
        delete appState.checkIns[r.id];
        delete appState.absentRegs[r.id];
        delete appState.recusedJudges[r.id];
        delete appState.tieBreakNotes[r.id];
        delete appState.dharmaQuizSheets[r.id];
        removeRegFromCompetitionOrders(r.id);
        return false;
      }
      return true;
    });
    saveStore(appState);
    removedImages.forEach(deleteUploadIfUnused);
    res.json({ ok: true, message: 'ลบโรงเรียนเรียบร้อยแล้ว', state: buildClientState(user) });
  });

  router.post('/admin/judges/save', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const id = typeof req.body?.id === 'string' && req.body.id.trim() ? req.body.id.trim() : null;
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '').trim();
    const pin = normalizePinDigits(req.body?.pin);
    const name = String(req.body?.name || '').trim();
    const phone = String(req.body?.phone || '').trim().slice(0, 30);
    const phoneLast6 = derivePinFromPhoneLast6(phone);
    const position = String(req.body?.position || 'กรรมการตัดสิน').trim() || 'กรรมการตัดสิน';
    const competitionId = normalizeJudgePanelCompetitionId(String(req.body?.competitionId || 'comp-1').trim());
    const level = String(req.body?.level || '').trim();
    const schoolId = String(req.body?.schoolId || '').trim();
    const photoUrl = saveImageToUploadFolder(String(req.body?.photoUrl || ''), 'judges', 'jdg');

    const comp = APP_COMPETITIONS.find((c) => c.id === competitionId);
    if (!comp || !comp.levels.includes(level)) {
      res.status(400).json({ ok: false, error: 'รายการแข่งขันหรือระดับชั้นไม่ถูกต้อง' });
      return;
    }
    if (schoolId && !appState.schools.some((s) => s.id === schoolId)) {
      res.status(400).json({ ok: false, error: 'ไม่พบข้อมูลโรงเรียนสังกัดที่เลือก' });
      return;
    }
    if (!username || !name) {
      res.status(400).json({ ok: false, error: 'กรุณากรอก Username และชื่อ-นามสกุลกรรมการ' });
      return;
    }
    if (pin !== '' && !/^\d{4,6}$/.test(pin)) {
      res.status(400).json({ ok: false, error: 'รหัส PIN สำหรับสแกน QR ต้องเป็นตัวเลข 4–6 หลักเท่านั้น' });
      return;
    }
    if (appState.judges.some((j) => j.id !== id && j.username.trim() === username)) {
      res.status(409).json({ ok: false, error: 'Username กรรมการนี้มีอยู่ในระบบแล้ว' });
      return;
    }

    let oldPhoto = '';
    let msg = '';
    if (id) {
      const idx = appState.judges.findIndex((j) => j.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลกรรมการ' });
        return;
      }
      const prevPhone = String(appState.judges[idx].phone || '').trim();
      const autoPinFromChangedPhone = !pin && phone !== '' && phone !== prevPhone ? phoneLast6 : '';
      const resolvedPin = pin || autoPinFromChangedPhone;
      oldPhoto = appState.judges[idx].photoUrl || '';
      appState.judges[idx] = {
        ...appState.judges[idx],
        username,
        name,
        phone,
        position,
        competitionId,
        level,
        schoolId,
        photoUrl,
        passwordHash: password ? hashSecret(password) : appState.judges[idx].passwordHash,
        qrToken: appState.judges[idx].qrToken || generateJudgeQrToken(),
        pinHash: resolvedPin
          ? hashSecret(resolvedPin)
          : (appState.judges[idx].pinHash || hashSecret(phoneLast6 || '1234')),
      };
      if (resolvedPin) {
        clearJudgePinFailures(id);
      }
      msg = 'แก้ไขข้อมูลกรรมการเรียบร้อยแล้ว';
    } else {
      const initialPin = pin || phoneLast6 || '1234';
      appState.judges.push({
        id: `jdg-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        username,
        passwordHash: hashSecret(password || '1234'),
        name,
        phone,
        position,
        competitionId,
        level,
        schoolId,
        photoUrl,
        qrToken: generateJudgeQrToken(),
        pinHash: hashSecret(initialPin),
      });
      msg = 'เพิ่มกรรมการตัดสินเรียบร้อยแล้ว';
    }

    saveStore(appState);
    if (oldPhoto && oldPhoto !== photoUrl) deleteUploadIfUnused(oldPhoto);
    pruneOrphanPersonUploads(30 * 60 * 1000);
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });

  router.post('/admin/judges/regenerate-qr', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const id = String(req.body?.id || '').trim();
    const idx = appState.judges.findIndex((j) => j.id === id);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลกรรมการ' });
      return;
    }
    appState.judges[idx] = {
      ...appState.judges[idx],
      qrToken: generateJudgeQrToken(),
    };
    clearJudgePinFailures(id);
    saveStore(appState);
    res.json({ ok: true, message: 'ออกรหัส QR ใหม่สำหรับกรรมการเรียบร้อยแล้ว', state: buildClientState(user) });
  });

  router.post('/admin/judges/delete', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const id = String(req.body?.id || '').trim();
    const target = appState.judges.find((j) => j.id === id);
    if (!target) {
      res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลกรรมการ' });
      return;
    }
    appState.judges = appState.judges.filter((j) => j.id !== id);
    clearJudgePinFailures(id);
    Object.keys(appState.recusedJudges).forEach((regId) => {
      if (appState.recusedJudges[regId]?.[id]) {
        delete appState.recusedJudges[regId][id];
        if (Object.keys(appState.recusedJudges[regId]).length === 0) {
          delete appState.recusedJudges[regId];
        }
      }
    });
    saveStore(appState);
    if (target.photoUrl) deleteUploadIfUnused(target.photoUrl);
    res.json({ ok: true, message: 'ลบข้อมูลกรรมการเรียบร้อยแล้ว', state: buildClientState(user) });
  });

  router.post('/organizing-committee/save', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin' && user.role !== 'manager') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบหรือผู้จัดการแข่งขันเท่านั้น' });
      return;
    }
    const id = typeof req.body?.id === 'string' && req.body.id.trim() ? req.body.id.trim() : null;
    const name = String(req.body?.name || '').replace(/\s+/g, ' ').trim().slice(0, 120);
    const position = String(req.body?.position || 'กรรมการจัดงาน').replace(/\s+/g, ' ').trim().slice(0, 120) || 'กรรมการจัดงาน';
    const duty = String(req.body?.duty || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    const organization = String(req.body?.organization || '').replace(/\s+/g, ' ').trim().slice(0, 180);
    const phone = String(req.body?.phone || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    if (!name) {
      res.status(400).json({ ok: false, error: 'กรุณากรอกชื่อ-นามสกุลกรรมการจัดงาน' });
      return;
    }

    const rawPhoto = String(req.body?.photoUrl || '').trim();
    const photoUrl = rawPhoto ? saveImageToUploadFolder(rawPhoto, 'judges', 'org') : '';
    if (!Array.isArray(appState.organizingCommittee)) {
      appState.organizingCommittee = [];
    }

    let oldPhoto = '';
    let msg = '';
    let savedMember: StoredOrganizingCommitteeMember;
    if (id) {
      const idx = appState.organizingCommittee.findIndex((m) => m.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลกรรมการจัดงานที่ต้องการแก้ไข' });
        return;
      }
      oldPhoto = appState.organizingCommittee[idx].photoUrl || '';
      const nextPhoto = photoUrl || (rawPhoto === '' ? '' : oldPhoto);
      savedMember = {
        ...appState.organizingCommittee[idx],
        name,
        position,
        duty,
        organization,
        phone,
        photoUrl: nextPhoto,
      };
      appState.organizingCommittee[idx] = savedMember;
      msg = 'แก้ไขข้อมูลกรรมการจัดงานเรียบร้อยแล้ว';
    } else {
      savedMember = {
        id: `org-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        name,
        position,
        duty,
        organization,
        phone,
        photoUrl,
        createdAt: new Date().toISOString(),
      };
      appState.organizingCommittee.push(savedMember);
      msg = 'เพิ่มรายชื่อกรรมการจัดงานเรียบร้อยแล้ว';
    }

    saveStore(appState);
    if (oldPhoto && oldPhoto !== savedMember.photoUrl) {
      deleteUploadIfUnused(oldPhoto);
    }
    pruneOrphanPersonUploads(30 * 60 * 1000);
    res.json({ ok: true, message: msg, member: savedMember, state: buildClientState(user) });
  });

  router.post('/organizing-committee/delete', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin' && user.role !== 'manager') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบหรือผู้จัดการแข่งขันเท่านั้น' });
      return;
    }
    const id = String(req.body?.id || '').trim();
    if (!Array.isArray(appState.organizingCommittee)) {
      appState.organizingCommittee = [];
    }
    const target = appState.organizingCommittee.find((m) => m.id === id);
    if (!target) {
      res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลกรรมการจัดงานที่ต้องการลบ' });
      return;
    }
    appState.organizingCommittee = appState.organizingCommittee.filter((m) => m.id !== id);
    saveStore(appState);
    if (target.photoUrl) deleteUploadIfUnused(target.photoUrl);
    res.json({ ok: true, message: 'ลบรายชื่อกรรมการจัดงานเรียบร้อยแล้ว', state: buildClientState(user) });
  });

  router.post('/admin/managers/save', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const id = typeof req.body?.id === 'string' && req.body.id.trim() ? req.body.id.trim() : null;
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '').trim();
    const name = String(req.body?.name || '').trim();
    const phone = String(req.body?.phone || '').trim() || '-';

    if (!username || !name) {
      res.status(400).json({ ok: false, error: 'กรุณากรอก Username และชื่อ-นามสกุลผู้จัดการแข่งขัน' });
      return;
    }
    if (!id && password.length < 4) {
      res.status(400).json({ ok: false, error: 'กรุณากำหนดรหัสผ่านอย่างน้อย 4 ตัวอักษร' });
      return;
    }
    if (id && password && password.length < 4) {
      res.status(400).json({ ok: false, error: 'รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร' });
      return;
    }
    if (appState.managers.some((m) => m.id !== id && m.username.trim() === username)) {
      res.status(409).json({ ok: false, error: 'Username ผู้จัดการแข่งขันนี้มีอยู่ในระบบแล้ว' });
      return;
    }

    let msg = '';
    if (id) {
      const idx = appState.managers.findIndex((m) => m.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลผู้จัดการแข่งขัน' });
        return;
      }
      appState.managers[idx] = {
        ...appState.managers[idx],
        username,
        name,
        phone,
        passwordHash: password ? hashSecret(password) : appState.managers[idx].passwordHash,
      };
      msg = 'แก้ไขข้อมูลผู้จัดการแข่งขันเรียบร้อยแล้ว';
    } else {
      appState.managers.push({
        id: `mgr-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        username,
        passwordHash: hashSecret(password),
        name,
        phone,
      });
      msg = 'เพิ่มผู้จัดการแข่งขันเรียบร้อยแล้ว';
    }

    saveStore(appState);
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });

  router.post('/admin/managers/delete', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const id = String(req.body?.id || '').trim();
    const before = appState.managers.length;
    appState.managers = appState.managers.filter((m) => m.id !== id);
    if (appState.managers.length === before) {
      res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลผู้จัดการแข่งขัน' });
      return;
    }
    saveStore(appState);
    res.json({ ok: true, message: 'ลบผู้จัดการแข่งขันเรียบร้อยแล้ว', state: buildClientState(user) });
  });

  router.post('/admin/registrars/save', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const id = typeof req.body?.id === 'string' && req.body.id.trim() ? req.body.id.trim() : null;
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '').trim();
    const name = String(req.body?.name || '').trim();
    const phone = String(req.body?.phone || '').trim() || '-';

    if (!username || !name) {
      res.status(400).json({ ok: false, error: 'กรุณากรอก Username และชื่อ-นามสกุลเจ้าหน้าที่ลงทะเบียน' });
      return;
    }
    if (!id && password.length < 4) {
      res.status(400).json({ ok: false, error: 'กรุณากำหนดรหัสผ่านอย่างน้อย 4 ตัวอักษร' });
      return;
    }
    if (id && password && password.length < 4) {
      res.status(400).json({ ok: false, error: 'รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร' });
      return;
    }
    if (appState.registrars.some((r) => r.id !== id && r.username.trim() === username)) {
      res.status(409).json({ ok: false, error: 'Username เจ้าหน้าที่ลงทะเบียนนี้มีอยู่ในระบบแล้ว' });
      return;
    }

    let msg = '';
    if (id) {
      const idx = appState.registrars.findIndex((r) => r.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลเจ้าหน้าที่ลงทะเบียน' });
        return;
      }
      appState.registrars[idx] = {
        ...appState.registrars[idx],
        username,
        name,
        phone,
        passwordHash: password ? hashSecret(password) : appState.registrars[idx].passwordHash,
      };
      msg = 'แก้ไขข้อมูลเจ้าหน้าที่ลงทะเบียนเรียบร้อยแล้ว';
    } else {
      appState.registrars.push({
        id: `regis-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        username,
        passwordHash: hashSecret(password),
        name,
        phone,
      });
      msg = 'เพิ่มเจ้าหน้าที่ลงทะเบียนเรียบร้อยแล้ว';
    }

    saveStore(appState);
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });

  router.post('/admin/registrars/delete', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const id = String(req.body?.id || '').trim();
    const before = appState.registrars.length;
    appState.registrars = appState.registrars.filter((r) => r.id !== id);
    if (appState.registrars.length === before) {
      res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลเจ้าหน้าที่ลงทะเบียน' });
      return;
    }
    saveStore(appState);
    res.json({ ok: true, message: 'ลบเจ้าหน้าที่ลงทะเบียนเรียบร้อยแล้ว', state: buildClientState(user) });
  });

  router.post('/admin/settings', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }

    if (typeof req.body?.registrationOpen === 'boolean') {
      appState.registrationOpen = req.body.registrationOpen;
    }
    if (req.body?.newsTicker && typeof req.body.newsTicker === 'object') {
      const nt = req.body.newsTicker as Record<string, unknown>;
      appState.newsTicker = {
        enabled: typeof nt.enabled === 'boolean' ? nt.enabled : appState.newsTicker.enabled,
        text: typeof nt.text === 'string'
          ? nt.text.replace(/\s+/g, ' ').trim().slice(0, 800)
          : appState.newsTicker.text,
      };
    }
    if (typeof req.body?.announcementBoardEnabled === 'boolean') {
      appState.announcementBoard = {
        ...mergeAnnouncementBoard(appState.announcementBoard),
        enabled: req.body.announcementBoardEnabled,
      };
    }
    if (req.body?.menuPermissions && typeof req.body.menuPermissions === 'object') {
      for (const [k, v] of Object.entries(req.body.menuPermissions)) {
        if (Object.prototype.hasOwnProperty.call(appState.menuPermissions, k)) {
          appState.menuPermissions[k] = Boolean(v);
        }
      }
    }
    let refreshedToken: string | undefined;
    if (req.body?.adminCredentials && typeof req.body.adminCredentials === 'object') {
      const c = req.body.adminCredentials;
      const curPass = String(c.currentPass || '').trim();
      const newUser = String(c.newUsername || '').trim();
      const newDisplay = String(c.newDisplayName || '').trim();
      const newPass = String(c.newPass || '').trim();

      if (!verifySecret(curPass, appState.adminCredentials.passwordHash)) {
        res.status(400).json({ ok: false, error: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' });
        return;
      }
      if (!newUser) {
        res.status(400).json({ ok: false, error: 'กรุณาระบุชื่อผู้ใช้ Admin' });
        return;
      }
      if (newPass && newPass.length < 4) {
        res.status(400).json({ ok: false, error: 'รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร' });
        return;
      }
      appState.adminCredentials.username = newUser;
      if (newDisplay) {
        appState.adminCredentials.displayName = newDisplay;
        user.displayName = newDisplay;
      }
      if (newPass) {
        appState.adminCredentials.passwordHash = hashSecret(newPass);
      }
      refreshedToken = signAppToken(user);
      setSessionCookie(req, res, refreshedToken);
    }

    saveStore(appState);
    res.json({
      ok: true,
      ...(refreshedToken ? { token: refreshedToken } : {}),
      message: 'บันทึกการตั้งค่าระบบเรียบร้อยแล้ว',
      state: buildClientState(user),
    });
  });

  router.post('/admin/backgrounds', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const key = String(req.body?.key || '').trim() as keyof AppBackgrounds;
    const allowed: Array<keyof AppBackgrounds> = [
      'bannerBgUrl',
      'cardLogoUrl',
      'studentCardBgUrl',
      'coachCardBgUrl',
      'judgeCardBgUrl',
      'organizerCardBgUrl',
      'certBgUrl',
    ];
    if (!allowed.includes(key)) {
      res.status(400).json({ ok: false, error: 'ประเภทภาพพื้นหลังไม่ถูกต้อง' });
      return;
    }
    const rawVal = String(req.body?.dataUrl || '').trim();
    const oldVal = appState.backgrounds[key] || '';
    if (!rawVal) {
      appState.backgrounds[key] = '';
      saveStore(appState);
      if (oldVal) deleteUploadIfUnused(oldVal);
      res.json({ ok: true, message: 'ลบรูปภาพพื้นหลังเรียบร้อยแล้ว', state: buildClientState(user) });
      return;
    }
    const savedUrl = saveImageToUploadFolder(rawVal, 'backgrounds', `bg_${key}`);
    if (!savedUrl) {
      res.status(400).json({ ok: false, error: 'ไม่สามารถบันทึกไฟล์รูปภาพพื้นหลังได้ กรุณาใช้ไฟล์ PNG, JPG, GIF หรือ WebP' });
      return;
    }
    appState.backgrounds[key] = savedUrl;
    saveStore(appState);
    if (oldVal && oldVal !== savedUrl) deleteUploadIfUnused(oldVal);
    res.json({ ok: true, url: savedUrl, message: 'บันทึกภาพพื้นหลังลงบนเซิร์ฟเวอร์เรียบร้อยแล้ว', state: buildClientState(user) });
  });

  router.post('/admin/documents', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้นที่อัปโหลดหรือลบเอกสารได้' });
      return;
    }
    const key = String(req.body?.key || '').trim() as DocumentKey;
    if (!DOCUMENT_KEYS.includes(key)) {
      res.status(400).json({ ok: false, error: 'ประเภทเอกสารไม่ถูกต้อง' });
      return;
    }
    const defaults = getDefaultDocuments();
    const oldUrl = appState.documents[key]?.fileUrl || '';
    const currentVisible = appState.documents[key]?.visible !== false;
    const rawDataUrl = String(req.body?.dataUrl || '').trim();

    if (!rawDataUrl) {
      appState.documents[key] = { ...defaults[key], visible: currentVisible };
      saveStore(appState);
      if (oldUrl) deleteUploadIfUnused(oldUrl);
      res.json({
        ok: true,
        message: `ลบไฟล์เอกสาร "${defaults[key].title}" เรียบร้อยแล้ว`,
        state: buildClientState(user),
      });
      return;
    }

    const saved = saveDocumentToUploadFolder(rawDataUrl, key);
    if (!saved) {
      res.status(400).json({
        ok: false,
        error: 'รูปแบบไฟล์ไม่ถูกต้อง รองรับเฉพาะ PDF, PNG, JPG, GIF หรือ WebP (ขนาดไม่เกิน 15 MB)',
      });
      return;
    }

    const requestedName = String(req.body?.fileName || '').trim();
    const cleanFileName = sanitizeDownloadFilename(requestedName, defaults[key].title, saved.ext);
    appState.documents[key] = {
      key,
      title: defaults[key].title,
      fileUrl: saved.fileUrl,
      fileName: cleanFileName,
      mimeType: saved.mimeType,
      fileSize: saved.fileSize,
      updatedAt: new Date().toISOString(),
      visible: currentVisible,
      downloadCount: 0,
      previewCount: 0,
    };
    saveStore(appState);
    if (oldUrl && oldUrl !== saved.fileUrl) deleteUploadIfUnused(oldUrl);
    res.json({
      ok: true,
      message: `อัปโหลดเอกสาร "${defaults[key].title}" ลงบนเซิร์ฟเวอร์เรียบร้อยแล้ว`,
      state: buildClientState(user),
    });
  });

  router.post('/admin/documents/visibility', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้นที่กำหนดการมองเห็นเอกสารได้' });
      return;
    }
    const key = String(req.body?.key || '').trim() as DocumentKey;
    if (!DOCUMENT_KEYS.includes(key)) {
      res.status(400).json({ ok: false, error: 'ประเภทเอกสารไม่ถูกต้อง' });
      return;
    }
    if (typeof req.body?.visible !== 'boolean') {
      res.status(400).json({ ok: false, error: 'ค่าสถานะการแสดงผลไม่ถูกต้อง' });
      return;
    }
    const defaults = getDefaultDocuments();
    const existing = appState.documents[key] || defaults[key];
    appState.documents[key] = {
      ...defaults[key],
      ...existing,
      key,
      title: defaults[key].title,
      visible: req.body.visible,
    };
    saveStore(appState);
    res.json({
      ok: true,
      message: `${req.body.visible ? 'เปิดแสดงผล' : 'ซ่อน'}รายการ "${defaults[key].title}" ในเมนูดาวน์โหลดเอกสารเรียบร้อยแล้ว`,
      state: buildClientState(user),
    });
  });

  router.post('/admin/approval', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const metaKey = String(req.body?.metaKey || '').trim();
    const approved = Boolean(req.body?.approved);
    if (!metaKey || !metaKey.includes('__')) {
      res.status(400).json({ ok: false, error: 'ไม่พบรายการที่ต้องการอนุมัติ' });
      return;
    }
    if (approved) {
      const splitIdx = metaKey.indexOf('__');
      const compId = metaKey.slice(0, splitIdx);
      const lvl = metaKey.slice(splitIdx + 2);
      const tieCheck = computeAppTop5Ties(compId, lvl);
      if (tieCheck.hasTop5Tie) {
        res.status(400).json({
          ok: false,
          error: `พบคะแนนลำดับที่ 1–5 เท่ากัน (${tieCheck.summaryText}) กรุณาแจ้งประธานกรรมการตัดสินจัดลำดับ 1–5 โดยคะแนนไม่เท่ากันก่อนอนุมัติประกาศผล`,
        });
        return;
      }
    }
    const prevMeta = appState.evalMeta[metaKey];
    if (approved) {
      const wasAlreadyApproved = Boolean(prevMeta?.approved);
      appState.evalMeta[metaKey] = {
        ...(prevMeta || {}),
        status: 'completed',
        approved: true,
        approvedAt: wasAlreadyApproved && prevMeta?.approvedAt ? prevMeta.approvedAt : new Date().toISOString(),
        approvedBy: wasAlreadyApproved && prevMeta?.approvedBy ? prevMeta.approvedBy : (user.displayName || 'ผู้ดูแลระบบ'),
      };
    } else {
      const nextMeta: EvalMetaRecord = {
        ...(prevMeta || {}),
        status: 'judging',
        approved: false,
      };
      delete nextMeta.approvedAt;
      delete nextMeta.approvedBy;
      appState.evalMeta[metaKey] = nextMeta;
    }
    saveStore(appState);
    res.json({
      ok: true,
      message: approved ? 'อนุมัติผลการแข่งขันเรียบร้อยแล้ว' : 'ยกเลิกการอนุมัติผลการแข่งขันเรียบร้อยแล้ว',
      state: buildClientState(user),
    });
  });

  router.post('/admin/tie-note', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin' && user.role !== 'manager') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบหรือผู้จัดการแข่งขันเท่านั้น' });
      return;
    }
    const regId = String(req.body?.registrationId || '').trim();
    const reg = appState.registrations.find((r) => r.id === regId);
    if (!reg) {
      res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลทีมผู้เข้าแข่งขัน' });
      return;
    }
    const metaKey = `${reg.competitionId}__${reg.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถแก้ไขหมายเหตุได้' });
      return;
    }
    const note = String(req.body?.note ?? '').trim().slice(0, 500);
    if (note) {
      appState.tieBreakNotes[regId] = note;
    } else {
      delete appState.tieBreakNotes[regId];
    }
    saveStore(appState);
    res.json({
      ok: true,
      message: note ? 'บันทึกหมายเหตุการตัดสินเรียบร้อยแล้ว' : 'ลบหมายเหตุการตัดสินเรียบร้อยแล้ว',
      state: buildClientState(user),
    });
  });

  router.post('/admin/storage/cleanup', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const removedCount = pruneOrphanPersonUploads(0, true);
    res.json({
      ok: true,
      removedCount,
      message:
        removedCount > 0
          ? `ล้างไฟล์รูปภาพและเอกสารที่ไม่ได้ใช้งานออกเรียบร้อยแล้ว (${removedCount} ไฟล์)`
          : 'ไม่พบไฟล์รูปภาพเก่าที่ไม่ได้ใช้งานในระบบ',
      state: buildClientState(user),
    });
  });

  router.post('/admin/scores/save', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin' && user.role !== 'manager') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบหรือผู้จัดการแข่งขันเท่านั้น' });
      return;
    }
    const competitionId = String(req.body?.competitionId || '').trim();
    const level = String(req.body?.level || '').trim();
    const comp = APP_COMPETITIONS.find((c) => c.id === competitionId);
    if (!comp || !comp.levels.includes(level)) {
      res.status(400).json({ ok: false, error: 'รายการแข่งขันหรือระดับชั้นไม่ถูกต้อง' });
      return;
    }

    const metaKey = `${competitionId}__${level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถบันทึกหรือแก้ไขคะแนนได้' });
      return;
    }

    const isTwoRound = isTwoRoundCompetition(competitionId);
    const isDharmaQuiz = competitionId === 'comp-7';
    const reqRound: SingingRound = req.body?.round === 'final' ? 'final' : 'qualifying';
    const levelJudges = appState.judges.filter(
      (j) => isSameJudgePanelCompetition(j.competitionId, competitionId) && String(j.level || '').trim() === level.trim()
    );
    const assignedJudgeIds = new Set(levelJudges.map((j) => j.id));
    const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];
    const confirmOverwrite = Boolean(req.body?.confirmOverwrite);
    const actor = resolveDharmaActor(user, null);

    if (isDharmaQuiz && !confirmOverwrite) {
      pruneDharmaClaims();
      for (const entry of entries) {
        const regId = String(entry?.registrationId || '').trim();
        const reg = appState.registrations.find((r) => r.id === regId);
        if (!reg || reg.competitionId !== competitionId || String(reg.level || '').trim() !== level.trim()) continue;
        if (appState.absentRegs[regId]) continue;
        const judgeScoresInput = entry?.judgeScores && typeof entry.judgeScores === 'object' ? entry.judgeScores : {};
        for (const [judgeId, rawVal] of Object.entries(judgeScoresInput)) {
          const isDharmaDirectAdminKey = judgeId === 'admin' || judgeId === '__direct__';
          if (!assignedJudgeIds.has(judgeId) && !isDharmaDirectAdminKey) continue;
          const isBlank = rawVal === '' || rawVal === null || rawVal === undefined;
          const existing = findExistingDharmaGrader(regId);
          const nextRounded = !isBlank && Number.isFinite(Number(rawVal)) ? Number(Number(rawVal).toFixed(2)) : null;
          const valueChanged = isBlank
            ? existing.hasGraded
            : !existing.hasGraded || existing.score === null || Math.abs(existing.score - (nextRounded as number)) > 0.001;
          if (!valueChanged) continue;

          const activeClaim = dharmaQuizClaims.get(regId);
          if (activeClaim && activeClaim.actorId !== actor.actorId) {
            const schName = appState.schools.find((s) => s.id === reg.schoolId)?.name || 'ทีมนี้';
            res.status(409).json({
              ok: false,
              conflict: true,
              conflictType: 'in_progress',
              registrationId: regId,
              claim: activeClaim,
              error: `ไม่สามารถบันทึกทับได้: ขณะนี้ "${activeClaim.judgeName}" กำลังตรวจ "${schName}" อยู่`,
              state: buildClientState(user),
            });
            return;
          }
          if (existing.hasGraded && existing.actorId && existing.actorId !== actor.actorId) {
            const schName = appState.schools.find((s) => s.id === reg.schoolId)?.name || 'ทีมนี้';
            res.status(409).json({
              ok: false,
              conflict: true,
              conflictType: 'already_graded',
              registrationId: regId,
              existingGraderName: existing.graderName,
              existingScore: existing.score,
              existingMethod: existing.method,
              error: `"${schName}" ถูกตรวจและบันทึกแล้วโดย "${existing.graderName}" (${existing.score !== null ? existing.score.toFixed(2) : '-'} คะแนน) ต้องการบันทึกทับหรือไม่?`,
              state: buildClientState(user),
            });
            return;
          }
        }
      }
    }

    for (const entry of entries) {
      const regId = String(entry?.registrationId || '').trim();
      const reg = appState.registrations.find((r) => r.id === regId);
      if (!reg || reg.competitionId !== competitionId || String(reg.level || '').trim() !== level.trim()) continue;
      if (appState.absentRegs[regId]) continue;

      const judgeScoresInput = entry?.judgeScores && typeof entry.judgeScores === 'object' ? entry.judgeScores : {};
      const judgeById = new Map(levelJudges.map((j) => [j.id, j]));
      for (const [judgeId, rawVal] of Object.entries(judgeScoresInput)) {
        const isDharmaDirectAdminKey = isDharmaQuiz && (judgeId === 'admin' || judgeId === '__direct__');
        if (!assignedJudgeIds.has(judgeId) && !isDharmaDirectAdminKey) continue;
        if (!isDharmaDirectAdminKey && (appState.recusedJudges[regId]?.[judgeId] || isJudgeOwnSchoolRestricted(judgeById.get(judgeId), reg))) continue;

        const isBlank = rawVal === '' || rawVal === null || rawVal === undefined;
        if (isBlank) {
          if (isTwoRound) {
            const prevRounds = appState.roundScores[regId] || {};
            if (prevRounds[reqRound]) {
              delete prevRounds[reqRound]![judgeId];
            }
            const hasFinal = Object.keys(prevRounds.final || {}).length > 0;
            const activeRound: SingingRound = hasFinal ? 'final' : 'qualifying';
            appState.scores[regId] = { ...(prevRounds[activeRound] || {}) };
          } else if (isDharmaQuiz) {
            if (isDharmaDirectAdminKey) {
              delete appState.scores[regId];
              delete appState.scoreCriteriaDetails[regId];
              delete appState.dharmaQuizSheets[regId];
            } else if (appState.scores[regId]) {
              delete appState.scores[regId][judgeId];
              if (appState.scoreCriteriaDetails[regId]) {
                delete appState.scoreCriteriaDetails[regId][judgeId];
              }
              if (Object.keys(appState.scores[regId]).length === 0) {
                delete appState.dharmaQuizSheets[regId];
              }
            }
            dharmaQuizClaims.delete(regId);
          } else {
            if (appState.scores[regId]) {
              delete appState.scores[regId][judgeId];
            }
          }
          continue;
        }

        const num = Number(rawVal);
        if (!Number.isFinite(num) || num < 0 || num > 100) {
          res.status(400).json({ ok: false, error: 'คะแนนต้องอยู่ระหว่าง 0 ถึง 100 คะแนน' });
          return;
        }
        const rounded = Number(num.toFixed(2));
        if (isTwoRound) {
          const prevRounds = appState.roundScores[regId] || {};
          if (!prevRounds.qualifying && reqRound === 'final' && appState.scores[regId] && Object.keys(appState.scores[regId]).length > 0) {
            prevRounds.qualifying = { ...appState.scores[regId] };
          }
          const nextRoundScores = {
            ...prevRounds,
            [reqRound]: { ...(prevRounds[reqRound] || {}), [judgeId]: rounded },
          };
          appState.roundScores[regId] = nextRoundScores;
          const hasFinal = Object.keys(nextRoundScores.final || {}).length > 0;
          const activeRound: SingingRound = hasFinal ? 'final' : 'qualifying';
          appState.scores[regId] = { ...(nextRoundScores[activeRound] || {}) };
        } else if (isDharmaQuiz) {
          const existingBefore = findExistingDharmaGrader(regId);
          const scoreChanged =
            !existingBefore.hasGraded ||
            existingBefore.score === null ||
            Math.abs(existingBefore.score - rounded) > 0.001;
          if (scoreChanged || !existingBefore.hasGraded) {
            const targetGraderId = isDharmaDirectAdminKey
              ? (user.role === 'manager' ? 'manager' : 'admin')
              : judgeId;
            appState.scores[regId] = { [targetGraderId]: rounded };
            appState.scoreCriteriaDetails[regId] = { [targetGraderId]: { correctAnswers: rounded } };
            delete appState.dharmaQuizSheets[regId];
          }
          dharmaQuizClaims.delete(regId);
        } else {
          appState.scores[regId] = { ...(appState.scores[regId] || {}), [judgeId]: rounded };
        }
      }
    }

    const prevMeta = appState.evalMeta[metaKey];
    appState.evalMeta[metaKey] = {
      ...(prevMeta || {}),
      status: prevMeta?.approved ? 'completed' : 'judging',
      approved: Boolean(prevMeta?.approved),
    };
    saveScoresDomain(appState, Boolean(prevMeta?.approved));
    if (isDharmaQuiz) {
      broadcastDharmaSync();
    }
    res.json({
      ok: true,
      message: isTwoRound
        ? `บันทึกผลคะแนนการแข่งขัน${reqRound === 'final' ? 'รอบตัดสิน' : 'รอบคัดเลือก'}เรียบร้อยแล้ว`
        : 'บันทึกผลคะแนนการแข่งขันเรียบร้อยแล้ว',
      state: buildClientState(user),
    });
  });

  router.post('/judge/scores', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'judge' || !user.judgeId) {
      res.status(403).json({ ok: false, error: 'สำหรับกรรมการตัดสินที่เข้าสู่ระบบแล้วเท่านั้น' });
      return;
    }
    const judge = appState.judges.find((j) => j.id === user.judgeId);
    if (!judge) {
      res.status(403).json({ ok: false, error: 'ไม่พบข้อมูลกรรมการ' });
      return;
    }
    const reqCompId = typeof req.body?.competitionId === 'string' && req.body.competitionId.trim()
      ? req.body.competitionId.trim()
      : judge.competitionId;
    if (!isSameJudgePanelCompetition(judge.competitionId, reqCompId)) {
      res.status(403).json({ ok: false, error: 'ไม่มีสิทธิ์ลงคะแนนในรายการแข่งขันนี้' });
      return;
    }
    const targetCompId = reqCompId;
    const metaKey = `${targetCompId}__${judge.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถแก้ไขคะแนนได้' });
      return;
    }
    if (appState.evalMeta[metaKey]?.judgeConfirmations?.[judge.id]?.confirmedAt) {
      res.status(403).json({
        ok: false,
        error: 'ท่านได้ยืนยันการลงคะแนนเรียบร้อยแล้ว หากต้องการแก้ไขกรุณาแจ้งผู้ดูแลระบบหรือผู้จัดการแข่งขันเพื่อปลดล็อก',
      });
      return;
    }

    const isTwoRound = isTwoRoundCompetition(targetCompId);
    const reqRound: SingingRound = req.body?.round === 'final' ? 'final' : 'qualifying';
    const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];
    const confirmOverwrite = Boolean(req.body?.confirmOverwrite);
    const actor = resolveDharmaActor(user, judge);
    const criteriaList =
      targetCompId === 'comp-7'
        ? [{ key: 'correctAnswers', label: 'จำนวนข้อสอบที่ตอบถูกต้อง / คะแนน', max: 100 }]
        : appState.customCriteriaByComp[targetCompId] || getDefaultAppCriteria(targetCompId);

    if (targetCompId === 'comp-7' && !confirmOverwrite) {
      pruneDharmaClaims();
      for (const entry of entries) {
        const regId = String(entry?.registrationId || '').trim();
        const reg = appState.registrations.find((r) => r.id === regId);
        if (!reg || reg.competitionId !== targetCompId || reg.level !== judge.level) continue;
        if (appState.absentRegs[regId] || appState.recusedJudges[regId]?.[judge.id]) continue;
        const rawCriteria = entry?.criteria && typeof entry.criteria === 'object' ? entry.criteria : {};
        const rawVal = rawCriteria.correctAnswers;
        const hasVal = rawVal !== '' && rawVal !== undefined && rawVal !== null && !Number.isNaN(Number(rawVal));
        if (!hasVal) continue;

        const activeClaim = dharmaQuizClaims.get(regId);
        if (activeClaim && activeClaim.actorId !== actor.actorId) {
          const schName = appState.schools.find((s) => s.id === reg.schoolId)?.name || 'ทีมนี้';
          res.status(409).json({
            ok: false,
            conflict: true,
            conflictType: 'in_progress',
            registrationId: regId,
            claim: activeClaim,
            error: `ไม่สามารถบันทึกทับได้: ขณะนี้ "${activeClaim.judgeName}" กำลังตรวจ "${schName}" อยู่`,
            state: buildClientState(user),
          });
          return;
        }
        const existing = findExistingDharmaGrader(regId);
        if (existing.hasGraded && existing.actorId !== actor.actorId) {
          const schName = appState.schools.find((s) => s.id === reg.schoolId)?.name || 'ทีมนี้';
          res.status(409).json({
            ok: false,
            conflict: true,
            conflictType: 'already_graded',
            registrationId: regId,
            existingGraderName: existing.graderName,
            existingScore: existing.score,
            existingMethod: existing.method,
            error: `"${schName}" ถูกตรวจและบันทึกคะแนนแล้วโดย "${existing.graderName}" (${existing.score !== null ? existing.score.toFixed(2) : '-'} คะแนน) ต้องการบันทึกทับหรือไม่?`,
            state: buildClientState(user),
          });
          return;
        }
      }
    }

    for (const entry of entries) {
      const regId = String(entry?.registrationId || '').trim();
      const reg = appState.registrations.find((r) => r.id === regId);
      if (!reg || reg.competitionId !== targetCompId || reg.level !== judge.level) continue;
      if (isJudgeOwnSchoolRestricted(judge, reg)) {
        res.status(403).json({
          ok: false,
          error: 'กรรมการที่สังกัดโรงเรียนเดียวกับผู้เข้าแข่งขันไม่มีสิทธิ์ลงคะแนนให้ทีมโรงเรียนของตนเอง (ยกเว้นกิจกรรมตอบปัญหาธรรมะ)',
        });
        return;
      }
      if (appState.absentRegs[regId] || appState.recusedJudges[regId]?.[judge.id]) continue;
      if (!appState.checkIns[regId]?.checkedIn) {
        res.status(400).json({
          ok: false,
          error: 'นักเรียน / โรงเรียน ยังไม่ได้ลงทะเบียน กรุณาลงทะเบียนกับเจ้าหน้าที่',
        });
        return;
      }

      const rawCriteria = entry?.criteria && typeof entry.criteria === 'object' ? entry.criteria : {};
      const detailOut: Record<string, number> = {};
      let total = 0;
      let hasAny = false;

      for (const crit of criteriaList) {
        const rawVal = rawCriteria[crit.key];
        if (rawVal !== '' && rawVal !== undefined && rawVal !== null && !Number.isNaN(Number(rawVal))) {
          const clamped = Math.max(0, Math.min(Number(crit.max || 100), Number(rawVal)));
          const rounded = Number(clamped.toFixed(2));
          detailOut[crit.key] = rounded;
          total += rounded;
          hasAny = true;
        }
      }

      if (hasAny) {
        if (total > 100) {
          res.status(400).json({ ok: false, error: 'คะแนนรวมต้องไม่เกิน 100 คะแนน' });
          return;
        }
        const totalRounded = Number(total.toFixed(2));
        if (isTwoRound) {
          const prevRounds = appState.roundScores[regId] || {};
          const prevRoundDetails = appState.roundScoreCriteriaDetails[regId] || {};
          if (!prevRounds.qualifying && reqRound === 'final' && appState.scores[regId] && Object.keys(appState.scores[regId]).length > 0) {
            prevRounds.qualifying = { ...appState.scores[regId] };
            if (appState.scoreCriteriaDetails[regId]) {
              prevRoundDetails.qualifying = { ...appState.scoreCriteriaDetails[regId] };
            }
          }
          const nextRoundScores = {
            ...prevRounds,
            [reqRound]: { ...(prevRounds[reqRound] || {}), [judge.id]: totalRounded },
          };
          const nextRoundDetails = {
            ...prevRoundDetails,
            [reqRound]: { ...(prevRoundDetails[reqRound] || {}), [judge.id]: detailOut },
          };
          appState.roundScores[regId] = nextRoundScores;
          appState.roundScoreCriteriaDetails[regId] = nextRoundDetails;

          const hasFinal = Object.keys(nextRoundScores.final || {}).length > 0;
          const activeLatestRound: SingingRound = hasFinal ? 'final' : 'qualifying';
          appState.scores[regId] = { ...(nextRoundScores[activeLatestRound] || {}) };
          appState.scoreCriteriaDetails[regId] = { ...(nextRoundDetails[activeLatestRound] || {}) };
        } else if (targetCompId === 'comp-7') {
          appState.scores[regId] = { [judge.id]: totalRounded };
          appState.scoreCriteriaDetails[regId] = { [judge.id]: detailOut };
          delete appState.dharmaQuizSheets[regId];
          dharmaQuizClaims.delete(regId);
        } else {
          appState.scores[regId] = { ...(appState.scores[regId] || {}), [judge.id]: totalRounded };
          appState.scoreCriteriaDetails[regId] = {
            ...(appState.scoreCriteriaDetails[regId] || {}),
            [judge.id]: detailOut,
          };
        }
      }
    }

    const prevMeta = appState.evalMeta[metaKey];
    appState.evalMeta[metaKey] = {
      ...(prevMeta || {}),
      status: prevMeta?.approved ? 'completed' : 'judging',
      approved: Boolean(prevMeta?.approved),
    };
    saveScoresDomain(appState);
    if (targetCompId === 'comp-7') {
      broadcastDharmaSync();
    }
    res.json({
      ok: true,
      message: isTwoRound
        ? `บันทึกคะแนน${reqRound === 'final' ? 'รอบตัดสิน' : 'รอบคัดเลือก'}เรียบร้อยแล้ว (อัปเดตผลคะแนนล่าสุดสำหรับประกาศผลแล้ว)`
        : 'บันทึกคะแนนตัดสินเรียบร้อยแล้ว',
      state: buildClientState(user),
    });
  });

  router.post('/dharma-quiz/config', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    let judge: StoredAppJudge | undefined;
    if (user.role === 'judge' && user.judgeId) {
      judge = appState.judges.find((j) => j.id === user.judgeId);
    }
    const isAllowed =
      user.role === 'admin' ||
      user.role === 'manager' ||
      (user.role === 'judge' && judge?.competitionId === 'comp-7' && isChairmanJudgePosition(judge.position));
    if (!isAllowed) {
      res.status(403).json({
        ok: false,
        error: 'เฉพาะผู้ดูแลระบบ ผู้จัดการแข่งขัน หรือประธานกรรมการตัดสินกิจกรรมตอบปัญหาธรรมะเท่านั้นที่ตั้งค่าเฉลยได้',
      });
      return;
    }

    const comp = APP_COMPETITIONS.find((c) => c.id === 'comp-7');
    const level =
      user.role === 'judge' && judge
        ? String(judge.level || '').trim()
        : String(req.body?.level || '').trim();
    if (!comp || !comp.levels.includes(level)) {
      res.status(400).json({ ok: false, error: 'ระดับชั้นของกิจกรรมตอบปัญหาธรรมะไม่ถูกต้อง' });
      return;
    }
    const metaKey = `comp-7__${level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถแก้ไขกระดาษคำตอบและเฉลยได้' });
      return;
    }

    const normalizedConfig = normalizeDharmaQuizConfig({
      questionCount: req.body?.questionCount,
      pointsPerQuestion: req.body?.pointsPerQuestion,
      choiceStyle: req.body?.choiceStyle,
      answerKey: req.body?.answerKey,
      updatedAt: new Date().toISOString(),
      updatedBy: user.displayName,
    });
    if (Number((normalizedConfig.questionCount * normalizedConfig.pointsPerQuestion).toFixed(2)) > 100) {
      res.status(400).json({
        ok: false,
        error: `คะแนนเต็มรวม (${normalizedConfig.questionCount} × ${normalizedConfig.pointsPerQuestion} = ${(
          normalizedConfig.questionCount * normalizedConfig.pointsPerQuestion
        ).toFixed(2)}) ต้องไม่เกิน 100 คะแนน`,
      });
      return;
    }

    appState.dharmaQuizConfigs[metaKey] = normalizedConfig;

    // Auto-regrade any existing saved answer sheets in this level when Answer Key / points change
    let regradedCount = 0;
    appState.registrations.forEach((reg) => {
      if (reg.competitionId !== 'comp-7' || String(reg.level || '').trim() !== level) return;
      if (appState.absentRegs[reg.id]) return;
      const existingSheet = appState.dharmaQuizSheets[reg.id];
      if (!existingSheet) return;
      const regraded = gradeDharmaQuizAnswers(normalizedConfig, existingSheet.answers || []);
      appState.dharmaQuizSheets[reg.id] = {
        ...existingSheet,
        answers: regraded.answers,
        correctCount: regraded.correctCount,
        answeredCount: regraded.answeredCount,
        totalQuestions: normalizedConfig.questionCount,
        pointsPerQuestion: normalizedConfig.pointsPerQuestion,
        score: regraded.score,
      };
      const graderId = existingSheet.gradedByJudgeId || 'admin';
      appState.scores[reg.id] = { [graderId]: regraded.score };
      appState.scoreCriteriaDetails[reg.id] = { [graderId]: { correctAnswers: regraded.score } };
      regradedCount += 1;
    });

    saveScoresDomain(appState);
    broadcastDharmaSync();
    const keyCount = normalizedConfig.answerKey.filter(Boolean).length;
    res.json({
      ok: true,
      message:
        regradedCount > 0
          ? `บันทึกกระดาษคำตอบ (${normalizedConfig.questionCount} ข้อ • เฉลย ${keyCount} ข้อ) และตรวจคะแนนใหม่ให้ ${regradedCount} ทีมเรียบร้อยแล้ว`
          : `บันทึกกระดาษคำตอบ (${normalizedConfig.questionCount} ข้อ • เฉลย ${keyCount} ข้อ) เรียบร้อยแล้ว`,
      state: buildClientState(user),
    });
  });

  router.post('/dharma-quiz/grade', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    let judge: StoredAppJudge | undefined;
    if (user.role === 'judge' && user.judgeId) {
      judge = appState.judges.find((j) => j.id === user.judgeId);
    }
    const isAllowed =
      user.role === 'admin' ||
      user.role === 'manager' ||
      (user.role === 'judge' && judge?.competitionId === 'comp-7');
    if (!isAllowed) {
      res.status(403).json({
        ok: false,
        error: 'เฉพาะกรรมการกิจกรรมตอบปัญหาธรรมะ ผู้จัดการแข่งขัน หรือผู้ดูแลระบบเท่านั้นที่ตรวจกระดาษคำตอบได้',
      });
      return;
    }

    const regId = String(req.body?.registrationId || '').trim();
    const reg = appState.registrations.find((r) => r.id === regId);
    if (!reg || reg.competitionId !== 'comp-7') {
      res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลทีมผู้เข้าแข่งขันกิจกรรมตอบปัญหาธรรมะ' });
      return;
    }
    if (user.role === 'judge' && judge && String(reg.level || '').trim() !== String(judge.level || '').trim()) {
      res.status(403).json({ ok: false, error: 'ท่านไม่ได้รับมอบหมายให้ตรวจระดับชั้นนี้' });
      return;
    }
    const metaKey = `comp-7__${reg.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถแก้ไขผลตรวจได้' });
      return;
    }
    if (user.role === 'judge' && judge && appState.evalMeta[metaKey]?.judgeConfirmations?.[judge.id]?.confirmedAt) {
      res.status(403).json({
        ok: false,
        error: 'ท่านได้ยืนยันการลงคะแนนเรียบร้อยแล้ว หากต้องการแก้ไขกรุณาแจ้งผู้ดูแลระบบหรือผู้จัดการแข่งขันเพื่อปลดล็อก',
      });
      return;
    }
    if (appState.absentRegs[reg.id]) {
      res.status(400).json({ ok: false, error: 'ทีมนี้ถูกแจ้งไม่เข้าร่วมแข่งขันแล้ว' });
      return;
    }
    if (user.role === 'judge' && judge) {
      if (appState.recusedJudges[reg.id]?.[judge.id]) {
        res.status(403).json({ ok: false, error: 'ท่านถูกจำกัดสิทธิ์ในการตรวจทีมนี้' });
        return;
      }
      if (!appState.checkIns[reg.id]?.checkedIn) {
        res.status(400).json({
          ok: false,
          error: 'นักเรียน / โรงเรียน ยังไม่ได้ลงทะเบียน กรุณาลงทะเบียนกับเจ้าหน้าที่',
        });
        return;
      }
    }

    const cfg = appState.dharmaQuizConfigs[metaKey];
    if (!cfg || !Array.isArray(cfg.answerKey) || cfg.answerKey.filter(Boolean).length === 0) {
      res.status(400).json({
        ok: false,
        error: 'ยังไม่ได้ตั้งค่ากระดาษคำตอบและเฉลยสำหรับระดับชั้นนี้ กรุณาตั้งค่าเฉลยก่อนหรือใช้การกรอกคะแนนปกติ',
      });
      return;
    }

    const rawAnswers = Array.isArray(req.body?.answers) ? req.body.answers : [];
    const graded = gradeDharmaQuizAnswers(cfg, rawAnswers);
    if (graded.answeredCount === 0) {
      res.status(400).json({ ok: false, error: 'กรุณาคีย์คำตอบอย่างน้อย 1 ข้อก่อนตรวจและบันทึกคะแนน' });
      return;
    }

    const confirmOverwrite = Boolean(req.body?.confirmOverwrite);
    const preventDuplicateSameGrader = Boolean(req.body?.preventDuplicateSameGrader);
    const actor = resolveDharmaActor(user, judge);

    if (!confirmOverwrite) {
      pruneDharmaClaims();
      const activeClaim = dharmaQuizClaims.get(reg.id);
      if (activeClaim && activeClaim.actorId !== actor.actorId) {
        const schName = appState.schools.find((s) => s.id === reg.schoolId)?.name || 'ทีมนี้';
        res.status(409).json({
          ok: false,
          conflict: true,
          conflictType: 'in_progress',
          registrationId: reg.id,
          claim: activeClaim,
          error: `ไม่สามารถบันทึกทับได้: ขณะนี้ "${activeClaim.judgeName}" กำลังตรวจ "${schName}" อยู่`,
          state: buildClientState(user),
        });
        return;
      }
      const existing = findExistingDharmaGrader(reg.id);
      if (
        existing.hasGraded &&
        ((existing.actorId && existing.actorId !== actor.actorId) || preventDuplicateSameGrader)
      ) {
        const schName = appState.schools.find((s) => s.id === reg.schoolId)?.name || 'ทีมนี้';
        res.status(409).json({
          ok: false,
          conflict: true,
          conflictType: 'already_graded',
          registrationId: reg.id,
          existingGraderName: existing.graderName,
          existingScore: existing.score,
          existingMethod: existing.method,
          existingGradedAt: existing.gradedAt,
          error: `"${schName}" ถูกตรวจและบันทึกคะแนนแล้วโดย "${existing.graderName}" (${existing.score !== null ? existing.score.toFixed(2) : '-'} คะแนน) ต้องการบันทึกทับหรือไม่?`,
          state: buildClientState(user),
        });
        return;
      }
    }

    const levelJudges = appState.judges.filter(
      (j) => j.competitionId === 'comp-7' && String(j.level || '').trim() === String(reg.level || '').trim()
    );
    const reqGraderId = typeof req.body?.graderJudgeId === 'string' ? req.body.graderJudgeId.trim() : '';
    const graderId =
      user.role === 'judge' && judge
        ? judge.id
        : levelJudges.some((j) => j.id === reqGraderId)
        ? reqGraderId
        : levelJudges.find((j) => isChairmanJudgePosition(j.position))?.id || levelJudges[0]?.id || 'admin';

    const graderName =
      user.role === 'judge' && judge
        ? judge.name
        : `${user.displayName || (user.role === 'manager' ? 'ผู้จัดการแข่งขัน' : 'ผู้ดูแลระบบ')}`;

    const sheetRecord: DharmaQuizSheetRecord = {
      answers: graded.answers,
      correctCount: graded.correctCount,
      answeredCount: graded.answeredCount,
      totalQuestions: cfg.questionCount,
      pointsPerQuestion: cfg.pointsPerQuestion,
      score: graded.score,
      gradedByJudgeId: graderId,
      gradedByActorId: actor.actorId,
      gradedByName: graderName,
      gradedAt: new Date().toISOString(),
    };

    appState.dharmaQuizSheets[reg.id] = sheetRecord;
    appState.scores[reg.id] = { [graderId]: graded.score };
    appState.scoreCriteriaDetails[reg.id] = { [graderId]: { correctAnswers: graded.score } };
    dharmaQuizClaims.delete(reg.id);

    const prevMeta = appState.evalMeta[metaKey];
    appState.evalMeta[metaKey] = {
      ...(prevMeta || {}),
      status: prevMeta?.approved ? 'completed' : 'judging',
      approved: Boolean(prevMeta?.approved),
    };

    saveScoresDomain(appState);
    broadcastDharmaSync();
    res.json({
      ok: true,
      message: `ตรวจกระดาษคำตอบเรียบร้อย: ตอบถูก ${graded.correctCount}/${cfg.questionCount} ข้อ (${graded.score} คะแนน)`,
      sheet: sheetRecord,
      state: buildClientState(user),
    });
  });

  router.get('/dharma-quiz/live-status', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, false);
    let judge: StoredAppJudge | undefined;
    if (user.role === 'judge' && user.judgeId) {
      judge = appState.judges.find((j) => j.id === user.judgeId);
    }
    const isAllowed =
      user.role === 'admin' ||
      user.role === 'manager' ||
      (user.role === 'judge' && judge?.competitionId === 'comp-7');
    if (!isAllowed) {
      res.status(403).json({ ok: false, error: 'เฉพาะกรรมการตอบปัญหาธรรมะ ผู้จัดการแข่งขัน หรือผู้ดูแลระบบเท่านั้น' });
      return;
    }
    res.json({ ok: true, ...buildDharmaLivePayload() });
  });

  router.get('/dharma-quiz/stream', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, false);
    let judge: StoredAppJudge | undefined;
    if (user.role === 'judge' && user.judgeId) {
      judge = appState.judges.find((j) => j.id === user.judgeId);
    }
    const isAllowed =
      user.role === 'admin' ||
      user.role === 'manager' ||
      (user.role === 'judge' && judge?.competitionId === 'comp-7');
    if (!isAllowed) {
      res.status(403).json({ ok: false, error: 'เฉพาะกรรมการตอบปัญหาธรรมะ ผู้จัดการแข่งขัน หรือผู้ดูแลระบบเท่านั้น' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    if (typeof (res as any).flushHeaders === 'function') {
      (res as any).flushHeaders();
    }

    dharmaSseClients.add(res);
    res.write(`event: dharma-sync\ndata: ${JSON.stringify(buildDharmaLivePayload())}\n\n`);

    const keepaliveTimer = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepaliveTimer);
        dharmaSseClients.delete(res);
      }
    }, 30000);
    if (typeof keepaliveTimer.unref === 'function') {
      keepaliveTimer.unref();
    }

    req.on('close', () => {
      clearInterval(keepaliveTimer);
      dharmaSseClients.delete(res);
    });
  });

  router.post('/dharma-quiz/claim', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    let judge: StoredAppJudge | undefined;
    if (user.role === 'judge' && user.judgeId) {
      judge = appState.judges.find((j) => j.id === user.judgeId);
    }
    const isAllowed =
      user.role === 'admin' ||
      user.role === 'manager' ||
      (user.role === 'judge' && judge?.competitionId === 'comp-7');
    if (!isAllowed) {
      res.status(403).json({ ok: false, error: 'เฉพาะกรรมการตอบปัญหาธรรมะ ผู้จัดการแข่งขัน หรือผู้ดูแลระบบเท่านั้น' });
      return;
    }

    const regId = String(req.body?.registrationId || '').trim();
    const reg = appState.registrations.find((r) => r.id === regId);
    if (!reg || reg.competitionId !== 'comp-7') {
      res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลทีมผู้เข้าแข่งขันกิจกรรมตอบปัญหาธรรมะ' });
      return;
    }
    if (user.role === 'judge' && judge && String(reg.level || '').trim() !== String(judge.level || '').trim()) {
      res.status(403).json({ ok: false, error: 'ท่านไม่ได้รับมอบหมายให้ตรวจระดับชั้นนี้' });
      return;
    }
    const metaKey = `comp-7__${reg.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว' });
      return;
    }
    if (appState.absentRegs[reg.id]) {
      res.status(400).json({ ok: false, error: 'ทีมนี้ถูกแจ้งไม่เข้าร่วมแข่งขันแล้ว' });
      return;
    }
    if (user.role === 'judge' && judge) {
      if (appState.recusedJudges[reg.id]?.[judge.id]) {
        res.status(403).json({ ok: false, error: 'ท่านถูกจำกัดสิทธิ์ในการตรวจทีมนี้' });
        return;
      }
      if (!appState.checkIns[reg.id]?.checkedIn) {
        res.status(400).json({
          ok: false,
          error: 'นักเรียน / โรงเรียน ยังไม่ได้ลงทะเบียน กรุณาลงทะเบียนกับเจ้าหน้าที่',
        });
        return;
      }
    }

    pruneDharmaClaims();
    const actor = resolveDharmaActor(user, judge);
    const forceTakeover = Boolean(req.body?.forceTakeover);
    const modeRaw = String(req.body?.mode || 'sheet');
    const mode: DharmaClaimMode = modeRaw === 'scan' ? 'scan' : modeRaw === 'manual' ? 'manual' : 'sheet';
    const existingClaim = dharmaQuizClaims.get(reg.id);

    if (existingClaim && existingClaim.actorId !== actor.actorId && !forceTakeover) {
      const schName = appState.schools.find((s) => s.id === reg.schoolId)?.name || 'ทีมนี้';
      res.status(409).json({
        ok: false,
        conflict: true,
        conflictType: 'in_progress',
        registrationId: reg.id,
        claim: existingClaim,
        error: `ขณะนี้ "${existingClaim.judgeName}" กำลังตรวจ "${schName}" อยู่`,
        dharmaQuizClaims: getClientDharmaClaims(),
      });
      return;
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const nextClaim: DharmaQuizClaimRecord = {
      registrationId: reg.id,
      actorId: actor.actorId,
      judgeId: actor.judgeId,
      judgeName: actor.judgeName,
      mode,
      claimedAt: existingClaim && existingClaim.actorId === actor.actorId ? existingClaim.claimedAt : nowIso,
      updatedAt: nowIso,
      expiresAt: nowMs + DHARMA_CLAIM_TTL_MS,
    };
    const wasSameActorAndMode =
      Boolean(existingClaim) &&
      existingClaim!.actorId === nextClaim.actorId &&
      existingClaim!.mode === nextClaim.mode;
    dharmaQuizClaims.set(reg.id, nextClaim);

    if (!wasSameActorAndMode) {
      broadcastDharmaSync();
    }

    res.json({
      ok: true,
      claim: nextClaim,
      dharmaQuizClaims: getClientDharmaClaims(),
    });
  });

  router.post('/dharma-quiz/release', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, false);
    let judge: StoredAppJudge | undefined;
    if (user.role === 'judge' && user.judgeId) {
      judge = appState.judges.find((j) => j.id === user.judgeId);
    }
    const isAllowed =
      user.role === 'admin' ||
      user.role === 'manager' ||
      (user.role === 'judge' && judge?.competitionId === 'comp-7');
    if (!isAllowed) {
      res.status(403).json({ ok: false, error: 'ไม่มีสิทธิ์ดำเนินการ' });
      return;
    }

    pruneDharmaClaims();
    const actor = resolveDharmaActor(user, judge);
    let changed = false;
    if (req.body?.releaseAllMine) {
      changed = releaseDharmaClaimsByActor(actor.actorId);
    } else {
      const ids: string[] = Array.isArray(req.body?.registrationIds)
        ? req.body.registrationIds.map((x: unknown) => String(x || '').trim()).filter(Boolean)
        : req.body?.registrationId
        ? [String(req.body.registrationId).trim()]
        : [];
      ids.forEach((rid) => {
        const cur = dharmaQuizClaims.get(rid);
        if (cur && cur.actorId === actor.actorId) {
          dharmaQuizClaims.delete(rid);
          changed = true;
        }
      });
    }

    if (changed) {
      broadcastDharmaSync();
    }
    res.json({
      ok: true,
      dharmaQuizClaims: getClientDharmaClaims(),
    });
  });

  router.post('/judge/recuse', (_req: Request, res: Response) => {
    res.status(403).json({
      ok: false,
      error: 'ระบบจำกัดสิทธิ์การลงคะแนนทีมโรงเรียนของตนเองอัตโนมัติ (ยกเว้นกิจกรรมตอบปัญหาธรรมะ) ไม่สามารถปรับเปลี่ยนสถานะด้วยตนเองได้',
    });
  });

  router.post('/judge/complete', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'judge' || !user.judgeId) {
      res.status(403).json({ ok: false, error: 'สำหรับกรรมการตัดสินที่เข้าสู่ระบบแล้วเท่านั้น' });
      return;
    }
    const judge = appState.judges.find((j) => j.id === user.judgeId);
    if (!judge) {
      res.status(403).json({ ok: false, error: 'ไม่พบข้อมูลกรรมการ' });
      return;
    }
    const isChairman = judge.position.includes('ประธาน') && !judge.position.includes('รองประธาน');
    if (!isChairman) {
      res.status(403).json({ ok: false, error: 'เฉพาะประธานกรรมการตัดสินเท่านั้นที่แจ้งผลการตัดสินเสร็จสมบูรณ์ได้' });
      return;
    }
    const reqCompId = typeof req.body?.competitionId === 'string' && req.body.competitionId.trim()
      ? req.body.competitionId.trim()
      : judge.competitionId;
    if (!isSameJudgePanelCompetition(judge.competitionId, reqCompId)) {
      res.status(403).json({ ok: false, error: 'ไม่มีสิทธิ์แจ้งผลการตัดสินในรายการแข่งขันนี้' });
      return;
    }
    const targetCompId = reqCompId;
    const metaKey = `${targetCompId}__${judge.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว' });
      return;
    }
    const completed = Boolean(req.body?.completed);
    if (completed) {
      const tieCheck = computeAppTop5Ties(targetCompId, judge.level);
      if (tieCheck.totalRegs === 0) {
        res.status(400).json({
          ok: false,
          error: 'ยังไม่มีผู้เข้าแข่งขันในรายการและระดับชั้นนี้',
        });
        return;
      }
      if (tieCheck.pendingCount > 0) {
        res.status(400).json({
          ok: false,
          error: `ยังมีทีมที่ยังไม่ได้บันทึกคะแนนจำนวน ${tieCheck.pendingCount} ทีม กรุณาบันทึกคะแนนหรือแจ้งไม่เข้าร่วมแข่งขันให้ครบทุกโรงเรียนก่อนแจ้งเสร็จสมบูรณ์`,
        });
        return;
      }
      if (tieCheck.missingFinalCount > 0) {
        res.status(400).json({
          ok: false,
          error: `ยังมีทีมผู้เข้ารอบตัดสิน (1–${tieCheck.finalistLimit}) ที่ยังไม่ได้บันทึกคะแนนรอบตัดสินจำนวน ${tieCheck.missingFinalCount} ทีม กรุณาบันทึกคะแนนรอบตัดสินให้ครบก่อนแจ้งเสร็จสมบูรณ์`,
        });
        return;
      }
      if (tieCheck.hasTop5Tie) {
        res.status(400).json({
          ok: false,
          error: `พบคะแนนลำดับที่ 1–5 เท่ากัน (${tieCheck.summaryText}) กรุณาจัดลำดับ 1–5 โดยคะแนนไม่เท่ากัน และระบุหมายเหตุการตัดสินในทีมที่คะแนนเท่ากันก่อนแจ้งเสร็จสมบูรณ์`,
        });
        return;
      }
    }
    const prevMeta = appState.evalMeta[metaKey];
    appState.evalMeta[metaKey] = {
      ...(prevMeta || {}),
      status: prevMeta?.status || 'judging',
      approved: Boolean(prevMeta?.approved),
      judgeCompleted: completed,
      judgeCompletedAt: completed ? new Date().toISOString() : undefined,
      judgeCompletedBy: completed ? judge.name : undefined,
    };
    saveScoresDomain(appState);
    res.json({
      ok: true,
      message: completed
        ? 'แจ้งการตัดสินเสร็จสมบูรณ์ทุกโรงเรียนไปยังผู้ดูแลระบบเรียบร้อยแล้ว'
        : 'ยกเลิกการแจ้งเสร็จสมบูรณ์เรียบร้อยแล้ว',
      state: buildClientState(user),
    });
  });

  function computeSingleJudgeProgress(judge: StoredAppJudge, targetCompId: string) {
    const normalizedLevel = String(judge.level || '').trim();
    const levelRegs = appState.registrations.filter(
      (r) => r.competitionId === targetCompId && String(r.level || '').trim() === normalizedLevel
    );
    const isTwoRound = isTwoRoundCompetition(targetCompId);
    const isDharmaQuiz = targetCompId === 'comp-7';
    const finalistLimit = isTwoRound ? getAppFinalistLimit(targetCompId, normalizedLevel) : 10;

    const activeRegs = levelRegs.filter(
      (r) =>
        !appState.absentRegs[r.id] &&
        !appState.recusedJudges[r.id]?.[judge.id] &&
        !isJudgeOwnSchoolRestricted(judge, r)
    );

    if (isDharmaQuiz) {
      const scoredCount = activeRegs.filter((r) => {
        const scoreMap = appState.scores[r.id] || {};
        return Object.values(scoreMap).some((v) => typeof v === 'number' && !Number.isNaN(v));
      }).length;
      const expectedCount = activeRegs.length;
      return {
        expectedCount,
        scoredCount,
        pendingCount: Math.max(0, expectedCount - scoredCount),
        finalExpectedCount: 0,
        finalScoredCount: 0,
        finalPendingCount: 0,
      };
    }

    if (isTwoRound) {
      const scoredCount = activeRegs.filter((r) => {
        const rs = appState.roundScores[r.id];
        const hasRS = Boolean(rs && (rs.qualifying || rs.final));
        const qVal = rs?.qualifying?.[judge.id] ?? (!hasRS ? appState.scores[r.id]?.[judge.id] : undefined);
        return typeof qVal === 'number' && !Number.isNaN(qVal);
      }).length;
      const expectedCount = activeRegs.length;

      const qRankMap = computeAppQualifyingRankLookup(targetCompId, normalizedLevel);
      const finalistRegs = activeRegs.filter((r) => {
        const qRank = qRankMap[r.id];
        return typeof qRank === 'number' && qRank <= finalistLimit;
      });
      const anyFinalStarted = levelRegs.some((r) => Object.keys(appState.roundScores[r.id]?.final || {}).length > 0);
      const finalExpectedCount = anyFinalStarted ? finalistRegs.length : 0;
      const finalScoredCount = anyFinalStarted
        ? finalistRegs.filter((r) => {
            const fVal = appState.roundScores[r.id]?.final?.[judge.id];
            return typeof fVal === 'number' && !Number.isNaN(fVal);
          }).length
        : 0;
      return {
        expectedCount,
        scoredCount,
        pendingCount: Math.max(0, expectedCount - scoredCount),
        finalExpectedCount,
        finalScoredCount,
        finalPendingCount: Math.max(0, finalExpectedCount - finalScoredCount),
      };
    }

    const scoredCount = activeRegs.filter((r) => {
      const val = appState.scores[r.id]?.[judge.id];
      return typeof val === 'number' && !Number.isNaN(val);
    }).length;
    const expectedCount = activeRegs.length;
    return {
      expectedCount,
      scoredCount,
      pendingCount: Math.max(0, expectedCount - scoredCount),
      finalExpectedCount: 0,
      finalScoredCount: 0,
      finalPendingCount: 0,
    };
  }

  router.post('/judge/confirm-scores', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'judge' || !user.judgeId) {
      res.status(403).json({ ok: false, error: 'สำหรับกรรมการตัดสินที่เข้าสู่ระบบแล้วเท่านั้น' });
      return;
    }
    const judge = appState.judges.find((j) => j.id === user.judgeId);
    if (!judge) {
      res.status(403).json({ ok: false, error: 'ไม่พบข้อมูลกรรมการ' });
      return;
    }
    const reqCompId =
      typeof req.body?.competitionId === 'string' && req.body.competitionId.trim()
        ? req.body.competitionId.trim()
        : judge.competitionId;
    if (!isSameJudgePanelCompetition(judge.competitionId, reqCompId)) {
      res.status(403).json({ ok: false, error: 'ไม่มีสิทธิ์ยืนยันคะแนนในรายการแข่งขันนี้' });
      return;
    }
    const targetCompId = reqCompId;
    const metaKey = `${targetCompId}__${judge.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว' });
      return;
    }
    const progress = computeSingleJudgeProgress(judge, targetCompId);
    if (progress.expectedCount === 0) {
      res.status(400).json({ ok: false, error: 'ยังไม่มีทีมผู้เข้าแข่งขันที่ต้องลงคะแนนในรายการและระดับชั้นนี้' });
      return;
    }
    if (progress.pendingCount > 0) {
      res.status(400).json({
        ok: false,
        error: `ท่านยังลงคะแนนไม่ครบ เหลืออีก ${progress.pendingCount} ทีม (${progress.scoredCount}/${progress.expectedCount} ทีม) กรุณาลงคะแนนให้ครบก่อนยืนยัน`,
      });
      return;
    }
    if (progress.finalPendingCount > 0) {
      res.status(400).json({
        ok: false,
        error: `ท่านยังลงคะแนนรอบตัดสินไม่ครบ เหลืออีก ${progress.finalPendingCount} ทีม (${progress.finalScoredCount}/${progress.finalExpectedCount} ทีม) กรุณาลงคะแนนให้ครบก่อนยืนยัน`,
      });
      return;
    }

    const prevMeta = appState.evalMeta[metaKey];
    const prevConfirmations = prevMeta?.judgeConfirmations || {};
    appState.evalMeta[metaKey] = {
      ...(prevMeta || {}),
      status: prevMeta?.status || 'judging',
      approved: Boolean(prevMeta?.approved),
      judgeConfirmations: {
        ...prevConfirmations,
        [judge.id]: {
          confirmedAt: new Date().toISOString(),
          confirmedBy: judge.name,
          scoredCount: progress.scoredCount,
          expectedCount: progress.expectedCount,
          ...(progress.finalExpectedCount > 0
            ? {
                finalScoredCount: progress.finalScoredCount,
                finalExpectedCount: progress.finalExpectedCount,
              }
            : {}),
        },
      },
    };
    saveScoresDomain(appState);
    res.json({
      ok: true,
      message: 'ยืนยันการลงคะแนนเรียบร้อยแล้ว ระบบล็อกคะแนนของท่านไว้แล้ว',
      state: buildClientState(user),
    });
  });

  router.post('/admin/judge-confirmation/unlock', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin' && user.role !== 'manager') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบหรือผู้จัดการแข่งขันเท่านั้น' });
      return;
    }
    const competitionId = String(req.body?.competitionId || '').trim();
    const level = String(req.body?.level || '').trim();
    const judgeId = String(req.body?.judgeId || '').trim();
    if (!competitionId || !level || !judgeId) {
      res.status(400).json({ ok: false, error: 'ข้อมูลสำหรับปลดล็อกไม่ครบถ้วน' });
      return;
    }
    const metaKey = `${competitionId}__${level}`;
    const prevMeta = appState.evalMeta[metaKey];
    if (prevMeta?.approved) {
      res.status(403).json({ ok: false, error: 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว กรุณายกเลิกการอนุมัติก่อนปลดล็อกกรรมการ' });
      return;
    }
    if (!prevMeta?.judgeConfirmations?.[judgeId]) {
      res.json({ ok: true, message: 'กรรมการท่านนี้ไม่ได้อยู่ในสถานะล็อก', state: buildClientState(user) });
      return;
    }
    const nextConfirmations = { ...(prevMeta.judgeConfirmations || {}) };
    delete nextConfirmations[judgeId];
    appState.evalMeta[metaKey] = {
      ...prevMeta,
      judgeConfirmations: nextConfirmations,
    };
    saveScoresDomain(appState);
    const jdgName = appState.judges.find((j) => j.id === judgeId)?.name || 'กรรมการ';
    res.json({
      ok: true,
      message: `ปลดล็อกการลงคะแนนของ ${jdgName} เรียบร้อยแล้ว สามารถแก้ไขและยืนยันใหม่ได้`,
      state: buildClientState(user),
    });
  });

  router.post('/judge/tie-note', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'judge' || !user.judgeId) {
      res.status(403).json({ ok: false, error: 'สำหรับกรรมการตัดสินที่เข้าสู่ระบบแล้วเท่านั้น' });
      return;
    }
    const judge = appState.judges.find((j) => j.id === user.judgeId);
    if (!judge) {
      res.status(403).json({ ok: false, error: 'ไม่พบข้อมูลกรรมการ' });
      return;
    }
    if (!isChairmanJudgePosition(judge.position)) {
      res.status(403).json({ ok: false, error: 'เฉพาะประธานกรรมการตัดสินเท่านั้นที่บันทึกหมายเหตุการตัดสินได้' });
      return;
    }
    const regId = String(req.body?.registrationId || '').trim();
    const reg = appState.registrations.find((r) => r.id === regId);
    if (!reg || !isSameJudgePanelCompetition(judge.competitionId, reg.competitionId) || reg.level !== judge.level) {
      res.status(403).json({ ok: false, error: 'ไม่มีสิทธิ์บันทึกหมายเหตุในรายการนี้' });
      return;
    }
    const metaKey = `${reg.competitionId}__${judge.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถแก้ไขหมายเหตุได้' });
      return;
    }
    const note = String(req.body?.note ?? '').trim().slice(0, 500);
    if (note) {
      appState.tieBreakNotes[regId] = note;
    } else {
      delete appState.tieBreakNotes[regId];
    }
    saveScoresDomain(appState);
    res.json({
      ok: true,
      message: note ? 'บันทึกหมายเหตุการตัดสินเรียบร้อยแล้ว' : 'ลบหมายเหตุการตัดสินเรียบร้อยแล้ว',
      state: buildClientState(user),
    });
  });

  router.post('/judge/draw-order', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'judge' || !user.judgeId) {
      res.status(403).json({
        ok: false,
        error: 'เฉพาะประธานกรรมการตัดสินที่เข้าสู่ระบบแล้วเท่านั้นที่สามารถกดสุ่มลำดับแข่งขันได้',
      });
      return;
    }
    const judge = appState.judges.find((j) => j.id === user.judgeId);
    if (!judge) {
      res.status(403).json({ ok: false, error: 'ไม่พบข้อมูลกรรมการ' });
      return;
    }
    if (!isChairmanJudgePosition(judge.position)) {
      res.status(403).json({
        ok: false,
        error: 'สงวนสิทธิ์เฉพาะ "ประธานกรรมการตัดสิน" เท่านั้นในการกดสุ่มลำดับทีมแข่งขันต่อหน้าผู้เข้าแข่งขัน',
      });
      return;
    }
    const reqCompId = typeof req.body?.competitionId === 'string' && req.body.competitionId.trim()
      ? req.body.competitionId.trim()
      : judge.competitionId;
    if (!isSameJudgePanelCompetition(judge.competitionId, reqCompId)) {
      res.status(403).json({
        ok: false,
        error: 'ไม่มีสิทธิ์สุ่มลำดับทีมแข่งขันในรายการนี้',
      });
      return;
    }
    const targetCompId = reqCompId;
    if (!isDrawEligibleCompetition(targetCompId)) {
      res.status(403).json({
        ok: false,
        error: 'กิจกรรมนี้ไม่เปิดใช้งานการจับสลากสุ่มลำดับทีมแข่งขัน',
      });
      return;
    }

    const levelTrim = String(judge.level || '').trim();
    const metaKey = `${targetCompId}__${judge.level}`;
    const metaAlt = `${targetCompId}__${levelTrim}`;
    const meta = appState.evalMeta[metaKey] || appState.evalMeta[metaAlt];
    if (meta?.approved) {
      res.status(403).json({ ok: false, error: 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถสุ่มลำดับใหม่ได้' });
      return;
    }
    if (meta?.judgeCompleted) {
      res.status(403).json({
        ok: false,
        error: 'แจ้งผลการตัดสินเสร็จสมบูรณ์แล้ว หากต้องการสุ่มลำดับใหม่กรุณายกเลิกการแจ้งเสร็จสมบูรณ์ก่อน',
      });
      return;
    }

    const isTwoRound = isTwoRoundCompetition(targetCompId);
    const reqRound: SingingRound = isTwoRound && req.body?.round === 'final' ? 'final' : 'qualifying';
    const orderKey = isTwoRound && reqRound === 'final'
      ? `${targetCompId}__${levelTrim}__final`
      : `${targetCompId}__${levelTrim}`;

    const mode = req.body?.mode === 'clear' ? 'clear' : 'draw';
    if (mode === 'clear') {
      delete appState.competitionOrders[orderKey];
      saveStore(appState);
      res.json({
        ok: true,
        message: 'ล้างผลการจับสลากลำดับทีมแข่งขันเรียบร้อยแล้ว',
        orderKey,
        state: buildClientState(user),
      });
      return;
    }

    const onlyCheckedIn = Boolean(req.body?.onlyCheckedIn);
    let candidateRegs = appState.registrations.filter(
      (r) =>
        r.competitionId === targetCompId &&
        String(r.level || '').trim() === levelTrim &&
        !appState.absentRegs[r.id]
    );

    if (isTwoRound && reqRound === 'final') {
      const finalistLimit = getAppFinalistLimit(targetCompId, judge.level);
      const qualRankLookup = computeAppQualifyingRankLookup(targetCompId, judge.level);
      candidateRegs = candidateRegs.filter((r) => {
        const qr = qualRankLookup[r.id];
        return qr !== undefined && qr <= finalistLimit;
      });
      if (candidateRegs.length === 0) {
        res.status(400).json({
          ok: false,
          error: `ยังไม่มีทีมผู้เข้ารอบตัดสิน (อันดับ 1–${finalistLimit} จากรอบคัดเลือก) สำหรับจับสลากสุ่มลำดับรอบตัดสิน`,
        });
        return;
      }
    }

    if (onlyCheckedIn) {
      candidateRegs = candidateRegs.filter((r) => Boolean(appState.checkIns[r.id]?.checkedIn));
      if (candidateRegs.length === 0) {
        res.status(400).json({
          ok: false,
          error: 'ยังไม่มีทีมที่ลงทะเบียนรายงานตัวเข้าร่วมแข่งขันในระดับชั้นนี้',
        });
        return;
      }
    }

    if (candidateRegs.length === 0) {
      res.status(400).json({
        ok: false,
        error: 'ไม่พบทีมผู้เข้าแข่งขันสำหรับจับสลากสุ่มลำดับในระดับชั้นนี้',
      });
      return;
    }

    const shuffledIds = candidateRegs.map((r) => r.id);
    for (let i = shuffledIds.length - 1; i > 0; i -= 1) {
      const j = crypto.randomInt(0, i + 1);
      const tmp = shuffledIds[i];
      shuffledIds[i] = shuffledIds[j];
      shuffledIds[j] = tmp;
    }

    const prevRecord = appState.competitionOrders[orderKey];
    const nextRecord: CompetitionDrawOrderRecord = {
      order: shuffledIds,
      drawnAt: new Date().toISOString(),
      drawnByJudgeId: judge.id,
      drawnByName: judge.name,
      drawCount: (prevRecord?.drawCount || 0) + 1,
      round: reqRound,
      onlyCheckedIn,
    };
    appState.competitionOrders[orderKey] = nextRecord;
    saveStore(appState);

    res.json({
      ok: true,
      orderKey,
      drawRecord: nextRecord,
      message: `ประธานกรรมการตัดสินจับสลากสุ่มลำดับทีมแข่งขันเรียบร้อยแล้ว (${shuffledIds.length} ทีม • ครั้งที่ ${nextRecord.drawCount})`,
      state: buildClientState(user),
    });
  });

  router.post('/manager/score-complete', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'manager' && user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้จัดการแข่งขันหรือผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const competitionId = String(req.body?.competitionId || '').trim();
    const level = String(req.body?.level || '').trim();
    const comp = APP_COMPETITIONS.find((c) => c.id === competitionId);
    if (!comp || !comp.levels.includes(level)) {
      res.status(400).json({ ok: false, error: 'รายการแข่งขันหรือระดับชั้นไม่ถูกต้อง' });
      return;
    }
    const metaKey = `${competitionId}__${level}`;
    const prevMeta = appState.evalMeta[metaKey];
    if (prevMeta?.approved) {
      res.status(403).json({ ok: false, error: 'ผู้ดูแลระบบอนุมัติผลการแข่งขันรายการนี้แล้ว' });
      return;
    }
    const completed = Boolean(req.body?.completed);
    if (completed) {
      const tieCheck = computeAppTop5Ties(competitionId, level);
      if (tieCheck.hasTop5Tie) {
        res.status(400).json({
          ok: false,
          error: `พบคะแนนลำดับที่ 1–5 เท่ากัน (${tieCheck.summaryText}) กรุณาแจ้งประธานกรรมการตัดสินจัดลำดับ 1–5 โดยคะแนนไม่เท่ากัน และระบุหมายเหตุการตัดสินก่อนแจ้งขออนุมัติ`,
        });
        return;
      }
    }
    const mgrObj = user.role === 'manager'
      ? appState.managers.find((m) => m.id === user.userId)
      : null;
    const submitterLabel = user.role === 'manager'
      ? `${mgrObj?.name || user.displayName || 'ผู้จัดการแข่งขัน'} (ผู้จัดการแข่งขัน)`
      : (user.displayName || 'ผู้ดูแลระบบ');

    appState.evalMeta[metaKey] = {
      ...(prevMeta || {}),
      status: prevMeta?.status || 'judging',
      approved: Boolean(prevMeta?.approved),
      judgeCompleted: completed,
      judgeCompletedAt: completed ? new Date().toISOString() : undefined,
      judgeCompletedBy: completed ? submitterLabel : undefined,
    };
    saveScoresDomain(appState);
    res.json({
      ok: true,
      message: completed
        ? 'แจ้งอนุมัติประกาศผลคะแนนไปยังผู้ดูแลระบบเรียบร้อยแล้ว'
        : 'ยกเลิกการแจ้งขออนุมัติประกาศผลคะแนนเรียบร้อยแล้ว',
      state: buildClientState(user),
    });
  });

  router.post('/finalist-limit', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin' && user.role !== 'manager' && user.role !== 'judge') {
      res.status(403).json({
        ok: false,
        error: 'เฉพาะผู้ดูแลระบบ ผู้จัดการแข่งขัน หรือกรรมการตัดสินที่ได้รับมอบหมายเท่านั้น',
      });
      return;
    }

    let competitionId = String(req.body?.competitionId || '').trim();
    let level = String(req.body?.level || '').trim();

    if (user.role === 'judge') {
      const judge = appState.judges.find((j) => j.id === user.judgeId);
      if (!judge) {
        res.status(403).json({ ok: false, error: 'ไม่พบข้อมูลกรรมการตัดสิน' });
        return;
      }
      const requestedComp = competitionId || judge.competitionId;
      if (!isSameJudgePanelCompetition(judge.competitionId, requestedComp)) {
        res.status(403).json({ ok: false, error: 'ไม่มีสิทธิ์กำหนดจำนวนทีมเข้ารอบตัดสินในรายการนี้' });
        return;
      }
      competitionId = requestedComp;
      level = judge.level;
    }

    const comp = APP_COMPETITIONS.find((c) => c.id === competitionId);
    if (!comp || !isTwoRoundCompetition(comp.id)) {
      res.status(400).json({
        ok: false,
        error: 'การกำหนดจำนวนทีมเข้ารอบตัดสินรองรับเฉพาะการแข่งขันร้องเพลงไทยลูกทุ่งส่งเสริมคุณธรรมเท่านั้น',
      });
      return;
    }
    const levelTrim = String(level || '').trim();
    if (!comp.levels.includes(levelTrim)) {
      res.status(400).json({ ok: false, error: 'ระดับชั้นไม่ถูกต้อง' });
      return;
    }

    const rawLimit = Number(req.body?.finalistLimit);
    if (rawLimit !== 5 && rawLimit !== 7 && rawLimit !== 10) {
      res.status(400).json({
        ok: false,
        error: 'กรุณาเลือกจำนวนทีมเข้ารอบตัดสินเป็น 5 ทีม, 7 ทีม หรือ 10 ทีมเท่านั้น',
      });
      return;
    }
    const finalistLimit: FinalistLimit = rawLimit;

    const metaKey = `${comp.id}__${levelTrim}`;
    const prevMeta = appState.evalMeta[metaKey];
    if (prevMeta?.approved) {
      res.status(403).json({
        ok: false,
        error: 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถปรับจำนวนทีมเข้ารอบตัดสินได้',
      });
      return;
    }

    appState.evalMeta[metaKey] = {
      ...(prevMeta || {}),
      status: prevMeta?.status || 'pending',
      approved: Boolean(prevMeta?.approved),
      finalistLimit,
    };
    saveScoresDomain(appState);

    res.json({
      ok: true,
      finalistLimit,
      message: `กำหนดจำนวนผู้ผ่านเข้ารอบคัดเลือกเข้าสู่รอบตัดสินเป็น ${finalistLimit} ทีมเรียบร้อยแล้ว`,
      state: buildClientState(user),
    });
  });

  router.post('/judge/absent', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'judge' || !user.judgeId) {
      res.status(403).json({ ok: false, error: 'สำหรับกรรมการตัดสินที่เข้าสู่ระบบแล้วเท่านั้น' });
      return;
    }
    const judge = appState.judges.find((j) => j.id === user.judgeId);
    if (!judge) {
      res.status(403).json({ ok: false, error: 'ไม่พบข้อมูลกรรมการ' });
      return;
    }
    const regId = String(req.body?.registrationId || '').trim();
    const reg = appState.registrations.find((r) => r.id === regId);
    if (!reg || !isSameJudgePanelCompetition(judge.competitionId, reg.competitionId) || reg.level !== judge.level) {
      res.status(403).json({ ok: false, error: 'ไม่มีสิทธิ์จัดการรายการนี้' });
      return;
    }
    const metaKey = `${reg.competitionId}__${judge.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถเปลี่ยนสถานะได้' });
      return;
    }

    const absent = Boolean(req.body?.absent);
    if (absent) {
      appState.absentRegs[regId] = true;
      delete appState.scores[regId];
      delete appState.scoreCriteriaDetails[regId];
      delete appState.roundScores[regId];
      delete appState.roundScoreCriteriaDetails[regId];
      delete appState.checkIns[regId];
      delete appState.trophyCheckIns[regId];
      delete appState.recusedJudges[regId];
      delete appState.tieBreakNotes[regId];
      delete appState.dharmaQuizSheets[regId];
      dharmaQuizClaims.delete(regId);
      removeRegFromCompetitionOrders(regId);
    } else {
      delete appState.absentRegs[regId];
    }
    saveScoresDomain(appState);
    if (reg.competitionId === 'comp-7') {
      broadcastDharmaSync();
    }
    res.json({
      ok: true,
      message: absent ? 'บันทึกสถานะไม่เข้าร่วมแข่งขันเรียบร้อยแล้ว' : 'ยกเลิกสถานะไม่เข้าร่วมแข่งขันเรียบร้อยแล้ว',
      state: buildClientState(user),
    });
  });

  // ============================================================================
  // SUPPORT CHAT & PASSWORD RESET REQUEST INBOX
  // ============================================================================
  router.get('/support-chat/threads', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, false);
    const chatToken = req.headers['x-chat-token'] || req.query?.chatToken;
    const view = buildSupportChatStateForCaller(user, chatToken);
    res.json({
      ok: true,
      ...view,
    });
  });

  router.post('/support-chat/send', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    const nowIso = new Date().toISOString();
    const chatToken = req.body?.chatToken || req.headers['x-chat-token'];

    if (user.role === 'admin') {
      const threadId = String(req.body?.threadId || '').trim();
      const text = String(req.body?.text || '').replace(/\s+/g, ' ').trim().slice(0, 600);
      if (!threadId) {
        res.status(400).json({ ok: false, error: 'กรุณาเลือกห้องสนทนาที่ต้องการตอบกลับ' });
        return;
      }
      if (!text) {
        res.status(400).json({ ok: false, error: 'กรุณาพิมพ์ข้อความตอบกลับ' });
        return;
      }
      const target = (appState.supportThreads || []).find((t) => t.id === threadId);
      if (!target) {
        res.status(404).json({ ok: false, error: 'ไม่พบห้องสนทนานี้' });
        return;
      }
      const msg: SupportChatMessage = {
        id: `msg_${crypto.randomUUID().slice(0, 12)}`,
        senderRole: 'admin',
        senderName: appState.adminCredentials.displayName || 'ผู้ดูแลระบบ',
        text,
        createdAt: nowIso,
      };
      target.messages = [...(target.messages || []), msg].slice(-100);
      target.unreadByAdmin = 0;
      target.unreadByUser = (target.unreadByUser || 0) + 1;
      target.updatedAt = nowIso;
      appState.supportThreads = mergeSupportThreads(appState.supportThreads);
      saveStore(appState);
      res.json({
        ok: true,
        message: 'ส่งข้อความตอบกลับเรียบร้อยแล้ว',
        ...buildSupportChatStateForCaller(user, chatToken),
      });
      return;
    }

    const ident = resolveSupportChatIdentity(user, chatToken);
    if (!ident.ownerKey) {
      res.status(400).json({ ok: false, error: 'ไม่พบรหัสห้องสนทนาของผู้ติดต่อ กรุณารีเฟรชหน้าแล้วลองใหม่' });
      return;
    }

    const reqKind: SupportChatKind = req.body?.kind === 'password_reset' ? 'password_reset' : 'general';
    let thread = (appState.supportThreads || []).find((t) => t.ownerKey === ident.ownerKey);

    if (reqKind === 'password_reset') {
      const targetRoleRaw = String(req.body?.targetRole || '').trim();
      const validTargets: SupportChatAccountRole[] = ['school', 'judge', 'manager', 'registrar'];
      const targetRole: SupportChatAccountRole = validTargets.includes(targetRoleRaw as SupportChatAccountRole)
        ? (targetRoleRaw as SupportChatAccountRole)
        : 'school';
      const accountCode = String(req.body?.accountCode || '').trim().slice(0, 80);
      const requesterName = String(req.body?.requesterName || '').trim().slice(0, 120);
      const contactPhone = String(req.body?.contactPhone || '').trim().slice(0, 40);
      const note = String(req.body?.note || '').replace(/\s+/g, ' ').trim().slice(0, 300);

      if (!accountCode || !requesterName) {
        res.status(400).json({ ok: false, error: 'กรุณาระบุชื่อผู้ใช้/รหัสสถานศึกษา และชื่อผู้ติดต่อให้ครบถ้วน' });
        return;
      }

      const roleThMap: Record<SupportChatAccountRole, string> = {
        school: 'โรงเรียน',
        judge: 'กรรมการตัดสิน',
        manager: 'ผู้จัดการแข่งขัน',
        registrar: 'เจ้าหน้าที่ลงทะเบียน',
      };
      const structuredText =
        `[คำขอรีเซ็ตรหัสผ่าน • ${roleThMap[targetRole]}] บัญชี/รหัส: ${accountCode} | ผู้ติดต่อ: ${requesterName}` +
        (contactPhone ? ` | โทร: ${contactPhone}` : '') +
        (note ? ` | รายละเอียดเพิ่มเติม: ${note}` : '');

      const msg: SupportChatMessage = {
        id: `msg_${crypto.randomUUID().slice(0, 12)}`,
        senderRole: ident.senderRole,
        senderName: requesterName,
        text: structuredText,
        createdAt: nowIso,
      };

      if (!thread) {
        thread = {
          id: `thr_${crypto.randomUUID().slice(0, 12)}`,
          ownerKey: ident.ownerKey,
          senderRole: ident.senderRole,
          senderName: requesterName,
          senderMeta: `${roleThMap[targetRole]} • ${accountCode}${contactPhone ? ` • โทร ${contactPhone}` : ''}`,
          kind: 'password_reset',
          targetRole,
          accountCode,
          contactPhone,
          unreadByAdmin: 1,
          unreadByUser: 0,
          createdAt: nowIso,
          updatedAt: nowIso,
          messages: [msg],
        };
        appState.supportThreads = [thread, ...(appState.supportThreads || [])];
      } else {
        thread.kind = 'password_reset';
        thread.targetRole = targetRole;
        thread.accountCode = accountCode;
        if (contactPhone) thread.contactPhone = contactPhone;
        thread.senderName = requesterName || thread.senderName;
        thread.senderMeta = `${roleThMap[targetRole]} • ${accountCode}${contactPhone ? ` • โทร ${contactPhone}` : ''}`;
        thread.messages = [...(thread.messages || []), msg].slice(-100);
        thread.unreadByAdmin = (thread.unreadByAdmin || 0) + 1;
        thread.unreadByUser = 0;
        thread.updatedAt = nowIso;
      }

      appState.supportThreads = mergeSupportThreads(appState.supportThreads);
      saveStore(appState);
      res.json({
        ok: true,
        message: 'ส่งคำขอรีเซ็ตรหัสผ่านถึงผู้ดูแลระบบเรียบร้อยแล้ว สามารถติดตามคำตอบได้ในกล่องข้อความ',
        ...buildSupportChatStateForCaller(user, chatToken),
      });
      return;
    }

    const text = String(req.body?.text || '').replace(/\s+/g, ' ').trim().slice(0, 600);
    if (!text) {
      res.status(400).json({ ok: false, error: 'กรุณาพิมพ์ข้อความก่อนส่ง' });
      return;
    }
    const guestName = ident.senderRole === 'guest'
      ? (String(req.body?.guestName || '').trim().slice(0, 80) || thread?.senderName || 'ผู้เยี่ยมชม / ผู้ติดต่อ')
      : ident.senderName;
    const contactPhone = ident.senderRole === 'guest'
      ? String(req.body?.contactPhone || '').trim().slice(0, 40)
      : '';

    const msg: SupportChatMessage = {
      id: `msg_${crypto.randomUUID().slice(0, 12)}`,
      senderRole: ident.senderRole,
      senderName: guestName,
      text,
      createdAt: nowIso,
    };

    if (!thread) {
      thread = {
        id: `thr_${crypto.randomUUID().slice(0, 12)}`,
        ownerKey: ident.ownerKey,
        senderRole: ident.senderRole,
        senderName: guestName,
        senderMeta: contactPhone ? `โทร ${contactPhone}` : ident.senderMeta,
        kind: 'general',
        targetRole: '',
        accountCode: '',
        contactPhone,
        unreadByAdmin: 1,
        unreadByUser: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
        messages: [msg],
      };
      appState.supportThreads = [thread, ...(appState.supportThreads || [])];
    } else {
      if (ident.senderRole === 'guest' && String(req.body?.guestName || '').trim()) {
        thread.senderName = guestName;
      } else if (ident.senderRole !== 'guest') {
        thread.senderName = ident.senderName;
        thread.senderMeta = ident.senderMeta;
      }
      if (contactPhone) {
        thread.contactPhone = contactPhone;
        thread.senderMeta = `โทร ${contactPhone}`;
      }
      thread.messages = [...(thread.messages || []), msg].slice(-100);
      thread.unreadByAdmin = (thread.unreadByAdmin || 0) + 1;
      thread.unreadByUser = 0;
      thread.updatedAt = nowIso;
    }

    appState.supportThreads = mergeSupportThreads(appState.supportThreads);
    saveStore(appState);
    res.json({
      ok: true,
      message: 'ส่งข้อความถึงผู้ดูแลระบบเรียบร้อยแล้ว',
      ...buildSupportChatStateForCaller(user, chatToken),
    });
  });

  router.post('/support-chat/read', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    const chatToken = req.body?.chatToken || req.headers['x-chat-token'];
    let changed = false;

    if (user.role === 'admin') {
      const threadId = String(req.body?.threadId || '').trim();
      const target = (appState.supportThreads || []).find((t) => t.id === threadId);
      if (target && target.unreadByAdmin > 0) {
        target.unreadByAdmin = 0;
        changed = true;
      }
    } else {
      const ident = resolveSupportChatIdentity(user, chatToken);
      const target = ident.ownerKey
        ? (appState.supportThreads || []).find((t) => t.ownerKey === ident.ownerKey)
        : undefined;
      if (target && target.unreadByUser > 0) {
        target.unreadByUser = 0;
        changed = true;
      }
    }

    if (changed) {
      saveStore(appState);
    }
    res.json({
      ok: true,
      ...buildSupportChatStateForCaller(user, chatToken),
    });
  });

  router.post('/support-chat/delete', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้นที่ลบห้องสนทนาได้' });
      return;
    }
    const threadId = String(req.body?.threadId || '').trim();
    const before = (appState.supportThreads || []).length;
    appState.supportThreads = (appState.supportThreads || []).filter((t) => t.id !== threadId);
    if (appState.supportThreads.length === before) {
      res.status(404).json({ ok: false, error: 'ไม่พบห้องสนทนาที่ต้องการลบ' });
      return;
    }
    saveStore(appState);
    res.json({
      ok: true,
      message: 'ลบห้องสนทนาเรียบร้อยแล้ว',
      ...buildSupportChatStateForCaller(user),
    });
  });

  function collectEmbeddedUploadsForBackup(): Record<string, string> {
    const out: Record<string, string> = {};
    const urls = new Set<string>();
    Object.values(appState.backgrounds || {}).forEach((u) => {
      if (typeof u === 'string' && u.trim()) urls.add(u.trim());
    });
    Object.values(appState.documents || {}).forEach((doc) => {
      if (doc && typeof doc.fileUrl === 'string' && doc.fileUrl.trim()) urls.add(doc.fileUrl.trim());
    });
    (appState.announcementBoard?.items || []).forEach((item) => {
      if (item && item.mediaType === 'image' && typeof item.mediaUrl === 'string' && item.mediaUrl.trim()) {
        urls.add(item.mediaUrl.trim());
      }
    });
    appState.judges.forEach((j) => {
      if (typeof j.photoUrl === 'string' && j.photoUrl.trim()) urls.add(j.photoUrl.trim());
    });
    (appState.organizingCommittee || []).forEach((m) => {
      if (typeof m.photoUrl === 'string' && m.photoUrl.trim()) urls.add(m.photoUrl.trim());
    });
    appState.registrations.forEach((r) => {
      r.students.forEach((st) => {
        if (typeof st.photoUrl === 'string' && st.photoUrl.trim()) urls.add(st.photoUrl.trim());
      });
      r.coaches.forEach((co) => {
        if (typeof co.photoUrl === 'string' && co.photoUrl.trim()) urls.add(co.photoUrl.trim());
      });
    });

    const mimeByExt: Record<string, string> = {
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      gif: 'image/gif',
      webp: 'image/webp',
      pdf: 'application/pdf',
    };
    let totalBytes = 0;
    const MAX_EMBED_BYTES = 18 * 1024 * 1024;

    for (const rawUrl of urls) {
      const m = rawUrl.match(/^\/?uploads\/(?:(students|coaches|judges|backgrounds|documents|announcements)\/)?([a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp|pdf))$/i);
      if (!m) continue;
      const sub = m[1] ? m[1].toLowerCase() : '';
      const safeFile = path.basename(m[2]);
      const target = sub
        ? path.resolve(uploadsDir, sub, safeFile)
        : path.resolve(uploadsDir, safeFile);
      if (!target.startsWith(uploadsDir + path.sep) || !fs.existsSync(target)) continue;
      try {
        const stat = fs.statSync(target);
        if (!stat.isFile() || stat.size > 15 * 1024 * 1024 || totalBytes + stat.size > MAX_EMBED_BYTES) {
          continue;
        }
        const buf = fs.readFileSync(target);
        const ext = m[3].toLowerCase();
        const mime = mimeByExt[ext] || 'application/octet-stream';
        const normKey = sub ? `/uploads/${sub}/${safeFile}` : `/uploads/${safeFile}`;
        out[normKey] = `data:${mime};base64,${buf.toString('base64')}`;
        totalBytes += stat.size;
      } catch {
        // skip unreadable file
      }
    }
    return out;
  }

  function restoreEmbeddedUploadEntry(rawKey: string, dataUrl: string): void {
    const m = String(rawKey || '').trim().match(/^\/?uploads\/(?:(students|coaches|judges|backgrounds|documents|announcements)\/)?([a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp|pdf))$/i);
    if (!m) return;
    const matchData = String(dataUrl || '').trim().match(/^data:(application\/pdf|image\/(?:png|jpeg|jpg|gif|webp));base64,([A-Za-z0-9+/=]+)$/i);
    if (!matchData) return;
    const buf = Buffer.from(matchData[2], 'base64');
    if (!buf.length || buf.length > 15 * 1024 * 1024) return;
    const sub = m[1] ? m[1].toLowerCase() : '';
    if (sub === 'documents') {
      if (!detectDocumentFileType(buf)) return;
    } else {
      if (!detectImageExtension(buf)) return;
    }

    const safeFile = path.basename(m[2]);
    const targetDir = sub ? path.resolve(uploadsDir, sub) : path.resolve(uploadsDir);
    fs.mkdirSync(targetDir, { recursive: true });
    const targetPath = path.resolve(targetDir, safeFile);
    if (!targetPath.startsWith(uploadsDir + path.sep)) return;
    fs.writeFileSync(targetPath, buf);
  }

  function normalizeRestoredImageUrl(raw: unknown, category: UploadCategory, prefix: string): string {
    const val = String(raw || '').trim();
    if (!val) return '';
    const uploadMatch = val.match(/^\/?(uploads\/(?:(?:students|coaches|judges|backgrounds)\/)?[a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp))$/i);
    if (uploadMatch) {
      return `/${uploadMatch[1]}`;
    }
    if (/^https?:\/\//i.test(val)) {
      return val;
    }
    if (/^data:image\/(png|jpeg|jpg|gif|webp);base64,/i.test(val)) {
      return saveImageToUploadFolder(val, category, prefix);
    }
    return '';
  }

  router.get('/admin/backup', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, false);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้น' });
      return;
    }
    const accountHashes = {
      schools: Object.fromEntries(appState.schools.map((s) => [s.id, s.passwordHash])),
      judges: Object.fromEntries(appState.judges.map((j) => [j.id, j.passwordHash])),
      judgePins: Object.fromEntries(appState.judges.map((j) => [j.id, j.pinHash || ''])),
      judgeQrTokens: Object.fromEntries(appState.judges.map((j) => [j.id, j.qrToken || ''])),
      managers: Object.fromEntries(appState.managers.map((m) => [m.id, m.passwordHash])),
      registrars: Object.fromEntries(appState.registrars.map((r) => [r.id, r.passwordHash])),
    };
    const payload = {
      ...buildClientState(user),
      backupVersion: 2,
      accountHashes,
      embeddedUploads: collectEmbeddedUploadsForBackup(),
      exportedAt: new Date().toISOString(),
    };
    res.setHeader('Content-Disposition', `attachment; filename="makhapuja_backup_${new Date().toISOString().slice(0, 10)}.json"`);
    res.json(payload);
  });

  router.post('/admin/restore', (req: Request, res: Response) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== 'admin') {
      res.status(403).json({ ok: false, error: 'เฉพาะผู้ดูแลระบบเท่านั้นที่นำเข้าไฟล์สำรองข้อมูลได้' });
      return;
    }
    const rawBody = req.body;
    const rawBackup = rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody) && rawBody.backup && typeof rawBody.backup === 'object'
      ? rawBody.backup
      : rawBody;
    if (!rawBackup || typeof rawBackup !== 'object' || Array.isArray(rawBackup)) {
      res.status(400).json({ ok: false, error: 'รูปแบบไฟล์สำรองข้อมูล JSON ไม่ถูกต้อง' });
      return;
    }
    const hasCoreCollections =
      Array.isArray(rawBackup.schools) ||
      Array.isArray(rawBackup.registrations) ||
      (rawBackup.schedules && typeof rawBackup.schedules === 'object');
    if (!hasCoreCollections) {
      res.status(400).json({ ok: false, error: 'ไฟล์ JSON นี้ไม่ใช่ไฟล์สำรองข้อมูลของระบบการแข่งขัน' });
      return;
    }

    if (rawBackup.embeddedUploads && typeof rawBackup.embeddedUploads === 'object' && !Array.isArray(rawBackup.embeddedUploads)) {
      for (const [k, v] of Object.entries(rawBackup.embeddedUploads as Record<string, unknown>)) {
        if (typeof v === 'string') {
          restoreEmbeddedUploadEntry(k, v);
        }
      }
    }

    const defaults = createInitialAppStore();
    const fallbackHash = hashSecret('1234');
    const isScryptHash = (h: unknown): h is string =>
      typeof h === 'string' && /^[0-9a-f]{32}:[0-9a-f]{128}$/i.test(h.trim());

    const prevSchoolHashById = new Map(appState.schools.map((s) => [s.id, s.passwordHash]));
    const prevJudgeHashById = new Map(appState.judges.map((j) => [j.id, j.passwordHash]));
    const prevJudgePinHashById = new Map(appState.judges.map((j) => [j.id, j.pinHash || '']));
    const prevJudgeQrById = new Map(appState.judges.map((j) => [j.id, j.qrToken || '']));
    const prevJudgeById = new Map(appState.judges.map((j) => [j.id, j]));
    const prevManagerHashById = new Map(appState.managers.map((m) => [m.id, m.passwordHash]));
    const prevRegistrarHashById = new Map(appState.registrars.map((r) => [r.id, r.passwordHash]));

    const hashesObj = rawBackup.accountHashes && typeof rawBackup.accountHashes === 'object' ? rawBackup.accountHashes : {};
    const schoolHashMap = hashesObj.schools && typeof hashesObj.schools === 'object' ? hashesObj.schools : {};
    const judgeHashMap = hashesObj.judges && typeof hashesObj.judges === 'object' ? hashesObj.judges : {};
    const judgePinMap = hashesObj.judgePins && typeof hashesObj.judgePins === 'object' ? hashesObj.judgePins : {};
    const judgeQrMap = hashesObj.judgeQrTokens && typeof hashesObj.judgeQrTokens === 'object' ? hashesObj.judgeQrTokens : {};
    const managerHashMap = hashesObj.managers && typeof hashesObj.managers === 'object' ? hashesObj.managers : {};
    const registrarHashMap = hashesObj.registrars && typeof hashesObj.registrars === 'object' ? hashesObj.registrars : {};

    const nextSchools: StoredAppSchool[] = Array.isArray(rawBackup.schools)
      ? rawBackup.schools
          .filter((s: any) => s && typeof s === 'object' && String(s.id || '').trim() && String(s.schoolCode || '').trim())
          .map((s: any) => {
            const id = String(s.id).trim();
            const candidateHash = schoolHashMap[id] ?? s.passwordHash;
            const passwordHash = isScryptHash(candidateHash)
              ? candidateHash.trim()
              : (prevSchoolHashById.get(id) || fallbackHash);
            return {
              id,
              schoolCode: String(s.schoolCode || '').trim(),
              passwordHash,
              name: String(s.name || '').trim(),
              director: String(s.director || '').trim(),
              phone: String(s.phone || '').trim(),
              subdistrict: String(s.subdistrict || '').trim(),
              district: String(s.district || '').trim(),
              province: String(s.province || '').trim(),
              postalCode: String(s.postalCode || '').trim(),
            };
          })
      : appState.schools;

    const nextJudges: StoredAppJudge[] = Array.isArray(rawBackup.judges)
      ? rawBackup.judges
          .filter((j: any) => j && typeof j === 'object' && String(j.id || '').trim() && String(j.username || '').trim())
          .map((j: any) => {
            const id = String(j.id).trim();
            const candidateHash = judgeHashMap[id] ?? j.passwordHash;
            const passwordHash = isScryptHash(candidateHash)
              ? candidateHash.trim()
              : (prevJudgeHashById.get(id) || fallbackHash);
            const candidatePinHash = judgePinMap[id] ?? j.pinHash;
            const pinHash = isScryptHash(candidatePinHash)
              ? candidatePinHash.trim()
              : (prevJudgePinHashById.get(id) || fallbackHash);
            const candidateQr = String(judgeQrMap[id] ?? j.qrToken ?? '').trim();
            const qrToken = /^[A-Za-z0-9_-]{12,128}$/.test(candidateQr)
              ? candidateQr
              : (prevJudgeQrById.get(id) || generateJudgeQrToken());
            const prevJudge = prevJudgeById.get(id);
            const backupLoginAt = typeof j.lastLoginAt === 'string' ? j.lastLoginAt.trim() : '';
            const prevLoginAt = typeof prevJudge?.lastLoginAt === 'string' ? prevJudge.lastLoginAt.trim() : '';
            const backupTs = backupLoginAt ? Date.parse(backupLoginAt) : NaN;
            const prevTs = prevLoginAt ? Date.parse(prevLoginAt) : NaN;
            let lastLoginAt = '';
            let lastLoginMethod: 'password' | 'qr' | undefined = undefined;
            if (!Number.isNaN(prevTs) && (Number.isNaN(backupTs) || prevTs >= backupTs)) {
              lastLoginAt = prevLoginAt;
              lastLoginMethod = prevJudge?.lastLoginMethod;
            } else if (!Number.isNaN(backupTs) || backupLoginAt) {
              lastLoginAt = backupLoginAt;
              lastLoginMethod =
                j.lastLoginMethod === 'qr' || j.lastLoginMethod === 'password'
                  ? j.lastLoginMethod
                  : prevJudge?.lastLoginMethod;
            } else if (prevLoginAt) {
              lastLoginAt = prevLoginAt;
              lastLoginMethod = prevJudge?.lastLoginMethod;
            }
            const backupCount = Number(j.loginCount);
            const prevCount = Number(prevJudge?.loginCount);
            const loginCount = Math.max(
              Number.isFinite(backupCount) && backupCount >= 0 ? Math.floor(backupCount) : 0,
              Number.isFinite(prevCount) && prevCount >= 0 ? Math.floor(prevCount) : 0
            );
            const backupSeenAt = typeof j.lastSeenAt === 'string' ? j.lastSeenAt.trim() : '';
            const backupSeenMs = backupSeenAt ? Date.parse(backupSeenAt) : NaN;
            if (!Number.isNaN(backupSeenMs) && Date.now() - backupSeenMs <= JUDGE_ONLINE_TTL_MS) {
              const curSeen = judgeLastSeenAt.get(id) || 0;
              if (backupSeenMs > curSeen) {
                judgeLastSeenAt.set(id, backupSeenMs);
                scheduleJudgeActiveSave();
              }
            }
            return {
              id,
              username: String(j.username || '').trim(),
              passwordHash,
              name: String(j.name || '').trim(),
              phone: String(j.phone || '').trim().slice(0, 30),
              position: String(j.position || 'กรรมการตัดสิน').trim(),
              competitionId: String(j.competitionId || 'comp-1').trim(),
              level: String(j.level || '').trim(),
              photoUrl: normalizeRestoredImageUrl(j.photoUrl, 'judges', 'jdg'),
              schoolId: String(j.schoolId || '').trim(),
              qrToken,
              pinHash,
              ...(lastLoginAt ? { lastLoginAt } : {}),
              ...(lastLoginMethod ? { lastLoginMethod } : {}),
              ...(loginCount > 0 ? { loginCount } : {}),
            };
          })
      : appState.judges;

    const nextManagers: StoredAppManager[] = Array.isArray(rawBackup.managers)
      ? rawBackup.managers
          .filter((m: any) => m && typeof m === 'object' && String(m.id || '').trim() && String(m.username || '').trim())
          .map((m: any) => {
            const id = String(m.id).trim();
            const candidateHash = managerHashMap[id] ?? m.passwordHash;
            const passwordHash = isScryptHash(candidateHash)
              ? candidateHash.trim()
              : (prevManagerHashById.get(id) || fallbackHash);
            return {
              id,
              username: String(m.username || '').trim(),
              passwordHash,
              name: String(m.name || '').trim(),
              phone: String(m.phone || '').trim(),
            };
          })
      : appState.managers;

    const nextRegistrars: StoredAppRegistrar[] = Array.isArray(rawBackup.registrars)
      ? rawBackup.registrars
          .filter((r: any) => r && typeof r === 'object' && String(r.id || '').trim() && String(r.username || '').trim())
          .map((r: any) => {
            const id = String(r.id).trim();
            const candidateHash = registrarHashMap[id] ?? r.passwordHash;
            const passwordHash = isScryptHash(candidateHash)
              ? candidateHash.trim()
              : (prevRegistrarHashById.get(id) || fallbackHash);
            return {
              id,
              username: String(r.username || '').trim(),
              passwordHash,
              name: String(r.name || '').trim(),
              phone: String(r.phone || '').trim(),
            };
          })
      : appState.registrars;

    const nextRegistrations: AppRegistration[] = Array.isArray(rawBackup.registrations)
      ? rawBackup.registrations
          .filter((r: any) => r && typeof r === 'object' && String(r.id || '').trim() && String(r.schoolId || '').trim())
          .map((r: any) => ({
            id: String(r.id).trim(),
            schoolId: String(r.schoolId || '').trim(),
            competitionId: String(r.competitionId || '').trim(),
            level: String(r.level || '').trim(),
            students: Array.isArray(r.students)
              ? r.students
                  .filter((st: any) => st && typeof st === 'object' && String(st.name || '').trim())
                  .map((st: any) => ({
                    name: String(st.name || '').trim(),
                    photoUrl: normalizeRestoredImageUrl(st.photoUrl, 'students', 'stu'),
                  }))
              : [],
            coaches: Array.isArray(r.coaches)
              ? r.coaches
                  .map((co: any) =>
                    typeof co === 'string'
                      ? { name: co.trim(), photoUrl: '' }
                      : co && typeof co === 'object'
                      ? {
                          name: String(co.name || '').trim(),
                          photoUrl: normalizeRestoredImageUrl(co.photoUrl, 'coaches', 'coach'),
                        }
                      : { name: '', photoUrl: '' }
                  )
                  .filter((co: AppCoachMember) => co.name !== '')
              : [],
            qualifyingSong: String(r.qualifyingSong || '').trim(),
            finalSong: String(r.finalSong || '').trim(),
          }))
      : appState.registrations;

    const rawBg = rawBackup.backgrounds && typeof rawBackup.backgrounds === 'object' ? rawBackup.backgrounds : {};
    const nextBackgrounds: AppBackgrounds = {
      bannerBgUrl: normalizeRestoredImageUrl(rawBg.bannerBgUrl, 'backgrounds', 'bg'),
      cardLogoUrl: normalizeRestoredImageUrl(rawBg.cardLogoUrl, 'backgrounds', 'bg'),
      studentCardBgUrl: normalizeRestoredImageUrl(rawBg.studentCardBgUrl, 'backgrounds', 'bg'),
      coachCardBgUrl: normalizeRestoredImageUrl(rawBg.coachCardBgUrl, 'backgrounds', 'bg'),
      judgeCardBgUrl: normalizeRestoredImageUrl(rawBg.judgeCardBgUrl, 'backgrounds', 'bg'),
      organizerCardBgUrl: normalizeRestoredImageUrl(rawBg.organizerCardBgUrl, 'backgrounds', 'bg'),
      certBgUrl: normalizeRestoredImageUrl(rawBg.certBgUrl, 'backgrounds', 'bg'),
    };

    const asPlainObj = (v: unknown, fallback: Record<string, any> = {}): Record<string, any> =>
      v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : fallback;

    appState = {
      adminCredentials: appState.adminCredentials,
      registrationOpen:
        typeof rawBackup.registrationOpen === 'boolean' ? rawBackup.registrationOpen : appState.registrationOpen,
      newsTicker: rawBackup.newsTicker ? mergeNewsTicker(rawBackup.newsTicker) : appState.newsTicker,
      announcementBoard: (() => {
        if (!rawBackup.announcementBoard || typeof rawBackup.announcementBoard !== 'object') {
          return appState.announcementBoard;
        }
        const rawAnnBoard = rawBackup.announcementBoard as Record<string, any>;
        const clonedItems = Array.isArray(rawAnnBoard.items)
          ? rawAnnBoard.items.map((item: any) => {
              if (
                item &&
                typeof item === 'object' &&
                item.mediaType !== 'video' &&
                typeof item.mediaUrl === 'string' &&
                /^data:image\/(png|jpeg|jpg|gif|webp);base64,/i.test(item.mediaUrl.trim())
              ) {
                const savedUrl = saveImageToUploadFolder(item.mediaUrl.trim(), 'announcements', 'ann');
                if (savedUrl) {
                  return { ...item, mediaUrl: savedUrl };
                }
              }
              return item;
            })
          : [];
        return mergeAnnouncementBoard({ ...rawAnnBoard, items: clonedItems });
      })(),
      eventConfig: (rawBackup as any).eventConfig
        ? mergeEventConfig((rawBackup as any).eventConfig)
        : appState.eventConfig,
      certNumberConfig: (rawBackup as any).certNumberConfig
        ? mergeCertNumberConfig((rawBackup as any).certNumberConfig)
        : appState.certNumberConfig,
      menuPermissions: { ...defaults.menuPermissions, ...asPlainObj(rawBackup.menuPermissions) },
      backgrounds: nextBackgrounds,
      documents: rawBackup.documents ? mergeDocumentsMap(rawBackup.documents) : appState.documents,
      schools: nextSchools,
      judges: nextJudges,
      managers: nextManagers,
      registrars: nextRegistrars,
      organizingCommittee: Array.isArray((rawBackup as any).organizingCommittee)
        ? (rawBackup as any).organizingCommittee
            .filter((m: any) => m && typeof m === 'object' && String(m.name || '').trim() !== '')
            .map((m: any) => ({
              id: String(m.id || `org-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`).trim(),
              name: String(m.name || '').trim().slice(0, 120),
              position: String(m.position || 'กรรมการจัดงาน').trim().slice(0, 120) || 'กรรมการจัดงาน',
              duty: String(m.duty || '').trim().slice(0, 200),
              organization: String(m.organization || '').trim().slice(0, 180),
              phone: String(m.phone || '').trim().slice(0, 30),
              photoUrl: normalizeRestoredImageUrl(m.photoUrl, 'judges', 'org'),
              createdAt: String(m.createdAt || new Date().toISOString()),
            }))
        : appState.organizingCommittee,
      schedules: { ...defaults.schedules, ...asPlainObj(rawBackup.schedules) },
      registrations: nextRegistrations,
      scores: asPlainObj(rawBackup.scores, {}),
      scoreCriteriaDetails: asPlainObj(rawBackup.scoreCriteriaDetails, {}),
      roundScores: asPlainObj(rawBackup.roundScores, {}),
      roundScoreCriteriaDetails: asPlainObj(rawBackup.roundScoreCriteriaDetails, {}),
      checkIns: asPlainObj(rawBackup.checkIns, {}),
      trophyCheckIns: mergeTrophyCheckIns((rawBackup as any).trophyCheckIns),
      visitorStats: (rawBackup as any).visitorStats
        ? mergeVisitorStats((rawBackup as any).visitorStats)
        : appState.visitorStats,
      evalMeta: asPlainObj(rawBackup.evalMeta, {}),
      absentRegs: asPlainObj(rawBackup.absentRegs, {}),
      recusedJudges: asPlainObj(rawBackup.recusedJudges, {}),
      tieBreakNotes: asPlainObj(rawBackup.tieBreakNotes, {}),
      dharmaQuizConfigs: asPlainObj(rawBackup.dharmaQuizConfigs, {}),
      dharmaQuizSheets: asPlainObj(rawBackup.dharmaQuizSheets, {}),
      competitionOrders: normalizeCompetitionOrdersMap((rawBackup as any).competitionOrders),
      customCriteriaByComp:
        Object.keys(asPlainObj(rawBackup.customCriteriaByComp)).length > 0
          ? { ...defaults.customCriteriaByComp, ...asPlainObj(rawBackup.customCriteriaByComp) }
          : defaults.customCriteriaByComp,
      supportThreads: Array.isArray((rawBackup as any).supportThreads)
        ? mergeSupportThreads((rawBackup as any).supportThreads)
        : appState.supportThreads,
    };

    saveStore(appState);
    res.json({
      ok: true,
      message: `กู้คืนข้อมูลจากไฟล์สำรองสำเร็จ (โรงเรียน ${nextSchools.length} แห่ง, ทีมสมัคร ${nextRegistrations.length} ทีม, กรรมการ ${nextJudges.length} ท่าน)`,
      state: buildClientState(user),
    });
  });

  return router;
}
