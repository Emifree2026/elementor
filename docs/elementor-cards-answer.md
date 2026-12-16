# Elementor cards — the four answers

Measured on `landingwptest.local` (the Elementor working site), 2026-12-16. Every
value below is read out of the live document, not assumed.

---

## 1. Widget structure — STATIC containers, no Loop

**There is not a single Loop element in any document.** The complete set of
element types in the landing page (post 72) is:

```
e-flexbox  e-grid  e-div-block  e-accordion(+item/-header/-title/-icon/-content)
e-background-video(+content)  e-form(+success-message, +error-message)
```

`e-loop` / `e-loop-item` / Loop Grid / Loop Carousel appear **nowhere** — not in
post 72, not in post 44, not in the product documents.

The three product cards on the landing page are **static flex containers in a
static grid**:

```
e-flexbox  products-section
  e-flexbox  products-header
    widget   products-title         e-heading
    widget   products-subtitle      e-paragraph
  e-grid    products-grid                       <- the grid: 3 columns
    e-flexbox  card-mechanical                 <- a static container
      widget   card-mechanical-image    e-image
      widget   card-mechanical-title     e-heading
      widget   card-mechanical-cta      e-paragraph
    e-flexbox  card-electrostatic
      widget   card-electrostatic-image  e-image
      widget   card-electrostatic-title   e-heading
      widget   card-electrostatic-cta    e-paragraph
    e-flexbox  card-dust
      widget   card-dust-image         e-image
      widget   card-dust-title          e-heading
      widget   card-dust-cta           e-paragraph
```

**So the fix is the direct one:** the cards are `e-flexbox` with
`flex-direction: column`, and the CTA is a widget inside that column. No
`align-items: stretch` on a loop parent and no `margin-top: auto` on a loop-item
wrapper is needed — those are the Loop-path remedies and there is no Loop here.

### The measured card CSS (post 72, `card-mechanical`)

```
display: flex
flex-direction: column
position: relative
aspect-ratio: 4/5
overflow: hidden
padding: 0
border-radius: 16px
background-color: #ffffff
color: #18181b
text-decoration: none
box-shadow: …            (two shadows)
transition: …
```

### The measured grid CSS (`products-grid`)

| breakpoint | value |
|---|---|
| desktop | `display: grid` · `grid-template-columns: repeat(3, 1fr)` · `grid-template-rows: auto` · `gap: 24px` |
| tablet | `grid-template-columns: repeat(2, 1fr)` · `padding-block-start: 0` |
| mobile | `grid-template-columns: 1fr` |

> **Note on the 2-column tablet step.** The grid goes 3 → **2** → 1, so the
> third card (dust) sits alone on the second row at tablet width. If the intent
> is that the cards keep equal height, that is a `grid-auto-rows` /
> `align-items: stretch` question on the **grid**, not on a loop parent.

---

## 2. Versions and editor mode

| | version |
|---|---|
| Elementor Core | **4.3.5** ✅ (MCP needs 4.3.0+) |
| Elementor Pro | **4.3.2** ✅ (Pro needs 4.3.0+) |
| WordPress | 7.0 |
| PHP | 8.2.29 |

**V4 Atomic Containers, not classic V3.** Every element is an atomic type
(`e-flexbox`, `e-grid`, `e-heading`, `e-paragraph`, `e-image`, `e-form`,
`e-accordion`, `e-background-video`, `e-svg`). There are no `container` /
`widget` V3 elements in the landing documents.

Note the dump uses `elType: "widget"` + `widgetType: "e-heading"` for widgets —
that is the **dump's** representation, not a V3 element. The MCP's
`elementor-manage-elements` describes its own scope as *"V4 elements and a
closed V3 allowlist (`nav-menu`, `theme-post-content`, `theme-post-title`,
`theme-post-featured-image`, `theme-post-excerpt`, `theme-archive-title`)"* — none
of which appear in these documents.

---

## 3. Breakpoints — Elementor's defaults, confirmed from the generated CSS

The three generated stylesheets carry the resolved queries:

| file | query | meaning |
|---|---|---|
| `local-72-frontend-desktop.css` | — | desktop (base) |
| `local-72-frontend-tablet.css` | `@media(max-width:1024px)` | **tablet ≤ 1024px** |
| `local-72-frontend-mobile.css` | `@media(max-width:767px)` | **mobile ≤ 767px** |

So **the mobile stacking triggers at 767px**, and the tablet step at 1024px —
Elementor's defaults, not custom ones.

**In the atomic style strings, write `@media(--mobile)` and `@media(--tablet)`**
— NOT pixel queries. The MCP's own schema says so: *"breakpoints use
`@media (--mobile)` syntax — NOT pixel queries"*. The pixel values above are
what those vars resolve to.

> The PHP theme's Tailwind breakpoints (`md:` = 768px, `lg:` = 1024px) are
> **not** the same as Elementor's (767px / 1024px). A `md:` rule and
> `--tablet` differ by one pixel at the mobile edge. Use the atomic syntax.

---

## 4. The CTA is a **Text widget** (`e-paragraph`), not a Button

Measured on `card-mechanical-cta`:

```
elType     : widget
widgetType : e-paragraph
settings.paragraph : { $$type: "escaped-html", value: "Learn more →" }
settings.link      : {}          <- the LINK is on the CARD, not the CTA
```

The CTA paragraph carries only typography and padding:

```
background-color: #1e40af   (hover #1e3a8a)
color: #ffffff
font-size: 14px
font-weight: 600
line-height: 1.43
padding: 8px … (block/inline)
margin: 0
```

**The card is the link.** `card-mechanical` has `settings.link` set (it is an
`<a>`); the CTA inside it is plain text with a link-styled appearance. The
classic PHP does the same — the whole card is the `<a>`, and the "Learn more"
cue is a `<span>`, because a nested `<a>` would be invalid HTML.

### What that means for the fix

Because the CTA is a **Text widget in a Text widget's wrapper**, the
`margin-top: auto` has to go on **the container that holds the CTA** — and here
there is no such container: the CTA is a **direct child** of the card's
`e-flexbox` column.

So for these cards:
- to push the CTA to the bottom of the card, the CTA's **parent** is the card
  itself (`e-flexbox`), and the CTA is a direct child — so `margin-top: auto`
  on the CTA **widget** is the lever (a widget can carry a margin in the atomic
  style system), or `margin-top: auto` on a wrapper if one is introduced;
- the alternative — `justify-content: space-between` on the card — pushes the
  image and title up and the CTA down without touching the CTA at all.

**The card needs `height` set for `margin-top: auto` to have anything to
push against.** It has `aspect-ratio: 4/5`, which gives it a height already —
so the CTA can be pushed to the bottom of the 4:5 box.

---

## Summary for the agent

| Question | Answer |
|---|---|
| Loop or static? | **Static.** `e-flexbox` cards in an `e-grid`. No Loop element exists in any document. Use direct flex properties. |
| Versions / mode | Core **4.3.5**, Pro **4.3.2**, WP 7.0. **V4 Atomic** — no V3 containers. |
| Breakpoints | Elementor defaults: **tablet ≤1024px, mobile ≤767px**. Write `@media(--mobile)` / `@media(--tablet)`, never pixel queries. |
| CTA widget | **Text widget** (`e-paragraph`), and it is a **direct child of the card** (the card itself is the `<a>`). `margin-top: auto` therefore goes on the CTA widget itself, or use `justify-content: space-between` on the card. The card already has `aspect-ratio: 4/5`, so it has the height for the CTA to be pushed to the bottom of. |
