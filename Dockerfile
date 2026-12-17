# syntax=docker/dockerfile:1
FROM node:24-slim AS dasar
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /app

FROM dasar AS pasang
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM dasar AS bangun
COPY --from=pasang /app/node_modules ./node_modules
COPY . .
RUN pnpm build

FROM node:24-slim AS jalan
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
WORKDIR /app
# curl dipakai pemeriksaan kesehatan Coolify; image slim tidak membawanya.
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/* \
 && useradd --system --uid 1001 aplikasi
COPY --from=bangun --chown=aplikasi /app/.next/standalone ./
COPY --from=bangun --chown=aplikasi /app/.next/static ./.next/static
COPY --from=bangun --chown=aplikasi /app/public ./public
USER aplikasi
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
