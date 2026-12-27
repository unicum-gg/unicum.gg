# syntax=docker/dockerfile:1.10
#
# Builds the web image away from the production host.
#
# WHY THIS EXISTS
# Coolify built this app with Railpack on the same box that serves it. The build
# takes ~30 minutes and competes with the site, Postgres, Redis and the worker
# for 8 cores. On 2026-08-21 it went past competing: the host filled its swap and
# the kernel's OOM killer took Traefik, then Redis. A deploy could take the site
# down, which is the wrong shape for a deploy. This Dockerfile lets CI produce the
# image so the host only ever pulls one.
#
# The build context is the REPO ROOT, not apps/web: pnpm resolves the workspace
# from there, and `outputFileTracingRoot` in next.config.ts already points at it.
# Build with `docker build -f apps/web/Dockerfile .`.
#
# SECRETS
# Nothing sensitive may be baked in, because the image is public on ghcr.io (that
# is what makes the registry free). Build-time variables therefore arrive through
# a BuildKit secret mount rather than through ARG or ENV, both of which persist in
# the layer history. `next build` needs real credentials: pages are prerendered
# through the SDK loopback against the live database, so a credential-less build
# would emit empty shells that only heal on their first revalidation.

# Pinned exactly, so moving the build never quietly becomes a Node upgrade. It
# was 22.23.2 (the runtime the Railpack image ran) until 2026-12-27, and the
# move to 24 is a MEMORY fix rather than housekeeping.
#
# Next keeps the promise it hands to `params` in a module-scope WeakMap
# (`CachedParams`, server/request/params.js), keyed by the route's own params
# object. On node 22 a promise references every async local store that was
# active when it was created, so that cached promise carries the render's work
# store, which carries `afterContext`, its `onClose`, the ServerResponse and the
# whole request. Measured on a production worker: 167 live `IncomingMessage` at
# three minutes old, 2,144 at forty-seven, every one of them already complete and
# 98% already destroyed, at roughly half a megabyte of page each against a
# 1,278 MiB heap ceiling. The workers died at PM2's 2,380 MiB threshold every
# 50 to 70 minutes, all five together, and spent 26.6% of their CPU in GC while
# doing it. Upstream knows (vercel/next.js#96533, PR #101362 still open).
#
# The version is the fix, and that was measured rather than taken on trust,
# because the first reading of it was wrong. Reproducing the exact pattern
# (module WeakMap, promise created inside an AsyncLocalStorage run, key held
# elsewhere) and forcing a full collection: the store is RETAINED on 22.13 and
# COLLECTED on 24.15, 24.24 and 26.13. Node 24 carries AsyncContextFrame, which
# no longer pins the store to the promise that way.
#
# Two things to re-measure here rather than assume, since both were established
# against 22.23.2: `ecosystem.config.cjs` documents `heap_size_limit` as
# `--max-old-space-size` plus 48 MiB, and `NON_HEAP_MB` is a measured constant.
ARG NODE_VERSION=24.24.0

FROM node:${NODE_VERSION}-bookworm-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
# corepack pins pnpm from the root package.json `packageManager` field, so the
# version cannot drift from the one that wrote pnpm-lock.yaml.
RUN corepack enable
WORKDIR /app

# Dependencies, resolved from the manifests alone.
#
# Only the package.json files and the lockfile land in this stage, so the layer
# is reused by every build that did not change a dependency. Copying the sources
# first would invalidate the install on each commit, which is how the current
# build ends up reinstalling from scratch every time (the host reports
# `Build Cache: 0B`).
#
# `--ignore-scripts` because the workspace's postinstall runs generators that
# need the sources we have deliberately not copied yet. The builder stage runs
# them, and `prebuild` regenerates the same artifacts anyway.
FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json .npmrc ./
COPY apps/web/package.json apps/web/
COPY apps/worker/package.json apps/worker/
COPY apps/bot/package.json apps/bot/
COPY apps/proxy/package.json apps/proxy/
COPY packages/core/package.json packages/core/
COPY packages/shared/package.json packages/shared/
COPY packages/wargaming/package.json packages/wargaming/
COPY packages/sdk/package.json packages/sdk/
# `pnpm.patchedDependencies` is read during the install, so the patches have to
# be in this stage even though nothing else of the sources is. Without them the
# install fails outright, which is the good failure: a build that silently
# dropped the patch would serve an unpatched Next with no sign of it anywhere.
COPY patches patches/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/web/node_modules ./apps/web/node_modules
COPY --from=deps /app/apps/worker/node_modules ./apps/worker/node_modules
COPY --from=deps /app/apps/bot/node_modules ./apps/bot/node_modules
COPY --from=deps /app/packages/core/node_modules ./packages/core/node_modules
COPY --from=deps /app/packages/shared/node_modules ./packages/shared/node_modules
COPY --from=deps /app/packages/wargaming/node_modules ./packages/wargaming/node_modules
COPY --from=deps /app/packages/sdk/node_modules ./packages/sdk/node_modules
COPY . .

# The flag sprites are gitignored and produced on postinstall (react-flagpack's
# SVGs, then the PNGs the game mod falls back on), which `--ignore-scripts`
# skipped. They have to exist before `postbuild` copies public/ into the
# standalone tree, or the site ships without its flags.
RUN pnpm --filter @unicum.gg/web run flags

# `build` runs prebuild (glossary, OpenAPI spec, generated routes, SDK client)
# and postbuild (copies .next/static and public/ next to the traced server.js)
# around `next build`, through pnpm's pre/post script support.
#
# The secret is a dotenv file rather than one mount per variable: the set is long
# (three Wargaming ids, the database, the cron secret, the public app URL, plus
# whatever optional integration is configured) and it changes as features land,
# so enumerating them here would mean editing this file every time. `set -a`
# exports them for the duration of the command only.
#
# Two static-generation workers rather than the four this host uses. Here the
# database is on the far end of an SSH tunnel, and four workers times their
# pools pushed enough concurrent streams through that single channel to get
# connections reset mid-read, which `buildSafe` then turned into pages
# prerendered empty. Halving the concurrency halves the streams. Not a secret,
# so it is a plain ENV.
ENV NEXT_BUILD_CPUS=2
# The revision, which `config/build-id.ts` turns into the deploymentId Next
# uses for version-skew protection. It has to be handed in: `.dockerignore`
# drops `.git`, so there is no repository in here to read it from, and that
# file now refuses to build for production without one. Declared here rather
# than at the top of the file so it invalidates only this layer, which the
# `COPY . .` above already invalidates on every commit anyway. Not a secret,
# and a public commit sha in a public image's history is no leak.
ARG DEPLOYMENT_ID
ENV DEPLOYMENT_ID=${DEPLOYMENT_ID}
RUN --mount=type=secret,id=build_env,required=true \
    set -a && . /run/secrets/build_env && set +a \
    && pnpm --filter @unicum.gg/web build

# The runtime carries the standalone tree and nothing else.
#
# `output: "standalone"` traces exactly the files the server needs, which is 491M
# against the 2.5G of a full workspace install. Everything the build needed and
# the server does not (sources, dev dependencies, the pnpm store) stays behind in
# the builder stage.
FROM node:${NODE_VERSION}-bookworm-slim AS runner
ENV NODE_ENV=production
# PM2 is the process manager the app starts under, and it is the only runtime
# dependency the standalone tree does not carry. Pinned to the major the
# ecosystem config was written against.
RUN npm install --global pm2@5 && npm cache clean --force

WORKDIR /app/apps/web

# `ecosystem.config.cjs` resolves the cluster's cwd as `__dirname` +
# `.next/standalone/apps/web`, so it has to sit at the apps/web root with the
# standalone tree beneath it, exactly as it does in the workspace.
COPY --from=builder /app/apps/web/ecosystem.config.cjs ./ecosystem.config.cjs
COPY --from=builder /app/apps/web/.next/standalone ./.next/standalone

EXPOSE 3000
# HOSTNAME is forced to 0.0.0.0 by the ecosystem config, because Docker sets it
# to the container id and the standalone server would otherwise bind to that
# single interface, leaving the healthcheck unable to reach it.
CMD ["pm2-runtime", "start", "ecosystem.config.cjs"]
