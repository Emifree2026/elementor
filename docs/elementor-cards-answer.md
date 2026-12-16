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

---

## 5. RESOLVING THE AMBIGUITY: the screenshot is the PRODUCT PAGE, not the landing card

Asked whether the screenshot (badge pill, title, category label, description, CTA,
wide card, 2-column internal split, carousel with a < arrow) describes the PHP
target or the current Elementor render. **It is the PRODUCT PAGE.**

### What the classic landing card actually is

`template-parts/section-products.php` — three cards, and the card is:

```
<a href=… class="product-card__link group relative block aspect-[4/5] …">
  <div class="flex flex-col h-full">
    <div class="relative flex-1 overflow-hidden">
      <img src=… class="absolute inset-0 w-full h-full object-contain p-6 …">
    <div class="bg-gradient-to-b from-blue-600 to-blue-800 text-white p-6 …">
      <h3 class="text-2xl font-bold mb-2 …">Mechanical Filtration</h3>
      <span class="product-card__cta …">Learn more <svg …></span>

**Image + title + CTA. No badge, no category label, no description.** And
`git log -S` over the classic theme shows those three have NEVER been on this
card — the only commit touching it is the initial import (`b94cef5`).

### Where the screenshot comes from

`page-products-mechanical.php` — the PRODUCT PAGE. Its JSON-LD carries
`description` and `category`, and the Elementor build of that page (post 44)
has a hero with `emifree-hero-eyebrow-17` ("Mechanical Filtration'),
`emifree-hero-title-18`, `emifree-hero-cta-19` (a **button**) and
`emifree-hero-intro-20` (the description paragraph).

So the badge/category/description card is a **product-page hero**, and it is
ALREADY BUILT in Elementor on posts 44-49.

### Consequence for the task spec

- The spec's scope — `products-section` in posts 72 and 135 — is correct, and
  the **current 3-widget card is already right**: it matches the classic PHP
  (image + title + CTA).
- The spec's step 8 ("faithful PHP clone with the split layout") is **not in
  play**: the PHP has no split layout to clone.
- The spec's step 7 branch ("add badge/category/description") is **not in
  play** either — those widgets belong to the product page, and adding them to
  the landing card would make the landing page DIFFER from the classic
  landing page, which is the opposite of the project's premise.
- The **design recommendation still stands**, and it applies to the landing
  card: drop `aspect-ratio: 4/5` (the classic PHP has it too, but the spec's
  reason — the empty bottom band — is a real rendering defect), and pin the
  CTA with `margin-top: auto`.

### One thing to confirm with the user before changing anything

**Should the landing card keep the classic PHP's `aspect-ratio: 4/5`?**
The PHP has it, so a faithful clone keeps it — but the spec argues it is the
cause of the empty bottom band and the misaligned CTAs. Since the classic PHP
card is a full-bleed IMAGE card (the image fills the box via
`object-contain` + a gradient caption bar), `4/5` there is the IMAGE ratio,
not a card box. Reproducing it in a text card is what produces the dead
space. The recommendation — content-driven height, image at 3/2 — matches what
the classic actually LOOKS like, not what its class name says.
---

## 6. The aspect-ratio question — RESOLVED by reading the classic markup

The classic landing card:

```
<a class="product-card__link … block aspect-[4/5] overflow-hidden rounded-2xl …">
  <div class="flex flex-col h-full">
    <div class="relative flex-1 overflow-hidden">
      <img class="absolute inset-0 w-full h-full object-contain p-6 …">
    <div class="bg-gradient-to-b from-blue-600 to-blue-800 text-white p-6 …">
      <h3>Mechanical Filtration</h3>
      <span>Learn more <svg></span>

**The 4/5 is the CARD BOX, and the image fills it** (`absolute inset-0`,
`object-contain`, `p-6`) with a **blue gradient caption bar** over the bottom
of the image, carrying the white title and the CTA. The image is
background, the title is on top of it.

**The Elementor card is a different design.** Measured: `background: #ffffff`,
`aspect-ratio: 4/5`, `display:flex`, `flex-direction:column`, with the image
as a plain `e-image` and the title as a separate widget on WHITE — no gradient
bar, and the CTA is a blue pill (`background: #1e40af`, white text, 14px).

So the Elementor card is **not** a clone of the classic one — it is a
light-background variant, and the 4/5 on it is a leftover from the classic
geometry applied to a different layout. That is exactly the dead-space
defect the spec describes.

### What the fix should be

To match the CLASSIC (which is the specification), the card should become the
classic design: a full-bleed image filling the card, with a blue gradient
caption bar over its lower edge carrying the white title and the CTA.

To match the CURRENT Elementor design (a white card, image on top, title, and
a blue CTA pill), the card should be a **content-driven vertical stack** with
the image at a fixed 3/2 ratio and the CTA pinned to the bottom.

**These are different designs and the choice is the user's** — it decides
whether the landing card becomes the classic's image card or stays the
white variant it is now.