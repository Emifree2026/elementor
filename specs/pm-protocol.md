# PM Coordinator Protocol — Emifree Elementor migration

The operating procedure for this project, adapted from
`C:\Users\vpedr\Downloads\step3_PMcoordinatorprotocol.md` (the user's own protocol)
to the facts of a WordPress + Elementor codebase with no unit-test runner.

Status: active. Board: **SHOP EMIFREE** (`n66ovi4D`).

---

## 0. Roles

| Role | Definition | How it is invoked |
|---|---|---|
| **PM & Coordinator** | this session | owns the board, writes no application code |
| **`phase-worker`** | `C:\Users\vpedr\.claude\agents\phase-worker.md` | implements one atomic task |
| **`phase-reviewer`** | `C:\Users\vpedr\.claude\agents\phase-reviewer.md` | audits a task branch |

The two agent definitions were installed on 2026-11-10. Claude Code loads the agent
registry **at session start**, so `phase-worker` / `phase-reviewer` become selectable
subagent types **in the next session**. Until then the coordinator spawns
`general-purpose` subagents carrying the *verbatim* contents of the two definition
files — same brief, same discipline, same report format.

---

## 1. Board

- Board `SHOP EMIFREE`, id `6aeb0306635af2da9d8595c9`, short link `n66ovi4D`,
  workspace `6a324bf47a3f9c7734325034`.
- Lists: `BACKLOG` `6aeb032695cb722214b724ea` · `ASSIGNED` `6af2c5e9fe0527c31d26db26` ·
  `IN PROGRESS` `6aeb032bfa0cb8e717727d1d` · `REVIEW` `6aeb032d8dcd06f1a73a04e0` ·
  `DONE` `6aeb0333c4db44960dc35c80`.

### List mapping (the protocol says "To Do"; this board calls it ASSIGNED)

| Protocol list | This board | Coordinator action |
|---|---|---|
| Backlog | `BACKLOG` | park, or the parent feature card |
| To Do | `ASSIGNED` | task is scoped and ready |
| In Progress | `IN PROGRESS` | worker running |
| Review | `REVIEW` | worker finished, reviewer running |
| Done | `DONE` | reviewer said APPROVED, criteria checked off |

### Card format

```
Title:     [Phase 1.2] Rewrite blueprint §7 against the live Knowledge tree
List:      ASSIGNED
Body:      Markdown checklist of acceptance criteria
Comments:  🤖 Assigned to phase-worker / worker deliverable summary / reviewer sign-off
```

### Driving the board

The `trello-local` MCP server (57 tools) is registered in `~/.claude.json`, but its
tools are **not in the session tool index**. The board is therefore driven from Bash:

```
cd C:\Users\vpedr\Projects\trello-mcp
node mcp-call.mjs <tool> '<json-args>'
```

Credentials live in that folder's gitignored `env` file. **Never print them, never
commit them, never paste them into a card, a comment or a repo file.**

---

## 2. The cycle

### Phase 1 — Planning & board population
1. Break the milestone into atomic, vertical-slice tasks (one commit each, one verifiable
   outcome each).
2. Create one card per task in `ASSIGNED`, titled `[Phase X.Y] Task Name`, body = Markdown
   acceptance-criteria checklist.
3. Move the parent feature card `BACKLOG` → `IN PROGRESS`.

### Phase 2 — Delegated execution
1. `ASSIGNED` → `IN PROGRESS`; comment `🤖 Assigned to phase-worker`.
2. Spawn the worker with the card title, body and acceptance criteria.
3. Worker returns branch + commit SHA + raw test output → move to `REVIEW`, comment the
   deliverable summary.

### Phase 3 — Verification & closeout
1. Spawn the reviewer against the branch and the acceptance criteria.
2. `APPROVED` → merge the branch, tick the criteria, comment the sign-off, move to `DONE`.
3. `REJECTED` → comment the findings, move back to `IN PROGRESS`, re-invoke the worker
   with the findings, re-verify.

### What "done" means

A card is done when **all three** hold. The first one is not optional — it is
what stops work from sitting in a branch for weeks while the board says
otherwise:

1. **The commit is pushed** to the remote (not just committed locally).
2. **The drift gate is green** for the sections the card touched, and
   `tools/verify-doc.mjs` is clean on the document.
3. **A short worker report is committed** — branch, commit SHA, files, raw test
   output.

Card 1.3 sat in `IN PROGRESS` for four weeks with its work complete, committed
and unpushed, its checklist untouched and no report. That is exactly what this
rule prevents.

### The board is a mirror, not the state store

`specs/board-tasks.json` is the source of truth and lives in the repo. The
Trello board is derived from it via `node scripts/trello-board.mjs`. When the
two disagree, the file wins — re-seed the board rather than editing cards by
hand.

### The gate is a CI gate, not a report

The site is under constant change, so drift is expected rather than
exceptional. Run the gate on every cycle; a weekly scheduled run turns "the
site moved" into a managed condition instead of a discovery.

---

## 3. The test suite (there is no PHPUnit/pytest here — this is it)

### Structural / document
```
node tools/verify-doc.mjs <post-NN-elementor-*.json>
mcp__landing_wp_test-elementor__elementor-get-page-structure <post_id>
```

### Runtime probes (PHP CLI against the Local site)

Probes resolve their site from `specs/environment.json` — **never a hardcoded path or
port**. Local assigns the nginx and MySQL ports dynamically, so a pinned port goes
stale the moment a site restarts.

```
node tools/resolve-env.mjs --check          # are the sites up?
node tools/resolve-env.mjs elementor        # the resolved descriptor
```

```php
require_once __DIR__ . '/../tools/wp-env.php';
$site = emifree_wp_boot( 'elementor' );     // resolves the port, then boots WP
```

**Exit-code taxonomy — an environment failure is not a content failure.**

| Code | Meaning |
|---|---|
| 0 | pass |
| 1 | a content assertion failed |
| 2 | **the probe could not run** — the site is stopped, a plugin is missing, the port did not resolve |

A probe that exits 2 says so in `[ENV ERROR] … this is NOT a content failure`.
Never report an exit-2 probe as a content defect.

### The drift gate — the classic theme is the specification

The classic PHP theme (v1.8.x, the production line) is the specification. The
Elementor pipeline is a **hand transcription** of it, and hand transcriptions rot
silently. The gate compares the two and fails when they disagree.

```
node tools/drift-gate.mjs              # the gate: exits 1 on drift
node tools/drift-gate.mjs --report     # report only, always exits 0
node tools/drift-gate.mjs --json       # machine-readable
```

- **classic side** — `scripts/dump-classic-content.php` reads the classic theme's own
  data functions and section templates. It stubs the handful of WordPress functions
  they call, so it runs even when the classic site is stopped.
- **pipeline side** — `pipeline/src/comparable.mjs` emits the same shape from the
  transcribed content. Both sides share one normalizer and are compared by
  containment, not equality.

**Every card's acceptance criteria must include the drift gate being green** for
the sections the card touched. That is what stops the site moving underneath a task
while it verifies only its own slice.

Two kinds of check, and they are not the same thing:

| Kind | Catches | Where |
|---|---|---|
| **string drift** | copy that changed in the classic theme | `tools/drift-gate.mjs` |
| **asset parity** | an AI-generated asset with no badge in the document | a separate check — the AI badge is a runtime PHP function (`emifree_ai_disclosure_badge()`), not copy, so a string diff cannot see it |

### Theme build
```
npm run build        # in wp-content/themes/emifree-landing — required after any PHP edit
```

**The site is never fetched over HTTP to verify.** MCP + PHP CLI only.

---

## 4. Branch model

| Repo | Base | Task branch | Merge target |
|---|---|---|---|
| Dev/spec (`Projects\emifree-elementor`) | `main` | `phase/<n>-<slug>` | `main` |
| Theme (`Local Sites\landingwptest\app\public`) | `version_oct_2026` | `phase/<n>-<slug>` | `version_oct_2026` |

A task touching both repos gets the **same branch name in both**, one commit series in each.
The branch is created by the worker, audited by the reviewer, and merged by the
coordinator only on `APPROVED`.

---

## 4a. The two lines — and why they stay separate

There are **two** theme lines. They are deliberately NOT merged.

| Line | Repo | Site | Role |
|---|---|---|---|
| **classic** | `Emifree2026/landing-classic` | `emifreeki.local` | the production line — what the ZIP deploys |
| **Elementor** | `Emifree2026/themeWP_SEP_26` | `landingwptest.local` | the migration line — where the work happens |

The classic line is the **specification**. The Elementor line is the
**implementation being brought into line with it**, and the drift gate is what
keeps them honest.

**Never deploy the classic theme over the Elementor one.** `landing-classic`
carries none of the Elementor routing (`front-page-elementor.php`,
`inc/elementor-landing-docs.php`, `inc/elementor-product-docs.php`,
`inc/translations.php`) and the two repos share no git ancestry — doing so
would leave the 251 elements unreachable. The Elementor line converges by
**porting the delta**, not by being overwritten.

---

## 5. Hard rules carried into every task

1. No HTTP fetch of the live site for verification.
2. Never `wp_cache_flush()`, never delete `_elementor_element_cache` / `_elementor_css`.
3. MCP payloads carry **real JSON booleans**, never `"false"` as a string.
4. `elementor/manage-elements` is read-modify-write — after `build-composition`, only use
   element ids from that call's `resolved_xml`.
5. No invented attachment ids — `elementor/list-assets` first.
6. **No paid plugin.** Hard project constraint.
7. No secrets in any diff: Trello key/token, the Elementor MCP `Authorization` header,
   anything from `~/.claude/.credentials.json`.
8. Commits: atomic, UTF-8 **without BOM**, ending with
   `Co-Authored-By: Claude Code <noreply@anthropic.com>`.
9. Every standalone descriptive string in an Elementor document is its own `e-paragraph`
   widget — never `::before` pseudo-content, never `custom_css`.
10. Specs state **measured** reality. A stale claim presented as current is a defect.
