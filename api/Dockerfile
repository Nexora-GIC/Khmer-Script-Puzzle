# syntax=docker/dockerfile:1
# Build from the REPO ROOT (gen:engine reads engine/api/engine.yaml):
#   docker build -f api/Dockerfile --target prod -t gamepuzzle-api .

# --- dev: used by the root docker-compose.yml. Source is mounted, not copied. ---
FROM node:22-slim AS dev
WORKDIR /repo/api
# node_modules lives in a named volume; this gives it the right owner (node = uid 1000).
RUN mkdir node_modules && chown node:node node_modules
USER node
CMD ["sh", "-c", "npm install --no-audit --no-fund && npm run gen:engine && npm run start:dev"]

# --- prod-deps: runtime packages only. Rebuilt only when package*.json changes. ---
FROM node:22-slim AS prod-deps
WORKDIR /repo/api
COPY api/package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --no-audit --no-fund

# --- build ---
FROM node:22-slim AS build
WORKDIR /repo/api
COPY api/package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY engine/api/engine.yaml /repo/engine/api/engine.yaml
COPY api/ ./
RUN npm run gen:engine && npm run build

# --- prod: machine 1 (api/docker-compose.yml) ---
FROM node:22-slim AS prod
WORKDIR /app
ENV NODE_ENV=production
EXPOSE 3000
# Migrations: run `npm run migration:run:prod` before starting a new version.
CMD ["node", "dist/main.js"]
COPY --from=prod-deps /repo/api/node_modules ./node_modules
COPY api/package.json ./
COPY --from=build /repo/api/dist ./dist
