# Build only from the release archive, as described in README.md.
FROM node:26-alpine@sha256:df75aada7d777a1df91caffb68473c444bd6c9704280d878e6d66b4f638a58d3
ENV NODE_ENV=production FAZUUL_HOME=/var/lib/fazuul FAZUUL_SOCKET_DIR=/run/fazuul
WORKDIR /app/resort
COPY resort/package.json resort/package-lock.json ./
RUN npm ci --ignore-scripts --omit=dev --no-audit --no-fund && npm cache clean --force
WORKDIR /app
COPY . .
USER 1000:1000
WORKDIR /app/resort/alpha
HEALTHCHECK --start-period=15s --timeout=5s --interval=30s --retries=3 CMD ["node", "health.js"]
CMD ["node", "start.js"]
