# syntax=docker/dockerfile:1

# One Dockerfile for the whole Bun workspace, built from the project folder, as in the Accounts app.
#
#   prod-server  the server and the built web app, production dependencies only
#                (docker-compose.preview.yml)
#
#   docker build --target prod-server -t breath .
#
# Stage graph:
#
#   base ── workspace ─┬─ web-build ──┐
#                      └─ prod-deps ──┴─ prod-server
#
# Bun runs the TypeScript directly, so the server has no build step: only the web app is compiled (Vite).
# Nothing is stored on the server: the app keeps its data in the browser.


# =========================================================
# base: the Bun image every stage starts from.
# - The same Bun version as package.json's packageManager.
# - `apt-get upgrade` picks up Debian security fixes published after the image was built.
# =========================================================
FROM oven/bun:1.3.14-slim AS base
RUN apt-get update && \
  apt-get upgrade -y && \
  rm -rf /var/lib/apt/lists/*
WORKDIR /usr/src/app
RUN chown bun:bun /usr/src/app


# =========================================================
# workspace: the lockfile and the package manifests, the starting point for every install below. Only
# manifests are copied, so the install layers stay cached until a dependency changes.
# =========================================================
FROM base AS workspace
ENV CI=true
COPY --chown=bun:bun package.json bun.lock bunfig.toml ./
COPY --chown=bun:bun apps/server/package.json apps/server/
COPY --chown=bun:bun apps/web/package.json apps/web/
COPY --chown=bun:bun packages/env/package.json packages/env/
COPY --chown=bun:bun packages/lib/package.json packages/lib/
COPY --chown=bun:bun packages/test/package.json packages/test/
COPY --chown=bun:bun packages/typescript/package.json packages/typescript/
COPY --chown=bun:bun packages/ui/package.json packages/ui/
USER bun


# =========================================================
# web-build: the web app's static bundle, service worker and manifest, which the server serves.
# =========================================================
FROM workspace AS web-build
RUN --mount=type=cache,id=bun-cache,target=/home/bun/.bun/install/cache,uid=1000,gid=1000,sharing=locked \
  bun install --frozen-lockfile --filter @breath/web
COPY --chown=bun:bun packages packages
COPY --chown=bun:bun apps/web apps/web
WORKDIR /usr/src/app/apps/web
RUN bun run build


# =========================================================
# prod-deps: the server's production dependencies, then its source and the packages it imports.
# =========================================================
FROM workspace AS prod-deps
RUN --mount=type=cache,id=bun-cache,target=/home/bun/.bun/install/cache,uid=1000,gid=1000,sharing=locked \
  bun install --frozen-lockfile --production --filter @breath/server
COPY --chown=bun:bun packages/env packages/env
COPY --chown=bun:bun packages/lib packages/lib
COPY --chown=bun:bun packages/typescript packages/typescript
COPY --chown=bun:bun apps/server apps/server


# =========================================================
# prod-server: the server, serving the built web app on 3002.
# - HOST=0.0.0.0 so Docker can reach it inside the container; the compose file publishes it on 127.0.0.1.
# =========================================================
FROM base AS prod-server
ENV NODE_ENV=production \
  HOST=0.0.0.0 \
  PORT=3002 \
  BUN_RUNTIME_TRANSPILER_CACHE_PATH=0
COPY --from=prod-deps --chown=bun:bun /usr/src/app .
COPY --from=web-build --chown=bun:bun /usr/src/app/apps/web/dist apps/web/dist
USER bun
WORKDIR /usr/src/app/apps/server
EXPOSE 3002
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["bun", "./src/health.ts"]
CMD ["bun", "./src/server.ts"]
