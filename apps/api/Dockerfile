# Multi-stage Dockerfile for Back-End & Edge Proxy Engine (@sg-shield/api)
FROM node:22-alpine AS base
WORKDIR /app
RUN apk add --no-cache openssl

FROM base AS deps
COPY apps/api/package.json apps/api/package-lock.json ./
COPY apps/api/prisma ./prisma
RUN npm ci

FROM deps AS builder
COPY apps/api/tsconfig.json ./
COPY apps/api/src ./src
RUN npx prisma generate && npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache openssl && addgroup -S sgapi && adduser -S sgapi -G sgapi

COPY --from=builder --chown=sgapi:sgapi /app/node_modules ./node_modules
COPY --from=builder --chown=sgapi:sgapi /app/dist ./dist
COPY --from=builder --chown=sgapi:sgapi /app/prisma ./prisma
COPY --from=builder --chown=sgapi:sgapi /app/package.json ./package.json

USER sgapi
EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/api/v1/health || exit 1

CMD ["node", "dist/main.js"]
