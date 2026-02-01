# Multi-stage Dockerfile for AnimeHaus Next.js app
FROM node:20-alpine AS deps
RUN apk add --no-cache bash
WORKDIR /app
# Install OS deps if needed (e.g., for bcrypt maybe python/build-base) but bcryptjs is pure JS
COPY package.json package-lock.json* pnpm-lock.yaml* yarn.lock* ./ 2>/dev/null || true
RUN npm install --legacy-peer-deps

FROM node:20-alpine AS builder
RUN apk add --no-cache bash
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Prisma generate before build to ensure client is present
RUN npx prisma generate
RUN npm run build

# Use standalone output to minimize runtime footprint
# If not using output: 'standalone', you can switch to copying .next, public, node_modules.

FROM node:20-alpine AS runner
RUN apk add --no-cache bash
WORKDIR /app
ENV NODE_ENV=production
ENV PATH="/app/node_modules/.bin:$PATH"
# For Prisma engine in production
RUN apk add --no-cache openssl

# Create non-root user automatically (node image already has node user)
USER node

COPY --from=builder /app/package.json ./
COPY --from=builder /app/next.config.js ./
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/scripts ./scripts
RUN chmod +x ./scripts/start.sh || true

# Expose port
EXPOSE 3000

# Healthcheck (optional) could be added via docker compose

CMD ["./scripts/start.sh"]
