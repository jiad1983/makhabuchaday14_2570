var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// server.ts
var server_exports = {};
__export(server_exports, {
  default: () => server_default
});
module.exports = __toCommonJS(server_exports);
var import_crypto3 = __toESM(require("crypto"), 1);
var import_dotenv = __toESM(require("dotenv"), 1);
var import_express2 = __toESM(require("express"), 1);
var import_fs3 = __toESM(require("fs"), 1);
var import_path3 = __toESM(require("path"), 1);
var import_zlib2 = __toESM(require("zlib"), 1);

// src/server/appStore.ts
var import_crypto2 = __toESM(require("crypto"), 1);
var import_express = __toESM(require("express"), 1);
var import_fs2 = __toESM(require("fs"), 1);
var import_path2 = __toESM(require("path"), 1);
var import_zlib = __toESM(require("zlib"), 1);

// src/server/sqliteStore.ts
var import_crypto = __toESM(require("crypto"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_module = require("module");
var import_path = __toESM(require("path"), 1);
var import_meta = {};
var STORE_DOMAIN_KEYS = [
  "system",
  "schools",
  "judges",
  "managers",
  "registrars",
  "schedules",
  "registrations",
  "scores",
  "criteria"
];
function tryOpenNodeSqlite(dbFile) {
  try {
    let mod = null;
    if (typeof import_meta !== "undefined" && typeof import_meta.url === "string" && import_meta.url) {
      const req = (0, import_module.createRequire)(import_meta.url);
      mod = req("node:sqlite");
    } else if (typeof process !== "undefined" && typeof process.cwd === "function") {
      const req = (0, import_module.createRequire)(`${process.cwd()}/package.json`);
      mod = req("node:sqlite");
    }
    if (!mod || typeof mod.DatabaseSync !== "function") {
      return null;
    }
    const db2 = new mod.DatabaseSync(dbFile);
    db2.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
      PRAGMA busy_timeout = 5000;
      PRAGMA temp_store = MEMORY;
      PRAGMA cache_size = -8000;
      CREATE TABLE IF NOT EXISTS kv_domains (
        domain_key TEXT PRIMARY KEY,
        json_value TEXT NOT NULL,
        sha256 TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS dharma_claims (
        registration_id TEXT PRIMARY KEY,
        actor_id TEXT NOT NULL,
        judge_id TEXT NOT NULL,
        judge_name TEXT NOT NULL,
        competition_id TEXT NOT NULL,
        level TEXT NOT NULL,
        claimed_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_dharma_claims_expires ON dharma_claims(expires_at);
    `);
    return db2;
  } catch {
    return null;
  }
}
function createStoreBackendDriver(options) {
  const { dataDir, storeDir, legacyJsonFiles } = options;
  import_fs.default.mkdirSync(dataDir, { recursive: true });
  import_fs.default.mkdirSync(storeDir, { recursive: true });
  const sqliteDbFile = import_path.default.resolve(dataDir, "app.db");
  const sqlite = tryOpenNodeSqlite(sqliteDbFile);
  const lastHashes = /* @__PURE__ */ new Map();
  if (sqlite) {
    const selectDomainStmt = sqlite.prepare("SELECT json_value, sha256 FROM kv_domains WHERE domain_key = ?");
    const upsertDomainStmt = sqlite.prepare(
      "INSERT INTO kv_domains (domain_key, json_value, sha256, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(domain_key) DO UPDATE SET json_value = excluded.json_value, sha256 = excluded.sha256, updated_at = excluded.updated_at"
    );
    const sysRow = selectDomainStmt.get("system");
    if (!sysRow && import_fs.default.existsSync(legacyJsonFiles.system)) {
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      sqlite.exec("BEGIN IMMEDIATE");
      try {
        for (const key of STORE_DOMAIN_KEYS) {
          const jsonPath = legacyJsonFiles[key];
          if (!jsonPath || !import_fs.default.existsSync(jsonPath)) continue;
          const raw = import_fs.default.readFileSync(jsonPath, "utf-8");
          JSON.parse(raw);
          const hash = import_crypto.default.createHash("sha256").update(raw).digest("hex");
          upsertDomainStmt.run(key, raw, hash, nowIso);
          lastHashes.set(key, hash);
        }
        sqlite.exec("COMMIT");
      } catch {
        try {
          sqlite.exec("ROLLBACK");
        } catch {
        }
      }
    }
    const selectClaimsStmt = sqlite.prepare(
      "SELECT registration_id, actor_id, judge_id, judge_name, competition_id, level, claimed_at, expires_at FROM dharma_claims WHERE expires_at > ?"
    );
    const upsertClaimStmt = sqlite.prepare(
      "INSERT INTO dharma_claims (registration_id, actor_id, judge_id, judge_name, competition_id, level, claimed_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(registration_id) DO UPDATE SET actor_id = excluded.actor_id, judge_id = excluded.judge_id, judge_name = excluded.judge_name, competition_id = excluded.competition_id, level = excluded.level, claimed_at = excluded.claimed_at, expires_at = excluded.expires_at"
    );
    const deleteClaimStmt = sqlite.prepare("DELETE FROM dharma_claims WHERE registration_id = ?");
    const deleteByActorStmt = sqlite.prepare("DELETE FROM dharma_claims WHERE actor_id = ?");
    const purgeExpiredStmt = sqlite.prepare("DELETE FROM dharma_claims WHERE expires_at <= ?");
    return {
      engine: "sqlite-wal",
      dbPath: sqliteDbFile,
      hasInitialized() {
        return Boolean(selectDomainStmt.get("system"));
      },
      loadDomain(key, fallback) {
        const row = selectDomainStmt.get(key);
        if (!row || typeof row.json_value !== "string") {
          return fallback;
        }
        try {
          if (typeof row.sha256 === "string") {
            lastHashes.set(key, row.sha256);
          }
          return JSON.parse(row.json_value);
        } catch {
          return fallback;
        }
      },
      saveDomains(payloads) {
        const pending = [];
        for (const key of STORE_DOMAIN_KEYS) {
          if (!(key in payloads)) continue;
          const raw = JSON.stringify(payloads[key]);
          const hash = import_crypto.default.createHash("sha256").update(raw).digest("hex");
          if (lastHashes.get(key) === hash) continue;
          pending.push({ key, raw, hash });
        }
        if (pending.length === 0) return;
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        sqlite.exec("BEGIN IMMEDIATE");
        try {
          for (const item of pending) {
            upsertDomainStmt.run(item.key, item.raw, item.hash, nowIso);
            lastHashes.set(item.key, item.hash);
          }
          sqlite.exec("COMMIT");
        } catch (err) {
          try {
            sqlite.exec("ROLLBACK");
          } catch {
          }
          throw err;
        }
      },
      getDharmaClaims(nowMs = Date.now()) {
        purgeExpiredStmt.run(nowMs);
        const rows = selectClaimsStmt.all(nowMs);
        const out = /* @__PURE__ */ new Map();
        for (const r of rows) {
          const regId = String(r.registration_id || "");
          if (!regId) continue;
          out.set(regId, {
            registrationId: regId,
            actorId: String(r.actor_id || ""),
            judgeId: String(r.judge_id || ""),
            judgeName: String(r.judge_name || ""),
            competitionId: String(r.competition_id || "comp-7"),
            level: String(r.level || ""),
            claimedAt: Number(r.claimed_at || 0),
            expiresAt: Number(r.expires_at || 0)
          });
        }
        return out;
      },
      upsertDharmaClaim(claim) {
        upsertClaimStmt.run(
          claim.registrationId,
          claim.actorId,
          claim.judgeId,
          claim.judgeName,
          claim.competitionId,
          claim.level,
          claim.claimedAt,
          claim.expiresAt
        );
      },
      deleteDharmaClaim(registrationId) {
        deleteClaimStmt.run(registrationId);
      },
      deleteDharmaClaimsByActor(actorId) {
        return Number(deleteByActorStmt.run(actorId).changes || 0);
      },
      purgeExpiredDharmaClaims(nowMs = Date.now()) {
        purgeExpiredStmt.run(nowMs);
      },
      close() {
        try {
          sqlite.close?.();
        } catch {
        }
      }
    };
  }
  const memClaims = /* @__PURE__ */ new Map();
  const writeAtomicJson = (filePath, data) => {
    const tmpFile = `${filePath}.${import_crypto.default.randomUUID()}.tmp`;
    import_fs.default.writeFileSync(tmpFile, JSON.stringify(data, null, 2), "utf-8");
    import_fs.default.renameSync(tmpFile, filePath);
  };
  return {
    engine: "atomic-json",
    dbPath: storeDir,
    hasInitialized() {
      return import_fs.default.existsSync(legacyJsonFiles.system);
    },
    loadDomain(key, fallback) {
      const fp = legacyJsonFiles[key];
      if (!fp || !import_fs.default.existsSync(fp)) return fallback;
      try {
        const raw = import_fs.default.readFileSync(fp, "utf-8");
        lastHashes.set(key, import_crypto.default.createHash("sha256").update(raw).digest("hex"));
        return JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    saveDomains(payloads) {
      for (const key of STORE_DOMAIN_KEYS) {
        if (!(key in payloads)) continue;
        const fp = legacyJsonFiles[key];
        const raw = JSON.stringify(payloads[key]);
        const hash = import_crypto.default.createHash("sha256").update(raw).digest("hex");
        if (lastHashes.get(key) === hash) continue;
        writeAtomicJson(fp, payloads[key]);
        lastHashes.set(key, hash);
      }
    },
    getDharmaClaims(nowMs = Date.now()) {
      for (const [k, v] of memClaims.entries()) {
        if (v.expiresAt <= nowMs) memClaims.delete(k);
      }
      return new Map(memClaims);
    },
    upsertDharmaClaim(claim) {
      memClaims.set(claim.registrationId, claim);
    },
    deleteDharmaClaim(registrationId) {
      memClaims.delete(registrationId);
    },
    deleteDharmaClaimsByActor(actorId) {
      let c = 0;
      for (const [k, v] of memClaims.entries()) {
        if (v.actorId === actorId) {
          memClaims.delete(k);
          c++;
        }
      }
      return c;
    },
    purgeExpiredDharmaClaims(nowMs = Date.now()) {
      for (const [k, v] of memClaims.entries()) {
        if (v.expiresAt <= nowMs) memClaims.delete(k);
      }
    }
  };
}

// src/server/appStore.ts
var UPLOAD_CATEGORIES = ["students", "coaches", "judges", "backgrounds", "documents", "announcements"];
var DOCUMENT_KEYS = ["suthibat", "sitemap", "schedule", "orders", "invitation", "manual"];
var EVENT_DATE_TH = "\u0E27\u0E31\u0E19\u0E1E\u0E24\u0E2B\u0E31\u0E2A\u0E1A\u0E14\u0E35\u0E17\u0E35\u0E48 18 \u0E01\u0E38\u0E21\u0E20\u0E32\u0E1E\u0E31\u0E19\u0E18\u0E4C \u0E1E.\u0E28. 2570";
var EVENT_VENUE_TH = "\u0E27\u0E31\u0E14\u0E2B\u0E19\u0E2D\u0E07\u0E1A\u0E31\u0E27 \u0E41\u0E25\u0E30\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E1A\u0E49\u0E32\u0E19\u0E2B\u0E19\u0E2D\u0E07\u0E1A\u0E31\u0E27 \u0E15\u0E33\u0E1A\u0E25\u0E2B\u0E19\u0E2D\u0E07\u0E1A\u0E31\u0E27 \u0E2D\u0E33\u0E40\u0E20\u0E2D\u0E28\u0E35\u0E02\u0E23\u0E20\u0E39\u0E21\u0E34 \u0E08\u0E31\u0E07\u0E2B\u0E27\u0E31\u0E14\u0E2A\u0E38\u0E23\u0E34\u0E19\u0E17\u0E23\u0E4C";
var LEVELS_STANDARD = [
  "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)",
  "\u0E21\u0E31\u0E18\u0E22\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E15\u0E49\u0E19 (\u0E21.1-\u0E21.3)",
  "\u0E21\u0E31\u0E18\u0E22\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E21.4-\u0E21.6)"
];
var LEVELS_UNLIMITED = ["\u0E44\u0E21\u0E48\u0E08\u0E33\u0E01\u0E31\u0E14\u0E23\u0E30\u0E14\u0E31\u0E1A"];
var APP_COMPETITIONS = [
  { id: "comp-1", name: "\u0E01\u0E32\u0E23\u0E1A\u0E23\u0E23\u0E22\u0E32\u0E22\u0E18\u0E23\u0E23\u0E21", type: "\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27", teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: "comp-2", name: "\u0E01\u0E32\u0E23\u0E40\u0E25\u0E48\u0E32\u0E19\u0E34\u0E17\u0E32\u0E19\u0E18\u0E23\u0E23\u0E21", type: "\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27", teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: "comp-3", name: "\u0E01\u0E32\u0E23\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21 (\u0E0A\u0E32\u0E22)", type: "\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27", teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: true },
  { id: "comp-4", name: "\u0E01\u0E32\u0E23\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21 (\u0E2B\u0E0D\u0E34\u0E07)", type: "\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27", teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: true },
  { id: "comp-5", name: "\u0E01\u0E32\u0E23\u0E27\u0E32\u0E14\u0E20\u0E32\u0E1E\u0E25\u0E32\u0E22\u0E40\u0E2A\u0E49\u0E19", type: "\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27", teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: "comp-6", name: "\u0E01\u0E32\u0E23\u0E40\u0E02\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E07\u0E04\u0E27\u0E32\u0E21\u0E41\u0E01\u0E49\u0E01\u0E23\u0E30\u0E17\u0E39\u0E49\u0E18\u0E23\u0E23\u0E21 \u0E18\u0E23\u0E23\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E0A\u0E31\u0E49\u0E19\u0E15\u0E23\u0E35", type: "\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27", teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: "comp-7", name: "\u0E15\u0E2D\u0E1A\u0E1B\u0E31\u0E0D\u0E2B\u0E32\u0E18\u0E23\u0E23\u0E21\u0E30", type: "\u0E17\u0E35\u0E21\u0E25\u0E30 2 \u0E04\u0E19", teamSize: 2, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: "comp-8", name: "\u0E01\u0E32\u0E23\u0E01\u0E25\u0E48\u0E32\u0E27\u0E04\u0E33\u0E2D\u0E32\u0E23\u0E32\u0E18\u0E19\u0E32\u0E41\u0E25\u0E30\u0E16\u0E27\u0E32\u0E22\u0E17\u0E32\u0E19\u0E43\u0E19\u0E1E\u0E38\u0E17\u0E18\u0E28\u0E32\u0E2A\u0E19\u0E1E\u0E34\u0E18\u0E35", type: "\u0E17\u0E35\u0E21\u0E25\u0E30 5 \u0E04\u0E19", teamSize: 5, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: "comp-9", name: "\u0E01\u0E32\u0E23\u0E2A\u0E27\u0E14\u0E21\u0E19\u0E15\u0E4C\u0E2B\u0E21\u0E39\u0E48\u0E2A\u0E23\u0E23\u0E40\u0E2A\u0E23\u0E34\u0E0D\u0E1E\u0E23\u0E30\u0E23\u0E31\u0E15\u0E19\u0E15\u0E23\u0E31\u0E22  \u0E17\u0E33\u0E19\u0E2D\u0E07\u0E2A\u0E23\u0E20\u0E31\u0E0D\u0E0D\u0E30 (\u0E2B\u0E0D\u0E34\u0E07\u0E25\u0E49\u0E27\u0E19)", type: "\u0E17\u0E35\u0E21\u0E25\u0E30 5 \u0E04\u0E19", teamSize: 5, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: "comp-10", name: "\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E42\u0E15\u0E4A\u0E30\u0E2B\u0E21\u0E39\u0E48\u0E1A\u0E39\u0E0A\u0E32 \u0E2B\u0E21\u0E39\u0E48 7", type: "\u0E17\u0E35\u0E21\u0E25\u0E30 10 \u0E04\u0E19", teamSize: 10, levels: LEVELS_UNLIMITED, requiresSongs: false }
];
var DRAW_ELIGIBLE_COMPETITION_IDS = [
  "comp-1",
  "comp-2",
  "comp-3",
  "comp-4",
  "comp-8",
  "comp-9"
];
function isDrawEligibleCompetition(compId) {
  return DRAW_ELIGIBLE_COMPETITION_IDS.includes(String(compId || "").trim());
}
function isTwoRoundCompetition(compId) {
  return compId === "comp-3" || compId === "comp-4";
}
function isSameJudgePanelCompetition(compIdA, compIdB) {
  const a = String(compIdA || "").trim();
  const b = String(compIdB || "").trim();
  if (!a || !b) return false;
  return a === b || isTwoRoundCompetition(a) && isTwoRoundCompetition(b);
}
function normalizeJudgePanelCompetitionId(compId) {
  const clean = String(compId || "").trim();
  return clean === "comp-4" ? "comp-3" : clean;
}
function isChairmanJudgePosition(position) {
  const pos = String(position || "");
  return pos.includes("\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19") && !pos.includes("\u0E23\u0E2D\u0E07\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19");
}
function normalizeFinalistLimit(raw) {
  const n = Number(raw);
  if (n === 5 || n === 7 || n === 10) return n;
  return 10;
}
function normalizeDharmaChoice(raw) {
  const s = String(raw || "").trim().toUpperCase();
  if (s === "A" || s === "1" || s === "\u0E51" || s === "\u0E01") return "A";
  if (s === "B" || s === "2" || s === "\u0E52" || s === "\u0E02") return "B";
  if (s === "C" || s === "3" || s === "\u0E53" || s === "\u0E04") return "C";
  if (s === "D" || s === "4" || s === "\u0E54" || s === "\u0E07") return "D";
  return "";
}
function normalizeDharmaQuizConfig(raw) {
  const rawCount = Number(raw?.questionCount);
  const questionCount = Number.isFinite(rawCount) ? Math.min(100, Math.max(1, Math.floor(rawCount))) : 50;
  const defaultPts = Number((100 / questionCount).toFixed(2));
  const rawPts = Number(raw?.pointsPerQuestion);
  const pointsPerQuestion = Number.isFinite(rawPts) && rawPts > 0 ? Math.min(100, Number(rawPts.toFixed(2))) : defaultPts;
  const choiceStyle = raw?.choiceStyle === "num" ? "num" : "thai";
  const rawKey = Array.isArray(raw?.answerKey) ? raw.answerKey : [];
  const answerKey = Array.from(
    { length: questionCount },
    (_, idx) => normalizeDharmaChoice(rawKey[idx])
  );
  return {
    questionCount,
    pointsPerQuestion,
    choiceStyle,
    answerKey,
    updatedAt: typeof raw?.updatedAt === "string" ? raw.updatedAt : void 0,
    updatedBy: typeof raw?.updatedBy === "string" ? raw.updatedBy : void 0
  };
}
function gradeDharmaQuizAnswers(cfg, rawAnswers) {
  const answers = Array.from(
    { length: cfg.questionCount },
    (_, idx) => normalizeDharmaChoice(rawAnswers[idx])
  );
  let correctCount = 0;
  let answeredCount = 0;
  for (let i = 0; i < cfg.questionCount; i++) {
    const ans = answers[i];
    if (ans) answeredCount += 1;
    const key = cfg.answerKey[i] || "";
    if (ans && key && ans === key) {
      correctCount += 1;
    }
  }
  const score = Math.min(100, Number((correctCount * cfg.pointsPerQuestion).toFixed(2)));
  return { answers, correctCount, answeredCount, score };
}
function mergeSupportThreads(raw) {
  if (!Array.isArray(raw)) return [];
  const validSenderRoles = /* @__PURE__ */ new Set(["guest", "school", "judge", "manager", "registrar"]);
  const validMsgRoles = /* @__PURE__ */ new Set(["guest", "school", "judge", "manager", "registrar", "admin"]);
  const validTargetRoles = /* @__PURE__ */ new Set(["school", "judge", "manager", "registrar"]);
  const out = [];
  const seenIds = /* @__PURE__ */ new Set();
  for (const item of raw) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const id = String(item.id || "").trim().slice(0, 80);
    const ownerKey = String(item.ownerKey || "").trim().slice(0, 120);
    if (!id || !ownerKey || seenIds.has(id)) continue;
    seenIds.add(id);
    const rawSenderRole = String(item.senderRole || "guest").trim();
    const senderRole = validSenderRoles.has(rawSenderRole) ? rawSenderRole : "guest";
    const rawTargetRole = String(item.targetRole || "").trim();
    const targetRole = validTargetRoles.has(rawTargetRole) ? rawTargetRole : "";
    const kind = item.kind === "password_reset" ? "password_reset" : "general";
    const rawMsgs = Array.isArray(item.messages) ? item.messages : [];
    const messages = [];
    for (const m of rawMsgs.slice(-100)) {
      if (!m || typeof m !== "object" || Array.isArray(m)) continue;
      const mText = String(m.text || "").trim().slice(0, 600);
      if (!mText) continue;
      const mRoleRaw = String(m.senderRole || "guest").trim();
      const mRole = validMsgRoles.has(mRoleRaw) ? mRoleRaw : "guest";
      messages.push({
        id: String(m.id || import_crypto2.default.randomUUID()).trim().slice(0, 80),
        senderRole: mRole,
        senderName: String(m.senderName || "\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19").trim().slice(0, 120),
        text: mText,
        createdAt: typeof m.createdAt === "string" && m.createdAt ? m.createdAt : (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    if (messages.length === 0) continue;
    const createdAt = typeof item.createdAt === "string" && item.createdAt ? item.createdAt : messages[0].createdAt;
    const updatedAt = typeof item.updatedAt === "string" && item.updatedAt ? item.updatedAt : messages[messages.length - 1].createdAt;
    out.push({
      id,
      ownerKey,
      senderRole,
      senderName: String(item.senderName || "\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19").trim().slice(0, 120),
      senderMeta: String(item.senderMeta || "").trim().slice(0, 160),
      kind,
      targetRole,
      accountCode: String(item.accountCode || "").trim().slice(0, 80),
      contactPhone: String(item.contactPhone || "").trim().slice(0, 40),
      unreadByAdmin: Math.max(0, Math.floor(Number(item.unreadByAdmin || 0))),
      unreadByUser: Math.max(0, Math.floor(Number(item.unreadByUser || 0))),
      createdAt,
      updatedAt,
      messages
    });
  }
  out.sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
  return out.slice(0, 200);
}
function normalizeCompetitionOrdersMap(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  Object.entries(raw).forEach(([k, val]) => {
    if (!val || typeof val !== "object" || Array.isArray(val)) return;
    const compId = k.split("__")[0] || "";
    if (!isDrawEligibleCompetition(compId)) return;
    const rawOrder = Array.isArray(val.order) ? val.order : [];
    const seen = /* @__PURE__ */ new Set();
    const order = [];
    rawOrder.forEach((rid) => {
      const s = String(rid || "").trim();
      if (s && !seen.has(s)) {
        seen.add(s);
        order.push(s);
      }
    });
    if (order.length === 0) return;
    const drawCountNum = Number(val.drawCount);
    out[k] = {
      order,
      drawnAt: typeof val.drawnAt === "string" ? val.drawnAt : (/* @__PURE__ */ new Date()).toISOString(),
      drawnByJudgeId: String(val.drawnByJudgeId || ""),
      drawnByName: String(val.drawnByName || ""),
      drawCount: Number.isFinite(drawCountNum) && drawCountNum >= 1 ? Math.floor(drawCountNum) : 1,
      round: val.round === "final" ? "final" : "qualifying",
      onlyCheckedIn: Boolean(val.onlyCheckedIn)
    };
  });
  return out;
}
function getBangkokDateString(now = /* @__PURE__ */ new Date()) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Bangkok",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(now);
    const y = parts.find((p) => p.type === "year")?.value;
    const m = parts.find((p) => p.type === "month")?.value;
    const d = parts.find((p) => p.type === "day")?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
  }
  return new Date(now.getTime() + 7 * 60 * 60 * 1e3).toISOString().slice(0, 10);
}
function createDefaultVisitorStats() {
  const today = getBangkokDateString();
  return {
    totalVisits: 0,
    todayVisits: 0,
    todayDate: today,
    dailyCounts: {},
    updatedAt: ""
  };
}
function mergeVisitorStats(raw) {
  const def = createDefaultVisitorStats();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return def;
  }
  const obj = raw;
  const today = getBangkokDateString();
  const dailyCounts = {};
  if (obj.dailyCounts && typeof obj.dailyCounts === "object" && !Array.isArray(obj.dailyCounts)) {
    Object.entries(obj.dailyCounts).filter(([k]) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort(([a], [b]) => a.localeCompare(b)).slice(-60).forEach(([k, v]) => {
      const n = Number(v);
      if (Number.isFinite(n) && n >= 0) {
        dailyCounts[k] = Math.floor(n);
      }
    });
  }
  const rawTotal = Number(obj.totalVisits);
  const totalVisits = Number.isFinite(rawTotal) && rawTotal >= 0 ? Math.floor(rawTotal) : 0;
  const rawTodayDate = typeof obj.todayDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(obj.todayDate) ? obj.todayDate : today;
  const rawTodayVisits = Number(obj.todayVisits);
  const todayVisits = rawTodayDate === today ? Number.isFinite(rawTodayVisits) && rawTodayVisits >= 0 ? Math.floor(rawTodayVisits) : dailyCounts[today] || 0 : dailyCounts[today] || 0;
  return {
    totalVisits,
    todayVisits,
    todayDate: today,
    dailyCounts,
    updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : ""
  };
}
function mergeTrophyCheckIns(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  Object.entries(raw).forEach(([regId, val]) => {
    const cleanId = String(regId || "").trim();
    if (!cleanId || !val || typeof val !== "object" || Array.isArray(val)) return;
    const item = val;
    const status = item.status === "received" ? "received" : "registered";
    out[cleanId] = {
      status,
      checkedIn: item.checkedIn !== false,
      checkedInAt: typeof item.checkedInAt === "string" ? item.checkedInAt : void 0,
      receivedAt: typeof item.receivedAt === "string" ? item.receivedAt : void 0,
      updatedBy: typeof item.updatedBy === "string" ? item.updatedBy.slice(0, 120) : void 0,
      recipientName: typeof item.recipientName === "string" ? item.recipientName.slice(0, 120) : void 0,
      note: typeof item.note === "string" ? item.note.slice(0, 250) : void 0
    };
  });
  return out;
}
var COOKIE_NAME = "mb_app_session";
function getDefaultAppCriteria(compId) {
  switch (compId) {
    case "comp-1":
      return [
        { key: "dt1", label: "\u0E51) \u0E01\u0E32\u0E23\u0E1B\u0E23\u0E32\u0E01\u0E0F\u0E15\u0E31\u0E27\u0E41\u0E25\u0E30\u0E21\u0E32\u0E23\u0E22\u0E32\u0E17\u0E44\u0E17\u0E22", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "dt2", label: "\u0E52) \u0E01\u0E25\u0E48\u0E32\u0E27\u0E17\u0E31\u0E01\u0E17\u0E32\u0E22\u0E17\u0E35\u0E48\u0E1B\u0E23\u0E30\u0E0A\u0E38\u0E21 \u0E41\u0E25\u0E30\u0E2D\u0E32\u0E23\u0E31\u0E21\u0E20\u0E1A\u0E17", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "dt3", label: "\u0E53) \u0E40\u0E19\u0E37\u0E49\u0E2D\u0E2B\u0E32\u0E02\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E1A\u0E23\u0E23\u0E22\u0E32\u0E22\u0E21\u0E35\u0E04\u0E27\u0E32\u0E21\u0E15\u0E48\u0E2D\u0E40\u0E19\u0E37\u0E48\u0E2D\u0E07 \u0E21\u0E35\u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E04\u0E27\u0E32\u0E21\u0E40\u0E2B\u0E21\u0E32\u0E30\u0E2A\u0E21\u0E01\u0E25\u0E21\u0E01\u0E25\u0E37\u0E19", max: 30, maxLabel: "\u0E53\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "dt4", label: "\u0E54) \u0E01\u0E32\u0E23\u0E43\u0E0A\u0E49\u0E20\u0E32\u0E29\u0E32 \u0E16\u0E49\u0E2D\u0E22\u0E04\u0E33\u0E2A\u0E33\u0E40\u0E19\u0E35\u0E22\u0E07 \u0E41\u0E25\u0E30\u0E2D\u0E2D\u0E01\u0E40\u0E2A\u0E35\u0E22\u0E07\u0E2D\u0E31\u0E01\u0E02\u0E23\u0E30\u0E04\u0E27\u0E1A\u0E01\u0E25\u0E49\u0E33\u0E0A\u0E31\u0E14\u0E40\u0E08\u0E19", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "dt5", label: "\u0E55) \u0E1A\u0E38\u0E04\u0E25\u0E34\u0E01\u0E25\u0E31\u0E01\u0E29\u0E13\u0E30 \u0E01\u0E32\u0E23\u0E43\u0E0A\u0E49\u0E2A\u0E32\u0E22\u0E15\u0E32 \u0E41\u0E25\u0E30\u0E25\u0E35\u0E25\u0E32\u0E17\u0E48\u0E32\u0E17\u0E32\u0E07", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "dt6", label: "\u0E56) \u0E01\u0E32\u0E23\u0E01\u0E25\u0E48\u0E32\u0E27\u0E2A\u0E23\u0E38\u0E1B\u0E08\u0E1A", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "dt7", label: "\u0E57) \u0E01\u0E32\u0E23\u0E23\u0E31\u0E01\u0E29\u0E32\u0E40\u0E27\u0E25\u0E32", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" }
      ];
    case "comp-2":
      return [
        { key: "st1", label: "\u0E51) \u0E21\u0E32\u0E23\u0E22\u0E32\u0E17\u0E44\u0E17\u0E22 \u0E01\u0E25\u0E48\u0E32\u0E27\u0E17\u0E31\u0E01\u0E17\u0E32\u0E22\u0E17\u0E35\u0E48\u0E1B\u0E23\u0E30\u0E0A\u0E38\u0E21 \u0E41\u0E25\u0E30\u0E2D\u0E32\u0E23\u0E31\u0E21\u0E20\u0E1A\u0E17", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "st2", label: "\u0E52) \u0E40\u0E19\u0E37\u0E49\u0E2D\u0E2B\u0E32\u0E2A\u0E32\u0E23\u0E30\u0E40\u0E19\u0E49\u0E19\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21 \u0E08\u0E23\u0E34\u0E22\u0E18\u0E23\u0E23\u0E21 \u0E21\u0E35\u0E02\u0E49\u0E2D\u0E04\u0E34\u0E14 \u0E04\u0E15\u0E34\u0E40\u0E15\u0E37\u0E2D\u0E19\u0E43\u0E08", max: 30, maxLabel: "\u0E53\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "st3", label: "\u0E53) \u0E01\u0E32\u0E23\u0E43\u0E0A\u0E49\u0E20\u0E32\u0E29\u0E32\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E15\u0E32\u0E21\u0E2D\u0E31\u0E01\u0E02\u0E23\u0E30\u0E41\u0E25\u0E30\u0E04\u0E27\u0E32\u0E21\u0E15\u0E48\u0E2D\u0E40\u0E19\u0E37\u0E48\u0E2D\u0E07\u0E43\u0E19\u0E01\u0E32\u0E23\u0E40\u0E25\u0E48\u0E32", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "st4", label: "\u0E54) \u0E1A\u0E38\u0E04\u0E25\u0E34\u0E01\u0E20\u0E32\u0E1E \u0E19\u0E49\u0E33\u0E40\u0E2A\u0E35\u0E22\u0E07 \u0E41\u0E25\u0E30\u0E25\u0E35\u0E25\u0E32\u0E17\u0E48\u0E32\u0E17\u0E32\u0E07", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "st6", label: "\u0E56) \u0E04\u0E27\u0E32\u0E21\u0E04\u0E34\u0E14\u0E23\u0E34\u0E40\u0E23\u0E34\u0E48\u0E21\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E2A\u0E23\u0E23\u0E04\u0E4C \u0E01\u0E32\u0E23\u0E43\u0E0A\u0E49\u0E2A\u0E37\u0E48\u0E2D \u0E2D\u0E38\u0E1B\u0E01\u0E23\u0E13\u0E4C\u0E40\u0E2B\u0E21\u0E32\u0E30\u0E2A\u0E21", max: 15, maxLabel: "\u0E51\u0E55 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "st7", label: "\u0E57) \u0E43\u0E0A\u0E49\u0E40\u0E27\u0E25\u0E32\u0E15\u0E32\u0E21\u0E01\u0E33\u0E2B\u0E19\u0E14", max: 5, maxLabel: "\u0E55 \u0E04\u0E30\u0E41\u0E19\u0E19" }
      ];
    case "comp-3":
    case "comp-4":
      return [
        { key: "fs1", label: "\u0E51) \u0E19\u0E49\u0E33\u0E40\u0E2A\u0E35\u0E22\u0E07 \u0E04\u0E27\u0E32\u0E21\u0E44\u0E1E\u0E40\u0E23\u0E32\u0E30\u0E02\u0E2D\u0E07\u0E40\u0E2A\u0E35\u0E22\u0E07", max: 30, maxLabel: "30 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "fs2", label: "\u0E52) \u0E40\u0E17\u0E04\u0E19\u0E34\u0E04\u0E01\u0E32\u0E23\u0E02\u0E31\u0E1A\u0E23\u0E49\u0E2D\u0E07", max: 20, maxLabel: "20 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "fs3", label: "3) \u0E08\u0E31\u0E07\u0E2B\u0E27\u0E30 \u0E17\u0E33\u0E19\u0E2D\u0E07 \u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07", max: 25, maxLabel: "25 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "fs4", label: "4) \u0E2D\u0E31\u0E01\u0E02\u0E23\u0E30\u0E27\u0E34\u0E18\u0E35\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07", max: 15, maxLabel: "15 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "fs5", label: "5) \u0E1A\u0E38\u0E04\u0E25\u0E34\u0E01 \u0E25\u0E35\u0E25\u0E32 \u0E2D\u0E32\u0E23\u0E21\u0E13\u0E4C", max: 10, maxLabel: "10 \u0E04\u0E30\u0E41\u0E19\u0E19" }
      ];
    case "comp-5":
      return [
        { key: "ld1", label: "\u0E51) \u0E25\u0E31\u0E01\u0E29\u0E13\u0E30\u0E04\u0E27\u0E32\u0E21\u0E2A\u0E21\u0E1A\u0E39\u0E23\u0E13\u0E4C\u0E02\u0E2D\u0E07\u0E40\u0E2A\u0E49\u0E19 \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E41\u0E2A\u0E07\u0E40\u0E07\u0E32", max: 30, maxLabel: "30 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ld2", label: "\u0E52) \u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E20\u0E32\u0E1E / \u0E2D\u0E07\u0E04\u0E4C\u0E1B\u0E23\u0E30\u0E01\u0E2D\u0E1A", max: 20, maxLabel: "20 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ld3", label: "\u0E53) \u0E04\u0E27\u0E32\u0E21\u0E04\u0E34\u0E14\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E2A\u0E23\u0E23\u0E04\u0E4C", max: 20, maxLabel: "20 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ld4", label: "\u0E54) \u0E04\u0E27\u0E32\u0E21\u0E2A\u0E21\u0E1A\u0E39\u0E23\u0E13\u0E4C \u0E04\u0E27\u0E32\u0E21\u0E1B\u0E23\u0E30\u0E13\u0E35\u0E15\u0E02\u0E2D\u0E07\u0E0A\u0E34\u0E49\u0E19\u0E07\u0E32\u0E19", max: 20, maxLabel: "20 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ld5", label: "\u0E55) \u0E04\u0E27\u0E32\u0E21\u0E2A\u0E2D\u0E14\u0E04\u0E25\u0E49\u0E2D\u0E07\u0E01\u0E31\u0E1A\u0E2B\u0E31\u0E27\u0E02\u0E49\u0E2D\u0E17\u0E35\u0E48\u0E01\u0E33\u0E2B\u0E19\u0E14", max: 10, maxLabel: "10 \u0E04\u0E30\u0E41\u0E19\u0E19" }
      ];
    case "comp-6":
      return [
        { key: "es1", label: "1) \u0E41\u0E15\u0E48\u0E07\u0E44\u0E14\u0E49\u0E04\u0E23\u0E1A\u0E15\u0E32\u0E21\u0E01\u0E33\u0E2B\u0E19\u0E14", max: 15, maxLabel: "\u0E51\u0E55 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "es2", label: "2) \u0E2D\u0E49\u0E32\u0E07\u0E2A\u0E38\u0E20\u0E32\u0E29\u0E34\u0E15\u0E17\u0E35\u0E48\u0E40\u0E0A\u0E37\u0E48\u0E2D\u0E21\u0E44\u0E14\u0E49\u0E15\u0E32\u0E21\u0E01\u0E0E \u0E41\u0E25\u0E30\u0E1A\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E21\u0E32\u0E44\u0E14\u0E49\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "es3", label: "3) \u0E43\u0E0A\u0E49\u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23\u0E41\u0E1A\u0E1A\u0E01\u0E23\u0E30\u0E17\u0E23\u0E27\u0E07\u0E28\u0E36\u0E01\u0E29\u0E32\u0E18\u0E34\u0E01\u0E32\u0E23", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "es4", label: "4) \u0E2D\u0E18\u0E34\u0E1A\u0E32\u0E22\u0E04\u0E27\u0E32\u0E21\u0E2A\u0E21\u0E01\u0E31\u0E1A\u0E01\u0E23\u0E30\u0E17\u0E39\u0E49\u0E17\u0E35\u0E48\u0E15\u0E31\u0E49\u0E07\u0E44\u0E27\u0E49", max: 30, maxLabel: "\u0E53\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "es5", label: "5) \u0E43\u0E0A\u0E49\u0E15\u0E31\u0E27\u0E2A\u0E30\u0E01\u0E14\u0E01\u0E32\u0E23\u0E31\u0E19\u0E15\u0E4C\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 (\u0E40\u0E02\u0E35\u0E22\u0E19\u0E1C\u0E34\u0E14\u0E0B\u0E4D\u0E49\u0E32\u0E43\u0E2B\u0E49\u0E19\u0E31\u0E1A\u0E40\u0E1B\u0E47\u0E19 \u0E51 \u0E04\u0E4D\u0E32)", max: 15, maxLabel: "\u0E51\u0E55 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "es6", label: "6) \u0E2A\u0E30\u0E2D\u0E32\u0E14\u0E44\u0E21\u0E48\u0E40\u0E1B\u0E23\u0E2D\u0E30\u0E40\u0E1B\u0E37\u0E49\u0E2D\u0E19", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" }
      ];
    case "comp-7":
      return [];
    case "comp-8":
      return [
        { key: "co1", label: "1) \u0E21\u0E32\u0E23\u0E22\u0E32\u0E17\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E15\u0E32\u0E21\u0E2B\u0E25\u0E31\u0E01\u0E28\u0E32\u0E2A\u0E19\u0E1E\u0E34\u0E18\u0E35", max: 10, maxLabel: "\u0E08\u0E33\u0E19\u0E27\u0E19 \u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "co2", label: "2) \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E2D\u0E31\u0E01\u0E02\u0E23\u0E30", max: 20, maxLabel: "\u0E08\u0E33\u0E19\u0E27\u0E19 \u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "co3", label: "3) \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E08\u0E31\u0E07\u0E2B\u0E27\u0E30 \u0E41\u0E25\u0E30\u0E27\u0E23\u0E23\u0E04\u0E15\u0E2D\u0E19", max: 15, maxLabel: "\u0E08\u0E33\u0E19\u0E27\u0E19 \u0E51\u0E55 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "co4", label: "4) \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E17\u0E33\u0E19\u0E2D\u0E07 (\u0E18\u0E23\u0E23\u0E21\u0E27\u0E31\u0E15\u0E23)", max: 15, maxLabel: "\u0E08\u0E33\u0E19\u0E27\u0E19 \u0E51\u0E55 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "co5", label: "5) \u0E04\u0E27\u0E32\u0E21\u0E44\u0E1E\u0E40\u0E23\u0E32\u0E30\u0E02\u0E2D\u0E07\u0E19\u0E49\u0E33\u0E40\u0E2A\u0E35\u0E22\u0E07", max: 15, maxLabel: "\u0E08\u0E33\u0E19\u0E27\u0E19 \u0E51\u0E55 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "co6", label: "6) \u0E25\u0E33\u0E14\u0E31\u0E1A\u0E02\u0E31\u0E49\u0E19\u0E15\u0E2D\u0E19\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07", max: 15, maxLabel: "\u0E08\u0E33\u0E19\u0E27\u0E19 \u0E51\u0E55 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "co7", label: "7) \u0E04\u0E27\u0E32\u0E21\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E1E\u0E23\u0E35\u0E22\u0E07\u0E42\u0E14\u0E22\u0E23\u0E27\u0E21", max: 10, maxLabel: "\u0E08\u0E33\u0E19\u0E27\u0E19 \u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" }
      ];
    case "comp-9":
      return [
        { key: "ch1", label: "\u0E51) \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E2D\u0E31\u0E01\u0E02\u0E23\u0E30", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ch2", label: "\u0E52) \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E08\u0E31\u0E07\u0E2B\u0E27\u0E30", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ch3", label: "\u0E53) \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E17\u0E33\u0E19\u0E2D\u0E07", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ch4", label: "\u0E54) \u0E04\u0E27\u0E32\u0E21\u0E44\u0E1E\u0E40\u0E23\u0E32\u0E30\u0E02\u0E2D\u0E07\u0E19\u0E49\u0E33\u0E40\u0E2A\u0E35\u0E22\u0E07", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ch5", label: "\u0E55) \u0E21\u0E32\u0E23\u0E22\u0E32\u0E17\u0E41\u0E25\u0E30\u0E17\u0E48\u0E32\u0E17\u0E32\u0E07", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ch6", label: "\u0E56) \u0E04\u0E27\u0E32\u0E21\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E1E\u0E35\u0E22\u0E07\u0E42\u0E14\u0E22\u0E23\u0E27\u0E21", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" }
      ];
    case "comp-10":
      return [
        { key: "al1", label: "\u0E51) \u0E02\u0E31\u0E49\u0E19\u0E15\u0E2D\u0E19\u0E01\u0E23\u0E30\u0E1A\u0E27\u0E19\u0E01\u0E32\u0E23\u0E01\u0E32\u0E23\u0E17\u0E33\u0E07\u0E32\u0E19", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "al2", label: "\u0E52) \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E42\u0E15\u0E4A\u0E30\u0E2B\u0E21\u0E39\u0E48\u0E15\u0E32\u0E21\u0E0A\u0E19\u0E34\u0E14\u0E17\u0E35\u0E48\u0E01\u0E33\u0E2B\u0E19\u0E14 \u0E41\u0E25\u0E30\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E27\u0E32\u0E07\u0E42\u0E15\u0E4A\u0E30\u0E2B\u0E21\u0E39\u0E48\u0E1A\u0E39\u0E0A\u0E32 \u0E08\u0E30\u0E15\u0E49\u0E2D\u0E07\u0E1B\u0E23\u0E30\u0E01\u0E2D\u0E1A\u0E44\u0E1B\u0E14\u0E49\u0E27\u0E22 \u0E1E\u0E23\u0E30\u0E1E\u0E38\u0E17\u0E18\u0E23\u0E39\u0E1B\u0E41\u0E08\u0E01\u0E31\u0E19 \u0E1E\u0E32\u0E19\u0E1E\u0E38\u0E48\u0E21 \u0E14\u0E2D\u0E01\u0E44\u0E21\u0E49\u0E2A\u0E14 \u0E40\u0E0A\u0E34\u0E07\u0E40\u0E17\u0E35\u0E22\u0E19 \u0E01\u0E23\u0E30\u0E16\u0E32\u0E07\u0E18\u0E39\u0E1B", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "al3", label: "\u0E53) \u0E04\u0E27\u0E32\u0E21\u0E1B\u0E23\u0E30\u0E13\u0E35\u0E15 \u0E2A\u0E27\u0E22\u0E07\u0E32\u0E21 \u0E02\u0E2D\u0E07\u0E40\u0E04\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E1B\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E15\u0E01\u0E41\u0E15\u0E48\u0E07\u0E41\u0E25\u0E30\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E14\u0E2D\u0E01\u0E44\u0E21\u0E49\u0E2A\u0E14", max: 30, maxLabel: "\u0E53\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "al4", label: "\u0E54) \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E43\u0E19\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E42\u0E15\u0E4A\u0E30\u0E2B\u0E21\u0E39\u0E48\u0E1A\u0E39\u0E0A\u0E32\u0E15\u0E32\u0E21\u0E41\u0E1A\u0E1A\u0E18\u0E23\u0E23\u0E21\u0E40\u0E19\u0E35\u0E22\u0E21\u0E1E\u0E34\u0E18\u0E35\u0E01\u0E32\u0E23", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "al5", label: "\u0E55) \u0E04\u0E27\u0E32\u0E21\u0E04\u0E34\u0E14\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E2A\u0E23\u0E23\u0E04\u0E4C", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "al6", label: "\u0E56) \u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08\u0E17\u0E31\u0E19\u0E40\u0E27\u0E25\u0E32", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "al7", label: "\u0E57) \u0E04\u0E27\u0E32\u0E21\u0E2A\u0E30\u0E2D\u0E32\u0E14\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" }
      ];
    default:
      return [];
  }
}
function buildInitialSchedules() {
  const map = {};
  APP_COMPETITIONS.forEach((comp, idx) => {
    comp.levels.forEach((lvl, lIdx) => {
      const startHour = 8 + idx % 4;
      const startMin = lIdx === 1 ? "30" : "00";
      const endHour = startHour + 1;
      map[`${comp.id}__${lvl}`] = {
        venue: `${EVENT_VENUE_TH} \u2014 \u0E2B\u0E49\u0E2D\u0E07\u0E17\u0E35\u0E48 ${idx + 1}.${lIdx + 1}`,
        dateLabel: EVENT_DATE_TH,
        timeRange: `${String(startHour).padStart(2, "0")}.${startMin} - ${String(endHour).padStart(2, "0")}.${startMin} \u0E19.`,
        notes: "\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19\u0E15\u0E31\u0E27\u0E01\u0E48\u0E2D\u0E19\u0E40\u0E27\u0E25\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 20 \u0E19\u0E32\u0E17\u0E35"
      };
    });
  });
  return map;
}
function hashSecret(secret) {
  const salt = import_crypto2.default.randomBytes(16).toString("hex");
  const hash = import_crypto2.default.scryptSync(secret, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
function verifySecret(secret, storedHash) {
  const parts = String(storedHash || "").split(":");
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const derived = import_crypto2.default.scryptSync(secret, salt, 64);
    const original = Buffer.from(originalHex, "hex");
    return derived.length === original.length && import_crypto2.default.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}
function generateJudgeQrToken() {
  return import_crypto2.default.randomBytes(18).toString("base64url");
}
function normalizePinDigits(raw) {
  return String(raw || "").trim().replace(/[๐-๙]/g, (ch) => String("\u0E50\u0E51\u0E52\u0E53\u0E54\u0E55\u0E56\u0E57\u0E58\u0E59".indexOf(ch)));
}
function derivePinFromPhoneLast6(rawPhone) {
  const digits = normalizePinDigits(rawPhone).replace(/\D/g, "");
  return digits.length >= 6 ? digits.slice(-6) : "";
}
function extractJudgeQrTokenInput(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return null;
  let candidate = "";
  if (trimmed.toUpperCase().startsWith("MAKHA70:JDG:")) {
    candidate = trimmed.slice("MAKHA70:JDG:".length).trim();
  } else if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      candidate = String(parsed.searchParams.get("judgeQr") || parsed.searchParams.get("jqr") || "").trim();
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
function detectImageExtension(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 137 && buf[1] === 80 && buf[2] === 78 && buf[3] === 71) {
    return "png";
  }
  if (buf[0] === 255 && buf[1] === 216 && buf[2] === 255) {
    return "jpg";
  }
  const hdr = buf.subarray(0, 6).toString("ascii");
  if (hdr === "GIF87a" || hdr === "GIF89a") {
    return "gif";
  }
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return "webp";
  }
  return null;
}
function detectDocumentFileType(buf) {
  if (buf.length >= 5 && buf.subarray(0, Math.min(buf.length, 16)).includes("%PDF-")) {
    return { ext: "pdf", mime: "application/pdf" };
  }
  const imgExt = detectImageExtension(buf);
  if (!imgExt) return null;
  const mimeMap = {
    png: "image/png",
    jpg: "image/jpeg",
    gif: "image/gif",
    webp: "image/webp"
  };
  return { ext: imgExt, mime: mimeMap[imgExt] };
}
function detectVideoFileType(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 26 && buf[1] === 69 && buf[2] === 223 && buf[3] === 163) {
    return { ext: "webm", mime: "video/webm" };
  }
  if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buf.subarray(8, 12).toString("ascii").toLowerCase();
    if (brand === "qt  ") {
      return { ext: "mov", mime: "video/quicktime" };
    }
    return { ext: "mp4", mime: "video/mp4" };
  }
  return null;
}
function sanitizeAnnouncementMediaUrl(rawUrl, mediaType) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return "";
  if (/["'<>`\\]/.test(trimmed) || /^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return "";
  }
  if (mediaType === "image") {
    const localImg = trimmed.match(/^\/?(uploads\/announcements\/[a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp))$/i);
    if (localImg) return `/${localImg[1]}`;
  } else {
    const localVid = trimmed.match(/^\/?(uploads\/announcements\/[a-zA-Z0-9_-]+\.(mp4|webm|mov|m4v))$/i);
    if (localVid) return `/${localVid[1]}`;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return "";
    }
    return parsed.toString();
  } catch {
    return "";
  }
}
function getDefaultDocuments() {
  return {
    suthibat: {
      key: "suthibat",
      title: "\u0E2A\u0E39\u0E08\u0E34\u0E1A\u0E31\u0E15\u0E23",
      fileUrl: "",
      fileName: "",
      mimeType: "",
      fileSize: 0,
      updatedAt: "",
      visible: true,
      downloadCount: 0,
      previewCount: 0
    },
    sitemap: {
      key: "sitemap",
      title: "\u0E41\u0E1C\u0E19\u0E1C\u0E31\u0E07\u0E08\u0E31\u0E14\u0E07\u0E32\u0E19",
      fileUrl: "",
      fileName: "",
      mimeType: "",
      fileSize: 0,
      updatedAt: "",
      visible: true,
      downloadCount: 0,
      previewCount: 0
    },
    schedule: {
      key: "schedule",
      title: "\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E01\u0E32\u0E23",
      fileUrl: "",
      fileName: "",
      mimeType: "",
      fileSize: 0,
      updatedAt: "",
      visible: true,
      downloadCount: 0,
      previewCount: 0
    },
    orders: {
      key: "orders",
      title: "\u0E04\u0E33\u0E2A\u0E31\u0E48\u0E07",
      fileUrl: "",
      fileName: "",
      mimeType: "",
      fileSize: 0,
      updatedAt: "",
      visible: true,
      downloadCount: 0,
      previewCount: 0
    },
    invitation: {
      key: "invitation",
      title: "\u0E2B\u0E19\u0E31\u0E07\u0E2A\u0E37\u0E2D\u0E40\u0E0A\u0E34\u0E0D",
      fileUrl: "",
      fileName: "",
      mimeType: "",
      fileSize: 0,
      updatedAt: "",
      visible: true,
      downloadCount: 0,
      previewCount: 0
    },
    manual: {
      key: "manual",
      title: "\u0E04\u0E39\u0E48\u0E21\u0E37\u0E2D\u0E01\u0E32\u0E23\u0E43\u0E0A\u0E49\u0E23\u0E30\u0E1A\u0E1A",
      fileUrl: "",
      fileName: "",
      mimeType: "",
      fileSize: 0,
      updatedAt: "",
      visible: true,
      downloadCount: 0,
      previewCount: 0
    }
  };
}
function mergeDocumentsMap(rawDocs) {
  const defaults = getDefaultDocuments();
  if (!rawDocs || typeof rawDocs !== "object" || Array.isArray(rawDocs)) {
    return defaults;
  }
  const src = rawDocs;
  for (const k of DOCUMENT_KEYS) {
    const item = src[k];
    if (item && typeof item === "object") {
      const fileUrl = typeof item.fileUrl === "string" ? item.fileUrl.trim() : "";
      defaults[k] = {
        key: k,
        title: defaults[k].title,
        fileUrl,
        fileName: typeof item.fileName === "string" ? item.fileName.trim() : "",
        mimeType: typeof item.mimeType === "string" ? item.mimeType.trim() : "",
        fileSize: Number.isFinite(Number(item.fileSize)) ? Math.max(0, Number(item.fileSize)) : 0,
        updatedAt: typeof item.updatedAt === "string" ? item.updatedAt.trim() : "",
        visible: typeof item.visible === "boolean" ? item.visible : true,
        downloadCount: Number.isFinite(Number(item.downloadCount)) ? Math.max(0, Math.floor(Number(item.downloadCount))) : 0,
        previewCount: Number.isFinite(Number(item.previewCount)) ? Math.max(0, Math.floor(Number(item.previewCount))) : 0
      };
    }
  }
  return defaults;
}
var DEFAULT_NEWS_TICKER_TEXT = "\u0E02\u0E2D\u0E40\u0E0A\u0E34\u0E0D\u0E0A\u0E27\u0E19\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E43\u0E19\u0E40\u0E02\u0E15\u0E2D\u0E33\u0E40\u0E20\u0E2D\u0E28\u0E35\u0E02\u0E23\u0E20\u0E39\u0E21\u0E34 \u0E2A\u0E48\u0E07\u0E19\u0E31\u0E01\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E17\u0E31\u0E01\u0E29\u0E30\u0E17\u0E32\u0E07\u0E1E\u0E23\u0E30\u0E1E\u0E38\u0E17\u0E18\u0E28\u0E32\u0E2A\u0E19\u0E32 \u0E40\u0E19\u0E37\u0E48\u0E2D\u0E07\u0E43\u0E19\u0E40\u0E17\u0E28\u0E01\u0E32\u0E25\u0E27\u0E31\u0E19\u0E21\u0E32\u0E06\u0E1A\u0E39\u0E0A\u0E32 \u0E04\u0E23\u0E31\u0E49\u0E07\u0E17\u0E35\u0E48 14 \u0E1B\u0E23\u0E30\u0E08\u0E33\u0E1B\u0E35 2570 \u0E13 \u0E27\u0E31\u0E14\u0E08\u0E2D\u0E21\u0E1E\u0E23\u0E30 \u2022 \u0E15\u0E34\u0E14\u0E15\u0E32\u0E21\u0E15\u0E32\u0E23\u0E32\u0E07\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 \u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23 \u0E41\u0E25\u0E30\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E1C\u0E25\u0E04\u0E30\u0E41\u0E19\u0E19\u0E44\u0E14\u0E49\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E30\u0E1A\u0E1A\u0E19\u0E35\u0E49";
function getDefaultNewsTicker() {
  return {
    enabled: true,
    text: DEFAULT_NEWS_TICKER_TEXT
  };
}
function mergeNewsTicker(raw) {
  const def = getDefaultNewsTicker();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return def;
  }
  const obj = raw;
  const enabled = typeof obj.enabled === "boolean" ? obj.enabled : def.enabled;
  const rawText = typeof obj.text === "string" ? obj.text.replace(/\s+/g, " ").trim() : def.text;
  return {
    enabled,
    text: rawText.slice(0, 800)
  };
}
function getDefaultAnnouncementBoard() {
  return {
    enabled: true,
    items: []
  };
}
function mergeAnnouncementBoard(raw) {
  const def = getDefaultAnnouncementBoard();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return def;
  }
  const obj = raw;
  const enabled = typeof obj.enabled === "boolean" ? obj.enabled : def.enabled;
  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const items = [];
  for (const rawItem of rawItems.slice(0, 30)) {
    if (!rawItem || typeof rawItem !== "object") continue;
    const itemObj = rawItem;
    const mediaType = itemObj.mediaType === "video" ? "video" : "image";
    const mediaUrl = sanitizeAnnouncementMediaUrl(itemObj.mediaUrl, mediaType);
    if (!mediaUrl) continue;
    const id = String(itemObj.id || "").trim() || `ann_${import_crypto2.default.randomBytes(6).toString("hex")}`;
    const title = String(itemObj.title || "").trim().slice(0, 180) || "\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E1B\u0E23\u0E30\u0E0A\u0E32\u0E2A\u0E31\u0E21\u0E1E\u0E31\u0E19\u0E18\u0E4C";
    const description = String(itemObj.description || "").trim().slice(0, 600);
    const visible = typeof itemObj.visible === "boolean" ? itemObj.visible : true;
    const createdAt = String(itemObj.createdAt || "").trim() || (/* @__PURE__ */ new Date()).toISOString();
    items.push({ id, title, description, mediaType, mediaUrl, visible, createdAt });
  }
  return { enabled, items };
}
function getDefaultCertNumberConfig() {
  return {
    prefix: "\u0E08\u0E2D.0010.\u0E21\u0E06",
    year: "2570",
    digits: 3,
    codes: {
      student: "\u0E1C\u0E02",
      coach: "\u0E04\u0E1D",
      director: "\u0E1C\u0E2D",
      school: "\u0E23\u0E23",
      judge: "\u0E01\u0E15",
      organizer: "\u0E01\u0E08"
    },
    startSeq: {
      student: 1,
      coach: 1,
      director: 1,
      school: 1,
      judge: 1,
      organizer: 1
    },
    overrides: {}
  };
}
function mergeCertNumberConfig(raw) {
  const def = getDefaultCertNumberConfig();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return def;
  }
  const obj = raw;
  const cleanStr = (v, fallback, maxLen) => {
    if (typeof v !== "string") return fallback;
    const trimmed = v.replace(/\s+/g, " ").trim();
    return (trimmed || fallback).slice(0, maxLen);
  };
  const prefix = typeof obj.prefix === "string" ? obj.prefix.replace(/\s+/g, " ").trim().slice(0, 60) || def.prefix : def.prefix;
  const year = typeof obj.year === "string" ? obj.year.replace(/\s+/g, "").trim().slice(0, 12) || def.year : def.year;
  const rawDigits = Number(obj.digits);
  const digits = Number.isFinite(rawDigits) ? Math.min(6, Math.max(2, Math.floor(rawDigits))) : def.digits;
  const rawCodes = obj.codes && typeof obj.codes === "object" && !Array.isArray(obj.codes) ? obj.codes : {};
  const rawStart = obj.startSeq && typeof obj.startSeq === "object" && !Array.isArray(obj.startSeq) ? obj.startSeq : {};
  const cleanStart = (v, fallback) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 1 ? Math.min(999999, Math.floor(n)) : fallback;
  };
  const overrides = {};
  if (obj.overrides && typeof obj.overrides === "object" && !Array.isArray(obj.overrides)) {
    Object.entries(obj.overrides).forEach(([k, v]) => {
      const key = String(k || "").trim().slice(0, 120);
      const val = typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 100) : "";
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
      organizer: cleanStr(rawCodes.organizer, def.codes.organizer, 20)
    },
    startSeq: {
      student: cleanStart(rawStart.student, def.startSeq.student),
      coach: cleanStart(rawStart.coach, def.startSeq.coach),
      director: cleanStart(rawStart.director, def.startSeq.director),
      school: cleanStart(rawStart.school, def.startSeq.school),
      judge: cleanStart(rawStart.judge, def.startSeq.judge),
      organizer: cleanStart(rawStart.organizer, def.startSeq.organizer)
    },
    overrides
  };
}
function createInitialAppStore() {
  const defaultHash = hashSecret("1234");
  const adminDefaultHash = hashSecret(process.env.ADMIN_PASSCODE || "admin258456");
  const criteriaMap = {};
  APP_COMPETITIONS.forEach((c) => {
    criteriaMap[c.id] = getDefaultAppCriteria(c.id);
  });
  return {
    adminCredentials: {
      username: "admin",
      passwordHash: adminDefaultHash,
      displayName: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A"
    },
    registrationOpen: true,
    newsTicker: getDefaultNewsTicker(),
    announcementBoard: getDefaultAnnouncementBoard(),
    certNumberConfig: getDefaultCertNumberConfig(),
    menuPermissions: {
      "student-card": true,
      "coach-card": true,
      "judge-card": true,
      "judge-cert": true,
      "school-cert": true,
      "school-results": true,
      results: true
    },
    backgrounds: {
      bannerBgUrl: "",
      cardLogoUrl: "",
      studentCardBgUrl: "",
      coachCardBgUrl: "",
      judgeCardBgUrl: "",
      organizerCardBgUrl: "",
      certBgUrl: ""
    },
    documents: getDefaultDocuments(),
    organizingCommittee: [],
    schools: [
      {
        id: "sch-10112201",
        schoolCode: "10112201",
        passwordHash: defaultHash,
        name: "\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E2A\u0E38\u0E23\u0E34\u0E19\u0E17\u0E23\u0E4C\u0E18\u0E23\u0E23\u0E21\u0E27\u0E34\u0E17\u0E22\u0E32\u0E04\u0E21",
        director: "\u0E19\u0E32\u0E22\u0E2A\u0E21\u0E0A\u0E32\u0E22 \u0E43\u0E08\u0E14\u0E35\u0E21\u0E35\u0E18\u0E23\u0E23\u0E21",
        phone: "044-511-234",
        subdistrict: "\u0E43\u0E19\u0E40\u0E21\u0E37\u0E2D\u0E07",
        district: "\u0E40\u0E21\u0E37\u0E2D\u0E07\u0E2A\u0E38\u0E23\u0E34\u0E19\u0E17\u0E23\u0E4C",
        province: "\u0E2A\u0E38\u0E23\u0E34\u0E19\u0E17\u0E23\u0E4C",
        postalCode: "32000"
      },
      {
        id: "sch-10112202",
        schoolCode: "10112202",
        passwordHash: defaultHash,
        name: "\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E28\u0E23\u0E35\u0E13\u0E23\u0E07\u0E04\u0E4C\u0E1E\u0E38\u0E17\u0E18\u0E2D\u0E38\u0E1B\u0E16\u0E31\u0E21\u0E20\u0E4C",
        director: "\u0E19\u0E32\u0E07\u0E2A\u0E32\u0E27\u0E27\u0E34\u0E20\u0E32\u0E14\u0E32 \u0E23\u0E31\u0E01\u0E2A\u0E07\u0E1A",
        phone: "044-512-890",
        subdistrict: "\u0E23\u0E30\u0E41\u0E07\u0E07",
        district: "\u0E28\u0E35\u0E02\u0E23\u0E20\u0E39\u0E21\u0E34",
        province: "\u0E2A\u0E38\u0E23\u0E34\u0E19\u0E17\u0E23\u0E4C",
        postalCode: "32110"
      },
      {
        id: "sch-10112203",
        schoolCode: "10112203",
        passwordHash: defaultHash,
        name: "\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E1B\u0E23\u0E32\u0E2A\u0E32\u0E17\u0E1B\u0E31\u0E0D\u0E0D\u0E32\u0E04\u0E38\u0E13",
        director: "\u0E19\u0E32\u0E22\u0E40\u0E01\u0E23\u0E35\u0E22\u0E07\u0E44\u0E01\u0E23 \u0E1A\u0E38\u0E0D\u0E0D\u0E32\u0E23\u0E31\u0E01\u0E29\u0E4C",
        phone: "044-513-456",
        subdistrict: "\u0E01\u0E31\u0E07\u0E41\u0E2D\u0E19",
        district: "\u0E1B\u0E23\u0E32\u0E2A\u0E32\u0E17",
        province: "\u0E2A\u0E38\u0E23\u0E34\u0E19\u0E17\u0E23\u0E4C",
        postalCode: "32140"
      }
    ],
    judges: [
      {
        id: "jdg-1",
        username: "judge1",
        passwordHash: defaultHash,
        name: "\u0E1E\u0E23\u0E30\u0E21\u0E2B\u0E32\u0E2A\u0E21\u0E1B\u0E2D\u0E07 \u0E1B\u0E31\u0E0D\u0E0D\u0E32\u0E18\u0E42\u0E23",
        position: "\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19",
        competitionId: "comp-1",
        level: "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)",
        photoUrl: "",
        qrToken: generateJudgeQrToken(),
        pinHash: defaultHash
      },
      {
        id: "jdg-2",
        username: "judge2",
        passwordHash: defaultHash,
        name: "\u0E14\u0E23.\u0E01\u0E31\u0E0D\u0E0D\u0E32\u0E13\u0E35 \u0E2A\u0E38\u0E19\u0E17\u0E23\u0E18\u0E23\u0E23\u0E21",
        position: "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19",
        competitionId: "comp-1",
        level: "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)",
        photoUrl: "",
        qrToken: generateJudgeQrToken(),
        pinHash: defaultHash
      },
      {
        id: "jdg-3",
        username: "judge3",
        passwordHash: defaultHash,
        name: "\u0E2D\u0E32\u0E08\u0E32\u0E23\u0E22\u0E4C\u0E18\u0E19\u0E27\u0E31\u0E12\u0E19\u0E4C \u0E28\u0E23\u0E35\u0E2A\u0E27\u0E31\u0E2A\u0E14\u0E34\u0E4C",
        position: "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19",
        competitionId: "comp-1",
        level: "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)",
        photoUrl: "",
        qrToken: generateJudgeQrToken(),
        pinHash: defaultHash
      },
      {
        id: "jdg-4",
        username: "judge4",
        passwordHash: defaultHash,
        name: "\u0E19\u0E32\u0E07\u0E2A\u0E32\u0E27\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E0A\u0E19\u0E01 \u0E27\u0E23\u0E23\u0E13\u0E28\u0E34\u0E25\u0E1B\u0E4C",
        position: "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19",
        competitionId: "comp-1",
        level: "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)",
        photoUrl: "",
        qrToken: generateJudgeQrToken(),
        pinHash: defaultHash
      },
      {
        id: "jdg-5",
        username: "judge5",
        passwordHash: defaultHash,
        name: "\u0E04\u0E23\u0E39\u0E2A\u0E38\u0E23\u0E28\u0E31\u0E01\u0E14\u0E34\u0E4C \u0E40\u0E2A\u0E35\u0E22\u0E07\u0E44\u0E1E\u0E40\u0E23\u0E32\u0E30",
        position: "\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19",
        competitionId: "comp-3",
        level: "\u0E21\u0E31\u0E18\u0E22\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E15\u0E49\u0E19 (\u0E21.1-\u0E21.3)",
        photoUrl: "",
        qrToken: generateJudgeQrToken(),
        pinHash: defaultHash
      }
    ],
    schedules: buildInitialSchedules(),
    registrations: [
      {
        id: "reg-1",
        schoolId: "sch-10112201",
        competitionId: "comp-1",
        level: "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)",
        students: [{ name: "\u0E14.\u0E0A.\u0E1B\u0E27\u0E23\u0E34\u0E28\u0E23\u0E4C \u0E40\u0E08\u0E23\u0E34\u0E0D\u0E2A\u0E38\u0E02", photoUrl: "" }],
        coaches: [{ name: "\u0E19\u0E32\u0E22\u0E2D\u0E14\u0E34\u0E28\u0E23 \u0E21\u0E35\u0E40\u0E21\u0E15\u0E15\u0E32", photoUrl: "" }],
        qualifyingSong: "",
        finalSong: ""
      },
      {
        id: "reg-2",
        schoolId: "sch-10112202",
        competitionId: "comp-1",
        level: "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)",
        students: [{ name: "\u0E14.\u0E0D.\u0E13\u0E31\u0E10\u0E19\u0E34\u0E0A\u0E32 \u0E07\u0E32\u0E21\u0E2A\u0E07\u0E48\u0E32", photoUrl: "" }],
        coaches: [{ name: "\u0E19\u0E32\u0E07\u0E19\u0E20\u0E32\u0E20\u0E23\u0E13\u0E4C \u0E2A\u0E2D\u0E19\u0E14\u0E35", photoUrl: "" }],
        qualifyingSong: "",
        finalSong: ""
      },
      {
        id: "reg-3",
        schoolId: "sch-10112203",
        competitionId: "comp-1",
        level: "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)",
        students: [{ name: "\u0E14.\u0E0A.\u0E01\u0E34\u0E15\u0E15\u0E34\u0E20\u0E1E \u0E1E\u0E31\u0E12\u0E19\u0E18\u0E23\u0E23\u0E21", photoUrl: "" }],
        coaches: [{ name: "\u0E19\u0E32\u0E22\u0E27\u0E31\u0E12\u0E19\u0E32 \u0E41\u0E2A\u0E07\u0E18\u0E23\u0E23\u0E21", photoUrl: "" }],
        qualifyingSong: "",
        finalSong: ""
      },
      {
        id: "reg-4",
        schoolId: "sch-10112201",
        competitionId: "comp-3",
        level: "\u0E21\u0E31\u0E18\u0E22\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E15\u0E49\u0E19 (\u0E21.1-\u0E21.3)",
        students: [{ name: "\u0E14.\u0E0A.\u0E18\u0E35\u0E23\u0E20\u0E31\u0E17\u0E23 \u0E02\u0E31\u0E1A\u0E02\u0E32\u0E19", photoUrl: "" }],
        coaches: [{ name: "\u0E04\u0E23\u0E39\u0E2A\u0E38\u0E40\u0E21\u0E18 \u0E14\u0E19\u0E15\u0E23\u0E35\u0E44\u0E17\u0E22", photoUrl: "" }],
        qualifyingSong: "\u0E27\u0E2D\u0E19\u0E25\u0E21\u0E1D\u0E32\u0E01\u0E02\u0E48\u0E32\u0E27 (\u0E40\u0E1E\u0E25\u0E07\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21)",
        finalSong: "\u0E08\u0E14\u0E2B\u0E21\u0E32\u0E22\u0E08\u0E32\u0E01\u0E41\u0E19\u0E27\u0E2B\u0E19\u0E49\u0E32 / \u0E19\u0E49\u0E33\u0E15\u0E32\u0E41\u0E21\u0E48"
      },
      {
        id: "reg-5",
        schoolId: "sch-10112201",
        competitionId: "comp-7",
        level: "\u0E21\u0E31\u0E18\u0E22\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E21.4-\u0E21.6)",
        students: [
          { name: "\u0E19\u0E32\u0E22\u0E20\u0E39\u0E21\u0E34\u0E1E\u0E31\u0E12\u0E19\u0E4C \u0E43\u0E1D\u0E48\u0E23\u0E39\u0E49", photoUrl: "" },
          { name: "\u0E19\u0E32\u0E07\u0E2A\u0E32\u0E27\u0E2D\u0E32\u0E23\u0E22\u0E32 \u0E1B\u0E31\u0E0D\u0E0D\u0E32\u0E14\u0E35", photoUrl: "" }
        ],
        coaches: [{ name: "\u0E19\u0E32\u0E07\u0E2A\u0E21\u0E24\u0E14\u0E35 \u0E27\u0E34\u0E0A\u0E32\u0E01\u0E32\u0E23", photoUrl: "" }],
        qualifyingSong: "",
        finalSong: ""
      },
      {
        id: "reg-6",
        schoolId: "sch-10112202",
        competitionId: "comp-10",
        level: "\u0E44\u0E21\u0E48\u0E08\u0E33\u0E01\u0E31\u0E14\u0E23\u0E30\u0E14\u0E31\u0E1A",
        students: Array.from({ length: 10 }, (_, i) => ({
          name: `\u0E19\u0E31\u0E01\u0E40\u0E23\u0E35\u0E22\u0E19\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01\u0E42\u0E15\u0E4A\u0E30\u0E2B\u0E21\u0E39\u0E48\u0E17\u0E35\u0E48 ${i + 1}`,
          photoUrl: ""
        })),
        coaches: [
          { name: "\u0E19\u0E32\u0E22\u0E1B\u0E23\u0E30\u0E40\u0E2A\u0E23\u0E34\u0E10 \u0E28\u0E34\u0E25\u0E1B\u0E4C\u0E44\u0E17\u0E22", photoUrl: "" },
          { name: "\u0E19\u0E32\u0E07\u0E2A\u0E32\u0E27\u0E14\u0E27\u0E07\u0E43\u0E08 \u0E1E\u0E38\u0E17\u0E18\u0E28\u0E34\u0E25\u0E1B\u0E4C", photoUrl: "" }
        ],
        qualifyingSong: "",
        finalSong: ""
      }
    ],
    scores: {
      "reg-1": { "jdg-1": 92, "jdg-2": 90, "jdg-3": 89, "jdg-4": 93 },
      "reg-2": { "jdg-1": 95, "jdg-2": 94, "jdg-3": 96, "jdg-4": 95 }
    },
    scoreCriteriaDetails: {},
    roundScores: {},
    roundScoreCriteriaDetails: {},
    checkIns: {},
    trophyCheckIns: {},
    visitorStats: createDefaultVisitorStats(),
    evalMeta: {
      "comp-1__\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)": { status: "completed", approved: true },
      "comp-3__\u0E21\u0E31\u0E18\u0E22\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E15\u0E49\u0E19 (\u0E21.1-\u0E21.3)": { status: "judging", approved: false }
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
    registrars: []
  };
}
function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  cookieHeader.split(";").forEach((part) => {
    const idx = part.indexOf("=");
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
function createAppStoreRouter(options) {
  const { dataDir, uploadsDir, sessionSecret } = options;
  const storeDir = import_path2.default.resolve(dataDir, "store");
  import_fs2.default.mkdirSync(storeDir, { recursive: true });
  import_fs2.default.mkdirSync(uploadsDir, { recursive: true });
  for (const cat of UPLOAD_CATEGORIES) {
    import_fs2.default.mkdirSync(import_path2.default.resolve(uploadsDir, cat), { recursive: true });
  }
  const storeFiles = {
    system: import_path2.default.resolve(storeDir, "system.json"),
    schools: import_path2.default.resolve(storeDir, "schools.json"),
    judges: import_path2.default.resolve(storeDir, "judges.json"),
    managers: import_path2.default.resolve(storeDir, "managers.json"),
    registrars: import_path2.default.resolve(storeDir, "registrars.json"),
    schedules: import_path2.default.resolve(storeDir, "schedules.json"),
    registrations: import_path2.default.resolve(storeDir, "registrations.json"),
    scores: import_path2.default.resolve(storeDir, "scores.json"),
    criteria: import_path2.default.resolve(storeDir, "criteria.json")
  };
  const backendDriver = createStoreBackendDriver({
    dataDir,
    storeDir,
    legacyJsonFiles: storeFiles
  });
  const APP_PUBLIC_BOOTSTRAP_CACHE_TTL_MS = 8e3;
  let appPublicBootstrapCache = null;
  function invalidateAppPublicBootstrapCache() {
    appPublicBootstrapCache = null;
  }
  function buildSystemDomainPayload(state) {
    return {
      adminCredentials: state.adminCredentials,
      registrationOpen: state.registrationOpen,
      newsTicker: state.newsTicker,
      announcementBoard: state.announcementBoard,
      certNumberConfig: state.certNumberConfig,
      menuPermissions: state.menuPermissions,
      backgrounds: state.backgrounds,
      documents: state.documents,
      organizingCommittee: Array.isArray(state.organizingCommittee) ? state.organizingCommittee : [],
      visitorStats: state.visitorStats,
      supportThreads: state.supportThreads
    };
  }
  let visitorStatsSaveTimer = null;
  function flushVisitorStatsSave() {
    if (visitorStatsSaveTimer) {
      clearTimeout(visitorStatsSaveTimer);
      visitorStatsSaveTimer = null;
    }
    try {
      backendDriver.saveDomains({ system: buildSystemDomainPayload(appState) });
    } catch {
    }
  }
  function scheduleVisitorStatsSave() {
    if (visitorStatsSaveTimer) return;
    visitorStatsSaveTimer = setTimeout(() => {
      visitorStatsSaveTimer = null;
      try {
        backendDriver.saveDomains({ system: buildSystemDomainPayload(appState) });
      } catch {
      }
    }, 15e3);
    if (typeof visitorStatsSaveTimer.unref === "function") {
      visitorStatsSaveTimer.unref();
    }
  }
  function saveStore(state) {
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
      scores: {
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
        competitionOrders: state.competitionOrders
      },
      criteria: state.customCriteriaByComp
    });
    invalidateAppPublicBootstrapCache();
  }
  function loadStore() {
    if (!backendDriver.hasInitialized()) {
      const initial = createInitialAppStore();
      saveStore(initial);
      return initial;
    }
    const defaults = createInitialAppStore();
    const sys = backendDriver.loadDomain("system", {});
    const schools = backendDriver.loadDomain("schools", defaults.schools);
    const judges = backendDriver.loadDomain("judges", defaults.judges);
    const managers = backendDriver.loadDomain("managers", defaults.managers);
    const registrars = backendDriver.loadDomain("registrars", defaults.registrars);
    const schedules = backendDriver.loadDomain("schedules", {});
    const registrations = backendDriver.loadDomain("registrations", defaults.registrations);
    const scoreBundle = backendDriver.loadDomain("scores", {});
    const criteria = backendDriver.loadDomain("criteria", defaults.customCriteriaByComp);
    const rawJudges = Array.isArray(judges) ? judges : defaults.judges;
    let judgeMigrated = false;
    const hydratedJudges = rawJudges.map((j) => {
      const next = { ...j };
      if (!next.qrToken || !/^[A-Za-z0-9_-]{12,128}$/.test(next.qrToken)) {
        next.qrToken = generateJudgeQrToken();
        judgeMigrated = true;
      }
      if (!next.pinHash) {
        next.pinHash = hashSecret("1234");
        judgeMigrated = true;
      }
      return next;
    });
    const loaded = {
      adminCredentials: sys.adminCredentials || defaults.adminCredentials,
      registrationOpen: typeof sys.registrationOpen === "boolean" ? sys.registrationOpen : true,
      newsTicker: mergeNewsTicker(sys.newsTicker),
      announcementBoard: mergeAnnouncementBoard(sys.announcementBoard),
      certNumberConfig: mergeCertNumberConfig(sys.certNumberConfig),
      menuPermissions: { ...defaults.menuPermissions, ...sys.menuPermissions || {} },
      backgrounds: { ...defaults.backgrounds, ...sys.backgrounds || {} },
      documents: mergeDocumentsMap(sys.documents),
      schools: Array.isArray(schools) ? schools : defaults.schools,
      judges: hydratedJudges,
      managers: Array.isArray(managers) ? managers : defaults.managers,
      registrars: Array.isArray(registrars) ? registrars : defaults.registrars,
      organizingCommittee: Array.isArray(sys.organizingCommittee) ? sys.organizingCommittee.filter((m) => m && typeof m === "object" && String(m.name || "").trim() !== "").map((m) => ({
        id: String(m.id || `org-${Date.now()}-${import_crypto2.default.randomBytes(2).toString("hex")}`).trim(),
        name: String(m.name || "").trim().slice(0, 120),
        position: String(m.position || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E07\u0E32\u0E19").trim().slice(0, 120) || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E07\u0E32\u0E19",
        duty: String(m.duty || "").trim().slice(0, 200),
        organization: String(m.organization || "").trim().slice(0, 180),
        phone: String(m.phone || "").trim().slice(0, 30),
        photoUrl: String(m.photoUrl || "").trim(),
        createdAt: String(m.createdAt || (/* @__PURE__ */ new Date()).toISOString())
      })) : [],
      schedules: { ...defaults.schedules, ...schedules || {} },
      registrations: Array.isArray(registrations) ? registrations : defaults.registrations,
      scores: scoreBundle.scores || {},
      scoreCriteriaDetails: scoreBundle.scoreCriteriaDetails || {},
      roundScores: scoreBundle.roundScores || {},
      roundScoreCriteriaDetails: scoreBundle.roundScoreCriteriaDetails || {},
      checkIns: scoreBundle.checkIns || {},
      trophyCheckIns: mergeTrophyCheckIns(scoreBundle.trophyCheckIns),
      visitorStats: mergeVisitorStats(sys.visitorStats),
      evalMeta: scoreBundle.evalMeta || {},
      absentRegs: scoreBundle.absentRegs || {},
      recusedJudges: scoreBundle.recusedJudges || {},
      tieBreakNotes: scoreBundle.tieBreakNotes || {},
      dharmaQuizConfigs: scoreBundle.dharmaQuizConfigs || {},
      dharmaQuizSheets: scoreBundle.dharmaQuizSheets || {},
      competitionOrders: normalizeCompetitionOrdersMap(scoreBundle.competitionOrders),
      customCriteriaByComp: criteria && Object.keys(criteria).length > 0 ? criteria : defaults.customCriteriaByComp,
      supportThreads: mergeSupportThreads(sys.supportThreads)
    };
    let scheduleMigrated = false;
    Object.keys(loaded.schedules).forEach((k) => {
      const entry = loaded.schedules[k];
      if (entry && typeof entry.notes === "string" && entry.notes.trim() === "\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19\u0E15\u0E31\u0E27\u0E01\u0E48\u0E2D\u0E19\u0E40\u0E27\u0E25\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 30 \u0E19\u0E32\u0E17\u0E35") {
        loaded.schedules[k] = {
          ...entry,
          notes: "\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19\u0E15\u0E31\u0E27\u0E01\u0E48\u0E2D\u0E19\u0E40\u0E27\u0E25\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 20 \u0E19\u0E32\u0E17\u0E35"
        };
        scheduleMigrated = true;
      }
    });
    if (judgeMigrated || scheduleMigrated) {
      saveStore(loaded);
    }
    return loaded;
  }
  let appState = loadStore();
  const VISITOR_ACTIVE_TTL_MS = 5 * 60 * 1e3;
  const activeVisitors = /* @__PURE__ */ new Map();
  let countedVisitDay = getBangkokDateString();
  const countedVisitIds = /* @__PURE__ */ new Set();
  const DHARMA_CLAIM_TTL_MS = 90 * 1e3;
  const dharmaClaimsCache = /* @__PURE__ */ new Map();
  for (const [k, c] of backendDriver.getDharmaClaims().entries()) {
    dharmaClaimsCache.set(k, {
      registrationId: c.registrationId,
      actorId: c.actorId,
      judgeId: c.judgeId,
      judgeName: c.judgeName,
      mode: "sheet",
      claimedAt: new Date(c.claimedAt || Date.now()).toISOString(),
      updatedAt: new Date(c.claimedAt || Date.now()).toISOString(),
      expiresAt: c.expiresAt
    });
  }
  const judgeLastSeenAt = /* @__PURE__ */ new Map();
  const JUDGE_ONLINE_TTL_MS = 5 * 60 * 1e3;
  function touchJudgePresence(judgeId) {
    if (!judgeId) return;
    judgeLastSeenAt.set(judgeId, Date.now());
  }
  const dharmaQuizClaims = {
    get(regId) {
      return dharmaClaimsCache.get(regId);
    },
    set(regId, claim) {
      dharmaClaimsCache.set(regId, claim);
      const regObj = appState.registrations.find((r) => r.id === regId);
      backendDriver.upsertDharmaClaim({
        registrationId: claim.registrationId,
        actorId: claim.actorId,
        judgeId: claim.judgeId,
        judgeName: claim.judgeName,
        competitionId: regObj?.competitionId || "comp-7",
        level: regObj?.level || "",
        claimedAt: Date.parse(claim.claimedAt) || Date.now(),
        expiresAt: claim.expiresAt
      });
    },
    delete(regId) {
      const existed = dharmaClaimsCache.delete(regId);
      backendDriver.deleteDharmaClaim(regId);
      return existed;
    },
    forEach(cb) {
      dharmaClaimsCache.forEach((v, k) => cb(v, k));
    }
  };
  const dharmaSseClients = /* @__PURE__ */ new Set();
  function pruneDharmaClaims() {
    const now = Date.now();
    dharmaClaimsCache.forEach((claim, regId) => {
      if (!claim || claim.expiresAt <= now) {
        dharmaClaimsCache.delete(regId);
      }
    });
    backendDriver.purgeExpiredDharmaClaims(now);
  }
  function getClientDharmaClaims() {
    pruneDharmaClaims();
    const out = {};
    dharmaQuizClaims.forEach((claim, regId) => {
      out[regId] = claim;
    });
    return out;
  }
  function resolveDharmaActor(user, judge) {
    if (user.role === "judge" && judge) {
      return {
        actorId: `judge:${judge.id}`,
        judgeId: judge.id,
        judgeName: judge.name
      };
    }
    if (user.role === "manager") {
      return {
        actorId: `manager:${user.userId || "manager"}`,
        judgeId: "manager",
        judgeName: user.displayName || "\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19"
      };
    }
    return {
      actorId: `admin:${user.userId || "admin"}`,
      judgeId: "admin",
      judgeName: user.displayName || "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A"
    };
  }
  function findExistingDharmaGrader(regId) {
    const sheet = appState.dharmaQuizSheets[regId];
    if (sheet) {
      const fallbackActor = sheet.gradedByJudgeId === "admin" ? "admin:admin" : sheet.gradedByJudgeId === "manager" ? "manager:manager" : `judge:${sheet.gradedByJudgeId}`;
      return {
        hasGraded: true,
        actorId: sheet.gradedByActorId || fallbackActor,
        judgeId: sheet.gradedByJudgeId || "",
        graderName: sheet.gradedByName || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23",
        score: typeof sheet.score === "number" ? sheet.score : null,
        method: "sheet",
        gradedAt: sheet.gradedAt || ""
      };
    }
    const scMap = appState.scores[regId];
    if (scMap && typeof scMap === "object") {
      const firstEntry = Object.entries(scMap).find(([, val]) => typeof val === "number" && !Number.isNaN(val));
      if (firstEntry) {
        const [jid, val] = firstEntry;
        const jObj = appState.judges.find((j) => j.id === jid);
        const actorId = jid === "admin" || jid === "__direct__" ? "admin:admin" : jid === "manager" ? "manager:manager" : `judge:${jid}`;
        const graderName = jObj?.name || (jid === "manager" ? "\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" : jid === "admin" || jid === "__direct__" ? "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A" : jid);
        return {
          hasGraded: true,
          actorId,
          judgeId: jid,
          graderName,
          score: Number(val),
          method: "manual",
          gradedAt: ""
        };
      }
    }
    return {
      hasGraded: false,
      actorId: "",
      judgeId: "",
      graderName: "",
      score: null,
      method: null,
      gradedAt: ""
    };
  }
  function buildDharmaLivePayload() {
    const comp7RegIds = new Set(
      appState.registrations.filter((r) => r.competitionId === "comp-7").map((r) => r.id)
    );
    const comp7Scores = {};
    const comp7CheckIns = {};
    const comp7AbsentRegs = {};
    const comp7EvalMeta = {};
    comp7RegIds.forEach((rId) => {
      if (appState.scores[rId]) comp7Scores[rId] = appState.scores[rId];
      if (appState.checkIns[rId]) comp7CheckIns[rId] = appState.checkIns[rId];
      if (appState.absentRegs[rId]) comp7AbsentRegs[rId] = true;
    });
    Object.entries(appState.evalMeta || {}).forEach(([k, v]) => {
      if (k.startsWith("comp-7__") && v) comp7EvalMeta[k] = v;
    });
    return {
      dharmaQuizClaims: getClientDharmaClaims(),
      dharmaQuizSheets: appState.dharmaQuizSheets,
      dharmaQuizConfigs: appState.dharmaQuizConfigs,
      comp7Scores,
      comp7CheckIns,
      comp7AbsentRegs,
      comp7EvalMeta,
      ts: Date.now()
    };
  }
  function broadcastDharmaSync() {
    if (dharmaSseClients.size === 0) return;
    const payloadStr = `event: dharma-sync
data: ${JSON.stringify(buildDharmaLivePayload())}

`;
    dharmaSseClients.forEach((clientRes) => {
      try {
        clientRes.write(payloadStr);
      } catch {
        dharmaSseClients.delete(clientRes);
      }
    });
  }
  function releaseDharmaClaimsByActor(actorId) {
    let changed = false;
    dharmaQuizClaims.forEach((claim, regId) => {
      if (claim.actorId === actorId) {
        dharmaQuizClaims.delete(regId);
        changed = true;
      }
    });
    return changed;
  }
  function pruneActiveVisitors() {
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
      todayVisits: isSameDay ? vs.todayVisits || 0 : vs.dailyCounts?.[today] || 0,
      todayDate: today,
      onlineCount: pruneActiveVisitors(),
      dailyCounts: vs.dailyCounts || {},
      updatedAt: vs.updatedAt || ""
    };
  }
  const JUDGE_PIN_MAX_ATTEMPTS = 5;
  const JUDGE_PIN_LOCK_MS = 5 * 60 * 1e3;
  const judgePinFailures = /* @__PURE__ */ new Map();
  function getJudgePinLockRemainingMs(judgeId) {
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
  function recordJudgePinFailure(judgeId) {
    const prev = judgePinFailures.get(judgeId);
    const now = Date.now();
    const baseCount = prev && (!prev.lockedUntil || prev.lockedUntil > now) ? prev.count : 0;
    const nextCount = baseCount + 1;
    const lockedUntil = nextCount >= JUDGE_PIN_MAX_ATTEMPTS ? now + JUDGE_PIN_LOCK_MS : 0;
    const next = { count: nextCount, lockedUntil };
    judgePinFailures.set(judgeId, next);
    return next;
  }
  function clearJudgePinFailures(judgeId) {
    judgePinFailures.delete(judgeId);
  }
  function findJudgeByQrToken(token) {
    const targetBuf = Buffer.from(token, "utf-8");
    let matched = null;
    for (const j of appState.judges) {
      const jt = String(j.qrToken || "");
      if (!jt) continue;
      const candBuf = Buffer.from(jt, "utf-8");
      if (candBuf.length === targetBuf.length && import_crypto2.default.timingSafeEqual(candBuf, targetBuf)) {
        matched = j;
      }
    }
    return matched;
  }
  const SESSION_TTL_SEC = 60 * 60 * 12;
  function signAppToken(sessionUser) {
    const payload = { user: sessionUser, exp: Date.now() + SESSION_TTL_SEC * 1e3 };
    const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
    const sig = import_crypto2.default.createHmac("sha256", sessionSecret).update(`app:${encoded}`).digest("base64url");
    return `${encoded}.${sig}`;
  }
  function verifyAppToken(token) {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;
    const expected = import_crypto2.default.createHmac("sha256", sessionSecret).update(`app:${encoded}`).digest("base64url");
    const sigBuf = Buffer.from(sig, "utf-8");
    const expBuf = Buffer.from(expected, "utf-8");
    if (sigBuf.length !== expBuf.length || !import_crypto2.default.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    try {
      const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8"));
      if (!parsed.exp || parsed.exp < Date.now()) return null;
      return parsed.user;
    } catch {
      return null;
    }
  }
  function isHttpsRequest(req) {
    const proto = String(req.headers["x-forwarded-proto"] || "").toLowerCase();
    return Boolean(req.secure || proto.includes("https") || req.headers["x-forwarded-ssl"] === "on");
  }
  function buildCookieSameSite(req) {
    const isHttps = isHttpsRequest(req);
    const secFetchSite = String(req.headers["sec-fetch-site"] || "").toLowerCase();
    if (isHttps && secFetchSite === "cross-site") {
      return "SameSite=None; Secure; Partitioned";
    }
    return isHttps ? "SameSite=Lax; Secure" : "SameSite=Lax";
  }
  function setSessionCookie(req, res, token) {
    const attrs = [
      `${COOKIE_NAME}=${encodeURIComponent(token)}`,
      "Path=/",
      "HttpOnly",
      buildCookieSameSite(req)
    ];
    res.setHeader("Set-Cookie", attrs.join("; "));
  }
  function clearSessionCookie(req, res) {
    const attrs = [
      `${COOKIE_NAME}=`,
      "Path=/",
      "HttpOnly",
      "Max-Age=0",
      buildCookieSameSite(req)
    ];
    res.setHeader("Set-Cookie", attrs.join("; "));
  }
  function getSessionFromReq(req, isMutation) {
    const guest = {
      role: "guest",
      userId: null,
      displayName: "\u0E1C\u0E39\u0E49\u0E40\u0E22\u0E35\u0E48\u0E22\u0E21\u0E0A\u0E21\u0E17\u0E31\u0E48\u0E27\u0E44\u0E1B",
      schoolId: null,
      judgeId: null
    };
    const candidates = [];
    const xAppToken = typeof req.headers["x-app-token"] === "string" ? req.headers["x-app-token"].trim() : "";
    if (xAppToken) {
      candidates.push(xAppToken);
    }
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const bearer = authHeader.slice(7).trim();
      if (bearer && !candidates.includes(bearer)) {
        candidates.push(bearer);
      }
    }
    if (!isMutation && typeof req.query?.token === "string" && req.query.token.trim()) {
      const qTok = req.query.token.trim();
      if (!candidates.includes(qTok)) {
        candidates.push(qTok);
      }
    }
    const cookies = parseCookies(req.headers.cookie);
    const cookieToken = cookies[COOKIE_NAME] || "";
    if (cookieToken && (!isMutation || req.headers["x-requested-with"] === "XMLHttpRequest")) {
      if (!candidates.includes(cookieToken)) {
        candidates.push(cookieToken);
      }
    }
    let verified = null;
    for (const cand of candidates) {
      const parsed = verifyAppToken(cand);
      if (parsed) {
        verified = parsed;
        break;
      }
    }
    if (!verified) return guest;
    if (verified.role === "school") {
      const found = appState.schools.find((s) => s.id === verified.schoolId);
      if (!found) return guest;
      return { ...verified, displayName: found.name };
    }
    if (verified.role === "judge") {
      const found = appState.judges.find((j) => j.id === verified.judgeId);
      if (!found) return guest;
      touchJudgePresence(found.id);
      return { ...verified, displayName: found.name };
    }
    if (verified.role === "manager") {
      const found = appState.managers.find((m) => m.id === verified.userId);
      if (!found) return guest;
      return { ...verified, displayName: found.name };
    }
    if (verified.role === "registrar") {
      const found = appState.registrars.find((r) => r.id === verified.userId);
      if (!found) return guest;
      return { ...verified, displayName: found.name };
    }
    if (verified.role === "admin") {
      return { ...verified, displayName: appState.adminCredentials.displayName };
    }
    return guest;
  }
  function normalizeCategory(raw) {
    const val = String(raw || "").trim().toLowerCase();
    return UPLOAD_CATEGORIES.includes(val) ? val : "students";
  }
  function isSafeUploadUrl(url) {
    return /^\/uploads\/(?:(?:students|coaches|judges|backgrounds|announcements)\/)?[a-zA-Z0-9_\-]+\.(png|jpg|jpeg|gif|webp|mp4|webm|mov|m4v)$/i.test(url.trim());
  }
  function saveImageToUploadFolder(dataUrl, category, prefix) {
    const trimmed = String(dataUrl || "").trim();
    if (!trimmed) return "";
    if (isSafeUploadUrl(trimmed)) return trimmed;
    const match = trimmed.match(/^data:image\/(png|jpeg|jpg|gif|webp);base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) return "";
    const buffer = Buffer.from(match[2], "base64");
    if (!buffer.length || buffer.length > 6 * 1024 * 1024) {
      return "";
    }
    const detectedExt = detectImageExtension(buffer);
    if (!detectedExt) return "";
    const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, "") || "img";
    const filename = `${safePrefix}_${import_crypto2.default.randomBytes(8).toString("hex")}.${detectedExt}`;
    const catDir = import_path2.default.resolve(uploadsDir, category);
    import_fs2.default.mkdirSync(catDir, { recursive: true });
    const targetPath = import_path2.default.resolve(catDir, filename);
    if (!targetPath.startsWith(catDir + import_path2.default.sep)) return "";
    import_fs2.default.writeFileSync(targetPath, buffer);
    return `/uploads/${category}/${filename}`;
  }
  function saveVideoToUploadFolder(buffer) {
    if (!buffer.length || buffer.length > 50 * 1024 * 1024) {
      return "";
    }
    const detected = detectVideoFileType(buffer);
    if (!detected) return "";
    const filename = `ann_${import_crypto2.default.randomBytes(8).toString("hex")}.${detected.ext}`;
    const annDir = import_path2.default.resolve(uploadsDir, "announcements");
    import_fs2.default.mkdirSync(annDir, { recursive: true });
    const targetPath = import_path2.default.resolve(annDir, filename);
    if (!targetPath.startsWith(annDir + import_path2.default.sep)) return "";
    import_fs2.default.writeFileSync(targetPath, buffer);
    return `/uploads/announcements/${filename}`;
  }
  function saveDocumentToUploadFolder(dataUrl, key) {
    const trimmed = String(dataUrl || "").trim();
    const match = trimmed.match(/^data:(?:application\/(?:pdf|x-pdf|octet-stream)|image\/(?:png|jpeg|jpg|gif|webp))?;base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) return null;
    const buffer = Buffer.from(match[1], "base64");
    if (!buffer.length || buffer.length > 15 * 1024 * 1024) {
      return null;
    }
    const detected = detectDocumentFileType(buffer);
    if (!detected) return null;
    const filename = `doc_${key}_${import_crypto2.default.randomBytes(8).toString("hex")}.${detected.ext}`;
    const docsDir = import_path2.default.resolve(uploadsDir, "documents");
    import_fs2.default.mkdirSync(docsDir, { recursive: true });
    const targetPath = import_path2.default.resolve(docsDir, filename);
    if (!targetPath.startsWith(docsDir + import_path2.default.sep)) return null;
    import_fs2.default.writeFileSync(targetPath, buffer);
    return {
      fileUrl: `/uploads/documents/${filename}`,
      mimeType: detected.mime,
      ext: detected.ext,
      fileSize: buffer.length
    };
  }
  function sanitizeDownloadFilename(rawName, fallbackBase, ext) {
    const cleaned = import_path2.default.basename(String(rawName || "")).replace(/[\r\n"\\/:*?<>|]+/g, "_").trim();
    const base = cleaned || fallbackBase;
    const expectedExt = `.${ext.toLowerCase()}`;
    return base.toLowerCase().endsWith(expectedExt) ? base : `${base}${expectedExt}`;
  }
  function deleteUploadIfUnused(url) {
    const trimmed = String(url || "").trim();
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
        c: r.coaches.map((co) => co.photoUrl)
      }))
    });
    if (serialized.includes(trimmed)) return;
    const sub = match[1] ? match[1].toLowerCase() : "";
    const target = sub ? import_path2.default.resolve(uploadsDir, sub, import_path2.default.basename(match[2])) : import_path2.default.resolve(uploadsDir, import_path2.default.basename(match[2]));
    if (!target.startsWith(uploadsDir + import_path2.default.sep)) return;
    if (import_fs2.default.existsSync(target) && import_fs2.default.statSync(target).isFile()) {
      try {
        import_fs2.default.unlinkSync(target);
      } catch {
      }
    }
  }
  function collectActiveUploadSet() {
    const active = /* @__PURE__ */ new Set();
    const add = (val) => {
      const s = String(val || "").trim();
      if (s.startsWith("/uploads/")) active.add(s);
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
  function pruneOrphanPersonUploads(graceMs = 30 * 60 * 1e3, includeAllCategories = false) {
    const active = collectActiveUploadSet();
    const targetCats = includeAllCategories ? UPLOAD_CATEGORIES : ["students", "coaches", "judges"];
    const now = Date.now();
    let removedCount = 0;
    for (const cat of targetCats) {
      const dir = import_path2.default.resolve(uploadsDir, cat);
      if (!import_fs2.default.existsSync(dir)) continue;
      for (const name of import_fs2.default.readdirSync(dir)) {
        const full = import_path2.default.resolve(dir, name);
        if (!full.startsWith(dir + import_path2.default.sep)) continue;
        let stat;
        try {
          stat = import_fs2.default.statSync(full);
        } catch {
          continue;
        }
        if (!stat.isFile()) continue;
        const urlPath = `/uploads/${cat}/${name}`;
        if (active.has(urlPath)) continue;
        if (graceMs > 0 && now - stat.mtimeMs < graceMs) continue;
        try {
          import_fs2.default.unlinkSync(full);
          removedCount += 1;
        } catch {
        }
      }
    }
    return removedCount;
  }
  function extractUploadCategoryFromUrl(url) {
    const match = String(url || "").trim().match(/^\/uploads\/(students|coaches|judges|backgrounds|announcements)\/[a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp|mp4|webm|mov|m4v)$/i);
    if (!match) return null;
    return match[1].toLowerCase();
  }
  function isUserAllowedForImageCategory(user, category) {
    if (category === "backgrounds" || category === "announcements") return user.role === "admin";
    if (category === "judges") return user.role === "admin" || user.role === "judge";
    if (category === "students" || category === "coaches") {
      return user.role === "admin" || user.role === "manager" || user.role === "registrar" || user.role === "school";
    }
    return false;
  }
  function getStorageStats() {
    const categories = {};
    let totalUploadFiles = 0;
    let totalUploadBytes = 0;
    for (const cat of UPLOAD_CATEGORIES) {
      const dir = import_path2.default.resolve(uploadsDir, cat);
      let files = 0;
      let bytes = 0;
      if (import_fs2.default.existsSync(dir)) {
        for (const name of import_fs2.default.readdirSync(dir)) {
          const full = import_path2.default.resolve(dir, name);
          if (import_fs2.default.statSync(full).isFile()) {
            files += 1;
            bytes += import_fs2.default.statSync(full).size;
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
        scores: Object.keys(appState.scores).length
      }
    };
  }
  function sanitizeSupportChatToken(raw) {
    const val = String(raw || "").trim();
    return /^[A-Za-z0-9_-]{16,80}$/.test(val) ? val : "";
  }
  function resolveSupportChatIdentity(sessionUser, rawChatToken) {
    if (sessionUser.role === "admin") {
      return {
        isAdmin: true,
        ownerKey: "admin",
        senderRole: "guest",
        senderName: sessionUser.displayName || "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A",
        senderMeta: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A"
      };
    }
    if (sessionUser.role === "school" && sessionUser.schoolId) {
      const sch = appState.schools.find((s) => s.id === sessionUser.schoolId);
      if (sch) {
        return {
          isAdmin: false,
          ownerKey: `school:${sch.id}`,
          senderRole: "school",
          senderName: sch.name,
          senderMeta: `\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32 ${sch.schoolCode}${sch.phone ? ` \u2022 \u0E42\u0E17\u0E23 ${sch.phone}` : ""}`
        };
      }
    }
    if (sessionUser.role === "judge" && sessionUser.judgeId) {
      const jdg = appState.judges.find((j) => j.id === sessionUser.judgeId);
      if (jdg) {
        return {
          isAdmin: false,
          ownerKey: `judge:${jdg.id}`,
          senderRole: "judge",
          senderName: jdg.name,
          senderMeta: `${jdg.username}${jdg.phone ? ` \u2022 \u0E42\u0E17\u0E23 ${jdg.phone}` : ""}`
        };
      }
    }
    if (sessionUser.role === "manager" && sessionUser.userId) {
      const mgr = appState.managers.find((m) => m.id === sessionUser.userId);
      if (mgr) {
        return {
          isAdmin: false,
          ownerKey: `manager:${mgr.id}`,
          senderRole: "manager",
          senderName: mgr.name,
          senderMeta: `${mgr.username}${mgr.phone ? ` \u2022 \u0E42\u0E17\u0E23 ${mgr.phone}` : ""}`
        };
      }
    }
    if (sessionUser.role === "registrar" && sessionUser.userId) {
      const reg = appState.registrars.find((r) => r.id === sessionUser.userId);
      if (reg) {
        return {
          isAdmin: false,
          ownerKey: `registrar:${reg.id}`,
          senderRole: "registrar",
          senderName: reg.name,
          senderMeta: `${reg.username}${reg.phone ? ` \u2022 \u0E42\u0E17\u0E23 ${reg.phone}` : ""}`
        };
      }
    }
    const cleanTok = sanitizeSupportChatToken(rawChatToken);
    return {
      isAdmin: false,
      ownerKey: cleanTok ? `guest:${cleanTok}` : "",
      senderRole: "guest",
      senderName: "\u0E1C\u0E39\u0E49\u0E40\u0E22\u0E35\u0E48\u0E22\u0E21\u0E0A\u0E21 / \u0E1C\u0E39\u0E49\u0E15\u0E34\u0E14\u0E15\u0E48\u0E2D",
      senderMeta: "\u0E1C\u0E39\u0E49\u0E15\u0E34\u0E14\u0E15\u0E48\u0E2D\u0E17\u0E31\u0E48\u0E27\u0E44\u0E1B"
    };
  }
  function buildSupportChatStateForCaller(sessionUser, rawChatToken) {
    const isAdmin = sessionUser.role === "admin";
    if (isAdmin) {
      const sorted = [...appState.supportThreads || []].sort(
        (a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""))
      );
      const unreadAdmin = sorted.reduce((acc, t) => acc + Math.max(0, Number(t.unreadByAdmin || 0)), 0);
      return {
        supportThreads: sorted,
        supportThread: null,
        supportChatUnreadAdmin: unreadAdmin,
        supportChatUnreadUser: 0
      };
    }
    const ident = resolveSupportChatIdentity(sessionUser, rawChatToken);
    const myThread = ident.ownerKey ? (appState.supportThreads || []).find((t) => t.ownerKey === ident.ownerKey) || null : null;
    return {
      supportThreads: [],
      supportThread: myThread,
      supportChatUnreadAdmin: 0,
      supportChatUnreadUser: myThread ? Math.max(0, Number(myThread.unreadByUser || 0)) : 0
    };
  }
  function buildClientState(sessionUser, rawChatToken) {
    const isAdmin = sessionUser.role === "admin";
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
              fileUrl: "",
              fileName: "",
              mimeType: "",
              fileSize: 0,
              updatedAt: "",
              visible: false,
              downloadCount: 0,
              previewCount: 0
            }
          ];
        }
        return [
          k,
          {
            ...item,
            downloadCount: Math.max(0, Math.floor(Number(item?.downloadCount || 0))),
            previewCount: Math.max(0, Math.floor(Number(item?.previewCount || 0)))
          }
        ];
      })
    );
    return {
      authSession: sessionUser,
      adminCredentials: {
        username: isAdmin ? appState.adminCredentials.username : "",
        password: "",
        displayName: appState.adminCredentials.displayName
      },
      registrationOpen: appState.registrationOpen,
      newsTicker: mergeNewsTicker(appState.newsTicker),
      announcementBoard: (() => {
        const board = mergeAnnouncementBoard(appState.announcementBoard);
        if (isAdmin) return board;
        return {
          enabled: board.enabled,
          items: board.enabled ? board.items.filter((it) => it.visible !== false) : []
        };
      })(),
      certNumberConfig: mergeCertNumberConfig(appState.certNumberConfig),
      menuPermissions: appState.menuPermissions,
      backgrounds: appState.backgrounds,
      documents: visibleDocuments,
      schools: appState.schools.map((s) => ({
        id: s.id,
        schoolCode: s.schoolCode,
        password: "",
        name: s.name,
        director: s.director,
        phone: s.phone,
        subdistrict: s.subdistrict || "",
        district: s.district || "",
        province: s.province || "",
        postalCode: s.postalCode || ""
      })),
      judges: appState.judges.map((j) => {
        const canViewOwnQr = isAdmin || sessionUser.role === "judge" && sessionUser.judgeId === j.id;
        const canViewActivity = isAdmin || sessionUser.role === "manager" || sessionUser.role === "judge" && sessionUser.judgeId === j.id;
        const seenMs = canViewActivity ? judgeLastSeenAt.get(j.id) : void 0;
        const isOnline = typeof seenMs === "number" && Date.now() - seenMs <= JUDGE_ONLINE_TTL_MS;
        return {
          id: j.id,
          username: j.username,
          password: "",
          name: j.name,
          phone: canViewOwnQr ? j.phone || "" : "",
          position: j.position,
          competitionId: j.competitionId,
          level: j.level,
          photoUrl: j.photoUrl,
          schoolId: j.schoolId || "",
          qrToken: canViewOwnQr ? j.qrToken || "" : "",
          hasPin: Boolean(j.pinHash),
          ...canViewActivity ? {
            lastLoginAt: j.lastLoginAt || "",
            lastLoginMethod: j.lastLoginMethod || void 0,
            loginCount: typeof j.loginCount === "number" ? j.loginCount : 0,
            lastSeenAt: typeof seenMs === "number" ? new Date(seenMs).toISOString() : "",
            isOnline
          } : {}
        };
      }),
      managers: isAdmin ? appState.managers.map((m) => ({
        id: m.id,
        username: m.username,
        password: "",
        name: m.name,
        phone: m.phone
      })) : [],
      registrars: isAdmin ? appState.registrars.map((r) => ({
        id: r.id,
        username: r.username,
        password: "",
        name: r.name,
        phone: r.phone
      })) : [],
      organizingCommittee: isAdmin || sessionUser.role === "manager" ? (appState.organizingCommittee || []).map((m) => ({
        id: m.id,
        name: m.name,
        position: m.position,
        duty: m.duty || "",
        organization: m.organization || "",
        phone: m.phone || "",
        photoUrl: m.photoUrl || "",
        createdAt: m.createdAt || ""
      })) : [],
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
        const isDharmaGrader = isAdmin || sessionUser.role === "manager" || sessionUser.role === "judge" && Boolean(sessionUser.judgeId) && appState.judges.find((j) => j.id === sessionUser.judgeId)?.competitionId === "comp-7";
        if (isDharmaGrader) {
          return appState.dharmaQuizConfigs;
        }
        const safeConfigs = {};
        Object.entries(appState.dharmaQuizConfigs || {}).forEach(([k, cfg]) => {
          if (!cfg) return;
          safeConfigs[k] = {
            questionCount: cfg.questionCount,
            pointsPerQuestion: cfg.pointsPerQuestion,
            choiceStyle: cfg.choiceStyle,
            answerKey: [],
            answerKeyConfiguredCount: Array.isArray(cfg.answerKey) ? cfg.answerKey.filter(Boolean).length : 0,
            updatedAt: cfg.updatedAt,
            updatedBy: cfg.updatedBy
          };
        });
        return safeConfigs;
      })(),
      dharmaQuizSheets: (() => {
        const isDharmaGrader = isAdmin || sessionUser.role === "manager" || sessionUser.role === "judge" && Boolean(sessionUser.judgeId) && appState.judges.find((j) => j.id === sessionUser.judgeId)?.competitionId === "comp-7";
        return isDharmaGrader ? appState.dharmaQuizSheets : {};
      })(),
      dharmaQuizClaims: (() => {
        const isDharmaGrader = isAdmin || sessionUser.role === "manager" || sessionUser.role === "judge" && Boolean(sessionUser.judgeId) && appState.judges.find((j) => j.id === sessionUser.judgeId)?.competitionId === "comp-7";
        return isDharmaGrader ? getClientDharmaClaims() : {};
      })(),
      competitionOrders: appState.competitionOrders,
      customCriteriaByComp: appState.customCriteriaByComp,
      storageStats: isAdmin ? getStorageStats() : null,
      isDefaultAdminPassword: isAdmin ? verifySecret(process.env.ADMIN_PASSCODE || "admin258456", appState.adminCredentials.passwordHash) : false,
      supportThreads: supportView.supportThreads,
      supportThread: supportView.supportThread,
      supportChatUnreadAdmin: supportView.supportChatUnreadAdmin,
      supportChatUnreadUser: supportView.supportChatUnreadUser
    };
  }
  function removeRegFromCompetitionOrders(regId) {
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
          order: filtered
        };
      }
    });
  }
  function isJudgeOwnSchoolRestricted(judge, reg) {
    if (!judge || !reg) return false;
    if (!judge.schoolId || !reg.schoolId) return false;
    if (reg.competitionId === "comp-7") return false;
    return judge.schoolId === reg.schoolId;
  }
  function buildExcludedJudgesForReg(reg, judgeById) {
    const rec = appState.recusedJudges[reg.id];
    if (reg.competitionId === "comp-7" || !reg.schoolId) {
      return rec;
    }
    let merged = rec ? { ...rec } : void 0;
    judgeById.forEach((j, jid) => {
      if (isJudgeOwnSchoolRestricted(j, reg)) {
        if (!merged) merged = {};
        merged[jid] = true;
      }
    });
    return merged;
  }
  function calcNormalizedAvg100(scoresObj, recusedMap) {
    if (!scoresObj) return { average100: 0, judgeCount: 0 };
    const vals = Object.entries(scoresObj).filter(([jid, v]) => !recusedMap?.[jid] && typeof v === "number" && !Number.isNaN(v)).map(([, v]) => v);
    if (vals.length === 0) return { average100: 0, judgeCount: 0 };
    const rawSum = vals.reduce((acc, cur) => acc + cur, 0);
    return { average100: Number((rawSum / vals.length).toFixed(2)), judgeCount: vals.length };
  }
  function computeAppQualifyingRankLookup(compId, level) {
    const normalizedLevel = String(level || "").trim();
    const levelRegs = appState.registrations.filter(
      (r) => r.competitionId === compId && String(r.level || "").trim() === normalizedLevel
    );
    const judgeById = new Map(appState.judges.map((j) => [j.id, j]));
    const baseItems = levelRegs.map((reg, idx) => {
      const isAbsent = Boolean(appState.absentRegs[reg.id]);
      const excludedForReg = buildExcludedJudgesForReg(reg, judgeById);
      const rs = appState.roundScores[reg.id] || {};
      const finalScores = isAbsent ? {} : rs.final || {};
      const hasRoundStore = Boolean(appState.roundScores[reg.id]);
      const qualScores = isAbsent ? {} : rs.qualifying || (!hasRoundStore || Object.keys(finalScores).length === 0 ? appState.scores[reg.id] || {} : {});
      const qualCalc = calcNormalizedAvg100(qualScores, excludedForReg);
      return { reg, idx, isAbsent, qualCalc };
    });
    const qualifyingRanked = baseItems.filter((it) => !it.isAbsent && it.qualCalc.judgeCount > 0).sort(
      (a, b) => b.qualCalc.average100 !== a.qualCalc.average100 ? b.qualCalc.average100 - a.qualCalc.average100 : a.idx - b.idx
    );
    const qRankMap = {};
    qualifyingRanked.forEach((it, qIdx) => {
      qRankMap[it.reg.id] = qIdx + 1;
    });
    return qRankMap;
  }
  function getAppFinalistLimit(compId, level) {
    const levelTrim = String(level || "").trim();
    const meta = appState.evalMeta[`${compId}__${level}`] || appState.evalMeta[`${compId}__${levelTrim}`];
    return normalizeFinalistLimit(meta?.finalistLimit);
  }
  function computeAppTop5Ties(compId, level) {
    const normalizedLevel = String(level || "").trim();
    const levelRegs = appState.registrations.filter(
      (r) => r.competitionId === compId && String(r.level || "").trim() === normalizedLevel
    );
    const judgeById = new Map(appState.judges.map((j) => [j.id, j]));
    const isTwoRound = isTwoRoundCompetition(compId);
    const finalistLimit = isTwoRound ? getAppFinalistLimit(compId, level) : 10;
    const isDharmaQuiz = compId === "comp-7";
    const scoredEntries = [];
    let pendingCount = 0;
    let missingFinalCount = 0;
    if (!isTwoRound) {
      const items = levelRegs.map((reg, idx) => {
        if (appState.absentRegs[reg.id]) return null;
        const excludedForReg = buildExcludedJudgesForReg(reg, judgeById);
        const rawScores = appState.scores[reg.id] || {};
        const filtered = {};
        Object.entries(rawScores).forEach(([jid, val]) => {
          if (excludedForReg?.[jid]) return;
          filtered[jid] = val;
        });
        if (isDharmaQuiz) {
          const vals = Object.values(filtered).filter((v) => typeof v === "number" && !Number.isNaN(v));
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
      }).filter((x) => Boolean(x)).sort((a, b) => b.score !== a.score ? b.score - a.score : a.idx - b.idx);
      items.forEach((it) => scoredEntries.push({ reg: it.reg, score: it.score }));
    } else {
      const baseItems = levelRegs.map((reg, idx) => {
        const isAbsent = Boolean(appState.absentRegs[reg.id]);
        const excludedForReg = buildExcludedJudgesForReg(reg, judgeById);
        const rs = appState.roundScores[reg.id] || {};
        const finalScores = isAbsent ? {} : rs.final || {};
        const hasRoundStore = Boolean(appState.roundScores[reg.id]);
        const qualScores = isAbsent ? {} : rs.qualifying || (!hasRoundStore || Object.keys(finalScores).length === 0 ? appState.scores[reg.id] || {} : {});
        const qualCalc = calcNormalizedAvg100(qualScores, excludedForReg);
        const finalCalc = calcNormalizedAvg100(finalScores, excludedForReg);
        return { reg, idx, isAbsent, qualCalc, finalCalc };
      });
      const qualifyingRanked = baseItems.filter((it) => !it.isAbsent && it.qualCalc.judgeCount > 0).sort(
        (a, b) => b.qualCalc.average100 !== a.qualCalc.average100 ? b.qualCalc.average100 - a.qualCalc.average100 : a.idx - b.idx
      );
      const qRankMap = {};
      qualifyingRanked.forEach((it, qIdx) => {
        qRankMap[it.reg.id] = qIdx + 1;
      });
      const hasAnyQual = qualifyingRanked.length > 0;
      const finalTop10 = [];
      const qualRest = [];
      baseItems.forEach((it) => {
        if (it.isAbsent) return;
        const hasQual = it.qualCalc.judgeCount > 0;
        const hasFinal = it.finalCalc.judgeCount > 0;
        if (!hasQual && !hasFinal) {
          pendingCount += 1;
          return;
        }
        const qRank = qRankMap[it.reg.id] ?? null;
        const isTop10 = qRank !== null && qRank <= finalistLimit || !hasAnyQual && hasFinal;
        if (isTop10) {
          finalTop10.push({
            reg: it.reg,
            idx: it.idx,
            score: hasFinal ? it.finalCalc.average100 : it.qualCalc.average100,
            qualAvg: it.qualCalc.average100,
            hasFinal: hasFinal ? 1 : 0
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
      qualRest.sort((a, b) => b.score !== a.score ? b.score - a.score : a.idx - b.idx);
      [...finalTop10, ...qualRest].forEach((it) => scoredEntries.push({ reg: it.reg, score: it.score }));
    }
    const groupsMap = /* @__PURE__ */ new Map();
    scoredEntries.forEach((entry, idx) => {
      const scoreText = entry.score.toFixed(2);
      const schName = appState.schools.find((s) => s.id === entry.reg.schoolId)?.name || "\u0E44\u0E21\u0E48\u0E23\u0E30\u0E1A\u0E38\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19";
      const existing = groupsMap.get(scoreText);
      if (existing) {
        existing.regIds.push(entry.reg.id);
        existing.schoolNames.push(schName);
      } else {
        groupsMap.set(scoreText, { scoreText, firstIdx: idx, regIds: [entry.reg.id], schoolNames: [schName] });
      }
    });
    const tieParts = [];
    groupsMap.forEach((grp) => {
      if (grp.regIds.length >= 2 && grp.firstIdx < 5) {
        tieParts.push(`\u0E04\u0E30\u0E41\u0E19\u0E19 ${grp.scoreText} (${grp.schoolNames.join(", ")})`);
      }
    });
    return {
      hasTop5Tie: tieParts.length > 0,
      summaryText: tieParts.join(" / "),
      totalRegs: levelRegs.length,
      pendingCount,
      missingFinalCount,
      finalistLimit
    };
  }
  function getRankedEntryForRegistration(regId) {
    const targetReg = appState.registrations.find((r) => r.id === regId);
    if (!targetReg || appState.absentRegs[targetReg.id]) return null;
    const compId = targetReg.competitionId;
    const normalizedLevel = String(targetReg.level || "").trim();
    const levelRegs = appState.registrations.filter(
      (r) => r.competitionId === compId && String(r.level || "").trim() === normalizedLevel
    );
    const judgeById = new Map(appState.judges.map((j) => [j.id, j]));
    const isTwoRound = isTwoRoundCompetition(compId);
    const finalistLimit = isTwoRound ? getAppFinalistLimit(compId, normalizedLevel) : 10;
    const isDharmaQuiz = compId === "comp-7";
    if (!isTwoRound) {
      const items = levelRegs.map((reg, idx) => {
        if (appState.absentRegs[reg.id]) return null;
        const excludedForReg = buildExcludedJudgesForReg(reg, judgeById);
        const rawScores = appState.scores[reg.id] || {};
        const filtered = {};
        Object.entries(rawScores).forEach(([jid, val]) => {
          if (excludedForReg?.[jid]) return;
          filtered[jid] = val;
        });
        if (isDharmaQuiz) {
          const vals = Object.values(filtered).filter((v) => typeof v === "number" && !Number.isNaN(v));
          const sheetScore = appState.dharmaQuizSheets[reg.id]?.score;
          const resolvedScore = vals.length > 0 ? Number(vals[0].toFixed(2)) : typeof sheetScore === "number" && !Number.isNaN(sheetScore) ? Number(sheetScore.toFixed(2)) : null;
          if (resolvedScore === null) return null;
          return { reg, idx, score: resolvedScore };
        }
        const calc = calcNormalizedAvg100(filtered, excludedForReg);
        if (calc.judgeCount === 0) return null;
        return { reg, idx, score: calc.average100 };
      }).filter((x) => Boolean(x)).sort((a, b) => b.score !== a.score ? b.score - a.score : a.idx - b.idx);
      const foundIdx2 = items.findIndex((it) => it.reg.id === regId);
      if (foundIdx2 === -1) return null;
      return { reg: items[foundIdx2].reg, rankNum: foundIdx2 + 1, score: items[foundIdx2].score };
    }
    const baseItems = levelRegs.map((reg, idx) => {
      const isAbsent = Boolean(appState.absentRegs[reg.id]);
      const excludedForReg = buildExcludedJudgesForReg(reg, judgeById);
      const rs = appState.roundScores[reg.id] || {};
      const finalScores = isAbsent ? {} : rs.final || {};
      const hasRoundStore = Boolean(appState.roundScores[reg.id]);
      const qualScores = isAbsent ? {} : rs.qualifying || (!hasRoundStore || Object.keys(finalScores).length === 0 ? appState.scores[reg.id] || {} : {});
      const qualCalc = calcNormalizedAvg100(qualScores, excludedForReg);
      const finalCalc = calcNormalizedAvg100(finalScores, excludedForReg);
      return { reg, idx, isAbsent, qualCalc, finalCalc };
    });
    const qualifyingRanked = baseItems.filter((it) => !it.isAbsent && it.qualCalc.judgeCount > 0).sort(
      (a, b) => b.qualCalc.average100 !== a.qualCalc.average100 ? b.qualCalc.average100 - a.qualCalc.average100 : a.idx - b.idx
    );
    const qRankMap = {};
    qualifyingRanked.forEach((it, qIdx) => {
      qRankMap[it.reg.id] = qIdx + 1;
    });
    const hasAnyQual = qualifyingRanked.length > 0;
    const finalTop10 = [];
    const qualRest = [];
    baseItems.forEach((it) => {
      if (it.isAbsent) return;
      const hasQual = it.qualCalc.judgeCount > 0;
      const hasFinal = it.finalCalc.judgeCount > 0;
      if (!hasQual && !hasFinal) return;
      const qRank = qRankMap[it.reg.id] ?? null;
      const isTop10 = qRank !== null && qRank <= finalistLimit || !hasAnyQual && hasFinal;
      if (isTop10) {
        finalTop10.push({
          reg: it.reg,
          idx: it.idx,
          score: hasFinal ? it.finalCalc.average100 : it.qualCalc.average100,
          qualAvg: it.qualCalc.average100,
          hasFinal: hasFinal ? 1 : 0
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
    qualRest.sort((a, b) => b.score !== a.score ? b.score - a.score : a.idx - b.idx);
    const combined = [...finalTop10, ...qualRest];
    const foundIdx = combined.findIndex((it) => it.reg.id === regId);
    if (foundIdx === -1) return null;
    return { reg: combined[foundIdx].reg, rankNum: foundIdx + 1, score: combined[foundIdx].score };
  }
  function collectRegImages(reg) {
    const list = [];
    reg.students.forEach((s) => {
      if (s.photoUrl) list.push(s.photoUrl);
    });
    reg.coaches.forEach((c) => {
      if (c.photoUrl) list.push(c.photoUrl);
    });
    return list;
  }
  pruneOrphanPersonUploads(30 * 60 * 1e3);
  const router = import_express.default.Router();
  router.get("/bootstrap", (req, res) => {
    const sessionUser = getSessionFromReq(req, false);
    const chatToken = req.headers["x-chat-token"] || req.query?.chatToken;
    if (sessionUser.role !== "guest") {
      const refreshedToken = signAppToken(sessionUser);
      setSessionCookie(req, res, refreshedToken);
      res.setHeader("Cache-Control", "no-store");
      res.json({ ok: true, token: refreshedToken, state: buildClientState(sessionUser, chatToken) });
      return;
    }
    const hasChatToken = Boolean(String(Array.isArray(chatToken) ? chatToken[0] || "" : chatToken || "").trim());
    if (hasChatToken) {
      res.setHeader("Cache-Control", "no-store");
      res.json({ ok: true, state: buildClientState(sessionUser, chatToken) });
      return;
    }
    const now = Date.now();
    if (!appPublicBootstrapCache || now >= appPublicBootstrapCache.expiresAt) {
      const jsonBuf = Buffer.from(
        JSON.stringify({ ok: true, state: buildClientState(sessionUser, void 0) }),
        "utf-8"
      );
      const etag = `W/"${import_crypto2.default.createHash("sha1").update(jsonBuf).digest("hex").slice(0, 16)}"`;
      appPublicBootstrapCache = {
        json: jsonBuf,
        gzip: import_zlib.default.gzipSync(jsonBuf, { level: 6 }),
        etag,
        expiresAt: now + APP_PUBLIC_BOOTSTRAP_CACHE_TTL_MS
      };
      res.setHeader("X-Cache", "MISS");
    } else {
      res.setHeader("X-Cache", "HIT");
    }
    res.setHeader("Cache-Control", "public, max-age=5, stale-while-revalidate=10");
    res.setHeader("ETag", appPublicBootstrapCache.etag);
    res.vary("Accept-Encoding");
    if (String(req.headers["if-none-match"] || "").trim() === appPublicBootstrapCache.etag) {
      res.status(304).end();
      return;
    }
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    if (/\bgzip\b/i.test(String(req.headers["accept-encoding"] || ""))) {
      res.setHeader("Content-Encoding", "gzip");
      res.setHeader("Content-Length", String(appPublicBootstrapCache.gzip.length));
      res.end(appPublicBootstrapCache.gzip);
    } else {
      res.setHeader("Content-Length", String(appPublicBootstrapCache.json.length));
      res.end(appPublicBootstrapCache.json);
    }
  });
  router.post("/login", (req, res) => {
    const tab = String(req.body?.loginTab || "school");
    const username = String(req.body?.username || "").trim();
    const password = String(req.body?.password || "").trim();
    if (!username || !password) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E41\u0E25\u0E30\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A\u0E16\u0E49\u0E27\u0E19" });
      return;
    }
    if (tab === "admin") {
      if (username === appState.adminCredentials.username && verifySecret(password, appState.adminCredentials.passwordHash)) {
        const user = {
          role: "admin",
          userId: "admin-01",
          displayName: appState.adminCredentials.displayName,
          schoolId: null,
          judgeId: null
        };
        const token = signAppToken(user);
        setSessionCookie(req, res, token);
        res.json({
          ok: true,
          token,
          message: `\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 (${user.displayName})`,
          state: buildClientState(user)
        });
        return;
      }
      res.status(401).json({ ok: false, error: "\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    if (tab === "school") {
      const found = appState.schools.find(
        (s) => s.schoolCode.trim() === username && verifySecret(password, s.passwordHash)
      );
      if (found) {
        const user = {
          role: "school",
          userId: found.id,
          displayName: found.name,
          schoolId: found.id,
          judgeId: null
        };
        const token = signAppToken(user);
        setSessionCookie(req, res, token);
        res.json({
          ok: true,
          token,
          message: `\u0E22\u0E34\u0E19\u0E14\u0E35\u0E15\u0E49\u0E2D\u0E19\u0E23\u0E31\u0E1A ${found.name}`,
          state: buildClientState(user)
        });
        return;
      }
      res.status(401).json({ ok: false, error: "\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07" });
      return;
    }
    if (tab === "judge") {
      const foundJudge = appState.judges.find(
        (j) => j.username.trim() === username && verifySecret(password, j.passwordHash)
      );
      if (foundJudge) {
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        foundJudge.lastLoginAt = nowIso;
        foundJudge.lastLoginMethod = "password";
        foundJudge.loginCount = (Number(foundJudge.loginCount) || 0) + 1;
        touchJudgePresence(foundJudge.id);
        saveStore(appState);
        const user = {
          role: "judge",
          userId: foundJudge.id,
          displayName: foundJudge.name,
          schoolId: null,
          judgeId: foundJudge.id
        };
        const token = signAppToken(user);
        setSessionCookie(req, res, token);
        res.json({
          ok: true,
          token,
          message: `\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19: ${foundJudge.name}`,
          state: buildClientState(user)
        });
        return;
      }
      res.status(401).json({ ok: false, error: "Username \u0E2B\u0E23\u0E37\u0E2D Password \u0E02\u0E2D\u0E07\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    if (tab === "manager") {
      const foundManager = appState.managers.find(
        (m) => m.username.trim() === username && verifySecret(password, m.passwordHash)
      );
      if (foundManager) {
        const user = {
          role: "manager",
          userId: foundManager.id,
          displayName: foundManager.name,
          schoolId: null,
          judgeId: null
        };
        const token = signAppToken(user);
        setSessionCookie(req, res, token);
        res.json({
          ok: true,
          token,
          message: `\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19: ${foundManager.name}`,
          state: buildClientState(user)
        });
        return;
      }
      res.status(401).json({ ok: false, error: "\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    if (tab === "registrar") {
      const foundRegistrar = appState.registrars.find(
        (r) => r.username.trim() === username && verifySecret(password, r.passwordHash)
      );
      if (foundRegistrar) {
        const user = {
          role: "registrar",
          userId: foundRegistrar.id,
          displayName: foundRegistrar.name,
          schoolId: null,
          judgeId: null
        };
        const token = signAppToken(user);
        setSessionCookie(req, res, token);
        res.json({
          ok: true,
          token,
          message: `\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19: ${foundRegistrar.name}`,
          state: buildClientState(user)
        });
        return;
      }
      res.status(401).json({ ok: false, error: "\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    res.status(400).json({ ok: false, error: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E01\u0E32\u0E23\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
  });
  router.post("/judge-qr/lookup", (req, res) => {
    const token = extractJudgeQrTokenInput(req.body?.token);
    if (!token) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E39\u0E1B\u0E41\u0E1A\u0E1A QR Code \u0E1A\u0E31\u0E15\u0E23\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const foundJudge = findJudgeByQrToken(token);
    if (!foundJudge) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E1A\u0E31\u0E15\u0E23\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E2B\u0E23\u0E37\u0E2D QR Code \u0E19\u0E35\u0E49\u0E16\u0E39\u0E01\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E41\u0E25\u0E49\u0E27" });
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
        photoUrl: foundJudge.photoUrl || ""
      }
    });
  });
  router.post("/judge-qr/login", (req, res) => {
    const token = extractJudgeQrTokenInput(req.body?.token);
    const pin = normalizePinDigits(req.body?.pin);
    if (!token) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E39\u0E1B\u0E41\u0E1A\u0E1A QR Code \u0E1A\u0E31\u0E15\u0E23\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    if (!/^\d{4,6}$/.test(pin)) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E23\u0E2B\u0E31\u0E2A PIN \u0E15\u0E31\u0E27\u0E40\u0E25\u0E02 4\u20136 \u0E2B\u0E25\u0E31\u0E01" });
      return;
    }
    const foundJudge = findJudgeByQrToken(token);
    if (!foundJudge) {
      res.status(401).json({ ok: false, error: "QR Code \u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E2B\u0E23\u0E37\u0E2D\u0E16\u0E39\u0E01\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    const remainingMs = getJudgePinLockRemainingMs(foundJudge.id);
    if (remainingMs > 0) {
      const waitMinutes = Math.max(1, Math.ceil(remainingMs / 6e4));
      res.status(429).json({
        ok: false,
        error: `\u0E43\u0E2A\u0E48\u0E23\u0E2B\u0E31\u0E2A PIN \u0E1C\u0E34\u0E14\u0E40\u0E01\u0E34\u0E19 5 \u0E04\u0E23\u0E31\u0E49\u0E07 \u0E23\u0E30\u0E1A\u0E1A\u0E25\u0E47\u0E2D\u0E01\u0E0A\u0E31\u0E48\u0E27\u0E04\u0E23\u0E32\u0E27 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E2D\u0E2D\u0E35\u0E01\u0E1B\u0E23\u0E30\u0E21\u0E32\u0E13 ${waitMinutes} \u0E19\u0E32\u0E17\u0E35 \u0E41\u0E25\u0E49\u0E27\u0E25\u0E2D\u0E07\u0E43\u0E2B\u0E21\u0E48\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07`
      });
      return;
    }
    const pinValid = Boolean(foundJudge.pinHash) && verifySecret(pin, String(foundJudge.pinHash));
    if (!pinValid) {
      const fail = recordJudgePinFailure(foundJudge.id);
      if (fail.lockedUntil > Date.now()) {
        res.status(429).json({
          ok: false,
          error: "\u0E43\u0E2A\u0E48\u0E23\u0E2B\u0E31\u0E2A PIN \u0E1C\u0E34\u0E14\u0E04\u0E23\u0E1A 5 \u0E04\u0E23\u0E31\u0E49\u0E07 \u0E23\u0E30\u0E1A\u0E1A\u0E25\u0E47\u0E2D\u0E01\u0E0A\u0E31\u0E48\u0E27\u0E04\u0E23\u0E32\u0E27 5 \u0E19\u0E32\u0E17\u0E35 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E2D\u0E2A\u0E31\u0E01\u0E04\u0E23\u0E39\u0E48\u0E41\u0E25\u0E49\u0E27\u0E25\u0E2D\u0E07\u0E43\u0E2B\u0E21\u0E48"
        });
        return;
      }
      const left = Math.max(0, JUDGE_PIN_MAX_ATTEMPTS - fail.count);
      res.status(401).json({
        ok: false,
        error: `\u0E23\u0E2B\u0E31\u0E2A PIN \u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 (\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E42\u0E2D\u0E01\u0E32\u0E2A\u0E2D\u0E35\u0E01 ${left} \u0E04\u0E23\u0E31\u0E49\u0E07)`
      });
      return;
    }
    clearJudgePinFailures(foundJudge.id);
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    foundJudge.lastLoginAt = nowIso;
    foundJudge.lastLoginMethod = "qr";
    foundJudge.loginCount = (Number(foundJudge.loginCount) || 0) + 1;
    touchJudgePresence(foundJudge.id);
    saveStore(appState);
    const user = {
      role: "judge",
      userId: foundJudge.id,
      displayName: foundJudge.name,
      schoolId: null,
      judgeId: foundJudge.id
    };
    const sessionToken = signAppToken(user);
    setSessionCookie(req, res, sessionToken);
    res.json({
      ok: true,
      token: sessionToken,
      message: `\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19: ${foundJudge.name}`,
      state: buildClientState(user)
    });
  });
  router.post("/signup", (req, res) => {
    const schoolCode = String(req.body?.schoolCode || "").trim();
    const name = String(req.body?.name || "").trim().slice(0, 200);
    const director = String(req.body?.director || "").trim().slice(0, 200);
    const phone = String(req.body?.phone || "").trim().slice(0, 60) || "-";
    const subdistrict = String(req.body?.subdistrict || "").trim().slice(0, 120);
    const district = String(req.body?.district || "").trim().slice(0, 120);
    const province = String(req.body?.province || "").trim().slice(0, 120);
    const postalCode = String(req.body?.postalCode || "").trim().slice(0, 10);
    const password = String(req.body?.password || "").trim();
    if (!schoolCode || !name || !director || !password) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A\u0E16\u0E49\u0E27\u0E19" });
      return;
    }
    if (!subdistrict || !district || !province || !postalCode) {
      res.status(400).json({
        ok: false,
        error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E17\u0E35\u0E48\u0E2D\u0E22\u0E39\u0E48\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19 (\u0E15\u0E33\u0E1A\u0E25 \u0E2D\u0E33\u0E40\u0E20\u0E2D \u0E08\u0E31\u0E07\u0E2B\u0E27\u0E31\u0E14 \u0E23\u0E2B\u0E31\u0E2A\u0E44\u0E1B\u0E23\u0E29\u0E13\u0E35\u0E22\u0E4C) \u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A\u0E16\u0E49\u0E27\u0E19"
      });
      return;
    }
    if (!/^\d{5}$/.test(postalCode)) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E23\u0E2B\u0E31\u0E2A\u0E44\u0E1B\u0E23\u0E29\u0E13\u0E35\u0E22\u0E4C\u0E40\u0E1B\u0E47\u0E19\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02 5 \u0E2B\u0E25\u0E31\u0E01" });
      return;
    }
    if (password.length < 4) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
      return;
    }
    if (appState.schools.some((s) => s.schoolCode.trim() === schoolCode)) {
      res.status(409).json({ ok: false, error: "\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E19\u0E35\u0E49\u0E21\u0E35\u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27 (\u0E08\u0E33\u0E01\u0E31\u0E14\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E25\u0E30 \u0E51 User)" });
      return;
    }
    const safeSlug = schoolCode.replace(/[^a-zA-Z0-9_-]/g, "") || import_crypto2.default.randomBytes(3).toString("hex");
    const created = {
      id: `sch-${safeSlug}-${Date.now()}`,
      schoolCode,
      passwordHash: hashSecret(password),
      name,
      director,
      phone,
      subdistrict,
      district,
      province,
      postalCode
    };
    appState.schools.push(created);
    saveStore(appState);
    const user = {
      role: "school",
      userId: created.id,
      displayName: created.name,
      schoolId: created.id,
      judgeId: null
    };
    const token = signAppToken(user);
    setSessionCookie(req, res, token);
    res.status(201).json({
      ok: true,
      token,
      message: `\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19 "${created.name}" \u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u0E41\u0E25\u0E30\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27`,
      state: buildClientState(user)
    });
  });
  router.post("/logout", (req, res) => {
    const prevUser = getSessionFromReq(req, false);
    if (prevUser.role === "judge" || prevUser.role === "admin" || prevUser.role === "manager") {
      const prevJudge = prevUser.judgeId ? appState.judges.find((j) => j.id === prevUser.judgeId) : null;
      const actor = resolveDharmaActor(prevUser, prevJudge);
      if (releaseDharmaClaimsByActor(actor.actorId)) {
        broadcastDharmaSync();
      }
    }
    clearSessionCookie(req, res);
    const guest = {
      role: "guest",
      userId: null,
      displayName: "\u0E1C\u0E39\u0E49\u0E40\u0E22\u0E35\u0E48\u0E22\u0E21\u0E0A\u0E21\u0E17\u0E31\u0E48\u0E27\u0E44\u0E1B",
      schoolId: null,
      judgeId: null
    };
    res.json({ ok: true, message: "\u0E2D\u0E2D\u0E01\u0E08\u0E32\u0E01\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(guest) });
  });
  router.post("/upload-image", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role === "guest") {
      res.status(403).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E01\u0E48\u0E2D\u0E19\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E" });
      return;
    }
    const category = normalizeCategory(req.body?.category);
    if ((category === "backgrounds" || category === "announcements") && user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E20\u0E32\u0E1E\u0E43\u0E19\u0E2B\u0E21\u0E27\u0E14\u0E19\u0E35\u0E49\u0E44\u0E14\u0E49" });
      return;
    }
    if (category === "judges" && user.role !== "admin" && user.role !== "judge") {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E20\u0E32\u0E1E\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    if ((category === "students" || category === "coaches") && user.role !== "admin" && user.role !== "manager" && user.role !== "registrar" && user.role !== "school") {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E20\u0E32\u0E1E\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2B\u0E23\u0E37\u0E2D\u0E04\u0E23\u0E39\u0E1C\u0E39\u0E49\u0E1D\u0E36\u0E01\u0E2A\u0E2D\u0E19" });
      return;
    }
    const prefixMap = {
      students: "stu",
      coaches: "coach",
      judges: "jdg",
      backgrounds: "bg",
      documents: "doc",
      announcements: "ann"
    };
    const savedUrl = saveImageToUploadFolder(String(req.body?.dataUrl || ""), category, prefixMap[category]);
    if (!savedUrl) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E1F\u0E25\u0E4C\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 \u0E23\u0E2D\u0E07\u0E23\u0E31\u0E1A PNG, JPG, GIF, WebP \u0E02\u0E19\u0E32\u0E14\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 6 MB" });
      return;
    }
    const replaceUrl = String(req.body?.replaceUrl || "").trim();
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
      message: "\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E41\u0E25\u0E30\u0E08\u0E31\u0E14\u0E40\u0E01\u0E47\u0E1A\u0E44\u0E1F\u0E25\u0E4C\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E\u0E25\u0E07\u0E1A\u0E19\u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27"
    });
  });
  router.post(
    "/admin/announcements/upload-video",
    import_express.default.raw({
      type: ["video/mp4", "video/webm", "video/quicktime", "video/x-m4v", "application/octet-stream"],
      limit: "52mb"
    }),
    (req, res) => {
      const user = getSessionFromReq(req, true);
      if (user.role !== "admin") {
        res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E27\u0E35\u0E14\u0E35\u0E42\u0E2D\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E44\u0E14\u0E49" });
        return;
      }
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (!buf.length) {
        res.status(400).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E1F\u0E25\u0E4C\u0E27\u0E35\u0E14\u0E35\u0E42\u0E2D\u0E17\u0E35\u0E48\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14" });
        return;
      }
      if (buf.length > 50 * 1024 * 1024) {
        res.status(400).json({ ok: false, error: "\u0E44\u0E1F\u0E25\u0E4C\u0E27\u0E35\u0E14\u0E35\u0E42\u0E2D\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E02\u0E19\u0E32\u0E14\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 50 MB" });
        return;
      }
      const savedUrl = saveVideoToUploadFolder(buf);
      if (!savedUrl) {
        res.status(400).json({
          ok: false,
          error: "\u0E23\u0E39\u0E1B\u0E41\u0E1A\u0E1A\u0E44\u0E1F\u0E25\u0E4C\u0E27\u0E35\u0E14\u0E35\u0E42\u0E2D\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 (\u0E23\u0E2D\u0E07\u0E23\u0E31\u0E1A MP4, WebM, MOV \u0E02\u0E19\u0E32\u0E14\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 50 MB)"
        });
        return;
      }
      const replaceUrl = String(req.headers["x-replace-url"] || "").trim();
      if (replaceUrl && replaceUrl !== savedUrl && isSafeUploadUrl(replaceUrl)) {
        if (extractUploadCategoryFromUrl(replaceUrl) === "announcements") {
          deleteUploadIfUnused(replaceUrl);
        }
      }
      res.json({
        ok: true,
        url: savedUrl,
        category: "announcements",
        message: "\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E44\u0E1F\u0E25\u0E4C\u0E27\u0E35\u0E14\u0E35\u0E42\u0E2D\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27"
      });
    }
  );
  router.post("/admin/announcements/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E02\u0E48\u0E32\u0E27\u0E2A\u0E32\u0E23\u0E41\u0E25\u0E30\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E44\u0E14\u0E49" });
      return;
    }
    const id = typeof req.body?.id === "string" && req.body.id.trim() ? req.body.id.trim() : null;
    const title = String(req.body?.title || "").trim().slice(0, 180);
    const description = String(req.body?.description || "").trim().slice(0, 600);
    const mediaType = req.body?.mediaType === "video" ? "video" : "image";
    const rawMediaUrl = String(req.body?.mediaUrl || "").trim();
    const visible = typeof req.body?.visible === "boolean" ? req.body.visible : true;
    if (!title) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E2B\u0E31\u0E27\u0E02\u0E49\u0E2D\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28" });
      return;
    }
    let resolvedMediaUrl = "";
    if (mediaType === "image" && /^data:image\/(png|jpeg|jpg|gif|webp);base64,/i.test(rawMediaUrl)) {
      resolvedMediaUrl = saveImageToUploadFolder(rawMediaUrl, "announcements", "ann");
    } else {
      resolvedMediaUrl = sanitizeAnnouncementMediaUrl(rawMediaUrl, mediaType);
    }
    if (!resolvedMediaUrl) {
      res.status(400).json({
        ok: false,
        error: mediaType === "image" ? "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E30\u0E1A\u0E38\u0E25\u0E34\u0E07\u0E01\u0E4C\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E (HTTPS) \u0E17\u0E35\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" : "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E44\u0E1F\u0E25\u0E4C\u0E27\u0E35\u0E14\u0E35\u0E42\u0E2D (MP4/WebM/MOV) \u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E30\u0E1A\u0E38\u0E25\u0E34\u0E07\u0E01\u0E4C\u0E27\u0E35\u0E14\u0E35\u0E42\u0E2D/YouTube (HTTPS) \u0E17\u0E35\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07"
      });
      return;
    }
    const board = mergeAnnouncementBoard(appState.announcementBoard);
    let oldMediaUrl = "";
    if (id) {
      const idx = board.items.findIndex((it) => it.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E41\u0E01\u0E49\u0E44\u0E02" });
        return;
      }
      oldMediaUrl = board.items[idx].mediaUrl;
      board.items[idx] = {
        ...board.items[idx],
        title,
        description,
        mediaType,
        mediaUrl: resolvedMediaUrl,
        visible
      };
    } else {
      board.items.unshift({
        id: `ann-${Date.now()}-${import_crypto2.default.randomBytes(2).toString("hex")}`,
        title,
        description,
        mediaType,
        mediaUrl: resolvedMediaUrl,
        visible,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    appState.announcementBoard = board;
    saveStore(appState);
    if (oldMediaUrl && oldMediaUrl !== resolvedMediaUrl) {
      deleteUploadIfUnused(oldMediaUrl);
    }
    res.json({
      ok: true,
      message: id ? "\u0E41\u0E01\u0E49\u0E44\u0E02\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27" : "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E25\u0E07\u0E02\u0E48\u0E32\u0E27\u0E2A\u0E32\u0E23\u0E41\u0E25\u0E30\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/admin/announcements/delete", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = String(req.body?.id || "").trim();
    const board = mergeAnnouncementBoard(appState.announcementBoard);
    const target = board.items.find((it) => it.id === id);
    if (!target) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E25\u0E1A" });
      return;
    }
    board.items = board.items.filter((it) => it.id !== id);
    appState.announcementBoard = board;
    saveStore(appState);
    deleteUploadIfUnused(target.mediaUrl);
    res.json({
      ok: true,
      message: "\u0E25\u0E1A\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/admin/announcements/visibility", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = String(req.body?.id || "").trim();
    const board = mergeAnnouncementBoard(appState.announcementBoard);
    const idx = board.items.findIndex((it) => it.id === id);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E1B\u0E23\u0E31\u0E1A\u0E2A\u0E16\u0E32\u0E19\u0E30" });
      return;
    }
    const nextVisible = typeof req.body?.visible === "boolean" ? req.body.visible : !board.items[idx].visible;
    board.items[idx].visible = nextVisible;
    appState.announcementBoard = board;
    saveStore(appState);
    res.json({
      ok: true,
      message: nextVisible ? "\u0E41\u0E2A\u0E14\u0E07\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E1A\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E23\u0E01\u0E41\u0E25\u0E49\u0E27" : "\u0E0B\u0E48\u0E2D\u0E19\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E19\u0E35\u0E49\u0E0A\u0E31\u0E48\u0E27\u0E04\u0E23\u0E32\u0E27\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/admin/announcements/move", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = String(req.body?.id || "").trim();
    const dir = req.body?.direction === "down" ? 1 : -1;
    const board = mergeAnnouncementBoard(appState.announcementBoard);
    const idx = board.items.findIndex((it) => it.id === id);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28" });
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
      message: "\u0E08\u0E31\u0E14\u0E25\u0E33\u0E14\u0E31\u0E1A\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/uploads/cleanup-draft", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role === "guest") {
      res.status(403).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E01\u0E48\u0E2D\u0E19\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23" });
      return;
    }
    const rawUrls = Array.isArray(req.body?.urls) ? req.body.urls.slice(0, 30) : [];
    for (const raw of rawUrls) {
      const candidate = String(raw || "").trim();
      if (!candidate || !isSafeUploadUrl(candidate)) continue;
      const cat = extractUploadCategoryFromUrl(candidate);
      if (!cat || !isUserAllowedForImageCategory(user, cat)) continue;
      deleteUploadIfUnused(candidate);
    }
    res.json({ ok: true });
  });
  router.get("/documents/:key/file", (req, res) => {
    const key = String(req.params.key || "").trim();
    if (!DOCUMENT_KEYS.includes(key)) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E17\u0E35\u0E48\u0E23\u0E49\u0E2D\u0E07\u0E02\u0E2D" });
      return;
    }
    const sessionUser = getSessionFromReq(req, false);
    const doc = appState.documents[key];
    if (doc && doc.visible === false && sessionUser.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49\u0E16\u0E39\u0E01\u0E1B\u0E34\u0E14\u0E01\u0E32\u0E23\u0E41\u0E2A\u0E14\u0E07\u0E1C\u0E25\u0E0A\u0E31\u0E48\u0E27\u0E04\u0E23\u0E32\u0E27" });
      return;
    }
    const match = String(doc?.fileUrl || "").trim().match(/^\/uploads\/documents\/([a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp|pdf))$/i);
    if (!doc || !match) {
      res.status(404).json({ ok: false, error: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E01\u0E32\u0E23\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49" });
      return;
    }
    const docsDir = import_path2.default.resolve(uploadsDir, "documents");
    const resolved = import_path2.default.resolve(docsDir, import_path2.default.basename(match[1]));
    if (!resolved.startsWith(docsDir + import_path2.default.sep) || !import_fs2.default.existsSync(resolved)) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E44\u0E1F\u0E25\u0E4C\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E1A\u0E19\u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C" });
      return;
    }
    const ext = match[2].toLowerCase();
    const mimeByExt = {
      pdf: "application/pdf",
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      gif: "image/gif",
      webp: "image/webp"
    };
    const contentType = doc.mimeType || mimeByExt[ext] || "application/octet-stream";
    const isDownload = String(req.query.download || "") === "1";
    if (isDownload && !req.headers.range) {
      appState.documents[key] = {
        ...doc,
        downloadCount: Math.max(0, Math.floor(Number(doc.downloadCount || 0))) + 1
      };
      saveStore(appState);
    }
    const safeDownloadName = sanitizeDownloadFilename(doc.fileName, doc.key, ext);
    const asciiFallback = `document_${doc.key}.${ext}`;
    const dispositionType = isDownload ? "attachment" : "inline";
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", contentType);
    res.setHeader(
      "Content-Disposition",
      `${dispositionType}; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(safeDownloadName)}`
    );
    res.sendFile(resolved);
  });
  router.post("/documents/:key/preview", (req, res) => {
    const key = String(req.params.key || "").trim();
    if (!DOCUMENT_KEYS.includes(key)) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E17\u0E35\u0E48\u0E23\u0E49\u0E2D\u0E07\u0E02\u0E2D" });
      return;
    }
    const sessionUser = getSessionFromReq(req, false);
    const doc = appState.documents[key];
    if (!doc || !doc.fileUrl) {
      res.status(404).json({ ok: false, error: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E01\u0E32\u0E23\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49" });
      return;
    }
    if (doc.visible === false && sessionUser.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49\u0E16\u0E39\u0E01\u0E1B\u0E34\u0E14\u0E01\u0E32\u0E23\u0E41\u0E2A\u0E14\u0E07\u0E1C\u0E25\u0E0A\u0E31\u0E48\u0E27\u0E04\u0E23\u0E32\u0E27" });
      return;
    }
    const nextPreviewCount = Math.max(0, Math.floor(Number(doc.previewCount || 0))) + 1;
    appState.documents[key] = {
      ...doc,
      previewCount: nextPreviewCount
    };
    saveStore(appState);
    res.json({
      ok: true,
      key,
      previewCount: nextPreviewCount,
      downloadCount: Math.max(0, Math.floor(Number(doc.downloadCount || 0)))
    });
  });
  router.post("/registrations/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager" && user.role !== "registrar" && user.role !== "school") {
      res.status(403).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19 \u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 \u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19 \u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E01\u0E48\u0E2D\u0E19\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23" });
      return;
    }
    const editingId = typeof req.body?.id === "string" && req.body.id.trim() ? req.body.id.trim() : null;
    if (user.role === "registrar" && !editingId) {
      res.status(403).json({ ok: false, error: "\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E17\u0E35\u0E21\u0E43\u0E2B\u0E21\u0E48\u0E44\u0E14\u0E49 (\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E17\u0E35\u0E21\u0E40\u0E14\u0E34\u0E21\u0E44\u0E14\u0E49\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19)" });
      return;
    }
    if (user.role === "school" && !appState.registrationOpen && !editingId) {
      res.status(403).json({ ok: false, error: "\u0E02\u0E13\u0E30\u0E19\u0E35\u0E49\u0E23\u0E30\u0E1A\u0E1A\u0E1B\u0E34\u0E14\u0E23\u0E31\u0E1A\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    const schoolId = user.role === "school" ? String(user.schoolId || "") : String(req.body?.schoolId || "").trim();
    const compId = String(req.body?.competitionId || "").trim();
    const comp = APP_COMPETITIONS.find((c) => c.id === compId);
    const level = String(req.body?.level || "").trim();
    if (!comp || !comp.levels.includes(level)) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    if (!appState.schools.some((s) => s.id === schoolId)) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01" });
      return;
    }
    const rawStudents = Array.isArray(req.body?.students) ? req.body.students : [];
    const students = [];
    for (const st of rawStudents) {
      const name = String(st?.name || "").trim();
      if (!name) continue;
      const photoUrl = saveImageToUploadFolder(String(st?.photoUrl || ""), "students", "stu");
      students.push({ name, photoUrl });
    }
    if (students.length === 0 || students.length > comp.teamSize) {
      res.status(400).json({ ok: false, error: `\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E43\u0E2B\u0E49\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 (${comp.type})` });
      return;
    }
    const rawCoaches = Array.isArray(req.body?.coaches) ? req.body.coaches : [];
    const coaches = [];
    for (const c of rawCoaches) {
      const cName = typeof c === "string" ? c.trim() : String(c?.name || "").trim();
      if (!cName) continue;
      const cPhoto = typeof c === "object" && c ? saveImageToUploadFolder(String(c.photoUrl || ""), "coaches", "coach") : "";
      coaches.push({ name: cName, photoUrl: cPhoto });
    }
    if (coaches.length === 0) {
      coaches.push({ name: "\u0E04\u0E23\u0E39\u0E1C\u0E39\u0E49\u0E1D\u0E36\u0E01\u0E2A\u0E2D\u0E19", photoUrl: "" });
    } else if (coaches.length > 3) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E04\u0E23\u0E39\u0E1C\u0E39\u0E49\u0E1D\u0E36\u0E01\u0E2A\u0E2D\u0E19\u0E44\u0E14\u0E49\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14 3 \u0E17\u0E48\u0E32\u0E19" });
      return;
    }
    const qualifyingSong = comp.requiresSongs ? String(req.body?.qualifyingSong || "").trim() : "";
    const finalSong = comp.requiresSongs ? String(req.body?.finalSong || "").trim() : "";
    if (comp.requiresSongs && (!qualifyingSong || !finalSong)) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E15\u0E49\u0E2D\u0E07\u0E23\u0E30\u0E1A\u0E38\u0E40\u0E1E\u0E25\u0E07\u0E23\u0E2D\u0E1A\u0E04\u0E31\u0E14\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E41\u0E25\u0E30\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A\u0E16\u0E49\u0E27\u0E19" });
      return;
    }
    if (user.role !== "admin" && user.role !== "manager") {
      const duplicateReg = appState.registrations.find(
        (r) => r.id !== editingId && r.schoolId === schoolId && r.competitionId === compId && r.level === level
      );
      if (duplicateReg) {
        res.status(409).json({
          ok: false,
          error: `\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E19\u0E35\u0E49\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E01\u0E34\u0E08\u0E01\u0E23\u0E23\u0E21 "${comp.name}" \u0E23\u0E30\u0E14\u0E31\u0E1A "${level}" \u0E44\u0E1B\u0E41\u0E25\u0E49\u0E27 (\u0E08\u0E33\u0E01\u0E31\u0E14 1 \u0E17\u0E35\u0E21\u0E15\u0E48\u0E2D\u0E01\u0E34\u0E08\u0E01\u0E23\u0E23\u0E21\u0E15\u0E48\u0E2D\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19)`
        });
        return;
      }
    }
    let removedImages = [];
    let existingReg = null;
    let msg = "";
    if (editingId) {
      const idx = appState.registrations.findIndex((r) => r.id === editingId);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E41\u0E01\u0E49\u0E44\u0E02" });
        return;
      }
      const existing = appState.registrations[idx];
      if (user.role === "school" && existing.schoolId !== schoolId) {
        res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E02\u0E2D\u0E07\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E2D\u0E37\u0E48\u0E19" });
        return;
      }
      if (user.role === "registrar") {
        const maxAllowedStudents = Math.max(1, Array.isArray(existing.students) ? existing.students.length : 0);
        const maxAllowedCoaches = Math.max(1, Array.isArray(existing.coaches) ? existing.coaches.length : 0);
        if (students.length > maxAllowedStudents) {
          res.status(403).json({ ok: false, error: "\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E08\u0E33\u0E19\u0E27\u0E19\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E44\u0E14\u0E49 (\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E23\u0E32\u0E22\u0E0A\u0E37\u0E48\u0E2D\u0E40\u0E14\u0E34\u0E21\u0E44\u0E14\u0E49\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19)" });
          return;
        }
        if (coaches.length > maxAllowedCoaches) {
          res.status(403).json({ ok: false, error: "\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E08\u0E33\u0E19\u0E27\u0E19\u0E04\u0E23\u0E39\u0E1C\u0E39\u0E49\u0E1D\u0E36\u0E01\u0E2A\u0E2D\u0E19\u0E44\u0E14\u0E49 (\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E23\u0E32\u0E22\u0E0A\u0E37\u0E48\u0E2D\u0E40\u0E14\u0E34\u0E21\u0E44\u0E14\u0E49\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19)" });
          return;
        }
      }
      existingReg = existing;
      removedImages = collectRegImages(existing);
      appState.registrations[idx] = {
        id: editingId,
        schoolId: user.role === "admin" || user.role === "manager" || user.role === "registrar" ? schoolId : existing.schoolId,
        competitionId: compId,
        level,
        students,
        coaches,
        qualifyingSong,
        finalSong
      };
      msg = "\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    } else {
      const newReg = {
        id: `reg-${Date.now()}-${import_crypto2.default.randomBytes(2).toString("hex")}`,
        schoolId,
        competitionId: compId,
        level,
        students,
        coaches,
        qualifyingSong,
        finalSong
      };
      appState.registrations.push(newReg);
      msg = "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    }
    const effectiveSchoolId = existingReg && user.role === "school" ? existingReg.schoolId : schoolId;
    const savedId = editingId || appState.registrations[appState.registrations.length - 1]?.id;
    const oldStudentPhotoSet = new Set((existingReg?.students || []).map((s) => s.photoUrl).filter(Boolean));
    const oldCoachPhotoSet = new Set((existingReg?.coaches || []).map((c) => c.photoUrl).filter(Boolean));
    const latestStudentByName = /* @__PURE__ */ new Map();
    students.forEach((st) => {
      const key = st.name.trim();
      if (key && st.photoUrl && (!existingReg || !oldStudentPhotoSet.has(st.photoUrl))) {
        latestStudentByName.set(key, st.photoUrl);
      }
    });
    const latestCoachByName = /* @__PURE__ */ new Map();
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
    pruneOrphanPersonUploads(30 * 60 * 1e3);
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });
  router.post("/registrations/delete", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager" && user.role !== "registrar" && user.role !== "school") {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E25\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23" });
      return;
    }
    const id = String(req.body?.id || "").trim();
    const idx = appState.registrations.findIndex((r) => r.id === id);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E25\u0E1A" });
      return;
    }
    const target = appState.registrations[idx];
    if (user.role === "school" && target.schoolId !== user.schoolId) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E25\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E02\u0E2D\u0E07\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E2D\u0E37\u0E48\u0E19\u0E44\u0E14\u0E49" });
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
    res.json({ ok: true, message: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/competition/checkin", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager" && user.role !== "registrar") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A \u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 \u0E2B\u0E23\u0E37\u0E2D\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const status = String(req.body?.status || "").trim();
    if (!["checked_in", "pending", "absent"].includes(status)) {
      res.status(400).json({ ok: false, error: "\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E01\u0E32\u0E23\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const regId = String(req.body?.registrationId || "").trim();
    const rawRegIds = Array.isArray(req.body?.registrationIds) ? req.body.registrationIds.map((id) => String(id || "").trim()).filter(Boolean) : [];
    const batchSchoolId = String(req.body?.schoolId || "").trim();
    const batchCompId = String(req.body?.competitionId || "").trim();
    const batchLevel = String(req.body?.level || "").trim();
    const pendingOnly = Boolean(req.body?.pendingOnly);
    let targetRegs = [];
    if (regId) {
      const found = appState.registrations.find((r) => r.id === regId);
      if (found) targetRegs = [found];
    } else if (rawRegIds.length > 0) {
      const idSet = new Set(rawRegIds);
      targetRegs = appState.registrations.filter((r) => idSet.has(r.id));
    } else if (pendingOnly) {
      targetRegs = appState.registrations.filter((r) => {
        if (batchSchoolId && r.schoolId !== batchSchoolId) return false;
        if (batchCompId && batchCompId !== "all" && r.competitionId !== batchCompId) return false;
        if (batchLevel && batchLevel !== "\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14" && String(r.level || "").trim() !== batchLevel) return false;
        const isCheckedIn = Boolean(appState.checkIns[r.id]?.checkedIn);
        const isAbsent = Boolean(appState.absentRegs[r.id]);
        return !isCheckedIn && !isAbsent;
      });
    } else if (batchSchoolId && batchCompId) {
      targetRegs = appState.registrations.filter(
        (r) => r.schoolId === batchSchoolId && r.competitionId === batchCompId && (!batchLevel || batchLevel === "\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14" || String(r.level || "").trim() === batchLevel)
      );
    }
    if (targetRegs.length === 0) {
      res.status(404).json({ ok: false, error: pendingOnly ? "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E17\u0E35\u0E21\u0E17\u0E35\u0E48\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19\u0E15\u0E31\u0E27" : "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19" });
      return;
    }
    if (status === "absent") {
      const lockedReg = targetRegs.find((reg) => {
        const metaKey = `${reg.competitionId}__${reg.level}`;
        return Boolean(appState.evalMeta[metaKey]?.approved);
      });
      if (lockedReg) {
        res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E1B\u0E23\u0E31\u0E1A\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E44\u0E21\u0E48\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E44\u0E14\u0E49" });
        return;
      }
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    targetRegs.forEach((reg) => {
      if (status === "absent") {
        appState.absentRegs[reg.id] = true;
        delete appState.scores[reg.id];
        delete appState.scoreCriteriaDetails[reg.id];
        delete appState.roundScores[reg.id];
        delete appState.roundScoreCriteriaDetails[reg.id];
        delete appState.checkIns[reg.id];
        delete appState.trophyCheckIns[reg.id];
        delete appState.dharmaQuizSheets[reg.id];
        removeRegFromCompetitionOrders(reg.id);
      } else if (status === "checked_in") {
        delete appState.absentRegs[reg.id];
        appState.checkIns[reg.id] = {
          checkedIn: true,
          checkedInAt: nowIso,
          updatedBy: user.displayName
        };
      } else {
        delete appState.absentRegs[reg.id];
        delete appState.checkIns[reg.id];
      }
    });
    saveStore(appState);
    const isBatch = targetRegs.length > 1 || Boolean(batchSchoolId) || pendingOnly;
    const msg = status === "checked_in" ? isBatch ? `\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19\u0E15\u0E31\u0E27\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E1A\u0E1A\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27 (${targetRegs.length} \u0E17\u0E35\u0E21)` : "\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19\u0E15\u0E31\u0E27\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27" : status === "absent" ? pendingOnly ? `\u0E41\u0E08\u0E49\u0E07\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E44\u0E21\u0E48\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E17\u0E35\u0E21\u0E17\u0E35\u0E48\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27 (${targetRegs.length} \u0E17\u0E35\u0E21)` : isBatch ? `\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E44\u0E21\u0E48\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E17\u0E31\u0E49\u0E07\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27 (${targetRegs.length} \u0E17\u0E35\u0E21)` : "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E44\u0E21\u0E48\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27" : isBatch ? `\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19\u0E15\u0E31\u0E27\u0E17\u0E31\u0E49\u0E07\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27 (${targetRegs.length} \u0E17\u0E35\u0E21)` : "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19\u0E15\u0E31\u0E27\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });
  router.post("/trophy/checkin", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager" && user.role !== "registrar") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A \u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 \u0E2B\u0E23\u0E37\u0E2D\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const regId = String(req.body?.registrationId || "").trim();
    const status = String(req.body?.status || "").trim();
    if (!regId) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E23\u0E2B\u0E31\u0E2A\u0E17\u0E35\u0E21" });
      return;
    }
    if (!["registered", "received", "pending"].includes(status)) {
      res.status(400).json({ ok: false, error: "\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E01\u0E32\u0E23\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E02\u0E49\u0E32\u0E23\u0E31\u0E1A\u0E42\u0E25\u0E48\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const reg = appState.registrations.find((r) => r.id === regId);
    if (!reg) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E17\u0E35\u0E21\u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A" });
      return;
    }
    if (appState.absentRegs[regId]) {
      res.status(400).json({ ok: false, error: "\u0E17\u0E35\u0E21\u0E19\u0E35\u0E49\u0E41\u0E08\u0E49\u0E07\u0E44\u0E21\u0E48\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E02\u0E49\u0E32\u0E23\u0E31\u0E1A\u0E42\u0E25\u0E48\u0E44\u0E14\u0E49" });
      return;
    }
    if (status === "pending") {
      delete appState.trophyCheckIns[regId];
      saveStore(appState);
      res.json({
        ok: true,
        message: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E02\u0E49\u0E32\u0E23\u0E31\u0E1A\u0E42\u0E25\u0E48\u0E23\u0E32\u0E07\u0E27\u0E31\u0E25\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
        state: buildClientState(user)
      });
      return;
    }
    const ranked = getRankedEntryForRegistration(regId);
    if (!ranked || ranked.rankNum < 1 || ranked.rankNum > 5) {
      res.status(400).json({
        ok: false,
        error: "\u0E17\u0E35\u0E21\u0E19\u0E35\u0E49\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E1C\u0E25\u0E04\u0E30\u0E41\u0E19\u0E19\u0E15\u0E34\u0E14\u0E25\u0E33\u0E14\u0E31\u0E1A\u0E17\u0E35\u0E48 1\u20135 \u0E43\u0E19\u0E01\u0E34\u0E08\u0E01\u0E23\u0E23\u0E21\u0E41\u0E25\u0E30\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E19\u0E35\u0E49 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E02\u0E49\u0E32\u0E23\u0E31\u0E1A\u0E42\u0E25\u0E48\u0E23\u0E32\u0E07\u0E27\u0E31\u0E25\u0E44\u0E14\u0E49"
      });
      return;
    }
    const recipientName = String(req.body?.recipientName || "").replace(/\s+/g, " ").trim().slice(0, 120);
    const note = String(req.body?.note || "").replace(/\s+/g, " ").trim().slice(0, 250);
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const prev = appState.trophyCheckIns[regId];
    appState.trophyCheckIns[regId] = {
      status,
      checkedIn: true,
      checkedInAt: prev?.checkedInAt || nowIso,
      receivedAt: status === "received" ? prev?.receivedAt || nowIso : void 0,
      updatedBy: user.displayName,
      recipientName: recipientName || prev?.recipientName || void 0,
      note: note || prev?.note || void 0
    };
    saveStore(appState);
    res.json({
      ok: true,
      message: status === "received" ? "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E01\u0E32\u0E23\u0E21\u0E2D\u0E1A\u0E42\u0E25\u0E48\u0E23\u0E32\u0E07\u0E27\u0E31\u0E25\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27" : "\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E02\u0E49\u0E32\u0E23\u0E31\u0E1A\u0E42\u0E25\u0E48\u0E23\u0E32\u0E07\u0E27\u0E31\u0E25\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/visitors/track", (req, res) => {
    const visitorId = String(req.body?.visitorId || "").trim();
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(visitorId)) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E39\u0E49\u0E40\u0E22\u0E35\u0E48\u0E22\u0E21\u0E0A\u0E21\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const countVisit = Boolean(req.body?.countVisit);
    const today = getBangkokDateString();
    if (countedVisitDay !== today) {
      countedVisitDay = today;
      countedVisitIds.clear();
    }
    activeVisitors.set(visitorId, Date.now());
    let statsChanged = false;
    const prev = mergeVisitorStats(appState.visitorStats);
    if (prev.todayDate !== today) {
      prev.todayDate = today;
      prev.todayVisits = prev.dailyCounts[today] || 0;
      statsChanged = true;
    }
    if (countVisit && !countedVisitIds.has(visitorId)) {
      countedVisitIds.add(visitorId);
      prev.totalVisits += 1;
      prev.todayVisits += 1;
      prev.dailyCounts[today] = prev.todayVisits;
      const prunedDaily = {};
      Object.entries(prev.dailyCounts).sort(([a], [b]) => a.localeCompare(b)).slice(-60).forEach(([k, v]) => {
        prunedDaily[k] = v;
      });
      prev.dailyCounts = prunedDaily;
      prev.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      statsChanged = true;
    }
    if (statsChanged) {
      appState.visitorStats = prev;
      scheduleVisitorStatsSave();
    }
    res.json({
      ok: true,
      visitorStats: getClientVisitorStats()
    });
  });
  const gState = globalThis;
  gState.__mbShutdownHook = () => {
    flushVisitorStatsSave();
    for (const client of dharmaSseClients) {
      try {
        client.end();
      } catch {
      }
    }
    dharmaSseClients.clear();
    try {
      backendDriver.close?.();
    } catch {
    }
  };
  router.post("/schedules/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const key = String(req.body?.key || "").trim();
    if (!key) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E2B\u0E31\u0E2A\u0E15\u0E32\u0E23\u0E32\u0E07\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
      return;
    }
    appState.schedules[key] = {
      venue: String(req.body?.venue || "").trim() || EVENT_VENUE_TH,
      dateLabel: String(req.body?.dateLabel || "").trim() || EVENT_DATE_TH,
      timeRange: String(req.body?.timeRange || "").trim() || "08.30 - 12.00 \u0E19.",
      notes: String(req.body?.notes || "").trim()
    };
    saveStore(appState);
    res.json({ ok: true, message: "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E15\u0E32\u0E23\u0E32\u0E07\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/criteria/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const competitionId = String(req.body?.competitionId || "").trim();
    if (!APP_COMPETITIONS.some((c) => c.id === competitionId)) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
      return;
    }
    const items = Array.isArray(req.body?.criteria) ? req.body.criteria : [];
    const cleaned = [];
    items.forEach((it, idx) => {
      const label = String(it?.label || "").trim();
      const max = Number(it?.max || 0);
      if (!label || !Number.isFinite(max) || max <= 0) return;
      const key = String(it?.key || "").trim() || `crit_${competitionId}_${Date.now()}_${idx + 1}`;
      cleaned.push({ key, label, max, maxLabel: `${max} \u0E04\u0E30\u0E41\u0E19\u0E19` });
    });
    if (cleaned.length === 0) {
      res.status(400).json({ ok: false, error: "\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E40\u0E01\u0E13\u0E11\u0E4C\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 1 \u0E02\u0E49\u0E2D" });
      return;
    }
    appState.customCriteriaByComp[competitionId] = cleaned;
    saveStore(appState);
    res.json({ ok: true, message: "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E40\u0E01\u0E13\u0E11\u0E4C\u0E01\u0E32\u0E23\u0E43\u0E2B\u0E49\u0E04\u0E30\u0E41\u0E19\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/criteria/reset", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const competitionId = String(req.body?.competitionId || "").trim();
    if (!APP_COMPETITIONS.some((c) => c.id === competitionId)) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
      return;
    }
    appState.customCriteriaByComp[competitionId] = getDefaultAppCriteria(competitionId);
    saveStore(appState);
    res.json({ ok: true, message: "\u0E04\u0E37\u0E19\u0E04\u0E48\u0E32\u0E40\u0E01\u0E13\u0E11\u0E4C\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/cert-config/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const current = mergeCertNumberConfig(appState.certNumberConfig);
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const merged = mergeCertNumberConfig({
      ...current,
      ...body,
      codes: {
        ...current.codes,
        ...body.codes && typeof body.codes === "object" ? body.codes : {}
      },
      startSeq: {
        ...current.startSeq,
        ...body.startSeq && typeof body.startSeq === "object" ? body.startSeq : {}
      },
      overrides: body.overrides && typeof body.overrides === "object" && !Array.isArray(body.overrides) ? body.overrides : current.overrides
    });
    appState.certNumberConfig = merged;
    saveStore(appState);
    res.json({ ok: true, message: "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E01\u0E32\u0E23\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E40\u0E01\u0E35\u0E22\u0E23\u0E15\u0E34\u0E1A\u0E31\u0E15\u0E23\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/cert-config/override", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const key = String(req.body?.key || "").trim().slice(0, 120);
    if (!key) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E2B\u0E31\u0E2A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E40\u0E01\u0E35\u0E22\u0E23\u0E15\u0E34\u0E1A\u0E31\u0E15\u0E23" });
      return;
    }
    const value = String(req.body?.certNumber || "").replace(/\s+/g, " ").trim().slice(0, 100);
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
      message: value ? "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E40\u0E01\u0E35\u0E22\u0E23\u0E15\u0E34\u0E1A\u0E31\u0E15\u0E23\u0E17\u0E35\u0E48\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E40\u0E2D\u0E07\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27" : "\u0E04\u0E37\u0E19\u0E04\u0E48\u0E32\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E40\u0E01\u0E35\u0E22\u0E23\u0E15\u0E34\u0E1A\u0E31\u0E15\u0E23\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/cert-config/reset", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const clearOverrides = Boolean(req.body?.clearOverrides);
    const def = getDefaultCertNumberConfig();
    const current = mergeCertNumberConfig(appState.certNumberConfig);
    appState.certNumberConfig = clearOverrides ? def : { ...def, overrides: current.overrides };
    saveStore(appState);
    res.json({ ok: true, message: "\u0E04\u0E37\u0E19\u0E04\u0E48\u0E32\u0E23\u0E39\u0E1B\u0E41\u0E1A\u0E1A\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E40\u0E01\u0E35\u0E22\u0E23\u0E15\u0E34\u0E1A\u0E31\u0E15\u0E23\u0E21\u0E32\u0E15\u0E23\u0E10\u0E32\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/admin/schools/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = typeof req.body?.id === "string" && req.body.id.trim() ? req.body.id.trim() : null;
    const schoolCode = String(req.body?.schoolCode || "").trim();
    const name = String(req.body?.name || "").trim().slice(0, 200);
    const director = String(req.body?.director || "").trim().slice(0, 200) || "-";
    const phone = String(req.body?.phone || "").trim().slice(0, 60) || "-";
    const subdistrict = String(req.body?.subdistrict || "").trim().slice(0, 120);
    const district = String(req.body?.district || "").trim().slice(0, 120);
    const province = String(req.body?.province || "").trim().slice(0, 120);
    const postalCode = String(req.body?.postalCode || "").trim().slice(0, 10);
    const password = String(req.body?.password || "").trim();
    if (!schoolCode || !name) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E41\u0E25\u0E30\u0E0A\u0E37\u0E48\u0E2D\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19" });
      return;
    }
    if (postalCode && !/^\d{5}$/.test(postalCode)) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E23\u0E2B\u0E31\u0E2A\u0E44\u0E1B\u0E23\u0E29\u0E13\u0E35\u0E22\u0E4C\u0E40\u0E1B\u0E47\u0E19\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02 5 \u0E2B\u0E25\u0E31\u0E01" });
      return;
    }
    if (appState.schools.some((s) => s.id !== id && s.schoolCode.trim() === schoolCode)) {
      res.status(409).json({ ok: false, error: "\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E19\u0E35\u0E49\u0E21\u0E35\u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    let msg = "";
    if (id) {
      const idx = appState.schools.findIndex((s) => s.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19" });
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
        passwordHash: password ? hashSecret(password) : appState.schools[idx].passwordHash
      };
      msg = "\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    } else {
      const safeSlug = schoolCode.replace(/[^a-zA-Z0-9_-]/g, "") || import_crypto2.default.randomBytes(3).toString("hex");
      appState.schools.push({
        id: `sch-${safeSlug}-${Date.now()}`,
        schoolCode,
        passwordHash: hashSecret(password || "1234"),
        name,
        director,
        phone,
        subdistrict,
        district,
        province,
        postalCode
      });
      msg = "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    }
    saveStore(appState);
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });
  router.post("/school/profile/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "school" || !user.schoolId) {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E17\u0E35\u0E48\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const idx = appState.schools.findIndex((s) => s.id === user.schoolId);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E02\u0E2D\u0E07\u0E17\u0E48\u0E32\u0E19" });
      return;
    }
    const name = String(req.body?.name || "").trim().slice(0, 200);
    const director = String(req.body?.director || "").trim().slice(0, 200);
    const phone = String(req.body?.phone || "").trim().slice(0, 60);
    const subdistrict = String(req.body?.subdistrict || "").trim().slice(0, 120);
    const district = String(req.body?.district || "").trim().slice(0, 120);
    const province = String(req.body?.province || "").trim().slice(0, 120);
    const postalCode = String(req.body?.postalCode || "").trim().slice(0, 10);
    const newPassword = String(req.body?.password || "").trim();
    if (!name || !director) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E0A\u0E37\u0E48\u0E2D\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E41\u0E25\u0E30\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E2D\u0E33\u0E19\u0E27\u0E22\u0E01\u0E32\u0E23\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A\u0E16\u0E49\u0E27\u0E19" });
      return;
    }
    if (!subdistrict || !district || !province || !postalCode) {
      res.status(400).json({
        ok: false,
        error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E17\u0E35\u0E48\u0E2D\u0E22\u0E39\u0E48\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19 (\u0E15\u0E33\u0E1A\u0E25 \u0E2D\u0E33\u0E40\u0E20\u0E2D \u0E08\u0E31\u0E07\u0E2B\u0E27\u0E31\u0E14 \u0E23\u0E2B\u0E31\u0E2A\u0E44\u0E1B\u0E23\u0E29\u0E13\u0E35\u0E22\u0E4C) \u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A\u0E16\u0E49\u0E27\u0E19"
      });
      return;
    }
    if (!/^\d{5}$/.test(postalCode)) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E23\u0E2B\u0E31\u0E2A\u0E44\u0E1B\u0E23\u0E29\u0E13\u0E35\u0E22\u0E4C\u0E40\u0E1B\u0E47\u0E19\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02 5 \u0E2B\u0E25\u0E31\u0E01" });
      return;
    }
    if (newPassword && newPassword.length < 4) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E43\u0E2B\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E04\u0E27\u0E32\u0E21\u0E22\u0E32\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
      return;
    }
    appState.schools[idx] = {
      ...appState.schools[idx],
      name,
      director,
      phone: phone || "-",
      subdistrict,
      district,
      province,
      postalCode,
      passwordHash: newPassword ? hashSecret(newPassword) : appState.schools[idx].passwordHash
    };
    const nextUser = {
      ...user,
      displayName: name
    };
    const nextToken = signAppToken(nextUser);
    setSessionCookie(req, res, nextToken);
    saveStore(appState);
    res.json({
      ok: true,
      token: nextToken,
      message: newPassword ? "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E41\u0E25\u0E30\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27" : "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(nextUser)
    });
  });
  router.post("/admin/schools/delete", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = String(req.body?.id || "").trim();
    const before = appState.schools.length;
    appState.schools = appState.schools.filter((s) => s.id !== id);
    if (appState.schools.length === before) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19" });
      return;
    }
    const removedImages = [];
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
    res.json({ ok: true, message: "\u0E25\u0E1A\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/admin/judges/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = typeof req.body?.id === "string" && req.body.id.trim() ? req.body.id.trim() : null;
    const username = String(req.body?.username || "").trim();
    const password = String(req.body?.password || "").trim();
    const pin = normalizePinDigits(req.body?.pin);
    const name = String(req.body?.name || "").trim();
    const phone = String(req.body?.phone || "").trim().slice(0, 30);
    const phoneLast6 = derivePinFromPhoneLast6(phone);
    const position = String(req.body?.position || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19").trim() || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19";
    const competitionId = normalizeJudgePanelCompetitionId(String(req.body?.competitionId || "comp-1").trim());
    const level = String(req.body?.level || "").trim();
    const schoolId = String(req.body?.schoolId || "").trim();
    const photoUrl = saveImageToUploadFolder(String(req.body?.photoUrl || ""), "judges", "jdg");
    const comp = APP_COMPETITIONS.find((c) => c.id === competitionId);
    if (!comp || !comp.levels.includes(level)) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    if (schoolId && !appState.schools.some((s) => s.id === schoolId)) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01" });
      return;
    }
    if (!username || !name) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01 Username \u0E41\u0E25\u0E30\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    if (pin !== "" && !/^\d{4,6}$/.test(pin)) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E2B\u0E31\u0E2A PIN \u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E2A\u0E41\u0E01\u0E19 QR \u0E15\u0E49\u0E2D\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02 4\u20136 \u0E2B\u0E25\u0E31\u0E01\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    if (appState.judges.some((j) => j.id !== id && j.username.trim() === username)) {
      res.status(409).json({ ok: false, error: "Username \u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49\u0E21\u0E35\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    let oldPhoto = "";
    let msg = "";
    if (id) {
      const idx = appState.judges.findIndex((j) => j.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
        return;
      }
      const prevPhone = String(appState.judges[idx].phone || "").trim();
      const autoPinFromChangedPhone = !pin && phone !== "" && phone !== prevPhone ? phoneLast6 : "";
      const resolvedPin = pin || autoPinFromChangedPhone;
      oldPhoto = appState.judges[idx].photoUrl || "";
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
        pinHash: resolvedPin ? hashSecret(resolvedPin) : appState.judges[idx].pinHash || hashSecret(phoneLast6 || "1234")
      };
      if (resolvedPin) {
        clearJudgePinFailures(id);
      }
      msg = "\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    } else {
      const initialPin = pin || phoneLast6 || "1234";
      appState.judges.push({
        id: `jdg-${Date.now()}-${import_crypto2.default.randomBytes(2).toString("hex")}`,
        username,
        passwordHash: hashSecret(password || "1234"),
        name,
        phone,
        position,
        competitionId,
        level,
        schoolId,
        photoUrl,
        qrToken: generateJudgeQrToken(),
        pinHash: hashSecret(initialPin)
      });
      msg = "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    }
    saveStore(appState);
    if (oldPhoto && oldPhoto !== photoUrl) deleteUploadIfUnused(oldPhoto);
    pruneOrphanPersonUploads(30 * 60 * 1e3);
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });
  router.post("/admin/judges/regenerate-qr", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = String(req.body?.id || "").trim();
    const idx = appState.judges.findIndex((j) => j.id === id);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    appState.judges[idx] = {
      ...appState.judges[idx],
      qrToken: generateJudgeQrToken()
    };
    clearJudgePinFailures(id);
    saveStore(appState);
    res.json({ ok: true, message: "\u0E2D\u0E2D\u0E01\u0E23\u0E2B\u0E31\u0E2A QR \u0E43\u0E2B\u0E21\u0E48\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/admin/judges/delete", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = String(req.body?.id || "").trim();
    const target = appState.judges.find((j) => j.id === id);
    if (!target) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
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
    res.json({ ok: true, message: "\u0E25\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/organizing-committee/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = typeof req.body?.id === "string" && req.body.id.trim() ? req.body.id.trim() : null;
    const name = String(req.body?.name || "").replace(/\s+/g, " ").trim().slice(0, 120);
    const position = String(req.body?.position || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E07\u0E32\u0E19").replace(/\s+/g, " ").trim().slice(0, 120) || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E07\u0E32\u0E19";
    const duty = String(req.body?.duty || "").replace(/\s+/g, " ").trim().slice(0, 200);
    const organization = String(req.body?.organization || "").replace(/\s+/g, " ").trim().slice(0, 180);
    const phone = String(req.body?.phone || "").replace(/\s+/g, " ").trim().slice(0, 30);
    if (!name) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E07\u0E32\u0E19" });
      return;
    }
    const rawPhoto = String(req.body?.photoUrl || "").trim();
    const photoUrl = rawPhoto ? saveImageToUploadFolder(rawPhoto, "judges", "org") : "";
    if (!Array.isArray(appState.organizingCommittee)) {
      appState.organizingCommittee = [];
    }
    let oldPhoto = "";
    let msg = "";
    let savedMember;
    if (id) {
      const idx = appState.organizingCommittee.findIndex((m) => m.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E07\u0E32\u0E19\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E41\u0E01\u0E49\u0E44\u0E02" });
        return;
      }
      oldPhoto = appState.organizingCommittee[idx].photoUrl || "";
      const nextPhoto = photoUrl || (rawPhoto === "" ? "" : oldPhoto);
      savedMember = {
        ...appState.organizingCommittee[idx],
        name,
        position,
        duty,
        organization,
        phone,
        photoUrl: nextPhoto
      };
      appState.organizingCommittee[idx] = savedMember;
      msg = "\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E07\u0E32\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    } else {
      savedMember = {
        id: `org-${Date.now()}-${import_crypto2.default.randomBytes(2).toString("hex")}`,
        name,
        position,
        duty,
        organization,
        phone,
        photoUrl,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      appState.organizingCommittee.push(savedMember);
      msg = "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E23\u0E32\u0E22\u0E0A\u0E37\u0E48\u0E2D\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E07\u0E32\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    }
    saveStore(appState);
    if (oldPhoto && oldPhoto !== savedMember.photoUrl) {
      deleteUploadIfUnused(oldPhoto);
    }
    pruneOrphanPersonUploads(30 * 60 * 1e3);
    res.json({ ok: true, message: msg, member: savedMember, state: buildClientState(user) });
  });
  router.post("/organizing-committee/delete", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = String(req.body?.id || "").trim();
    if (!Array.isArray(appState.organizingCommittee)) {
      appState.organizingCommittee = [];
    }
    const target = appState.organizingCommittee.find((m) => m.id === id);
    if (!target) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E07\u0E32\u0E19\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E25\u0E1A" });
      return;
    }
    appState.organizingCommittee = appState.organizingCommittee.filter((m) => m.id !== id);
    saveStore(appState);
    if (target.photoUrl) deleteUploadIfUnused(target.photoUrl);
    res.json({ ok: true, message: "\u0E25\u0E1A\u0E23\u0E32\u0E22\u0E0A\u0E37\u0E48\u0E2D\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E07\u0E32\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/admin/managers/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = typeof req.body?.id === "string" && req.body.id.trim() ? req.body.id.trim() : null;
    const username = String(req.body?.username || "").trim();
    const password = String(req.body?.password || "").trim();
    const name = String(req.body?.name || "").trim();
    const phone = String(req.body?.phone || "").trim() || "-";
    if (!username || !name) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01 Username \u0E41\u0E25\u0E30\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
      return;
    }
    if (!id && password.length < 4) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
      return;
    }
    if (id && password && password.length < 4) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E43\u0E2B\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
      return;
    }
    if (appState.managers.some((m) => m.id !== id && m.username.trim() === username)) {
      res.status(409).json({ ok: false, error: "Username \u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E19\u0E35\u0E49\u0E21\u0E35\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    let msg = "";
    if (id) {
      const idx = appState.managers.findIndex((m) => m.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
        return;
      }
      appState.managers[idx] = {
        ...appState.managers[idx],
        username,
        name,
        phone,
        passwordHash: password ? hashSecret(password) : appState.managers[idx].passwordHash
      };
      msg = "\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    } else {
      appState.managers.push({
        id: `mgr-${Date.now()}-${import_crypto2.default.randomBytes(2).toString("hex")}`,
        username,
        passwordHash: hashSecret(password),
        name,
        phone
      });
      msg = "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    }
    saveStore(appState);
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });
  router.post("/admin/managers/delete", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = String(req.body?.id || "").trim();
    const before = appState.managers.length;
    appState.managers = appState.managers.filter((m) => m.id !== id);
    if (appState.managers.length === before) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
      return;
    }
    saveStore(appState);
    res.json({ ok: true, message: "\u0E25\u0E1A\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/admin/registrars/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = typeof req.body?.id === "string" && req.body.id.trim() ? req.body.id.trim() : null;
    const username = String(req.body?.username || "").trim();
    const password = String(req.body?.password || "").trim();
    const name = String(req.body?.name || "").trim();
    const phone = String(req.body?.phone || "").trim() || "-";
    if (!username || !name) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01 Username \u0E41\u0E25\u0E30\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19" });
      return;
    }
    if (!id && password.length < 4) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
      return;
    }
    if (id && password && password.length < 4) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E43\u0E2B\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
      return;
    }
    if (appState.registrars.some((r) => r.id !== id && r.username.trim() === username)) {
      res.status(409).json({ ok: false, error: "Username \u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E19\u0E35\u0E49\u0E21\u0E35\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    let msg = "";
    if (id) {
      const idx = appState.registrars.findIndex((r) => r.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19" });
        return;
      }
      appState.registrars[idx] = {
        ...appState.registrars[idx],
        username,
        name,
        phone,
        passwordHash: password ? hashSecret(password) : appState.registrars[idx].passwordHash
      };
      msg = "\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    } else {
      appState.registrars.push({
        id: `regis-${Date.now()}-${import_crypto2.default.randomBytes(2).toString("hex")}`,
        username,
        passwordHash: hashSecret(password),
        name,
        phone
      });
      msg = "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    }
    saveStore(appState);
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });
  router.post("/admin/registrars/delete", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = String(req.body?.id || "").trim();
    const before = appState.registrars.length;
    appState.registrars = appState.registrars.filter((r) => r.id !== id);
    if (appState.registrars.length === before) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19" });
      return;
    }
    saveStore(appState);
    res.json({ ok: true, message: "\u0E25\u0E1A\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/admin/settings", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    if (typeof req.body?.registrationOpen === "boolean") {
      appState.registrationOpen = req.body.registrationOpen;
    }
    if (req.body?.newsTicker && typeof req.body.newsTicker === "object") {
      const nt = req.body.newsTicker;
      appState.newsTicker = {
        enabled: typeof nt.enabled === "boolean" ? nt.enabled : appState.newsTicker.enabled,
        text: typeof nt.text === "string" ? nt.text.replace(/\s+/g, " ").trim().slice(0, 800) : appState.newsTicker.text
      };
    }
    if (typeof req.body?.announcementBoardEnabled === "boolean") {
      appState.announcementBoard = {
        ...mergeAnnouncementBoard(appState.announcementBoard),
        enabled: req.body.announcementBoardEnabled
      };
    }
    if (req.body?.menuPermissions && typeof req.body.menuPermissions === "object") {
      for (const [k, v] of Object.entries(req.body.menuPermissions)) {
        if (Object.prototype.hasOwnProperty.call(appState.menuPermissions, k)) {
          appState.menuPermissions[k] = Boolean(v);
        }
      }
    }
    let refreshedToken;
    if (req.body?.adminCredentials && typeof req.body.adminCredentials === "object") {
      const c = req.body.adminCredentials;
      const curPass = String(c.currentPass || "").trim();
      const newUser = String(c.newUsername || "").trim();
      const newDisplay = String(c.newDisplayName || "").trim();
      const newPass = String(c.newPass || "").trim();
      if (!verifySecret(curPass, appState.adminCredentials.passwordHash)) {
        res.status(400).json({ ok: false, error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E1B\u0E31\u0E08\u0E08\u0E38\u0E1A\u0E31\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
        return;
      }
      if (!newUser) {
        res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49 Admin" });
        return;
      }
      if (newPass && newPass.length < 4) {
        res.status(400).json({ ok: false, error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E43\u0E2B\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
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
      ...refreshedToken ? { token: refreshedToken } : {},
      message: "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E01\u0E32\u0E23\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/admin/backgrounds", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const key = String(req.body?.key || "").trim();
    const allowed = [
      "bannerBgUrl",
      "cardLogoUrl",
      "studentCardBgUrl",
      "coachCardBgUrl",
      "judgeCardBgUrl",
      "organizerCardBgUrl",
      "certBgUrl"
    ];
    if (!allowed.includes(key)) {
      res.status(400).json({ ok: false, error: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E20\u0E32\u0E1E\u0E1E\u0E37\u0E49\u0E19\u0E2B\u0E25\u0E31\u0E07\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const rawVal = String(req.body?.dataUrl || "").trim();
    const oldVal = appState.backgrounds[key] || "";
    if (!rawVal) {
      appState.backgrounds[key] = "";
      saveStore(appState);
      if (oldVal) deleteUploadIfUnused(oldVal);
      res.json({ ok: true, message: "\u0E25\u0E1A\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E\u0E1E\u0E37\u0E49\u0E19\u0E2B\u0E25\u0E31\u0E07\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
      return;
    }
    const savedUrl = saveImageToUploadFolder(rawVal, "backgrounds", `bg_${key}`);
    if (!savedUrl) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E44\u0E1F\u0E25\u0E4C\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E\u0E1E\u0E37\u0E49\u0E19\u0E2B\u0E25\u0E31\u0E07\u0E44\u0E14\u0E49 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E43\u0E0A\u0E49\u0E44\u0E1F\u0E25\u0E4C PNG, JPG, GIF \u0E2B\u0E23\u0E37\u0E2D WebP" });
      return;
    }
    appState.backgrounds[key] = savedUrl;
    saveStore(appState);
    if (oldVal && oldVal !== savedUrl) deleteUploadIfUnused(oldVal);
    res.json({ ok: true, url: savedUrl, message: "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E20\u0E32\u0E1E\u0E1E\u0E37\u0E49\u0E19\u0E2B\u0E25\u0E31\u0E07\u0E25\u0E07\u0E1A\u0E19\u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/admin/documents", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E2B\u0E23\u0E37\u0E2D\u0E25\u0E1A\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E44\u0E14\u0E49" });
      return;
    }
    const key = String(req.body?.key || "").trim();
    if (!DOCUMENT_KEYS.includes(key)) {
      res.status(400).json({ ok: false, error: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const defaults = getDefaultDocuments();
    const oldUrl = appState.documents[key]?.fileUrl || "";
    const currentVisible = appState.documents[key]?.visible !== false;
    const rawDataUrl = String(req.body?.dataUrl || "").trim();
    if (!rawDataUrl) {
      appState.documents[key] = { ...defaults[key], visible: currentVisible };
      saveStore(appState);
      if (oldUrl) deleteUploadIfUnused(oldUrl);
      res.json({
        ok: true,
        message: `\u0E25\u0E1A\u0E44\u0E1F\u0E25\u0E4C\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23 "${defaults[key].title}" \u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27`,
        state: buildClientState(user)
      });
      return;
    }
    const saved = saveDocumentToUploadFolder(rawDataUrl, key);
    if (!saved) {
      res.status(400).json({
        ok: false,
        error: "\u0E23\u0E39\u0E1B\u0E41\u0E1A\u0E1A\u0E44\u0E1F\u0E25\u0E4C\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 \u0E23\u0E2D\u0E07\u0E23\u0E31\u0E1A\u0E40\u0E09\u0E1E\u0E32\u0E30 PDF, PNG, JPG, GIF \u0E2B\u0E23\u0E37\u0E2D WebP (\u0E02\u0E19\u0E32\u0E14\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 15 MB)"
      });
      return;
    }
    const requestedName = String(req.body?.fileName || "").trim();
    const cleanFileName = sanitizeDownloadFilename(requestedName, defaults[key].title, saved.ext);
    appState.documents[key] = {
      key,
      title: defaults[key].title,
      fileUrl: saved.fileUrl,
      fileName: cleanFileName,
      mimeType: saved.mimeType,
      fileSize: saved.fileSize,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      visible: currentVisible,
      downloadCount: 0,
      previewCount: 0
    };
    saveStore(appState);
    if (oldUrl && oldUrl !== saved.fileUrl) deleteUploadIfUnused(oldUrl);
    res.json({
      ok: true,
      message: `\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23 "${defaults[key].title}" \u0E25\u0E07\u0E1A\u0E19\u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27`,
      state: buildClientState(user)
    });
  });
  router.post("/admin/documents/visibility", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E01\u0E32\u0E23\u0E21\u0E2D\u0E07\u0E40\u0E2B\u0E47\u0E19\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E44\u0E14\u0E49" });
      return;
    }
    const key = String(req.body?.key || "").trim();
    if (!DOCUMENT_KEYS.includes(key)) {
      res.status(400).json({ ok: false, error: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    if (typeof req.body?.visible !== "boolean") {
      res.status(400).json({ ok: false, error: "\u0E04\u0E48\u0E32\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E01\u0E32\u0E23\u0E41\u0E2A\u0E14\u0E07\u0E1C\u0E25\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const defaults = getDefaultDocuments();
    const existing = appState.documents[key] || defaults[key];
    appState.documents[key] = {
      ...defaults[key],
      ...existing,
      key,
      title: defaults[key].title,
      visible: req.body.visible
    };
    saveStore(appState);
    res.json({
      ok: true,
      message: `${req.body.visible ? "\u0E40\u0E1B\u0E34\u0E14\u0E41\u0E2A\u0E14\u0E07\u0E1C\u0E25" : "\u0E0B\u0E48\u0E2D\u0E19"}\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 "${defaults[key].title}" \u0E43\u0E19\u0E40\u0E21\u0E19\u0E39\u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27`,
      state: buildClientState(user)
    });
  });
  router.post("/admin/approval", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const metaKey = String(req.body?.metaKey || "").trim();
    const approved = Boolean(req.body?.approved);
    if (!metaKey || !metaKey.includes("__")) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34" });
      return;
    }
    if (approved) {
      const splitIdx = metaKey.indexOf("__");
      const compId = metaKey.slice(0, splitIdx);
      const lvl = metaKey.slice(splitIdx + 2);
      const tieCheck = computeAppTop5Ties(compId, lvl);
      if (tieCheck.hasTop5Tie) {
        res.status(400).json({
          ok: false,
          error: `\u0E1E\u0E1A\u0E04\u0E30\u0E41\u0E19\u0E19\u0E25\u0E33\u0E14\u0E31\u0E1A\u0E17\u0E35\u0E48 1\u20135 \u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19 (${tieCheck.summaryText}) \u0E01\u0E23\u0E38\u0E13\u0E32\u0E41\u0E08\u0E49\u0E07\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E08\u0E31\u0E14\u0E25\u0E33\u0E14\u0E31\u0E1A 1\u20135 \u0E42\u0E14\u0E22\u0E04\u0E30\u0E41\u0E19\u0E19\u0E44\u0E21\u0E48\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19\u0E01\u0E48\u0E2D\u0E19\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E1C\u0E25`
        });
        return;
      }
    }
    const prevMeta = appState.evalMeta[metaKey];
    if (approved) {
      const wasAlreadyApproved = Boolean(prevMeta?.approved);
      appState.evalMeta[metaKey] = {
        ...prevMeta || {},
        status: "completed",
        approved: true,
        approvedAt: wasAlreadyApproved && prevMeta?.approvedAt ? prevMeta.approvedAt : (/* @__PURE__ */ new Date()).toISOString(),
        approvedBy: wasAlreadyApproved && prevMeta?.approvedBy ? prevMeta.approvedBy : user.displayName || "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A"
      };
    } else {
      const nextMeta = {
        ...prevMeta || {},
        status: "judging",
        approved: false
      };
      delete nextMeta.approvedAt;
      delete nextMeta.approvedBy;
      appState.evalMeta[metaKey] = nextMeta;
    }
    saveStore(appState);
    res.json({
      ok: true,
      message: approved ? "\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27" : "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/admin/tie-note", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const regId = String(req.body?.registrationId || "").trim();
    const reg = appState.registrations.find((r) => r.id === regId);
    if (!reg) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E17\u0E35\u0E21\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
      return;
    }
    const metaKey = `${reg.competitionId}__${reg.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E41\u0E01\u0E49\u0E44\u0E02\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38\u0E44\u0E14\u0E49" });
      return;
    }
    const note = String(req.body?.note ?? "").trim().slice(0, 500);
    if (note) {
      appState.tieBreakNotes[regId] = note;
    } else {
      delete appState.tieBreakNotes[regId];
    }
    saveStore(appState);
    res.json({
      ok: true,
      message: note ? "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27" : "\u0E25\u0E1A\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/admin/storage/cleanup", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const removedCount = pruneOrphanPersonUploads(0, true);
    res.json({
      ok: true,
      removedCount,
      message: removedCount > 0 ? `\u0E25\u0E49\u0E32\u0E07\u0E44\u0E1F\u0E25\u0E4C\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E\u0E41\u0E25\u0E30\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E17\u0E35\u0E48\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19\u0E2D\u0E2D\u0E01\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27 (${removedCount} \u0E44\u0E1F\u0E25\u0E4C)` : "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E44\u0E1F\u0E25\u0E4C\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E\u0E40\u0E01\u0E48\u0E32\u0E17\u0E35\u0E48\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19\u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A",
      state: buildClientState(user)
    });
  });
  router.post("/admin/scores/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const competitionId = String(req.body?.competitionId || "").trim();
    const level = String(req.body?.level || "").trim();
    const comp = APP_COMPETITIONS.find((c) => c.id === competitionId);
    if (!comp || !comp.levels.includes(level)) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const metaKey = `${competitionId}__${level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E2B\u0E23\u0E37\u0E2D\u0E41\u0E01\u0E49\u0E44\u0E02\u0E04\u0E30\u0E41\u0E19\u0E19\u0E44\u0E14\u0E49" });
      return;
    }
    const isTwoRound = isTwoRoundCompetition(competitionId);
    const isDharmaQuiz = competitionId === "comp-7";
    const reqRound = req.body?.round === "final" ? "final" : "qualifying";
    const levelJudges = appState.judges.filter(
      (j) => isSameJudgePanelCompetition(j.competitionId, competitionId) && String(j.level || "").trim() === level.trim()
    );
    const assignedJudgeIds = new Set(levelJudges.map((j) => j.id));
    const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];
    const confirmOverwrite = Boolean(req.body?.confirmOverwrite);
    const actor = resolveDharmaActor(user, null);
    if (isDharmaQuiz && !confirmOverwrite) {
      pruneDharmaClaims();
      for (const entry of entries) {
        const regId = String(entry?.registrationId || "").trim();
        const reg = appState.registrations.find((r) => r.id === regId);
        if (!reg || reg.competitionId !== competitionId || String(reg.level || "").trim() !== level.trim()) continue;
        if (appState.absentRegs[regId]) continue;
        const judgeScoresInput = entry?.judgeScores && typeof entry.judgeScores === "object" ? entry.judgeScores : {};
        for (const [judgeId, rawVal] of Object.entries(judgeScoresInput)) {
          const isDharmaDirectAdminKey = judgeId === "admin" || judgeId === "__direct__";
          if (!assignedJudgeIds.has(judgeId) && !isDharmaDirectAdminKey) continue;
          const isBlank = rawVal === "" || rawVal === null || rawVal === void 0;
          const existing = findExistingDharmaGrader(regId);
          const nextRounded = !isBlank && Number.isFinite(Number(rawVal)) ? Number(Number(rawVal).toFixed(2)) : null;
          const valueChanged = isBlank ? existing.hasGraded : !existing.hasGraded || existing.score === null || Math.abs(existing.score - nextRounded) > 1e-3;
          if (!valueChanged) continue;
          const activeClaim = dharmaQuizClaims.get(regId);
          if (activeClaim && activeClaim.actorId !== actor.actorId) {
            const schName = appState.schools.find((s) => s.id === reg.schoolId)?.name || "\u0E17\u0E35\u0E21\u0E19\u0E35\u0E49";
            res.status(409).json({
              ok: false,
              conflict: true,
              conflictType: "in_progress",
              registrationId: regId,
              claim: activeClaim,
              error: `\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E17\u0E31\u0E1A\u0E44\u0E14\u0E49: \u0E02\u0E13\u0E30\u0E19\u0E35\u0E49 "${activeClaim.judgeName}" \u0E01\u0E33\u0E25\u0E31\u0E07\u0E15\u0E23\u0E27\u0E08 "${schName}" \u0E2D\u0E22\u0E39\u0E48`,
              state: buildClientState(user)
            });
            return;
          }
          if (existing.hasGraded && existing.actorId && existing.actorId !== actor.actorId) {
            const schName = appState.schools.find((s) => s.id === reg.schoolId)?.name || "\u0E17\u0E35\u0E21\u0E19\u0E35\u0E49";
            res.status(409).json({
              ok: false,
              conflict: true,
              conflictType: "already_graded",
              registrationId: regId,
              existingGraderName: existing.graderName,
              existingScore: existing.score,
              existingMethod: existing.method,
              error: `"${schName}" \u0E16\u0E39\u0E01\u0E15\u0E23\u0E27\u0E08\u0E41\u0E25\u0E30\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E41\u0E25\u0E49\u0E27\u0E42\u0E14\u0E22 "${existing.graderName}" (${existing.score !== null ? existing.score.toFixed(2) : "-"} \u0E04\u0E30\u0E41\u0E19\u0E19) \u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E17\u0E31\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E44\u0E21\u0E48?`,
              state: buildClientState(user)
            });
            return;
          }
        }
      }
    }
    for (const entry of entries) {
      const regId = String(entry?.registrationId || "").trim();
      const reg = appState.registrations.find((r) => r.id === regId);
      if (!reg || reg.competitionId !== competitionId || String(reg.level || "").trim() !== level.trim()) continue;
      if (appState.absentRegs[regId]) continue;
      const judgeScoresInput = entry?.judgeScores && typeof entry.judgeScores === "object" ? entry.judgeScores : {};
      const judgeById = new Map(levelJudges.map((j) => [j.id, j]));
      for (const [judgeId, rawVal] of Object.entries(judgeScoresInput)) {
        const isDharmaDirectAdminKey = isDharmaQuiz && (judgeId === "admin" || judgeId === "__direct__");
        if (!assignedJudgeIds.has(judgeId) && !isDharmaDirectAdminKey) continue;
        if (!isDharmaDirectAdminKey && (appState.recusedJudges[regId]?.[judgeId] || isJudgeOwnSchoolRestricted(judgeById.get(judgeId), reg))) continue;
        const isBlank = rawVal === "" || rawVal === null || rawVal === void 0;
        if (isBlank) {
          if (isTwoRound) {
            const prevRounds = appState.roundScores[regId] || {};
            if (prevRounds[reqRound]) {
              delete prevRounds[reqRound][judgeId];
            }
            const hasFinal = Object.keys(prevRounds.final || {}).length > 0;
            const activeRound = hasFinal ? "final" : "qualifying";
            appState.scores[regId] = { ...prevRounds[activeRound] || {} };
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
          res.status(400).json({ ok: false, error: "\u0E04\u0E30\u0E41\u0E19\u0E19\u0E15\u0E49\u0E2D\u0E07\u0E2D\u0E22\u0E39\u0E48\u0E23\u0E30\u0E2B\u0E27\u0E48\u0E32\u0E07 0 \u0E16\u0E36\u0E07 100 \u0E04\u0E30\u0E41\u0E19\u0E19" });
          return;
        }
        const rounded = Number(num.toFixed(2));
        if (isTwoRound) {
          const prevRounds = appState.roundScores[regId] || {};
          if (!prevRounds.qualifying && reqRound === "final" && appState.scores[regId] && Object.keys(appState.scores[regId]).length > 0) {
            prevRounds.qualifying = { ...appState.scores[regId] };
          }
          const nextRoundScores = {
            ...prevRounds,
            [reqRound]: { ...prevRounds[reqRound] || {}, [judgeId]: rounded }
          };
          appState.roundScores[regId] = nextRoundScores;
          const hasFinal = Object.keys(nextRoundScores.final || {}).length > 0;
          const activeRound = hasFinal ? "final" : "qualifying";
          appState.scores[regId] = { ...nextRoundScores[activeRound] || {} };
        } else if (isDharmaQuiz) {
          const existingBefore = findExistingDharmaGrader(regId);
          const scoreChanged = !existingBefore.hasGraded || existingBefore.score === null || Math.abs(existingBefore.score - rounded) > 1e-3;
          if (scoreChanged || !existingBefore.hasGraded) {
            const targetGraderId = isDharmaDirectAdminKey ? user.role === "manager" ? "manager" : "admin" : judgeId;
            appState.scores[regId] = { [targetGraderId]: rounded };
            appState.scoreCriteriaDetails[regId] = { [targetGraderId]: { correctAnswers: rounded } };
            delete appState.dharmaQuizSheets[regId];
          }
          dharmaQuizClaims.delete(regId);
        } else {
          appState.scores[regId] = { ...appState.scores[regId] || {}, [judgeId]: rounded };
        }
      }
    }
    const prevMeta = appState.evalMeta[metaKey];
    appState.evalMeta[metaKey] = {
      ...prevMeta || {},
      status: prevMeta?.approved ? "completed" : "judging",
      approved: Boolean(prevMeta?.approved)
    };
    saveStore(appState);
    if (isDharmaQuiz) {
      broadcastDharmaSync();
    }
    res.json({
      ok: true,
      message: isTwoRound ? `\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E1C\u0E25\u0E04\u0E30\u0E41\u0E19\u0E19\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19${reqRound === "final" ? "\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19" : "\u0E23\u0E2D\u0E1A\u0E04\u0E31\u0E14\u0E40\u0E25\u0E37\u0E2D\u0E01"}\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27` : "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E1C\u0E25\u0E04\u0E30\u0E41\u0E19\u0E19\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/judge/scores", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "judge" || !user.judgeId) {
      res.status(403).json({ ok: false, error: "\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E17\u0E35\u0E48\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const judge = appState.judges.find((j) => j.id === user.judgeId);
    if (!judge) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    const reqCompId = typeof req.body?.competitionId === "string" && req.body.competitionId.trim() ? req.body.competitionId.trim() : judge.competitionId;
    if (!isSameJudgePanelCompetition(judge.competitionId, reqCompId)) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E25\u0E07\u0E04\u0E30\u0E41\u0E19\u0E19\u0E43\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E19\u0E35\u0E49" });
      return;
    }
    const targetCompId = reqCompId;
    const metaKey = `${targetCompId}__${judge.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E41\u0E01\u0E49\u0E44\u0E02\u0E04\u0E30\u0E41\u0E19\u0E19\u0E44\u0E14\u0E49" });
      return;
    }
    if (appState.evalMeta[metaKey]?.judgeConfirmations?.[judge.id]?.confirmedAt) {
      res.status(403).json({
        ok: false,
        error: "\u0E17\u0E48\u0E32\u0E19\u0E44\u0E14\u0E49\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E01\u0E32\u0E23\u0E25\u0E07\u0E04\u0E30\u0E41\u0E19\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27 \u0E2B\u0E32\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E41\u0E01\u0E49\u0E44\u0E02\u0E01\u0E23\u0E38\u0E13\u0E32\u0E41\u0E08\u0E49\u0E07\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E1B\u0E25\u0E14\u0E25\u0E47\u0E2D\u0E01"
      });
      return;
    }
    const isTwoRound = isTwoRoundCompetition(targetCompId);
    const reqRound = req.body?.round === "final" ? "final" : "qualifying";
    const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];
    const confirmOverwrite = Boolean(req.body?.confirmOverwrite);
    const actor = resolveDharmaActor(user, judge);
    const criteriaList = targetCompId === "comp-7" ? [{ key: "correctAnswers", label: "\u0E08\u0E33\u0E19\u0E27\u0E19\u0E02\u0E49\u0E2D\u0E2A\u0E2D\u0E1A\u0E17\u0E35\u0E48\u0E15\u0E2D\u0E1A\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 / \u0E04\u0E30\u0E41\u0E19\u0E19", max: 100 }] : appState.customCriteriaByComp[targetCompId] || getDefaultAppCriteria(targetCompId);
    if (targetCompId === "comp-7" && !confirmOverwrite) {
      pruneDharmaClaims();
      for (const entry of entries) {
        const regId = String(entry?.registrationId || "").trim();
        const reg = appState.registrations.find((r) => r.id === regId);
        if (!reg || reg.competitionId !== targetCompId || reg.level !== judge.level) continue;
        if (appState.absentRegs[regId] || appState.recusedJudges[regId]?.[judge.id]) continue;
        const rawCriteria = entry?.criteria && typeof entry.criteria === "object" ? entry.criteria : {};
        const rawVal = rawCriteria.correctAnswers;
        const hasVal = rawVal !== "" && rawVal !== void 0 && rawVal !== null && !Number.isNaN(Number(rawVal));
        if (!hasVal) continue;
        const activeClaim = dharmaQuizClaims.get(regId);
        if (activeClaim && activeClaim.actorId !== actor.actorId) {
          const schName = appState.schools.find((s) => s.id === reg.schoolId)?.name || "\u0E17\u0E35\u0E21\u0E19\u0E35\u0E49";
          res.status(409).json({
            ok: false,
            conflict: true,
            conflictType: "in_progress",
            registrationId: regId,
            claim: activeClaim,
            error: `\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E17\u0E31\u0E1A\u0E44\u0E14\u0E49: \u0E02\u0E13\u0E30\u0E19\u0E35\u0E49 "${activeClaim.judgeName}" \u0E01\u0E33\u0E25\u0E31\u0E07\u0E15\u0E23\u0E27\u0E08 "${schName}" \u0E2D\u0E22\u0E39\u0E48`,
            state: buildClientState(user)
          });
          return;
        }
        const existing = findExistingDharmaGrader(regId);
        if (existing.hasGraded && existing.actorId !== actor.actorId) {
          const schName = appState.schools.find((s) => s.id === reg.schoolId)?.name || "\u0E17\u0E35\u0E21\u0E19\u0E35\u0E49";
          res.status(409).json({
            ok: false,
            conflict: true,
            conflictType: "already_graded",
            registrationId: regId,
            existingGraderName: existing.graderName,
            existingScore: existing.score,
            existingMethod: existing.method,
            error: `"${schName}" \u0E16\u0E39\u0E01\u0E15\u0E23\u0E27\u0E08\u0E41\u0E25\u0E30\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E04\u0E30\u0E41\u0E19\u0E19\u0E41\u0E25\u0E49\u0E27\u0E42\u0E14\u0E22 "${existing.graderName}" (${existing.score !== null ? existing.score.toFixed(2) : "-"} \u0E04\u0E30\u0E41\u0E19\u0E19) \u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E17\u0E31\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E44\u0E21\u0E48?`,
            state: buildClientState(user)
          });
          return;
        }
      }
    }
    for (const entry of entries) {
      const regId = String(entry?.registrationId || "").trim();
      const reg = appState.registrations.find((r) => r.id === regId);
      if (!reg || reg.competitionId !== targetCompId || reg.level !== judge.level) continue;
      if (isJudgeOwnSchoolRestricted(judge, reg)) {
        res.status(403).json({
          ok: false,
          error: "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E17\u0E35\u0E48\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E14\u0E35\u0E22\u0E27\u0E01\u0E31\u0E1A\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E25\u0E07\u0E04\u0E30\u0E41\u0E19\u0E19\u0E43\u0E2B\u0E49\u0E17\u0E35\u0E21\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E02\u0E2D\u0E07\u0E15\u0E19\u0E40\u0E2D\u0E07 (\u0E22\u0E01\u0E40\u0E27\u0E49\u0E19\u0E01\u0E34\u0E08\u0E01\u0E23\u0E23\u0E21\u0E15\u0E2D\u0E1A\u0E1B\u0E31\u0E0D\u0E2B\u0E32\u0E18\u0E23\u0E23\u0E21\u0E30)"
        });
        return;
      }
      if (appState.absentRegs[regId] || appState.recusedJudges[regId]?.[judge.id]) continue;
      if (!appState.checkIns[regId]?.checkedIn) {
        res.status(400).json({
          ok: false,
          error: "\u0E19\u0E31\u0E01\u0E40\u0E23\u0E35\u0E22\u0E19 / \u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19 \u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E01\u0E31\u0E1A\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48"
        });
        return;
      }
      const rawCriteria = entry?.criteria && typeof entry.criteria === "object" ? entry.criteria : {};
      const detailOut = {};
      let total = 0;
      let hasAny = false;
      for (const crit of criteriaList) {
        const rawVal = rawCriteria[crit.key];
        if (rawVal !== "" && rawVal !== void 0 && rawVal !== null && !Number.isNaN(Number(rawVal))) {
          const clamped = Math.max(0, Math.min(Number(crit.max || 100), Number(rawVal)));
          const rounded = Number(clamped.toFixed(2));
          detailOut[crit.key] = rounded;
          total += rounded;
          hasAny = true;
        }
      }
      if (hasAny) {
        if (total > 100) {
          res.status(400).json({ ok: false, error: "\u0E04\u0E30\u0E41\u0E19\u0E19\u0E23\u0E27\u0E21\u0E15\u0E49\u0E2D\u0E07\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 100 \u0E04\u0E30\u0E41\u0E19\u0E19" });
          return;
        }
        const totalRounded = Number(total.toFixed(2));
        if (isTwoRound) {
          const prevRounds = appState.roundScores[regId] || {};
          const prevRoundDetails = appState.roundScoreCriteriaDetails[regId] || {};
          if (!prevRounds.qualifying && reqRound === "final" && appState.scores[regId] && Object.keys(appState.scores[regId]).length > 0) {
            prevRounds.qualifying = { ...appState.scores[regId] };
            if (appState.scoreCriteriaDetails[regId]) {
              prevRoundDetails.qualifying = { ...appState.scoreCriteriaDetails[regId] };
            }
          }
          const nextRoundScores = {
            ...prevRounds,
            [reqRound]: { ...prevRounds[reqRound] || {}, [judge.id]: totalRounded }
          };
          const nextRoundDetails = {
            ...prevRoundDetails,
            [reqRound]: { ...prevRoundDetails[reqRound] || {}, [judge.id]: detailOut }
          };
          appState.roundScores[regId] = nextRoundScores;
          appState.roundScoreCriteriaDetails[regId] = nextRoundDetails;
          const hasFinal = Object.keys(nextRoundScores.final || {}).length > 0;
          const activeLatestRound = hasFinal ? "final" : "qualifying";
          appState.scores[regId] = { ...nextRoundScores[activeLatestRound] || {} };
          appState.scoreCriteriaDetails[regId] = { ...nextRoundDetails[activeLatestRound] || {} };
        } else if (targetCompId === "comp-7") {
          appState.scores[regId] = { [judge.id]: totalRounded };
          appState.scoreCriteriaDetails[regId] = { [judge.id]: detailOut };
          delete appState.dharmaQuizSheets[regId];
          dharmaQuizClaims.delete(regId);
        } else {
          appState.scores[regId] = { ...appState.scores[regId] || {}, [judge.id]: totalRounded };
          appState.scoreCriteriaDetails[regId] = {
            ...appState.scoreCriteriaDetails[regId] || {},
            [judge.id]: detailOut
          };
        }
      }
    }
    const prevMeta = appState.evalMeta[metaKey];
    appState.evalMeta[metaKey] = {
      ...prevMeta || {},
      status: prevMeta?.approved ? "completed" : "judging",
      approved: Boolean(prevMeta?.approved)
    };
    saveStore(appState);
    if (targetCompId === "comp-7") {
      broadcastDharmaSync();
    }
    res.json({
      ok: true,
      message: isTwoRound ? `\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E04\u0E30\u0E41\u0E19\u0E19${reqRound === "final" ? "\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19" : "\u0E23\u0E2D\u0E1A\u0E04\u0E31\u0E14\u0E40\u0E25\u0E37\u0E2D\u0E01"}\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27 (\u0E2D\u0E31\u0E1B\u0E40\u0E14\u0E15\u0E1C\u0E25\u0E04\u0E30\u0E41\u0E19\u0E19\u0E25\u0E48\u0E32\u0E2A\u0E38\u0E14\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E1C\u0E25\u0E41\u0E25\u0E49\u0E27)` : "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E04\u0E30\u0E41\u0E19\u0E19\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/dharma-quiz/config", (req, res) => {
    const user = getSessionFromReq(req, true);
    let judge;
    if (user.role === "judge" && user.judgeId) {
      judge = appState.judges.find((j) => j.id === user.judgeId);
    }
    const isAllowed = user.role === "admin" || user.role === "manager" || user.role === "judge" && judge?.competitionId === "comp-7" && isChairmanJudgePosition(judge.position);
    if (!isAllowed) {
      res.status(403).json({
        ok: false,
        error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A \u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 \u0E2B\u0E23\u0E37\u0E2D\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E01\u0E34\u0E08\u0E01\u0E23\u0E23\u0E21\u0E15\u0E2D\u0E1A\u0E1B\u0E31\u0E0D\u0E2B\u0E32\u0E18\u0E23\u0E23\u0E21\u0E30\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32\u0E40\u0E09\u0E25\u0E22\u0E44\u0E14\u0E49"
      });
      return;
    }
    const comp = APP_COMPETITIONS.find((c) => c.id === "comp-7");
    const level = user.role === "judge" && judge ? String(judge.level || "").trim() : String(req.body?.level || "").trim();
    if (!comp || !comp.levels.includes(level)) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E02\u0E2D\u0E07\u0E01\u0E34\u0E08\u0E01\u0E23\u0E23\u0E21\u0E15\u0E2D\u0E1A\u0E1B\u0E31\u0E0D\u0E2B\u0E32\u0E18\u0E23\u0E23\u0E21\u0E30\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const metaKey = `comp-7__${level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E41\u0E01\u0E49\u0E44\u0E02\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E41\u0E25\u0E30\u0E40\u0E09\u0E25\u0E22\u0E44\u0E14\u0E49" });
      return;
    }
    const normalizedConfig = normalizeDharmaQuizConfig({
      questionCount: req.body?.questionCount,
      pointsPerQuestion: req.body?.pointsPerQuestion,
      choiceStyle: req.body?.choiceStyle,
      answerKey: req.body?.answerKey,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedBy: user.displayName
    });
    if (Number((normalizedConfig.questionCount * normalizedConfig.pointsPerQuestion).toFixed(2)) > 100) {
      res.status(400).json({
        ok: false,
        error: `\u0E04\u0E30\u0E41\u0E19\u0E19\u0E40\u0E15\u0E47\u0E21\u0E23\u0E27\u0E21 (${normalizedConfig.questionCount} \xD7 ${normalizedConfig.pointsPerQuestion} = ${(normalizedConfig.questionCount * normalizedConfig.pointsPerQuestion).toFixed(2)}) \u0E15\u0E49\u0E2D\u0E07\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 100 \u0E04\u0E30\u0E41\u0E19\u0E19`
      });
      return;
    }
    appState.dharmaQuizConfigs[metaKey] = normalizedConfig;
    let regradedCount = 0;
    appState.registrations.forEach((reg) => {
      if (reg.competitionId !== "comp-7" || String(reg.level || "").trim() !== level) return;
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
        score: regraded.score
      };
      const graderId = existingSheet.gradedByJudgeId || "admin";
      appState.scores[reg.id] = { [graderId]: regraded.score };
      appState.scoreCriteriaDetails[reg.id] = { [graderId]: { correctAnswers: regraded.score } };
      regradedCount += 1;
    });
    saveStore(appState);
    broadcastDharmaSync();
    const keyCount = normalizedConfig.answerKey.filter(Boolean).length;
    res.json({
      ok: true,
      message: regradedCount > 0 ? `\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29\u0E04\u0E33\u0E15\u0E2D\u0E1A (${normalizedConfig.questionCount} \u0E02\u0E49\u0E2D \u2022 \u0E40\u0E09\u0E25\u0E22 ${keyCount} \u0E02\u0E49\u0E2D) \u0E41\u0E25\u0E30\u0E15\u0E23\u0E27\u0E08\u0E04\u0E30\u0E41\u0E19\u0E19\u0E43\u0E2B\u0E21\u0E48\u0E43\u0E2B\u0E49 ${regradedCount} \u0E17\u0E35\u0E21\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27` : `\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29\u0E04\u0E33\u0E15\u0E2D\u0E1A (${normalizedConfig.questionCount} \u0E02\u0E49\u0E2D \u2022 \u0E40\u0E09\u0E25\u0E22 ${keyCount} \u0E02\u0E49\u0E2D) \u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27`,
      state: buildClientState(user)
    });
  });
  router.post("/dharma-quiz/grade", (req, res) => {
    const user = getSessionFromReq(req, true);
    let judge;
    if (user.role === "judge" && user.judgeId) {
      judge = appState.judges.find((j) => j.id === user.judgeId);
    }
    const isAllowed = user.role === "admin" || user.role === "manager" || user.role === "judge" && judge?.competitionId === "comp-7";
    if (!isAllowed) {
      res.status(403).json({
        ok: false,
        error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E01\u0E34\u0E08\u0E01\u0E23\u0E23\u0E21\u0E15\u0E2D\u0E1A\u0E1B\u0E31\u0E0D\u0E2B\u0E32\u0E18\u0E23\u0E23\u0E21\u0E30 \u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 \u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48\u0E15\u0E23\u0E27\u0E08\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E44\u0E14\u0E49"
      });
      return;
    }
    const regId = String(req.body?.registrationId || "").trim();
    const reg = appState.registrations.find((r) => r.id === regId);
    if (!reg || reg.competitionId !== "comp-7") {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E17\u0E35\u0E21\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E01\u0E34\u0E08\u0E01\u0E23\u0E23\u0E21\u0E15\u0E2D\u0E1A\u0E1B\u0E31\u0E0D\u0E2B\u0E32\u0E18\u0E23\u0E23\u0E21\u0E30" });
      return;
    }
    if (user.role === "judge" && judge && String(reg.level || "").trim() !== String(judge.level || "").trim()) {
      res.status(403).json({ ok: false, error: "\u0E17\u0E48\u0E32\u0E19\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E23\u0E31\u0E1A\u0E21\u0E2D\u0E1A\u0E2B\u0E21\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E15\u0E23\u0E27\u0E08\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E19\u0E35\u0E49" });
      return;
    }
    const metaKey = `comp-7__${reg.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E41\u0E01\u0E49\u0E44\u0E02\u0E1C\u0E25\u0E15\u0E23\u0E27\u0E08\u0E44\u0E14\u0E49" });
      return;
    }
    if (user.role === "judge" && judge && appState.evalMeta[metaKey]?.judgeConfirmations?.[judge.id]?.confirmedAt) {
      res.status(403).json({
        ok: false,
        error: "\u0E17\u0E48\u0E32\u0E19\u0E44\u0E14\u0E49\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E01\u0E32\u0E23\u0E25\u0E07\u0E04\u0E30\u0E41\u0E19\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27 \u0E2B\u0E32\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E41\u0E01\u0E49\u0E44\u0E02\u0E01\u0E23\u0E38\u0E13\u0E32\u0E41\u0E08\u0E49\u0E07\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E1B\u0E25\u0E14\u0E25\u0E47\u0E2D\u0E01"
      });
      return;
    }
    if (appState.absentRegs[reg.id]) {
      res.status(400).json({ ok: false, error: "\u0E17\u0E35\u0E21\u0E19\u0E35\u0E49\u0E16\u0E39\u0E01\u0E41\u0E08\u0E49\u0E07\u0E44\u0E21\u0E48\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    if (user.role === "judge" && judge) {
      if (appState.recusedJudges[reg.id]?.[judge.id]) {
        res.status(403).json({ ok: false, error: "\u0E17\u0E48\u0E32\u0E19\u0E16\u0E39\u0E01\u0E08\u0E33\u0E01\u0E31\u0E14\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E43\u0E19\u0E01\u0E32\u0E23\u0E15\u0E23\u0E27\u0E08\u0E17\u0E35\u0E21\u0E19\u0E35\u0E49" });
        return;
      }
      if (!appState.checkIns[reg.id]?.checkedIn) {
        res.status(400).json({
          ok: false,
          error: "\u0E19\u0E31\u0E01\u0E40\u0E23\u0E35\u0E22\u0E19 / \u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19 \u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E01\u0E31\u0E1A\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48"
        });
        return;
      }
    }
    const cfg = appState.dharmaQuizConfigs[metaKey];
    if (!cfg || !Array.isArray(cfg.answerKey) || cfg.answerKey.filter(Boolean).length === 0) {
      res.status(400).json({
        ok: false,
        error: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E41\u0E25\u0E30\u0E40\u0E09\u0E25\u0E22\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E19\u0E35\u0E49 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32\u0E40\u0E09\u0E25\u0E22\u0E01\u0E48\u0E2D\u0E19\u0E2B\u0E23\u0E37\u0E2D\u0E43\u0E0A\u0E49\u0E01\u0E32\u0E23\u0E01\u0E23\u0E2D\u0E01\u0E04\u0E30\u0E41\u0E19\u0E19\u0E1B\u0E01\u0E15\u0E34"
      });
      return;
    }
    const rawAnswers = Array.isArray(req.body?.answers) ? req.body.answers : [];
    const graded = gradeDharmaQuizAnswers(cfg, rawAnswers);
    if (graded.answeredCount === 0) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E04\u0E35\u0E22\u0E4C\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 1 \u0E02\u0E49\u0E2D\u0E01\u0E48\u0E2D\u0E19\u0E15\u0E23\u0E27\u0E08\u0E41\u0E25\u0E30\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E04\u0E30\u0E41\u0E19\u0E19" });
      return;
    }
    const confirmOverwrite = Boolean(req.body?.confirmOverwrite);
    const preventDuplicateSameGrader = Boolean(req.body?.preventDuplicateSameGrader);
    const actor = resolveDharmaActor(user, judge);
    if (!confirmOverwrite) {
      pruneDharmaClaims();
      const activeClaim = dharmaQuizClaims.get(reg.id);
      if (activeClaim && activeClaim.actorId !== actor.actorId) {
        const schName = appState.schools.find((s) => s.id === reg.schoolId)?.name || "\u0E17\u0E35\u0E21\u0E19\u0E35\u0E49";
        res.status(409).json({
          ok: false,
          conflict: true,
          conflictType: "in_progress",
          registrationId: reg.id,
          claim: activeClaim,
          error: `\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E17\u0E31\u0E1A\u0E44\u0E14\u0E49: \u0E02\u0E13\u0E30\u0E19\u0E35\u0E49 "${activeClaim.judgeName}" \u0E01\u0E33\u0E25\u0E31\u0E07\u0E15\u0E23\u0E27\u0E08 "${schName}" \u0E2D\u0E22\u0E39\u0E48`,
          state: buildClientState(user)
        });
        return;
      }
      const existing = findExistingDharmaGrader(reg.id);
      if (existing.hasGraded && (existing.actorId && existing.actorId !== actor.actorId || preventDuplicateSameGrader)) {
        const schName = appState.schools.find((s) => s.id === reg.schoolId)?.name || "\u0E17\u0E35\u0E21\u0E19\u0E35\u0E49";
        res.status(409).json({
          ok: false,
          conflict: true,
          conflictType: "already_graded",
          registrationId: reg.id,
          existingGraderName: existing.graderName,
          existingScore: existing.score,
          existingMethod: existing.method,
          existingGradedAt: existing.gradedAt,
          error: `"${schName}" \u0E16\u0E39\u0E01\u0E15\u0E23\u0E27\u0E08\u0E41\u0E25\u0E30\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E04\u0E30\u0E41\u0E19\u0E19\u0E41\u0E25\u0E49\u0E27\u0E42\u0E14\u0E22 "${existing.graderName}" (${existing.score !== null ? existing.score.toFixed(2) : "-"} \u0E04\u0E30\u0E41\u0E19\u0E19) \u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E17\u0E31\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E44\u0E21\u0E48?`,
          state: buildClientState(user)
        });
        return;
      }
    }
    const levelJudges = appState.judges.filter(
      (j) => j.competitionId === "comp-7" && String(j.level || "").trim() === String(reg.level || "").trim()
    );
    const reqGraderId = typeof req.body?.graderJudgeId === "string" ? req.body.graderJudgeId.trim() : "";
    const graderId = user.role === "judge" && judge ? judge.id : levelJudges.some((j) => j.id === reqGraderId) ? reqGraderId : levelJudges.find((j) => isChairmanJudgePosition(j.position))?.id || levelJudges[0]?.id || "admin";
    const graderName = user.role === "judge" && judge ? judge.name : `${user.displayName || (user.role === "manager" ? "\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" : "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A")}`;
    const sheetRecord = {
      answers: graded.answers,
      correctCount: graded.correctCount,
      answeredCount: graded.answeredCount,
      totalQuestions: cfg.questionCount,
      pointsPerQuestion: cfg.pointsPerQuestion,
      score: graded.score,
      gradedByJudgeId: graderId,
      gradedByActorId: actor.actorId,
      gradedByName: graderName,
      gradedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    appState.dharmaQuizSheets[reg.id] = sheetRecord;
    appState.scores[reg.id] = { [graderId]: graded.score };
    appState.scoreCriteriaDetails[reg.id] = { [graderId]: { correctAnswers: graded.score } };
    dharmaQuizClaims.delete(reg.id);
    const prevMeta = appState.evalMeta[metaKey];
    appState.evalMeta[metaKey] = {
      ...prevMeta || {},
      status: prevMeta?.approved ? "completed" : "judging",
      approved: Boolean(prevMeta?.approved)
    };
    saveStore(appState);
    broadcastDharmaSync();
    res.json({
      ok: true,
      message: `\u0E15\u0E23\u0E27\u0E08\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22: \u0E15\u0E2D\u0E1A\u0E16\u0E39\u0E01 ${graded.correctCount}/${cfg.questionCount} \u0E02\u0E49\u0E2D (${graded.score} \u0E04\u0E30\u0E41\u0E19\u0E19)`,
      sheet: sheetRecord,
      state: buildClientState(user)
    });
  });
  router.get("/dharma-quiz/live-status", (req, res) => {
    const user = getSessionFromReq(req, false);
    let judge;
    if (user.role === "judge" && user.judgeId) {
      judge = appState.judges.find((j) => j.id === user.judgeId);
    }
    const isAllowed = user.role === "admin" || user.role === "manager" || user.role === "judge" && judge?.competitionId === "comp-7";
    if (!isAllowed) {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E2D\u0E1A\u0E1B\u0E31\u0E0D\u0E2B\u0E32\u0E18\u0E23\u0E23\u0E21\u0E30 \u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 \u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    res.json({ ok: true, ...buildDharmaLivePayload() });
  });
  router.get("/dharma-quiz/stream", (req, res) => {
    const user = getSessionFromReq(req, false);
    let judge;
    if (user.role === "judge" && user.judgeId) {
      judge = appState.judges.find((j) => j.id === user.judgeId);
    }
    const isAllowed = user.role === "admin" || user.role === "manager" || user.role === "judge" && judge?.competitionId === "comp-7";
    if (!isAllowed) {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E2D\u0E1A\u0E1B\u0E31\u0E0D\u0E2B\u0E32\u0E18\u0E23\u0E23\u0E21\u0E30 \u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 \u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    if (typeof res.flushHeaders === "function") {
      res.flushHeaders();
    }
    dharmaSseClients.add(res);
    res.write(`event: dharma-sync
data: ${JSON.stringify(buildDharmaLivePayload())}

`);
    const keepaliveTimer = setInterval(() => {
      try {
        res.write(": keepalive\n\n");
      } catch {
        clearInterval(keepaliveTimer);
        dharmaSseClients.delete(res);
      }
    }, 2e4);
    if (typeof keepaliveTimer.unref === "function") {
      keepaliveTimer.unref();
    }
    req.on("close", () => {
      clearInterval(keepaliveTimer);
      dharmaSseClients.delete(res);
    });
  });
  router.post("/dharma-quiz/claim", (req, res) => {
    const user = getSessionFromReq(req, true);
    let judge;
    if (user.role === "judge" && user.judgeId) {
      judge = appState.judges.find((j) => j.id === user.judgeId);
    }
    const isAllowed = user.role === "admin" || user.role === "manager" || user.role === "judge" && judge?.competitionId === "comp-7";
    if (!isAllowed) {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E2D\u0E1A\u0E1B\u0E31\u0E0D\u0E2B\u0E32\u0E18\u0E23\u0E23\u0E21\u0E30 \u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 \u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const regId = String(req.body?.registrationId || "").trim();
    const reg = appState.registrations.find((r) => r.id === regId);
    if (!reg || reg.competitionId !== "comp-7") {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E17\u0E35\u0E21\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E01\u0E34\u0E08\u0E01\u0E23\u0E23\u0E21\u0E15\u0E2D\u0E1A\u0E1B\u0E31\u0E0D\u0E2B\u0E32\u0E18\u0E23\u0E23\u0E21\u0E30" });
      return;
    }
    if (user.role === "judge" && judge && String(reg.level || "").trim() !== String(judge.level || "").trim()) {
      res.status(403).json({ ok: false, error: "\u0E17\u0E48\u0E32\u0E19\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E23\u0E31\u0E1A\u0E21\u0E2D\u0E1A\u0E2B\u0E21\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E15\u0E23\u0E27\u0E08\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E19\u0E35\u0E49" });
      return;
    }
    const metaKey = `comp-7__${reg.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    if (appState.absentRegs[reg.id]) {
      res.status(400).json({ ok: false, error: "\u0E17\u0E35\u0E21\u0E19\u0E35\u0E49\u0E16\u0E39\u0E01\u0E41\u0E08\u0E49\u0E07\u0E44\u0E21\u0E48\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    if (user.role === "judge" && judge) {
      if (appState.recusedJudges[reg.id]?.[judge.id]) {
        res.status(403).json({ ok: false, error: "\u0E17\u0E48\u0E32\u0E19\u0E16\u0E39\u0E01\u0E08\u0E33\u0E01\u0E31\u0E14\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E43\u0E19\u0E01\u0E32\u0E23\u0E15\u0E23\u0E27\u0E08\u0E17\u0E35\u0E21\u0E19\u0E35\u0E49" });
        return;
      }
      if (!appState.checkIns[reg.id]?.checkedIn) {
        res.status(400).json({
          ok: false,
          error: "\u0E19\u0E31\u0E01\u0E40\u0E23\u0E35\u0E22\u0E19 / \u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19 \u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E01\u0E31\u0E1A\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48"
        });
        return;
      }
    }
    pruneDharmaClaims();
    const actor = resolveDharmaActor(user, judge);
    const forceTakeover = Boolean(req.body?.forceTakeover);
    const modeRaw = String(req.body?.mode || "sheet");
    const mode = modeRaw === "scan" ? "scan" : modeRaw === "manual" ? "manual" : "sheet";
    const existingClaim = dharmaQuizClaims.get(reg.id);
    if (existingClaim && existingClaim.actorId !== actor.actorId && !forceTakeover) {
      const schName = appState.schools.find((s) => s.id === reg.schoolId)?.name || "\u0E17\u0E35\u0E21\u0E19\u0E35\u0E49";
      res.status(409).json({
        ok: false,
        conflict: true,
        conflictType: "in_progress",
        registrationId: reg.id,
        claim: existingClaim,
        error: `\u0E02\u0E13\u0E30\u0E19\u0E35\u0E49 "${existingClaim.judgeName}" \u0E01\u0E33\u0E25\u0E31\u0E07\u0E15\u0E23\u0E27\u0E08 "${schName}" \u0E2D\u0E22\u0E39\u0E48`,
        dharmaQuizClaims: getClientDharmaClaims()
      });
      return;
    }
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const nextClaim = {
      registrationId: reg.id,
      actorId: actor.actorId,
      judgeId: actor.judgeId,
      judgeName: actor.judgeName,
      mode,
      claimedAt: existingClaim && existingClaim.actorId === actor.actorId ? existingClaim.claimedAt : nowIso,
      updatedAt: nowIso,
      expiresAt: nowMs + DHARMA_CLAIM_TTL_MS
    };
    const wasSameActorAndMode = Boolean(existingClaim) && existingClaim.actorId === nextClaim.actorId && existingClaim.mode === nextClaim.mode;
    dharmaQuizClaims.set(reg.id, nextClaim);
    if (!wasSameActorAndMode) {
      broadcastDharmaSync();
    }
    res.json({
      ok: true,
      claim: nextClaim,
      dharmaQuizClaims: getClientDharmaClaims()
    });
  });
  router.post("/dharma-quiz/release", (req, res) => {
    const user = getSessionFromReq(req, false);
    let judge;
    if (user.role === "judge" && user.judgeId) {
      judge = appState.judges.find((j) => j.id === user.judgeId);
    }
    const isAllowed = user.role === "admin" || user.role === "manager" || user.role === "judge" && judge?.competitionId === "comp-7";
    if (!isAllowed) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23" });
      return;
    }
    pruneDharmaClaims();
    const actor = resolveDharmaActor(user, judge);
    let changed = false;
    if (req.body?.releaseAllMine) {
      changed = releaseDharmaClaimsByActor(actor.actorId);
    } else {
      const ids = Array.isArray(req.body?.registrationIds) ? req.body.registrationIds.map((x) => String(x || "").trim()).filter(Boolean) : req.body?.registrationId ? [String(req.body.registrationId).trim()] : [];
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
      dharmaQuizClaims: getClientDharmaClaims()
    });
  });
  router.post("/judge/recuse", (_req, res) => {
    res.status(403).json({
      ok: false,
      error: "\u0E23\u0E30\u0E1A\u0E1A\u0E08\u0E33\u0E01\u0E31\u0E14\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E01\u0E32\u0E23\u0E25\u0E07\u0E04\u0E30\u0E41\u0E19\u0E19\u0E17\u0E35\u0E21\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E02\u0E2D\u0E07\u0E15\u0E19\u0E40\u0E2D\u0E07\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34 (\u0E22\u0E01\u0E40\u0E27\u0E49\u0E19\u0E01\u0E34\u0E08\u0E01\u0E23\u0E23\u0E21\u0E15\u0E2D\u0E1A\u0E1B\u0E31\u0E0D\u0E2B\u0E32\u0E18\u0E23\u0E23\u0E21\u0E30) \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E1B\u0E23\u0E31\u0E1A\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E14\u0E49\u0E27\u0E22\u0E15\u0E19\u0E40\u0E2D\u0E07\u0E44\u0E14\u0E49"
    });
  });
  router.post("/judge/complete", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "judge" || !user.judgeId) {
      res.status(403).json({ ok: false, error: "\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E17\u0E35\u0E48\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const judge = appState.judges.find((j) => j.id === user.judgeId);
    if (!judge) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    const isChairman = judge.position.includes("\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19") && !judge.position.includes("\u0E23\u0E2D\u0E07\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19");
    if (!isChairman) {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48\u0E41\u0E08\u0E49\u0E07\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E2A\u0E21\u0E1A\u0E39\u0E23\u0E13\u0E4C\u0E44\u0E14\u0E49" });
      return;
    }
    const reqCompId = typeof req.body?.competitionId === "string" && req.body.competitionId.trim() ? req.body.competitionId.trim() : judge.competitionId;
    if (!isSameJudgePanelCompetition(judge.competitionId, reqCompId)) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E41\u0E08\u0E49\u0E07\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E43\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E19\u0E35\u0E49" });
      return;
    }
    const targetCompId = reqCompId;
    const metaKey = `${targetCompId}__${judge.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    const completed = Boolean(req.body?.completed);
    if (completed) {
      const tieCheck = computeAppTop5Ties(targetCompId, judge.level);
      if (tieCheck.totalRegs === 0) {
        res.status(400).json({
          ok: false,
          error: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E43\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E25\u0E30\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E19\u0E35\u0E49"
        });
        return;
      }
      if (tieCheck.pendingCount > 0) {
        res.status(400).json({
          ok: false,
          error: `\u0E22\u0E31\u0E07\u0E21\u0E35\u0E17\u0E35\u0E21\u0E17\u0E35\u0E48\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E04\u0E30\u0E41\u0E19\u0E19\u0E08\u0E33\u0E19\u0E27\u0E19 ${tieCheck.pendingCount} \u0E17\u0E35\u0E21 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E04\u0E30\u0E41\u0E19\u0E19\u0E2B\u0E23\u0E37\u0E2D\u0E41\u0E08\u0E49\u0E07\u0E44\u0E21\u0E48\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A\u0E17\u0E38\u0E01\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E01\u0E48\u0E2D\u0E19\u0E41\u0E08\u0E49\u0E07\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E2A\u0E21\u0E1A\u0E39\u0E23\u0E13\u0E4C`
        });
        return;
      }
      if (tieCheck.missingFinalCount > 0) {
        res.status(400).json({
          ok: false,
          error: `\u0E22\u0E31\u0E07\u0E21\u0E35\u0E17\u0E35\u0E21\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19 (1\u2013${tieCheck.finalistLimit}) \u0E17\u0E35\u0E48\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E04\u0E30\u0E41\u0E19\u0E19\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E08\u0E33\u0E19\u0E27\u0E19 ${tieCheck.missingFinalCount} \u0E17\u0E35\u0E21 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E04\u0E30\u0E41\u0E19\u0E19\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A\u0E01\u0E48\u0E2D\u0E19\u0E41\u0E08\u0E49\u0E07\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E2A\u0E21\u0E1A\u0E39\u0E23\u0E13\u0E4C`
        });
        return;
      }
      if (tieCheck.hasTop5Tie) {
        res.status(400).json({
          ok: false,
          error: `\u0E1E\u0E1A\u0E04\u0E30\u0E41\u0E19\u0E19\u0E25\u0E33\u0E14\u0E31\u0E1A\u0E17\u0E35\u0E48 1\u20135 \u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19 (${tieCheck.summaryText}) \u0E01\u0E23\u0E38\u0E13\u0E32\u0E08\u0E31\u0E14\u0E25\u0E33\u0E14\u0E31\u0E1A 1\u20135 \u0E42\u0E14\u0E22\u0E04\u0E30\u0E41\u0E19\u0E19\u0E44\u0E21\u0E48\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19 \u0E41\u0E25\u0E30\u0E23\u0E30\u0E1A\u0E38\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E43\u0E19\u0E17\u0E35\u0E21\u0E17\u0E35\u0E48\u0E04\u0E30\u0E41\u0E19\u0E19\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19\u0E01\u0E48\u0E2D\u0E19\u0E41\u0E08\u0E49\u0E07\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E2A\u0E21\u0E1A\u0E39\u0E23\u0E13\u0E4C`
        });
        return;
      }
    }
    const prevMeta = appState.evalMeta[metaKey];
    appState.evalMeta[metaKey] = {
      ...prevMeta || {},
      status: prevMeta?.status || "judging",
      approved: Boolean(prevMeta?.approved),
      judgeCompleted: completed,
      judgeCompletedAt: completed ? (/* @__PURE__ */ new Date()).toISOString() : void 0,
      judgeCompletedBy: completed ? judge.name : void 0
    };
    saveStore(appState);
    res.json({
      ok: true,
      message: completed ? "\u0E41\u0E08\u0E49\u0E07\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E2A\u0E21\u0E1A\u0E39\u0E23\u0E13\u0E4C\u0E17\u0E38\u0E01\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E44\u0E1B\u0E22\u0E31\u0E07\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27" : "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E41\u0E08\u0E49\u0E07\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E2A\u0E21\u0E1A\u0E39\u0E23\u0E13\u0E4C\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  function computeSingleJudgeProgress(judge, targetCompId) {
    const normalizedLevel = String(judge.level || "").trim();
    const levelRegs = appState.registrations.filter(
      (r) => r.competitionId === targetCompId && String(r.level || "").trim() === normalizedLevel
    );
    const isTwoRound = isTwoRoundCompetition(targetCompId);
    const isDharmaQuiz = targetCompId === "comp-7";
    const finalistLimit = isTwoRound ? getAppFinalistLimit(targetCompId, normalizedLevel) : 10;
    const activeRegs = levelRegs.filter(
      (r) => !appState.absentRegs[r.id] && !appState.recusedJudges[r.id]?.[judge.id] && !isJudgeOwnSchoolRestricted(judge, r)
    );
    if (isDharmaQuiz) {
      const scoredCount2 = activeRegs.filter((r) => {
        const scoreMap = appState.scores[r.id] || {};
        return Object.values(scoreMap).some((v) => typeof v === "number" && !Number.isNaN(v));
      }).length;
      const expectedCount2 = activeRegs.length;
      return {
        expectedCount: expectedCount2,
        scoredCount: scoredCount2,
        pendingCount: Math.max(0, expectedCount2 - scoredCount2),
        finalExpectedCount: 0,
        finalScoredCount: 0,
        finalPendingCount: 0
      };
    }
    if (isTwoRound) {
      const scoredCount2 = activeRegs.filter((r) => {
        const rs = appState.roundScores[r.id];
        const hasRS = Boolean(rs && (rs.qualifying || rs.final));
        const qVal = rs?.qualifying?.[judge.id] ?? (!hasRS ? appState.scores[r.id]?.[judge.id] : void 0);
        return typeof qVal === "number" && !Number.isNaN(qVal);
      }).length;
      const expectedCount2 = activeRegs.length;
      const qRankMap = computeAppQualifyingRankLookup(targetCompId, normalizedLevel);
      const finalistRegs = activeRegs.filter((r) => {
        const qRank = qRankMap[r.id];
        return typeof qRank === "number" && qRank <= finalistLimit;
      });
      const anyFinalStarted = levelRegs.some((r) => Object.keys(appState.roundScores[r.id]?.final || {}).length > 0);
      const finalExpectedCount = anyFinalStarted ? finalistRegs.length : 0;
      const finalScoredCount = anyFinalStarted ? finalistRegs.filter((r) => {
        const fVal = appState.roundScores[r.id]?.final?.[judge.id];
        return typeof fVal === "number" && !Number.isNaN(fVal);
      }).length : 0;
      return {
        expectedCount: expectedCount2,
        scoredCount: scoredCount2,
        pendingCount: Math.max(0, expectedCount2 - scoredCount2),
        finalExpectedCount,
        finalScoredCount,
        finalPendingCount: Math.max(0, finalExpectedCount - finalScoredCount)
      };
    }
    const scoredCount = activeRegs.filter((r) => {
      const val = appState.scores[r.id]?.[judge.id];
      return typeof val === "number" && !Number.isNaN(val);
    }).length;
    const expectedCount = activeRegs.length;
    return {
      expectedCount,
      scoredCount,
      pendingCount: Math.max(0, expectedCount - scoredCount),
      finalExpectedCount: 0,
      finalScoredCount: 0,
      finalPendingCount: 0
    };
  }
  router.post("/judge/confirm-scores", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "judge" || !user.judgeId) {
      res.status(403).json({ ok: false, error: "\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E17\u0E35\u0E48\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const judge = appState.judges.find((j) => j.id === user.judgeId);
    if (!judge) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    const reqCompId = typeof req.body?.competitionId === "string" && req.body.competitionId.trim() ? req.body.competitionId.trim() : judge.competitionId;
    if (!isSameJudgePanelCompetition(judge.competitionId, reqCompId)) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E04\u0E30\u0E41\u0E19\u0E19\u0E43\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E19\u0E35\u0E49" });
      return;
    }
    const targetCompId = reqCompId;
    const metaKey = `${targetCompId}__${judge.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    const progress = computeSingleJudgeProgress(judge, targetCompId);
    if (progress.expectedCount === 0) {
      res.status(400).json({ ok: false, error: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E17\u0E35\u0E21\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E25\u0E07\u0E04\u0E30\u0E41\u0E19\u0E19\u0E43\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E25\u0E30\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E19\u0E35\u0E49" });
      return;
    }
    if (progress.pendingCount > 0) {
      res.status(400).json({
        ok: false,
        error: `\u0E17\u0E48\u0E32\u0E19\u0E22\u0E31\u0E07\u0E25\u0E07\u0E04\u0E30\u0E41\u0E19\u0E19\u0E44\u0E21\u0E48\u0E04\u0E23\u0E1A \u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E2D\u0E35\u0E01 ${progress.pendingCount} \u0E17\u0E35\u0E21 (${progress.scoredCount}/${progress.expectedCount} \u0E17\u0E35\u0E21) \u0E01\u0E23\u0E38\u0E13\u0E32\u0E25\u0E07\u0E04\u0E30\u0E41\u0E19\u0E19\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A\u0E01\u0E48\u0E2D\u0E19\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19`
      });
      return;
    }
    if (progress.finalPendingCount > 0) {
      res.status(400).json({
        ok: false,
        error: `\u0E17\u0E48\u0E32\u0E19\u0E22\u0E31\u0E07\u0E25\u0E07\u0E04\u0E30\u0E41\u0E19\u0E19\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E44\u0E21\u0E48\u0E04\u0E23\u0E1A \u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E2D\u0E35\u0E01 ${progress.finalPendingCount} \u0E17\u0E35\u0E21 (${progress.finalScoredCount}/${progress.finalExpectedCount} \u0E17\u0E35\u0E21) \u0E01\u0E23\u0E38\u0E13\u0E32\u0E25\u0E07\u0E04\u0E30\u0E41\u0E19\u0E19\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A\u0E01\u0E48\u0E2D\u0E19\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19`
      });
      return;
    }
    const prevMeta = appState.evalMeta[metaKey];
    const prevConfirmations = prevMeta?.judgeConfirmations || {};
    appState.evalMeta[metaKey] = {
      ...prevMeta || {},
      status: prevMeta?.status || "judging",
      approved: Boolean(prevMeta?.approved),
      judgeConfirmations: {
        ...prevConfirmations,
        [judge.id]: {
          confirmedAt: (/* @__PURE__ */ new Date()).toISOString(),
          confirmedBy: judge.name,
          scoredCount: progress.scoredCount,
          expectedCount: progress.expectedCount,
          ...progress.finalExpectedCount > 0 ? {
            finalScoredCount: progress.finalScoredCount,
            finalExpectedCount: progress.finalExpectedCount
          } : {}
        }
      }
    };
    saveStore(appState);
    res.json({
      ok: true,
      message: "\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E01\u0E32\u0E23\u0E25\u0E07\u0E04\u0E30\u0E41\u0E19\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27 \u0E23\u0E30\u0E1A\u0E1A\u0E25\u0E47\u0E2D\u0E01\u0E04\u0E30\u0E41\u0E19\u0E19\u0E02\u0E2D\u0E07\u0E17\u0E48\u0E32\u0E19\u0E44\u0E27\u0E49\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/admin/judge-confirmation/unlock", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const competitionId = String(req.body?.competitionId || "").trim();
    const level = String(req.body?.level || "").trim();
    const judgeId = String(req.body?.judgeId || "").trim();
    if (!competitionId || !level || !judgeId) {
      res.status(400).json({ ok: false, error: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E1B\u0E25\u0E14\u0E25\u0E47\u0E2D\u0E01\u0E44\u0E21\u0E48\u0E04\u0E23\u0E1A\u0E16\u0E49\u0E27\u0E19" });
      return;
    }
    const metaKey = `${competitionId}__${level}`;
    const prevMeta = appState.evalMeta[metaKey];
    if (prevMeta?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E01\u0E48\u0E2D\u0E19\u0E1B\u0E25\u0E14\u0E25\u0E47\u0E2D\u0E01\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    if (!prevMeta?.judgeConfirmations?.[judgeId]) {
      res.json({ ok: true, message: "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E17\u0E48\u0E32\u0E19\u0E19\u0E35\u0E49\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E25\u0E47\u0E2D\u0E01", state: buildClientState(user) });
      return;
    }
    const nextConfirmations = { ...prevMeta.judgeConfirmations || {} };
    delete nextConfirmations[judgeId];
    appState.evalMeta[metaKey] = {
      ...prevMeta,
      judgeConfirmations: nextConfirmations
    };
    saveStore(appState);
    const jdgName = appState.judges.find((j) => j.id === judgeId)?.name || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23";
    res.json({
      ok: true,
      message: `\u0E1B\u0E25\u0E14\u0E25\u0E47\u0E2D\u0E01\u0E01\u0E32\u0E23\u0E25\u0E07\u0E04\u0E30\u0E41\u0E19\u0E19\u0E02\u0E2D\u0E07 ${jdgName} \u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27 \u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E41\u0E01\u0E49\u0E44\u0E02\u0E41\u0E25\u0E30\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E43\u0E2B\u0E21\u0E48\u0E44\u0E14\u0E49`,
      state: buildClientState(user)
    });
  });
  router.post("/judge/tie-note", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "judge" || !user.judgeId) {
      res.status(403).json({ ok: false, error: "\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E17\u0E35\u0E48\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const judge = appState.judges.find((j) => j.id === user.judgeId);
    if (!judge) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    if (!isChairmanJudgePosition(judge.position)) {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E44\u0E14\u0E49" });
      return;
    }
    const regId = String(req.body?.registrationId || "").trim();
    const reg = appState.registrations.find((r) => r.id === regId);
    if (!reg || !isSameJudgePanelCompetition(judge.competitionId, reg.competitionId) || reg.level !== judge.level) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38\u0E43\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49" });
      return;
    }
    const metaKey = `${reg.competitionId}__${judge.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E41\u0E01\u0E49\u0E44\u0E02\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38\u0E44\u0E14\u0E49" });
      return;
    }
    const note = String(req.body?.note ?? "").trim().slice(0, 500);
    if (note) {
      appState.tieBreakNotes[regId] = note;
    } else {
      delete appState.tieBreakNotes[regId];
    }
    saveStore(appState);
    res.json({
      ok: true,
      message: note ? "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27" : "\u0E25\u0E1A\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/judge/draw-order", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "judge" || !user.judgeId) {
      res.status(403).json({
        ok: false,
        error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E17\u0E35\u0E48\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E01\u0E14\u0E2A\u0E38\u0E48\u0E21\u0E25\u0E33\u0E14\u0E31\u0E1A\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E44\u0E14\u0E49"
      });
      return;
    }
    const judge = appState.judges.find((j) => j.id === user.judgeId);
    if (!judge) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    if (!isChairmanJudgePosition(judge.position)) {
      res.status(403).json({
        ok: false,
        error: '\u0E2A\u0E07\u0E27\u0E19\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E40\u0E09\u0E1E\u0E32\u0E30 "\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19" \u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E43\u0E19\u0E01\u0E32\u0E23\u0E01\u0E14\u0E2A\u0E38\u0E48\u0E21\u0E25\u0E33\u0E14\u0E31\u0E1A\u0E17\u0E35\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E15\u0E48\u0E2D\u0E2B\u0E19\u0E49\u0E32\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19'
      });
      return;
    }
    const reqCompId = typeof req.body?.competitionId === "string" && req.body.competitionId.trim() ? req.body.competitionId.trim() : judge.competitionId;
    if (!isSameJudgePanelCompetition(judge.competitionId, reqCompId)) {
      res.status(403).json({
        ok: false,
        error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E2A\u0E38\u0E48\u0E21\u0E25\u0E33\u0E14\u0E31\u0E1A\u0E17\u0E35\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E43\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49"
      });
      return;
    }
    const targetCompId = reqCompId;
    if (!isDrawEligibleCompetition(targetCompId)) {
      res.status(403).json({
        ok: false,
        error: "\u0E01\u0E34\u0E08\u0E01\u0E23\u0E23\u0E21\u0E19\u0E35\u0E49\u0E44\u0E21\u0E48\u0E40\u0E1B\u0E34\u0E14\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19\u0E01\u0E32\u0E23\u0E08\u0E31\u0E1A\u0E2A\u0E25\u0E32\u0E01\u0E2A\u0E38\u0E48\u0E21\u0E25\u0E33\u0E14\u0E31\u0E1A\u0E17\u0E35\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19"
      });
      return;
    }
    const levelTrim = String(judge.level || "").trim();
    const metaKey = `${targetCompId}__${judge.level}`;
    const metaAlt = `${targetCompId}__${levelTrim}`;
    const meta = appState.evalMeta[metaKey] || appState.evalMeta[metaAlt];
    if (meta?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E2A\u0E38\u0E48\u0E21\u0E25\u0E33\u0E14\u0E31\u0E1A\u0E43\u0E2B\u0E21\u0E48\u0E44\u0E14\u0E49" });
      return;
    }
    if (meta?.judgeCompleted) {
      res.status(403).json({
        ok: false,
        error: "\u0E41\u0E08\u0E49\u0E07\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E2A\u0E21\u0E1A\u0E39\u0E23\u0E13\u0E4C\u0E41\u0E25\u0E49\u0E27 \u0E2B\u0E32\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E2A\u0E38\u0E48\u0E21\u0E25\u0E33\u0E14\u0E31\u0E1A\u0E43\u0E2B\u0E21\u0E48\u0E01\u0E23\u0E38\u0E13\u0E32\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E41\u0E08\u0E49\u0E07\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E2A\u0E21\u0E1A\u0E39\u0E23\u0E13\u0E4C\u0E01\u0E48\u0E2D\u0E19"
      });
      return;
    }
    const isTwoRound = isTwoRoundCompetition(targetCompId);
    const reqRound = isTwoRound && req.body?.round === "final" ? "final" : "qualifying";
    const orderKey = isTwoRound && reqRound === "final" ? `${targetCompId}__${levelTrim}__final` : `${targetCompId}__${levelTrim}`;
    const mode = req.body?.mode === "clear" ? "clear" : "draw";
    if (mode === "clear") {
      delete appState.competitionOrders[orderKey];
      saveStore(appState);
      res.json({
        ok: true,
        message: "\u0E25\u0E49\u0E32\u0E07\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E08\u0E31\u0E1A\u0E2A\u0E25\u0E32\u0E01\u0E25\u0E33\u0E14\u0E31\u0E1A\u0E17\u0E35\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
        orderKey,
        state: buildClientState(user)
      });
      return;
    }
    const onlyCheckedIn = Boolean(req.body?.onlyCheckedIn);
    let candidateRegs = appState.registrations.filter(
      (r) => r.competitionId === targetCompId && String(r.level || "").trim() === levelTrim && !appState.absentRegs[r.id]
    );
    if (isTwoRound && reqRound === "final") {
      const finalistLimit = getAppFinalistLimit(targetCompId, judge.level);
      const qualRankLookup = computeAppQualifyingRankLookup(targetCompId, judge.level);
      candidateRegs = candidateRegs.filter((r) => {
        const qr = qualRankLookup[r.id];
        return qr !== void 0 && qr <= finalistLimit;
      });
      if (candidateRegs.length === 0) {
        res.status(400).json({
          ok: false,
          error: `\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E17\u0E35\u0E21\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19 (\u0E2D\u0E31\u0E19\u0E14\u0E31\u0E1A 1\u2013${finalistLimit} \u0E08\u0E32\u0E01\u0E23\u0E2D\u0E1A\u0E04\u0E31\u0E14\u0E40\u0E25\u0E37\u0E2D\u0E01) \u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E08\u0E31\u0E1A\u0E2A\u0E25\u0E32\u0E01\u0E2A\u0E38\u0E48\u0E21\u0E25\u0E33\u0E14\u0E31\u0E1A\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19`
        });
        return;
      }
    }
    if (onlyCheckedIn) {
      candidateRegs = candidateRegs.filter((r) => Boolean(appState.checkIns[r.id]?.checkedIn));
      if (candidateRegs.length === 0) {
        res.status(400).json({
          ok: false,
          error: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E17\u0E35\u0E21\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19\u0E15\u0E31\u0E27\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E43\u0E19\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E19\u0E35\u0E49"
        });
        return;
      }
    }
    if (candidateRegs.length === 0) {
      res.status(400).json({
        ok: false,
        error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E17\u0E35\u0E21\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E08\u0E31\u0E1A\u0E2A\u0E25\u0E32\u0E01\u0E2A\u0E38\u0E48\u0E21\u0E25\u0E33\u0E14\u0E31\u0E1A\u0E43\u0E19\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E19\u0E35\u0E49"
      });
      return;
    }
    const shuffledIds = candidateRegs.map((r) => r.id);
    for (let i = shuffledIds.length - 1; i > 0; i -= 1) {
      const j = import_crypto2.default.randomInt(0, i + 1);
      const tmp = shuffledIds[i];
      shuffledIds[i] = shuffledIds[j];
      shuffledIds[j] = tmp;
    }
    const prevRecord = appState.competitionOrders[orderKey];
    const nextRecord = {
      order: shuffledIds,
      drawnAt: (/* @__PURE__ */ new Date()).toISOString(),
      drawnByJudgeId: judge.id,
      drawnByName: judge.name,
      drawCount: (prevRecord?.drawCount || 0) + 1,
      round: reqRound,
      onlyCheckedIn
    };
    appState.competitionOrders[orderKey] = nextRecord;
    saveStore(appState);
    res.json({
      ok: true,
      orderKey,
      drawRecord: nextRecord,
      message: `\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E08\u0E31\u0E1A\u0E2A\u0E25\u0E32\u0E01\u0E2A\u0E38\u0E48\u0E21\u0E25\u0E33\u0E14\u0E31\u0E1A\u0E17\u0E35\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27 (${shuffledIds.length} \u0E17\u0E35\u0E21 \u2022 \u0E04\u0E23\u0E31\u0E49\u0E07\u0E17\u0E35\u0E48 ${nextRecord.drawCount})`,
      state: buildClientState(user)
    });
  });
  router.post("/manager/score-complete", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "manager" && user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const competitionId = String(req.body?.competitionId || "").trim();
    const level = String(req.body?.level || "").trim();
    const comp = APP_COMPETITIONS.find((c) => c.id === competitionId);
    if (!comp || !comp.levels.includes(level)) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const metaKey = `${competitionId}__${level}`;
    const prevMeta = appState.evalMeta[metaKey];
    if (prevMeta?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    const completed = Boolean(req.body?.completed);
    if (completed) {
      const tieCheck = computeAppTop5Ties(competitionId, level);
      if (tieCheck.hasTop5Tie) {
        res.status(400).json({
          ok: false,
          error: `\u0E1E\u0E1A\u0E04\u0E30\u0E41\u0E19\u0E19\u0E25\u0E33\u0E14\u0E31\u0E1A\u0E17\u0E35\u0E48 1\u20135 \u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19 (${tieCheck.summaryText}) \u0E01\u0E23\u0E38\u0E13\u0E32\u0E41\u0E08\u0E49\u0E07\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E08\u0E31\u0E14\u0E25\u0E33\u0E14\u0E31\u0E1A 1\u20135 \u0E42\u0E14\u0E22\u0E04\u0E30\u0E41\u0E19\u0E19\u0E44\u0E21\u0E48\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19 \u0E41\u0E25\u0E30\u0E23\u0E30\u0E1A\u0E38\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E01\u0E48\u0E2D\u0E19\u0E41\u0E08\u0E49\u0E07\u0E02\u0E2D\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34`
        });
        return;
      }
    }
    const mgrObj = user.role === "manager" ? appState.managers.find((m) => m.id === user.userId) : null;
    const submitterLabel = user.role === "manager" ? `${mgrObj?.name || user.displayName || "\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19"} (\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19)` : user.displayName || "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A";
    appState.evalMeta[metaKey] = {
      ...prevMeta || {},
      status: prevMeta?.status || "judging",
      approved: Boolean(prevMeta?.approved),
      judgeCompleted: completed,
      judgeCompletedAt: completed ? (/* @__PURE__ */ new Date()).toISOString() : void 0,
      judgeCompletedBy: completed ? submitterLabel : void 0
    };
    saveStore(appState);
    res.json({
      ok: true,
      message: completed ? "\u0E41\u0E08\u0E49\u0E07\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E1C\u0E25\u0E04\u0E30\u0E41\u0E19\u0E19\u0E44\u0E1B\u0E22\u0E31\u0E07\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27" : "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E41\u0E08\u0E49\u0E07\u0E02\u0E2D\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E1C\u0E25\u0E04\u0E30\u0E41\u0E19\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/finalist-limit", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager" && user.role !== "judge") {
      res.status(403).json({
        ok: false,
        error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A \u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 \u0E2B\u0E23\u0E37\u0E2D\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E17\u0E35\u0E48\u0E44\u0E14\u0E49\u0E23\u0E31\u0E1A\u0E21\u0E2D\u0E1A\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19"
      });
      return;
    }
    let competitionId = String(req.body?.competitionId || "").trim();
    let level = String(req.body?.level || "").trim();
    if (user.role === "judge") {
      const judge = appState.judges.find((j) => j.id === user.judgeId);
      if (!judge) {
        res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19" });
        return;
      }
      const requestedComp = competitionId || judge.competitionId;
      if (!isSameJudgePanelCompetition(judge.competitionId, requestedComp)) {
        res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E08\u0E33\u0E19\u0E27\u0E19\u0E17\u0E35\u0E21\u0E40\u0E02\u0E49\u0E32\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E43\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49" });
        return;
      }
      competitionId = requestedComp;
      level = judge.level;
    }
    const comp = APP_COMPETITIONS.find((c) => c.id === competitionId);
    if (!comp || !isTwoRoundCompetition(comp.id)) {
      res.status(400).json({
        ok: false,
        error: "\u0E01\u0E32\u0E23\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E08\u0E33\u0E19\u0E27\u0E19\u0E17\u0E35\u0E21\u0E40\u0E02\u0E49\u0E32\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E23\u0E2D\u0E07\u0E23\u0E31\u0E1A\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19"
      });
      return;
    }
    const levelTrim = String(level || "").trim();
    if (!comp.levels.includes(levelTrim)) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const rawLimit = Number(req.body?.finalistLimit);
    if (rawLimit !== 5 && rawLimit !== 7 && rawLimit !== 10) {
      res.status(400).json({
        ok: false,
        error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E08\u0E33\u0E19\u0E27\u0E19\u0E17\u0E35\u0E21\u0E40\u0E02\u0E49\u0E32\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E1B\u0E47\u0E19 5 \u0E17\u0E35\u0E21, 7 \u0E17\u0E35\u0E21 \u0E2B\u0E23\u0E37\u0E2D 10 \u0E17\u0E35\u0E21\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19"
      });
      return;
    }
    const finalistLimit = rawLimit;
    const metaKey = `${comp.id}__${levelTrim}`;
    const prevMeta = appState.evalMeta[metaKey];
    if (prevMeta?.approved) {
      res.status(403).json({
        ok: false,
        error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E1B\u0E23\u0E31\u0E1A\u0E08\u0E33\u0E19\u0E27\u0E19\u0E17\u0E35\u0E21\u0E40\u0E02\u0E49\u0E32\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E44\u0E14\u0E49"
      });
      return;
    }
    appState.evalMeta[metaKey] = {
      ...prevMeta || {},
      status: prevMeta?.status || "pending",
      approved: Boolean(prevMeta?.approved),
      finalistLimit
    };
    saveStore(appState);
    res.json({
      ok: true,
      finalistLimit,
      message: `\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E08\u0E33\u0E19\u0E27\u0E19\u0E1C\u0E39\u0E49\u0E1C\u0E48\u0E32\u0E19\u0E40\u0E02\u0E49\u0E32\u0E23\u0E2D\u0E1A\u0E04\u0E31\u0E14\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E1B\u0E47\u0E19 ${finalistLimit} \u0E17\u0E35\u0E21\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27`,
      state: buildClientState(user)
    });
  });
  router.post("/judge/absent", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "judge" || !user.judgeId) {
      res.status(403).json({ ok: false, error: "\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E17\u0E35\u0E48\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const judge = appState.judges.find((j) => j.id === user.judgeId);
    if (!judge) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    const regId = String(req.body?.registrationId || "").trim();
    const reg = appState.registrations.find((r) => r.id === regId);
    if (!reg || !isSameJudgePanelCompetition(judge.competitionId, reg.competitionId) || reg.level !== judge.level) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49" });
      return;
    }
    const metaKey = `${reg.competitionId}__${judge.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E44\u0E14\u0E49" });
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
    saveStore(appState);
    if (reg.competitionId === "comp-7") {
      broadcastDharmaSync();
    }
    res.json({
      ok: true,
      message: absent ? "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E44\u0E21\u0E48\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27" : "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E44\u0E21\u0E48\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.get("/support-chat/threads", (req, res) => {
    const user = getSessionFromReq(req, false);
    const chatToken = req.headers["x-chat-token"] || req.query?.chatToken;
    const view = buildSupportChatStateForCaller(user, chatToken);
    res.json({
      ok: true,
      ...view
    });
  });
  router.post("/support-chat/send", (req, res) => {
    const user = getSessionFromReq(req, true);
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const chatToken = req.body?.chatToken || req.headers["x-chat-token"];
    if (user.role === "admin") {
      const threadId = String(req.body?.threadId || "").trim();
      const text2 = String(req.body?.text || "").replace(/\s+/g, " ").trim().slice(0, 600);
      if (!threadId) {
        res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E2B\u0E49\u0E2D\u0E07\u0E2A\u0E19\u0E17\u0E19\u0E32\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E15\u0E2D\u0E1A\u0E01\u0E25\u0E31\u0E1A" });
        return;
      }
      if (!text2) {
        res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E15\u0E2D\u0E1A\u0E01\u0E25\u0E31\u0E1A" });
        return;
      }
      const target = (appState.supportThreads || []).find((t) => t.id === threadId);
      if (!target) {
        res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E2B\u0E49\u0E2D\u0E07\u0E2A\u0E19\u0E17\u0E19\u0E32\u0E19\u0E35\u0E49" });
        return;
      }
      const msg2 = {
        id: `msg_${import_crypto2.default.randomUUID().slice(0, 12)}`,
        senderRole: "admin",
        senderName: appState.adminCredentials.displayName || "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A",
        text: text2,
        createdAt: nowIso
      };
      target.messages = [...target.messages || [], msg2].slice(-100);
      target.unreadByAdmin = 0;
      target.unreadByUser = (target.unreadByUser || 0) + 1;
      target.updatedAt = nowIso;
      appState.supportThreads = mergeSupportThreads(appState.supportThreads);
      saveStore(appState);
      res.json({
        ok: true,
        message: "\u0E2A\u0E48\u0E07\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E15\u0E2D\u0E1A\u0E01\u0E25\u0E31\u0E1A\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
        ...buildSupportChatStateForCaller(user, chatToken)
      });
      return;
    }
    const ident = resolveSupportChatIdentity(user, chatToken);
    if (!ident.ownerKey) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E2B\u0E31\u0E2A\u0E2B\u0E49\u0E2D\u0E07\u0E2A\u0E19\u0E17\u0E19\u0E32\u0E02\u0E2D\u0E07\u0E1C\u0E39\u0E49\u0E15\u0E34\u0E14\u0E15\u0E48\u0E2D \u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E35\u0E40\u0E1F\u0E23\u0E0A\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E25\u0E49\u0E27\u0E25\u0E2D\u0E07\u0E43\u0E2B\u0E21\u0E48" });
      return;
    }
    const reqKind = req.body?.kind === "password_reset" ? "password_reset" : "general";
    let thread = (appState.supportThreads || []).find((t) => t.ownerKey === ident.ownerKey);
    if (reqKind === "password_reset") {
      const targetRoleRaw = String(req.body?.targetRole || "").trim();
      const validTargets = ["school", "judge", "manager", "registrar"];
      const targetRole = validTargets.includes(targetRoleRaw) ? targetRoleRaw : "school";
      const accountCode = String(req.body?.accountCode || "").trim().slice(0, 80);
      const requesterName = String(req.body?.requesterName || "").trim().slice(0, 120);
      const contactPhone2 = String(req.body?.contactPhone || "").trim().slice(0, 40);
      const note = String(req.body?.note || "").replace(/\s+/g, " ").trim().slice(0, 300);
      if (!accountCode || !requesterName) {
        res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49/\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32 \u0E41\u0E25\u0E30\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E15\u0E34\u0E14\u0E15\u0E48\u0E2D\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A\u0E16\u0E49\u0E27\u0E19" });
        return;
      }
      const roleThMap = {
        school: "\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19",
        judge: "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19",
        manager: "\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19",
        registrar: "\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19"
      };
      const structuredText = `[\u0E04\u0E33\u0E02\u0E2D\u0E23\u0E35\u0E40\u0E0B\u0E47\u0E15\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19 \u2022 ${roleThMap[targetRole]}] \u0E1A\u0E31\u0E0D\u0E0A\u0E35/\u0E23\u0E2B\u0E31\u0E2A: ${accountCode} | \u0E1C\u0E39\u0E49\u0E15\u0E34\u0E14\u0E15\u0E48\u0E2D: ${requesterName}` + (contactPhone2 ? ` | \u0E42\u0E17\u0E23: ${contactPhone2}` : "") + (note ? ` | \u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E40\u0E15\u0E34\u0E21: ${note}` : "");
      const msg2 = {
        id: `msg_${import_crypto2.default.randomUUID().slice(0, 12)}`,
        senderRole: ident.senderRole,
        senderName: requesterName,
        text: structuredText,
        createdAt: nowIso
      };
      if (!thread) {
        thread = {
          id: `thr_${import_crypto2.default.randomUUID().slice(0, 12)}`,
          ownerKey: ident.ownerKey,
          senderRole: ident.senderRole,
          senderName: requesterName,
          senderMeta: `${roleThMap[targetRole]} \u2022 ${accountCode}${contactPhone2 ? ` \u2022 \u0E42\u0E17\u0E23 ${contactPhone2}` : ""}`,
          kind: "password_reset",
          targetRole,
          accountCode,
          contactPhone: contactPhone2,
          unreadByAdmin: 1,
          unreadByUser: 0,
          createdAt: nowIso,
          updatedAt: nowIso,
          messages: [msg2]
        };
        appState.supportThreads = [thread, ...appState.supportThreads || []];
      } else {
        thread.kind = "password_reset";
        thread.targetRole = targetRole;
        thread.accountCode = accountCode;
        if (contactPhone2) thread.contactPhone = contactPhone2;
        thread.senderName = requesterName || thread.senderName;
        thread.senderMeta = `${roleThMap[targetRole]} \u2022 ${accountCode}${contactPhone2 ? ` \u2022 \u0E42\u0E17\u0E23 ${contactPhone2}` : ""}`;
        thread.messages = [...thread.messages || [], msg2].slice(-100);
        thread.unreadByAdmin = (thread.unreadByAdmin || 0) + 1;
        thread.unreadByUser = 0;
        thread.updatedAt = nowIso;
      }
      appState.supportThreads = mergeSupportThreads(appState.supportThreads);
      saveStore(appState);
      res.json({
        ok: true,
        message: "\u0E2A\u0E48\u0E07\u0E04\u0E33\u0E02\u0E2D\u0E23\u0E35\u0E40\u0E0B\u0E47\u0E15\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E16\u0E36\u0E07\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27 \u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E15\u0E34\u0E14\u0E15\u0E32\u0E21\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E44\u0E14\u0E49\u0E43\u0E19\u0E01\u0E25\u0E48\u0E2D\u0E07\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21",
        ...buildSupportChatStateForCaller(user, chatToken)
      });
      return;
    }
    const text = String(req.body?.text || "").replace(/\s+/g, " ").trim().slice(0, 600);
    if (!text) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E01\u0E48\u0E2D\u0E19\u0E2A\u0E48\u0E07" });
      return;
    }
    const guestName = ident.senderRole === "guest" ? String(req.body?.guestName || "").trim().slice(0, 80) || thread?.senderName || "\u0E1C\u0E39\u0E49\u0E40\u0E22\u0E35\u0E48\u0E22\u0E21\u0E0A\u0E21 / \u0E1C\u0E39\u0E49\u0E15\u0E34\u0E14\u0E15\u0E48\u0E2D" : ident.senderName;
    const contactPhone = ident.senderRole === "guest" ? String(req.body?.contactPhone || "").trim().slice(0, 40) : "";
    const msg = {
      id: `msg_${import_crypto2.default.randomUUID().slice(0, 12)}`,
      senderRole: ident.senderRole,
      senderName: guestName,
      text,
      createdAt: nowIso
    };
    if (!thread) {
      thread = {
        id: `thr_${import_crypto2.default.randomUUID().slice(0, 12)}`,
        ownerKey: ident.ownerKey,
        senderRole: ident.senderRole,
        senderName: guestName,
        senderMeta: contactPhone ? `\u0E42\u0E17\u0E23 ${contactPhone}` : ident.senderMeta,
        kind: "general",
        targetRole: "",
        accountCode: "",
        contactPhone,
        unreadByAdmin: 1,
        unreadByUser: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
        messages: [msg]
      };
      appState.supportThreads = [thread, ...appState.supportThreads || []];
    } else {
      if (ident.senderRole === "guest" && String(req.body?.guestName || "").trim()) {
        thread.senderName = guestName;
      } else if (ident.senderRole !== "guest") {
        thread.senderName = ident.senderName;
        thread.senderMeta = ident.senderMeta;
      }
      if (contactPhone) {
        thread.contactPhone = contactPhone;
        thread.senderMeta = `\u0E42\u0E17\u0E23 ${contactPhone}`;
      }
      thread.messages = [...thread.messages || [], msg].slice(-100);
      thread.unreadByAdmin = (thread.unreadByAdmin || 0) + 1;
      thread.unreadByUser = 0;
      thread.updatedAt = nowIso;
    }
    appState.supportThreads = mergeSupportThreads(appState.supportThreads);
    saveStore(appState);
    res.json({
      ok: true,
      message: "\u0E2A\u0E48\u0E07\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E16\u0E36\u0E07\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      ...buildSupportChatStateForCaller(user, chatToken)
    });
  });
  router.post("/support-chat/read", (req, res) => {
    const user = getSessionFromReq(req, true);
    const chatToken = req.body?.chatToken || req.headers["x-chat-token"];
    let changed = false;
    if (user.role === "admin") {
      const threadId = String(req.body?.threadId || "").trim();
      const target = (appState.supportThreads || []).find((t) => t.id === threadId);
      if (target && target.unreadByAdmin > 0) {
        target.unreadByAdmin = 0;
        changed = true;
      }
    } else {
      const ident = resolveSupportChatIdentity(user, chatToken);
      const target = ident.ownerKey ? (appState.supportThreads || []).find((t) => t.ownerKey === ident.ownerKey) : void 0;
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
      ...buildSupportChatStateForCaller(user, chatToken)
    });
  });
  router.post("/support-chat/delete", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48\u0E25\u0E1A\u0E2B\u0E49\u0E2D\u0E07\u0E2A\u0E19\u0E17\u0E19\u0E32\u0E44\u0E14\u0E49" });
      return;
    }
    const threadId = String(req.body?.threadId || "").trim();
    const before = (appState.supportThreads || []).length;
    appState.supportThreads = (appState.supportThreads || []).filter((t) => t.id !== threadId);
    if (appState.supportThreads.length === before) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E2B\u0E49\u0E2D\u0E07\u0E2A\u0E19\u0E17\u0E19\u0E32\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E25\u0E1A" });
      return;
    }
    saveStore(appState);
    res.json({
      ok: true,
      message: "\u0E25\u0E1A\u0E2B\u0E49\u0E2D\u0E07\u0E2A\u0E19\u0E17\u0E19\u0E32\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      ...buildSupportChatStateForCaller(user)
    });
  });
  function collectEmbeddedUploadsForBackup() {
    const out = {};
    const urls = /* @__PURE__ */ new Set();
    Object.values(appState.backgrounds || {}).forEach((u) => {
      if (typeof u === "string" && u.trim()) urls.add(u.trim());
    });
    Object.values(appState.documents || {}).forEach((doc) => {
      if (doc && typeof doc.fileUrl === "string" && doc.fileUrl.trim()) urls.add(doc.fileUrl.trim());
    });
    (appState.announcementBoard?.items || []).forEach((item) => {
      if (item && item.mediaType === "image" && typeof item.mediaUrl === "string" && item.mediaUrl.trim()) {
        urls.add(item.mediaUrl.trim());
      }
    });
    appState.judges.forEach((j) => {
      if (typeof j.photoUrl === "string" && j.photoUrl.trim()) urls.add(j.photoUrl.trim());
    });
    (appState.organizingCommittee || []).forEach((m) => {
      if (typeof m.photoUrl === "string" && m.photoUrl.trim()) urls.add(m.photoUrl.trim());
    });
    appState.registrations.forEach((r) => {
      r.students.forEach((st) => {
        if (typeof st.photoUrl === "string" && st.photoUrl.trim()) urls.add(st.photoUrl.trim());
      });
      r.coaches.forEach((co) => {
        if (typeof co.photoUrl === "string" && co.photoUrl.trim()) urls.add(co.photoUrl.trim());
      });
    });
    const mimeByExt = {
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      gif: "image/gif",
      webp: "image/webp",
      pdf: "application/pdf"
    };
    let totalBytes = 0;
    const MAX_EMBED_BYTES = 18 * 1024 * 1024;
    for (const rawUrl of urls) {
      const m = rawUrl.match(/^\/?uploads\/(?:(students|coaches|judges|backgrounds|documents|announcements)\/)?([a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp|pdf))$/i);
      if (!m) continue;
      const sub = m[1] ? m[1].toLowerCase() : "";
      const safeFile = import_path2.default.basename(m[2]);
      const target = sub ? import_path2.default.resolve(uploadsDir, sub, safeFile) : import_path2.default.resolve(uploadsDir, safeFile);
      if (!target.startsWith(uploadsDir + import_path2.default.sep) || !import_fs2.default.existsSync(target)) continue;
      try {
        const stat = import_fs2.default.statSync(target);
        if (!stat.isFile() || stat.size > 15 * 1024 * 1024 || totalBytes + stat.size > MAX_EMBED_BYTES) {
          continue;
        }
        const buf = import_fs2.default.readFileSync(target);
        const ext = m[3].toLowerCase();
        const mime = mimeByExt[ext] || "application/octet-stream";
        const normKey = sub ? `/uploads/${sub}/${safeFile}` : `/uploads/${safeFile}`;
        out[normKey] = `data:${mime};base64,${buf.toString("base64")}`;
        totalBytes += stat.size;
      } catch {
      }
    }
    return out;
  }
  function restoreEmbeddedUploadEntry(rawKey, dataUrl) {
    const m = String(rawKey || "").trim().match(/^\/?uploads\/(?:(students|coaches|judges|backgrounds|documents|announcements)\/)?([a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp|pdf))$/i);
    if (!m) return;
    const matchData = String(dataUrl || "").trim().match(/^data:(application\/pdf|image\/(?:png|jpeg|jpg|gif|webp));base64,([A-Za-z0-9+/=]+)$/i);
    if (!matchData) return;
    const buf = Buffer.from(matchData[2], "base64");
    if (!buf.length || buf.length > 15 * 1024 * 1024) return;
    const sub = m[1] ? m[1].toLowerCase() : "";
    if (sub === "documents") {
      if (!detectDocumentFileType(buf)) return;
    } else {
      if (!detectImageExtension(buf)) return;
    }
    const safeFile = import_path2.default.basename(m[2]);
    const targetDir = sub ? import_path2.default.resolve(uploadsDir, sub) : import_path2.default.resolve(uploadsDir);
    import_fs2.default.mkdirSync(targetDir, { recursive: true });
    const targetPath = import_path2.default.resolve(targetDir, safeFile);
    if (!targetPath.startsWith(uploadsDir + import_path2.default.sep)) return;
    import_fs2.default.writeFileSync(targetPath, buf);
  }
  function normalizeRestoredImageUrl(raw, category, prefix) {
    const val = String(raw || "").trim();
    if (!val) return "";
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
    return "";
  }
  router.get("/admin/backup", (req, res) => {
    const user = getSessionFromReq(req, false);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const accountHashes = {
      schools: Object.fromEntries(appState.schools.map((s) => [s.id, s.passwordHash])),
      judges: Object.fromEntries(appState.judges.map((j) => [j.id, j.passwordHash])),
      judgePins: Object.fromEntries(appState.judges.map((j) => [j.id, j.pinHash || ""])),
      judgeQrTokens: Object.fromEntries(appState.judges.map((j) => [j.id, j.qrToken || ""])),
      managers: Object.fromEntries(appState.managers.map((m) => [m.id, m.passwordHash])),
      registrars: Object.fromEntries(appState.registrars.map((r) => [r.id, r.passwordHash]))
    };
    const payload = {
      ...buildClientState(user),
      backupVersion: 2,
      accountHashes,
      embeddedUploads: collectEmbeddedUploadsForBackup(),
      exportedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    res.setHeader("Content-Disposition", `attachment; filename="makhapuja_backup_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json"`);
    res.json(payload);
  });
  router.post("/admin/restore", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48\u0E19\u0E33\u0E40\u0E02\u0E49\u0E32\u0E44\u0E1F\u0E25\u0E4C\u0E2A\u0E33\u0E23\u0E2D\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E14\u0E49" });
      return;
    }
    const rawBody = req.body;
    const rawBackup = rawBody && typeof rawBody === "object" && !Array.isArray(rawBody) && rawBody.backup && typeof rawBody.backup === "object" ? rawBody.backup : rawBody;
    if (!rawBackup || typeof rawBackup !== "object" || Array.isArray(rawBackup)) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E39\u0E1B\u0E41\u0E1A\u0E1A\u0E44\u0E1F\u0E25\u0E4C\u0E2A\u0E33\u0E23\u0E2D\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25 JSON \u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const hasCoreCollections = Array.isArray(rawBackup.schools) || Array.isArray(rawBackup.registrations) || rawBackup.schedules && typeof rawBackup.schedules === "object";
    if (!hasCoreCollections) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E1F\u0E25\u0E4C JSON \u0E19\u0E35\u0E49\u0E44\u0E21\u0E48\u0E43\u0E0A\u0E48\u0E44\u0E1F\u0E25\u0E4C\u0E2A\u0E33\u0E23\u0E2D\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E02\u0E2D\u0E07\u0E23\u0E30\u0E1A\u0E1A\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
      return;
    }
    if (rawBackup.embeddedUploads && typeof rawBackup.embeddedUploads === "object" && !Array.isArray(rawBackup.embeddedUploads)) {
      for (const [k, v] of Object.entries(rawBackup.embeddedUploads)) {
        if (typeof v === "string") {
          restoreEmbeddedUploadEntry(k, v);
        }
      }
    }
    const defaults = createInitialAppStore();
    const fallbackHash = hashSecret("1234");
    const isScryptHash = (h) => typeof h === "string" && /^[0-9a-f]{32}:[0-9a-f]{128}$/i.test(h.trim());
    const prevSchoolHashById = new Map(appState.schools.map((s) => [s.id, s.passwordHash]));
    const prevJudgeHashById = new Map(appState.judges.map((j) => [j.id, j.passwordHash]));
    const prevJudgePinHashById = new Map(appState.judges.map((j) => [j.id, j.pinHash || ""]));
    const prevJudgeQrById = new Map(appState.judges.map((j) => [j.id, j.qrToken || ""]));
    const prevManagerHashById = new Map(appState.managers.map((m) => [m.id, m.passwordHash]));
    const prevRegistrarHashById = new Map(appState.registrars.map((r) => [r.id, r.passwordHash]));
    const hashesObj = rawBackup.accountHashes && typeof rawBackup.accountHashes === "object" ? rawBackup.accountHashes : {};
    const schoolHashMap = hashesObj.schools && typeof hashesObj.schools === "object" ? hashesObj.schools : {};
    const judgeHashMap = hashesObj.judges && typeof hashesObj.judges === "object" ? hashesObj.judges : {};
    const judgePinMap = hashesObj.judgePins && typeof hashesObj.judgePins === "object" ? hashesObj.judgePins : {};
    const judgeQrMap = hashesObj.judgeQrTokens && typeof hashesObj.judgeQrTokens === "object" ? hashesObj.judgeQrTokens : {};
    const managerHashMap = hashesObj.managers && typeof hashesObj.managers === "object" ? hashesObj.managers : {};
    const registrarHashMap = hashesObj.registrars && typeof hashesObj.registrars === "object" ? hashesObj.registrars : {};
    const nextSchools = Array.isArray(rawBackup.schools) ? rawBackup.schools.filter((s) => s && typeof s === "object" && String(s.id || "").trim() && String(s.schoolCode || "").trim()).map((s) => {
      const id = String(s.id).trim();
      const candidateHash = schoolHashMap[id] ?? s.passwordHash;
      const passwordHash = isScryptHash(candidateHash) ? candidateHash.trim() : prevSchoolHashById.get(id) || fallbackHash;
      return {
        id,
        schoolCode: String(s.schoolCode || "").trim(),
        passwordHash,
        name: String(s.name || "").trim(),
        director: String(s.director || "").trim(),
        phone: String(s.phone || "").trim(),
        subdistrict: String(s.subdistrict || "").trim(),
        district: String(s.district || "").trim(),
        province: String(s.province || "").trim(),
        postalCode: String(s.postalCode || "").trim()
      };
    }) : appState.schools;
    const nextJudges = Array.isArray(rawBackup.judges) ? rawBackup.judges.filter((j) => j && typeof j === "object" && String(j.id || "").trim() && String(j.username || "").trim()).map((j) => {
      const id = String(j.id).trim();
      const candidateHash = judgeHashMap[id] ?? j.passwordHash;
      const passwordHash = isScryptHash(candidateHash) ? candidateHash.trim() : prevJudgeHashById.get(id) || fallbackHash;
      const candidatePinHash = judgePinMap[id] ?? j.pinHash;
      const pinHash = isScryptHash(candidatePinHash) ? candidatePinHash.trim() : prevJudgePinHashById.get(id) || fallbackHash;
      const candidateQr = String(judgeQrMap[id] ?? j.qrToken ?? "").trim();
      const qrToken = /^[A-Za-z0-9_-]{12,128}$/.test(candidateQr) ? candidateQr : prevJudgeQrById.get(id) || generateJudgeQrToken();
      return {
        id,
        username: String(j.username || "").trim(),
        passwordHash,
        name: String(j.name || "").trim(),
        phone: String(j.phone || "").trim().slice(0, 30),
        position: String(j.position || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19").trim(),
        competitionId: String(j.competitionId || "comp-1").trim(),
        level: String(j.level || "").trim(),
        photoUrl: normalizeRestoredImageUrl(j.photoUrl, "judges", "jdg"),
        schoolId: String(j.schoolId || "").trim(),
        qrToken,
        pinHash
      };
    }) : appState.judges;
    const nextManagers = Array.isArray(rawBackup.managers) ? rawBackup.managers.filter((m) => m && typeof m === "object" && String(m.id || "").trim() && String(m.username || "").trim()).map((m) => {
      const id = String(m.id).trim();
      const candidateHash = managerHashMap[id] ?? m.passwordHash;
      const passwordHash = isScryptHash(candidateHash) ? candidateHash.trim() : prevManagerHashById.get(id) || fallbackHash;
      return {
        id,
        username: String(m.username || "").trim(),
        passwordHash,
        name: String(m.name || "").trim(),
        phone: String(m.phone || "").trim()
      };
    }) : appState.managers;
    const nextRegistrars = Array.isArray(rawBackup.registrars) ? rawBackup.registrars.filter((r) => r && typeof r === "object" && String(r.id || "").trim() && String(r.username || "").trim()).map((r) => {
      const id = String(r.id).trim();
      const candidateHash = registrarHashMap[id] ?? r.passwordHash;
      const passwordHash = isScryptHash(candidateHash) ? candidateHash.trim() : prevRegistrarHashById.get(id) || fallbackHash;
      return {
        id,
        username: String(r.username || "").trim(),
        passwordHash,
        name: String(r.name || "").trim(),
        phone: String(r.phone || "").trim()
      };
    }) : appState.registrars;
    const nextRegistrations = Array.isArray(rawBackup.registrations) ? rawBackup.registrations.filter((r) => r && typeof r === "object" && String(r.id || "").trim() && String(r.schoolId || "").trim()).map((r) => ({
      id: String(r.id).trim(),
      schoolId: String(r.schoolId || "").trim(),
      competitionId: String(r.competitionId || "").trim(),
      level: String(r.level || "").trim(),
      students: Array.isArray(r.students) ? r.students.filter((st) => st && typeof st === "object" && String(st.name || "").trim()).map((st) => ({
        name: String(st.name || "").trim(),
        photoUrl: normalizeRestoredImageUrl(st.photoUrl, "students", "stu")
      })) : [],
      coaches: Array.isArray(r.coaches) ? r.coaches.map(
        (co) => typeof co === "string" ? { name: co.trim(), photoUrl: "" } : co && typeof co === "object" ? {
          name: String(co.name || "").trim(),
          photoUrl: normalizeRestoredImageUrl(co.photoUrl, "coaches", "coach")
        } : { name: "", photoUrl: "" }
      ).filter((co) => co.name !== "") : [],
      qualifyingSong: String(r.qualifyingSong || "").trim(),
      finalSong: String(r.finalSong || "").trim()
    })) : appState.registrations;
    const rawBg = rawBackup.backgrounds && typeof rawBackup.backgrounds === "object" ? rawBackup.backgrounds : {};
    const nextBackgrounds = {
      bannerBgUrl: normalizeRestoredImageUrl(rawBg.bannerBgUrl, "backgrounds", "bg"),
      cardLogoUrl: normalizeRestoredImageUrl(rawBg.cardLogoUrl, "backgrounds", "bg"),
      studentCardBgUrl: normalizeRestoredImageUrl(rawBg.studentCardBgUrl, "backgrounds", "bg"),
      coachCardBgUrl: normalizeRestoredImageUrl(rawBg.coachCardBgUrl, "backgrounds", "bg"),
      judgeCardBgUrl: normalizeRestoredImageUrl(rawBg.judgeCardBgUrl, "backgrounds", "bg"),
      organizerCardBgUrl: normalizeRestoredImageUrl(rawBg.organizerCardBgUrl, "backgrounds", "bg"),
      certBgUrl: normalizeRestoredImageUrl(rawBg.certBgUrl, "backgrounds", "bg")
    };
    const asPlainObj = (v, fallback = {}) => v && typeof v === "object" && !Array.isArray(v) ? v : fallback;
    appState = {
      adminCredentials: appState.adminCredentials,
      registrationOpen: typeof rawBackup.registrationOpen === "boolean" ? rawBackup.registrationOpen : appState.registrationOpen,
      newsTicker: rawBackup.newsTicker ? mergeNewsTicker(rawBackup.newsTicker) : appState.newsTicker,
      announcementBoard: (() => {
        if (!rawBackup.announcementBoard || typeof rawBackup.announcementBoard !== "object") {
          return appState.announcementBoard;
        }
        const rawAnnBoard = rawBackup.announcementBoard;
        const clonedItems = Array.isArray(rawAnnBoard.items) ? rawAnnBoard.items.map((item) => {
          if (item && typeof item === "object" && item.mediaType !== "video" && typeof item.mediaUrl === "string" && /^data:image\/(png|jpeg|jpg|gif|webp);base64,/i.test(item.mediaUrl.trim())) {
            const savedUrl = saveImageToUploadFolder(item.mediaUrl.trim(), "announcements", "ann");
            if (savedUrl) {
              return { ...item, mediaUrl: savedUrl };
            }
          }
          return item;
        }) : [];
        return mergeAnnouncementBoard({ ...rawAnnBoard, items: clonedItems });
      })(),
      certNumberConfig: rawBackup.certNumberConfig ? mergeCertNumberConfig(rawBackup.certNumberConfig) : appState.certNumberConfig,
      menuPermissions: { ...defaults.menuPermissions, ...asPlainObj(rawBackup.menuPermissions) },
      backgrounds: nextBackgrounds,
      documents: rawBackup.documents ? mergeDocumentsMap(rawBackup.documents) : appState.documents,
      schools: nextSchools,
      judges: nextJudges,
      managers: nextManagers,
      registrars: nextRegistrars,
      organizingCommittee: Array.isArray(rawBackup.organizingCommittee) ? rawBackup.organizingCommittee.filter((m) => m && typeof m === "object" && String(m.name || "").trim() !== "").map((m) => ({
        id: String(m.id || `org-${Date.now()}-${import_crypto2.default.randomBytes(2).toString("hex")}`).trim(),
        name: String(m.name || "").trim().slice(0, 120),
        position: String(m.position || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E07\u0E32\u0E19").trim().slice(0, 120) || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E07\u0E32\u0E19",
        duty: String(m.duty || "").trim().slice(0, 200),
        organization: String(m.organization || "").trim().slice(0, 180),
        phone: String(m.phone || "").trim().slice(0, 30),
        photoUrl: normalizeRestoredImageUrl(m.photoUrl, "judges", "org"),
        createdAt: String(m.createdAt || (/* @__PURE__ */ new Date()).toISOString())
      })) : appState.organizingCommittee,
      schedules: { ...defaults.schedules, ...asPlainObj(rawBackup.schedules) },
      registrations: nextRegistrations,
      scores: asPlainObj(rawBackup.scores, {}),
      scoreCriteriaDetails: asPlainObj(rawBackup.scoreCriteriaDetails, {}),
      roundScores: asPlainObj(rawBackup.roundScores, {}),
      roundScoreCriteriaDetails: asPlainObj(rawBackup.roundScoreCriteriaDetails, {}),
      checkIns: asPlainObj(rawBackup.checkIns, {}),
      trophyCheckIns: mergeTrophyCheckIns(rawBackup.trophyCheckIns),
      visitorStats: rawBackup.visitorStats ? mergeVisitorStats(rawBackup.visitorStats) : appState.visitorStats,
      evalMeta: asPlainObj(rawBackup.evalMeta, {}),
      absentRegs: asPlainObj(rawBackup.absentRegs, {}),
      recusedJudges: asPlainObj(rawBackup.recusedJudges, {}),
      tieBreakNotes: asPlainObj(rawBackup.tieBreakNotes, {}),
      dharmaQuizConfigs: asPlainObj(rawBackup.dharmaQuizConfigs, {}),
      dharmaQuizSheets: asPlainObj(rawBackup.dharmaQuizSheets, {}),
      competitionOrders: normalizeCompetitionOrdersMap(rawBackup.competitionOrders),
      customCriteriaByComp: Object.keys(asPlainObj(rawBackup.customCriteriaByComp)).length > 0 ? { ...defaults.customCriteriaByComp, ...asPlainObj(rawBackup.customCriteriaByComp) } : defaults.customCriteriaByComp,
      supportThreads: Array.isArray(rawBackup.supportThreads) ? mergeSupportThreads(rawBackup.supportThreads) : appState.supportThreads
    };
    saveStore(appState);
    res.json({
      ok: true,
      message: `\u0E01\u0E39\u0E49\u0E04\u0E37\u0E19\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E08\u0E32\u0E01\u0E44\u0E1F\u0E25\u0E4C\u0E2A\u0E33\u0E23\u0E2D\u0E07\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 (\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19 ${nextSchools.length} \u0E41\u0E2B\u0E48\u0E07, \u0E17\u0E35\u0E21\u0E2A\u0E21\u0E31\u0E04\u0E23 ${nextRegistrations.length} \u0E17\u0E35\u0E21, \u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23 ${nextJudges.length} \u0E17\u0E48\u0E32\u0E19)`,
      state: buildClientState(user)
    });
  });
  return router;
}

// src/shared/competitions.ts
var STANDARD_LEVELS = [
  "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.\u0E54-\u0E56)",
  "\u0E21\u0E31\u0E18\u0E22\u0E21\u0E15\u0E49\u0E19 (\u0E21.\u0E51-\u0E53)",
  "\u0E21\u0E31\u0E18\u0E22\u0E21\u0E1B\u0E25\u0E32\u0E22 (\u0E21.\u0E54-\u0E56)"
];
var UNLIMITED_LEVEL = ["\u0E44\u0E21\u0E48\u0E08\u0E33\u0E01\u0E31\u0E14\u0E23\u0E30\u0E14\u0E31\u0E1A"];
var COMPETITIONS = [
  {
    id: "dhamma-lecture",
    order: 1,
    name: "\u0E01\u0E32\u0E23\u0E1A\u0E23\u0E23\u0E22\u0E32\u0E22\u0E18\u0E23\u0E23\u0E21",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27 (\u0E51 \u0E04\u0E19)",
    teamSize: 1,
    levels: STANDARD_LEVELS,
    description: "\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E17\u0E31\u0E01\u0E29\u0E30\u0E01\u0E32\u0E23\u0E16\u0E48\u0E32\u0E22\u0E17\u0E2D\u0E14\u0E2B\u0E25\u0E31\u0E01\u0E18\u0E23\u0E23\u0E21\u0E04\u0E33\u0E2A\u0E2D\u0E19\u0E17\u0E32\u0E07\u0E1E\u0E23\u0E30\u0E1E\u0E38\u0E17\u0E18\u0E28\u0E32\u0E2A\u0E19\u0E32\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E21\u0E35\u0E1B\u0E0F\u0E34\u0E20\u0E32\u0E13\u0E41\u0E25\u0E30\u0E19\u0E48\u0E32\u0E40\u0E25\u0E37\u0E48\u0E2D\u0E21\u0E43\u0E2A",
    accentHex: "#D97706"
  },
  {
    id: "dhamma-storytelling",
    order: 2,
    name: "\u0E01\u0E32\u0E23\u0E40\u0E25\u0E48\u0E32\u0E19\u0E34\u0E17\u0E32\u0E19\u0E18\u0E23\u0E23\u0E21",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27 (\u0E51 \u0E04\u0E19)",
    teamSize: 1,
    levels: STANDARD_LEVELS,
    description: "\u0E19\u0E33\u0E40\u0E2A\u0E19\u0E2D\u0E19\u0E34\u0E17\u0E32\u0E19\u0E0A\u0E32\u0E14\u0E01\u0E2B\u0E23\u0E37\u0E2D\u0E19\u0E34\u0E17\u0E32\u0E19\u0E04\u0E15\u0E34\u0E18\u0E23\u0E23\u0E21\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E1B\u0E25\u0E39\u0E01\u0E1D\u0E31\u0E07\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21\u0E08\u0E23\u0E34\u0E22\u0E18\u0E23\u0E23\u0E21\u0E41\u0E01\u0E48\u0E1C\u0E39\u0E49\u0E1F\u0E31\u0E07",
    accentHex: "#059669"
  },
  {
    id: "lukthung-male",
    order: 3,
    name: "\u0E01\u0E32\u0E23\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21 (\u0E0A\u0E32\u0E22)",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27 (\u0E51 \u0E04\u0E19)",
    teamSize: 1,
    levels: STANDARD_LEVELS,
    requiresSongs: true,
    description: "\u0E02\u0E31\u0E1A\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E40\u0E19\u0E37\u0E49\u0E2D\u0E2B\u0E32\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21 (\u0E1C\u0E39\u0E49\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E15\u0E49\u0E2D\u0E07\u0E23\u0E30\u0E1A\u0E38\u0E40\u0E1E\u0E25\u0E07\u0E23\u0E2D\u0E1A\u0E04\u0E31\u0E14\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E41\u0E25\u0E30\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19)",
    accentHex: "#0284C7"
  },
  {
    id: "lukthung-female",
    order: 4,
    name: "\u0E01\u0E32\u0E23\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21 (\u0E2B\u0E0D\u0E34\u0E07)",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27 (\u0E51 \u0E04\u0E19)",
    teamSize: 1,
    levels: STANDARD_LEVELS,
    requiresSongs: true,
    description: "\u0E02\u0E31\u0E1A\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E40\u0E19\u0E37\u0E49\u0E2D\u0E2B\u0E32\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21 (\u0E1C\u0E39\u0E49\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E15\u0E49\u0E2D\u0E07\u0E23\u0E30\u0E1A\u0E38\u0E40\u0E1E\u0E25\u0E07\u0E23\u0E2D\u0E1A\u0E04\u0E31\u0E14\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E41\u0E25\u0E30\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19)",
    accentHex: "#DB2777"
  },
  {
    id: "line-drawing",
    order: 5,
    name: "\u0E01\u0E32\u0E23\u0E27\u0E32\u0E14\u0E20\u0E32\u0E1E\u0E25\u0E32\u0E22\u0E40\u0E2A\u0E49\u0E19",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27 (\u0E51 \u0E04\u0E19)",
    teamSize: 1,
    levels: STANDARD_LEVELS,
    description: "\u0E16\u0E48\u0E32\u0E22\u0E17\u0E2D\u0E14\u0E08\u0E34\u0E19\u0E15\u0E19\u0E32\u0E01\u0E32\u0E23\u0E41\u0E25\u0E30\u0E04\u0E15\u0E34\u0E18\u0E23\u0E23\u0E21\u0E27\u0E31\u0E19\u0E21\u0E32\u0E06\u0E1A\u0E39\u0E0A\u0E32\u0E1C\u0E48\u0E32\u0E19\u0E28\u0E34\u0E25\u0E1B\u0E30\u0E01\u0E32\u0E23\u0E27\u0E32\u0E14\u0E20\u0E32\u0E1E\u0E25\u0E32\u0E22\u0E40\u0E2A\u0E49\u0E19\u0E2D\u0E31\u0E19\u0E1B\u0E23\u0E30\u0E13\u0E35\u0E15",
    accentHex: "#7C3AED"
  },
  {
    id: "dhamma-essay",
    order: 6,
    name: "\u0E01\u0E32\u0E23\u0E40\u0E02\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E07\u0E04\u0E27\u0E32\u0E21\u0E41\u0E01\u0E49\u0E01\u0E23\u0E30\u0E17\u0E39\u0E49\u0E18\u0E23\u0E23\u0E21 \u0E18\u0E23\u0E23\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E0A\u0E31\u0E49\u0E19\u0E15\u0E23\u0E35",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27 (\u0E51 \u0E04\u0E19)",
    teamSize: 1,
    levels: STANDARD_LEVELS,
    description: "\u0E40\u0E23\u0E35\u0E22\u0E07\u0E04\u0E27\u0E32\u0E21\u0E2D\u0E18\u0E34\u0E1A\u0E32\u0E22\u0E02\u0E22\u0E32\u0E22\u0E04\u0E27\u0E32\u0E21\u0E1E\u0E38\u0E17\u0E18\u0E28\u0E32\u0E2A\u0E19\u0E2A\u0E38\u0E20\u0E32\u0E29\u0E34\u0E15\u0E41\u0E25\u0E30\u0E01\u0E23\u0E30\u0E17\u0E39\u0E49\u0E18\u0E23\u0E23\u0E21\u0E0A\u0E31\u0E49\u0E19\u0E15\u0E23\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E15\u0E32\u0E21\u0E2B\u0E25\u0E31\u0E01\u0E18\u0E23\u0E23\u0E21",
    accentHex: "#EA580C"
  },
  {
    id: "dhamma-quiz",
    order: 7,
    name: "\u0E15\u0E2D\u0E1A\u0E1B\u0E31\u0E0D\u0E2B\u0E32\u0E18\u0E23\u0E23\u0E21\u0E30",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E17\u0E35\u0E21\u0E25\u0E30 \u0E52 \u0E04\u0E19",
    teamSize: 2,
    levels: STANDARD_LEVELS,
    description: "\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E04\u0E27\u0E32\u0E21\u0E23\u0E39\u0E49\u0E04\u0E27\u0E32\u0E21\u0E40\u0E02\u0E49\u0E32\u0E43\u0E08\u0E2B\u0E25\u0E31\u0E01\u0E18\u0E23\u0E23\u0E21\u0E04\u0E33\u0E2A\u0E2D\u0E19 \u0E1B\u0E23\u0E30\u0E27\u0E31\u0E15\u0E34\u0E1E\u0E23\u0E30\u0E1E\u0E38\u0E17\u0E18\u0E28\u0E32\u0E2A\u0E19\u0E32 \u0E41\u0E25\u0E30\u0E27\u0E31\u0E19\u0E21\u0E32\u0E06\u0E1A\u0E39\u0E0A\u0E32",
    accentHex: "#0D9488"
  },
  {
    id: "buddhist-ceremony",
    order: 8,
    name: "\u0E01\u0E32\u0E23\u0E01\u0E25\u0E48\u0E32\u0E27\u0E04\u0E33\u0E2D\u0E32\u0E23\u0E32\u0E18\u0E19\u0E32\u0E41\u0E25\u0E30\u0E16\u0E27\u0E32\u0E22\u0E17\u0E32\u0E19\u0E43\u0E19\u0E1E\u0E38\u0E17\u0E18\u0E28\u0E32\u0E2A\u0E19\u0E1E\u0E34\u0E18\u0E35",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E17\u0E35\u0E21\u0E25\u0E30 \u0E55 \u0E04\u0E19",
    teamSize: 5,
    levels: STANDARD_LEVELS,
    description: "\u0E1B\u0E0F\u0E34\u0E1A\u0E31\u0E15\u0E34\u0E28\u0E32\u0E2A\u0E19\u0E1E\u0E34\u0E18\u0E35 \u0E04\u0E33\u0E2D\u0E32\u0E23\u0E32\u0E18\u0E19\u0E32\u0E28\u0E35\u0E25 \u0E2D\u0E32\u0E23\u0E32\u0E18\u0E19\u0E32\u0E18\u0E23\u0E23\u0E21 \u0E2D\u0E32\u0E23\u0E32\u0E18\u0E19\u0E32\u0E1E\u0E23\u0E30\u0E1B\u0E23\u0E34\u0E15\u0E23 \u0E41\u0E25\u0E30\u0E04\u0E33\u0E16\u0E27\u0E32\u0E22\u0E17\u0E32\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07",
    accentHex: "#B45309"
  },
  {
    id: "saraphanya-chanting",
    order: 9,
    name: "\u0E01\u0E32\u0E23\u0E2A\u0E27\u0E14\u0E21\u0E19\u0E15\u0E4C\u0E2B\u0E21\u0E39\u0E48\u0E2A\u0E23\u0E23\u0E40\u0E2A\u0E23\u0E34\u0E0D\u0E1E\u0E23\u0E30\u0E23\u0E31\u0E15\u0E19\u0E15\u0E23\u0E31\u0E22  \u0E17\u0E33\u0E19\u0E2D\u0E07\u0E2A\u0E23\u0E20\u0E31\u0E0D\u0E0D\u0E30 (\u0E2B\u0E0D\u0E34\u0E07\u0E25\u0E49\u0E27\u0E19)",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E17\u0E35\u0E21\u0E25\u0E30 \u0E55 \u0E04\u0E19",
    teamSize: 5,
    levels: STANDARD_LEVELS,
    description: "\u0E02\u0E31\u0E1A\u0E23\u0E49\u0E2D\u0E07\u0E2A\u0E27\u0E14\u0E21\u0E19\u0E15\u0E4C\u0E17\u0E33\u0E19\u0E2D\u0E07\u0E2A\u0E23\u0E20\u0E31\u0E0D\u0E0D\u0E30\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E1E\u0E23\u0E35\u0E22\u0E07 \u0E44\u0E1E\u0E40\u0E23\u0E32\u0E30 \u0E41\u0E25\u0E30\u0E2A\u0E33\u0E23\u0E27\u0E21\u0E15\u0E32\u0E21\u0E41\u0E1A\u0E1A\u0E41\u0E1C\u0E19",
    accentHex: "#4F46E5"
  },
  {
    id: "altar-table-7",
    order: 10,
    name: "\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E42\u0E15\u0E4A\u0E30\u0E2B\u0E21\u0E39\u0E48\u0E1A\u0E39\u0E0A\u0E32 \u0E2B\u0E21\u0E39\u0E48 \u0E57",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E17\u0E35\u0E21\u0E25\u0E30 \u0E51\u0E50 \u0E04\u0E19",
    teamSize: 10,
    levels: UNLIMITED_LEVEL,
    description: "\u0E08\u0E31\u0E14\u0E15\u0E31\u0E49\u0E07\u0E42\u0E15\u0E4A\u0E30\u0E2B\u0E21\u0E39\u0E48\u0E1A\u0E39\u0E0A\u0E32 \u0E2B\u0E21\u0E39\u0E48 \u0E57 \u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E04\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E2A\u0E31\u0E01\u0E01\u0E32\u0E23\u0E30\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E15\u0E32\u0E21\u0E23\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E1A\u0E41\u0E25\u0E30\u0E2A\u0E27\u0E22\u0E07\u0E32\u0E21",
    accentHex: "#CA8A04"
  }
];
function getCompetitionById(id) {
  return COMPETITIONS.find((c) => c.id === id);
}

// server.ts
import_dotenv.default.config();
var RAW_PORT = process.env.PORT;
var PORT = RAW_PORT ? /^\d+$/.test(RAW_PORT) ? Number(RAW_PORT) : RAW_PORT : 3e3;
var DATA_DIR = import_path3.default.resolve(process.cwd(), "data");
var UPLOADS_DIR = import_path3.default.resolve(DATA_DIR, "uploads");
var DB_FILE = import_path3.default.resolve(DATA_DIR, "db.json");
import_fs3.default.mkdirSync(DATA_DIR, { recursive: true });
import_fs3.default.mkdirSync(UPLOADS_DIR, { recursive: true });
function loadOrCreateSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16) {
    return process.env.SESSION_SECRET.trim();
  }
  const storeDir = import_path3.default.resolve(DATA_DIR, "store");
  import_fs3.default.mkdirSync(storeDir, { recursive: true });
  const secretFile = import_path3.default.resolve(storeDir, ".session-secret");
  try {
    if (import_fs3.default.existsSync(secretFile)) {
      const existing = import_fs3.default.readFileSync(secretFile, "utf-8").trim();
      if (existing.length >= 32) return existing;
    }
  } catch {
  }
  const generated = import_crypto3.default.randomBytes(32).toString("hex");
  try {
    import_fs3.default.writeFileSync(secretFile, generated, { encoding: "utf-8", mode: 384, flag: "wx" });
    return generated;
  } catch (err) {
    if (err?.code === "EEXIST") {
      try {
        const existing = import_fs3.default.readFileSync(secretFile, "utf-8").trim();
        if (existing.length >= 32) return existing;
      } catch {
      }
    }
  }
  return generated;
}
var SESSION_SECRET = loadOrCreateSessionSecret();
function buildDefaultSchedules() {
  const items = [];
  for (const comp of COMPETITIONS) {
    for (const level of comp.levels) {
      items.push({
        competitionId: comp.id,
        level,
        venue: "",
        dateText: "18 \u0E01\u0E38\u0E21\u0E20\u0E32\u0E1E\u0E31\u0E19\u0E18\u0E4C 2570",
        timeText: "09:00 - 12:00 \u0E19.",
        notes: ""
      });
    }
  }
  return items;
}
function createInitialDb() {
  return {
    settings: {
      registrationOpen: true,
      eventName: "\u0E07\u0E32\u0E19\u0E2A\u0E31\u0E1B\u0E14\u0E32\u0E2B\u0E4C\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E27\u0E31\u0E19\u0E2A\u0E33\u0E04\u0E31\u0E0D\u0E17\u0E32\u0E07\u0E1E\u0E23\u0E30\u0E1E\u0E38\u0E17\u0E18\u0E28\u0E32\u0E2A\u0E19\u0E32 \u0E27\u0E31\u0E19\u0E21\u0E32\u0E06\u0E1A\u0E39\u0E0A\u0E32 \u0E04\u0E23\u0E31\u0E49\u0E07\u0E17\u0E35\u0E48 \u0E51\u0E54",
      eventSubtitle: "\u0E1B\u0E23\u0E30\u0E08\u0E33\u0E1B\u0E35 \u0E52\u0E55\u0E57\u0E50",
      eventDateText: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48 18 \u0E01\u0E38\u0E21\u0E20\u0E32\u0E1E\u0E31\u0E19\u0E18\u0E4C 2570",
      organizerName: "\u0E04\u0E13\u0E30\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E07\u0E32\u0E19\u0E2A\u0E31\u0E1B\u0E14\u0E32\u0E2B\u0E4C\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E27\u0E31\u0E19\u0E2A\u0E33\u0E04\u0E31\u0E0D\u0E17\u0E32\u0E07\u0E1E\u0E23\u0E30\u0E1E\u0E38\u0E17\u0E18\u0E28\u0E32\u0E2A\u0E19\u0E32 \u0E27\u0E31\u0E19\u0E21\u0E32\u0E06\u0E1A\u0E39\u0E0A\u0E32"
    },
    templates: {},
    schedules: buildDefaultSchedules(),
    schools: [],
    judges: [],
    registrations: [],
    scores: [],
    approvals: []
  };
}
function loadDb() {
  if (!import_fs3.default.existsSync(DB_FILE)) {
    const initial = createInitialDb();
    saveDb(initial);
    return initial;
  }
  try {
    const raw = import_fs3.default.readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    const defaults = createInitialDb();
    const existingSchedules = Array.isArray(parsed.schedules) ? parsed.schedules : [];
    const mergedSchedules = defaults.schedules.map((defItem) => {
      const found = existingSchedules.find(
        (s) => s.competitionId === defItem.competitionId && s.level === defItem.level
      );
      return found ? { ...defItem, ...found } : defItem;
    });
    return {
      adminCredentialHash: parsed.adminCredentialHash,
      settings: { ...defaults.settings, ...parsed.settings || {} },
      templates: { ...defaults.templates, ...parsed.templates || {} },
      schedules: mergedSchedules,
      schools: Array.isArray(parsed.schools) ? parsed.schools : [],
      judges: Array.isArray(parsed.judges) ? parsed.judges : [],
      registrations: Array.isArray(parsed.registrations) ? parsed.registrations : [],
      scores: Array.isArray(parsed.scores) ? parsed.scores : [],
      approvals: Array.isArray(parsed.approvals) ? parsed.approvals : []
    };
  } catch {
    const initial = createInitialDb();
    saveDb(initial);
    return initial;
  }
}
var PUBLIC_BOOTSTRAP_CACHE_TTL_MS = 8e3;
var publicBootstrapCache = null;
function invalidatePublicBootstrapCache() {
  publicBootstrapCache = null;
}
function saveDb(state) {
  const tmpFile = `${DB_FILE}.${import_crypto3.default.randomUUID()}.tmp`;
  import_fs3.default.writeFileSync(tmpFile, JSON.stringify(state, null, 2), "utf-8");
  import_fs3.default.renameSync(tmpFile, DB_FILE);
  invalidatePublicBootstrapCache();
}
var db = loadDb();
function hashPassword(password) {
  const salt = import_crypto3.default.randomBytes(16).toString("hex");
  const hash = import_crypto3.default.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
function verifyPassword(password, storedHash) {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const derived = import_crypto3.default.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, "hex");
    if (derived.length !== original.length) return false;
    return import_crypto3.default.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}
function signToken(user) {
  const payload = {
    user,
    exp: Date.now() + 1e3 * 60 * 60 * 12
    // 12 hours
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const sig = import_crypto3.default.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}
function verifyToken(token) {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = import_crypto3.default.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig, "utf-8");
  const expectedBuf = Buffer.from(expectedSig, "utf-8");
  if (sigBuf.length !== expectedBuf.length || !import_crypto3.default.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8"));
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    return decoded.user;
  } catch {
    return null;
  }
}
function extractUser(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  return verifyToken(token);
}
function attachOptionalAuth(req, _res, next) {
  const user = extractUser(req);
  if (user) req.user = user;
  next();
}
function requireAuth(roles) {
  return (req, res, next) => {
    const user = extractUser(req);
    if (!user) {
      res.status(401).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E01\u0E48\u0E2D\u0E19\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23" });
      return;
    }
    if (roles && !roles.includes(user.role)) {
      res.status(403).json({ error: "\u0E04\u0E38\u0E13\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E40\u0E02\u0E49\u0E32\u0E16\u0E36\u0E07\u0E2A\u0E48\u0E27\u0E19\u0E19\u0E35\u0E49" });
      return;
    }
    req.user = user;
    next();
  };
}
function sanitizeSchool(s) {
  const { passwordHash: _ph, ...rest } = s;
  return rest;
}
function sanitizeJudge(j) {
  const { passwordHash: _ph, ...rest } = j;
  return rest;
}
function enrichRegistration(reg) {
  const school = db.schools.find((s) => s.id === reg.schoolId);
  return {
    ...reg,
    schoolName: school?.schoolName || reg.schoolName || "\u0E44\u0E21\u0E48\u0E23\u0E30\u0E1A\u0E38\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19",
    schoolCode: school?.schoolCode || reg.schoolCode || "",
    directorName: school?.directorName || reg.directorName || ""
  };
}
function isJudgeAssigned(judge, competitionId, level) {
  return judge.assignments.some((a) => a.competitionId === competitionId && a.level === level);
}
function computeRankedResults(competitionId, level, includeIndividualScores) {
  const regs = db.registrations.filter(
    (r) => r.competitionId === competitionId && r.level === level
  );
  const assignedJudges = db.judges.filter((j) => isJudgeAssigned(j, competitionId, level));
  const expectedJudgesCount = assignedJudges.length;
  const entries = regs.map((reg) => {
    const school = db.schools.find((s) => s.id === reg.schoolId);
    const teamScores = db.scores.filter(
      (sc) => sc.registrationId === reg.id && sc.competitionId === competitionId && sc.level === level
    );
    const sum = teamScores.reduce((acc, item) => acc + Number(item.score || 0), 0);
    const finalScore = teamScores.length > 0 ? Number((sum / teamScores.length).toFixed(2)) : 0;
    const studentNames = reg.students.map((st) => st.fullName).filter(Boolean);
    const teamLabel = reg.teamName?.trim() || (studentNames.length === 1 ? studentNames[0] : studentNames.length > 1 ? `${studentNames[0]} \u0E41\u0E25\u0E30\u0E04\u0E13\u0E30 (${studentNames.length} \u0E04\u0E19)` : school?.schoolName || "\u0E44\u0E21\u0E48\u0E23\u0E30\u0E1A\u0E38\u0E0A\u0E37\u0E48\u0E2D");
    const entry = {
      rank: 0,
      registrationId: reg.id,
      schoolId: reg.schoolId,
      schoolName: school?.schoolName || "\u0E44\u0E21\u0E48\u0E23\u0E30\u0E1A\u0E38\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19",
      teamLabel,
      students: reg.students,
      coaches: reg.coaches,
      directorName: school?.directorName || "",
      finalScore,
      judgeScoresCount: teamScores.length,
      expectedJudgesCount
    };
    if (includeIndividualScores) {
      entry.individualScores = teamScores.map((sc) => {
        const j = db.judges.find((jd) => jd.id === sc.judgeId);
        return {
          judgeId: sc.judgeId,
          judgeName: j?.fullName || sc.judgeName || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23",
          score: sc.score,
          comment: sc.comment
        };
      });
    }
    return entry;
  });
  entries.sort((a, b) => {
    if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
    return b.judgeScoresCount - a.judgeScoresCount;
  });
  entries.forEach((item, idx) => {
    item.rank = idx + 1;
  });
  return entries;
}
function buildSummaries() {
  const summaries = [];
  for (const comp of COMPETITIONS) {
    for (const level of comp.levels) {
      const regs = db.registrations.filter(
        (r) => r.competitionId === comp.id && r.level === level
      );
      const assignedJudges = db.judges.filter((j) => isJudgeAssigned(j, comp.id, level));
      const scoredRegIds = new Set(
        db.scores.filter((sc) => sc.competitionId === comp.id && sc.level === level).map((sc) => sc.registrationId)
      );
      const approval = db.approvals.find(
        (a) => a.competitionId === comp.id && a.level === level
      );
      summaries.push({
        competitionId: comp.id,
        level,
        registeredTeamsCount: regs.length,
        judgesAssignedCount: assignedJudges.length,
        scoredTeamsCount: scoredRegIds.size,
        approved: Boolean(approval?.approved),
        approvedAt: approval?.approvedAt
      });
    }
  }
  return summaries;
}
function isEnvAdminConfigured() {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}
function isAdminClaimed() {
  return isEnvAdminConfigured() || Boolean(db.adminCredentialHash);
}
function startServer() {
  const app = (0, import_express2.default)();
  app.use((req, res, next) => {
    const acceptEncoding = String(req.headers["accept-encoding"] || "");
    const canGzip = /\bgzip\b/i.test(acceptEncoding) && req.method !== "HEAD";
    if (!canGzip) {
      next();
      return;
    }
    const origSend = res.send.bind(res);
    res.send = ((body) => {
      if (res.headersSent || res.getHeader("Content-Encoding") || res.statusCode === 204 || res.statusCode === 304 || body === void 0 || body === null) {
        return origSend(body);
      }
      const rawCt = String(res.getHeader("Content-Type") || "");
      let buf = null;
      let isCompressible = false;
      if (Buffer.isBuffer(body)) {
        isCompressible = /^(text\/|application\/(json|javascript|xml|svg\+xml))/i.test(rawCt);
        buf = body;
      } else if (typeof body === "string") {
        isCompressible = rawCt === "" || /^(text\/|application\/(json|javascript|xml|svg\+xml))/i.test(rawCt);
        buf = Buffer.from(body, "utf-8");
      } else if (typeof body === "object") {
        isCompressible = true;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        buf = Buffer.from(JSON.stringify(body), "utf-8");
      }
      if (!isCompressible || !buf || buf.length < 1024 || /text\/event-stream/i.test(rawCt)) {
        return origSend(body);
      }
      res.vary("Accept-Encoding");
      const compressed = import_zlib2.default.gzipSync(buf, { level: 6 });
      res.setHeader("Content-Encoding", "gzip");
      res.setHeader("Content-Length", String(compressed.length));
      res.end(compressed);
      return res;
    });
    next();
  });
  app.use(import_express2.default.json({ limit: "30mb" }));
  app.get("/uploads/:category/:filename", (req, res) => {
    const category = String(req.params.category || "").trim().toLowerCase();
    if (!UPLOAD_CATEGORIES.includes(category)) {
      res.status(404).end();
      return;
    }
    const safeName = import_path3.default.basename(String(req.params.filename || ""));
    const validPattern = category === "documents" ? /^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp|pdf)$/ : category === "announcements" ? /^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp|mp4|webm|mov|m4v)$/ : /^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp)$/;
    if (!safeName || !validPattern.test(safeName)) {
      res.status(404).end();
      return;
    }
    const catDir = import_path3.default.resolve(UPLOADS_DIR, category);
    const resolved = import_path3.default.resolve(catDir, safeName);
    if (!resolved.startsWith(catDir + import_path3.default.sep) || !import_fs3.default.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Cache-Control",
      category === "documents" ? "public, max-age=3600, stale-while-revalidate=86400" : "public, max-age=604800"
    );
    res.sendFile(resolved);
  });
  app.get("/uploads/:filename", (req, res) => {
    const safeName = import_path3.default.basename(String(req.params.filename || ""));
    if (!safeName || !/^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp)$/.test(safeName)) {
      res.status(404).end();
      return;
    }
    const resolved = import_path3.default.resolve(UPLOADS_DIR, safeName);
    if (!resolved.startsWith(UPLOADS_DIR + import_path3.default.sep) || !import_fs3.default.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=604800");
    res.sendFile(resolved);
  });
  app.use(
    "/api/app",
    createAppStoreRouter({
      dataDir: DATA_DIR,
      uploadsDir: UPLOADS_DIR,
      sessionSecret: SESSION_SECRET
    })
  );
  app.get("/healthz", (_req, res) => {
    res.status(200).json({ ok: true });
  });
  app.get("/api/auth/status", (_req, res) => {
    res.json({
      adminClaimed: isAdminClaimed(),
      envManaged: isEnvAdminConfigured(),
      adminUsername: process.env.ADMIN_USERNAME?.trim() || "admin"
    });
  });
  app.post("/api/auth/admin-setup", (req, res) => {
    if (isAdminClaimed()) {
      res.status(409).json({ error: "\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E16\u0E39\u0E01\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32\u0E44\u0E27\u0E49\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    const password = typeof req.body?.password === "string" ? req.body.password.trim() : "";
    if (password.length < 6) {
      res.status(400).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 6 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
      return;
    }
    db.adminCredentialHash = hashPassword(password);
    saveDb(db);
    const adminUsername = process.env.ADMIN_USERNAME?.trim() || "admin";
    const user = {
      role: "admin",
      id: "admin-root",
      username: adminUsername,
      displayName: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A"
    };
    res.json({ token: signToken(user), user });
  });
  app.post("/api/auth/school/register", (req, res) => {
    const schoolCode = typeof req.body?.schoolCode === "string" ? req.body.schoolCode.trim() : "";
    const schoolName = typeof req.body?.schoolName === "string" ? req.body.schoolName.trim() : "";
    const directorName = typeof req.body?.directorName === "string" ? req.body.directorName.trim() : "";
    const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
    const subdistrict = typeof req.body?.subdistrict === "string" ? req.body.subdistrict.trim() : "";
    const district = typeof req.body?.district === "string" ? req.body.district.trim() : "";
    const province = typeof req.body?.province === "string" ? req.body.province.trim() : "";
    const postalCode = typeof req.body?.postalCode === "string" ? req.body.postalCode.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!schoolCode || !schoolName || !directorName || password.length < 4) {
      res.status(400).json({
        error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32 \u0E0A\u0E37\u0E48\u0E2D\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19 \u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E2D\u0E33\u0E19\u0E27\u0E22\u0E01\u0E32\u0E23 \u0E41\u0E25\u0E30\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19 (\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23)"
      });
      return;
    }
    if (!subdistrict || !district || !province || !postalCode) {
      res.status(400).json({
        error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E17\u0E35\u0E48\u0E2D\u0E22\u0E39\u0E48\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19 (\u0E15\u0E33\u0E1A\u0E25 \u0E2D\u0E33\u0E40\u0E20\u0E2D \u0E08\u0E31\u0E07\u0E2B\u0E27\u0E31\u0E14 \u0E23\u0E2B\u0E31\u0E2A\u0E44\u0E1B\u0E23\u0E29\u0E13\u0E35\u0E22\u0E4C) \u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A\u0E16\u0E49\u0E27\u0E19"
      });
      return;
    }
    if (!/^\d{5}$/.test(postalCode)) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E23\u0E2B\u0E31\u0E2A\u0E44\u0E1B\u0E23\u0E29\u0E13\u0E35\u0E22\u0E4C\u0E40\u0E1B\u0E47\u0E19\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02 5 \u0E2B\u0E25\u0E31\u0E01" });
      return;
    }
    const exists = db.schools.some(
      (s) => s.schoolCode.toLowerCase() === schoolCode.toLowerCase()
    );
    if (exists) {
      res.status(409).json({
        error: "\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E19\u0E35\u0E49\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19\u0E41\u0E25\u0E49\u0E27 (\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E43\u0E2B\u0E49\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E25\u0E30 \u0E51 \u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19)"
      });
      return;
    }
    const newSchool = {
      id: `sch_${import_crypto3.default.randomUUID()}`,
      schoolCode,
      schoolName,
      directorName,
      phone,
      subdistrict,
      district,
      province,
      postalCode,
      passwordHash: hashPassword(password),
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.schools.push(newSchool);
    saveDb(db);
    const user = {
      role: "school",
      id: newSchool.id,
      username: newSchool.schoolCode,
      displayName: newSchool.schoolName,
      schoolId: newSchool.id
    };
    res.status(201).json({
      token: signToken(user),
      user,
      school: sanitizeSchool(newSchool)
    });
  });
  app.post("/api/auth/login", (req, res) => {
    const role = req.body?.role;
    const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!username || !password) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E41\u0E25\u0E30\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19" });
      return;
    }
    if (role === "admin") {
      const expectedAdminUser = process.env.ADMIN_USERNAME?.trim() || "admin";
      if (username !== expectedAdminUser) {
        res.status(401).json({ error: "\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
        return;
      }
      const envPass = process.env.ADMIN_PASSCODE?.trim();
      let valid = false;
      if (envPass) {
        const a = Buffer.from(password, "utf-8");
        const b = Buffer.from(envPass, "utf-8");
        valid = a.length === b.length && import_crypto3.default.timingSafeEqual(a, b);
      } else if (db.adminCredentialHash) {
        valid = verifyPassword(password, db.adminCredentialHash);
      } else {
        res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E04\u0E23\u0E31\u0E49\u0E07\u0E41\u0E23\u0E01\u0E01\u0E48\u0E2D\u0E19\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A" });
        return;
      }
      if (!valid) {
        res.status(401).json({ error: "\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
        return;
      }
      const user = {
        role: "admin",
        id: "admin-root",
        username: expectedAdminUser,
        displayName: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A"
      };
      res.json({ token: signToken(user), user });
      return;
    }
    if (role === "school") {
      const school = db.schools.find(
        (s) => s.schoolCode.toLowerCase() === username.toLowerCase()
      );
      if (!school || !verifyPassword(password, school.passwordHash)) {
        res.status(401).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
        return;
      }
      const user = {
        role: "school",
        id: school.id,
        username: school.schoolCode,
        displayName: school.schoolName,
        schoolId: school.id
      };
      res.json({ token: signToken(user), user, school: sanitizeSchool(school) });
      return;
    }
    if (role === "judge") {
      const judge = db.judges.find(
        (j) => j.username.toLowerCase() === username.toLowerCase()
      );
      if (!judge || !verifyPassword(password, judge.passwordHash)) {
        res.status(401).json({ error: "\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
        return;
      }
      const user = {
        role: "judge",
        id: judge.id,
        username: judge.username,
        displayName: judge.fullName,
        judgeId: judge.id
      };
      res.json({ token: signToken(user), user, judge: sanitizeJudge(judge) });
      return;
    }
    res.status(400).json({ error: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
  });
  app.get("/api/auth/me", requireAuth(), (req, res) => {
    const user = req.user;
    if (user.role === "school") {
      const school = db.schools.find((s) => s.id === user.schoolId);
      if (!school) {
        res.status(401).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19" });
        return;
      }
      res.json({ user, school: sanitizeSchool(school) });
      return;
    }
    if (user.role === "judge") {
      const judge = db.judges.find((j) => j.id === user.judgeId);
      if (!judge) {
        res.status(401).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
        return;
      }
      res.json({ user, judge: sanitizeJudge(judge) });
      return;
    }
    res.json({ user });
  });
  app.get("/api/public/bootstrap", attachOptionalAuth, (req, res) => {
    const isAdmin = req.user?.role === "admin";
    if (!isAdmin) {
      const now = Date.now();
      if (!publicBootstrapCache || now >= publicBootstrapCache.expiresAt) {
        const summaries2 = buildSummaries();
        const approvedResults2 = {};
        for (const sum of summaries2) {
          if (sum.approved) {
            approvedResults2[`${sum.competitionId}__${sum.level}`] = computeRankedResults(
              sum.competitionId,
              sum.level,
              false
            );
          }
        }
        const jsonBuf = Buffer.from(
          JSON.stringify({
            competitions: COMPETITIONS,
            settings: db.settings,
            templates: db.templates,
            schedules: db.schedules,
            summaries: summaries2,
            approvedResults: approvedResults2,
            totals: {
              totalSchools: db.schools.length,
              totalRegistrations: db.registrations.length,
              totalJudges: db.judges.length
            }
          }),
          "utf-8"
        );
        const etag = `W/"${import_crypto3.default.createHash("sha1").update(jsonBuf).digest("hex").slice(0, 16)}"`;
        publicBootstrapCache = {
          json: jsonBuf,
          gzip: import_zlib2.default.gzipSync(jsonBuf, { level: 6 }),
          etag,
          expiresAt: now + PUBLIC_BOOTSTRAP_CACHE_TTL_MS
        };
        res.setHeader("X-Cache", "MISS");
      } else {
        res.setHeader("X-Cache", "HIT");
      }
      res.setHeader("Cache-Control", "public, max-age=5, stale-while-revalidate=10");
      res.setHeader("ETag", publicBootstrapCache.etag);
      res.vary("Accept-Encoding");
      if (String(req.headers["if-none-match"] || "").trim() === publicBootstrapCache.etag) {
        res.status(304).end();
        return;
      }
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      if (/\bgzip\b/i.test(String(req.headers["accept-encoding"] || ""))) {
        res.setHeader("Content-Encoding", "gzip");
        res.setHeader("Content-Length", String(publicBootstrapCache.gzip.length));
        res.end(publicBootstrapCache.gzip);
      } else {
        res.setHeader("Content-Length", String(publicBootstrapCache.json.length));
        res.end(publicBootstrapCache.json);
      }
      return;
    }
    const summaries = buildSummaries();
    const approvedResults = {};
    for (const sum of summaries) {
      approvedResults[`${sum.competitionId}__${sum.level}`] = computeRankedResults(
        sum.competitionId,
        sum.level,
        true
      );
    }
    res.setHeader("Cache-Control", "no-store");
    res.json({
      competitions: COMPETITIONS,
      settings: db.settings,
      templates: db.templates,
      schedules: db.schedules,
      summaries,
      approvedResults,
      totals: {
        totalSchools: db.schools.length,
        totalRegistrations: db.registrations.length,
        totalJudges: db.judges.length
      }
    });
  });
  app.post("/api/upload-photo", requireAuth(), (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === "string" ? req.body.dataUrl : "";
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ error: "\u0E23\u0E39\u0E1B\u0E41\u0E1A\u0E1A\u0E44\u0E1F\u0E25\u0E4C\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 (\u0E23\u0E2D\u0E07\u0E23\u0E31\u0E1A PNG, JPG, WebP \u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19)" });
      return;
    }
    const ext = match[1] === "jpeg" ? "jpg" : match[1];
    const buffer = Buffer.from(match[2], "base64");
    if (buffer.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: "\u0E02\u0E19\u0E32\u0E14\u0E44\u0E1F\u0E25\u0E4C\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E\u0E15\u0E49\u0E2D\u0E07\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 4 MB" });
      return;
    }
    const filename = `${import_crypto3.default.randomUUID()}.${ext}`;
    const targetPath = import_path3.default.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + import_path3.default.sep)) {
      res.status(400).json({ error: "\u0E0A\u0E37\u0E48\u0E2D\u0E44\u0E1F\u0E25\u0E4C\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    import_fs3.default.writeFileSync(targetPath, buffer);
    res.json({ url: `/uploads/${filename}` });
  });
  app.get("/api/registrations", requireAuth(), (req, res) => {
    const user = req.user;
    if (user.role === "admin") {
      res.json({
        registrations: db.registrations.map(enrichRegistration),
        schools: db.schools.map(sanitizeSchool)
      });
      return;
    }
    if (user.role === "school") {
      const own = db.registrations.filter((r) => r.schoolId === user.schoolId).map(enrichRegistration);
      res.json({ registrations: own });
      return;
    }
    if (user.role === "judge") {
      const judge = db.judges.find((j) => j.id === user.judgeId);
      if (!judge) {
        res.status(403).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
        return;
      }
      const allowed = db.registrations.filter((r) => isJudgeAssigned(judge, r.competitionId, r.level)).map(enrichRegistration);
      res.json({ registrations: allowed });
      return;
    }
    res.status(403).json({ error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E40\u0E02\u0E49\u0E32\u0E16\u0E36\u0E07" });
  });
  app.post("/api/registrations", requireAuth(["admin", "school"]), (req, res) => {
    const user = req.user;
    if (user.role === "school" && !db.settings.registrationOpen) {
      res.status(403).json({ error: "\u0E02\u0E13\u0E30\u0E19\u0E35\u0E49\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E1B\u0E34\u0E14\u0E23\u0E31\u0E1A\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    const schoolId = user.role === "admin" ? String(req.body?.schoolId || "").trim() : String(user.schoolId || "");
    const school = db.schools.find((s) => s.id === schoolId);
    if (!school) {
      res.status(400).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01" });
      return;
    }
    const competitionId = String(req.body?.competitionId || "").trim();
    const comp = getCompetitionById(competitionId);
    if (!comp) {
      res.status(400).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01" });
      return;
    }
    const level = req.body?.level;
    if (!comp.levels.includes(level)) {
      res.status(400).json({ error: "\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E19\u0E35\u0E49" });
      return;
    }
    const rawStudents = Array.isArray(req.body?.students) ? req.body.students : [];
    const students = rawStudents.slice(0, comp.teamSize).map((st) => ({
      id: st.id || `stu_${import_crypto3.default.randomUUID()}`,
      fullName: String(st.fullName || "").trim(),
      grade: String(st.grade || "").trim(),
      photoUrl: typeof st.photoUrl === "string" ? st.photoUrl.trim() : void 0
    })).filter((st) => st.fullName.length > 0);
    if (students.length === 0) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E23\u0E32\u0E22\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 1 \u0E04\u0E19" });
      return;
    }
    const rawCoaches = Array.isArray(req.body?.coaches) ? req.body.coaches : [];
    const coaches = rawCoaches.map((c) => ({
      id: c.id || `coa_${import_crypto3.default.randomUUID()}`,
      fullName: String(c.fullName || "").trim(),
      position: String(c.position || "\u0E04\u0E23\u0E39\u0E1C\u0E39\u0E49\u0E1D\u0E36\u0E01\u0E2A\u0E2D\u0E19").trim(),
      photoUrl: typeof c.photoUrl === "string" ? c.photoUrl.trim() : void 0
    })).filter((c) => c.fullName.length > 0);
    if (coaches.length === 0) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E0A\u0E37\u0E48\u0E2D\u0E04\u0E23\u0E39\u0E1C\u0E39\u0E49\u0E1D\u0E36\u0E01\u0E2A\u0E2D\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 1 \u0E17\u0E48\u0E32\u0E19" });
      return;
    }
    const preliminarySong = typeof req.body?.preliminarySong === "string" ? req.body.preliminarySong.trim() : "";
    const finalSong = typeof req.body?.finalSong === "string" ? req.body.finalSong.trim() : "";
    if (comp.requiresSongs && (!preliminarySong || !finalSong)) {
      res.status(400).json({
        error: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E1B\u0E23\u0E30\u0E01\u0E27\u0E14\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E2F \u0E15\u0E49\u0E2D\u0E07\u0E23\u0E30\u0E1A\u0E38\u0E17\u0E31\u0E49\u0E07\u0E0A\u0E37\u0E48\u0E2D\u0E40\u0E1E\u0E25\u0E07\u0E23\u0E2D\u0E1A\u0E04\u0E31\u0E14\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E41\u0E25\u0E30\u0E0A\u0E37\u0E48\u0E2D\u0E40\u0E1E\u0E25\u0E07\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19"
      });
      return;
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const newReg = {
      id: `reg_${import_crypto3.default.randomUUID()}`,
      schoolId: school.id,
      competitionId: comp.id,
      level,
      teamName: typeof req.body?.teamName === "string" ? req.body.teamName.trim() : "",
      students,
      coaches,
      preliminarySong: comp.requiresSongs ? preliminarySong : void 0,
      finalSong: comp.requiresSongs ? finalSong : void 0,
      createdAt: now,
      updatedAt: now
    };
    db.registrations.push(newReg);
    saveDb(db);
    res.status(201).json({ registration: enrichRegistration(newReg) });
  });
  app.put("/api/registrations/:id", requireAuth(["admin", "school"]), (req, res) => {
    const user = req.user;
    const idx = db.registrations.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23" });
      return;
    }
    const existing = db.registrations[idx];
    if (user.role === "school") {
      if (existing.schoolId !== user.schoolId) {
        res.status(403).json({ error: "\u0E04\u0E38\u0E13\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E14\u0E49\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E02\u0E2D\u0E07\u0E15\u0E19\u0E40\u0E2D\u0E07\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
        return;
      }
      if (!db.settings.registrationOpen) {
        res.status(403).json({ error: "\u0E02\u0E13\u0E30\u0E19\u0E35\u0E49\u0E1B\u0E34\u0E14\u0E23\u0E31\u0E1A\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E41\u0E01\u0E49\u0E44\u0E02\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E44\u0E14\u0E49" });
        return;
      }
    }
    const competitionId = String(req.body?.competitionId || existing.competitionId).trim();
    const comp = getCompetitionById(competitionId);
    if (!comp) {
      res.status(400).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
      return;
    }
    const level = req.body?.level || existing.level;
    if (!comp.levels.includes(level)) {
      res.status(400).json({ error: "\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E19\u0E35\u0E49" });
      return;
    }
    const rawStudents = Array.isArray(req.body?.students) ? req.body.students : existing.students;
    const students = rawStudents.slice(0, comp.teamSize).map((st) => ({
      id: st.id || `stu_${import_crypto3.default.randomUUID()}`,
      fullName: String(st.fullName || "").trim(),
      grade: String(st.grade || "").trim(),
      photoUrl: typeof st.photoUrl === "string" ? st.photoUrl.trim() : void 0
    })).filter((st) => st.fullName.length > 0);
    if (students.length === 0) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E23\u0E32\u0E22\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 1 \u0E04\u0E19" });
      return;
    }
    const rawCoaches = Array.isArray(req.body?.coaches) ? req.body.coaches : existing.coaches;
    const coaches = rawCoaches.map((c) => ({
      id: c.id || `coa_${import_crypto3.default.randomUUID()}`,
      fullName: String(c.fullName || "").trim(),
      position: String(c.position || "\u0E04\u0E23\u0E39\u0E1C\u0E39\u0E49\u0E1D\u0E36\u0E01\u0E2A\u0E2D\u0E19").trim(),
      photoUrl: typeof c.photoUrl === "string" ? c.photoUrl.trim() : void 0
    })).filter((c) => c.fullName.length > 0);
    if (coaches.length === 0) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E0A\u0E37\u0E48\u0E2D\u0E04\u0E23\u0E39\u0E1C\u0E39\u0E49\u0E1D\u0E36\u0E01\u0E2A\u0E2D\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 1 \u0E17\u0E48\u0E32\u0E19" });
      return;
    }
    const preliminarySong = typeof req.body?.preliminarySong === "string" ? req.body.preliminarySong.trim() : existing.preliminarySong || "";
    const finalSong = typeof req.body?.finalSong === "string" ? req.body.finalSong.trim() : existing.finalSong || "";
    if (comp.requiresSongs && (!preliminarySong || !finalSong)) {
      res.status(400).json({
        error: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E1B\u0E23\u0E30\u0E01\u0E27\u0E14\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E2F \u0E15\u0E49\u0E2D\u0E07\u0E23\u0E30\u0E1A\u0E38\u0E17\u0E31\u0E49\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E23\u0E2D\u0E1A\u0E04\u0E31\u0E14\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E41\u0E25\u0E30\u0E40\u0E1E\u0E25\u0E07\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19"
      });
      return;
    }
    const updated = {
      ...existing,
      competitionId: comp.id,
      level,
      teamName: typeof req.body?.teamName === "string" ? req.body.teamName.trim() : existing.teamName,
      students,
      coaches,
      preliminarySong: comp.requiresSongs ? preliminarySong : void 0,
      finalSong: comp.requiresSongs ? finalSong : void 0,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.registrations[idx] = updated;
    saveDb(db);
    res.json({ registration: enrichRegistration(updated) });
  });
  app.delete("/api/registrations/:id", requireAuth(["admin", "school"]), (req, res) => {
    const user = req.user;
    const idx = db.registrations.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23" });
      return;
    }
    const existing = db.registrations[idx];
    if (user.role === "school") {
      if (existing.schoolId !== user.schoolId) {
        res.status(403).json({ error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E25\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E02\u0E2D\u0E07\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E2D\u0E37\u0E48\u0E19" });
        return;
      }
      if (!db.settings.registrationOpen) {
        res.status(403).json({ error: "\u0E02\u0E13\u0E30\u0E19\u0E35\u0E49\u0E1B\u0E34\u0E14\u0E23\u0E31\u0E1A\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E25\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E44\u0E14\u0E49" });
        return;
      }
    }
    db.registrations.splice(idx, 1);
    db.scores = db.scores.filter((sc) => sc.registrationId !== existing.id);
    saveDb(db);
    res.json({ ok: true });
  });
  app.put("/api/school/profile", requireAuth(["school"]), (req, res) => {
    const user = req.user;
    const idx = db.schools.findIndex((s) => s.id === user.schoolId);
    if (idx === -1) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19" });
      return;
    }
    const school = db.schools[idx];
    const schoolName = typeof req.body?.schoolName === "string" ? req.body.schoolName.trim() : school.schoolName;
    const directorName = typeof req.body?.directorName === "string" ? req.body.directorName.trim() : school.directorName;
    const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : school.phone;
    const subdistrict = typeof req.body?.subdistrict === "string" ? req.body.subdistrict.trim() : school.subdistrict || "";
    const district = typeof req.body?.district === "string" ? req.body.district.trim() : school.district || "";
    const province = typeof req.body?.province === "string" ? req.body.province.trim() : school.province || "";
    const postalCode = typeof req.body?.postalCode === "string" ? req.body.postalCode.trim() : school.postalCode || "";
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    if (!schoolName || !directorName) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E0A\u0E37\u0E48\u0E2D\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E41\u0E25\u0E30\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E2D\u0E33\u0E19\u0E27\u0E22\u0E01\u0E32\u0E23" });
      return;
    }
    if (postalCode && !/^\d{5}$/.test(postalCode)) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E23\u0E2B\u0E31\u0E2A\u0E44\u0E1B\u0E23\u0E29\u0E13\u0E35\u0E22\u0E4C\u0E40\u0E1B\u0E47\u0E19\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02 5 \u0E2B\u0E25\u0E31\u0E01" });
      return;
    }
    school.schoolName = schoolName;
    school.directorName = directorName;
    school.phone = phone;
    school.subdistrict = subdistrict;
    school.district = district;
    school.province = province;
    school.postalCode = postalCode;
    if (newPassword.length > 0) {
      if (newPassword.length < 4) {
        res.status(400).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E43\u0E2B\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
        return;
      }
      school.passwordHash = hashPassword(newPassword);
    }
    db.schools[idx] = school;
    saveDb(db);
    res.json({ school: sanitizeSchool(school) });
  });
  app.get("/api/admin/schools", requireAuth(["admin"]), (_req, res) => {
    res.json({ schools: db.schools.map(sanitizeSchool) });
  });
  app.post("/api/admin/schools", requireAuth(["admin"]), (req, res) => {
    const schoolCode = typeof req.body?.schoolCode === "string" ? req.body.schoolCode.trim() : "";
    const schoolName = typeof req.body?.schoolName === "string" ? req.body.schoolName.trim() : "";
    const directorName = typeof req.body?.directorName === "string" ? req.body.directorName.trim() : "";
    const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
    const subdistrict = typeof req.body?.subdistrict === "string" ? req.body.subdistrict.trim() : "";
    const district = typeof req.body?.district === "string" ? req.body.district.trim() : "";
    const province = typeof req.body?.province === "string" ? req.body.province.trim() : "";
    const postalCode = typeof req.body?.postalCode === "string" ? req.body.postalCode.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!schoolCode || !schoolName || !directorName || password.length < 4) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32 \u0E0A\u0E37\u0E48\u0E2D\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19 \u0E1C\u0E39\u0E49\u0E2D\u0E33\u0E19\u0E27\u0E22\u0E01\u0E32\u0E23 \u0E41\u0E25\u0E30\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19 (\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23)" });
      return;
    }
    if (postalCode && !/^\d{5}$/.test(postalCode)) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E23\u0E2B\u0E31\u0E2A\u0E44\u0E1B\u0E23\u0E29\u0E13\u0E35\u0E22\u0E4C\u0E40\u0E1B\u0E47\u0E19\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02 5 \u0E2B\u0E25\u0E31\u0E01" });
      return;
    }
    if (db.schools.some((s) => s.schoolCode.toLowerCase() === schoolCode.toLowerCase())) {
      res.status(409).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E19\u0E35\u0E49\u0E21\u0E35\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    const school = {
      id: `sch_${import_crypto3.default.randomUUID()}`,
      schoolCode,
      schoolName,
      directorName,
      phone,
      subdistrict,
      district,
      province,
      postalCode,
      passwordHash: hashPassword(password),
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.schools.push(school);
    saveDb(db);
    res.status(201).json({ school: sanitizeSchool(school) });
  });
  app.put("/api/admin/schools/:id", requireAuth(["admin"]), (req, res) => {
    const idx = db.schools.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19" });
      return;
    }
    const existing = db.schools[idx];
    const schoolCode = typeof req.body?.schoolCode === "string" ? req.body.schoolCode.trim() : existing.schoolCode;
    const schoolName = typeof req.body?.schoolName === "string" ? req.body.schoolName.trim() : existing.schoolName;
    const directorName = typeof req.body?.directorName === "string" ? req.body.directorName.trim() : existing.directorName;
    const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : existing.phone;
    const subdistrict = typeof req.body?.subdistrict === "string" ? req.body.subdistrict.trim() : existing.subdistrict || "";
    const district = typeof req.body?.district === "string" ? req.body.district.trim() : existing.district || "";
    const province = typeof req.body?.province === "string" ? req.body.province.trim() : existing.province || "";
    const postalCode = typeof req.body?.postalCode === "string" ? req.body.postalCode.trim() : existing.postalCode || "";
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    if (!schoolCode || !schoolName || !directorName) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A\u0E16\u0E49\u0E27\u0E19" });
      return;
    }
    if (postalCode && !/^\d{5}$/.test(postalCode)) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E23\u0E2B\u0E31\u0E2A\u0E44\u0E1B\u0E23\u0E29\u0E13\u0E35\u0E22\u0E4C\u0E40\u0E1B\u0E47\u0E19\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02 5 \u0E2B\u0E25\u0E31\u0E01" });
      return;
    }
    const dup = db.schools.some(
      (s) => s.id !== existing.id && s.schoolCode.toLowerCase() === schoolCode.toLowerCase()
    );
    if (dup) {
      res.status(409).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E19\u0E35\u0E49\u0E0B\u0E49\u0E33\u0E01\u0E31\u0E1A\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E2D\u0E37\u0E48\u0E19" });
      return;
    }
    existing.schoolCode = schoolCode;
    existing.schoolName = schoolName;
    existing.directorName = directorName;
    existing.phone = phone;
    existing.subdistrict = subdistrict;
    existing.district = district;
    existing.province = province;
    existing.postalCode = postalCode;
    if (newPassword.length > 0) {
      if (newPassword.length < 4) {
        res.status(400).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
        return;
      }
      existing.passwordHash = hashPassword(newPassword);
    }
    db.schools[idx] = existing;
    saveDb(db);
    res.json({ school: sanitizeSchool(existing) });
  });
  app.delete("/api/admin/schools/:id", requireAuth(["admin"]), (req, res) => {
    const idx = db.schools.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19" });
      return;
    }
    const removedId = db.schools[idx].id;
    db.schools.splice(idx, 1);
    const removedRegIds = new Set(
      db.registrations.filter((r) => r.schoolId === removedId).map((r) => r.id)
    );
    db.registrations = db.registrations.filter((r) => r.schoolId !== removedId);
    db.scores = db.scores.filter((sc) => !removedRegIds.has(sc.registrationId));
    saveDb(db);
    res.json({ ok: true });
  });
  app.get("/api/judges", requireAuth(["admin", "judge"]), (req, res) => {
    const user = req.user;
    if (user.role === "admin") {
      res.json({ judges: db.judges.map(sanitizeJudge) });
      return;
    }
    const own = db.judges.find((j) => j.id === user.judgeId);
    if (!own) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    res.json({ judges: [sanitizeJudge(own)] });
  });
  app.put("/api/judge/photo", requireAuth(["judge", "admin"]), (req, res) => {
    const user = req.user;
    const targetId = user.role === "admin" ? String(req.body?.judgeId || "") : String(user.judgeId || "");
    const idx = db.judges.findIndex((j) => j.id === targetId);
    if (idx === -1) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    db.judges[idx].photoUrl = typeof req.body?.photoUrl === "string" ? req.body.photoUrl.trim() : "";
    saveDb(db);
    res.json({ judge: sanitizeJudge(db.judges[idx]) });
  });
  app.post("/api/admin/judges", requireAuth(["admin"]), (req, res) => {
    const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
    const fullName = typeof req.body?.fullName === "string" ? req.body.fullName.trim() : "";
    const position = typeof req.body?.position === "string" ? req.body.position.trim() : "";
    const photoUrl = typeof req.body?.photoUrl === "string" ? req.body.photoUrl.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const assignments = Array.isArray(req.body?.assignments) ? req.body.assignments.filter(
      (a) => getCompetitionById(a.competitionId)?.levels.includes(a.level)
    ) : [];
    if (!username || !fullName || password.length < 4) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49 \u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23 \u0E41\u0E25\u0E30\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19 (\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23)" });
      return;
    }
    if (db.judges.some((j) => j.username.toLowerCase() === username.toLowerCase())) {
      res.status(409).json({ error: "\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49\u0E21\u0E35\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    const newJudge = {
      id: `jdg_${import_crypto3.default.randomUUID()}`,
      username,
      fullName,
      position: position || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19",
      photoUrl: photoUrl || void 0,
      assignments,
      passwordHash: hashPassword(password),
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.judges.push(newJudge);
    saveDb(db);
    res.status(201).json({ judge: sanitizeJudge(newJudge) });
  });
  app.put("/api/admin/judges/:id", requireAuth(["admin"]), (req, res) => {
    const idx = db.judges.findIndex((j) => j.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    const existing = db.judges[idx];
    const username = typeof req.body?.username === "string" ? req.body.username.trim() : existing.username;
    const fullName = typeof req.body?.fullName === "string" ? req.body.fullName.trim() : existing.fullName;
    const position = typeof req.body?.position === "string" ? req.body.position.trim() : existing.position;
    const photoUrl = typeof req.body?.photoUrl === "string" ? req.body.photoUrl.trim() : existing.photoUrl;
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    const assignments = Array.isArray(req.body?.assignments) ? req.body.assignments.filter(
      (a) => getCompetitionById(a.competitionId)?.levels.includes(a.level)
    ) : existing.assignments;
    if (!username || !fullName) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E41\u0E25\u0E30\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    if (db.judges.some(
      (j) => j.id !== existing.id && j.username.toLowerCase() === username.toLowerCase()
    )) {
      res.status(409).json({ error: "\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E0B\u0E49\u0E33\u0E01\u0E31\u0E1A\u0E17\u0E48\u0E32\u0E19\u0E2D\u0E37\u0E48\u0E19" });
      return;
    }
    existing.username = username;
    existing.fullName = fullName;
    existing.position = position;
    existing.photoUrl = photoUrl;
    existing.assignments = assignments;
    if (newPassword.length > 0) {
      if (newPassword.length < 4) {
        res.status(400).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
        return;
      }
      existing.passwordHash = hashPassword(newPassword);
    }
    db.judges[idx] = existing;
    saveDb(db);
    res.json({ judge: sanitizeJudge(existing) });
  });
  app.delete("/api/admin/judges/:id", requireAuth(["admin"]), (req, res) => {
    const idx = db.judges.findIndex((j) => j.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    const removedId = db.judges[idx].id;
    db.judges.splice(idx, 1);
    db.scores = db.scores.filter((sc) => sc.judgeId !== removedId);
    saveDb(db);
    res.json({ ok: true });
  });
  app.put("/api/admin/settings", requireAuth(["admin"]), (req, res) => {
    if (req.body?.settings && typeof req.body.settings === "object") {
      const s = req.body.settings;
      db.settings = {
        registrationOpen: typeof s.registrationOpen === "boolean" ? s.registrationOpen : db.settings.registrationOpen,
        eventName: typeof s.eventName === "string" && s.eventName.trim() ? s.eventName.trim() : db.settings.eventName,
        eventSubtitle: typeof s.eventSubtitle === "string" ? s.eventSubtitle.trim() : db.settings.eventSubtitle,
        eventDateText: typeof s.eventDateText === "string" && s.eventDateText.trim() ? s.eventDateText.trim() : db.settings.eventDateText,
        organizerName: typeof s.organizerName === "string" ? s.organizerName.trim() : db.settings.organizerName
      };
    }
    if (req.body?.templates && typeof req.body.templates === "object") {
      const t = req.body.templates;
      db.templates = {
        contestantCardBg: t.contestantCardBg !== void 0 ? String(t.contestantCardBg || "") : db.templates.contestantCardBg,
        coachCardBg: t.coachCardBg !== void 0 ? String(t.coachCardBg || "") : db.templates.coachCardBg,
        judgeCardBg: t.judgeCardBg !== void 0 ? String(t.judgeCardBg || "") : db.templates.judgeCardBg,
        judgeCertBg: t.judgeCertBg !== void 0 ? String(t.judgeCertBg || "") : db.templates.judgeCertBg,
        participantCertBg: t.participantCertBg !== void 0 ? String(t.participantCertBg || "") : db.templates.participantCertBg
      };
    }
    saveDb(db);
    res.json({ settings: db.settings, templates: db.templates });
  });
  app.put("/api/admin/password", requireAuth(["admin"]), (req, res) => {
    if (isEnvAdminConfigured()) {
      res.status(400).json({
        error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E16\u0E39\u0E01\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E44\u0E27\u0E49\u0E1C\u0E48\u0E32\u0E19\u0E15\u0E31\u0E27\u0E41\u0E1B\u0E23\u0E2A\u0E20\u0E32\u0E1E\u0E41\u0E27\u0E14\u0E25\u0E49\u0E2D\u0E21 ADMIN_PASSCODE \u0E01\u0E23\u0E38\u0E13\u0E32\u0E41\u0E01\u0E49\u0E44\u0E02\u0E43\u0E19\u0E2B\u0E19\u0E49\u0E32 Settings -> Secrets"
      });
      return;
    }
    const currentPassword = typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword.trim() : "";
    if (!db.adminCredentialHash || !verifyPassword(currentPassword, db.adminCredentialHash)) {
      res.status(401).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E40\u0E14\u0E34\u0E21\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E43\u0E2B\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 6 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
      return;
    }
    db.adminCredentialHash = hashPassword(newPassword);
    saveDb(db);
    res.json({ ok: true });
  });
  app.put("/api/admin/schedules", requireAuth(["admin"]), (req, res) => {
    const items = Array.isArray(req.body?.schedules) ? req.body.schedules : [req.body];
    for (const item of items) {
      if (!item?.competitionId || !item?.level) continue;
      const idx = db.schedules.findIndex(
        (s) => s.competitionId === item.competitionId && s.level === item.level
      );
      if (idx !== -1) {
        db.schedules[idx] = {
          competitionId: item.competitionId,
          level: item.level,
          venue: typeof item.venue === "string" ? item.venue.trim() : db.schedules[idx].venue,
          dateText: typeof item.dateText === "string" ? item.dateText.trim() : db.schedules[idx].dateText,
          timeText: typeof item.timeText === "string" ? item.timeText.trim() : db.schedules[idx].timeText,
          notes: typeof item.notes === "string" ? item.notes.trim() : db.schedules[idx].notes
        };
      }
    }
    saveDb(db);
    res.json({ schedules: db.schedules });
  });
  app.get("/api/judge/scores", requireAuth(["judge"]), (req, res) => {
    const judgeId = req.user.judgeId;
    const ownScores = db.scores.filter((sc) => sc.judgeId === judgeId);
    res.json({ scores: ownScores });
  });
  app.post("/api/judge/scores", requireAuth(["judge"]), (req, res) => {
    const judgeId = req.user.judgeId;
    const judge = db.judges.find((j) => j.id === judgeId);
    if (!judge) {
      res.status(403).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    const registrationId = String(req.body?.registrationId || "").trim();
    const reg = db.registrations.find((r) => r.id === registrationId);
    if (!reg) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E17\u0E35\u0E21\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
      return;
    }
    if (!isJudgeAssigned(judge, reg.competitionId, reg.level)) {
      res.status(403).json({ error: "\u0E17\u0E48\u0E32\u0E19\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E23\u0E31\u0E1A\u0E21\u0E2D\u0E1A\u0E2B\u0E21\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E30\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E19\u0E35\u0E49" });
      return;
    }
    const score = Number(req.body?.score);
    if (Number.isNaN(score) || score < 0 || score > 100) {
      res.status(400).json({ error: "\u0E04\u0E30\u0E41\u0E19\u0E19\u0E15\u0E49\u0E2D\u0E07\u0E2D\u0E22\u0E39\u0E48\u0E23\u0E30\u0E2B\u0E27\u0E48\u0E32\u0E07 0 \u0E16\u0E36\u0E07 100 \u0E04\u0E30\u0E41\u0E19\u0E19" });
      return;
    }
    const comment = typeof req.body?.comment === "string" ? req.body.comment.trim() : "";
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const idx = db.scores.findIndex(
      (sc) => sc.registrationId === reg.id && sc.judgeId === judge.id && sc.competitionId === reg.competitionId && sc.level === reg.level
    );
    if (idx !== -1) {
      db.scores[idx] = {
        ...db.scores[idx],
        score: Number(score.toFixed(2)),
        comment,
        judgeName: judge.fullName,
        updatedAt: now
      };
    } else {
      db.scores.push({
        id: `scr_${import_crypto3.default.randomUUID()}`,
        registrationId: reg.id,
        competitionId: reg.competitionId,
        level: reg.level,
        judgeId: judge.id,
        judgeName: judge.fullName,
        score: Number(score.toFixed(2)),
        comment,
        updatedAt: now
      });
    }
    saveDb(db);
    res.json({ ok: true });
  });
  app.get("/api/results", attachOptionalAuth, (req, res) => {
    const competitionId = String(req.query?.competitionId || "");
    const level = String(req.query?.level || "");
    const isAdmin = req.user?.role === "admin";
    const approval = db.approvals.find(
      (a) => a.competitionId === competitionId && a.level === level
    );
    const approved = Boolean(approval?.approved);
    if (!approved && !isAdmin) {
      res.json({
        approved: false,
        results: []
      });
      return;
    }
    const results = computeRankedResults(competitionId, level, isAdmin);
    res.json({
      approved,
      approvedAt: approval?.approvedAt,
      results
    });
  });
  app.put("/api/admin/results/approve", requireAuth(["admin"]), (req, res) => {
    const competitionId = String(req.body?.competitionId || "").trim();
    const level = req.body?.level;
    const approved = Boolean(req.body?.approved);
    const comp = getCompetitionById(competitionId);
    if (!comp || !comp.levels.includes(level)) {
      res.status(400).json({ error: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const idx = db.approvals.findIndex(
      (a) => a.competitionId === competitionId && a.level === level
    );
    const record = {
      competitionId,
      level,
      approved,
      approvedAt: approved ? (/* @__PURE__ */ new Date()).toISOString() : void 0
    };
    if (idx !== -1) {
      db.approvals[idx] = record;
    } else {
      db.approvals.push(record);
    }
    saveDb(db);
    res.json({ approval: record, summaries: buildSummaries() });
  });
  const distDir = import_path3.default.resolve(process.cwd(), "dist");
  const hasBuiltDist = import_fs3.default.existsSync(import_path3.default.resolve(distDir, "index.html"));
  const isPassenger = Boolean(
    process.env.IN_PASSENGER || process.env.PASSENGER_APP_ENV || process.env.PASSENGER_BASE_URI
  );
  const isDevLifecycle = (process.env.npm_lifecycle_event === "dev" || process.env.NODE_ENV === "development") && !isPassenger;
  const isProductionMode = isPassenger || process.env.NODE_ENV === "production" || !isDevLifecycle && hasBuiltDist;
  const listenApp = () => {
    const onListening = () => {
      console.log(
        `Makha Bucha Competition Server running on ${typeof PORT === "number" ? `http://localhost:${PORT}` : PORT}`
      );
    };
    const httpServer = typeof PORT === "number" ? app.listen(PORT, "0.0.0.0", onListening) : app.listen(PORT, onListening);
    const gState = globalThis;
    if (!gState.__mbSignalsInstalled) {
      gState.__mbSignalsInstalled = true;
      let shuttingDown = false;
      const gracefulShutdown = () => {
        if (shuttingDown) return;
        shuttingDown = true;
        try {
          if (typeof gState.__mbShutdownHook === "function") {
            gState.__mbShutdownHook();
          }
        } catch {
        }
        const forceTimer = setTimeout(() => process.exit(0), 2500);
        if (typeof forceTimer.unref === "function") {
          forceTimer.unref();
        }
        try {
          httpServer.close(() => {
            clearTimeout(forceTimer);
            process.exit(0);
          });
        } catch {
          process.exit(0);
        }
      };
      process.once("SIGTERM", gracefulShutdown);
      process.once("SIGINT", gracefulShutdown);
    }
    return httpServer;
  };
  if (!isProductionMode) {
    import("vite").then(
      ({ createServer: createViteServer }) => createViteServer({
        server: { middlewareMode: true },
        appType: "spa"
      })
    ).then((vite) => {
      app.use(vite.middlewares);
      listenApp();
    }).catch((err) => {
      console.error("Failed to start Vite dev server:", err);
      process.exit(1);
    });
    return null;
  }
  app.use(
    import_express2.default.static(distDir, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith(".js") || filePath.endsWith(".mjs")) {
          res.setHeader("Content-Type", "application/javascript; charset=utf-8");
        } else if (filePath.endsWith(".css")) {
          res.setHeader("Content-Type", "text/css; charset=utf-8");
        } else if (filePath.endsWith(".wasm")) {
          res.setHeader("Content-Type", "application/wasm");
        } else if (filePath.endsWith(".svg")) {
          res.setHeader("Content-Type", "image/svg+xml");
        } else if (filePath.endsWith(".json")) {
          res.setHeader("Content-Type", "application/json; charset=utf-8");
        }
        const normalized = filePath.replace(/\\/g, "/");
        if (normalized.endsWith("/index.html")) {
          res.setHeader("Cache-Control", "no-cache");
        } else if (normalized.includes("/assets/")) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        } else {
          res.setHeader("Cache-Control", "public, max-age=3600");
        }
      }
    })
  );
  app.get("*", (_req, res) => {
    const indexFile = import_path3.default.resolve(distDir, "index.html");
    if (!import_fs3.default.existsSync(indexFile)) {
      res.status(503).type("html").send(
        '<!doctype html><html lang="th"><meta charset="utf-8"><body style="font-family:sans-serif;padding:32px;line-height:1.7"><h2>\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49 Build \u0E2B\u0E19\u0E49\u0E32\u0E40\u0E27\u0E47\u0E1A (dist/index.html)</h2><p>\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E31\u0E19\u0E04\u0E33\u0E2A\u0E31\u0E48\u0E07 <code>npm run build</code> \u0E43\u0E19 Plesk \u0E2B\u0E23\u0E37\u0E2D\u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C \u0E41\u0E25\u0E49\u0E27\u0E01\u0E14 Restart App \u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07</p></body></html>'
      );
      return;
    }
    res.sendFile(indexFile);
  });
  return listenApp();
}
var server_default = startServer();
