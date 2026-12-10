# Stabilization (Items 2-6) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stabilize the NHL-Android codebase by cleaning repo hygiene, unifying shared code, restoring TypeScript checks, and hardening network calls.

**Architecture:** Keep the existing Expo Router app and Nest backend structure. Make small refactors: extract shared theme/formatting/http helpers, remove `@ts-nocheck` by fixing types, and update ignore/docs/scripts without changing product behavior.

**Tech Stack:** Expo ~58, React Native 0.88, React 19, TypeScript, expo-router, NestJS (backend untouched except hygiene/docs context).

**Spec:** User request in chat (2026-12-10): "совмещение вариантов 2-6... короткими шагами. начинай работу" based on prior analysis items 2-6.

## Global Constraints

- Do not change product direction (no auth-vs-no-auth decision); preserve existing behavior.
- Keep changes small and verifiable; prefer focused edits over rewrites.
- Do not delete user data/files blindly; only remove clearly generated artifacts from git tracking if present.
- Use existing project style (TypeScript, functional React components).
- No new dependencies unless strictly necessary.

## Review Focus

- `EXPO_PUBLIC_API_URL` / NHL API requests hang on bad network -> requests must timeout and surface errors.
- Web runtime uses `expo-secure-store` (`src/lib/api.ts`) -> web must not crash when secure store is unavailable.
- Date/status formatting duplicated (`src/app/index.tsx`, `src/lib/nhl.ts`) -> one source of truth to avoid drift.
- Removing `// @ts-nocheck` may break build on RN/Expo typed components -> `npm run typecheck` must pass.
- `.gitignore` cleanup must not ignore source files needed for builds (`assets/`, `src/`, config files).

---

### Task 1: Repo hygiene and artifact guardrails

**Files:**
- Modify: `.gitignore`
- Modify: `make_assets.py`
- Create: `README.md`

- [ ] **Step 1: Update `.gitignore`**
Add ignores for build/release artifacts and local env variants while keeping existing entries: `*.apk`, `*.aab`, `backend/dist/`, `coverage/`, `.env.local`, `.env*.local`.

- [ ] **Step 2: Fix `make_assets.py` hardcoded path**
Replace absolute path with path relative to script (`Path(__file__).resolve().parent / "assets"`) and create dir. Keep generation logic.

- [ ] **Step 3: Add minimal `README.md`**
Document what app is, prerequisites, install, run (`npm run start`, `npm run android`), typecheck/lint, env (`EXPO_PUBLIC_API_URL`), backend run notes, and asset script usage.

- [ ] **Step 4: Verify files**
Run: `git -C D:\NHL-Android status --short` (or file inspection if git unavailable). Confirm only intended files changed.

- [ ] **Step 5: Commit (if git repo/workflow allows)**
`git add .gitignore make_assets.py README.md && git commit -m "chore: improve repo hygiene and docs"`

### Task 2: Unify theme and formatting helpers

**Files:**
- Modify: `src/theme.ts`
- Create: `src/lib/format.ts`
- Modify: `src/lib/nhl.ts`
- Modify: `src/app/index.tsx`
- Modify: `src/app/game/[id].tsx`

**Interfaces:**
- Produces: `formatGameStateLabel(state: string): string`, `formatMoscowTime(iso?: string): string`, `formatDateKey(date: Date): string`, `formatDateRu(date: Date): string` from `src/lib/format.ts`.
- Produces: expanded `colors`/`fonts` tokens in `src/theme.ts` for shared UI use.

- [ ] **Step 1: Add `src/lib/format.ts`**
Implement shared date/state/time helpers using existing Russian labels/`Europe/Moscow` behavior.

- [ ] **Step 2: Expand `src/theme.ts`**
Add tokens needed by index screen (surface/muted/ice/gold etc.) so index can use theme instead of local `C`.

- [ ] **Step 3: Switch index/game/nhl to shared helpers**
Replace duplicated local formatters in `index.tsx` and `formatGameState/formatTimeMsk` usage in `game/[id].tsx`/`nhl.ts` with `format.ts` (keep old exports as thin wrappers only if needed; prefer direct migration).

- [ ] **Step 4: Run typecheck**
Run: `npm run typecheck` in `D:\NHL-Android`
Expected: PASS or only pre-existing unrelated errors (none expected).

- [ ] **Step 5: Commit**
`git add src/theme.ts src/lib/format.ts src/lib/nhl.ts src/app/index.tsx src/app/game/[id].tsx && git commit -m "refactor: unify theme and formatting"`

### Task 3: Harden network layer

**Files:**
- Create: `src/lib/http.ts`
- Modify: `src/lib/api.ts`
- Modify: `src/lib/nhl.ts`

**Interfaces:**
- Produces: `fetchJson<T>(url, init?, options?: { timeoutMs?: number })` in `src/lib/http.ts` throwing `Error` with clear message on timeout/non-OK/invalid JSON.
- Produces: web-safe token storage in `api.ts` (SecureStore on native, `localStorage` fallback on web).

- [ ] **Step 1: Add `src/lib/http.ts`**
Implement fetch with `AbortController` timeout (default 15000ms), JSON parsing, and UTF-8-safe text decode.

- [ ] **Step 2: Use `fetchJson` in `src/lib/nhl.ts`**
Preserve NHL endpoints/response mapping; pass timeout.

- [ ] **Step 3: Harden `src/lib/api.ts`**
Add storage adapter (native SecureStore / web localStorage fallback), keep refresh flow, guard JSON parsing errors, add timeout for backend requests.

- [ ] **Step 4: Run typecheck**
Run: `npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**
`git add src/lib/http.ts src/lib/api.ts src/lib/nhl.ts && git commit -m "fix: harden network and token storage"`

### Task 4: Remove `@ts-nocheck` and fix types

**Files:**
- Modify: `src/app/_layout.tsx`
- Modify: `src/app/index.tsx`
- Modify: `src/app/login.tsx`
- Modify: `src/app/game/[id].tsx`
- Modify: `src/lib/auth.tsx` (only if needed for typing)
- Modify: `src/lib/boxStyle.ts` (only if needed)

**Interfaces:**
- Consumes: helpers/types from Tasks 2-3.
- Produces: typechecked screens with no `@ts-nocheck`.

- [ ] **Step 1: Remove `@ts-nocheck` from screens/layout**
Fix resulting type errors minimally (refs, Animated.ScrollView ref type, event types, style typing, nullable values).

- [ ] **Step 2: Clean small type issues**
Remove trivial unused wrapper (`homeGoalies`) or type it properly; ensure imports/exports are typed.

- [ ] **Step 3: Run typecheck and lint**
Run: `npm run typecheck`
Run: `npm run lint`
Expected: PASS.

- [ ] **Step 4: Manual smoke sanity check (static)**
Confirm entry/routes still wired (`_layout.tsx`), no missing imports.

- [ ] **Step 5: Commit**
`git add src/app/_layout.tsx src/app/index.tsx src/app/login.tsx src/app/game/[id].tsx src/lib/auth.tsx src/lib/boxStyle.ts && git commit -m "refactor: enable typechecking for app screens"`

### Task 5: Final verification

**Files:**
- Modify: none (unless fixes required)

- [ ] **Step 1: Run verification commands**
Run: `npm run typecheck`
Run: `npm run lint`

- [ ] **Step 2: Summarize changes and residual risks**
Report what was done, what was not (product A/B decision, backend integration, tests/build), and next recommended step.

- [ ] **Step 3: Commit (if desired)**
Final commit only if there were fixups.
