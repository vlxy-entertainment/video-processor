# ----------------------------------------------------
# Build stage
# ----------------------------------------------------
FROM node:20-alpine AS builder

WORKDIR /app

# Enable pnpm via corepack (version pinned in package.json)
RUN corepack enable && corepack prepare pnpm@8.15.0 --activate

# Install dependencies first for better layer caching
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# Copy source and build TypeScript
COPY . .
RUN pnpm build

# ----------------------------------------------------
# Runtime stage
# ----------------------------------------------------
FROM node:20-alpine

# FFmpeg is required by fluent-ffmpeg / sharp for video processing
RUN apk add --no-cache ffmpeg bash

WORKDIR /app

# Copy built output, dependencies, package.json and public assets
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
COPY --from=builder /app/public ./public

# Ensure log directory exists
RUN mkdir -p /app/logs

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

CMD ["node", "--max-old-space-size=16384", "dist/index.js"]
