# Sentinel Open PR Archive — 2026-12-15

Snapshot of all open pull requests on `AryanSingh2k4/sentinel` before closing them.

**Decision:** Nothing was merged. All open PRs were closed for now; this file preserves their descriptions, metadata, changed-file lists, and triage notes.

> GitHub does not provide a way to delete pull requests. Closing is the archive step; the PR numbers and history remain available. Head branches were left intact.

## Snapshot

- Repository: `AryanSingh2k4/sentinel`
- Snapshot commit: `cf75784ab9a554102f2dfe5a706e97bb1484bba9`
- Open PRs at snapshot: **28**
- Author of all PRs: `app/google-labs-stitch`
- Checks present: Vercel preview deployments only; no GitHub CI test workflow status is attached to these PRs.

## Triage summary

| # | Title | Verdict | Actual problem / note |
|---:|---|---|---|
| [1](https://github.com/AryanSingh2k4/sentinel/pull/1) | Replace synchronous SAST filesystem calls with async I/O | Needs rebase/review | Real performance fix: synchronous SAST filesystem I/O blocks the worker event loop. |
| [2](https://github.com/AryanSingh2k4/sentinel/pull/2) | Calibrate shared theme tokens and split control borders for WCAG 2.2 AA contrast | Ready to revisit | Real accessibility fix: theme contrast/control borders. |
| [3](https://github.com/AryanSingh2k4/sentinel/pull/3) | Enable Monaco tab focus mode and ARIA semantics in MonacoDiffViewer | Ready to revisit | Real accessibility fix: Monaco keyboard focus and ARIA semantics. |
| [4](https://github.com/AryanSingh2k4/sentinel/pull/4) | perf(patch): scope PatchAgent confirmed findings query to current scan | Needs approval (DB) | Real performance fix: PatchAgent scans all confirmed findings instead of the current scan; adds an index migration. |
| [5](https://github.com/AryanSingh2k4/sentinel/pull/5) | fix(sast): strictly parse clone URL and scope GitHub token authentication | Needs rebase/review | Real security fix: clone URL parsing and GitHub token scoping. |
| [6](https://github.com/AryanSingh2k4/sentinel/pull/6) | fix(security): reject symlinks and verify realpath containment in SAST and PatchAgent | Ready to revisit | Real security fix: symlink/path containment for SAST and PatchAgent; removes process.cwd() fallback. |
| [7](https://github.com/AryanSingh2k4/sentinel/pull/7) | Isolate Redis to Compose network, require authentication, and verify scan records in worker | Needs approval (worker/Redis) | Real security/robustness fix: Redis network isolation/auth and worker scan-record validation. |
| [8](https://github.com/AryanSingh2k4/sentinel/pull/8) | Batch database inserts in ReconAgent and await callbacks in runHttpx | Needs approval (worker) | Real performance fix: batch Recon inserts and await HTTPx callbacks. |
| [9](https://github.com/AryanSingh2k4/sentinel/pull/9) | Enforce default production auth via shared route guard | Redundant / superseded | Real auth issue, but #26 covers it more completely. |
| [10](https://github.com/AryanSingh2k4/sentinel/pull/10) | perf(validation): bounded parallel LLM triage with batch database inserts | Needs approval (worker) | Real performance fix: bounded parallel LLM triage and batch inserts. |
| [11](https://github.com/AryanSingh2k4/sentinel/pull/11) | Enforce authentication and ownership on scan cancellation | Redundant / superseded | Real cancel-auth issue, but #26 covers it more completely. |
| [12](https://github.com/AryanSingh2k4/sentinel/pull/12) | fix(security): confine PatchAgent file reads to scan audit directory | Duplicate | Narrower duplicate of #6; choose #6. |
| [13](https://github.com/AryanSingh2k4/sentinel/pull/13) | Introduce shared IconButton and ActionLink accessibility primitives | Needs rebase/review | Accessibility refactor: shared IconButton/ActionLink primitives. |
| [14](https://github.com/AryanSingh2k4/sentinel/pull/14) | Index scan counts and cache target resolution in GET /api/secrets | Redundant / superseded | Secrets caching/target resolution overlaps the performance work already shipped in cf75784. |
| [15](https://github.com/AryanSingh2k4/sentinel/pull/15) | perf(api): parallelize independent Supabase queries across core read routes | Needs rebase/review | Real performance fix: parallelize remaining API queries; overlaps #26 on report/scan routes. |
| [16](https://github.com/AryanSingh2k4/sentinel/pull/16) | Add targeted secondary indexes on seven hot query columns | Needs approval (DB) | Real performance fix: seven hot-query indexes; requires a Supabase migration. |
| [17](https://github.com/AryanSingh2k4/sentinel/pull/17) | feat(a11y): build shared FormField, SearchInput, and AlertBanner primitives | Needs rebase/review | Accessibility refactor: FormField/SearchInput/AlertBanner primitives. |
| [18](https://github.com/AryanSingh2k4/sentinel/pull/18) | Add shared focus-visible design tokens, utilities, and stable sidebar focus | Needs rebase/review | Accessibility refactor: shared focus-visible tokens; overlaps #2. |
| [19](https://github.com/AryanSingh2k4/sentinel/pull/19) | Add shared toast timer pause, live announcer hook, and motion controls | Needs rebase/review | Accessibility refactor: toast pause/live announcer/motion controls; overlaps #3/#21. |
| [20](https://github.com/AryanSingh2k4/sentinel/pull/20) | Adopt shared @base-ui/react Dialog and AlertDialog primitives across overlays | Needs rebase/review | Accessibility refactor: base-ui Dialog/AlertDialog; overlaps #28. |
| [21](https://github.com/AryanSingh2k4/sentinel/pull/21) | feat(a11y): shared shell landmarks, skip link, breadcrumbs, and semantic tables | Needs rebase/review | Accessibility refactor: shell landmarks/skip link/semantic tables; overlaps the UI stack. |
| [22](https://github.com/AryanSingh2k4/sentinel/pull/22) | Bound dashboard queries, trim unused fields, and add server counts | Skip / rework | Dashboard bounds work; current main already uses /api/dashboard/summary. This PR would switch back to /api/dashboard. |
| [23](https://github.com/AryanSingh2k4/sentinel/pull/23) | feat: add shared useLivePolling hook with debounced Realtime and visibility gating | Needs rebase/rework | Useful shared polling hook, but it resets polling to 3s/2s/5s; current main uses 10s/5s/15s. |
| [24](https://github.com/AryanSingh2k4/sentinel/pull/24) | Enforce shared URL and IP validation across scan intake and workers | Needs approval (worker) | Real security fix: shared URL/IP validation and SSRF protection; verify allowlists for localhost/tunnels. |
| [25](https://github.com/AryanSingh2k4/sentinel/pull/25) | fix(auth): validate callback redirect path and trusted origin | Ready to revisit | Real security fix: auth callback redirect path/origin validation. |
| [26](https://github.com/AryanSingh2k4/sentinel/pull/26) | Enforce tenant isolation via user-scoped RLS Supabase client in API routes | Ready to revisit | Real security fix: tenant isolation via user-scoped RLS client across API routes. |
| [27](https://github.com/AryanSingh2k4/sentinel/pull/27) | Enable strict TLS certificate validation for Redis connections | Needs approval (Redis) | Real security fix: strict Redis TLS certificate validation; requires CA/env review. |
| [28](https://github.com/AryanSingh2k4/sentinel/pull/28) | Adopt @base-ui/react primitives in shared accessible UI wrappers | Needs rebase/review | Accessibility refactor: base-ui wrappers across dropdowns/tabs/toggles/collapsibles. |

## Ready to revisit first

- **#2** — Calibrate shared theme tokens and split control borders for WCAG 2.2 AA contrast
- **#3** — Enable Monaco tab focus mode and ARIA semantics in MonacoDiffViewer
- **#6** — fix(security): reject symlinks and verify realpath containment in SAST and PatchAgent
- **#25** — fix(auth): validate callback redirect path and trusted origin
- **#26** — Enforce tenant isolation via user-scoped RLS Supabase client in API routes

These are app/UI/API-only, individually mergeable, and do not require database, worker, Redis, or VPS changes. They still need a rebase/review against current main before merging.

## Per-PR details

### PR #1 — Replace synchronous SAST filesystem calls with async I/O

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/1
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/async-sast-filesystem-io-jm1-0d1469a4-b524-4ac6-8f78-1c9d640c56a0`
- **Created:** 2026-12-10T09:53:54Z
- **Updated:** 2026-12-10T09:54:35Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +336 / -16 across 2 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/uF42wfjzqf1pgaRAxABZjkveyc8V; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs rebase/review** — Real performance fix: synchronous SAST filesystem I/O blocks the worker event loop.

<details>
<summary>Changed files</summary>

- `src/__tests__/lib/tools/sast.test.ts` (+300 / -0)
- `src/lib/tools/sast.ts` (+36 / -16)

</details>

<details>
<summary>PR description</summary>

## Summary
- Convert `findSourceFiles` in `src/lib/tools/sast.ts` to async directory traversal using `fs.promises.readdir(..., { withFileTypes: true })`, a shared accumulator array instead of recursive `results.concat`, and per-entry `try`/`catch` around `fs.promises.stat` for symbolic links so broken links do not abort sibling files.
- Update `runSASTScan` in `src/lib/tools/sast.ts` to `await findSourceFiles(baseDir)`, read files with `await fs.promises.readFile`, and defer `content.split('\n')` until a rule in `SAST_RULES` matches the file content.
- Add unit and event-loop responsiveness tests in `src/__tests__/lib/tools/sast.test.ts` covering clean files, vulnerable files (exact findings, line numbers, snippets, counts, payloads), minified/oversized/ignored files, valid and broken symlinks, unreadable files, and non-blocking event-loop execution (`monitorEventLoopDelay` + timer callbacks).

## Why
`SecretAgent` and BullMQ workers run on a shared Node.js event loop (`worker.ts`). Previously, `findSourceFiles` and `runSASTScan` performed synchronous directory traversal and file reads, yielding only when a rule matched (`await onFinding`). Scanning large clean repositories blocked the event loop and could stall worker heartbeats and concurrent jobs.

## Verification
- `npm test` — 3 test suites passed, 32 tests passed (`sast.test.ts`, `target-resolver.test.ts`, `client.test.ts`).
- `npx tsc --noEmit` — passed with 0 errors.
- `npx eslint src/lib/tools/sast.ts src/__tests__/lib/tools/sast.test.ts` — passed with 0 errors.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #2 — Calibrate shared theme tokens and split control borders for WCAG 2.2 AA contrast

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/2
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/calibrate-theme-tokens-control-borders-jm0-bb67a8c0-127a-48c1-8e4d-3684605c97f6`
- **Created:** 2026-12-10T09:54:24Z
- **Updated:** 2026-12-10T09:55:13Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +170 / -40 across 8 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/5CwkoDMhXKxZXGvzHqLQnsSgVp6w; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Ready to revisit** — Real accessibility fix: theme contrast/control borders.

<details>
<summary>Changed files</summary>

- `DESIGN.md` (+17 / -13)
- `src/__tests__/app/theme-contrast.test.ts` (+126 / -0)
- `src/app/github-scanner/page.tsx` (+8 / -8)
- `src/app/globals.css` (+11 / -11)
- `src/app/login/page.tsx` (+5 / -5)
- `src/app/page.tsx` (+1 / -1)
- `src/app/scans/[scanId]/page.tsx` (+1 / -1)
- `src/components/Sidebar.tsx` (+1 / -1)

</details>

<details>
<summary>PR description</summary>

## Summary
Calibrates Sentinel's shared light and dark CSS theme tokens to meet WCAG 2.2 Level AA contrast requirements ([SC 1.4.3](https://www.w3.org/TR/WCAG22/#contrast-minimum) and [SC 1.4.11](https://www.w3.org/TR/WCAG22/#non-text-contrast)), separates interactive control borders (`--input`) from subtle hairline dividers (`--border`), removes translucent opacity modifiers from muted text and placeholders, updates `DESIGN.md`, and adds an automated Jest contrast test suite.

## Changes
- **Shared Theme Tokens (`src/app/globals.css`)**:
  - **Light mode (`:root`)**: Calibrated `--primary` (`#b34d2c`), `--primary-hover` (`#9c4022`), `--destructive` (`#b91c1c`), `--success` (`#4a6330`), `--warning` (`#9a4d04`), `--info` (`#2d6399`), and `--ring` (`#b34d2c`) to meet >= 4.5:1 text contrast on `#ffffff`, `#faf9f6`, and `#f5f4ef`.
  - **Dark mode (`.dark`)**: Set `--primary-foreground` and `--destructive-foreground` to `#141413` so dark-mode buttons maintain >= 5.90:1 contrast on luminous terracotta (`#d97757`) and coral (`#f87171`).
  - **Border separation**: Kept `--border` subtle (`#e8e6df` light / `#2c2b28` dark) for decorative dividers and set `--input` to `#85837b` (light) and `#7a7871` (dark) for >= 3:1 interactive control borders.
- **Interactive Control Borders & Focus Rings**:
  - Updated form controls and interactive auth controls in `src/app/login/page.tsx`, `src/app/github-scanner/page.tsx`, and `src/app/page.tsx` to use `border-input` and solid `focus-visible:ring-2 focus-visible:ring-ring`.
- **Full-Opacity Muted Text & Placeholders**:
  - Removed translucent opacity modifiers (`placeholder:text-muted-foreground/60`, `text-muted-foreground/70`, `text-muted-foreground/80`) in `src/app/login/page.tsx`, `src/app/github-scanner/page.tsx`, `src/app/scans/[scanId]/page.tsx`, and `src/components/Sidebar.tsx`.
- **Documentation & Tests**:
  - Updated `DESIGN.md` with calibrated light/dark token values and interactive control border rules.
  - Added `src/__tests__/app/theme-contrast.test.ts` verifying WCAG 2.2 AA contrast ratios for all CSS token pairs in `src/app/globals.css`.

## Verification
- `npm test`: 3/3 suites passed (34/34 tests), including `src/__tests__/app/theme-contrast.test.ts`.
- `npx tsc --noEmit` & `npm run build`: Passed with 0 errors.
- `grep -rnE "(placeholder:)?text-muted-foreground/(60|70|80)" src/`: 0 remaining occurrences.
- **Headless Chrome `axe-core` audit on `/login`**:
  - Light sign-in: **0** `color-contrast` violations (`#email` border contrast: `3.80:1`)
  - Light create-account: **0** `color-contrast` violations
  - Light forgot-password: **0** `color-contrast` violations
  - Dark sign-in: **0** `color-contrast` violations (`#email` border contrast: `3.89:1`)
  - Mobile light sign-in: **0** `color-contrast` violations

## Screenshots

### Light Mode (Desktop)
![Login Light Mode Desktop](https://github.com/AryanSingh2k4/sentinel/blob/stitch/pr-assets/pr-assets/bb67a8c0-127a-48c1-8e4d-3684605c97f6/login-light-desktop.png?raw=true)

### Dark Mode (Desktop)
![Login Dark Mode Desktop](https://github.com/AryanSingh2k4/sentinel/blob/stitch/pr-assets/pr-assets/bb67a8c0-127a-48c1-8e4d-3684605c97f6/login-dark-desktop.png?raw=true)

### Light Mode (Mobile)
![Login Light Mode Mobile](https://github.com/AryanSingh2k4/sentinel/blob/stitch/pr-assets/pr-assets/bb67a8c0-127a-48c1-8e4d-3684605c97f6/login-light-mobile.png?raw=true)

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #3 — Enable Monaco tab focus mode and ARIA semantics in MonacoDiffViewer

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/3
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/enable-monaco-tab-focus-aria-jm0-8ce9f405-a53d-49a1-b84e-535cdf783422`
- **Created:** 2026-12-10T09:54:48Z
- **Updated:** 2026-12-10T09:56:34Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +264 / -11 across 2 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/7RyrP2cHw6c8ugc52ap39cMwRoDd; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Ready to revisit** — Real accessibility fix: Monaco keyboard focus and ARIA semantics.

<details>
<summary>Changed files</summary>

- `src/__tests__/components/MonacoDiffViewer.test.tsx` (+212 / -0)
- `src/components/MonacoDiffViewer.tsx` (+52 / -11)

</details>

<details>
<summary>PR description</summary>

## Summary
Enables Monaco tab focus mode and adds WCAG 2.2 accessibility semantics to `MonacoDiffViewer` so keyboard users are not trapped inside embedded diff editors and screen reader users receive proper landmarks, control states, and live status announcements.

### Changes
- **Monaco keyboard exit & accessibility options (`src/components/MonacoDiffViewer.tsx`)**:
  - Enabled `tabFocusMode: true`, `accessibilitySupport: 'auto'`, and `ariaLabel: \`Code diff editor for ${patch.fileLocation}\`` on `DiffEditor`.
  - Added a visible keyboard navigation hint above the diff editor covering both `Ctrl+M` (Windows/Linux) and `Control+Shift+M` (macOS) for toggling Tab focus mode (WCAG 2.2 SC 2.1.2 / Technique G21).
- **Landmarks & status messages (`src/components/MonacoDiffViewer.tsx`)**:
  - Added `role="region"` and `aria-label={\`Code diff for ${patch.fileLocation}\`}` to the root diff card container (Technique ARIA11).
  - Added `role="status"` and `aria-live="polite"` to the dynamic `DiffEditor` loading fallback container (WCAG 2.2 SC 4.1.3 / Technique ARIA22).
  - Added a persistent visually hidden `role="status"` / `aria-live="polite"` region to announce clipboard copy feedback, with timer cleanup on unmount.
- **Toolbar controls & link semantics (`src/components/MonacoDiffViewer.tsx`)**:
  - Added `type="button"` and `aria-pressed={inlineView}` to the Inline / Side-by-Side view toggle button.
  - Added `type="button"` to the Copy Diff button.
  - Added `aria-hidden="true"` to all decorative `lucide-react` icons.
  - Added `<span className="sr-only"> (opens in a new tab)</span>` inside the external View Pull Request link (WCAG 2.2 SC 4.1.2).
- **Unit tests (`src/__tests__/components/MonacoDiffViewer.test.tsx`)**:
  - Added 8 unit tests mocking `@monaco-editor/react`, `next/dynamic`, and `next-themes` to verify `tabFocusMode`, `accessibilitySupport`, `ariaLabel`, keyboard guidance, `role="region"`, `role="status"` / `aria-live="polite"`, `type="button"`, `aria-pressed`, `aria-hidden="true"`, and new-tab screen-reader text.

## Verification
- `npm test` — 3 test suites passed, 34 tests passed (including 8 new `MonacoDiffViewer` tests).
- `npx tsc --noEmit` — passed with no errors.
- `npx eslint src/components/MonacoDiffViewer.tsx src/__tests__/components/MonacoDiffViewer.test.tsx` — passed with no errors or warnings.
- `npm run build` — production build succeeded cleanly.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #4 — perf(patch): scope PatchAgent confirmed findings query to current scan

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/4
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/scope-patch-agent-findings-to-scan-jm0-e11ad132-88d9-4574-94b1-60c60d4d9faa`
- **Created:** 2026-12-10T09:55:23Z
- **Updated:** 2026-12-10T09:57:13Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +295 / -10 across 3 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/Hwi2RKxReafK4TrFYpN47qq7cZxh; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs approval (DB)** — Real performance fix: PatchAgent scans all confirmed findings instead of the current scan; adds an index migration.

<details>
<summary>Changed files</summary>

- `src/__tests__/lib/agents/patch.test.ts` (+289 / -0)
- `src/lib/agents/patch.ts` (+4 / -10)
- `supabase/migrations/20261210000000_add_confirmed_findings_candidate_idx.sql` (+2 / -0)

</details>

<details>
<summary>PR description</summary>

## Summary

- **Scoped `PatchAgent.execute()` query to the current scan (`src/lib/agents/patch.ts`)**: Replaced the unbounded `confirmed_findings` query + redundant `candidate_findings.select('*')` query and in-memory `Set` filter with a single PostgREST inner join (`candidate_findings!inner ( id, title, severity, reasoning )`) filtered by `.eq('confirmed', true)` and `.eq('candidate_findings.scan_id', this.context.scanId)`. Preserved `null`-safe empty fallback (`PATCH_GENERATION_SKIPPED` → `REPORT`) and `Array.isArray(finding.candidate_findings)` normalization.
- **Added foreign-key index migration (`supabase/migrations/20261210000000_add_confirmed_findings_candidate_idx.sql`)**: Added an idempotent `CREATE INDEX IF NOT EXISTS idx_confirmed_findings_candidate ON confirmed_findings(candidate_finding_id)` to complement `idx_findings_scan` on `candidate_findings(scan_id)`.
- **Added unit & regression tests (`src/__tests__/lib/agents/patch.test.ts`)**: Verifies single inner-join query execution with both filters, no direct `candidate_findings` query, `[]` and `null` skip handling, and unchanged finding fields passed into patch synthesis for both object and array `candidate_findings` shapes.

## Performance Benchmark (PostgreSQL 16)

Seeded with **500 historical scans ├ù 20 confirmed findings (10,000 historical rows)** and **1 target scan (5 candidate findings, 3 confirmed)**:

| Metric | Before (2 queries, no FK index) | After (1 inner-join query + FK index) | Improvement |
| --- | ---: | ---: | ---: |
| Query count | 2 | 1 | -50% |
| Returned rows | 10,008 (10,003 + 5) | 3 | -99.97% |
| JSON payload size | 17,744,427 bytes (~16.92 MB) | 5,153 bytes (~5.03 KB) | -99.97% (~3,444├ù smaller) |
| Shared buffer hits | 2,098 (2,095 + 3) | 16 | 131├ù fewer |
| Execution time | 13.074 ms (12.989 + 0.085) | 0.083 ms | 157├ù faster |
| Join plan | `Seq Scan` + `Seq Scan` + `Hash Right Join` | `Bitmap Index Scan (idx_findings_scan)` + `Nested Loop` + `Index Scan (idx_confirmed_findings_candidate)` | Fully indexed |

## Verification

- `npm test`: 3/3 test suites passed, 29/29 tests passed.
- `npx tsc --noEmit`: Passed with 0 errors.
- `npx eslint src/__tests__/lib/agents/patch.test.ts`: Passed with 0 errors and 0 warnings.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #5 — fix(sast): strictly parse clone URL and scope GitHub token authentication

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/5
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/fix-scope-github-token-auth-jm1-7ba22896-569b-48df-b6de-57181f75236f`
- **Created:** 2026-12-10T09:55:32Z
- **Updated:** 2026-12-10T09:57:53Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +301 / -14 across 2 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/3dGwRjJvznrbmsJr4SC7Bmj2SyZS; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs rebase/review** — Real security fix: clone URL parsing and GitHub token scoping.

<details>
<summary>Changed files</summary>

- `src/lib/tools/__tests__/sast.test.ts` (+256 / -0)
- `src/lib/tools/sast.ts` (+45 / -14)

</details>

<details>
<summary>PR description</summary>

## Summary

Fixes GitHub token leakage in `cloneRepository` (`src/lib/tools/sast.ts`) caused by substring matching (`cleanUrl.includes('github.com')`) and prefix string replacement (`cleanUrl.replace('https://github.com', ...)`), which could send `GITHUB_TOKEN` to non-GitHub hosts (e.g., `https://github.com.example.invalid/org/repo.git`) and expose the token in `git` process arguments.

## Changes

- **Strict URL parsing & validation (`src/lib/tools/sast.ts`)**:
  - Parses normalized clone URLs using `new URL(...)` and rejects empty, malformed, or unsupported-protocol URLs (anything other than `https:` / `http:`) before spawning `git`.
  - Canonicalizes URLs via `parsed.toString()` so uppercase schemes/hostnames (e.g., `HTTPS://GITHUB.COM/org/repo.git`) work seamlessly.
  - Passes `--` before the clone URL in `git clone` to prevent option injection.
- **Host-scoped GitHub authentication (`src/lib/tools/sast.ts`)**:
  - Attaches `GITHUB_TOKEN` **only** when `parsed.protocol === 'https:'`, `parsed.hostname.toLowerCase() === 'github.com'`, `parsed.port === ''`, and both `parsed.username` and `parsed.password` are empty.
  - Passes credentials via host-scoped Git config environment variables (`GIT_CONFIG_COUNT=1`, `GIT_CONFIG_KEY_0=http.https://github.com/.extraheader`, `GIT_CONFIG_VALUE_0=AUTHORIZATION: basic <base64(x-access-token:TOKEN)>`) instead of embedding the token in CLI arguments.
  - Removes `GITHUB_TOKEN` from the child `git` process environment so non-GitHub hosts never receive it in `argv` or `env`.
- **Unit tests (`src/lib/tools/__tests__/sast.test.ts`)**:
  - Adds 21 unit tests using a stub `git` binary verifying `argv` and child `env` across valid GitHub HTTPS URLs, shorthand `owner/repo`, uppercase hostnames, lookalike hosts (`https://github.com.example.invalid/org/repo.git`), path-embedded `github.com`, subdomains, existing userinfo, explicit ports, plain `http://`, unset token, and unsupported/malformed URLs.

## Verification

- `npm test`: 3 test suites passed, 47 tests passed.
- `npx tsc --noEmit`: 0 errors.
- `npx eslint src/lib/tools/sast.ts src/lib/tools/__tests__/sast.test.ts`: 0 errors/warnings on modified/added code.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #6 — fix(security): reject symlinks and verify realpath containment in SAST and PatchAgent

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/6
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/fix-sast-patch-symlink-containment-jm0-a597189f-470d-4812-b07d-46e33e372da2`
- **Created:** 2026-12-10T09:55:40Z
- **Updated:** 2026-12-10T09:58:36Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +410 / -21 across 6 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/C8SHWVkMu9yegMWAxMcVkgoDUrwg; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Ready to revisit** — Real security fix: symlink/path containment for SAST and PatchAgent; removes process.cwd() fallback.

<details>
<summary>Changed files</summary>

- `src/__tests__/lib/agents/patch.test.ts` (+91 / -0)
- `src/__tests__/lib/tools/sast.test.ts` (+82 / -0)
- `src/__tests__/lib/utils/safe-path.test.ts` (+100 / -0)
- `src/lib/agents/patch.ts` (+5 / -12)
- `src/lib/tools/sast.ts` (+56 / -9)
- `src/lib/utils/safe-path.ts` (+76 / -0)

</details>

<details>
<summary>PR description</summary>

## Summary
Hardens repository scanning (`runSASTScan` / `findSourceFiles`) and autonomous patch generation (`PatchAgent.resolveOriginalCode`) so symbolic links are rejected and all file reads are verified to stay canonically contained within the cloned audit directory.

## Changes
- **Safe path containment helper (`src/lib/utils/safe-path.ts`)**:
  - Added `isWithinBaseDir` and `resolveContainedPath` to resolve `fs.realpathSync(baseDir)`, immediately reject symbolic links via `fs.lstatSync` (handling broken symlinks cleanly without throwing `ENOENT`), enforce optional file/directory type checks, and verify canonical `fs.realpathSync` containment within `baseDir`.
- **SAST scanner (`src/lib/tools/sast.ts`)**:
  - Updated `findSourceFiles` to use `fs.lstatSync` (skipping file/directory symlinks including cyclic and broken symlinks) and validate traversed directories and files via `resolveContainedPath`.
  - Updated `runSASTScan` to re-verify each file is a regular non-symlink file contained within `fs.realpathSync(baseDir)` immediately before `fs.readFileSync`.
- **PatchAgent (`src/lib/agents/patch.ts`)**:
  - Updated `PatchAgent.resolveOriginalCode` to validate `cleanPath` against `tempAuditDir` using `resolveContainedPath(..., { requireFile: true })`.
  - Removed the fallback read against `process.cwd()` so untrusted finding paths cannot read application host files.
- **Regression tests**:
  - Added `src/__tests__/lib/utils/safe-path.test.ts`
  - Added `src/__tests__/lib/tools/sast.test.ts`
  - Added `src/__tests__/lib/agents/patch.test.ts`

## Verification
- `npm test`: 5 test suites passed, 43 tests passed (including file symlinks, directory symlinks, cyclic symlinks, broken symlinks, `..` traversal, and `process.cwd()` fallback rejection).
- `npx tsc --noEmit`: Passed with 0 errors.
- `npx eslint` on all new files: Passed with 0 errors and 0 warnings.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #7 — Isolate Redis to Compose network, require authentication, and verify scan records in worker

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/7
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/isolate-redis-require-auth-jm1-74378fd1-4160-4fa9-8e4d-7f9b32840abe`
- **Created:** 2026-12-10T09:56:09Z
- **Updated:** 2026-12-10T09:59:56Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +377 / -60 across 5 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/FXdrz494JJz4GfsB66vf4mfwutXb; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs approval (worker/Redis)** — Real security/robustness fix: Redis network isolation/auth and worker scan-record validation.

<details>
<summary>Changed files</summary>

- `docker-compose.dev.yml` (+6 / -0)
- `docker-compose.yml` (+5 / -12)
- `src/__tests__/docker-compose.test.ts` (+96 / -0)
- `src/__tests__/worker.test.ts` (+194 / -0)
- `worker.ts` (+76 / -48)

</details>

<details>
<summary>PR description</summary>

## Summary

Hardens Redis network exposure, enforces Redis authentication for Docker Compose deployments, and validates scan record existence in the BullMQ worker before executing scan agents.

### Changes
- **`docker-compose.yml`**:
  - Removed host port publishing (`6379:6379`) from the `redis` service so Redis is reachable only on the internal Docker Compose network.
  - Required `REDIS_PASSWORD` via `${REDIS_PASSWORD:?REDIS_PASSWORD must be set}` and updated the `redis` command to always run `exec redis-server --requirepass "$$REDIS_PASSWORD"`.
  - Updated default `REDIS_URL` in `web-worker`, `git-worker`, and `sentinel-web` to `${REDIS_URL:-redis://:${REDIS_PASSWORD:?REDIS_PASSWORD must be set}@redis:6379}`.
- **`docker-compose.dev.yml`**:
  - Added an optional development override binding Redis strictly to `127.0.0.1:6379:6379` for local host access (`docker compose -f docker-compose.yml -f docker-compose.dev.yml up`).
- **`worker.ts`**:
  - Updated `processJob` to reject jobs when `scanId` is missing or when `!scanRecord` in Supabase (in addition to `scanRecord.status === 'CANCELLED'`), preventing forged or orphaned BullMQ jobs from launching scan agents.
  - Also required `latestScan` to still exist and not be `CANCELLED` before enqueuing `result.nextStep`, and surfaced Supabase lookup errors.
  - Exported `processJob` / `startWorkers` and skipped auto-starting workers under Jest so `processJob` can be unit-tested cleanly.
- **Tests**:
  - Added `src/__tests__/docker-compose.test.ts` running `docker compose config` to verify fail-fast behavior when `REDIS_PASSWORD` is unset/empty, no exposed Redis host port by default, authenticated `REDIS_URL` on all services, and `127.0.0.1`-only binding in `docker-compose.dev.yml`.
  - Added `src/__tests__/worker.test.ts` verifying `processJob` skips jobs with missing `scanRecord`, missing `scanId`, or `CANCELLED` status, and does not enqueue follow-up steps if the scan record disappears mid-step.

## Verification
- `npm test` — 4/4 test suites passed (35/35 tests).
- `npx tsc --noEmit` — passed with 0 errors.
- `npx eslint src/__tests__/worker.test.ts src/__tests__/docker-compose.test.ts` — passed with 0 errors and 0 warnings.
- Verified `npx tsx worker.ts` initializes workers normally when run directly.

## Upgrade Note
Operators upgrading existing Docker Compose deployments must set `REDIS_PASSWORD` in `.env` before running `docker compose up` (URL-encoding reserved characters like `@`, `:`, `/`, `#` if used). Local non-Docker workflows using `REDIS_URL` in `src/lib/queue/redis.ts` remain unchanged.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #8 — Batch database inserts in ReconAgent and await callbacks in runHttpx

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/8
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/batch-recon-inserts-await-httpx-jm1-f0c23570-3b70-48da-a275-52100f69e730`
- **Created:** 2026-12-10T09:56:11Z
- **Updated:** 2026-12-12T19:55:23Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +472 / -35 across 4 files
- **Commits:** 2
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/432xkZrRStW4mSMw69HWL9hvk9Hd; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs approval (worker)** — Real performance fix: batch Recon inserts and await HTTPx callbacks.

<details>
<summary>Changed files</summary>

- `src/__tests__/lib/agents/recon.test.ts` (+272 / -0)
- `src/__tests__/lib/tools/httpx.test.ts` (+136 / -0)
- `src/lib/agents/recon.ts` (+43 / -26)
- `src/lib/tools/httpx.ts` (+21 / -9)

</details>

<details>
<summary>PR description</summary>

## Summary

Reduces reconnaissance database write round trips in `ReconAgent.execute()` from O(N) single-row inserts to O(N / 500) chunked batch inserts and ensures `runHttpx()` awaits stdout line parsing and all pending `onResult` callbacks before resolving.

## Changes

- **`src/lib/agents/recon.ts`**:
  - Added `RECON_INSERT_BATCH_SIZE = 500` and a chunked `batchInsert(table, rows)` helper that slices rows into chunks of 500 and skips `.insert()` when `rows` is empty.
  - Replaced the sequential per-URL `discovered_urls` insert loop after Katana with a single chunked `batchInsert('discovered_urls', katanaUrlRows)` call.
  - Updated the `runHttpx` callback to only collect `liveHosts`, then batch-inserted mapped `discovered_urls` rows (`status_code: result.status_code || null`, `discovered_by: 'httpx'`) and flattened `discovered_technologies` rows (`confidence: 100`) before logging `HTTPX_FINISHED`.
- **`src/lib/tools/httpx.ts`**:
  - Tracked all `onResult` callback promises spawned in `rl.on('line')` and added a `rlClosed` promise for `rl.on('close')`.
  - Updated `httpx.on('close')` to await both `rlClosed` and `Promise.allSettled(pendingCallbacks)` before cleaning up the temp file and resolving.
  - Preserved the `runHttpx(urls, onResult)` signature, CLI flags, and temp file cleanup.
- **`src/__tests__/lib/agents/recon.test.ts`** & **`src/__tests__/lib/tools/httpx.test.ts`**:
  - Added unit tests for 0, 1, and 1,200 URLs, empty `liveHosts`/`tech` skipping, exact row payloads, event ordering before `HTTPX_FINISHED`, and an O(N) insert regression guard.
  - Added unit tests confirming `runHttpx` waits for slow async `onResult` callbacks and settles all callbacks even when one rejects.

## Verification

- `npm test`: 4/4 test suites passed, 36/36 tests passed.
- `npx tsc --noEmit`: Passed with 0 errors.
- **1,000-URL fixture benchmark** (1ms simulated DB latency per `.insert()` call, 1,000 crawled URLs, 1,000 live hosts ├ù 2 technologies):

| Metric | Before | After |
| --- | ---: | ---: |
| `discovered_urls` insert calls | 2,000 | 4 |
| `discovered_technologies` insert calls | 1,000 | 4 |
| Total DB insert calls | 3,000 | 8 |
| Total rows inserted (`urls` / `tech`) | 2,000 / 2,000 | 2,000 / 2,000 |
| Runtime | 3,579.03 ms | 39.46 ms |

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #9 — Enforce default production auth via shared route guard

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/9
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/enforce-default-prod-auth-guard-jm0-1829d2a8-7224-4701-8c2f-360c84985343`
- **Created:** 2026-12-10T09:56:15Z
- **Updated:** 2026-12-10T10:01:47Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +385 / -43 across 10 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/6uR7RpeWbYTT9nV4yaE7pciAUcdh; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Redundant / superseded** — Real auth issue, but #26 covers it more completely.

<details>
<summary>Changed files</summary>

- `docker-compose.yml` (+0 / -1)
- `src/__tests__/app/api/auth-guard.test.ts` (+228 / -0)
- `src/__tests__/lib/supabase/server.test.ts` (+103 / -0)
- `src/app/api/dashboard/route.ts` (+4 / -6)
- `src/app/api/reports/[scanId]/route.ts` (+6 / -8)
- `src/app/api/reports/route.ts` (+4 / -6)
- `src/app/api/scans/[scanId]/route.ts` (+11 / -9)
- `src/app/api/scans/route.ts` (+4 / -7)
- `src/app/api/secrets/route.ts` (+4 / -6)
- `src/lib/supabase/server.ts` (+21 / -0)

</details>

<details>
<summary>PR description</summary>

## Summary
Enforces default-deny production authentication across all API routes via a shared server-side route guard and removes the opt-in `ENFORCE_AUTH` bypass that defaulted to `false` in `docker-compose.yml`.

### Changes
- **Shared Route Auth Guard (`src/lib/supabase/server.ts`)**:
  - Added `requireAuthenticatedUser()` (with `AuthGuardResult`) that calls `createClient()` and `supabase.auth.getUser()`, returning HTTP `401 {"error":"Unauthorized"}` whenever `(error || !user) && process.env.NODE_ENV === 'production'`.
  - Preserves authenticated production operator access (returning `{ user, response: null }`) and local non-production development bypass (`NODE_ENV !== 'production'`).
- **Scan & Report APIs**:
  - Replaced inline `ENFORCE_AUTH === 'true'` checks in `POST /api/scans`, `GET /api/scans/[scanId]`, and `GET /api/reports/[scanId]` with `requireAuthenticatedUser()`, executed before request payload parsing, `supabaseAdmin` queries, and BullMQ queue calls.
  - Also added `requireAuthenticatedUser()` to `PATCH /api/scans/[scanId]` (also exported as `POST`) so scan cancellation is protected in production.
- **Standardized Remaining API Routes**:
  - Updated `GET /api/dashboard`, `GET /api/reports`, and `GET /api/secrets` to use `requireAuthenticatedUser()`.
- **Docker Compose (`docker-compose.yml`)**:
  - Removed `- ENFORCE_AUTH=${ENFORCE_AUTH:-false}` from `sentinel-web`.
- **Tests**:
  - Added unit tests for `requireAuthenticatedUser()` in `src/__tests__/lib/supabase/server.test.ts`.
  - Added route-level authentication guard tests in `src/__tests__/app/api/auth-guard.test.ts` covering all API routes in production (unauthenticated & authenticated) and development.

## Verification
- `npx tsc --noEmit` passed with 0 errors.
- `npm test` passed (4 test suites, 42 tests).
- `npm run build` produced the Next.js standalone production bundle cleanly.
- Verified `.next/standalone/server.js` running with `env -u ENFORCE_AUTH NODE_ENV=production`:
  - `GET /api/scans/00000000-0000-0000-0000-000000000000` -> `401 {"error":"Unauthorized"}`
  - `PATCH /api/scans/00000000-0000-0000-0000-000000000000` -> `401 {"error":"Unauthorized"}`
  - `GET /api/reports/00000000-0000-0000-0000-000000000000` -> `401 {"error":"Unauthorized"}`
  - `POST /api/scans` -> `401 {"error":"Unauthorized"}`
  - `GET /api/dashboard`, `GET /api/reports`, `GET /api/secrets` -> `401 {"error":"Unauthorized"}`
  - `GET /` still redirects to `/login` (`307`), while `/api/*` routes return JSON `401` responses.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #10 — perf(validation): bounded parallel LLM triage with batch database inserts

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/10
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/parallel-llm-triage-batch-inserts-jm1-94182ee7-d5e0-4c8c-b885-f5bbfeffc4e7`
- **Created:** 2026-12-10T09:56:41Z
- **Updated:** 2026-12-10T10:02:26Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +613 / -70 across 2 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/DU4Sncq7Xfn2CzRczJkNiLSjeTSD; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs approval (worker)** — Real performance fix: bounded parallel LLM triage and batch inserts.

<details>
<summary>Changed files</summary>

- `src/lib/agents/__tests__/validation.test.ts` (+438 / -0)
- `src/lib/agents/validation.ts` (+175 / -70)

</details>

<details>
<summary>PR description</summary>

## Summary

Parallelizes `ValidationAgent` LLM triage with bounded concurrency and replaces serial per-finding database writes with a single batch insert (with automatic per-row fallback on failure).

### Changes
- **`src/lib/agents/validation.ts`**:
  - Added `getValidationConcurrency()` parsing `VALIDATION_LLM_CONCURRENCY` (default `5`, clamped to `[1, 20]`).
  - Added a dependency-free `mapWithConcurrency()` worker pool using standard TypeScript promises to evaluate `candidate_findings` concurrently while bounding upstream LLM load and preserving finding order.
  - Extracted `triageFinding()` preserving the exact single-finding prompt, model selection (`process.env.LLM_MODEL || 'gpt-4o-mini'`), `temperature: 0.1`, `response_format: { type: 'json_object' }`, `<thought>` tag stripping, JSON parsing, and per-finding error isolation.
  - Replaced per-finding `confirmed_findings` inserts with a single batch `.insert(rowsToInsert)` call on the happy path, falling back to per-row inserts if the batch insert returns an error or throws so valid rows are still persisted and failed rows log the same error messages.
  - Preserved `falsePositives`/`confirmedIssues` counts, `LLM_TRIAGE_FINISHED` event payload, `nextStep` transitions (`PATCH` vs `REPORT`), and downstream `PatchAgent`/`ReportAgent` column contracts (`candidate_finding_id`, `severity`, `confirmed`).
  - Left `worker.ts` (`concurrency: 1`) and runtime dependencies untouched.
- **`src/lib/agents/__tests__/validation.test.ts`**:
  - Added unit and regression tests covering bounded concurrent LLM execution, single bulk insert verification, LLM/parse error isolation, batch insert error/throw fallback, concurrency env var clamping, and empty/all-failed edge cases.

## Verification

- **Jest (`npm test`)**: 3/3 test suites passed, 34/34 tests passed (including 8 new tests in `src/lib/agents/__tests__/validation.test.ts`).
- **Benchmark (20 findings, 100 ms mocked LLM latency)**:
  - Sequential baseline (`VALIDATION_LLM_CONCURRENCY=1`): `2013 ms`, `maxInFlight: 1`, `insertCalls: 1`, `insertedRows: 20`
  - Parallel optimized (`VALIDATION_LLM_CONCURRENCY=5`): `402 ms`, `maxInFlight: 5`, `insertCalls: 1`, `insertedRows: 20`
  - **Speedup**: **5.01x** (O(N) → O(N / concurrency)), reducing DB round trips from 20 serial inserts to 1 bulk insert on the happy path.
- **TypeScript (`npx tsc --noEmit`)**: 0 errors.
- **ESLint (`npx eslint src/lib/agents/validation.ts src/lib/agents/__tests__/validation.test.ts`)**: 0 errors, 0 warnings.
- **Production build (`npm run build`)**: Compiled and built cleanly.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #11 — Enforce authentication and ownership on scan cancellation

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/11
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/fix-scan-cancel-auth-ownership-jm1-1d84024d-e689-4230-87fa-f8de4adae125`
- **Created:** 2026-12-10T09:56:53Z
- **Updated:** 2026-12-10T10:03:05Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +294 / -4 across 2 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/DmXL5W6r532swY6Hk7wt6yWrGW4v; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Redundant / superseded** — Real cancel-auth issue, but #26 covers it more completely.

<details>
<summary>Changed files</summary>

- `src/__tests__/app/api/scans/scan-cancel.test.ts` (+259 / -0)
- `src/app/api/scans/[scanId]/route.ts` (+35 / -4)

</details>

<details>
<summary>PR description</summary>

## Summary
- Enforces user authentication at the start of `PATCH` (and its `POST` alias) in `src/app/api/scans/[scanId]/route.ts`, returning HTTP `401 Unauthorized` when unauthenticated under `NODE_ENV=production` and `ENFORCE_AUTH=true` before any database mutations occur.
- Uses the user-scoped Supabase client (`createClient()`) for `scans` updates and `SCAN_CANCELLED` event inserts whenever an authenticated user is present so Postgres Row Level Security (RLS) policies on `scans` and `events` enforce tenant isolation automatically.
- Handles non-existent or RLS-filtered cross-tenant scans cleanly via `.maybeSingle()` and Postgres error checks (`404` / `403`) instead of returning HTTP `500`, without inserting a `SCAN_CANCELLED` event.
- Preserves local/demo fallback behavior only when `NODE_ENV !== 'production'` or `ENFORCE_AUTH !== 'true'` and no user session is present.
- Adds unit tests in `src/__tests__/app/api/scans/scan-cancel.test.ts` covering unauthenticated `PATCH`/`POST` rejection, auth errors, cross-tenant `404`/`403` handling, authorized owner cancellation via user-scoped RLS client, and non-production fallback.

## Verification
- `npm test`: All 3 test suites (34 tests) passed, including 8 new scan cancellation tests.
- `npx tsc --noEmit` & `npm run build`: Passed cleanly.
- Verified against the production Next.js server started with `NODE_ENV=production` and `ENFORCE_AUTH=true` using a mock Supabase backend:
  - Unauthenticated `PATCH /api/scans/11111111-1111-4111-8111-111111111111` returned `401`.
  - Unauthenticated `POST /api/scans/11111111-1111-4111-8111-111111111111` returned `401`.
  - Zero `/rest/v1/scans` or `/rest/v1/events` requests were made.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #12 — fix(security): confine PatchAgent file reads to scan audit directory

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/12
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/confine-patch-agent-file-reads-jm1-e78f7feb-9e3b-4d3d-8d85-18818a2efa42`
- **Created:** 2026-12-10T09:57:08Z
- **Updated:** 2026-12-10T10:03:43Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +521 / -28 across 2 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/AQFeBfUm7YkNdwc2wLWmyfbgFu7s; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Duplicate** — Narrower duplicate of #6; choose #6.

<details>
<summary>Changed files</summary>

- `src/__tests__/lib/agents/patch.test.ts` (+418 / -0)
- `src/lib/agents/patch.ts` (+103 / -28)

</details>

<details>
<summary>PR description</summary>

## Summary

Confines `PatchAgent` filesystem reads strictly to regular files inside the scan's canonical `tempAuditDir` (`os.tmpdir()/sentinel-audit-${scanId}`) and removes the unsafe `process.cwd()` fallback.

### Root Cause
- `PatchAgent.execute` extracted `fileLocation` from untrusted `candidate_findings.reasoning` text without rejecting traversal segments (`..`), absolute paths, drive prefixes, or null bytes.
- `PatchAgent.resolveOriginalCode` resolved `fileLocation` against `tempAuditDir` without canonical directory containment checks and fell back to `path.resolve(process.cwd(), cleanPath)`, enabling arbitrary host file reads into `PATCHES_STORED`, LLM prompts, and pull requests.

### Changes
- **`src/lib/agents/patch.ts`**:
  - Added `sanitizeRepoRelativePath` (and `DEFAULT_FILE_LOCATION`) to reject null bytes, empty strings, POSIX/UNC absolute paths, Windows drive prefixes, trailing slashes, `.`, and `..` traversal segments while normalizing backslashes and stripping trailing `:line` suffixes.
  - Validated `fileLocation` extracted from `reasoning` in `PatchAgent.execute`; invalid or missing paths default to `src/config/security.ts` and skip filesystem reads.
  - Hardened `PatchAgent.resolveOriginalCode` to canonicalize both `tempAuditDir` and the target path with `fs.realpathSync`, enforce containment via `path.relative`, verify the target is a regular file, and removed the `process.cwd()` fallback completely.
  - Guarded `PatchAgent.dispatchGitHubPR` so Octokit repository API calls only accept sanitized repository-relative paths.
- **`src/__tests__/lib/agents/patch.test.ts`**:
  - Added Jest regression tests covering path sanitization, legitimate reads inside `tempAuditDir`, relative traversal (`../`) and `process.cwd()` canary blocking in `PatchAgent.execute()`, absolute paths, symlink escapes, internal symlinks, missing `tempAuditDir` (DAST fallback), and `dispatchGitHubPR` unsafe path rejection.

### Verification
- `npm test`: 3 suites passed, 35 tests passed
- `npx tsc --noEmit`: passed with 0 errors
- `npx eslint src/__tests__/lib/agents/patch.test.ts`: passed with 0 errors

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #13 — Introduce shared IconButton and ActionLink accessibility primitives

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/13
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/add-icon-button-action-link-jm1-ff1008a5-bcfd-4156-988f-65f3b827d3ec`
- **Created:** 2026-12-10T09:57:37Z
- **Updated:** 2026-12-12T19:57:07Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +834 / -90 across 11 files
- **Commits:** 2
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/47mNmfeTtatyvr7XcMFmsDaHQpzZ; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs rebase/review** — Accessibility refactor: shared IconButton/ActionLink primitives.

<details>
<summary>Changed files</summary>

- `src/__tests__/components/ActionLink.test.tsx` (+73 / -0)
- `src/__tests__/components/IconButton.test.tsx` (+65 / -0)
- `src/__tests__/components/accessibility-migrations.test.tsx` (+369 / -0)
- `src/app/github-scanner/page.tsx` (+53 / -32)
- `src/app/page.tsx` (+16 / -14)
- `src/app/reports/page.tsx` (+10 / -6)
- `src/app/scans/[scanId]/page.tsx` (+31 / -20)
- `src/components/ActionLink.tsx` (+120 / -0)
- `src/components/IconButton.tsx` (+66 / -0)
- `src/components/theme-toggle.tsx` (+25 / -18)
- `src/lib/utils/cn.ts` (+6 / -0)

</details>

<details>
<summary>PR description</summary>

## Summary
Introduces shared `IconButton` and `ActionLink` accessibility primitives and migrates undersized icon controls and repeated ambiguous links across Sentinel's core triage views to achieve WCAG 2.2 Level AA compliance (SC 2.5.8 Target Size, SC 4.1.2 Name, Role, Value, and SC 2.4.4 Link Purpose).

## Changes
### Shared Primitives
- **`src/lib/utils/cn.ts`**: Class-merging helper reusing installed `clsx` and `tailwind-merge`.
- **`src/components/IconButton.tsx`**:
  - Enforces `min-h-6 min-w-6` (24├ù24 CSS px, Technique C42).
  - Requires a `label: string` prop at TypeScript compile time and binds it to `aria-label` (Techniques ARIA6 / ARIA14).
  - Defaults `type="button"`, applies `aria-hidden="true"` to decorative SVG/icon children (while preserving text spans such as responsive labels), and provides visible `focus-visible:ring-2` styles.
- **`src/components/ActionLink.tsx`**:
  - Supports internal Next.js `<Link>` routes and external `<a>` anchors (defaulting `rel="noopener noreferrer"` when `target="_blank"`).
  - Enforces `min-h-6 min-w-6` on icon-only links and uses a TypeScript discriminated union requiring either `label` (bound to `aria-label`, Technique ARIA8) or `context` (appended in an `sr-only` span after visible link text, Techniques G91 / H30, preserving visible text for voice control).
  - Automatically applies `aria-hidden="true"` to icon children and provides `focus-visible:ring-2` styles.

### View Migrations
- **`src/components/theme-toggle.tsx`**: Migrated `ThemeSegmentedControl` (with `aria-pressed`, `gap-0.5`, `role="group"`, and Light/Dark/System labels) and `ThemeToggle` trigger to `IconButton`.
- **`src/app/page.tsx`**: Migrated scan row links (`Live Scan Console` and `Audit Report`) to `ActionLink` with domain-specific labels, and migrated the scan modal close button to `IconButton` (`Close scan modal`).
- **`src/app/github-scanner/page.tsx`**: Migrated clear search, copy file path (keyboard-revealed via `group-focus-within:opacity-100 focus-visible:opacity-100`), reveal secret (`aria-pressed`), copy snippet, audit report icon link, copy scan ID, detail modal close button, and repeated history `Live Console` / `Report` links to `IconButton` and `ActionLink`.
- **`src/app/scans/[scanId]/page.tsx`**: Migrated external target link, responsive `Refresh` button (retaining `aria-label="Refresh scan state"` when text hides below `sm`), terminal quick actions (copy, download, clear/restore), and discovered endpoint links to `IconButton` and `ActionLink`.
- **`src/app/reports/page.tsx`**: Migrated repeated `JSON` and `View Full Report` links to `ActionLink` with `sr-only` target/scan context.

### Tests
- Added `src/__tests__/components/IconButton.test.tsx`, `src/__tests__/components/ActionLink.test.tsx`, and `src/__tests__/components/accessibility-migrations.test.tsx` verifying target-size classes, accessible names, `aria-pressed`, keyboard focus reveal, contextual link names, and compile-time `@ts-expect-error` checks.

## Verification
- `npx tsc --noEmit` — passed with 0 errors.
- `npm test` — all 5 test suites (39 tests) passed.
- `npx eslint` on all new files — passed with 0 errors and 0 warnings.
- `npm run build` — compiled cleanly and generated all 12 static pages.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #14 — Index scan counts and cache target resolution in GET /api/secrets

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/14
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/index-scan-counts-cache-target-resolution-jm1-e0d3f937-7da6-49ec-aa36-98820e017241`
- **Created:** 2026-12-10T09:57:43Z
- **Updated:** 2026-12-10T10:05:07Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +810 / -37 across 4 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/8XdMM4d6EKXQ6DErKDAB6xU8eUgU; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Redundant / superseded** — Secrets caching/target resolution overlaps the performance work already shipped in cf75784.

<details>
<summary>Changed files</summary>

- `src/__tests__/app/api/secrets/route.test.ts` (+675 / -0)
- `src/__tests__/lib/utils/target-resolver.test.ts` (+54 / -0)
- `src/app/api/secrets/route.ts` (+68 / -35)
- `src/lib/utils/target-resolver.ts` (+13 / -2)

</details>

<details>
<summary>PR description</summary>

## Summary

Optimizes `GET /api/secrets` (polled every 5 seconds by `src/app/github-scanner/page.tsx`) and `resolveScanTarget` to eliminate quadratic scan-to-finding grouping, redundant per-request target resolution, and triple `parseGitTarget` regex parsing while preserving exact JSON response parity.

### Changes
1. **Reuse `gitInfo` inside `resolveScanTarget` (`src/lib/utils/target-resolver.ts`)**
   - Replaced the two `formatTargetDisplay` calls inside `resolveScanTarget` with direct formatting using `isPlaceholder(raw)` and the already-computed `gitInfo`, reducing `parseGitTarget` invocations from 3 to 1 per call.
   - Kept the exported `formatTargetDisplay` function unchanged for all other callers.
2. **Cache resolved targets per scan in `GET /api/secrets` (`src/app/api/secrets/route.ts`)**
   - Added a per-request memoization helper (`getResolvedScanTarget`) backed by a `Map` keyed by `scan.id` plus a single cached fallback for `null`/unmatched scans.
   - Passed the helper into `parseSecretFinding` and reused it across `gitScans` filtering, `uniqueRepoTargets`, and `scanHistory`.
3. **Pre-aggregate per-scan counts and metrics in `O(G + S)` (`src/app/api/secrets/route.ts`)**
   - Computed `scanStatsMap`, `verifiedActiveKeysCount`, `falsePositivesFilteredCount`, and `detectorBreakdown` in a single `O(S)` pass over `secretsInventory`.
   - Replaced the nested `O(G * S)` `secretsInventory.filter` calls in `scanHistory` with `O(1)` `scanStatsMap.get(scan.id)` lookups.
4. **Unit tests & scaling benchmark (`src/__tests__/lib/utils/target-resolver.test.ts`, `src/__tests__/app/api/secrets/route.test.ts`)**
   - Verified exact JSON response parity across git scans, zero-finding scans, web scans, placeholder targets, and findings with missing/unmatched `scan_id`.
   - Verified `resolveScanTarget` call counts (bounded to unique scans + 1 null fallback) and single-pass regex parsing in `resolveScanTarget`.
   - Added a 500-scan / 1,000-finding benchmark comparing baseline vs optimized latency.

## Verification
- `npm test -- --verbose`: **3 suites passed, 32 tests passed**
  - Benchmark (500 scans, 1,000 findings, 10-iteration warmed average including `NextResponse.json` serialization): **baseline = 30.02ms, optimized = 15.02ms (2.00x speedup)** with deep-equal response output and `<= 501` `resolveScanTarget` calls.
- `npx tsc --noEmit`: **Passed (0 errors)**
- `npx eslint src/__tests__/app/api/secrets/route.test.ts src/__tests__/lib/utils/target-resolver.test.ts`: **Passed (0 errors, 0 warnings)**

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #15 — perf(api): parallelize independent Supabase queries across core read routes

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/15
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/parallelize-api-supabase-queries-jm0-ee44c3f7-2694-436d-9b95-0b2e3ec92cae`
- **Created:** 2026-12-10T09:58:04Z
- **Updated:** 2026-12-13T09:21:38Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +1233 / -244 across 4 files
- **Commits:** 3
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/HZ45ByfR9LehJXXnQKLfxRXzUvdi; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs rebase/review** — Real performance fix: parallelize remaining API queries; overlaps #26 on report/scan routes.

<details>
<summary>Changed files</summary>

- `src/__tests__/app/api/parallel-queries.test.ts` (+978 / -0)
- `src/app/api/dashboard/route.ts` (+100 / -92)
- `src/app/api/reports/[scanId]/route.ts` (+81 / -79)
- `src/app/api/scans/[scanId]/route.ts` (+74 / -73)

</details>

<details>
<summary>PR description</summary>

## Summary

Parallelizes independent Supabase read queries across four core Sentinel API routes using `Promise.all`, reducing serial database round-trips from **21 to 4** (or 5 when the dashboard target fallback triggers) without modifying database schemas, frontend polling intervals, or response contracts.

### Changes
- **`src/app/api/reports/[scanId]/route.ts`** (8 → 1 round-trips): Executes all 8 read queries concurrently in a single `Promise.all`. Filters `confirmed_findings` directly by `scanId` via PostgREST inner join (`candidate_findings!inner (...)` + `.eq('candidate_findings.scan_id', scanId)`).
- **`src/app/api/scans/[scanId]/route.ts`** (6 → 1 round-trips): Executes all 6 read queries concurrently in a single `Promise.all` using the same `candidate_findings!inner` join filter, preserving non-fatal error logging and keeping the conditional `scans.started_at` update after the read wave.
- **`src/app/api/dashboard/route.ts`** (4 → 1 normal, 5 → 2 fallback): Executes `scans`, `discovered_technologies`, `candidate_findings`, and `confirmed_findings` concurrently, chaining the conditional `events` + `reports` fallback onto the `scans` promise so fallback reads overlap with the remaining top-level queries.
- **`src/app/api/secrets/route.ts`** (3 → 1 round-trips): Executes `scans`, `candidate_findings`, and `confirmed_findings` concurrently while preserving error-throwing semantics.
- **`src/__tests__/app/api/parallel-queries.test.ts`**: Adds 23 unit and concurrency/latency tests covering populated, empty, missing-scan (404), auth (401), error handling, `candidate_findings!inner` join assertions, and simulated per-query DB latency benchmarks.

## Benchmark Results (60ms simulated per-query DB latency)

| Route | Serial Round-Trips | Max Concurrent Queries | Latency (Before → After) |
| --- | --- | --- | --- |
| `GET /api/reports/[scanId]` | 8 → 1 | 1 → 8 | ~480ms → **64ms** |
| `GET /api/scans/[scanId]` | 6 → 1 | 1 → 6 | ~360ms → **64ms** |
| `GET /api/dashboard` (normal) | 4 → 1 | 1 → 4 | ~240ms → **63ms** |
| `GET /api/dashboard` (fallback) | 5 → 2 | 2 → 4+ | ~480ms → **126ms** |
| `GET /api/secrets` | 3 → 1 | 1 → 3 | ~180ms → **63ms** |

## Verification
- `npm test`: 3 test suites passed, 49 tests passed (26 existing + 23 new).
- `npx tsc --noEmit`: Passed with 0 errors.
- `npx eslint src/__tests__/app/api/parallel-queries.test.ts`: Passed with 0 errors/warnings.
- `npm run build`: Compiled, type-checked, and built all routes cleanly.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #16 — Add targeted secondary indexes on seven hot query columns

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/16
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/add-hot-query-secondary-indexes-jm1-9d86ad4f-d38f-48fc-b345-fedb46e6fbfd`
- **Created:** 2026-12-10T09:58:06Z
- **Updated:** 2026-12-10T10:05:45Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +573 / -29 across 4 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/DoXHh7HSYuwtw4m5ymtkgmuimXhq; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs approval (DB)** — Real performance fix: seven hot-query indexes; requires a Supabase migration.

<details>
<summary>Changed files</summary>

- `package-lock.json` (+46 / -29)
- `package.json` (+1 / -0)
- `src/__tests__/supabase/hot-query-indexes.test.ts` (+471 / -0)
- `supabase/migrations/20261210000000_add_hot_query_indexes.sql` (+55 / -0)

</details>

<details>
<summary>PR description</summary>

## Summary

Adds a forward-only, idempotent PostgreSQL migration creating seven targeted non-unique B-tree secondary indexes across the hot query columns used by scan detail, report detail, dashboard, secrets, scan creation, `AttackAgent`, and `ReportAgent` queries—along with an automated PostgreSQL schema verification test suite.

### Changes

- **`supabase/migrations/20261210000000_add_hot_query_indexes.sql`**:
  Creates seven idempotent (`CREATE INDEX IF NOT EXISTS`), non-unique B-tree indexes:
  1. `idx_discovered_urls_scan_id` on `discovered_urls (scan_id)`
  2. `idx_discovered_technologies_scan_id` on `discovered_technologies (scan_id)`
  3. `idx_confirmed_findings_candidate_finding_id` on `confirmed_findings (candidate_finding_id)`
  4. `idx_reports_scan_id` on `reports (scan_id)`
  5. `idx_scans_target_id` on `scans (target_id)`
  6. `idx_scans_started_at_desc` on `scans (started_at DESC)`
  7. `idx_targets_domain` on `targets (domain)` *(intentionally non-unique so duplicate domains / Git aliases remain valid)*
  - Documents zero-downtime `CREATE INDEX CONCURRENTLY IF NOT EXISTS` rollout guidance in the migration header for large existing production tables run outside transactional migration wrappers.
- **`src/__tests__/supabase/hot-query-indexes.test.ts`** (with `@electric-sql/pglite` devDependency):
  - Applies all migrations under `supabase/migrations/` onto a fresh embedded PostgreSQL database and verifies idempotent re-application.
  - Queries `pg_indexes` to assert all seven expected secondary indexes exist with exact non-unique B-tree definitions (and verifies `targets(domain)` permits duplicate values).
  - Programmatically drops each of the seven indexes one by one and asserts that schema verification fails whenever any index is missing.
  - Verifies via `EXPLAIN (FORMAT JSON)` on a seeded dataset that PostgreSQL uses index scans for all seven hot query patterns.

### Guardrails Preserved

- Historical migrations (`supabase/migrations/20260618000000_init_schema.sql`, `20260702000000_auth_trigger.sql`) are unmodified.
- Application code (`src/app/api/**`, `src/lib/agents/**`) and row-level security policies are unchanged, preserving exact functional and payload equivalence.

## Verification

### Before-and-After `EXPLAIN ANALYZE` Benchmarks

Seeded PostgreSQL dataset: 5,000 `targets`, 10,000 `scans`, 30,000 `discovered_urls`, 20,000 `discovered_technologies`, 20,000 `candidate_findings`, 20,000 `confirmed_findings`, and 10,000 `reports` (`ANALYZE` run before and after applying the migration):

| Hot Query Column | Before (Plan & Execution Time) | After (Plan & Execution Time) | Speedup |
| --- | --- | --- | --- |
| `discovered_urls(scan_id)` | `Seq Scan on discovered_urls` — `3.415 ms` | `Bitmap Index Scan on idx_discovered_urls_scan_id` — `0.054 ms` | **63x** |
| `discovered_technologies(scan_id)` | `Seq Scan on discovered_technologies` — `3.045 ms` | `Bitmap Index Scan on idx_discovered_technologies_scan_id` — `0.042 ms` | **72x** |
| `confirmed_findings(candidate_finding_id)` | `Seq Scan on confirmed_findings` — `3.236 ms` | `Bitmap Index Scan on idx_confirmed_findings_candidate_finding_id` — `0.061 ms` | **53x** |
| `reports(scan_id)` | `Seq Scan on reports` — `1.234 ms` | `Index Scan using idx_reports_scan_id` — `0.041 ms` | **30x** |
| `scans(target_id)` | `Seq Scan on scans` — `1.126 ms` | `Bitmap Index Scan on idx_scans_target_id` — `0.068 ms` | **16x** |
| `scans(started_at DESC)` | `Seq Scan + Sort` — `25.489 ms` | `Index Scan using idx_scans_started_at_desc` — `0.212 ms` | **120x** |
| `targets(domain)` | `Seq Scan on targets` — `0.253 ms` | `Index Scan using idx_targets_domain` — `0.034 ms` | **7.4x** |

### Test & Build Checks

- `npm test`: **3 suites passed, 29 tests passed** (26 existing unit tests + 3 PostgreSQL schema verification tests).
- `npx eslint src/__tests__/supabase/hot-query-indexes.test.ts`: **0 errors, 0 warnings**.
- `npm run build` (Next.js 16.2.9 Turbopack + TypeScript): **Passed**.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #17 — feat(a11y): build shared FormField, SearchInput, and AlertBanner primitives

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/17
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/a11y-form-search-alert-primitives-jm0-5d9992d9-2844-475f-b007-ccd74d04d5b3`
- **Created:** 2026-12-10T09:58:30Z
- **Updated:** 2026-12-13T09:22:51Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +993 / -226 across 15 files
- **Commits:** 2
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/DhiPqscZcYeFsHpxj5RMrAirsyaq; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs rebase/review** — Accessibility refactor: FormField/SearchInput/AlertBanner primitives.

<details>
<summary>Changed files</summary>

- `src/__tests__/app/a11y-forms-and-routes.test.tsx` (+262 / -0)
- `src/__tests__/components/ui/AlertBanner.test.tsx` (+35 / -0)
- `src/__tests__/components/ui/FormField.test.tsx` (+77 / -0)
- `src/__tests__/components/ui/SearchInput.test.tsx` (+56 / -0)
- `src/app/auth/update-password/page.tsx` (+60 / -25)
- `src/app/error.tsx` (+8 / -3)
- `src/app/github-scanner/page.tsx` (+35 / -27)
- `src/app/loading.tsx` (+9 / -3)
- `src/app/login/page.tsx` (+101 / -103)
- `src/app/page.tsx` (+34 / -27)
- `src/app/reports/page.tsx` (+11 / -4)
- `src/app/scans/[scanId]/page.tsx` (+38 / -34)
- `src/components/ui/AlertBanner.tsx` (+65 / -0)
- `src/components/ui/FormField.tsx` (+116 / -0)
- `src/components/ui/SearchInput.tsx` (+86 / -0)

</details>

<details>
<summary>PR description</summary>

## Summary

Introduces three lightweight, accessible UI primitives (`FormField`, `SearchInput`, and `AlertBanner`) and refactors eight Sentinel routes to resolve WCAG 2.2 Level A and AA form, search input, autocomplete, and live-region accessibility violations while preserving existing Tailwind CSS v4 styling and design tokens.

### Shared Primitives (`src/components/ui/`)
- **`FormField.tsx`**: Generates stable IDs via React `useId()`, pairs `<label htmlFor>` with `<input>` (SC 1.3.1, SC 3.3.2, H44), forwards `required`, `autoComplete`, `aria-invalid`, and `aria-describedby`, and merges `hint`, inline `error`, and external banner IDs cleanly into `aria-describedby`.
- **`SearchInput.tsx`**: Requires an explicit `label` prop rendered as a visually hidden `<label htmlFor>` (ARIA14 / H44) and renders a labeled clear button (`aria-label`) that clears the query and returns focus to the input.
- **`AlertBanner.tsx`**: Exposes `role="alert"` for error banners (SC 4.1.3, ARIA19) and `role="status"` for success, info, and loading status banners (ARIA22).

### Refactored Routes
- **`src/app/login/page.tsx`**: Replaced local `Field` and inline error/success divs with `FormField` and `AlertBanner`; added `noValidate`, `required`, field-level `aria-invalid`, and `aria-describedby` linking both the signup password hint and error banner.
- **`src/app/auth/update-password/page.tsx`**: Refactored to use `FormField` and `AlertBanner`; added `noValidate`, `required`, `autoComplete="new-password"` on both password inputs (SC 1.3.5, H98), `aria-invalid`, and `aria-describedby`.
- **`src/app/page.tsx`**: Refactored the New Scan modal input and error banner to use `FormField` (`<label htmlFor>` association) and `AlertBanner` (`role="alert"`).
- **`src/app/github-scanner/page.tsx`**: Wired `<label htmlFor>`, `aria-invalid`, and `aria-describedby` on the repository URL input, replaced the scan error banner with `AlertBanner`, and replaced the secrets search input with `SearchInput`.
- **`src/app/scans/[scanId]/page.tsx`**: Replaced all three placeholder-only search/filter inputs (logs, mapped endpoints, technologies) with `SearchInput` and replaced the cancel error banner with `AlertBanner`.
- **`src/app/reports/page.tsx`**: Added `role="status"` (with visually hidden status text) to the loading skeleton container and replaced the error container with `AlertBanner` (`role="alert"`).
- **`src/app/error.tsx`**: Rendered the error boundary card with `AlertBanner` (`role="alert"`).
- **`src/app/loading.tsx`**: Rendered the loading view with `AlertBanner` (`variant="status"`, `role="status"`, `aria-busy="true"`) without stealing focus.

### Screenshots
![Login page using FormField and AlertBanner](https://github.com/AryanSingh2k4/sentinel/blob/stitch/pr-assets/pr-assets/5d9992d9-2844-475f-b007-ccd74d04d5b3/login-page.png?raw=true)
![Update Password page using FormField and AlertBanner](https://github.com/AryanSingh2k4/sentinel/blob/stitch/pr-assets/pr-assets/5d9992d9-2844-475f-b007-ccd74d04d5b3/update-password-page.png?raw=true)

## Verification
- **Unit tests (`npm test`)**: 6 test suites, 43 tests passing (covering `FormField`, `SearchInput`, `AlertBanner`, `/login`, `/auth/update-password`, Dashboard New Scan modal, `/github-scanner`, `/reports`, `error.tsx`, and `loading.tsx`).
- **Typecheck & Production Build (`npx tsc --noEmit && npm run build`)**: Passed with zero errors.
- **Visual check**: Verified `/login` and `/auth/update-password` in headless Chrome to confirm Tailwind CSS v4 styling, layout spacing, and visual tokens remain intact.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #18 — Add shared focus-visible design tokens, utilities, and stable sidebar focus

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/18
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/shared-focus-visible-tokens-jm0-e3299dc2-900c-44b7-a414-d8db615fcf90`
- **Created:** 2026-12-10T09:58:56Z
- **Updated:** 2026-12-10T10:08:22Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +189 / -100 across 12 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/2uZqvcqrDoXNTaQcgoyy7NucKuSV; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs rebase/review** — Accessibility refactor: shared focus-visible tokens; overlaps #2.

<details>
<summary>Changed files</summary>

- `src/__tests__/components/Sidebar.test.tsx` (+51 / -0)
- `src/app/auth/update-password/page.tsx` (+3 / -3)
- `src/app/error.tsx` (+3 / -3)
- `src/app/github-scanner/page.tsx` (+25 / -25)
- `src/app/globals.css` (+40 / -0)
- `src/app/login/page.tsx` (+3 / -3)
- `src/app/page.tsx` (+10 / -10)
- `src/app/scans/[scanId]/page.tsx` (+4 / -4)
- `src/components/CommandPalette.tsx` (+2 / -2)
- `src/components/CustomDropdown.tsx` (+2 / -2)
- `src/components/Sidebar.tsx` (+39 / -41)
- `src/components/theme-toggle.tsx` (+7 / -7)

</details>

<details>
<summary>PR description</summary>

## Summary

Centralizes WCAG 2.2-compliant `:focus-visible` design tokens and Tailwind v4 utilities across Sentinel, eliminates `outline-none` / low-contrast translucent `ring-primary/*` focus styles, stabilizes keyboard focus on the desktop sidebar collapse toggle, and reveals hidden table copy actions on keyboard focus.

### Key Changes
- **Design tokens & utilities (`src/app/globals.css`)**:
  - Added semantic `--focus-ring` (`#c96442` light / `#d97757` dark) and `--focus-ring-offset` (`#faf9f6` light / `#141413` dark) tokens mapped in `@theme inline`, `:root`, and `.dark`.
  - Added a base `:focus-visible` rule in `@layer base` (2px solid `--focus-ring`, 2px offset).
  - Added Tailwind v4 `@utility focus-ring` and `@utility focus-ring-inset` implementing a two-color focus ring (Technique C40) with a transparent 2px `outline` fallback for Windows Forced Colors mode (`forced-colors: active`).
- **Sidebar focus stability (`src/components/Sidebar.tsx`)**:
  - Kept a single persistent `<button>` element across `collapsed` state changes so `document.activeElement` stays on the toggle button and `aria-label` updates between `"Collapse sidebar"` and `"Expand sidebar"`.
  - Revealed the collapsed `ChevronsRight` icon on `group-focus-visible:opacity-100` alongside hover, and applied `focus-ring-inset` to prevent clipping inside the `overflow-hidden` sidebar container.
- **GitHub Scanner keyboard copy visibility (`src/app/github-scanner/page.tsx`)**:
  - Updated the file-path copy icon to `opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100` so keyboard focus immediately reveals the icon with a compliant focus ring.
- **Shared controls & pages**:
  - Replaced all `outline-none`, `focus:outline-none`, `focus-visible:outline-none`, and translucent `ring-primary/*` classes across `theme-toggle.tsx`, `CommandPalette.tsx`, `CustomDropdown.tsx`, `login/page.tsx`, `error.tsx`, `auth/update-password/page.tsx`, `page.tsx`, `scans/[scanId]/page.tsx`, and `github-scanner/page.tsx`.
- **Unit tests (`src/__tests__/components/Sidebar.test.tsx`)**:
  - Added a React Testing Library test verifying that collapsing and expanding the desktop sidebar retains focus on the same button element and toggles its `aria-label`.

## Verification

- **Static audit**: `rg -n "outline-none|ring-primary/" src/` returned **0 matches**.
- **Unit tests**: `npm test` — 3 test suites passed (27/27 tests).
- **Typecheck & Build**: `npx tsc --noEmit` and `npm run build` passed cleanly.
- **Playwright Keyboard & Forced-Colors Audit**:
  - Verified `:focus-visible` ring and offset halo on `/login` (light, dark, and `forced-colors: active`) and `/auth/update-password`.

### Visual Verification

#### Light Mode (`/login` keyboard `:focus-visible`)
![Light mode focus ring on /login](https://github.com/AryanSingh2k4/sentinel/blob/stitch/pr-assets/pr-assets/e3299dc2-900c-44b7-a414-d8db615fcf90/focus-login-light.png?raw=true)

#### Dark Mode (`/login` keyboard `:focus-visible`)
![Dark mode focus ring on /login](https://github.com/AryanSingh2k4/sentinel/blob/stitch/pr-assets/pr-assets/e3299dc2-900c-44b7-a414-d8db615fcf90/focus-login-dark.png?raw=true)

#### Windows High Contrast (`forced-colors: active`)
![Forced colors mode focus outline on /login](https://github.com/AryanSingh2k4/sentinel/blob/stitch/pr-assets/pr-assets/e3299dc2-900c-44b7-a414-d8db615fcf90/focus-login-forced-colors.png?raw=true)

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #19 — Add shared toast timer pause, live announcer hook, and motion controls

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/19
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/a11y-toast-pause-announcer-motion-jm0-316e87b6-067a-4bc2-8a83-0600d2051d27`
- **Created:** 2026-12-10T09:59:09Z
- **Updated:** 2026-12-10T10:09:05Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +1077 / -175 across 13 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/6HrNzGRznM61C1EZBg2yE2Zv7U2r; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs rebase/review** — Accessibility refactor: toast pause/live announcer/motion controls; overlaps #3/#21.

<details>
<summary>Changed files</summary>

- `src/__tests__/app/scan-and-report-a11y.test.tsx` (+187 / -0)
- `src/__tests__/components/LiveAnnouncer.test.tsx` (+68 / -0)
- `src/__tests__/components/LoginScene.test.tsx` (+42 / -0)
- `src/__tests__/components/MonacoDiffViewer.test.tsx` (+54 / -0)
- `src/__tests__/components/Toast.test.tsx` (+180 / -0)
- `src/app/globals.css` (+21 / -3)
- `src/app/layout.tsx` (+4 / -1)
- `src/app/reports/[scanId]/page.tsx` (+12 / -5)
- `src/app/scans/[scanId]/page.tsx` (+88 / -7)
- `src/components/LiveAnnouncer.tsx` (+108 / -0)
- `src/components/LoginScene.tsx` (+170 / -134)
- `src/components/MonacoDiffViewer.tsx` (+11 / -3)
- `src/components/Toast.tsx` (+132 / -22)

</details>

<details>
<summary>PR description</summary>

## Summary

Implements shared accessibility primitives and motion controls across Sentinel without adding new dependencies, addressing WCAG 2.2 SC 2.2.1 (Timing Adjustable), SC 2.2.2 (Pause, Stop, Hide), SC 4.1.3 (Status Messages), and SC 1.1.1 (Non-text Content):

- **Pauseable Toast Timers & Split Live Regions (`src/components/Toast.tsx`)**
  - Preserves the existing `useToast()` signature.
  - Tracks remaining auto-dismiss duration per toast and pauses/resumes on pointer hover (`onMouseEnter`/`onMouseLeave`) and keyboard focus (`onFocus`/`onBlur`).
  - Keeps `error` toasts persistent until dismissed via the close button or pressing `Escape`.
  - Splits toast rendering into two always-mounted live regions: `aria-live="assertive"` (`role="alert"`) for `error` toasts and `aria-live="polite"` (`role="status"`) for `info`/`success` toasts.
- **Root-Level Live Announcer (`src/components/LiveAnnouncer.tsx`, `src/app/layout.tsx`)**
  - Adds `LiveAnnouncerProvider` and `useAnnounce()` mounted in `RootLayout` so all routes (including `/login` and `/auth/*`) are covered.
  - Mounts empty visually hidden `role="status"` (`aria-live="polite"`) and `role="alert"` (`aria-live="assertive"`) regions on initial render and clears/re-populates identical consecutive messages for reliable screen-reader re-announcement.
- **Live Scan & Report Announcements + Throttled Log Stream (`src/app/scans/[scanId]/page.tsx`, `src/components/MonacoDiffViewer.tsx`, `src/app/reports/[scanId]/page.tsx`)**
  - Announces pipeline phase transitions politely when scan status changes.
  - Announces clipboard copy completion politely without moving keyboard focus for console logs, Monaco diff patches, and cURL PoCs.
  - Adds `role="log"`, `aria-live="polite"`, and `aria-relevant="additions"` to the scan terminal stream with 500ms leading+trailing event throttling.
- **Login Scene Accessibility & Global Reduced Motion (`src/components/LoginScene.tsx`, `src/app/globals.css`)**
  - Wraps the decorative SVG, `SentinelMark`, and four mock telemetry cards in an `aria-hidden="true"` presentation container.
  - Adds a visible, keyboard-accessible **Pause/Play animations** button outside `aria-hidden` with `aria-pressed` that toggles `animation-play-state: paused` on all scene animations.
  - Expands `@media (prefers-reduced-motion: reduce)` globally per WCAG Technique C39 to reset `animation-duration`, `animation-iteration-count`, `transition-duration`, and `scroll-behavior`, stopping custom, Tailwind (`animate-pulse`, `animate-ping`, `animate-spin`), and `tw-animate-css` (`.animate-in`) animations.

## Screenshot

![Login page with keyboard-accessible Pause animations toggle below decorative scene](https://github.com/AryanSingh2k4/sentinel/blob/stitch/pr-assets/pr-assets/316e87b6-067a-4bc2-8a83-0600d2051d27/login-scene-a11y.png?raw=true)

## Verification

- `npm test`: **7 test suites passed, 37/37 tests passed** (added `Toast.test.tsx`, `LiveAnnouncer.test.tsx`, `LoginScene.test.tsx`, `MonacoDiffViewer.test.tsx`, and `scan-and-report-a11y.test.tsx`).
- `npx tsc --noEmit`: Passed with 0 errors.
- `npx eslint` on all created/modified components and test files: Passed with 0 errors and 0 warnings.
- `npm run build`: Next.js production build succeeded cleanly.
- Visual verification of `/login` at 1440├ù900 in headless Chrome confirmed clean placement of the Pause/Play animations button with no overlap or clipping.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #20 — Adopt shared @base-ui/react Dialog and AlertDialog primitives across overlays

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/20
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/adopt-base-ui-dialog-primitives-jm0-b73bb8d4-7f73-4344-a4a7-55869a821858`
- **Created:** 2026-12-10T09:59:13Z
- **Updated:** 2026-12-10T10:09:45Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +1303 / -501 across 9 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/8BtzbsdbgQ8W8RsLwNH64pBnnGG6; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs rebase/review** — Accessibility refactor: base-ui Dialog/AlertDialog; overlaps #28.

<details>
<summary>Changed files</summary>

- `src/__tests__/components/dialogs-accessibility.test.tsx` (+454 / -0)
- `src/app/github-scanner/page.tsx` (+200 / -170)
- `src/app/page.tsx` (+163 / -137)
- `src/app/scans/[scanId]/page.tsx` (+91 / -57)
- `src/components/CommandPalette.tsx` (+122 / -85)
- `src/components/Sidebar.tsx` (+38 / -52)
- `src/components/ui/alert-dialog.tsx` (+119 / -0)
- `src/components/ui/dialog.tsx` (+110 / -0)
- `src/lib/utils/index.ts` (+6 / -0)

</details>

<details>
<summary>PR description</summary>

## Summary
Adopts shared `@base-ui/react` `Dialog` and `AlertDialog` primitives across all five modal/drawer overlays in Sentinel to resolve WCAG 2.2 accessibility defects (SC 2.1.1 Keyboard, SC 2.4.3 Focus Order, SC 2.4.11 Focus Not Obscured, and SC 4.1.2 Name, Role, Value) while preserving existing visual design and `ToastProvider` (`z-[100]`) layering.

## Changes
- **Shared primitives & utility**:
  - Added `src/lib/utils/index.ts` exporting `cn` (`clsx` + `tailwind-merge`) for `@/lib/utils` per `components.json`.
  - Added `src/components/ui/dialog.tsx` wrapping `@base-ui/react/dialog` (`Dialog`, `DialogTrigger`, `DialogPortal`, `DialogBackdrop`, `DialogViewport`, `DialogPopup`, `DialogTitle`, `DialogDescription`, `DialogClose`) with `aria-modal="true"` by default and `z-50`.
  - Added `src/components/ui/alert-dialog.tsx` wrapping `@base-ui/react/alert-dialog` (`AlertDialog`, `AlertDialogTrigger`, `AlertDialogPortal`, `AlertDialogBackdrop`, `AlertDialogViewport`, `AlertDialogPopup`, `AlertDialogTitle`, `AlertDialogDescription`, `AlertDialogClose`) with `aria-modal="true"` by default and `z-50`.
- **Migrated overlays**:
  - `src/components/Sidebar.tsx`: Migrated mobile navigation drawer to `Dialog` so closed links are unmounted from the DOM and absent from the Tab order, with `DialogTitle`, focus trapping, `Escape` dismissal, and focus restoration to the menu trigger.
  - `src/components/CommandPalette.tsx`: Migrated to `Dialog` (`z-[90]`, below `ToastProvider`'s `z-[100]`) with `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, `role="listbox"`, and `role="option"`. Scoped `ArrowDown`/`ArrowUp`/`Enter` handling to the combobox input so pressing `Enter` on a focused button activates that button.
  - `src/app/page.tsx`: Migrated the New Scan modal to `Dialog` (`z-50`) with `DialogTitle`, `DialogDescription`, `aria-label="Close modal"` on the close button, `initialFocus` on the target input, and `finalFocus` returning to the trigger button.
  - `src/app/github-scanner/page.tsx`: Migrated the Secret Detail modal to `Dialog` (`z-50`) with `DialogTitle`, `Escape` dismissal, focus trapping, and focus restoration to the invoking row's `Inspect` button.
  - `src/app/scans/[scanId]/page.tsx`: Migrated the Cancel Scan modal to `AlertDialog` (`z-50`) with `role="alertdialog"`, `aria-modal="true"`, `AlertDialogTitle`, `AlertDialogDescription`, initial focus on the safe `Continue Scan` button, focus restoration on close, and a guard preventing `Escape`/backdrop dismissal while `cancelling` is `true`.
- **Tests**:
  - Added `src/__tests__/components/dialogs-accessibility.test.tsx` verifying ARIA roles, `aria-modal="true"`, accessible names, close button labels, combobox/listbox semantics, input-scoped `Enter`, focus trapping, `Escape` dismissal, `cancelling` guard, and focus restoration across all five overlays.

## Verification
- `npm test`: 3 test suites passed, 31 tests passed.
- `npx tsc --noEmit`: 0 errors.
- `npm run build` (with placeholder Supabase env vars): Compiled and generated all 12 static pages cleanly.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #21 — feat(a11y): shared shell landmarks, skip link, breadcrumbs, and semantic tables

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/21
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/a11y-landmarks-skip-link-semantic-tables-jm1-bd8de78a-8ad6-46b7-a0c2-0dc6351e2b69`
- **Created:** 2026-12-10T09:59:27Z
- **Updated:** 2026-12-13T09:19:50Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +793 / -154 across 17 files
- **Commits:** 2
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/FndyRdw8dnW9u1GnVh6ZrR4RC2Tb; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs rebase/review** — Accessibility refactor: shell landmarks/skip link/semantic tables; overlaps the UI stack.

<details>
<summary>Changed files</summary>

- `src/__tests__/accessibility/landmarks-and-tables.test.tsx` (+477 / -0)
- `src/app/auth/update-password/page.tsx` (+3 / -2)
- `src/app/error.tsx` (+2 / -2)
- `src/app/github-scanner/page.tsx` (+42 / -43)
- `src/app/layout.tsx` (+2 / -0)
- `src/app/loading.tsx` (+2 / -2)
- `src/app/login/page.tsx` (+7 / -6)
- `src/app/page.tsx` (+65 / -68)
- `src/app/reports/[scanId]/page.tsx` (+17 / -15)
- `src/app/reports/page.tsx` (+2 / -2)
- `src/app/scans/[scanId]/page.tsx` (+11 / -13)
- `src/components/AppShell.tsx` (+3 / -1)
- `src/components/BreadcrumbNav.tsx` (+71 / -0)
- `src/components/SemanticTable.tsx` (+59 / -0)
- `src/components/Sidebar.tsx` (+2 / -0)
- `src/components/SkipLink.tsx` (+10 / -0)
- `src/components/StandaloneMain.tsx` (+18 / -0)

</details>

<details>
<summary>PR description</summary>

## Summary

Centralizes Sentinel's landmark structure, keyboard bypass mechanism, breadcrumb navigation, heading hierarchy, and semantic data table primitives to meet **WCAG 2.2 SC 2.4.1 (Bypass Blocks)**, **SC 1.3.1 (Info and Relationships)**, and **SC 1.4.10 (Reflow)** without altering existing visual design or theme tokens.

### What Changed

- **Skip Link (`src/components/SkipLink.tsx`, `src/app/layout.tsx`)**
  - Added a shared `SkipLink` component (`sr-only` until focused, high-contrast fixed pill on focus) as the first focusable element inside `RootLayout`, routing to `#main-content` (WCAG G1).
- **Centralized `<main>` Landmarks & Sidebar Drawer (`src/components/AppShell.tsx`, `src/components/StandaloneMain.tsx`, `src/components/Sidebar.tsx`)**
  - Replaced the content wrapper `<div>` in `AppShell` with `<main id="main-content" tabIndex={-1}>` (WCAG ARIA11, H101).
  - Added `StandaloneMain` for authentication routes outside `AppShell` (`/login`, `/auth/update-password`).
  - Removed duplicate inner `<main>` elements from `src/app/page.tsx`, `src/app/github-scanner/page.tsx`, `src/app/reports/page.tsx`, `src/app/reports/[scanId]/page.tsx`, and `src/app/error.tsx` so every route (including loading, error, and not-found states) exposes exactly one top-level `<main id="main-content">` landmark with zero nested `<main>` elements.
  - Marked the closed mobile drawer `<aside id="app-sidebar">` in `Sidebar.tsx` with `aria-hidden={!mobileOpen}` and `inert={!mobileOpen}` so assistive technology and keyboard users only encounter one active navigation sidebar.
- **Heading Hierarchy Repairs (WCAG H42, G141)**
  - `src/app/login/page.tsx`: Changed the `hidden lg:flex` marketing headline to `<p>` and promoted the always-visible form heading to `<h1>` so viewports below 1024px always render a visible `<h1>`.
  - `src/app/page.tsx`: Changed metric card and table section headings from `<h3>` to `<h2>` while preserving visual classes.
  - `src/app/github-scanner/page.tsx`: Changed tab empty-state headings from `<h3>` to `<h2>` and aligned modal headings (`<h2>` / `<h3>`).
  - `src/app/scans/[scanId]/page.tsx`, `src/app/reports/[scanId]/page.tsx`, `src/app/loading.tsx`: Promoted loading and error state headings to `<h1>`.
- **Semantic Breadcrumb Navigation (`src/components/BreadcrumbNav.tsx`, `src/app/scans/[scanId]/page.tsx`)**
  - Created a reusable `BreadcrumbNav` component using `<nav aria-label="Breadcrumb"><ol>` with `aria-current="page"` on the current item (WCAG H97) and replaced the plain `<div>` breadcrumb in the scan console.
- **Semantic Data Tables (`src/components/SemanticTable.tsx`)**
  - Created a thin, composable `SemanticTable` primitive requiring `caption` (default `sr-only`), rendering `<th scope="col">` on every column header (WCAG H39, H63), and wrapping tables in a keyboard-focusable horizontal scroll container (`role="region"`, `aria-label`, `tabIndex={0}`, `overflow-x-auto`) (WCAG G225, F102).
  - Migrated all seven data tables across `src/app/page.tsx` (4 tables), `src/app/github-scanner/page.tsx` (2 tables), and `src/app/reports/[scanId]/page.tsx` (Triaged False Positives table).
- **Automated Tests (`src/__tests__/accessibility/landmarks-and-tables.test.tsx`)**
  - Added Jest + React Testing Library tests covering `SkipLink`, `StandaloneMain`, `AppShell`, `Sidebar` drawer `aria-hidden`/`inert`, `BreadcrumbNav`, `SemanticTable`, and all routes/states.

## Verification

- `npx tsc --noEmit`: Passed with 0 errors.
- `npm test`: All 3 test suites / 39 tests passed.
- `npm run build`: Next.js production build succeeded cleanly.
- Headless Chromium audit across `/`, `/login`, `/auth/update-password`, `/github-scanner`, `/reports`, `/scans/[scanId]`, `/reports/[scanId]`, and 404 at both `1280px` and `375px`:
  - First `Tab` reveals `"Skip to main content"` and `Enter` moves focus to `#main-content`.
  - Exactly 1 `<main id="main-content">` landmark with 0 nested `<main>`.
  - Visible `<h1>` on every route at both `375px` and `1280px` with zero skipped heading levels.
  - Triaged False Positives table at `320px` scrolls horizontally inside its focusable region (`tabIndex="0"`, `scrollWidth: 560`, `clientWidth: 270`) without clipping.

### Screenshots

**Dashboard with Skip Link focused (1280px):**
![Dashboard Skip Link focused](https://github.com/AryanSingh2k4/sentinel/blob/stitch/pr-assets/pr-assets/bd8de78a-8ad6-46b7-a0c2-0dc6351e2b69/a11y-dashboard-skiplink.png?raw=true)

**Mobile Login with visible `<h1>` (375px):**
![Mobile Login visible h1](https://github.com/AryanSingh2k4/sentinel/blob/stitch/pr-assets/pr-assets/bd8de78a-8ad6-46b7-a0c2-0dc6351e2b69/a11y-login-mobile-375.png?raw=true)

**Scan Console with semantic `BreadcrumbNav` (1280px):**
![Scan Console BreadcrumbNav](https://github.com/AryanSingh2k4/sentinel/blob/stitch/pr-assets/pr-assets/bd8de78a-8ad6-46b7-a0c2-0dc6351e2b69/a11y-scan-breadcrumb.png?raw=true)

**Report Triaged False Positives table scrollable at 320px:**
![Report table scrollable at 320px](https://github.com/AryanSingh2k4/sentinel/blob/stitch/pr-assets/pr-assets/bd8de78a-8ad6-46b7-a0c2-0dc6351e2b69/a11y-report-table-320.png?raw=true)

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #22 — Bound dashboard queries, trim unused fields, and add server counts

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/22
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/bound-dashboard-queries-and-counts-jm1-0f1834e9-a181-42ff-8b0d-ee6142236091`
- **Created:** 2026-12-10T09:59:32Z
- **Updated:** 2026-12-13T09:21:01Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +876 / -108 across 5 files
- **Commits:** 2
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/DU34hMvArpnoh7WuxoThjt98t2Bt; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Skip / rework** — Dashboard bounds work; current main already uses /api/dashboard/summary. This PR would switch back to /api/dashboard.

<details>
<summary>Changed files</summary>

- `src/app/__tests__/page.test.tsx` (+138 / -0)
- `src/app/api/dashboard/__tests__/route.test.ts` (+439 / -0)
- `src/app/api/dashboard/route.ts` (+147 / -49)
- `src/app/page.tsx` (+112 / -59)
- `src/lib/dashboard/constants.ts` (+40 / -0)

</details>

<details>
<summary>PR description</summary>

## Summary

Bounds all Supabase queries in `GET /api/dashboard`, trims unused fields and truncates large `reasoning` dumps, and moves KPI/table counts to concurrent PostgREST `head: true` count queries so the Sentinel Security Overview stays fast as scan and finding history grows.

### Changes

- **Query bounds & constants (`src/lib/dashboard/constants.ts`, `src/app/api/dashboard/route.ts`)**:
  - Added explicit `.limit()` caps to `scans` (50), `discovered_technologies` (5 by default, 100 when `?includeAllTech=true`), `candidate_findings` (50), `confirmed_findings` (50), and fallback `events` (capped to missing-target scans from the bounded scan list, up to 200 rows) and `reports` (up to 50 rows).
  - Removed unused `reasoning` from the `confirmed_findings` join so it selects only `candidate_findings ( title )`.
  - Removed unused `confidence` from `candidate_findings` and truncated `reasoning` previews to 200 characters before JSON serialization.
  - Added concurrent PostgREST `head: true` (`count: 'exact'`) count queries for exact KPI counts (`activeScanCount`, `criticalConfirmedCount`, `pendingReviewCount`, `verifiedCount`) and table totals (`scansTotal`, `technologiesTotal`, `findingsTotal`, `confirmedFindingsTotal`), preserving the existing domain predicates and production auth guard.
  - Kept the JSON response backward-compatible (`scans`, `technologies`, `findings`, `confirmedFindings` alongside `metrics` and `totals`).
- **Dashboard UI (`src/app/page.tsx`)**:
  - Updated KPI cards and table header totals to display server-provided `metrics` and `totals` (with local fallback when absent).
  - Passed `?includeAllTech=true` when "Show All" is expanded (persisted across the 3-second polling interval and Realtime updates via a ref, with request sequence guarding) and returned to the 5-row default on "Show Less".
  - Preserved the existing Security Overview layout, card labels, table columns, polling interval, Realtime subscription, and error handling.
- **Regression tests (`src/app/api/dashboard/__tests__/route.test.ts`, `src/app/__tests__/page.test.tsx`)**:
  - Enforces that every Supabase query uses `.limit()` or `head: true`, unused fields are omitted, `reasoning` is truncated, `includeAllTech=true` adjusts the technology limit, fallback queries stay bounded, exact KPI/table counts are returned, and "Show All" / "Show Less" behaves as expected in the UI.

## Verification

- `npm test -- --watchAll=false`: **4 test suites passed, 35 tests passed**
- `npx tsc --noEmit`: **0 errors**
- `npm run build`: **succeeded**
- **Seeded dataset benchmark** (500 scans, 200 technologies, 1,000 candidate findings with 2,039-char `reasoning` dumps, 400 confirmed findings):
  - **Before**: `3,561,765` bytes (`3,478.29 KB`), p50 `30.46 ms`, p95 `35.39 ms`
  - **After (default)**: `47,999` bytes (`46.87 KB`, **98.65% reduction**), p50 `5.58 ms`, p95 `6.27 ms`
  - **After (`?includeAllTech=true`)**: `56,544` bytes (`55.22 KB`), p50 `5.57 ms`, p95 `5.84 ms`

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #23 — feat: add shared useLivePolling hook with debounced Realtime and visibility gating

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/23
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/shared-live-polling-hook-debounced-realtime-jm1-56d40de9-9b76-49aa-ac0c-679a783d4840`
- **Created:** 2026-12-10T09:59:41Z
- **Updated:** 2026-12-13T09:22:15Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +1281 / -131 across 6 files
- **Commits:** 3
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/GReq8Jsx1Gx94RciTXZveTQCzEAt; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs rebase/rework** — Useful shared polling hook, but it resets polling to 3s/2s/5s; current main uses 10s/5s/15s.

<details>
<summary>Changed files</summary>

- `src/__tests__/app/live-polling-pages.test.tsx` (+442 / -0)
- `src/__tests__/lib/hooks/useLivePolling.test.ts` (+308 / -0)
- `src/app/github-scanner/page.tsx` (+28 / -18)
- `src/app/page.tsx` (+45 / -48)
- `src/app/scans/[scanId]/page.tsx` (+123 / -65)
- `src/lib/hooks/useLivePolling.ts` (+335 / -0)

</details>

<details>
<summary>PR description</summary>

## Summary

Introduces a shared `useLivePolling` client hook (`src/lib/hooks/useLivePolling.ts`) and migrates all three live monitoring pages (`/scans/[scanId]`, `/`, and `/github-scanner`) to eliminate overlapping multi-table requests, Realtime refetch storms, and idle/background-tab polling.

### Key Changes
- **Shared hook (`src/lib/hooks/useLivePolling.ts`)**:
  - **Single-flight deduplication + trailing dirty flag**: ensures 0 concurrent overlapping fetches while queuing at most 1 trailing refresh if a trigger fires mid-flight (with an awaitable `refresh()` promise for explicit user actions such as `handleCancelScan`).
  - **`AbortController` cancellation**: cancels in-flight requests on unmount or `resetKey` (`scanId`) change so stale responses never overwrite state.
  - **Tab visibility gating (`visibilitychange`)**: pauses periodic polling and skips debounced Realtime triggers while `document.hidden === true`, and triggers 1 catch-up fetch when the tab becomes visible again.
  - **Domain `isActive` gating**: stops periodic timers completely when scans are terminal or idle.
  - **Shared 500ms trailing debounce (`triggerDebounced`)**: collapses rapid Supabase Realtime `postgres_changes` bursts into bounded updates.
  - **Realtime status-aware fallback polling (`handleRealtimeStatus`)**: keeps fallback intervals paused while channels report `SUBSCRIBED` and resumes fallback polling automatically on `CHANNEL_ERROR`, `TIMED_OUT`, or `CLOSED` while scans are active.
- **Scan Console (`src/app/scans/[scanId]/page.tsx`)**:
  - Wired `fetchScanData` into `useLivePolling` (`intervalMs: 2000`, `resetKey: scanId`, `debounceMs: 500`, `realtimeManaged: true`).
  - Routed all 5 `postgres_changes` listeners (`events`, `scans`, `discovered_urls`, `discovered_technologies`, `candidate_findings`) through `triggerDebouncedScanRefresh()` and `.subscribe((status) => handleRealtimeStatus(status))`.
  - Preserved the 3-attempt initial HTTP 404 retry (now abort-aware), manual Refresh, Retry Connection, and `handleCancelScan`.
- **Dashboard (`src/app/page.tsx`)**:
  - Wired `fetchDashboardData` into `useLivePolling` (`intervalMs: 3000`, `isActive: activeScanCount > 0`, `debounceMs: 500`, `realtimeManaged: true`) and updated `dashboard_realtime` to use `triggerDebouncedDashboardRefresh()` and `handleRealtimeStatus`.
- **GitHub Scanner (`src/app/github-scanner/page.tsx`)**:
  - Wired `fetchData` into `useLivePolling` (`intervalMs: 5000`, `isActive: hasActiveScans`, `realtimeManaged: false`) so idle and hidden tabs emit 0 periodic requests and catch up on return.
- **Fake-Timer Tests**:
  - Added `src/__tests__/lib/hooks/useLivePolling.test.ts` and `src/__tests__/app/live-polling-pages.test.tsx`.

## Verification
- `npm test`: 4/4 test suites passed (36/36 tests), including Jest fake-timer tests covering single-flight deduplication, 20-event Realtime burst coalescing, idle/hidden tab zero-request behavior, Realtime disconnect fallback & reconnect pause, 3-attempt 404 retry, manual refresh, and unmount/key-change abort cleanup.
- `npx tsc --noEmit`: Passed with 0 errors.
- `npx eslint` on new files: Passed with 0 errors and 0 warnings.
- `npm run build`: Next.js production build succeeded cleanly.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #24 — Enforce shared URL and IP validation across scan intake and workers

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/24
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/enforce-url-ip-validation-jm1-39970d93-d212-4126-9cc1-f099cf0e73c4`
- **Created:** 2026-12-10T10:00:46Z
- **Updated:** 2026-12-10T10:12:29Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +1498 / -70 across 14 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/Dg6RZmEQnYsfcc5QFjSa8KmPdTb2; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs approval (worker)** — Real security fix: shared URL/IP validation and SSRF protection; verify allowlists for localhost/tunnels.

<details>
<summary>Changed files</summary>

- `src/__tests__/app/api/scans/route.test.ts` (+113 / -0)
- `src/__tests__/lib/agents/attack-ssrf.test.ts` (+149 / -0)
- `src/__tests__/lib/security/url-validator.test.ts` (+277 / -0)
- `src/__tests__/lib/tools/tool-validation.test.ts` (+73 / -0)
- `src/app/api/scans/route.ts` (+33 / -4)
- `src/lib/agents/attack.ts` (+98 / -23)
- `src/lib/agents/recon.ts` (+25 / -5)
- `src/lib/agents/secret.ts` (+16 / -7)
- `src/lib/security/url-validator.ts` (+585 / -0)
- `src/lib/tools/httpx.ts` (+24 / -2)
- `src/lib/tools/katana.ts` (+16 / -1)
- `src/lib/tools/nuclei.ts` (+11 / -1)
- `src/lib/tools/sast.ts` (+52 / -17)
- `src/lib/tools/trufflehog.ts` (+26 / -10)

</details>

<details>
<summary>PR description</summary>

## Summary

Enforces centralized URL scheme, DNS resolution, and private/reserved IP validation across scan intake (`POST /api/scans`), worker agents (`AttackAgent`, `ReconAgent`, `SecretAgent`), and CLI tool wrappers to prevent Server-Side Request Forgery (CWE-918) while preserving public web and Git scanning.

## Key Changes

- **Shared URL & IP Validator (`src/lib/security/url-validator.ts`)**:
  - Restricts schemes to `http:` / `https:` (and `https:`-only for Git operations).
  - Resolves all DNS A and AAAA records via `dns.promises.lookup(..., { all: true })` and fails closed on DNS errors, empty records, or any disallowed resolved IP.
  - Rejects loopback (`127.0.0.0/8`, `::1`), RFC1918 private (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), link-local (`169.254.0.0/16`, `fe80::/10`), CGNAT (`100.64.0.0/10`), unique-local IPv6 (`fc00::/7`), unspecified (`0.0.0.0/8`, `::`), multicast/reserved ranges, and IPv4-mapped IPv6 equivalents (`::ffff:0:0/96`).
  - Adds `safeFetch()` with `redirect: 'manual'` that re-validates every `Location` hop (max 3 hops).
  - Supports explicit opt-in allowlists (`ALLOW_PRIVATE_SCAN_TARGETS=true` and `ALLOWED_SCAN_CIDRS`), disabled by default.
- **API Intake (`src/app/api/scans/route.ts`)**:
  - Validates targets before any Supabase `targets`/`scans` inserts or BullMQ job enqueuing, returning HTTP 400 with a generic, non-leaking error message.
- **Worker Agents (`src/lib/agents/attack.ts`, `recon.ts`, `secret.ts`)**:
  - Replaces raw `fetch()` calls in `AttackAgent.auditFrontendSecrets` with `safeFetch()`.
  - Validates all targets, discovered assets, crawled URLs, and extracted `<script src>` URLs, logging `URL_BLOCKED` events when disallowed URLs are skipped.
- **CLI Tool Wrappers (`src/lib/tools/katana.ts`, `httpx.ts`, `nuclei.ts`, `sast.ts`, `trufflehog.ts`)**:
  - Validates all targets before spawning subprocesses.
  - Passes `-deny` private CIDR rules to `httpx`, `-cos` private-target out-of-scope regex to `katana`, and disables non-HTTP Git protocols (`-c protocol.file.allow=never`, `-c protocol.ext.allow=never`, `GIT_ALLOW_PROTOCOL=https`) for `git clone` and `trufflehog`.

## Verification

- `npm test`: **6/6 suites, 108/108 tests passed** (including new tests for `url-validator`, `POST /api/scans`, CLI tool wrappers, and `AttackAgent` direct + second-order `<script src>` SSRF).
- `npx tsc --noEmit`: Passed with 0 errors.
- `npm run build`: Production build compiled and succeeded.
- Local SSRF regression proof script against `AttackAgent` with loopback canary server: exited `0` (`SECURE`) with `canaryHits.length === 0`.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #25 — fix(auth): validate callback redirect path and trusted origin

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/25
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/validate-auth-callback-redirect-jm0-eaadb31b-a51c-4752-b8dc-056bde682dd0`
- **Created:** 2026-12-10T10:01:36Z
- **Updated:** 2026-12-10T10:13:09Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +366 / -20 across 4 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/BE5ysrHcCH7jRwC2TmGUrb1ZERef; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Ready to revisit** — Real security fix: auth callback redirect path/origin validation.

<details>
<summary>Changed files</summary>

- `README.md` (+6 / -0)
- `src/__tests__/app/auth/callback/route.test.ts` (+214 / -0)
- `src/app/auth/callback/route.ts` (+18 / -20)
- `src/lib/auth/redirect.ts` (+128 / -0)

</details>

<details>
<summary>PR description</summary>

## Summary

Fixes open redirect vulnerabilities in `GET /auth/callback` (`src/app/auth/callback/route.ts`) where the raw `next` query parameter and unvalidated `x-forwarded-host` header were interpolated directly into `NextResponse.redirect(...)`.

### Changes
- **Redirect validation helpers (`src/lib/auth/redirect.ts`)**:
  - `sanitizeRedirectPath`: Only permits relative paths starting with a single `/` (rejecting `//`, `/\`, backslashes, and control characters) that resolve to `trustedOrigin` via `new URL(candidate, trustedOrigin)`, falling back to `/` on any mismatch or parse error.
  - `resolveTrustedOrigin`: Derives the redirect origin from `NEXT_PUBLIC_APP_URL` when configured, or allows `x-forwarded-host` only if it matches an entry in `ALLOWED_REDIRECT_HOSTS`; otherwise falls back to `requestUrl.origin` and ignores untrusted `x-forwarded-host` headers.
  - `buildSafeRedirectUrl`: Combines origin resolution and path sanitization to build a safe `URL`.
- **Auth callback route (`src/app/auth/callback/route.ts`)**:
  - Replaced raw `next` and `x-forwarded-host` string interpolation with `resolveTrustedOrigin` and `buildSafeRedirectUrl`.
  - Anchored `/login?error=OAuthFailed` fallback redirects to `trustedOrigin`.
- **Regression tests (`src/__tests__/app/auth/callback/route.test.ts`)**:
  - Added Jest tests covering valid relative paths (`/`, `/auth/update-password`, paths with query params), hostile `next` inputs (`@example.invalid`, `//example.invalid`, `/\example.invalid`, `https://example.invalid`, `javascript:alert(1)`, control characters, backslashes), spoofed `X-Forwarded-Host`, `NEXT_PUBLIC_APP_URL`, `ALLOWED_REDIRECT_HOSTS`, and auth failure fallbacks.
- **Documentation (`README.md`)**:
  - Documented optional `NEXT_PUBLIC_APP_URL` and `ALLOWED_REDIRECT_HOSTS` environment variables for reverse-proxy deployments.

## Verification
- `npx tsc --noEmit`: Passed (0 errors)
- `npx eslint src/lib/auth/redirect.ts src/app/auth/callback/route.ts src/__tests__/app/auth/callback/route.test.ts`: Passed
- `npm test`: Passed (3 suites, 45 tests)
- `npm run build`: Passed (Next.js 16.2.9 production build)
- Verified live production server (`next start` in `NODE_ENV=production`) with curl PoC vectors:
  - `GET /auth/callback?code=test-code&next=@example.invalid` -> `307` -> `http://localhost:3199/`
  - `GET /auth/callback?code=test-code` with `X-Forwarded-Host: example.invalid` -> `307` -> `http://localhost:3199/`
  - `GET /auth/callback?code=test-code&next=/auth/update-password` -> `307` -> `http://localhost:3199/auth/update-password`

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #26 — Enforce tenant isolation via user-scoped RLS Supabase client in API routes

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/26
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/enforce-tenant-isolation-rls-jm0-a0af210d-92a8-4a2d-a421-342a9a963f00`
- **Created:** 2026-12-10T10:02:41Z
- **Updated:** 2026-12-13T09:23:27Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +622 / -110 across 8 files
- **Commits:** 2
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/8eYGRmRB44VCtuT6zppKWKTPB3RW; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Ready to revisit** — Real security fix: tenant isolation via user-scoped RLS client across API routes.

<details>
<summary>Changed files</summary>

- `src/__tests__/app/api/tenant-isolation.test.ts` (+487 / -0)
- `src/app/api/dashboard/route.ts` (+9 / -10)
- `src/app/api/dashboard/summary/route.ts` (+23 / -15)
- `src/app/api/reports/[scanId]/route.ts` (+15 / -17)
- `src/app/api/reports/route.ts` (+16 / -11)
- `src/app/api/scans/[scanId]/route.ts` (+28 / -21)
- `src/app/api/scans/route.ts` (+25 / -22)
- `src/app/api/secrets/route.ts` (+19 / -14)

</details>

<details>
<summary>PR description</summary>

## Summary

Enforces strict multi-tenant isolation across all HTTP API route handlers by removing service-role `supabaseAdmin` usage (which bypassed PostgreSQL Row Level Security) and routing all API database operations through the cookie-backed user-scoped Supabase client (`createClient()` from `src/lib/supabase/server.ts`).

### Changes
- **Removed `supabaseAdmin` from all six HTTP API routes** (`src/app/api/dashboard/route.ts`, `src/app/api/reports/route.ts`, `src/app/api/reports/[scanId]/route.ts`, `src/app/api/secrets/route.ts`, `src/app/api/scans/route.ts`, `src/app/api/scans/[scanId]/route.ts`) and replaced all queries/mutations with the RLS-enforcing `supabase` client.
- **Unconditional authentication enforcement (`401`)**: Required a valid authenticated user from `supabase.auth.getUser()` at the start of every API route handler (including `PATCH` and `POST` in `/api/scans/[scanId]`), removing `NODE_ENV` / `ENFORCE_AUTH` bypasses.
- **Operator-scoped target resolution (`POST /api/scans`)**: Resolved the authenticated user's `operators.id` via the user-scoped client, returning HTTP `403` when no operator record exists instead of inserting `operator_id: null`, and scoped target lookup and insertion to `operator.id`.
- **Ownership verification on scan cancellation (`PATCH`/`POST /api/scans/[scanId]`)**: Switched the RLS-scoped scan update to `.select().maybeSingle()` and returned HTTP `404` without inserting a `SCAN_CANCELLED` event if no row was updated.
- **Preserved worker admin access**: `supabaseAdmin` in `src/lib/agents/base.ts` remains restricted exclusively to background BullMQ workers (`worker.ts` and `src/lib/agents/*`).
- **Added regression tests**: Created `src/__tests__/app/api/tenant-isolation.test.ts` covering `401` auth enforcement across all routes, `403` missing-operator handling and `operator_id` target scoping in `POST /api/scans`, and `404` non-owner protection on `PATCH /api/scans/[scanId]`.

## Verification
- `grep -rn "supabaseAdmin" src/app/api/` returned 0 matches (only `worker.ts` and `src/lib/agents/*` retain `supabaseAdmin`).
- `npm test`: 3 test suites, 38/38 tests passed.
- `npx tsc --noEmit`: 0 errors.
- `npm run build`: Production Next.js build succeeded cleanly.
- End-to-end cross-tenant isolation test against the built Next.js server with an RLS-enforcing mock Supabase server confirmed:
  - All unauthenticated API requests return HTTP `401`.
  - Operator B (`token-operator-b` via `sb-127-auth-token`) receives zero Operator A canary markers (`CANARY_TENANT_A_REPORT`, `CANARY_TENANT_A_SECRET`) across `/api/reports`, `/api/dashboard`, `/api/secrets`, `/api/reports/scan-a`, `/api/scans/scan-a`, and `PATCH`/`POST /api/scans/scan-a` (`404`, `scan-a` remains `RUNNING` with 0 `SCAN_CANCELLED` events).
  - Operator without an `operators` row receives `403` on `POST /api/scans`.
  - Operator A retains full access to own scans, reports, secrets, and scan cancellation.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #27 — Enable strict TLS certificate validation for Redis connections

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/27
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/fix-redis-tls-cert-validation-jm1-339ba9c0-6736-4ad5-80cc-f2cf81cb56e9`
- **Created:** 2026-12-10T10:04:13Z
- **Updated:** 2026-12-10T10:14:56Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +430 / -9 across 3 files
- **Commits:** 1
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/7ogURrfD892JaV8fX4GaYsZJNvg9; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs approval (Redis)** — Real security fix: strict Redis TLS certificate validation; requires CA/env review.

<details>
<summary>Changed files</summary>

- `README.md` (+4 / -0)
- `src/__tests__/lib/queue/redis.test.ts` (+387 / -0)
- `src/lib/queue/redis.ts` (+39 / -9)

</details>

<details>
<summary>PR description</summary>

## Summary

Fixes CWE-295 (Improper Certificate Validation) for encrypted `rediss://` Redis connections in `src/lib/queue/redis.ts`.

Previously, `src/lib/queue/redis.ts` unconditionally set `redisOptions.tls = { rejectUnauthorized: false }` whenever `REDIS_URL` started with `rediss://`, disabling TLS certificate chain and hostname verification for all BullMQ queues (`src/lib/queue/bull.ts`) and the background worker (`worker.ts`).

## Changes

- **`src/lib/queue/redis.ts`**:
  - Enforced `rejectUnauthorized: true` for all `rediss://` connections (case-insensitive scheme matching) while keeping plaintext `redis://` connections unchanged.
  - Added optional custom CA bundle support via `REDIS_TLS_CA_CERT` (inline PEM, with escaped `\n` normalization) and `REDIS_TLS_CA_CERT_PATH` (PEM file path read from disk, failing closed if missing) passed to `redisOptions.tls.ca`.
  - Extracted `buildRedisOptions(redisUrl, env)` for clean testability while preserving the existing `redis` singleton export and BullMQ options (`maxRetriesPerRequest: null`, `enableReadyCheck: false`).
- **`README.md`**:
  - Documented that `rediss://` enforces strict TLS certificate and hostname validation and documented the optional `REDIS_TLS_CA_CERT` and `REDIS_TLS_CA_CERT_PATH` environment variables.
- **`src/__tests__/lib/queue/redis.test.ts`**:
  - Added unit tests for `buildRedisOptions` covering `redis://`, `rediss://`, inline `REDIS_TLS_CA_CERT`, file-based `REDIS_TLS_CA_CERT_PATH`, and fail-closed missing file behavior.
  - Added TLS handshake integration tests against a local `node:tls` mock Redis server confirming that untrusted self-signed certificates are rejected (`DEPTH_ZERO_SELF_SIGNED_CERT`) without completing the handshake, and that certificates signed by a configured CA succeed and respond to `PING`.

## Verification

- `npm test`: 3/3 test suites passed (34/34 tests passed, including 8 new Redis TLS tests).
- `npx tsc --noEmit`: Passed with 0 errors.
- `npx eslint src/lib/queue/redis.ts src/__tests__/lib/queue/redis.test.ts`: Passed with 0 errors/warnings.
- `npm run build`: Production Next.js build succeeded cleanly.
- Standalone TLS check against a local `node:tls` server with a freshly generated self-signed certificate (`CN=untrusted-self-signed.invalid`) confirmed the connection fails with `DEPTH_ZERO_SELF_SIGNED_CERT` and `handshakeSucceeded: false`.

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

### PR #28 — Adopt @base-ui/react primitives in shared accessible UI wrappers

- **URL:** https://github.com/AryanSingh2k4/sentinel/pull/28
- **Author:** `app/google-labs-stitch`
- **State:** OPEN / draft=False
- **Base:** `main`
- **Head:** `stitch/adopt-base-ui-accessible-wrappers-jm1-24b809df-2001-42e1-9948-81fe3b0b8e7d`
- **Created:** 2026-12-10T10:07:37Z
- **Updated:** 2026-12-13T09:20:27Z
- **Mergeable:** MERGEABLE / CLEAN
- **Size:** +1298 / -434 across 16 files
- **Commits:** 2
- **Comments:** 1
- **Labels:** none
- **Checks:** `Vercel` = **SUCCESS** — https://vercel.com/aryansingh2k4s-projects/sentinel/71qL24V8dvei3cEb3KZyiJPqbenR; `Vercel Preview Comments` = **SUCCESS** — https://vercel.com/github
- **Triage:** **Needs rebase/review** — Accessibility refactor: base-ui wrappers across dropdowns/tabs/toggles/collapsibles.

<details>
<summary>Changed files</summary>

- `src/__tests__/components/CustomDropdown.test.tsx` (+128 / -0)
- `src/__tests__/components/theme-toggle.test.tsx` (+106 / -0)
- `src/__tests__/components/ui/wrappers.test.tsx` (+244 / -0)
- `src/app/github-scanner/page.tsx` (+48 / -48)
- `src/app/login/page.tsx` (+21 / -26)
- `src/app/page.tsx` (+66 / -36)
- `src/app/reports/[scanId]/page.tsx` (+40 / -32)
- `src/app/scans/[scanId]/page.tsx` (+100 / -103)
- `src/components/CustomDropdown.tsx` (+58 / -73)
- `src/components/theme-toggle.tsx` (+89 / -116)
- `src/components/ui/collapsible.tsx` (+36 / -0)
- `src/components/ui/menu.tsx` (+148 / -0)
- `src/components/ui/select.tsx` (+115 / -0)
- `src/components/ui/tabs.tsx` (+50 / -0)
- `src/components/ui/toggle-group.tsx` (+43 / -0)
- `src/lib/utils/index.ts` (+6 / -0)

</details>

<details>
<summary>PR description</summary>

## Summary

Adopts `@base-ui/react` (`^1.5.0`) headless primitives in shared accessible UI wrappers under `src/components/ui/` and migrates custom dropdowns, theme menus, tabs, segmented/filter pill groups, collapsible disclosures, and standalone toggles across Sentinel to satisfy **WCAG 2.2 SC 4.1.2 (Name, Role, Value)** and **WCAG 2.2 SC 2.1.1 (Keyboard)** while preserving existing visual styling.

## Changes

### Shared Accessible Wrappers (`src/components/ui/` & `src/lib/utils/`)
- **`src/lib/utils/index.ts`**: Added `cn` helper (`clsx` + `tailwind-merge`) so `@/lib/utils` resolves per `components.json` without conflicting with `src/lib/utils/target-resolver.ts`.
- **`src/components/ui/select.tsx`**: Shared `Select` wrapper backed by `@base-ui/react/select`.
- **`src/components/ui/menu.tsx`**: Shared `Menu` wrapper backed by `@base-ui/react/menu` with synchronized `aria-expanded` on `MenuTrigger`.
- **`src/components/ui/tabs.tsx`**: Shared `Tabs` wrapper backed by `@base-ui/react/tabs` with `activateOnFocus` enabled by default for Left/Right arrow-key tab switching.
- **`src/components/ui/collapsible.tsx`**: Shared `Collapsible` wrapper backed by `@base-ui/react/collapsible`.
- **`src/components/ui/toggle-group.tsx`**: Shared `ToggleGroup`, `ToggleGroupItem`, and `Toggle` wrappers backed by `@base-ui/react/toggle-group` and `@base-ui/react/toggle`.

### Refactored Shared Components
- **`src/components/CustomDropdown.tsx`**: Wrapped `@base-ui/react` `Select` while preserving `CustomDropdownProps<T>` and `DropdownOption<T>`, exposing `aria-haspopup="listbox"`, `aria-expanded`, `role="listbox"`, `role="option"`, `aria-selected`, ArrowUp/ArrowDown/Home/End/type-ahead navigation, Escape dismissal, and focus return.
- **`src/components/theme-toggle.tsx`**:
  - Refactored `ThemeToggle` to wrap `Menu` with `MenuRadioGroup` and `MenuRadioItem` (`role="menu"`, `role="menuitemradio"`, `aria-expanded`, `aria-checked`, Escape dismissal, focus return, `closeOnClick`).
  - Refactored `ThemeSegmentedControl` to wrap `ToggleGroup` (`aria-label="Theme preference"`) with explicit `aria-label` and `aria-pressed` states on each theme button.

### Page Migrations
- **`src/app/login/page.tsx`**: Migrated Sign in / Create account mode switcher to `ToggleGroup` (`aria-label="Authentication mode"`) and added `aria-pressed` to the password visibility toggle.
- **`src/app/page.tsx`**: Migrated Discovered Technologies `Show All` / `Show Less` disclosure to `Collapsible` (using a `<tbody />` panel + `<tfoot>` trigger to preserve valid HTML table semantics) and migrated Target Type Selector to `ToggleGroup`.
- **`src/app/github-scanner/page.tsx`**: Migrated Detector Spectrum pills to `ToggleGroup`, Exposed Secrets Inventory / Repository Scan History switcher and panels to `Tabs`, and added `aria-pressed` + `aria-label` to the secret reveal toggle.
- **`src/app/scans/[scanId]/page.tsx`**: Added `aria-pressed` to the Auto-scroll toggle, migrated console log filter pills and findings severity filter pills to `ToggleGroup`, migrated Discovery Tabs (`URLs`, `Tech`, `Findings`) to `Tabs`, and migrated console payload and AI rationale disclosures to `Collapsible`.
- **`src/app/reports/[scanId]/page.tsx`**: Migrated Raw HTTP Interaction Stream (`-irr` evidence) disclosure to `Collapsible`.

### Tests
- Added Jest + Testing Library unit tests in:
  - `src/__tests__/components/ui/wrappers.test.tsx`
  - `src/__tests__/components/CustomDropdown.test.tsx`
  - `src/__tests__/components/theme-toggle.test.tsx`

## Verification
- `npx tsc --noEmit`: Passed with 0 errors.
- `npx eslint` on all new/refactored UI wrappers, components, and tests: Passed with 0 errors and 0 warnings.
- `npm test`: All 5 test suites (35/35 tests) passed.
- `npm run build`: Production Next.js build succeeded cleanly.
- Verified `/login` in headless Chrome: confirmed rendered `aria-label="Authentication mode"`, `aria-pressed="true"/"false"`, and visual parity.

![Login page with accessible ToggleGroup and ThemeToggle](https://github.com/AryanSingh2k4/sentinel/blob/stitch/pr-assets/pr-assets/24b809df-2001-42e1-9948-81fe3b0b8e7d/login-accessible-light.png?raw=true)

---
*Automated PR initiated by user @AryanSingh2k4 via Stitch Loop.*

</details>

---

## Gaps not addressed by any archived PR

- The fake “sandbox” / `tsc --noEmit` claim: patch verification is still only `ts.createSourceFile` + parse diagnostics.
- Synthetic mock-code fallback in `PatchAgent.resolveOriginalCode`.
- Fake `pull/new` fallback URL and random PR number.
- Misleading report “AI noise reduction” formula.
- `Gemma 4` vs `gpt-4o-mini` fallback mismatch.
