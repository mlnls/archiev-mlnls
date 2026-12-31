import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { closeDb, getDb, jobs, saveProfile } from "@archiev/db";
import profileJson from "../../../data/profile.example.json";
import { createApp, type ApiConfig } from "../src/app";
import { fetchImage, FetchImageError, isPublicAddress, unwrapNotionImage } from "../src/fetchImage";
import { describe as describeGeo, isBot } from "../src/geo";
import { webhookPayload } from "../src/notify";
import { hashPassword } from "../src/security";

process.env.DB_FILE = "memory";

const ORIGIN = "https://blog.mlnl.site";
let cfg: ApiConfig;
let app: ReturnType<typeof createApp>["app"];
let cookie = "";
const uploadDir = mkdtempSync(path.join(tmpdir(), "archiev-"));

const send = (method: string, url: string, body?: unknown, headers: Record<string, string> = {}) =>
  app.request(url, {
    method,
    headers: { "content-type": "application/json", origin: ORIGIN, ...(cookie ? { cookie } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const post = { slug: "첫-글", title: "첫 글", summary: "요약", body: "# 안녕", tags: ["react"], published: true };

beforeAll(async () => {
  cfg = {
    sessionSecret: "test-secret",
    adminPasswordHash: await hashPassword("correct horse"),
    workerToken: "worker-token",
    revalidateSecret: "",
    blogInternalUrl: "",
    allowedOrigins: [ORIGIN],
    uploadDir,
    geoDir: path.join(uploadDir, "geo"),
    geoPrefetch: false,
    secureCookie: false,
  };
  app = createApp(cfg).app;
  const res = await send("POST", "/auth/login", { password: "correct horse" });
  cookie = res.headers.get("set-cookie")!.split(";")[0]!;
});

afterAll(async () => {
  await closeDb();
  rmSync(uploadDir, { recursive: true, force: true });
});

describe("auth", () => {
  it("rejects a wrong password", async () => {
    const saved = cookie;
    cookie = "";
    expect((await send("POST", "/auth/login", { password: "nope" })).status).toBe(401);
    cookie = saved;
  });

  it("blocks admin and employ routes without a session", async () => {
    const saved = cookie;
    cookie = "";
    expect((await send("GET", "/admin/posts")).status).toBe(401);
    expect((await send("GET", "/employ/jobs")).status).toBe(401);
    expect((await send("GET", "/employ/profile")).status).toBe(401);
    cookie = saved;
  });

  it("rejects state changes from another origin", async () => {
    const res = await send("POST", "/admin/posts", post, { origin: "https://evil.example" });
    expect(res.status).toBe(403);
  });
});

describe("posts and comments", () => {
  beforeEach(async () => {
    const list = (await (await send("GET", "/admin/posts")).json()) as { id: number }[];
    for (const p of list) await send("DELETE", `/admin/posts/${p.id}`);
  });

  it("hides drafts from anonymous readers", async () => {
    await send("POST", "/admin/posts", { ...post, published: false });
    const saved = cookie;
    cookie = "";
    expect((await send("GET", `/posts/${encodeURIComponent(post.slug)}`)).status).toBe(404);
    const list = (await (await send("GET", "/posts")).json()) as { total: number };
    expect(list.total).toBe(0);
    cookie = saved;
  });

  it("rejects a duplicate slug", async () => {
    await send("POST", "/admin/posts", post);
    expect((await send("POST", "/admin/posts", post)).status).toBe(409);
  });

  it("keeps the first publish date when a post is edited", async () => {
    const created = (await (await send("POST", "/admin/posts", post)).json()) as { id: number; publishedAt: string };
    const edited = (await (await send("PUT", `/admin/posts/${created.id}`, { ...post, title: "고친 글" })).json()) as { title: string; publishedAt: string };
    expect(edited.title).toBe("고친 글");
    expect(edited.publishedAt).toBe(created.publishedAt);
  });

  it("filters by tag", async () => {
    await send("POST", "/admin/posts", post);
    const hit = (await (await send("GET", "/posts?tag=react")).json()) as { total: number };
    const miss = (await (await send("GET", "/posts?tag=vue")).json()) as { total: number };
    expect([hit.total, miss.total]).toEqual([1, 0]);
  });

  it("uses the cover image, then the first body image, in the public list", async () => {
    const cover = async (extra: object) => {
      await send("POST", "/admin/posts", { ...post, ...extra });
      const { items } = (await (await send("GET", "/posts")).json()) as { items: { id: number; coverImage: string | null; body?: string }[] };
      const item = items[0]!;
      expect(item.body).toBeUndefined();
      await send("DELETE", `/admin/posts/${item.id}`);
      return item.coverImage;
    };
    const body = "```md\n![예시](/code.png)\n```\n\n![첫째](/first.png)\n\n![둘째](/second.png)";
    expect(await cover({ body })).toBe("/first.png");
    expect(await cover({ body, coverImage: "/cover.png" })).toBe("/cover.png");
    expect(await cover({ body: "이미지 없는 글" })).toBeNull();
    expect(await cover({ body: "![노션](attachment:a:image.png)\n\n![쓸 수 있음](/usable.png)" })).toBe("/usable.png");
    expect(await cover({ body: "![노션](attachment:a:image.png)" })).toBeNull();
  });

  it("registers on first comment, verifies the password afterwards, and never returns hashes", async () => {
    await send("POST", "/admin/posts", post);
    const saved = cookie;
    cookie = "";
    const url = `/posts/${encodeURIComponent(post.slug)}/comments`;
    const username = `user${Date.now()}`;
    const first = await send("POST", url, { username, password: "pass1234", body: "좋은 글" });
    expect(first.status).toBe(201);
    expect((await send("POST", url, { username, password: "wrong-pass", body: "x" })).status).toBe(401);
    expect((await send("POST", url, { username, password: "pass1234", body: "또 씀" })).status).toBe(201);

    const raw = await (await send("GET", url)).text();
    expect(raw).not.toContain("scrypt");
    expect(raw).not.toContain("passwordHash");
    expect(JSON.parse(raw)).toHaveLength(2);

    const { id } = (await first.json()) as { id: number };
    expect((await send("DELETE", `/comments/${id}`, { username, password: "wrong-pass" })).status).toBe(401);
    expect((await send("DELETE", `/comments/${id}`, { username: "other", password: "pass1234" })).status).toBe(401);
    expect((await send("DELETE", `/comments/${id}`, { username, password: "pass1234" })).status).toBe(200);
    cookie = saved;
  });
});

describe("comment alerts", () => {
  const discord = "https://discord.com/api/webhooks/1/secret";

  afterEach(async () => {
    vi.unstubAllGlobals();
    await send("PUT", "/admin/notify", { url: null });
  });

  it("only lets an admin set a known webhook address and never returns it", async () => {
    expect((await send("PUT", "/admin/notify", { url: "https://evil.example/hook" })).status).toBe(400);
    expect((await send("PUT", "/admin/notify", { url: "http://discord.com/api/webhooks/1/x" })).status).toBe(400);
    expect(await (await send("PUT", "/admin/notify", { url: discord })).text()).not.toContain("secret");
    expect(await (await send("GET", "/admin/notify")).json()).toEqual({ configured: true });
    const saved = cookie;
    cookie = "";
    expect((await send("GET", "/admin/notify")).status).toBe(401);
    expect((await send("PUT", "/admin/notify", { url: discord })).status).toBe(401);
    expect((await send("POST", "/admin/notify/test")).status).toBe(401);
    cookie = saved;
  });

  it("sends a new comment to the webhook without allowing mentions", async () => {
    await send("PUT", "/admin/notify", { url: discord });
    await send("POST", "/admin/posts", { ...post, slug: "알림-글" });
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    const url = `/posts/${encodeURIComponent("알림-글")}/comments`;
    const res = await send("POST", url, { username: `alert${Date.now()}`, password: "pass1234", body: "@everyone 좋아요" });
    expect(res.status).toBe(201);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    const [target, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(target).toBe(discord);
    const payload = JSON.parse(String(init.body)) as { content: string; allowed_mentions: unknown };
    expect(payload.content).toContain("좋아요");
    expect(payload.content).toContain(`${ORIGIN}/posts/`);
    expect(payload.allowed_mentions).toEqual({ parse: [] });
  });

  it("keeps the comment when the webhook fails, and reports a failed test", async () => {
    await send("PUT", "/admin/notify", { url: discord });
    await send("POST", "/admin/posts", { ...post, slug: "실패-글" });
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("down"); }));
    const url = `/posts/${encodeURIComponent("실패-글")}/comments`;
    expect((await send("POST", url, { username: `fail${Date.now()}`, password: "pass1234", body: "남아야 함" })).status).toBe(201);
    expect((await send("POST", "/admin/notify/test")).status).toBe(502);
  });

  it("escapes control text for slack", () => {
    expect(webhookPayload("https://hooks.slack.com/services/a/b/c", "<!channel> & 끝")).toEqual({ text: "&lt;!channel&gt; &amp; 끝" });
  });
});

describe("uploads", () => {
  const upload = (bytes: number[]) => {
    const form = new FormData();
    form.set("file", new File([new Uint8Array(bytes)], "a.bin"));
    return app.request("/admin/uploads", { method: "POST", headers: { cookie, origin: ORIGIN }, body: form });
  };

  it("accepts a real PNG and serves it", async () => {
    const res = await upload([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
    expect(res.status).toBe(201);
    const { url } = (await res.json()) as { url: string };
    const got = await app.request(url.replace("/api", ""));
    expect(got.headers.get("content-type")).toBe("image/png");
  });

  it("rejects SVG and other content", async () => {
    const svg = [...new TextEncoder().encode("<svg onload=alert(1)>")];
    expect((await upload(svg)).status).toBe(415);
  });

  it("rejects path traversal", async () => {
    expect((await app.request("/uploads/..%2F..%2Fetc%2Fpasswd")).status).toBe(404);
  });

  it("stores a pasted image from another site and serves it from ours", async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 9, 9]);
    const local = createApp({ ...cfg, fetchImage: async () => png }).app;
    const res = await local.request("/admin/uploads/fetch", {
      method: "POST",
      headers: { cookie, origin: ORIGIN, "content-type": "application/json" },
      body: JSON.stringify({ url: "https://example.com/a.png" }),
    });
    expect(res.status).toBe(201);
    const { url } = (await res.json()) as { url: string };
    expect(url).toMatch(/^\/api\/uploads\/[a-z0-9-]+\.png$/);
  });

  it("explains why an image could not be fetched", async () => {
    const local = createApp({ ...cfg, fetchImage: async () => Promise.reject(new FetchImageError("가져올 수 없는 주소입니다")) }).app;
    const res = await local.request("/admin/uploads/fetch", {
      method: "POST",
      headers: { cookie, origin: ORIGIN, "content-type": "application/json" },
      body: JSON.stringify({ url: "http://169.254.169.254/latest" }),
    });
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: "가져올 수 없는 주소입니다" });
  });

  it("needs a session to fetch images", async () => {
    const res = await app.request("/admin/uploads/fetch", {
      method: "POST",
      headers: { origin: ORIGIN, "content-type": "application/json" },
      body: JSON.stringify({ url: "https://example.com/a.png" }),
    });
    expect(res.status).toBe(401);
  });
});

describe("fetchImage", () => {
  const publicDns = async () => ["93.184.216.34"];
  const reply = (status: number, init: { body?: Uint8Array; location?: string } = {}) =>
    new Response(init.body ? new Blob([init.body as Uint8Array<ArrayBuffer>]) : null, { status, headers: init.location ? { location: init.location } : {} });

  it("refuses private and metadata addresses", async () => {
    expect(isPublicAddress("10.0.0.5")).toBe(false);
    expect(isPublicAddress("169.254.169.254")).toBe(false);
    expect(isPublicAddress("::ffff:127.0.0.1")).toBe(false);
    expect(isPublicAddress("93.184.216.34")).toBe(true);
    await expect(fetchImage("http://internal.test/a.png", { resolve: async () => ["172.18.0.3"], fetch: vi.fn() })).rejects.toThrow("가져올 수 없는 주소");
  });

  it("checks every redirect so a public address cannot bounce inward", async () => {
    const fetcher = vi.fn(async () => reply(302, { location: "http://127.0.0.1/secret" }));
    const resolve = async (host: string) => (host === "127.0.0.1" ? ["127.0.0.1"] : ["93.184.216.34"]);
    await expect(fetchImage("https://example.com/a.png", { fetch: fetcher as never, resolve })).rejects.toThrow("가져올 수 없는 주소");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("stops reading past the size limit", async () => {
    const fetcher = vi.fn(async () => reply(200, { body: new Uint8Array(64) }));
    await expect(fetchImage("https://example.com/a.png", { fetch: fetcher as never, resolve: publicDns, limit: 16 })).rejects.toThrow("10MB");
  });

  it("tries the real file behind a notion.so/image link first", async () => {
    const inner = "https://prod-files-secure.s3.us-west-2.amazonaws.com/x/y.png?X-Amz-Signature=1";
    expect(unwrapNotionImage(`https://www.notion.so/image/${encodeURIComponent(inner)}?table=block&id=1`)).toEqual([
      inner,
      `https://www.notion.so/image/${encodeURIComponent(inner)}?table=block&id=1`,
    ]);
    expect(unwrapNotionImage("https://a.com/b.png")).toEqual(["https://a.com/b.png"]);
  });
});

describe("resume queue", () => {
  const worker = { authorization: "Bearer worker-token" };
  const jobId = "wanted:1";

  beforeAll(async () => {
    const db = await getDb();
    await saveProfile(db, profileJson as never);
    await db.insert(jobs).values({ id: jobId, source: "wanted", externalId: "1", url: "https://example.com/1", title: "프론트엔드", company: "가나" });
  });

  it("rejects a worker without the token", async () => {
    expect((await send("POST", "/worker/claim", {})).status).toBe(401);
    expect((await send("POST", "/worker/claim", {}, { authorization: "Bearer nope" })).status).toBe(401);
  });

  it("runs the queue: enqueue twice → one job → draft → finish", async () => {
    const a = (await (await send("POST", `/employ/jobs/${jobId}/resume`)).json()) as { id: number; status: string };
    const b = (await (await send("POST", `/employ/jobs/${jobId}/resume`)).json()) as { id: number };
    expect(a.status).toBe("queued");
    expect(b.id).toBe(a.id);

    const claim = await send("POST", "/worker/claim", {}, worker);
    expect(claim.status).toBe(200);
    const claimed = (await claim.json()) as { id: number; job: { title: string }; profile: { name: string } };
    expect(claimed.id).toBe(a.id);
    expect(claimed.job.title).toBe("프론트엔드");
    expect((await send("POST", "/worker/claim", {}, worker)).status).toBe(204);

    await send("POST", `/worker/resumes/${a.id}/draft`, { content: { headline: "맞춤" }, model: "m" }, worker);
    await send("POST", `/worker/resumes/${a.id}/finish`, { figmaUrl: "https://www.figma.com/design/x", figmaError: null }, worker);

    const got = (await (await send("GET", `/employ/resumes/${a.id}`)).json()) as { resume: { status: string; content: unknown; figmaUrl: string } };
    expect(got.resume.status).toBe("done");
    expect(got.resume.content).toEqual({ headline: "맞춤" });
    expect(got.resume.figmaUrl).toContain("figma.com");
  });

  it("reports the worker online after it polls", async () => {
    const status = (await (await send("GET", "/employ/status")).json()) as { worker: { online: boolean } };
    expect(status.worker.online).toBe(true);
  });
});

describe("visits", () => {
  const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0 Safari/537.36";
  // sendBeacon 은 text/plain 으로 보냅니다
  const beacon = (target: ReturnType<typeof createApp>["app"], body: unknown, headers: Record<string, string>) =>
    target.request("/visit", { method: "POST", headers: { "content-type": "text/plain;charset=UTF-8", ...headers }, body: JSON.stringify(body) });

  type VisitsResponse = { stats: { total: number; uniqueIps: number }; visits: { site: string; path: string; ip: string; referrer: string | null; bot: boolean; me: boolean }[]; geoReady: boolean };

  it("records a page view from our sites, and leaves out bots and my own visits by default", async () => {
    const h = { origin: "https://mlnl.site", "user-agent": UA, "x-forwarded-for": "203.0.113.7, 10.0.0.1" };
    expect((await beacon(app, { path: "/", referrer: "https://www.google.com/" }, h)).status).toBe(204);
    await beacon(app, { path: "/portfolio/", referrer: "https://mlnl.site/" }, { ...h });
    await beacon(app, { path: "/" }, { ...h, "user-agent": "Googlebot/2.1" });
    await beacon(app, { path: "/posts/a" }, { ...h, origin: "https://blog.mlnl.site", cookie });

    const res = await send("GET", "/admin/visits?days=1");
    expect(res.status).toBe(200);
    const data = (await res.json()) as VisitsResponse;
    expect(data.visits.map((v) => [v.site, v.path])).toEqual([["cv", "/portfolio/"], ["cv", "/"]]);
    expect(data.visits[1]!.ip).toBe("203.0.113.7");
    expect(data.visits[1]!.referrer).toBe("https://www.google.com/");
    expect(data.visits[0]!.referrer).toBeNull(); // 우리 사이트 안에서 이동
    expect(data.stats).toMatchObject({ total: 2, uniqueIps: 1 });
    expect(data.geoReady).toBe(false); // 테스트에는 위치 DB가 없습니다

    const all = (await (await send("GET", "/admin/visits?days=1&bots=1&me=1")).json()) as VisitsResponse;
    expect(all.visits.find((v) => v.bot)?.path).toBe("/");
    expect(all.visits.find((v) => v.me)).toMatchObject({ site: "blog", path: "/posts/a" });
  });

  it("ignores beacons from other sites and broken bodies", async () => {
    const strict = createApp({ ...cfg, cookieDomain: ".mlnl.site" }).app;
    const before = ((await (await send("GET", "/admin/visits?days=1&bots=1&me=1")).json()) as VisitsResponse).stats.total;
    await beacon(strict, { path: "/" }, { origin: "https://evil.example", "user-agent": UA });
    await strict.request("/visit", { method: "POST", headers: { origin: "https://mlnl.site" }, body: "not json" });
    await beacon(strict, { path: "/ok" }, { origin: "https://mlnl.site", "user-agent": UA });
    const after = ((await (await send("GET", "/admin/visits?days=1&bots=1&me=1")).json()) as VisitsResponse).stats.total;
    expect(after - before).toBe(1);
  });

  it("needs admin to read", async () => {
    const saved = cookie;
    cookie = "";
    expect((await send("GET", "/admin/visits")).status).toBe(401);
    cookie = saved;
  });

  it("names places in Korean when the DB has it, else English", () => {
    expect(
      describeGeo({
        country: { names: { en: "South Korea", ko: "대한민국" } },
        subdivisions: [{ names: { en: "Seoul" } }],
        city: { names: { en: "Seongnam-si (Daewangpangyo-ro)" } },
      } as never),
    ).toEqual({ country: "대한민국", region: "Seoul", city: "Seongnam-si" });
    expect(describeGeo(null)).toEqual({ country: null, region: null, city: null });
  });

  it("spots crawlers and scripts", () => {
    expect(isBot("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(true);
    expect(isBot("curl/8.4")).toBe(true);
    expect(isBot(undefined)).toBe(true);
    expect(isBot(UA)).toBe(false);
  });
});
