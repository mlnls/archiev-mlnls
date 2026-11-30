import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { createApp } from "./app";
import { Store } from "./store";

const env = process.env;
const dataDir = path.resolve(env.GAME_DATA_DIR ?? ".data/game");
mkdirSync(dataDir, { recursive: true });
const store = new Store(path.join(dataDir, "game.db"));
const { app } = createApp({ origin: env.GAME_ORIGIN ?? "", secureCookie: env.NODE_ENV === "production" }, store);

// 화면 파일 (vite 빌드 결과). 주소가 무엇이든 index.html을 주고 화면이 길을 고릅니다
const publicDir = path.resolve(env.GAME_PUBLIC_DIR ?? "dist/public");
app.use("/assets/*", serveStatic({ root: publicDir, onFound: (_p, c) => c.header("Cache-Control", "public, max-age=31536000, immutable") }));
app.use("/favicon.svg", serveStatic({ root: publicDir }));
const indexHtml = (() => {
  try {
    return readFileSync(path.join(publicDir, "index.html"), "utf8");
  } catch {
    return "<!doctype html><p>화면 빌드가 없습니다. pnpm dev로 여세요.</p>";
  }
})();
app.get("*", (c) => {
  c.header("Cache-Control", "no-cache");
  return c.html(indexHtml);
});

const port = Number(env.PORT ?? 4300);
const server = serve({ fetch: app.fetch, port }, () => console.log(`game listening on :${port}`));
// 배포 때 SIGTERM을 받으면 받던 요청을 마치고 끝냅니다
process.on("SIGTERM", () => {
  server.close(() => (store.db.close(), process.exit(0)));
  // 열려 있는 SSE 연결은 스스로 닫히지 않으므로 잠시 뒤 끝냅니다
  setTimeout(() => process.exit(0), 3000).unref();
});
