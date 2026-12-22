# Breath tables

A progressive web app for breath-hold training on dry land: CO₂ and O₂ tables built from your personal best, a
max hold test, the BOLT score, paced breathing, and a history of your progress, for several people on one
device. It installs on a phone or computer and works offline. Everything it keeps stays on the device.

It follows the Accounts app's structure and stack: a Bun workspace monorepo run with turbo; a Vite + React web app
using TanStack Router, Zustand, Tailwind and shadcn/ui (the same `@breath/ui` package, with the sidebar layout);
a small Hono server that serves the built app; Biome to lint and format; the same checks. There is no API or
database: the app's data lives in the browser (Zustand, persisted to localStorage), so it works with no
connection. `vite-plugin-pwa` adds the web manifest and a Workbox service worker that precaches every file.

```sh
bun install
bun start            # builds the web app and serves it at http://localhost:3002
bun run verify       # every check below, then the tests
bun run fix          # Biome's formatting and safe fixes, sherif's and knip's fixes
```

For development, run `bun run dev:web` (Vite on :5175, hot reload). The service worker is only in the build:
use `bun start` (or `bun run preview:up`) to try installing and working offline.

### Installing on a phone

A service worker needs a secure origin: `localhost`, or https. To use it on a phone, host `apps/web/dist` (after
`bun run build`) on any static https host, or put `bun start` behind a TLS proxy with `HOST=0.0.0.0` (see
`.env.example`). Then open it and choose **Add to Home Screen** (iPhone) or **Install app** (Android, desktop).
SPA routes fall back to `index.html` (the service worker does this offline too).

### Docker

```sh
bun run preview:up     # the production image: http://localhost:3002, published on 127.0.0.1 only
bun run preview:down
```

The [Dockerfile](Dockerfile) builds `prod-server`: production dependencies, the built web app, a non-root user;
[docker-compose.preview.yml](docker-compose.preview.yml) runs it with a read-only filesystem.

### Homelab

`bun run homelab:publish` (or `homelab:build`, then `homelab:push`) builds `prod-server` for linux/amd64 and pushes it to `registry.amysackville.co.uk` as
`breath-server:latest` (`REGISTRY=...` for another; [scripts/homelab.sh](scripts/homelab.sh)). The homelab's `breath/`
folder runs it behind nginx at `https://breath.athome.taile8f2ff.ts.net`: `docker compose pull && docker compose up -d`
there. The server stores nothing; each browser keeps its own users and history, so move them between devices with
Settings → Your data (Back up, then Restore on the other device).

### Checks

`bun run check` runs them all; `verify` adds the tests.

| Script               | Tool        | Checks                                                                 |
| -------------------- | ----------- | ---------------------------------------------------------------------- |
| `check:build`        | Vite        | the web app builds, with its service worker                            |
| `check:types`        | tsc (turbo) | every package type-checks                                              |
| `check:lint`         | Biome       | lint and formatting                                                    |
| `check:modules`      | sherif      | the workspace's package.json files agree (`fix:modules` fixes them)    |
| `check:packages`     | knip        | no unused files, exports or dependencies (`fix:packages` removes them) |
| `check:dependencies` | `bun audit` | no known vulnerabilities in dependencies                               |
| `check:security`     | semgrep     | TypeScript and OWASP Top 10 rules                                      |
| `check:secrets`      | gitleaks    | no secrets in the project's files                                      |

semgrep and gitleaks run from their Docker images unless installed (`brew install semgrep gitleaks`); see
[scripts/scan.sh](scripts/scan.sh). `package.json`'s `overrides` pin patched `glob` and `minimatch`, which
`vite-plugin-pwa` (Workbox) uses at build time, so `bun audit` passes.

## Users

Several people can train on one device, each with their own history, personal best, table settings and tables.
There's no login: as in the Accounts app, whoever is training picks themselves at the top of the sidebar, and
the choice is remembered. Unlike the Accounts app, it's one user at a time. On phones, where the sidebar is
tucked away, the user's badge in the page header opens the same choice. The sidebar takes the chosen user's
colour. The user can't be changed while a table or max hold test is under way, and a session is saved to the
user who started it.

**Users** (`/users`, under Set up) is where they're managed: add a user (and optionally choose them at once),
rename them, set their colour, or remove them with all their data. The last user can't be removed: there's always
one. Each row shows what they've done: tables, personal best, latest BOLT score, when they last trained.
Device settings (cues, theme, the safety notice) are shared by everyone.

On first start, a user called "Me" is made. Data kept before there were users (history, personal best, tables)
becomes theirs: the training store's persisted version 0 is migrated (see `migrateTraining` in
[users.ts](apps/web/src/lib/users.ts) and `ensureUsers` in
[users.actions.ts](apps/web/src/stores/users.actions.ts)).

A backup (Settings) holds every user and their data, and restoring it replaces them all. A backup made before
there were users restores into the user chosen at the time.

## Training tools

- **Tables** (`/`): the CO₂ and O₂ tables for your personal best, with every round, the total time and a
  Start button, plus your own tables. It notes when you've already done a table today: one a day is plenty.
  - **CO₂ table**: the same hold each round (50% of your best), the rest before it 15 seconds shorter each
    round, from 2:00 down to 0:15. It trains tolerance of the urge to breathe.
  - **O₂ table**: the same 2:00 rest each round, the hold growing from 40% to 80% of your best. It trains the
    body to cope with less oxygen.
  - No generated hold is ever longer than 80% of the personal best; a custom table's longer holds are flagged.
- **Session** (`/session?table=…`): a ring counting each step down, the round, what comes next, and the
  rounds with what was held. **Contraction** (or the space bar) logs each diaphragm contraction in a hold;
  **Breathe now** ends a hold early (it keeps how long it lasted); **Start the hold now** cuts a rest short;
  pause and stop. Cues: a tone as each step starts, spoken words ("Hold", "Breathe. Round 3 of 8", "Hold in
  thirty seconds", "Ten seconds", 3-2-1), vibration, and the screen kept on (Wake Lock). The rests can show a
  paced-breathing guide. The summary gives the holds done, contractions, and when the first one came, as a
  share of the hold, on average.
- **Max hold test** (`/max`): a breathe-up (2:00 by default) following the relaxed breathing guide, then a
  stopwatch hold with contractions logged. A longer hold than your personal best (or the first one) becomes it.
- **BOLT score** (`/bolt`): seconds after a normal breath out to the first definite urge to breathe, with the
  usual bands (under 10 very low … 40 + excellent, the goal) and advice.
- **Paced breathing** (`/breathe`): relaxed breathe-up (4 in, 8 out), box (4-4-4-4), coherent (5.5 in, 5.5 out),
  4-7-8, reduced breathing, or your own; for 1, 3, 5 or 10 minutes or open-ended, with a cue at each change.
- **History** (`/history`): best max hold, latest BOLT, tables done and days in a row; charts of max holds,
  BOLT scores, and **CO₂ tolerance**: when contractions start in CO₂ table holds, as a share of the hold, which
  rises as tolerance grows. Every session is listed (filter by kind) and can be deleted.
- **Table builder** (`/tables`): change the rounds, hold share, first rest, step and shortest rest of the CO₂
  table, and the rounds, rest and first and last hold share of the O₂ table, with a live preview. Make your own
  tables, from scratch or from the CO₂ or O₂ table.
- **Settings** (`/settings`): tones, spoken cues, vibration, keeping the screen on, the guide in rests, the
  breathe-up length and the theme. **Back up** downloads every user's data as JSON; **Restore** reads it back
  (checked first) to move to another device. **Clear history** clears the chosen user's.
- **Guide & safety** (`/guide`): how to start, what the tables do, a sample week, contractions and BOLT, and how
  to install. The safety notice shows before first use: dry land only, never in water or while driving, no
  hyperventilating, stop if dizzy, see a doctor first with a heart or lung condition or in pregnancy.

## Layout

```
apps/
  server/          Hono: serves apps/web/dist with security headers, cache rules for the service worker, /health
  web/
    app/           routes (TanStack Router, file-based), pages, components
    src/lib/       the training logic, no React: tables.ts, session.ts (the timer), breathing.ts, bolt.ts,
                   history.ts, users.ts, user-colour.ts, backup.ts, time.ts, cues.ts (tones, speech, vibration)
    src/hooks/     session.hooks.ts (runs a session and its cues), users.hooks.ts (the chosen user's data),
                   wake-lock.hooks.ts, tables.hooks.ts
    src/stores/    Zustand, persisted: users; preferences (incl. the chosen user); training (each user's personal
                   best, table settings, custom tables); history (everyone's, each entry with its user).
                   users.actions.ts changes them together (first user, removing a user, restoring a backup)
packages/
  ui/              shadcn/ui components and the design tokens (from the Accounts app, in blue)
  env/  lib/       settings (zod) and the logger
  test/            bun test: the tables, the session timer, paced breathing, BOLT, history, users, backups
  typescript/      shared tsconfigs
```

The session timer works from timestamps rather than counting ticks: each step ends when the clock says so, so it
stays right when the browser slows the page's timers (a background tab, a locked screen).
