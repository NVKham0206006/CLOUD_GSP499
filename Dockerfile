# Stage 1: Build Vite + React + Tailwind frontend
FROM node:20-slim AS builder
WORKDIR /client

COPY client/package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY client/ ./
RUN npm run build

# Stage 2: Production Single-Service Node.js Express server
FROM node:20-slim AS production
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080
ENV AUTH_MODE=iap
ENV DATA_FILE=/app/data/db.json

COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi

COPY server/ ./server/
COPY --from=builder /client/dist ./client/dist

EXPOSE 8080
CMD ["node", "server/index.js"]
