# The Technology section — why it looks bad, and what to do instead

Measured on `landingwptest.local/emifree-landing/`, 2026-12-14, with
`tools/measure-tech.mjs` (headless Chrome, real bounding boxes).

---

## What is actually wrong

The section is not broken — it is **faithful to the classic PHP** and that is
precisely why it reads badly. The classic's card design was made for a
**4:5 image tile**; copied onto a card that also has to carry a title, a claim
and a CTA, it falls apart.

### 1. The card is a 2-column grid with a 4:5 image, and the image fights it

```
card  618x516   img 293x293 (fit contain)   h3 20px   p 12px
```

Measured at 1280px, the card is **618 × 516** — wider than tall — but its
image column is **293 × 293**, a square. The classic card was `aspect-[4/5]`
and `object-contain`; here the image is `contain` inside a square, so the
photo is **letterboxed inside a square that is itself inside a wide card**.
There is dead space to the left and right of the photo, and the card's two
columns are unbalanced.

### 2. The copy is too small for the space it is given

```
h3 20px    p 12px
```

The card is **618 × 516** and the largest text in it is **20px**. Compare the
products card, which renders `h3 24px` and `p 14px` in a 404 × 425 box — a
third of the area. **The text is physically too small for the card**, and the
claim is broken across three lines with the bolded phrase split mid-sentence.

### 3. The badge is a floating pill, and the two cards look unrelated

```
p 12px rgb(146,64,14)  on rgb(254,243,199)     <- amber pill
p 12px rgb(107,33,168) on rgb(243,232,255)     <- purple pill
```

The only thing distinguishing the two technologies is a **12px tinted pill**.
Everything else in the card — the logo, the claim, the "Learn more" — is the
same shape and colour. A visitor scanning the section sees two near-identical
boxes with a small colour difference.

### 4. The CTA is a bare text link with no affordance

"Learn more" is a `p` with **no link**, sitting under the claim. It has no
button shape, no underline, no arrow, and it is **not clickable** — the card
itself is the anchor. At 12px it does not read as an action.

### 5. The section has no visual hierarchy at all

At 1280px the section is **1280 × 1260** and it contains: an h2, a lead, two
cards, and a CTA block. There is no eyebrow, no divider, no alternation, no
numbering. The eye has nothing to grab. The classic PHP has the same
structure, which is why this is not a regression — it is a design that was
never strong.

### 6. The two cards have different heights and different image ratios

```
card  618x516   img 293x293
card  618x516   img 293x230
```

Same box, but the EARIA photo is **wider** (it is a real photograph, 1888×1280,
not the square AI artwork), so it renders at 293 × 230 and leaves a **63px
vertical gap** that the ECO AIR card does not have. The two cards' internal
rhythms differ even though the boxes match.

---

## What the section is for

The visitor's question is **"which of these two is right for my process?"**
That is a *comparison* task, and the current design does everything wrong for
a comparison: it hides the differences (small pills), wastes space (letterboxing),
and offers no way to learn more (a text link that isn't a link).

**Best-practice answer: make the difference the design.** Let the two
technologies be visually distinct, give the visitor the reason to pick one, and
make the action a real button.

---

## Three proposals

All three keep the section's copy and its links, and all three are built from
**native Elementor V4 widgets** — `e-flexbox`, `e-grid`, `e-image`, `e-heading`,
`e-paragraph`, `e-button` — so every element stays editable in the editor.

### Proposal A — "Compare" (recommended)

A **two-column comparison** with the difference foregrounded. Each column is a
native `e-flexbox` card; each has a coloured **accent bar** at the top carrying
the badge, so the technologies are distinguishable at a glance from across the
room.

```
┌─────────────────────────────────────────────────────────────┐
│  CHOOSE THE RIGHT Filtration Technology FOR YOUR PROCESS     │
│  Whether you handle oil mist, emulsions, smoke, …           │
├──────────────────────────────┬──────────────────────────────┤
│ ▬▬▬▬▬ amber ▬▬▬▬▬           │ ▬▬▬▬ purple ▬▬▬▬            │
│                              │                              │
│  [ ECO AIR ]   ●            │  [ EARIA ]       ●          │  ← logo + one image
│                              │                              │
│  Mechanical Filtration       │  Electrostatic Filtration    │  ← 28px
│                              │                              │
│  Best for oil mist &         │  Best for smoke & fine       │
│  emulsions                  │  aerosols                    │  ← 18px
│                              │                              │
│  Forget frequent manual     │  Eliminates broken wires and │
│  maintenance with our        │  the unplanned shutdowns …   │  ← 18px
│  automatic self-cleaning     │                              │
│  system                      │                              │
│                              │                              │
│  [ Compare → ]               │  [ Compare → ]               │  ← real e-button
├──────────────────────────────┴──────────────────────────────┤
│  Not sure which fits your application?                      │
│  [ Get free expert recommendation ]                         │  ← e-button, primary
└─────────────────────────────────────────────────────────────┘
```

**What changes**

| | now | proposal |
|---|---|---|
| card layout | 2-col grid, 1.15fr/1fr | **vertical stack**, one column per card |
| image | `object-fit: contain`, letterboxed | **`object-fit: cover`**, fixed 16:9, fills the width |
| badge | 12px floating pill | **accent bar** in the badge colour + 14px badge text |
| title | 20px | **28px** |
| claim | 12px, 3 broken lines | **18px**, `line-height: 1.55` |
| CTA | `p`, no link | **native `e-button`**, primary, real link |
| card min-height | none (they differ) | `min-height` equal, CTA pinned to the bottom |

**Why it's best practice**

- **The badge becomes the identity.** A colour bar at the top of each card
  means the two are distinguishable before any text is read. That is how
  comparison tables have worked for forty years.
- **Real buttons.** A native `e-button` has hit-target, focus ring and
  disabled states for free; a `p` has none.
- **Vertical stack beats 2-column.** A card with an image, a title and two
  paragraphs of copy wants one column. The 2-column split is what creates the
  unbalanced columns and the letterboxing.
- **Text at a readable size.** 18px body copy is the floor for comfortable
  reading; 12px is not body copy, it is a caption.
- **`min-height` + pinned CTA** means the two CTAs share a baseline, so the
  comparison ends on an even line.

**Cost:** the cards get taller (about 560px instead of 516px at 1280), and the
section gets longer. That is the trade for legibility.

### Proposal B — "Stacked full-width rows"

Same content, but each technology is a **full-width horizontal row**: image on
the left (a fixed 320px square, `cover`), copy on the right. The badge is a
pill beside the title.

- **Pro:** very scannable, one strong focal image per row, the least
  fussy to build, and it degrades gracefully on mobile (image on top).
- **Con:** the *comparison* is weaker — you cannot see the two side by side
  without scrolling. For "which is right for me?" side by side wins.
- Choose it if the priority is a confident, editorial look rather than
  comparison.

### Proposal C — "Native tabs"

`e-tabs` with one tab per technology, showing the detail on selection.

- **Pro:** the most compact; only one technology's detail is on screen at a
  time.
- **Con — and it is decisive:** the classic theme **deliberately removed**
  the tablist. The comment at `section-technology-de.php:8` says *"The chip row
  is no longer a tablist"*, and the HTML comment at `section-knowledge.php`
  says the same for the knowledge chips. The whole point of the December
  revision was to make these sections **crawlable and linkable** — a tab
  hides content from crawlers, screen-reader users and no-JS visitors.
  **Re-introducing tabs undoes a deliberate accessibility and SEO decision.**
  I would not do this.

---

## Recommendation

**Proposal A**, for three reasons:

1. It is the only one that answers the section's actual question ("which is
   right for my process?") — the difference becomes the design.
2. It fixes all six measured problems at once: no letterboxing, readable type,
   a distinguishable badge, a real button, an even baseline, and a
   content-driven card height.
3. It stays inside the project's rules — native V4 widgets only, no paid
   plugin, no `custom_css`, every string in its own widget, and the copy
   unchanged from the classic theme.

---

## What it costs, honestly

- The section grows: ~1260px tall at 1280px becomes ~1500px. On a landing
  page that is below the fold by more than it was.
- The cards show **less** of the classic's full-bleed image. That is the
  trade for legibility — the classic's design made the image the hero and the
  text an afterthought.
- The accent bar is a **new visual element** the classic theme does not
  have. If the goal is a pixel-faithful clone, this is not it. If the goal is
  *a good landing page that a non-coder can edit*, it is.

---

## One thing to decide

**Is the classic theme a specification to match exactly, or the content
source?**

The project has been treating it as both, and that is the tension behind
"still looks bad": the classic's card design is weak, and copying it faithfully
reproduces the weakness. The framework says the classic is "the truth and the
checkpoint" — but the checkpoint should be the **copy**, not a design defect
nobody chose.

So:

- **If fidelity wins** — Proposal B is the closest to the classic while still
  fixing the worst of it (no letterboxing, readable type, real button).
- **If quality wins** — Proposal A, and the classic's card design is recorded
  as a deliberate deviation, the way the copy-map retirement was.

Tell me which, and I will build it.
