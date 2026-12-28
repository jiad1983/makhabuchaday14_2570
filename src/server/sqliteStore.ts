import crypto from 'crypto';
import fs from 'fs';
import { createRequire } from 'module';
import path from 'path';

export const STORE_DOMAIN_KEYS = [
  'system',
  'schools',
  'judges',
  'managers',
  'registrars',
  'schedules',
  'registrations',
  'scores',
  'criteria',
] as const;

export type StoreDomainKey = (typeof STORE_DOMAIN_KEYS)[number];

export interface PersistedDharmaClaim {
  registrationId: string;
  actorId: string;
  judgeId: string;
  judgeName: string;
  competitionId: string;
  level: string;
  claimedAt: number;
  expiresAt: number;
}

export interface StoreBackendDriver {
  readonly engine: 'sqlite-wal' | 'atomic-json';
  readonly dbPath: string;
  hasInitialized(): boolean;
  loadDomain<T>(key: StoreDomainKey, fallback: T): T;
  saveDomains(payloads: Partial<Record<StoreDomainKey, unknown>>): void;
  getDharmaClaims(nowMs?: number): Map<string, PersistedDharmaClaim>;
  upsertDharmaClaim(claim: PersistedDharmaClaim): void;
  deleteDharmaClaim(registrationId: string): void;
  deleteDharmaClaimsByActor(actorId: string): number;
  purgeExpiredDharmaClaims(nowMs?: number): void;
  close?: () => void;
}

interface SqliteDatabaseLike {
  exec(sql: string): void;
  close?: () => void;
  prepare(sql: string): {
    get(...params: unknown[]): Record<string, unknown> | undefined;
    all(...params: unknown[]): Array<Record<string, unknown>>;
    run(...params: unknown[]): { changes: number };
  };
}

function tryOpenNodeSqlite(dbFile: string): SqliteDatabaseLike | null {
  try {
    let mod: { DatabaseSync?: new (p: string) => SqliteDatabaseLike } | null = null;
    if (typeof import.meta !== 'undefined' && typeof import.meta.url === 'string' && import.meta.url) {
      const req = createRequire(import.meta.url);
      mod = req('node:sqlite') as { DatabaseSync?: new (p: string) => SqliteDatabaseLike };
    } else if (typeof process !== 'undefined' && typeof process.cwd === 'function') {
      const req = createRequire(`${process.cwd()}/package.json`);
      mod = req('node:sqlite') as { DatabaseSync?: new (p: string) => SqliteDatabaseLike };
    }
    if (!mod || typeof mod.DatabaseSync !== 'function') {
      return null;
    }
    const db = new mod.DatabaseSync(dbFile);
    db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
      PRAGMA busy_timeout = 15000;
      PRAGMA temp_store = MEMORY;
      PRAGMA cache_size = -32000;
      PRAGMA mmap_size = 67108864;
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
    return db;
  } catch {
    return null;
  }
}

export function createStoreBackendDriver(options: {
  dataDir: string;
  storeDir: string;
  legacyJsonFiles: Record<StoreDomainKey, string>;
}): StoreBackendDriver {
  const { dataDir, storeDir, legacyJsonFiles } = options;
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(storeDir, { recursive: true });

  const sqliteDbFile = path.resolve(dataDir, 'app.db');
  const sqlite = tryOpenNodeSqlite(sqliteDbFile);
  const lastHashes = new Map<StoreDomainKey, string>();

  if (sqlite) {
    const selectDomainStmt = sqlite.prepare('SELECT json_value, sha256 FROM kv_domains WHERE domain_key = ?');
    const upsertDomainStmt = sqlite.prepare(
      'INSERT INTO kv_domains (domain_key, json_value, sha256, updated_at) VALUES (?, ?, ?, ?) ' +
        'ON CONFLICT(domain_key) DO UPDATE SET json_value = excluded.json_value, sha256 = excluded.sha256, updated_at = excluded.updated_at'
    );

    // Automatic one-time migration from legacy JSON files if SQLite DB is fresh
    const sysRow = selectDomainStmt.get('system');
    if (!sysRow && fs.existsSync(legacyJsonFiles.system)) {
      const nowIso = new Date().toISOString();
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        for (const key of STORE_DOMAIN_KEYS) {
          const jsonPath = legacyJsonFiles[key];
          if (!jsonPath || !fs.existsSync(jsonPath)) continue;
          const raw = fs.readFileSync(jsonPath, 'utf-8');
          JSON.parse(raw);
          const hash = crypto.createHash('sha256').update(raw).digest('hex');
          upsertDomainStmt.run(key, raw, hash, nowIso);
          lastHashes.set(key, hash);
        }
        sqlite.exec('COMMIT');
      } catch {
        try {
          sqlite.exec('ROLLBACK');
        } catch {
          // ignore rollback error
        }
      }
    }

    const selectClaimsStmt = sqlite.prepare(
      'SELECT registration_id, actor_id, judge_id, judge_name, competition_id, level, claimed_at, expires_at FROM dharma_claims WHERE expires_at > ?'
    );
    const upsertClaimStmt = sqlite.prepare(
      'INSERT INTO dharma_claims (registration_id, actor_id, judge_id, judge_name, competition_id, level, claimed_at, expires_at) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?) ' +
        'ON CONFLICT(registration_id) DO UPDATE SET actor_id = excluded.actor_id, judge_id = excluded.judge_id, judge_name = excluded.judge_name, competition_id = excluded.competition_id, level = excluded.level, claimed_at = excluded.claimed_at, expires_at = excluded.expires_at'
    );
    const deleteClaimStmt = sqlite.prepare('DELETE FROM dharma_claims WHERE registration_id = ?');
    const deleteByActorStmt = sqlite.prepare('DELETE FROM dharma_claims WHERE actor_id = ?');
    const purgeExpiredStmt = sqlite.prepare('DELETE FROM dharma_claims WHERE expires_at <= ?');

    return {
      engine: 'sqlite-wal',
      dbPath: sqliteDbFile,
      hasInitialized(): boolean {
        return Boolean(selectDomainStmt.get('system'));
      },
      loadDomain<T>(key: StoreDomainKey, fallback: T): T {
        const row = selectDomainStmt.get(key);
        if (!row || typeof row.json_value !== 'string') {
          return fallback;
        }
        try {
          if (typeof row.sha256 === 'string') {
            lastHashes.set(key, row.sha256);
          }
          return JSON.parse(row.json_value) as T;
        } catch {
          return fallback;
        }
      },
      saveDomains(payloads: Partial<Record<StoreDomainKey, unknown>>): void {
        const pending: Array<{ key: StoreDomainKey; raw: string; hash: string }> = [];
        for (const key of STORE_DOMAIN_KEYS) {
          if (!(key in payloads)) continue;
          const raw = JSON.stringify(payloads[key]);
          const hash = crypto.createHash('sha256').update(raw).digest('hex');
          if (lastHashes.get(key) === hash) continue;
          pending.push({ key, raw, hash });
        }
        if (pending.length === 0) return;

        const nowIso = new Date().toISOString();
        sqlite.exec('BEGIN IMMEDIATE');
        try {
          for (const item of pending) {
            upsertDomainStmt.run(item.key, item.raw, item.hash, nowIso);
            lastHashes.set(item.key, item.hash);
          }
          sqlite.exec('COMMIT');
        } catch (err) {
          try {
            sqlite.exec('ROLLBACK');
          } catch {
            // ignore rollback error
          }
          throw err;
        }
      },
      getDharmaClaims(nowMs = Date.now()): Map<string, PersistedDharmaClaim> {
        purgeExpiredStmt.run(nowMs);
        const rows = selectClaimsStmt.all(nowMs);
        const out = new Map<string, PersistedDharmaClaim>();
        for (const r of rows) {
          const regId = String(r.registration_id || '');
          if (!regId) continue;
          out.set(regId, {
            registrationId: regId,
            actorId: String(r.actor_id || ''),
            judgeId: String(r.judge_id || ''),
            judgeName: String(r.judge_name || ''),
            competitionId: String(r.competition_id || 'comp-7'),
            level: String(r.level || ''),
            claimedAt: Number(r.claimed_at || 0),
            expiresAt: Number(r.expires_at || 0),
          });
        }
        return out;
      },
      upsertDharmaClaim(claim: PersistedDharmaClaim): void {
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
      deleteDharmaClaim(registrationId: string): void {
        deleteClaimStmt.run(registrationId);
      },
      deleteDharmaClaimsByActor(actorId: string): number {
        return Number(deleteByActorStmt.run(actorId).changes || 0);
      },
      purgeExpiredDharmaClaims(nowMs = Date.now()): void {
        purgeExpiredStmt.run(nowMs);
      },
      close(): void {
        try {
          sqlite.close?.();
        } catch {
          // ignore close error on shutdown
        }
      },
    };
  }

  // Fallback atomic JSON driver (legacy Node < 22.5)
  const memClaims = new Map<string, PersistedDharmaClaim>();
  const writeAtomicJson = (filePath: string, data: unknown) => {
    const tmpFile = `${filePath}.${crypto.randomUUID()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpFile, filePath);
  };

  return {
    engine: 'atomic-json',
    dbPath: storeDir,
    hasInitialized(): boolean {
      return fs.existsSync(legacyJsonFiles.system);
    },
    loadDomain<T>(key: StoreDomainKey, fallback: T): T {
      const fp = legacyJsonFiles[key];
      if (!fp || !fs.existsSync(fp)) return fallback;
      try {
        const raw = fs.readFileSync(fp, 'utf-8');
        lastHashes.set(key, crypto.createHash('sha256').update(raw).digest('hex'));
        return JSON.parse(raw) as T;
      } catch {
        return fallback;
      }
    },
    saveDomains(payloads: Partial<Record<StoreDomainKey, unknown>>): void {
      for (const key of STORE_DOMAIN_KEYS) {
        if (!(key in payloads)) continue;
        const fp = legacyJsonFiles[key];
        const raw = JSON.stringify(payloads[key]);
        const hash = crypto.createHash('sha256').update(raw).digest('hex');
        if (lastHashes.get(key) === hash) continue;
        writeAtomicJson(fp, payloads[key]);
        lastHashes.set(key, hash);
      }
    },
    getDharmaClaims(nowMs = Date.now()): Map<string, PersistedDharmaClaim> {
      for (const [k, v] of memClaims.entries()) {
        if (v.expiresAt <= nowMs) memClaims.delete(k);
      }
      return new Map(memClaims);
    },
    upsertDharmaClaim(claim: PersistedDharmaClaim): void {
      memClaims.set(claim.registrationId, claim);
    },
    deleteDharmaClaim(registrationId: string): void {
      memClaims.delete(registrationId);
    },
    deleteDharmaClaimsByActor(actorId: string): number {
      let c = 0;
      for (const [k, v] of memClaims.entries()) {
        if (v.actorId === actorId) {
          memClaims.delete(k);
          c++;
        }
      }
      return c;
    },
    purgeExpiredDharmaClaims(nowMs = Date.now()): void {
      for (const [k, v] of memClaims.entries()) {
        if (v.expiresAt <= nowMs) memClaims.delete(k);
      }
    },
  };
}
