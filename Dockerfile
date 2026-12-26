# 1. Install dependencies
FROM node:24-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# 2. Build Next.js production bundle
FROM node:24-bookworm-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# 3. Minimal production runtime (Node 24 includes built-in node:sqlite)
FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
ENV LINGORA_SQLITE_PATH=/app/data/lingora.db

# Runtime dependencies + built app + curated Listening Studio JSON packs for auto-seeding
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/next.config.mjs ./next.config.mjs
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/src/lib/listening-studio/data ./src/lib/listening-studio/data

RUN mkdir -p /app/data

EXPOSE 3000

CMD ["sh", "-c", "mkdir -p /app/data && exec ./node_modules/.bin/next start -H 0.0.0.0 -p ${PORT:-3000}"]
