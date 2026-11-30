# 파이썬 코테 손풀기 (coding.<도메인>). 정적 SPA를 nginx로 내보냅니다. 파이썬은 브라우저에서(Pyodide) 돕니다.
FROM node:24-slim AS build
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json tsconfig.base.json turbo.json ./
COPY apps/coding ./apps/coding
RUN pnpm install --frozen-lockfile --filter @archiev/coding... --ignore-scripts
RUN pnpm --filter @archiev/coding build

FROM nginx:1.29-alpine
COPY deploy/nginx-static.conf /etc/nginx/conf.d/default.conf
RUN sed -i 's#SPA_FALLBACK#/index.html#' /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/coding/dist/ /usr/share/nginx/html/
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
