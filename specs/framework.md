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

## 5. The three languages

**Decision (2026-12-14):** each landing page — English, German, Spanish —
is a **clone of the corresponding classic landing page**. The classic theme is
the source for each language's copy, and each language's Elementor document
is owned by the site owner directly.

That settles the question the framework previously left open:

- **Not** copy-plus-string-map. The copy-map approach ("copy the EN document,
  then map the strings") was a scaffold for getting the German page up. It
  cannot survive an owner editing the German page, because the next map
  application overwrites their edit.
- Each language gets its own content module and its own document, and the
  owner edits each one directly. The cost is three times the build work; the
  benefit is the thing the migration exists for.

**So: the German page also becomes section-owned.** It stops being a mapped
copy of the English one.

What this means in practice:

- The classic theme serves three languages (`en`, `de`, `es`); the pipeline
  serves two. The drift gate reports **97 Spanish strings with no pipeline
  content at all**.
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

### The order of the languages

English first, then German, then Spanish — because German already has a
document (post 135) with the section structure in place, and the German copy
is the one with a copy map to unpick. Spanish starts from nothing.

The three languages are **not** built in lockstep. Each section is cloned in
all three, one card per section per language, so a section that is wrong in
one language does not hold up the others.

### 5.1 The Spanish tree, as it stands (2026-12-18)

**The theme speaks Spanish now.** The `/es/` route, the language
resolution, the nav, the footer, the language switcher (with its per-tree
hub stems and slugs), the hreflang cluster and the JSON-LD all have a
Spanish branch ✓ — see the theme commit "Add the third language tree:
Spanish".

Two things differ from the classic and are deliberate:

- **The bare homepage's 301.** The classic picks the bare homepage's
  language from the `Accept-Language` header and falls back to the cookie;
  this line still sends everyone else to `/de/`. A visitor who has picked
  Spanish is no longer dragged into the German tree, but the header-based
  detection is still missing.
- **The Spanish JSON-LD.** The classic's Spanish landing page falls
  through to the English schemas, which declare the ENGLISH url and
  inLanguage on a Spanish page. Here the url and inLanguage are corrected
  (they are facts); the product descriptions stay the classic's, because
  the classic has no Spanish product copy to copy.

**The document is built (2026-12-21).** The Spanish landing document is
**post 337** — created by `scripts/create-es-landing-document.php` as a
twin of the English one (the same Elementor meta and the same tree, so the
six section roots exist and the builders can replace their children) with
the `emifree_language` meta set to `es` and the `emifree_landing_document_es`
option pointing at it. The copy it started from was the ENGLISH copy and
every section was then rebuilt from
`pipeline/src/landing-content-es.mjs`, so nothing English survived.

The build-and-apply flow is the one the other two languages use:

    php scripts/create-es-landing-document.php
    php scripts/landing-section-ids.php <new post id>
    node pipeline/build-landing-section.mjs <section> es
    node tools/apply-landing-section.mjs <section> es

— for each of the six sections, plus `contact-info` (the contact section's
info column, which has its own builder).

**The contact section's heading and FORM are not builder-owned**, so their
Spanish copy went in through `tools/apply-es-contact-copy.mjs`: the
heading and the form card's title from `section-contact-es.php`, and the
nine form strings from the shared form partial's 'es' column. The tool
follows the same write protocol as everything else — stage, promote, bust
the cache — and it is where that write goes when the contact section gets
a full builder.

**Two things the Spanish tree exposed:**

- **The homepage dispatcher knew two languages.** It returned early for any
  value that was not 'de' or 'en', so `/es/` fell through to WordPress's
  default template and rendered the ENGLISH PHP landing page — a page that
  looks right in the chrome and is wrong in every word. The dispatcher now
  routes `/es/` to the Elementor document.
- **The accent word needs a DOM id.** The heading's accent word is
  coloured from the theme (`#contact-title span`), and the heading had no
  DOM id to match on — the one-off build gave it none. It carries
  `_cssid: contact-title` now, like the other sections' headings.

**The Spanish product pages are NOT part of this.** The classic's Spanish
product copy is inline in its own templates, and the Spanish URLs are their
own scheme (`/es/productos/filtracion-mecanica/`), so the product pages
are a separate piece of work with their own content module — the same
shape as `product-content-de.mjs`.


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
schema-validated. Its real value would be the **system layer** — PHP execution,
SQL, WP-CLI, file management.

### The system-layer tool: NEITHER, for now

**Decision (2026-12-14): we do not install WP-Ultra-MCP, and we do not
re-auth Novamira.** The gap I thought existed does not.

The system layer is what a generic WordPress control plane gives: read options
and posts, list plugins, run PHP, touch the database. Every one of those is
already available:

| Need | Already have |
|---|---|
| Read options / posts / meta / users | PHP CLI + `wp-load.php` — the same bootstrap WP-CLI uses |
| List plugins / themes | `get_option('active_plugins')`, `wp_get_theme()` |
| Run PHP against the site | the PHP CLI, and 80 probes that already do it |
| SQL | `$wpdb` inside a probe, parameterised |
| Read and write theme files | the filesystem, and git |
| The Elementor document layer | the Elementor MCP, via the bridge |

Verified on 2026-12-14 — one PHP CLI script answered every operation:

```
wp_option_get   : landing_wp_test
wp_theme_list   : Emifree Landing v1.7.0
wp_plugin_list  : 6 active
wp_post_list    : 1 published posts / 10 published pages
wp_user_list    : 1 users
```

What WP-Ultra-MCP would add is an **MCP interface** to that — convenient for a
subagent that wants to ask "what plugins are active?" without writing a script.
Its price is `manage_options` + file write + PHP exec + SQL granted to an MCP
client on the site, and it is a young project (3 stars). Novamira's price is a
browser round-trip to re-arm an OAuth token that lapsed on 2026-10-21, and it
has never been used in this project.

Neither is needed for the migration. **If a task ever needs a generic WordPress
control plane** — a bulk operation the probes cannot express, or a subagent
needing to inspect site state without a script — then re-auth Novamira (it is
already installed and already has a skill) rather than adding a second control
plane. **Until then: no.**

---

## 7. What is settled, and what is not

**Settled (2026-12-14)**

- The classic theme is the specification and the checkpoint.
- We work section by section, never document by document.
- **Each language is an independent, section-owned document** — English,
  German and Spanish are three clones of the three classic landing pages, and
  the owner edits each one directly. The copy-plus-string-map approach is
  **retired**.
- The main landing page first, then the dedicated product pages, the
  calculators and the blog.
- The Elementor MCP (via the stdio bridge) is the Elementor tool.
- **No system-layer tool** — neither WP-Ultra-MCP nor a Novamira re-auth. The
  PHP CLI and the 80 probes already cover it.

**How a section is written (2026-12-14)**

`elementor-build-composition` takes a `parent_id` and a `mode`:

- `parent_id` — "ID of the parent container. Omit to insert at document root."
- `mode` — `append` (default) inserts under `parent_id`; `replace_children`
  removes the existing **direct children** of `parent_id` first, then inserts.

So a section is written by passing the section's own element id as `parent_id`
with `mode: replace_children`. The other five sections of the document are
untouched, and the blast radius of a mistake is one section. **This is the
mechanism. `parent_id: 'document'` is what wiped the page on 2026-12-14 and
must never be used for a landing page.**

**Open**

- The section order within a language. The classic reads hero → products →
  applications → technology → knowledge → contact; the Technology section goes
  first because its content is already reconciled and the drift gate is clean
  for it.
- Whether the ES landing page needs URL work beyond the classic's Spanish
  slugs (recorded in §5).

**The classic is the specification for the COPY, not for a design defect.**

The Technology section proved the point. The classic's card was designed for
a **4:5 image tile** — the image fills the card and the title and CTA sit on
a gradient bar over it. Copied onto a card that also has to carry a claim it
fell apart: measured at 1280px the card was 618×516 with a 293×293 image
column (the photo letterboxed), the largest text in it was a 20px title and a
12px claim, the only difference between the two technologies was a 12px tinted
pill, and "Learn more" was a paragraph with no link and no hit target.

The section is now **the two cards side by side**, in the classic's own
layout: a two-column grid, each card ~614px wide with the image panel on
the left at 1.15fr and the copy on the right at 1fr, the panel a 4:3
slate-100 mat with the photo CONTAINED (never cropped), the AI-disclosure
badge in the panel's bottom-left corner on the ECO AIR card only, and a
**native `e-button`** carrying the technology's own URL.

Two arrangements were tried and rejected on the way there: a stack of
full-width **rows** and an **overlapping deck** of 820px cards. Both put
the same content across the container's full 1216px, which left a 290px
void beside the copy and ran the card's edges into the viewport — so the
overlap had nothing to read against. The deck also cropped ~25% off the
EARIA photograph, because its frame was a square with `object-fit: cover`.

**So: clone the copy faithfully; where the classic's geometry is a defect,
record the deviation rather than reproducing it.** The tabs alternative was
rejected on the same principle — the classic deliberately removed its tablist
in December so the content stays crawlable and linkable.

**The one deliberate deviation** is the CTA. The classic's card is an
`<a>` — the whole card is the link — and its "Learn more" cue is a
decorative span that fades in on hover. Here the card is a container and
the cue is a native `e-button` in the classic's own wording and colour: a
button inside an `<a>` would be invalid HTML, so the card cannot be a link
AND carry one. The button is always visible rather than hover-revealed,
which is the one behaviour change — and the better one on a touch screen.

---

## 9. The Knowledge section

**Rebuilt (2026-12-16) in the classic's layout:** the masthead with the
accent word, the **four chip pills**, the "Featured Articles" heading with
its amber award glyph, and the HEPA featured card.

**The chip row is not a tablist.** Since 2026-12-07 the classic's four chips
are plain links, each to its own crawlable page — the blog archive, the
about page, the downloads page and the tools page. Nothing on the homepage
is "selected", so no chip carries `aria-current`, there is no
`role="tab"` / `role="tabpanel"`, and there is no switching JS. The
Elementor copy still carried the old TAB ROW; that is what the rebuild
replaced.

**The accent word needs a rule outside the widget.** The classic colours the
accent word with a class on a span inside the heading. The atomic editor
cannot: the heading's title is a plain string of inline HTML whose
sanitizer keeps a fixed set of tags with a fixed set of attributes — no
`style` — and the atomic style converter rejects any nested selector but
`&:hover` / `&:focus` / `&:active`. So the accent is marked with the
heading's `_cssid` and coloured from the theme's
`assets/css/landing-elementor.css` — the same pattern the product pages
use for the states their converter cannot express.

**The section's children are flat.** The classic wraps the heading and the
card in a panel, because the panel WAS the tabpanel. There is no tablist
any more, so the panel has no job — and dropping it puts the feature card
at level 1, its body column at level 2 and the meta row at level 3, inside
the depth-3 rule with no exception.

**The knowledge section element's gap is 0** (the technology section's
carries 80px), so the spacing between the section's children comes from
their margins — the classic's: 32px, 48px, 32px.

**The classic's two HIDDEN panels are carried in the module, not rendered.**
The About and Brochures panels are `hidden` in the classic and their content
now lives on the dedicated pages the chips link to. The module carries the
copy so the drift gate compares the same surface on both sides.

---

## 10. The Applications section

**Rebuilt (2026-12-16) as the classic's six-card grid.** It was an
ACCORDION — six full-width rows with chevrons — which is not the classic's
layout at all. Now: the gradient heading, the lead, a three-column grid of
six cards (three by two), and the gradient CTA.

Each card is a white rounded panel with a hairline border and a 64px
blue→cyan gradient icon tile above its title. On hover the card grows from
24px to 32px of padding, the tile scales to 110%, the title turns brand
blue, and the description and the SEO question slide open below it.

**The reveal is a descendant effect, and it is done with a custom property.**
Hovering the card opens the BODY — the card's own child. The atomic style
converter rejects every nested selector but `&:hover` / `&:focus` /
`&:active`, and those apply to the element itself, so a card cannot reach
its children. Custom properties INHERIT, so the card publishes its state
and the children read it:

```
the card   & :hover { --emifree-app-body-max: 24rem; … }
the body   max-height: var(--emifree-app-body-max, 0rem);
```

The collapsed state is the FALLBACK, so a card whose custom properties
never arrive stays collapsed rather than open.

**The body is always open on a phone.** The classic's card carries a
`tabindex="0"`, so tapping it focuses it and `group-focus-within` opens
it. An atomic container cannot be given a tabindex — the widget's schema
has only `tag` and `link` — so a tap on a phone would do nothing. The body
is open at mobile width, where there is no hover to begin with, and the
collapsed-to-hover behaviour is kept for the widths that have a pointer.

**Verify it with a forced pseudo-state, not a synthetic mouse.**
`tools/measure-app-cards.mjs` applies `:hover` through the CDP CSS domain
and reads the computed values. Two things bite: `Input.dispatchMouseEvent`
does not always register a hover in a headless build, and the body
TRANSITIONS max-height over 300ms, so a computed style read straight away
is still the start value and the check looks like a failure.

**On a phone the card is opened by a TAP.** The classic's card is an
`<article tabindex="0">`, so a tap focuses it and `group-focus-within`
opens it. An atomic container cannot be given a tabindex — the widget's
schema has only `tag` and `link`. The theme's
`assets/js/sections/applications.js` gives the cards the classic's
semantics (focusable, labelled with their own title, `aria-expanded`
tracked) and toggles the same custom properties the hover rule sets. On a
device with a pointer the CSS hover does the opening and the script only
leaves the card keyboard-operable; on a touch device the script does it.

---

## 11. The Hero section

**Rebuilt (2026-12-17)** — the last section still carrying the old
one-off build. Three things it was missing:

- **The chips carry their GLYPHS.** The classic's chip is an `<a>`
  holding a small icon and a label; the Elementor chip was a button with a
  text property and no icon. The chips are now containers — an
  `e-flexbox` with `tag: 'a'` — holding the glyph and the label.
- **The secondary link is WHITE.** The classic renders it as a quiet
  underlined text link in white. An atomic paragraph carries its link in a
  child `<a>`, and that child takes the KIT's link colour — blue —
  whatever the paragraph's own colour says. The link is a native
  `e-button` instead, so the white lands on the `<a>` itself.
- **The scroll cue is there** — a down arrow in a glassy circle, in the
  free band above the client logos. The glyph is an asset, because the
  atomic `e-svg` widget takes a Media Library attachment id; the BOUNCE
  is a keyframes animation, which the atomic style converter cannot
  express, so it lives in the theme's `landing-elementor.css`.

**The rebuild also fixed the background video.** The video widget's base
class is `position: relative` with no height, so it collapsed to the
height of the video element — twenty pixels — and the hero's backdrop was
black. It is now pinned to the hero, full bleed, as the classic's is.

**The video widget's internals are not optional.** `build-composition`
rejects a video without `e-background-video-controls`, and the controls
without `e-background-video-play` and `e-background-video-pause`, and the
play and pause without a paragraph each. `show_controls: false` stashes
the controls for the widget's OWN default model only — an explicitly
provided child still renders, so the controls are hidden with
`display: none` instead.

---

## 12. The landing page's chrome

The clone's theme is at **v1.7.0**; the classic is at **v1.8.29**. The
clone's URLs are NOT the classic's URLs — its German product pages are
`/produkte/entstaubung/` where the classic serves `/de/produkte/…` — so
anything the theme decides from the path has to be re-checked against the
clone's actual routes.

| | what | why |
|---|---|---|
| the header, nav and footer | read the route OR the page's own `emifree_language` meta | the clone's German pages carry no `/de` prefix, so the path alone left them with English chrome (§ the `emifree_route_language()` note in `functions.php`) |
| the footer's tagline | follows the page language | the classic made it language-aware; the clone's copy was a hardcoded English string |
| the landing sections | `scroll-margin-top: 80px` | the classic's `scroll-mt-20`: the header is fixed and 64px tall, and the nav's hrefs are absolute, so the browser's own anchor scroll is what runs — and it lands the heading under the header without the offset |
| the logo | scrolls to the top when the home route does not change | the href is the home route, so a click from there leaves the URL unchanged and the browser leaves the visitor where they were — the logo appeared to do nothing |
| the contact section | 869px, with the form at 496px | it was 1241px against a 900px viewport, so a visitor had to scroll to finish reading the form. The section's padding was 96px against the classic's 48px, the atomic form's field blocks carried 10px of padding each, the inputs were 56px tall and the textarea five rows. The form's classes are stable (`e-form-base`, `e-form-input-base`, `e-form-textarea-base`), so it is sized from the theme's `landing-elementor.css`. |
| the landing sections' padding | the classic's own value for each section | the clone's build gave every section 96px all round, which is what made the applications section 963px tall against a 900px viewport. **The padding lives on the section ELEMENT, which the section builders do not rebuild** — so it is the theme's to set, from `landing-elementor.css`. |

**Every landing section now fits one screen.** Measured at a 1280×900
viewport:

| section | height | padding |
|---|---|---|
| products | 825px | 48px / 96px |
| applications | 895px | 48px / 96px |
| contact | 869px | 32px / 40px |
| technology | 771px | 40px / 64px |
| knowledge | 681px | 24px / 48px |

The classic's values are `py-12 md:py-24` for products and applications,
`py-10 md:py-16` for technology and `pt-6 md:pt-10 pb-12 md:pb-16` for
knowledge. The hero is `100dvh` and the footer is whatever it is.

**The German applications section is 921px**, 21 over a 900px viewport:
two of the German card titles wrap to two lines. The classic has the same
copy in the same container, so it measures the same — on a 1080p screen
(≈960px of viewport) it fits.

### 12.1 Why the clone's sections were taller than the classic's

Three separate things, all of them the classic's absence rather than the
clone's presence:

1. **The doubled gap under the lead.** The classic's header is
   `<div class="text-center mb-12">` and its lead `<p>` carries NO margin of
   its own — one 48px gap. The clone's header had `margin-bottom: 48px` AND
   its lead had `margin-bottom: 48px`. They do not collapse (the header is a
   flex container), so the gap was 96px.
2. **The atomic base class's padding.** `.e-flexbox-base` and
   `.e-grid-base` carry `padding: 10px` (§ 8.1). The classic's header and
   grid are plain divs: 20px of nothing, per section.
3. **No container.** The classic wraps a section's content in
   `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`; the clone's section children are
   full-bleed. This matters where the height FOLLOWS the width — the
   product card is 4:5, so an uncapped grid grew with the window: the
   products section was **1198px tall on a 1920 screen**, against the
   classic's 825px. On a 1280 screen the cards were 404px wide instead of
   the classic's 389px. It also showed as the knowledge feature card
   running off the edge of a wide window, with the "Featured Articles"
   heading in the leftmost pixel.

The theme's CSS now carries the fix (the padding, the container cap and the
lead's margin), and the builders carry it too — `pipeline/src/container.mjs`
holds the classic's container geometry, the section builders spread it into
each of the section's children, and the lead's margin is `0 auto` — but the
document write is still pending, so the CSS is what is live.

**The container's geometry** is a width, not a padding: the classic's
content width is `100% - 32px` below 640, `100% - 48px` below 1024 and
`100% - 64px` above it, capped at 1216px (1280 less the classic's 2 × 32
of padding). It is a width because a section's child can carry its own
background — the knowledge feature card and the technology CTA card are
flush-edged boxes, and a padding would show that background outside the
box.

**The contact section still has no builder in the pipeline** — like the hero
before it, it is still the old one-off build. The CSS gets it to one
screen, but a builder would let it match the classic's structure rather
than merely fit.

**Its info column has one now**: `pipeline/src/contact-section.mjs` builds
the "Get in touch" heading and the three cards the classic's way — the
gradient tile with the white glyph on the left, the title / value /
description in a column on the right — with the lucide glyphs from the
Media Library (mail 119, phone 121, map-pin 120). It is registered in
`buildSections` as `contact-info`, so the section builders can write it
like any other; the FORM is a separate widget (an `e-form` with its own
server-side handling in `inc/atomic-form.php`) and is not part of it.

**The write to the live documents is still pending permission**, so the
tile is drawn by the theme's CSS in the meantime — and when the documents
are written, that CSS block must be deleted, or the card carries two
tiles.

---

## 8. Two Elementor traps this project hit

### 8.1 `e-flexbox` carries 10px of padding

`.elementor .e-flexbox-base { padding: 10px; }` is in `base-desktop.css`, so
**every** flexbox the pipeline writes starts with 10px of padding unless the
style says otherwise. The content box is then 20px narrower than the element,
and an image with `width: 100%` inside it renders 20px smaller than its
frame — a grey band down the right and bottom of the photo.

The Technology section's image frames are 360px; the images rendered at
340px. The fix is an explicit `padding: 0` on the element that is meant to
have none. `.e-con` also defaults `--container-default-padding-*` to 10px,
which is the same 10px by another route.

The element's own rule lands in `local-<post>-frontend-desktop.css`, which is
loaded **after** `base-desktop.css`, so an explicit `padding: 0` wins. But a
`padding: 24px` shorthand inside an `@media(--mobile)` block **resets** the
bottom padding declared outside it — the mobile block has to spell the
bottom padding out (`padding: 24px 24px 80px`).

### 8.2 `elementor-publish-document` can report a success that did not happen

The ability promotes the staged autosave with
`Revisions_Manager::restore_revision()` — and **discards its return value**:

```php
private function promote_pending_autosave( int $main_id ): void {
    $autosave_post = wp_get_post_autosave( $main_id, get_current_user_id() );
    if ( ! $autosave_post ) { return; }
    Revisions_Manager::restore_revision( $main_id, $autosave_post->ID );
    wp_delete_post_revision( $autosave_post->ID );
}
```

`restore_revision()` returns `void` and returns early when the parent or the
revision document cannot be resolved. When that happens the document keeps
its previous tree and the ability still answers `success`.

This is not hypothetical: on 2026-12-16 the Technology apply to the German
document (post 135) reported success twice, and the live tree kept the old
ELEMENT IDS both times. The English document took the same write without
trouble.

**So the write is verified, not trusted.** `tools/apply-landing-section.mjs`
now reads the document back after the promote and requires the new root
element ids to be present under the section; a run that cannot prove the
write landed exits non-zero. `scripts/probe-deck-geometry.php` is the
read-only companion: it reports whether the live tree and the generated
stylesheet carry the current build.

The same class of bug caused the 2026-12-14 incident. **A write is not done
until it has been read back.**

### 8.3 The payload in `pipeline/out/` is a generated artifact

`pipeline/src/` is the source of truth; the payload the apply tool reads is
rebuilt per language. Applying a payload that PREDATES the source writes the
previous design and reports success — on 2026-12-16 the German document was
written with a payload built before the deck was re-proportioned, so it kept
the old 320px geometry while the English document got the new one. The two
documents looked identical and were not.

`tools/apply-landing-section.mjs` compares the payload's timestamp against
the newest file in `pipeline/src/` and refuses a stale payload. The German
payload has to be rebuilt whenever the English one is:

```
node pipeline/build-landing-section.mjs technology-section en
node pipeline/build-landing-section.mjs technology-section de
```

### 8.4 The stylesheet is rewritten by INVALIDING its cache leaf

`CSS_Files_Manager::get()` serves the file on disk while the cache leaf says
"valid", and only regenerates when the leaf is invalid:

```php
if ( $is_cache_valid && $this->has_non_empty_file( $path ) ) { return the file; }
$css = $get_css();  $this->write_atomically( $path, $css );
```

So a document change leaves the OLD CSS on the page until the leaf is
invalidated. `scripts/rebuild-atomic-css.php --force` invalidates the
`['local', <id>, 'frontend']` node of Elementor's cache-validity tree and
then runs the render pipeline — the file is overwritten IN PLACE and nothing
on disk is deleted. (The theme's own `?emifree_rebuild_css=<id>` mu-plugin
takes the other route and deletes the files first; both work, and the
invalidation is the less destructive one.)

---

**Done and verified (2026-12-16)**

- The Elementor MCP bridge is registered; the abilities load as
  `mcp__elementor__elementor-*`.
- The landing documents are restored (six sections each) and the Elementor
  cache is busted for both — the pages render 6/6 sections.
- Card 1.3 is closed: the endpoint is retired, the commits are pushed, the
  probe passes.
- The Products section is rebuilt in place on both documents (cards equal
  height, CTA baselines aligned, 0px gap below the CTA, one image ratio, no
  horizontal overflow at 390px).
- The Technology section is rebuilt as **the two cards side by side** on post 72
  (English) AND post 135 (German), with the drift gate clean for it in both
  languages. Measured at 1280, 1024, 767 and 390: the two cards are equal
  in size and side by side from 1024 up, stacked below that (the classic's
  `md:grid-cols-2`), the image panel is 4:3 at every width, the photo is
  contained rather than cropped, the CTA is a 44px hit target pointing at
  the technology's own page, the AI badge is on the ECO AIR card only, and
  there is no horizontal overflow.

**Open (2026-12-16)**

- The AI-disclosure badge's REGISTRY is card 2.5's decision: the classic
  matches on the media URL, and the Elementor line has to match on the
  attachment id or an explicit per-surface list. The badge itself is placed
  (the ECO AIR card only) and it renders.
