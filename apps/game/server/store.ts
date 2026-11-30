// 계정, 세션, 전적을 SQLite(node:sqlite)에 둡니다.
// 세션은 서명한 쿠키가 아니라 DB의 행이라, 기기별로 보고 지울 수 있습니다(다른 기기 로그아웃).
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const SESSION_DAYS = 30;
const DAY = 86_400_000;

export type User = { id: number; username: string };
export type SessionRow = { id: number; user_id: number; created_at: number; last_seen: number; expires_at: number; user_agent: string };
export type Outcome = "win" | "lose" | "draw" | "solved" | "gaveup";

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, saltHex, hashHex] = stored.split("$");
  if (algo !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

// 쿠키에는 무작위 토큰을, DB에는 그 해시만 둡니다. DB가 새어도 바로 로그인할 수 없습니다
const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

function queries(db: DatabaseSync) {
  return {
    userByName: db.prepare("SELECT id, username, password_hash FROM users WHERE username = ?"),
    insertUser: db.prepare("INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)"),
    insertSession: db.prepare("INSERT INTO sessions (token_hash, user_id, created_at, last_seen, expires_at, user_agent) VALUES (?, ?, ?, ?, ?, ?)"),
    sessionByHash: db.prepare(
      "SELECT s.id, s.user_id, s.created_at, s.last_seen, s.expires_at, s.user_agent, u.username FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?",
    ),
    touch: db.prepare("UPDATE sessions SET last_seen = ?, expires_at = ? WHERE id = ?"),
    sessions: db.prepare("SELECT id, user_id, created_at, last_seen, expires_at, user_agent FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY last_seen DESC"),
    deleteSession: db.prepare("DELETE FROM sessions WHERE id = ? AND user_id = ?"),
    deleteOthers: db.prepare("DELETE FROM sessions WHERE user_id = ? AND id != ?"),
    deleteExpired: db.prepare("DELETE FROM sessions WHERE expires_at <= ?"),
    insertResult: db.prepare("INSERT INTO results (user_id, mode, outcome, guesses, opponent, finished_at) VALUES (?, ?, ?, ?, ?, ?)"),
    stats: db.prepare("SELECT mode, outcome, COUNT(*) AS n, MIN(guesses) AS best, AVG(guesses) AS avg FROM results WHERE user_id = ? GROUP BY mode, outcome"),
  };
}

export class Store {
  readonly db: DatabaseSync;
  #q: ReturnType<typeof queries>;

  constructor(file: string, private now: () => number = Date.now) {
    this.db = new DatabaseSync(file);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA busy_timeout = 5000;
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY,
        token_hash TEXT NOT NULL UNIQUE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at INTEGER NOT NULL,
        last_seen INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        user_agent TEXT NOT NULL DEFAULT ''
      );
      CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
      CREATE TABLE IF NOT EXISTS results (
        id INTEGER PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        mode TEXT NOT NULL,
        outcome TEXT NOT NULL,
        guesses INTEGER NOT NULL,
        opponent TEXT,
        finished_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS results_user ON results(user_id, mode);
    `);
    this.#q = queries(this.db);
  }

  findUser(username: string) {
    return this.#q.userByName.get(username) as (User & { password_hash: string }) | undefined;
  }

  /** 아이디가 이미 있으면 null (UNIQUE 제약이 동시 가입도 막습니다) */
  async createUser(username: string, password: string): Promise<User | null> {
    const hash = await hashPassword(password);
    try {
      const r = this.#q.insertUser.run(username, hash, this.now());
      return { id: Number(r.lastInsertRowid), username };
    } catch {
      return null;
    }
  }

  createSession(userId: number, userAgent: string): string {
    const token = randomBytes(32).toString("base64url");
    const t = this.now();
    this.#q.insertSession.run(tokenHash(token), userId, t, t, t + SESSION_DAYS * DAY, userAgent.slice(0, 200));
    return token;
  }

  /** 쓸 때마다 만료를 30일 뒤로 밀어 줍니다(자주 쓰는 기기는 계속 로그인). 쓰기는 한 시간에 한 번만 */
  sessionUser(token: string | undefined): { user: User; sessionId: number } | null {
    if (!token) return null;
    const row = this.#q.sessionByHash.get(tokenHash(token)) as (SessionRow & { username: string }) | undefined;
    const t = this.now();
    if (!row || row.expires_at <= t) return null;
    if (t - row.last_seen > DAY / 24) this.#q.touch.run(t, t + SESSION_DAYS * DAY, row.id);
    return { user: { id: row.user_id, username: row.username }, sessionId: row.id };
  }

  revokeToken(token: string | undefined) {
    if (!token) return;
    const row = this.#q.sessionByHash.get(tokenHash(token)) as SessionRow | undefined;
    if (row) this.#q.deleteSession.run(row.id, row.user_id);
  }

  listSessions(userId: number) {
    return this.#q.sessions.all(userId, this.now()) as SessionRow[];
  }

  revokeSession(userId: number, sessionId: number) {
    return Number(this.#q.deleteSession.run(sessionId, userId).changes) > 0;
  }

  revokeOthers(userId: number, keepId: number) {
    return Number(this.#q.deleteOthers.run(userId, keepId).changes);
  }

  pruneSessions() {
    this.#q.deleteExpired.run(this.now());
  }

  record(userId: number, mode: "solo" | "duel", outcome: Outcome, guesses: number, opponent: string | null = null) {
    this.#q.insertResult.run(userId, mode, outcome, guesses, opponent, this.now());
  }

  stats(userId: number) {
    const rows = this.#q.stats.all(userId) as { mode: string; outcome: Outcome; n: number; best: number; avg: number }[];
    const get = (mode: string, outcome: Outcome) => rows.find((r) => r.mode === mode && r.outcome === outcome);
    const solved = get("solo", "solved");
    return {
      solo: { solved: solved?.n ?? 0, gaveUp: get("solo", "gaveup")?.n ?? 0, best: solved?.best ?? null, avg: solved ? Math.round(solved.avg * 10) / 10 : null },
      duel: { win: get("duel", "win")?.n ?? 0, lose: get("duel", "lose")?.n ?? 0, draw: get("duel", "draw")?.n ?? 0 },
    };
  }
}
