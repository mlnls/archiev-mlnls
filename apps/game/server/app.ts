import { randomUUID } from "node:crypto";
import { Hono, type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { HTTPException } from "hono/http-exception";
import { streamSSE } from "hono/streaming";
import { isGuess, randomEquation, signals, solved, type Signal } from "../shared/rules";
import { RoomError, Rooms } from "./rooms";
import { SESSION_DAYS, verifyPassword, type Store, type User } from "./store";

export type Config = { origin: string; secureCookie: boolean };

const COOKIE = "game_session";
const USERNAME = /^[a-z0-9_\-가-힣]{2,20}$/;
const SOLO_MAX_GUESSES = 30;

/** IP나 사용자마다 정해진 시간 창에 몇 번까지 */
export class RateLimiter {
  #hits = new Map<string, { n: number; reset: number }>();
  constructor(private max: number, private windowMs: number) {}
  allow(key: string, now = Date.now()) {
    if (this.#hits.size > 10_000) this.#hits.clear();
    const cur = this.#hits.get(key);
    if (!cur || cur.reset < now) {
      this.#hits.set(key, { n: 1, reset: now + this.windowMs });
      return true;
    }
    return ++cur.n <= this.max;
  }
}

type Solo = { userId: number; secret: string; guesses: { guess: string; signals: Signal[] }[]; done: "solved" | "gaveup" | null; touched: number };
type Env = { Variables: { user: User; sessionId: number } };

const fail = (status: 400 | 401 | 403 | 404 | 409 | 413 | 429, message: string) => new HTTPException(status, { message });

export function createApp(cfg: Config, store: Store, now: () => number = Date.now) {
  const app = new Hono<Env>();
  const authLimit = new RateLimiter(10, 15 * 60_000);
  const playLimit = new RateLimiter(240, 60_000);
  const solos = new Map<string, Solo>();
  const rooms = new Rooms(({ players, winner }) => {
    for (const p of players) {
      const opp = players.find((o) => o.id !== p.id);
      store.record(p.id, "duel", winner === null ? "draw" : winner === p.id ? "win" : "lose", p.guesses, opp?.name ?? null);
    }
  }, now);

  // 방, 연습 판, 만료된 세션을 10분마다 치웁니다
  const sweep = setInterval(() => {
    rooms.sweep();
    for (const [id, s] of solos) if (now() - s.touched > 6 * 60 * 60_000) solos.delete(id);
    store.pruneSessions();
  }, 10 * 60_000);
  sweep.unref();

  const ipOf = (c: Context) => (c.req.header("x-forwarded-for") ?? "").split(",")[0]!.trim() || "local";
  const startSession = (c: Context, user: User) => {
    const token = store.createSession(user.id, c.req.header("user-agent") ?? "");
    setCookie(c, COOKIE, token, { path: "/", httpOnly: true, sameSite: "Lax", secure: cfg.secureCookie, maxAge: SESSION_DAYS * 86_400 });
  };
  const json = async (c: Context) => {
    if (Number(c.req.header("content-length") ?? 0) > 16_384) throw fail(413, "보내는 내용이 너무 큽니다");
    return (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
  };

  app.use("/api/*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    c.header("X-Content-Type-Options", "nosniff");
    // 쿠키가 실리는 변경 요청은 이 사이트에서 온 것만 받습니다(CSRF)
    const origin = c.req.header("origin");
    if (c.req.method !== "GET" && origin && cfg.origin && origin !== cfg.origin) throw fail(403, "허용되지 않은 출처입니다");
    await next();
  });

  app.get("/api/health", (c) => c.json({ ok: true }));

  // ---------- 계정과 세션 ----------

  const credentials = async (c: Context) => {
    if (!authLimit.allow(ipOf(c), now())) throw fail(429, "잠시 후 다시 시도해 주세요");
    const body = await json(c);
    const username = String(body.username ?? "").trim().toLowerCase();
    const password = body.password;
    if (!USERNAME.test(username)) throw fail(400, "아이디는 2~20자의 한글, 영문 소문자, 숫자, -, _로 정해 주세요");
    if (typeof password !== "string" || password.length < 8 || password.length > 200) throw fail(400, "비밀번호는 8자 이상으로 정해 주세요");
    return { username, password };
  };

  app.post("/api/auth/signup", async (c) => {
    const { username, password } = await credentials(c);
    const user = await store.createUser(username, password);
    if (!user) throw fail(409, "이미 있는 아이디입니다");
    startSession(c, user);
    return c.json({ username: user.username });
  });

  app.post("/api/auth/login", async (c) => {
    const { username, password } = await credentials(c);
    const row = store.findUser(username);
    // 없는 아이디와 틀린 비밀번호를 같은 말로 돌려줘 아이디가 있는지 알 수 없게 합니다
    if (!row || !(await verifyPassword(password, row.password_hash))) throw fail(401, "아이디나 비밀번호가 맞지 않습니다");
    startSession(c, row);
    return c.json({ username: row.username });
  });

  app.post("/api/auth/logout", (c) => {
    store.revokeToken(getCookie(c, COOKIE));
    deleteCookie(c, COOKIE, { path: "/" });
    return c.json({ ok: true });
  });

  // 여기부터는 로그인이 필요합니다
  app.use("/api/*", async (c, next) => {
    const s = store.sessionUser(getCookie(c, COOKIE));
    if (!s) throw fail(401, "로그인이 필요합니다");
    c.set("user", s.user);
    c.set("sessionId", s.sessionId);
    await next();
  });

  app.get("/api/auth/me", (c) => c.json({ username: c.get("user").username }));

  app.get("/api/auth/sessions", (c) =>
    c.json(
      store.listSessions(c.get("user").id).map((s) => ({
        id: s.id,
        current: s.id === c.get("sessionId"),
        userAgent: s.user_agent,
        createdAt: s.created_at,
        lastSeen: s.last_seen,
      })),
    ),
  );

  app.delete("/api/auth/sessions/:id", (c) => {
    if (!store.revokeSession(c.get("user").id, Number(c.req.param("id")))) throw fail(404, "없는 세션입니다");
    return c.json({ ok: true });
  });

  app.post("/api/auth/logout-others", (c) => c.json({ revoked: store.revokeOthers(c.get("user").id, c.get("sessionId")) }));

  app.get("/api/stats", (c) => c.json(store.stats(c.get("user").id)));

  // ---------- 혼자 연습: 컴퓨터가 정한 수식 맞히기 ----------

  const soloView = (id: string, s: Solo) => ({ id, guesses: s.guesses, done: s.done, answer: s.done ? s.secret : null });
  const mySolo = (c: Context<Env>) => {
    const id = c.req.param("id") ?? "";
    const s = solos.get(id);
    if (!s || s.userId !== c.get("user").id) throw fail(404, "없는 연습 판입니다");
    s.touched = now();
    return { id, s };
  };

  app.post("/api/solo", (c) => {
    const id = randomUUID();
    const s: Solo = { userId: c.get("user").id, secret: randomEquation(), guesses: [], done: null, touched: now() };
    solos.set(id, s);
    return c.json(soloView(id, s));
  });

  app.get("/api/solo/:id", (c) => {
    const { id, s } = mySolo(c);
    return c.json(soloView(id, s));
  });

  app.post("/api/solo/:id/guess", async (c) => {
    if (!playLimit.allow(String(c.get("user").id), now())) throw fail(429, "잠시 후 다시 시도해 주세요");
    const { id, s } = mySolo(c);
    const { guess } = await json(c);
    if (s.done) throw fail(409, "이미 끝난 판입니다");
    if (!isGuess(guess)) throw fail(400, "9칸을 숫자와 기호로 채워 주세요");
    s.guesses.push({ guess, signals: signals(guess, s.secret) });
    if (solved(s.guesses.at(-1)!.signals)) s.done = "solved";
    else if (s.guesses.length >= SOLO_MAX_GUESSES) s.done = "gaveup";
    if (s.done) store.record(s.userId, "solo", s.done, s.guesses.length);
    return c.json(soloView(id, s));
  });

  app.post("/api/solo/:id/giveup", (c) => {
    const { id, s } = mySolo(c);
    if (!s.done) {
      s.done = "gaveup";
      store.record(s.userId, "solo", "gaveup", s.guesses.length);
    }
    return c.json(soloView(id, s));
  });

  // ---------- 1:1 대전 ----------

  const roomAction = async (c: Context<Env>, act: (code: string, uid: number, body: Record<string, unknown>) => void) => {
    if (!playLimit.allow(String(c.get("user").id), now())) throw fail(429, "잠시 후 다시 시도해 주세요");
    const code = (c.req.param("code") ?? "").toUpperCase();
    const body = c.req.method === "POST" ? await json(c) : {};
    act(code, c.get("user").id, body);
    return c.json(rooms.view(code, c.get("user").id));
  };

  app.post("/api/rooms", (c) => {
    const code = rooms.create(c.get("user"));
    return c.json(rooms.view(code, c.get("user").id));
  });
  app.get("/api/rooms/:code", (c) => roomAction(c, () => {}));
  app.post("/api/rooms/:code/join", (c) => roomAction(c, (code) => rooms.join(code, c.get("user"))));
  app.post("/api/rooms/:code/secret", (c) => roomAction(c, (code, uid, b) => rooms.setSecret(code, uid, String(b.secret ?? ""))));
  app.post("/api/rooms/:code/guess", (c) => roomAction(c, (code, uid, b) => rooms.guess(code, uid, String(b.guess ?? ""))));
  app.post("/api/rooms/:code/rematch", (c) => roomAction(c, (code, uid) => rooms.rematch(code, uid)));
  app.post("/api/rooms/:code/leave", (c) => {
    rooms.leave((c.req.param("code") ?? "").toUpperCase(), c.get("user").id);
    return c.json({ ok: true });
  });

  // 방의 변화는 SSE로 밀어 줍니다. 차례제 게임이라 WebSocket 없이 충분합니다
  app.get("/api/rooms/:code/events", (c) => {
    const code = (c.req.param("code") ?? "").toUpperCase();
    const uid = c.get("user").id;
    rooms.view(code, uid); // 없는 방이나 남의 방이면 여기서 404/403
    c.header("X-Accel-Buffering", "no");
    return streamSSE(c, async (stream) => {
      let closed = false;
      const stop = rooms.listen(code, uid, (v) => void stream.writeSSE({ event: "state", data: JSON.stringify(v) }).catch(() => {}));
      stream.onAbort(() => {
        closed = true;
        stop();
      });
      while (!closed) {
        await stream.sleep(20_000);
        if (!closed) await stream.writeSSE({ event: "ping", data: "" }).catch(() => (closed = true));
      }
      stop();
    });
  });

  app.onError((e, c) => {
    if (e instanceof HTTPException) return c.json({ error: e.message }, e.status);
    if (e instanceof RoomError) return c.json({ error: e.message }, e.status);
    console.error(e);
    return c.json({ error: "서버에서 문제가 생겼습니다" }, 500);
  });

  return { app, rooms };
}
