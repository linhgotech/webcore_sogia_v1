# Multi-stage Dockerfile for Next.js Front-End (@sg-shield/web)
FROM node:22-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
COPY apps/web/package.json apps/web/package-lock.json ./
RUN npm ci --omit=dev

FROM base AS builder
COPY apps/web/package.json apps/web/package-lock.json ./
RUN npm ci
COPY apps/web/ ./
ARG NEXT_PUBLIC_API_BASE_URL=https://api.sogia.lamthutuc.vn/api/v1
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
ENV DOCKER_BUILD=1
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN addgroup -S sgweb && adduser -S sgweb -G sgweb

COPY --from=builder /app/public ./public
COPY --from=builder --chown=sgweb:sgweb /app/.next/standalone ./
COPY --from=builder --chown=sgweb:sgweb /app/.next/static ./.next/static

USER sgweb
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/ || exit 1

CMD ["node", "server.js"]
