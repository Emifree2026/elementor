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
 * The global class labels of the EXISTING elements.
 *
 * The document's elements carry Elementor global classes; a rebuild that
 * drops them would strip the editor's styling. The ids are read from the
 * live document by `scripts/landing-section-ids.php`, so they are not
 * hardcoded here.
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
 * The global class labels, per card element.
 *
 * Read from the live document by `scripts/landing-section-ids.php`; these are
 * the values it found on 2026-12-16. They are keyed by the element's
 * configuration-id so a rebuild keeps the editor's styling attached.
 */
export const CARD_CLASSES = {
	mechanical: {
		card: 'e-d8a3bea-d0d1',
		image: 'e-4f6e23b8-5e7e',
		title: 'e-7d982630-3007',
		cta: 'e-7e0947d2-1a21',
	},
	electrostatic: {
		card: 'e-4dc56bba-f1fe',
		image: 'e-63a89592-6456',
		title: 'e-48a93cc9-9b40',
		cta: 'e-79e193b9-7142',
	},
	dust: {
		card: 'e-6ede6fb0-dae3',
		image: 'e-4fc79afc-1cee',
		title: 'e-78e3cb47-16c8',
		cta: 'e-d6ac669-3cf0',
	},
};

/**
 * Build one product card.
 *
 * @param {object} card  The card's content (title, href, ariaLabel).
 * @param {string} id    The card's slug.
 * @returns {object} The card element.
 */
function buildCard(card, id) {
	const classes = CARD_CLASSES[id] ?? {};

	// The image: a fixed 3/2 so all three cards' image bottoms align, and
	// `cover` so a photo of another ratio fills it rather than being
	// letterboxed with dead space.
	const imageNode = image({
		id: `card-${id}-image`,
		mediaId: CARD_IMAGE_IDS[id],
		size: 'full',
		props: { alt: card.ariaLabel },
		classes: classes.image ? [classes.image] : [],
		style: [
			'width: 100%;',
			'aspect-ratio: 3 / 2;',
			'object-fit: cover;',
			'flex: 0 0 auto;',
			'display: block;',
		].join('\n'),
	});

	// The title: the gradient caption bar, as the classic renders it.
	const titleNode = heading({
		id: `card-${id}-title`,
		tag: 'h3',
		text: card.title,
		classes: classes.title ? [classes.title] : [],
		style: [
			'font-weight: 700;',
			'font-size: 24px;',
			'line-height: 1.33;',
			'color: #FFFFFF;',
			'padding: 24px;',
			'margin: 0;',
			`background-image: linear-gradient(180deg, ${C.blue600} 0%, ${C.blue800} 100%);`,
			'background-repeat: repeat;',
			'background-attachment: scroll;',
			'background-size: auto auto;',
			'background-position: 0% 0%;',
			// Clamp to two lines so a long title cannot make one card taller
			// than the others.
			'display: -webkit-box;',
			'-webkit-line-clamp: 2;',
			'-webkit-box-orient: vertical;',
			'overflow: hidden;',
		].join('\n'),
	});

	// The CTA: pinned to the bottom of the card with `margin-top: auto`, so
	// the three CTAs share a baseline. The card is the anchor, so this
	// paragraph must NOT render a nested link.
	const ctaNode = para({
		id: `card-${id}-cta`,
		text: productsContent.ctaLabel + ' →',
		classes: classes.cta ? [classes.cta] : [],
		style: [
			'font-weight: 600;',
			'font-size: 14px;',
			'line-height: 1.43;',
			'color: #FFFFFF;',
			'padding: 8px 24px 24px;',
			'margin-top: auto;',
			'margin-bottom: 0;',
			`background-color: ${C.blue800};`,
			'&:hover {',
			`  background-color: ${C.blue900};`,
			'}',
		].join('\n'),
	});

	return el('e-flexbox', {
		id: `card-${id}`,
		props: { tag: 'a', link: link(card.href), _cssid: `card-${id}` },
		classes: classes.card ? [classes.card] : [],
		style: [
			'display: flex;',
			'flex-direction: column;',
			'justify-content: space-between;',
			'gap: 12px;',
			'min-height: 0;',
			// The card's own 4/5 is REMOVED: the box is now sized by its
			// content, so a photo of another ratio cannot leave a dead band.
			'position: relative;',
			'overflow: hidden;',
			'border-radius: 16px;',
			`background-color: ${C.white};`,
			`color: ${C.slate900};`,
			'text-decoration: none;',
			'padding: 0;',
			'box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1);',
			'transition: transform 0.3s ease, box-shadow 0.3s ease;',
			'&:hover {',
			'  transform: translate3d(0, -8px, 0);',
			'  box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);',
			'}',
			'&:focus-visible {',
			'  transform: translate3d(0, -8px, 0);',
			'  box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);',
			'}',
			'&:focus {',
			'  outline-width: 2px;',
			'  outline-color: #3B82F6;',
			'  outline-style: solid;',
			'  outline-offset: 2px;',
			'}',
		].join('\n'),
		children: [imageNode, titleNode, ctaNode],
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
	const p = productsContent;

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
			'margin: 0 auto 48px;',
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
			'margin: 0 0 48px;',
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
			'@media(--tablet) {',
			'  grid-template-columns: repeat(2, 1fr);',
			'}',
			'@media(--mobile) {',
			'  grid-template-columns: 1fr;',
			'}',
		].join('\n'),
		children: p.cards.map((card) => buildCard(card, card.id)),
	});

	return [header, grid];
}
