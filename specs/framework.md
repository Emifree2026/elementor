# The Emifree Elementor framework

**Status:** proposed 2026-12-14, for agreement before the next card is written.

---

## 1. The premise

The **classic PHP theme is the truth and the checkpoint**. It is what production
runs today; it is what the site owner looks at. We do not redesign it.

What we build is **a clone of the classic theme, expressed in Elementor**, so
that a non-coder can change text and images without touching code.

Everything below follows from that premise. When a rule seems odd, this is
the reason.

---

## 2. The two lines, and which one owns what

| | classic line | Elementor line |
|---|---|---|
| Repo | `Emifree2026/landing-classic` | `Emifree2026/themeWP_SEP_26` + `Emifree2026/elementor` |
| Site | `emifreeki.local` | `landingwptest.local` |
| Theme version | v1.8.29 | v1.7.0 + Elementor machinery |
| Renders | the live site today | the migrated pages, once built |
| Role | **the specification** | **the editable clone** |

**Ownership of a section's copy moves as the section is migrated.** A section
that has been migrated is owned by the Elementor document — the site owner
edits it there, and the classic theme is no longer the source for that
section's copy. A section not yet migrated still renders from PHP.

That is the whole strategy. It means:

- The classic theme keeps moving for the parts that are not migrated yet.
- The drift gate tells us **which** classic sections have moved, so the change
  can be ported deliberately.
- Nothing is rebuilt wholesale, because a rebuild throws away whatever the
  owner has since edited in the Elementor document.

### The rule that follows

> **Never rebuild a whole document. Write one section at a time, into the
> document that already exists.**

This is not a style preference. On 2026-12-14 a publish used
`mode: replace_children` with `parent_id: document` — correct for the product
pages, where one document *is* the page — and it replaced all six sections of
the landing page with one. The builder now targets a single section, and the
blast radius of a mistake is one section.

---

## 3. The unit of work: one section

A card delivers **one section** of one page in one language.

1. Read the section's current copy from the classic theme.
2. Build it with the pipeline into the live Elementor document, **as that
   section** — not as the document.
3. Verify the section against the classic: same copy, same images, same links.
4. Tick it off the drift gate.

### Definition of done

- The section is in the live document and renders correctly.
- The drift gate reports **no drift for that section**.
- `tools/verify-doc.mjs` is clean on the document.
- The commit is **pushed**.
- A short worker report is committed.

A card whose section is not yet correct is **not** done, however complete the
pipeline work looks.

---

## 4. The order of work

Agreed with the user on 2026-12-14:

1. **The main landing page** — EN first, section by section:
   hero → products → applications → technology → knowledge → contact.
2. **Then** decide how the Spanish version integrates.
3. **Then** the rest: the dedicated product pages, the free calculators, the
   blog posts, and the remaining Knowledge sub-pages.

### Why the landing page first

It is the highest-traffic page, it is the page whose sections we have already
scoped (the drift gate reports on all six), and it is where the section-level
method gets proven before it is repeated a dozen times.

---

## 5. The Spanish question — deliberately deferred, but not forgotten

The classic theme serves **three** languages (`en`, `de`, `es`); the pipeline
serves two. The drift gate reports **97 Spanish strings with no pipeline
content at all**.

Facts that will shape the decision, gathered now so the decision is informed
later:

- The classic's language routing is by **template filename suffix**
  (`-de.php`, `-es.php`), recorded at `template_include` priority 999.
- The ES tree is complete in the classic: `front-page-es.php`, `header-es.php`,
  `footer-es.php`, `page-blog-es.php`, `page-blog-post-es.php`, seven ES
  section templates, and nine product templates (3 products × 3 languages).
- **The ES product copy is INLINE in the classic templates**, not in the shared
  helper — the helper has only `en` and `de` branches. The ES template says so:
  *"el helper compartido sólo tiene ramas 'en' y 'de' … el español no puede
  salir de él"*.
- The ES URLs are **Spanish slugs**, not prefixes: `/es/productos/filtracion-mecanica/`,
  with its own canonical, BreadcrumbList and hreflang set (es/en/de + x-default).
- The German landing page is **not** a translation module — it is a copy map
  (`specs/de-landing-map.json`) applied over a copy of the EN document. That
  pattern may or may not suit Spanish; the German approach is "copy the EN
  document and map the strings", which does not survive an owner editing the
  German page directly.

**The question to answer when we get there:** is the Spanish page a *copy of
the English page with a string map* (like German), or an *independent
document* the owner edits directly? The second is more useful to the owner and
costs three times the build work.

---

## 6. Tooling

| Layer | Tool | Why |
|---|---|---|
| Elementor | **Elementor MCP** (first-party, via a stdio bridge) | the only thing that speaks the atomic editor's format; schema-validated |
| System | **Novamira** (needs re-auth) or **WP-Ultra-MCP** | WP-CLI, SQL, PHP exec — the generic WordPress control plane we lack |
| Build | `pipeline/` | content + structure → `build-composition` payloads |
| Verify | `tools/drift-gate.mjs` | classic vs pipeline, per section |
| Guard | `tools/check-env-independence.mjs` | no hardcoded path or port, ever |

### The Elementor MCP bridge (2026-12-14)

The native HTTP MCP client cannot complete the handshake with the Elementor
MCP endpoint — `405 Not Allowed` — so the abilities never load for a session.
The endpoint is fine: `tools/mcpcall.js` reaches it with the headers the MCP
HTTP transport requires and lists all 22 abilities.

`tools/elementor-mcp-bridge.mjs` speaks the HTTP transport upstream (which
works) and stdio downstream (which every MCP client speaks). **Registered in
`~/.claude.json` on 2026-12-14** — the abilities appear as
`mcp__elementor__elementor-*` after a session restart.

Verified: `tools/bridge-selftest.mjs` (handshake, 22 abilities, real
`tools/call`) and a cold start from an unrelated working directory, so the
client's spawn works regardless of cwd.

Until the session restarts, agents reach the abilities through
`node tools/mcprun.js` — which works, but writes to a file the caller must
parse. The bridge removes that step and makes the abilities available to
subagents as ordinary MCP tools.

### On WP-Ultra-MCP

Its Elementor abilities are **shipped** (the README marks Waves 2, 3 and 3.5 as
shipped — the LobeHub summary page saying "Wave 2, planned" is stale). It has
abilities ours lacks: `elementor-validate`, `elementor-render-check`,
`elementor-clone-url`, dynamic tags.

But its Elementor surface **duplicates** ours, and ours is first-party and
schema-validated. Its real value is the **system layer** — PHP execution, SQL,
WP-CLI, file management — where we currently have 80 hand-rolled CLI probes and
**no WP-CLI at all**.

Novamira already provides that layer and is already installed; its OAuth
token expired on 2026-10-21 and it has never been used in this project.
Re-auth is a browser round-trip. **WP-Ultra is the alternative if the OAuth
round-trip is unwanted** — but it should be installed on the `emifreeki` clone
first, never on production, because it grants `manage_options` + file write +
PHP exec + SQL to an MCP client.

---

## 7. What is settled, and what is not

**Settled**

- The classic theme is the specification and the checkpoint.
- We work section by section, never document by document.
- The main landing page first (EN), then Spanish, then the rest.
- A migrated section is owned by the Elementor document.
- The Elementor MCP is the Elementor tool; a system-layer tool is needed.

**Open — needs a decision**

- The Spanish model: copy-plus-map (like German) or an independent document?
- Which system-layer tool: re-auth Novamira, or install WP-Ultra on the clone?
- Does the DE landing page also become section-owned, or stay a mapped copy?

**Blocked on the user**

- The Elementor cache bust for posts 72/135. The *data* is restored and
  verified, but until `_elementor_element_cache` is busted the front end may
  still serve the stale one-section tree. The bust is one MCP call per post:
  `elementor-update-page-settings { post_id, settings: {} }`.
