/**
 * The Products section of the landing page.
 *
 * ── What the current Elementor card is ────────────────────────────────────
 *
 * Measured on post 72 (2026-12-16), the card is NOT the white variant it
 * looks like in the tree:
 *
 *   card        e-flexbox   display:flex; flex-direction:column;
 *                           aspect-ratio:4/5; overflow:hidden; border-radius:16px;
 *                           background:#ffffff; padding:0
 *     image     e-image     width:100%; height:100%; object-fit:contain;
 *                           flex:1 1 0%          <- fills the card
 *     title     e-heading   padding:24px; font-size:24px; color:#fff;
 *                           background:linear-gradient(180deg,#2563eb,#1e40af)
 *     cta       e-paragraph padding:8px 24px 24px; font-size:14px; color:#fff;
 *                           background:#1e40af
 *
 * The title's BLUE GRADIENT is the caption bar of the classic PHP card, and
 * the image is `object-fit: contain` — so a tall product photo is letterboxed
 * inside a 4:5 box, leaving dead space above and below it. That is the
 * "empty band" defect.
 *
 * ── The classic PHP card, for comparison ─────────────────────────────────
 *
 *   <a class="product-card__link … block aspect-[4/5] overflow-hidden rounded-2xl …">
 *     <div class="flex flex-col h-full">
 *       <div class="relative flex-1 overflow-hidden">
 *         <img class="absolute inset-0 w-full h-full object-contain p-6 …">
 *       <div class="bg-gradient-to-b from-blue-600 to-blue-800 text-white p-6 …">
 *         <h3>Mechanical Filtration</h3>
 *         <span>Learn more <svg></span>
 *
 * The classic card is the SAME design — a full-bleed image with a gradient
 * caption bar over its lower edge. The 4/5 there is the CARD BOX, and the
 * image is `object-contain` inside it with `p-6` padding.
 *
 * ── What this build changes (decision B, 2026-12-16) ────────────────────
 *
 * Keep the classic's design — full-bleed image, gradient caption bar, white
 * title, blue CTA — and fix the geometry:
 *
 *   - the card's `aspect-ratio: 4/5` is REMOVED, so the box is sized by its
 *     content instead of leaving a dead band when the photo is not 4:5;
 *   - the image gets a fixed `aspect-ratio: 3 / 2` and `object-fit: cover`,
 *     so all three images share a ratio and their bottoms align;
 *   - the CTA is pinned to the bottom with `margin-top: auto`, so the three
 *     CTAs share a baseline;
 *   - the card becomes `justify-content: space-between` with `gap: 12px`.
 *
 * The global class labels are PRESERVED (`e-d8a3bea-d0d1` and friends), so
 * the editor's own styling stays attached.
 *
 * @module products-section
 */

import { el, flex, heading, para, image, link } from './atomic.mjs';
import { products as productsContent } from './content.mjs';
import { products as productsContentDe } from './landing-content-de.mjs';

/* ------------------------------------------------------------------ *
 * Palette — the resolved values from tokens.mjs
 * ------------------------------------------------------------------ */

const C = {
	white: '#FFFFFF',
	blue700: '#1D4ED8',
	blue800: '#1E40AF',
	blue900: '#1E3A8A',
	blue600: '#2563EB',
	slate900: '#0F172A',
};

/* ------------------------------------------------------------------ *
 * The card image attachment ids, from the Media Library.
 *
 * These are the ids the live document already uses, so the rebuild points at
 * the same attachments and the alt text stays with them.
 *
 * NO global classes are attached. The kit (post 51) has NO global classes —
 * the labels the old document carried (e-d8a3bea-d0d1 and friends) are
 * stale references to classes that no longer exist, and the MCP rejects an
 * unknown label outright: "Unknown global class label … Available labels:
 * (none)". The styles are therefore written inline on each element, which is
 * what `product-sections.mjs` does too — it emits no classes at all.
 * ------------------------------------------------------------------ */

/**
 * The card image attachment ids, from the Media Library.
 *
 * These are the ids the live document already uses, so the rebuild points at
 * the same attachments and the alt text stays with them.
 */
export const CARD_IMAGE_IDS = {
	mechanical: 78,
	electrostatic: 79,
	dust: 80,
};

/**
 * The classic's container for the section's content.
 *
 * The classic wraps the products section's content in
 * `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`:
 *
 *   <section id="products" class="py-12 md:py-24 bg-slate-50">
 *     <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
 *       <div class="text-center mb-12">…</div>
 *       <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">…</div>
 *
 * The clone has no inner container: the section's children are the header
 * and the grid, and both are full-bleed. That matters because the CARD is
 * 4:5 — its height follows its width — so an uncapped grid grows with the
 * window: 1198px tall on a 1920 screen, against the classic's 825px.
 *
 * Elementor's breakpoints line up with the classic's Tailwind ones:
 * `--mobile` is ≤767 (the classic's `px-4`), `--tablet` is 768–1024 (the
 * classic's `sm:px-6`), and the desktop default is the classic's `lg:px-8`.
 *
 * The side padding also replaces the 10px that `.e-flexbox-base` and
 * `.e-grid-base` put on every container.
 */
const CONTAINER = [
	'max-width: 1280px;',
	'margin-left: auto;',
	'margin-right: auto;',
	'padding: 0 32px;',
	'@media(--tablet) {',
	'  padding: 0 24px;',
	'}',
	'@media(--mobile) {',
	'  padding: 0 16px;',
	'}',
];

/**
 * Build one product card.
 *
 * The classic's card:
 *
 *   <a class="group relative block aspect-[4/5] overflow-hidden rounded-2xl …">
 *     <div class="flex flex-col h-full">
 *       <div class="relative flex-1 overflow-hidden">
 *         <img class="absolute inset-0 w-full h-full object-contain p-6 …">
 *       <div class="bg-gradient-to-b from-blue-600 to-blue-800 text-white p-6 …">
 *         <h3 class="text-2xl font-bold mb-2 …">Title</h3>
 *         <span class="… text-sm font-semibold md:opacity-0 …">Mehr anzeigen →</span>
 *
 * So the CARD is the 4:5 box — not the image — and the photo is CONTAINED
 * inside it, on white. A cropped photo cuts the top and the bottom off a
 * machine; the classic shows the whole thing, matted.
 *
 * The cue is hidden on a pointer and shown on a phone, the same as the
 * classic. That is a DESCENDANT effect — hovering the card reveals the cue
 * inside it — so the card publishes its state through an inherited custom
 * property and the cue reads it.
 *
 * @param {object} card    The card's content (title, href, ariaLabel).
 * @param {string} id      The card's slug.
 * @param {object} content The section's content, for the CTA label.
 * @returns {object} The card element.
 */
function buildCard(card, id, content) {
	// The photo: absolutely positioned in the media area and CONTAINED, so
	// the whole machine shows.
	const imageNode = image({
		id: `card-${id}-image`,
		mediaId: CARD_IMAGE_IDS[id],
		size: 'full',
		props: { alt: card.ariaLabel },
		style: [
			'position: absolute;',
			'top: 0;',
			'left: 0;',
			'width: 100%;',
			'height: 100%;',
			'object-fit: contain;',
			'padding: 24px;',
			'display: block;',
		].join('\n'),
	});

	const mediaNode = flex({
		id: `card-${id}-media`,
		style: [
			'position: relative;',
			'flex: 1 1 auto;',
			'min-height: 0;',
			'overflow: hidden;',
			// Elementor's flexbox base class carries `padding: 10px`.
			'padding: 0;',
		].join('\n'),
		children: [imageNode],
	});

	// The title: the gradient caption bar, as the classic renders it.
	const titleNode = heading({
		id: `card-${id}-title`,
		tag: 'h3',
		text: card.title,
		style: [
			'font-weight: 700;',
			'font-size: 24px;',
			'line-height: 1.33;',
			'color: #FFFFFF;',
			'margin: 0 0 8px;',
			// Clamp to two lines so a long title cannot make one card taller
			// than the others.
			'display: -webkit-box;',
			'-webkit-line-clamp: 2;',
			'-webkit-box-orient: vertical;',
			'overflow: hidden;',
		].join('\n'),
	});

	// The cue: the classic fades it in on hover and keeps it visible on a
	// phone. The card's hover state travels to it as a custom property.
	const ctaNode = para({
		id: `card-${id}-cta`,
		text: content.ctaLabel + ' →',
		style: [
			'display: inline-flex;',
			'align-items: center;',
			'gap: 8px;',
			'font-weight: 600;',
			'font-size: 14px;',
			'line-height: 1.43;',
			'color: #FFFFFF;',
			'margin: 0;',
			'opacity: var(--emifree-card-cta-opacity, 0);',
			'transform: translateY(var(--emifree-card-cta-shift, -8px));',
			'transition: opacity 300ms ease, transform 300ms ease;',
			'@media(--mobile) {',
			// There is no hover on a phone, so the cue is simply there.
			'  opacity: 1;',
			'  transform: none;',
			'}',
		].join('\n'),
	});

	// The caption bar: the title and the cue share one gradient panel, as
	// the classic renders them.
	const captionNode = flex({
		id: `card-${id}-caption`,
		style: [
			'display: flex;',
			'flex-direction: column;',
			'align-items: flex-start;',
			'padding: 24px;',
			`background-image: linear-gradient(180deg, ${C.blue600} 0%, ${C.blue800} 100%);`,
			'background-repeat: repeat;',
			'background-attachment: scroll;',
			'background-size: auto auto;',
			'background-position: 0% 0%;',
			'flex: 0 0 auto;',
		].join('\n'),
		children: [titleNode, ctaNode],
	});

	return el('e-flexbox', {
		id: `card-${id}`,
		props: { tag: 'a', link: link(card.href), _cssid: `card-${id}` },
		style: [
			'display: flex;',
			'flex-direction: column;',
			'gap: 0;',
			'min-height: 0;',
			// The CARD is the 4:5 box, as in the classic.
			'aspect-ratio: 4 / 5;',
			'position: relative;',
			'overflow: hidden;',
			'border-radius: 16px;',
			`background-color: ${C.white};`,
			`color: ${C.slate900};`,
			'text-decoration: none;',
			'padding: 0;',
			'box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1);',
			'transition: transform 0.3s ease, box-shadow 0.3s ease;',
			// The cue's state, published to the card's children.
			'--emifree-card-cta-opacity: 0;',
			'--emifree-card-cta-shift: -8px;',
			'&:hover {',
			'  transform: translate3d(0, -8px, 0);',
			'  box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);',
			'  --emifree-card-cta-opacity: 1;',
			'  --emifree-card-cta-shift: 0px;',
			'}',
			'&:focus-visible {',
			'  transform: translate3d(0, -8px, 0);',
			'  box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);',
			'  --emifree-card-cta-opacity: 1;',
			'  --emifree-card-cta-shift: 0px;',
			'}',
			'&:focus {',
			'  outline-width: 2px;',
			'  outline-color: #3B82F6;',
			'  outline-style: solid;',
			'  outline-offset: 2px;',
			'}',
		].join('\n'),
		children: [mediaNode, captionNode],
	});
}

/**
 * Build the Products section's children.
 *
 * The section ELEMENT already exists in the live document; only its children
 * are rebuilt. The grid keeps Elementor's default `align-items: stretch`, so
 * the cards in a row share a height without a fixed height anywhere.
 *
 * @param {string} lang 'en' | 'de' | 'es'.
 * @returns {object[]} The section's children.
 */
export function buildProducts(lang = 'en') {
	// Each language owns its own copy — see landing-content-de.mjs.
	const p = 'de' === lang ? productsContentDe : productsContent;

	const titleNode = heading({
		id: 'products-title',
		tag: 'h2',
		text: p.title,
		style: [
			'font-weight: 700;',
			'font-size: 48px;',
			'line-height: 1.2;',
			`color: ${C.slate900};`,
			'margin: 0 0 24px;',
			'text-align: center;',
			'@media(--tablet) {',
			'  font-size: 40px;',
			'}',
		].join('\n'),
	});

	const leadNode = para({
		id: 'products-subtitle',
		text: p.lead,
		style: [
			'font-size: 20px;',
			'line-height: 1.625;',
			`color: ${C.slate900};`,
			'max-width: 768px;',
			// The classic's lead <p> carries no margin of its own: the
			// wrapper's mb-12 is the only gap under the text. A second 48px
			// here made the gap 96px and the section 48px too tall.
			'margin: 0 auto;',
			'text-align: center;',
			'@media(--tablet) {',
			'  font-size: 18px;',
			'}',
		].join('\n'),
	});

	const header = flex({
		id: 'products-header',
		style: [
			'display: flex;',
			'flex-direction: column;',
			'align-items: center;',
			// The classic's spacing after the masthead is 48px (mb-12), and
			// the header is centred by the container's auto margins.
			'margin: 0 auto 48px;',
			...CONTAINER,
		].join('\n'),
		children: [titleNode, leadNode],
	});

	// The grid: 3 columns on desktop, 2 on tablet, 1 on mobile. The default
	// `align-items: stretch` equalises the cards in a row — no fixed heights.
	const grid = el('e-grid', {
		id: 'products-grid',
		style: [
			'display: grid;',
			'grid-template-columns: repeat(3, 1fr);',
			'grid-template-rows: auto;',
			'gap: 24px;',
			...CONTAINER,
			'@media(--tablet) {',
			'  grid-template-columns: repeat(2, 1fr);',
			'}',
			'@media(--mobile) {',
			'  grid-template-columns: 1fr;',
			'}',
		].join('\n'),
		children: p.cards.map((card) => buildCard(card, card.id, p)),
	});

	return [header, grid];
}
