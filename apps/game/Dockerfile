# 9칸 수식 추리 게임 (game.<도메인>). 화면(vite)과 API·SSE 서버(hono)를 한 컨테이너로 냅니다.
FROM node:24-slim AS build
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json tsconfig.base.json turbo.json ./
COPY apps/game ./apps/game
RUN pnpm install --frozen-lockfile --filter @archiev/game... --ignore-scripts
RUN pnpm --filter @archiev/game build

# 서버는 하나의 파일로 묶여 있어 node_modules가 필요 없습니다
FROM node:24-slim AS runtime
ENV NODE_ENV=production PORT=4300 TZ=Asia/Seoul GAME_DATA_DIR=/data GAME_PUBLIC_DIR=/app/public
WORKDIR /app
COPY --from=build /app/apps/game/dist/server.js ./server.js
COPY --from=build /app/apps/game/dist/public ./public
RUN useradd --system --no-create-home app && mkdir -p /data && chown app /data
USER app
VOLUME /data
EXPOSE 4300
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD node -e "fetch('http://127.0.0.1:4300/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
