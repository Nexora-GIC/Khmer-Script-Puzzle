# Dev only (root docker-compose.yml). Source is mounted, not copied.
# Production web = static files from `npm run build`, served by the reverse proxy.
FROM node:22-slim
WORKDIR /repo/web
RUN mkdir node_modules && chown node:node node_modules
USER node
CMD ["sh", "-c", "npm install --no-audit --no-fund && npm run dev -- --host 0.0.0.0"]
