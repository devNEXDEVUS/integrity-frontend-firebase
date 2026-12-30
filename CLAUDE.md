# Integrity Web Panel — Reference for maintainers (and Claude)

Admin web panel for the Integrity platform. Static SPA (React + Vite, **JavaScript**) talking
directly to **Firebase Auth + Realtime Database**. Deployed to cPanel at `integrity.nexdevus.com`.
Mobile app + Firebase rules live in `D:\AndroidStudio\4_PROJECTS\IntegrityKMM` (`firebase/`).

## Binding decisions

1. **Firebase only, Spark plan.** No backend, no Cloud Functions, no custom claims, no Admin SDK.
2. **Security = Realtime Database Security Rules** (`IntegrityKMM/firebase/generate_rules.py` →
   `database.rules.json`). UI checks are convenience only. Any new path or role needs a rules change.
3. **Same data shapes as the mobile app** (`IntegrityKMM/.../data/sync/RemoteMappers.kt`): UUID ids,
   `updatedAt` (epoch ms) on every node, soft delete via `deletedAt`. Never physically delete.
4. Roles: `admin | operator | viewer` in `/users/{cid}/{uid}`; super admins in `/superAdmins/{uid}`
   (console-only). Operators do not use the panel.
5. UI text in Spanish. Language: JavaScript (JSDoc for types). No TypeScript migration without agreement.

## Architecture (Clean Architecture + SOLID)

```
presentation (React) ──uses──▶ use cases (via UseCasesContext) ──▶ ports ◀── data (Firebase adapters)
                                    │                                        ▲
                                    └── domain model / policies / services   │
di/container.js (composition root) builds adapters, asserts ports, injects into use cases
```

Layer rules (enforced by `npm run lint`, see `eslint.config.js`):
- `src/domain/**` — pure JS. No React, Firebase, data, presentation, config.
- `src/data/**` — may import domain; never presentation or di.
- `src/presentation/**` — never imports Firebase, `data/`, `di/`, `config/`, `domain/usecases`,
  `domain/ports`. It gets use cases with `useUseCases()` and may import `domain/model/*`,
  `domain/policies/*` and `shared/*`.
- Only `src/main.jsx` and `src/di/container.js` know all layers.

Use case shape: one class, one action, dependencies in the constructor (`{ repo, clock, ids }`),
`async execute(principal, companyId, ...)`. Every company use case starts with
`ensure(can.x(principal, companyId))`. Entities are built in the domain with `build*()` factories
(validation throws `ValidationError` with a `field` for forms). Time via `clock.now()`, ids via
`ids.newId()` (never `Date.now()` / `crypto` inside the domain).

## Adding a feature (checklist)

1. Entity / validation in `domain/model/` (+ unit test).
2. Port in `domain/ports.js` if a new repository/service is needed.
3. Use case class in `domain/usecases/<feature>.js` (+ test with fakes from `domain/testing/fakes.js`).
4. Adapter in `data/` (mapper in `data/mappers/remote.js` matching the app's `RemoteMappers.kt`).
5. Wire it in `di/container.js` (`createUseCases`).
6. Page/components in `presentation/features/<feature>/`, route in `presentation/App.jsx`
   (lazy import), nav entry in `presentation/layout/AppShell.jsx`.
7. Rules: update `IntegrityKMM/firebase/generate_rules.py`, regenerate, publish.
8. `npm run lint && npm test && npm run build`.

## Conventions

- Files: React components `PascalCase.jsx`; other modules `camelCase.js`.
- UI kit in `presentation/components/` (Button, Form, Feedback, Layout, Table, Modal, Badge,
  WellMap, PressureChart). Reuse before creating new components.
- Data loading: `useAsync(() => uc.x.execute(...), [primitiveDeps])`; mutations: `useAction().run()`;
  forms: `useForm()` (+ `fieldError(name)` for `ValidationError.field`).
- Heavy libraries (Leaflet, Recharts, write-excel-file) are lazy-loaded; keep it that way.
- Timestamps: the firmware sends Unix **seconds**; use `toEpochMs()` (domain/model/common.js)
  whenever reading reading/session times.
- Sessions = **work sessions** (`domain/model/recording.js`): a `wellSession` with its point
  recordings (`syncSessions`, alta/baja) inside, as the operator sees them in the app. Lists, detail,
  dashboard and exports work on that grouping; legacy point recordings without `wellSessionId`
  open as `sync:<id>`. The detail page also shows the operator reports linked by `wellSessionId`.

## Security checklist (do not regress)

- No `dangerouslySetInnerHTML`, no inline scripts (CSP in `public/.htaccess`).
- New external origins (APIs, tiles, fonts) must be added to the CSP in `public/.htaccess`.
- Spreadsheet exports go through `safeCell` (formula injection).
- `.env*` files never committed; no secrets exist in this project by design.
- Account creation uses a throw-away secondary Firebase app with in-memory persistence
  (`FirebaseAuthService.createAccount`) so the admin session is never replaced.

## Commands

```bash
npm run dev     # local (http://localhost:5173) — needs .env.local
npm test        # vitest (domain)
npm run lint    # eslint + layer guard
npm run build   # dist/ for cPanel (upload contents incl. .htaccess)
```
