import { describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { Store } from "../server/store";

function setup() {
  let t = 1_700_000_000_000;
  const now = () => t;
  const store = new Store(":memory:", now);
  const { app } = createApp({ origin: "https://game.test", secureCookie: true }, store, now);
  const client = () => {
    let cookie = "";
    const call = async (path: string, init: { method?: string; json?: unknown; origin?: string } = {}) => {
      const res = await app.request(`/api${path}`, {
        method: init.method ?? (init.json === undefined ? "GET" : "POST"),
        headers: { cookie, "content-type": "application/json", "user-agent": "test", ...(init.origin ? { origin: init.origin } : {}) },
        body: init.json === undefined ? undefined : JSON.stringify(init.json),
      });
      const set = res.headers.get("set-cookie");
      if (set) cookie = /game_session=([^;]*)/.exec(set)![0];
      return { status: res.status, body: (await res.json()) as any, setCookie: set };
    };
    return call;
  };
  return { client, store, advance: (ms: number) => (t += ms) };
}

describe("accounts and sessions", () => {
  it("signs up, keeps a secure session cookie, and logs out", async () => {
    const { client } = setup();
    const a = client();
    const r = await a("/auth/signup", { json: { username: "Alice", password: "password1" } });
    expect(r.status).toBe(200);
    expect(r.body.username).toBe("alice");
    expect(r.setCookie).toMatch(/HttpOnly/i);
    expect(r.setCookie).toMatch(/Secure/i);
    expect(r.setCookie).toMatch(/SameSite=Lax/i);
    expect((await a("/auth/me")).body.username).toBe("alice");
    await a("/auth/logout", { json: {} });
    expect((await a("/auth/me")).status).toBe(401);
  });

  it("rejects a taken name, a wrong password, and cross-site writes", async () => {
    const { client } = setup();
    await client()("/auth/signup", { json: { username: "bob", password: "password1" } });
    expect((await client()("/auth/signup", { json: { username: "bob", password: "password2" } })).status).toBe(409);
    expect((await client()("/auth/login", { json: { username: "bob", password: "nope-nope" } })).status).toBe(401);
    expect((await client()("/auth/login", { json: { username: "nobody", password: "password1" } })).body.error).toBe("아이디나 비밀번호가 맞지 않습니다");
    expect((await client()("/auth/login", { json: { username: "bob", password: "password1" }, origin: "https://evil.test" })).status).toBe(403);
  });

  it("lists devices and logs out the others", async () => {
    const { client } = setup();
    const phone = client();
    const laptop = client();
    await phone("/auth/signup", { json: { username: "carol", password: "password1" } });
    await laptop("/auth/login", { json: { username: "carol", password: "password1" } });
    const list = (await laptop("/auth/sessions")).body;
    expect(list).toHaveLength(2);
    expect(list.filter((s: any) => s.current)).toHaveLength(1);
    expect((await laptop("/auth/logout-others", { json: {} })).body.revoked).toBe(1);
    expect((await phone("/auth/me")).status).toBe(401);
    expect((await laptop("/auth/me")).status).toBe(200);
  });

  it("expires sessions after 30 idle days", async () => {
    const { client, advance } = setup();
    const a = client();
    await a("/auth/signup", { json: { username: "dave", password: "password1" } });
    advance(29 * 86_400_000);
    expect((await a("/auth/me")).status).toBe(200); // 쓰면 다시 30일
    advance(29 * 86_400_000);
    expect((await a("/auth/me")).status).toBe(200);
    advance(31 * 86_400_000);
    expect((await a("/auth/me")).status).toBe(401);
  });
});

describe("duel", () => {
  it("plays a game to the end and records the result", async () => {
    const { client } = setup();
    const a = client();
    const b = client();
    await a("/auth/signup", { json: { username: "ann", password: "password1" } });
    await b("/auth/signup", { json: { username: "ben", password: "password1" } });
    const { code } = (await a("/rooms", { json: {} })).body;
    expect((await b(`/rooms/${code.toLowerCase()}/join`, { json: {} })).body.phase).toBe("setup");

    expect((await a(`/rooms/${code}/secret`, { json: { secret: "123+4=128" } })).body.error).toBe("수식이 참이 아닙니다");
    await a(`/rooms/${code}/secret`, { json: { secret: "123+4=127" } });
    const started = (await b(`/rooms/${code}/secret`, { json: { secret: "2^3^2=512" } })).body;
    expect(started.phase).toBe("play");
    expect(started.opp.ready).toBe(true);

    // 둘 다 내야 판정합니다. 상대의 추측 글자는 보이지 않고 신호만 보입니다
    expect((await a(`/rooms/${code}/guess`, { json: { guess: "2^3^2=512" } })).body.you.pending).toBe("2^3^2=512");
    expect((await a(`/rooms/${code}/guess`, { json: { guess: "111111111" } })).status).toBe(409);
    const after = (await b(`/rooms/${code}/guess`, { json: { guess: "111111111" } })).body;
    expect(after.phase).toBe("over");
    expect(after.rev).toBeGreaterThan(started.rev);
    expect(after.result.outcome).toBe("lose");
    expect(after.result.oppSecret).toBe("123+4=127");
    expect(after.opp.guesses[0]).toEqual({ signals: Array(9).fill("g") });

    expect((await a("/stats")).body.duel).toEqual({ win: 1, lose: 0, draw: 0 });
    expect((await b("/stats")).body.duel).toEqual({ win: 0, lose: 1, draw: 0 });

    // 한 판 더: 둘 다 누르면 수식부터 다시
    await a(`/rooms/${code}/rematch`, { json: {} });
    expect((await b(`/rooms/${code}/rematch`, { json: {} })).body.phase).toBe("setup");
  });

  it("hides the opponent's secret while playing and blocks outsiders", async () => {
    const { client } = setup();
    const [a, b, c] = [client(), client(), client()];
    for (const [x, n] of [[a, "p1"], [b, "p2"], [c, "p3"]] as const) await x("/auth/signup", { json: { username: n, password: "password1" } });
    const { code } = (await a("/rooms", { json: {} })).body;
    await b(`/rooms/${code}/join`, { json: {} });
    expect((await c(`/rooms/${code}/join`, { json: {} })).status).toBe(409);
    expect((await c(`/rooms/${code}`)).status).toBe(403);
    await a(`/rooms/${code}/secret`, { json: { secret: "123+4=127" } });
    const v = (await b(`/rooms/${code}`)).body;
    expect(JSON.stringify(v)).not.toContain("123+4=127");
  });

  it("counts leaving mid-game as a forfeit", async () => {
    const { client } = setup();
    const [a, b] = [client(), client()];
    await a("/auth/signup", { json: { username: "q1", password: "password1" } });
    await b("/auth/signup", { json: { username: "q2", password: "password1" } });
    const { code } = (await a("/rooms", { json: {} })).body;
    await b(`/rooms/${code}/join`, { json: {} });
    await a(`/rooms/${code}/leave`, { json: {} });
    const v = (await b(`/rooms/${code}`)).body;
    expect(v.result).toMatchObject({ outcome: "win", reason: "forfeit" });
  });
});

describe("solo", () => {
  it("lets you give up and see the answer, and records it", async () => {
    const { client } = setup();
    const a = client();
    await a("/auth/signup", { json: { username: "solo", password: "password1" } });
    const g = (await a("/solo", { json: {} })).body;
    expect(g.answer).toBeNull();
    const r = (await a(`/solo/${g.id}/guess`, { json: { guess: "111111111" } })).body;
    expect(r.guesses).toHaveLength(1);
    const end = (await a(`/solo/${g.id}/giveup`, { json: {} })).body;
    expect(end.answer).toHaveLength(9);
    expect((await a("/stats")).body.solo.gaveUp).toBe(1);
  });
});
