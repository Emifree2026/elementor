/**
 * The classic's container for a landing section's content.
 *
 * ── What the classic does ────────────────────────────────────────────────
 *
 * EVERY landing section of the classic theme wraps its content in
 *
 *   <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
 *
 * so the content is capped at 1280px, centred, and carries the side
 * padding INSIDE that cap. The classic's own content width is therefore
 *
 *   <640px    100% - 32px   (px-4)
 *   640-1023  100% - 48px   (sm:px-6)
 *   1024+     100% - 64px   (lg:px-8), capped at 1216px
 *             (1280 - 2 x 32: max-w-7xl less its padding)
 *
 * ── Why this module exists ───────────────────────────────────────────────
 *
 * The Elementor clone has no such wrapper. The landing sections' roots are
 * theme-owned elements that the section builders do not rebuild, and their
 * children are the section's content — so each child has to carry the
 * container's geometry itself.
 *
 * The width is set with `width: calc(...)` rather than with a padding
 * because a child can carry its own background: the knowledge feature card
 * and the technology CTA card are flush-edged boxes, and a padding would
 * show that background OUTSIDE the box.
 *
 * The breakpoints are the closest Elementor can get to the classic's
 * Tailwind ones: `--mobile` is <=767 (the classic's px-4) and `--tablet`
 * is 768-1024 (its sm:px-6). Between 640 and 767 the classic has 48px of
 * padding and this has 32px — the one range where they differ.
 *
 * @module container
 */

/**
 * The style lines that give an element the classic's container geometry.
 *
 * Spread into an element's style array, so the element's own rules come
 * first and these last.
 *
 * @type {string[]}
 */
export const CONTAINER = [
	'width: calc(100% - 64px);',
	'max-width: 1216px;',
	'margin-left: auto;',
	'margin-right: auto;',
	'@media(--tablet) {',
	'  width: calc(100% - 48px);',
	'}',
	'@media(--mobile) {',
	'  width: calc(100% - 32px);',
	'}',
];
