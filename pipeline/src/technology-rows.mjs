/**
 * The Technology section — the OVERLAPPING DECK.
 *
 * ── Why this replaced the classic's card grid ─────────────────────────────
 *
 * The classic PHP's card was designed for a 4:5 IMAGE TILE: the image fills
 * the card and the title and CTA sit on a gradient bar over it. Copied onto a
 * card that also has to carry a claim, it fell apart. Measured on post 72 at
 * 1280px, the rebuilt card was 618×516 with a 293×293 image column — the
 * photo letterboxed with dead space either side — and the largest text in it
 * was the 20px title and the 12px claim. The only thing telling the two
 * technologies apart was a 12px tinted pill, and "Learn more" was a
 * paragraph with no link and no hit target.
 *
 * This design keeps the classic's COPY and LINKS and replaces its geometry.
 * The two technologies are STACKED, each card sitting in front of the one
 * behind it:
 *
 *   - each card is its own measure (820px, centred) — the classic's cards
 *     are ~592px wide, and stretching that content across the container's
 *     full 1216px left a 290px void beside the copy and ran the card's
 *     edges into the viewport, so the overlap had nothing to read against;
 *   - the image is a 360px square, `object-fit: cover`, so it fills its box
 *     and both cards read identically;
 *   - the badge is a pill BESIDE the title, at a readable size;
 *   - the title is 26px and the claim 17px — body copy, not a caption;
 *   - the CTA is a NATIVE `e-button` with a real link, the technology's own
 *     URL. The card is no longer the anchor, so the button can be.
 *
 * The overlap is 56px, and the card in front carries the stronger shadow.
 * Each card's bottom padding is sized so that the band the next card covers
 * is EMPTY PADDING, not the button — `tools/measure-deck.mjs` asserts that
 * the CTA is never covered, at 1280, 1024, 767 and 390.
 *
 * Everything is a native Elementor V4 widget — `e-flexbox`, `e-grid`,
 * `e-image`, `e-heading`, `e-paragraph`, `e-button` — so the owner can edit
 * every word and swap every picture in the editor.
 *
 * @module technology-rows
 */

import { el, flex, grid, heading, para, button, image, link } from './atomic.mjs';
import { technology as technologyContent } from './content.mjs';
import { technology as technologyContentDe } from './landing-content-de.mjs';

/* ------------------------------------------------------------------ *
 * Palette
 * ------------------------------------------------------------------ */

const C = {
	white: '#FFFFFF',
	slate50: '#F8FAFC',
	slate100: '#F1F5F9',
	slate200: '#E2E8F0',
	slate500: '#64748B',
	slate600: '#475569',
	slate900: '#0F172A',
	blue50: '#EFF6FF',
	blue700: '#1D4ED8',
	blue800: '#1E40AF',
};

/**
 * The card's measure.
 *
 * The classic lays the two technologies out SIDE BY SIDE in a 2-column grid
 * inside a `max-w-7xl` (1280px) container, so each card is ~592px wide with
 * the image taking 1.15fr and the copy 1fr.
 *
 * The deck stacks them instead, which means the row has to carry the card's
 * own width — stretched across the full 1216px of the container the copy
 * ends up in an 862px column with 290px of dead space to its right, and the
 * card's edges run into the viewport edges so the overlap has nothing to
 * read against. Constraining the row to 820px restores the classic's
 * proportions (a 360px image beside a 360px copy) and gives the deck its
 * edges.
 */
const ROW_WIDTH = 820;
const IMAGE_SIZE = 360;

/**
 * The Media Library attachment ids.
 *
 * The card images and the wordmarks. The images are the ones the classic
 * shows; the wordmarks are the product logos.
 */
const MEDIA = {
	'eco-air-card-image': 272,
	'earia-card-image': 273,
	'eco-air-logo': 274,
	'earia-logo': 275,
};

/**
 * Build one technology row.
 *
 * @param {object} tech  The technology's content.
 * @param {object} [opts] The deck geometry.
 * @param {number} [opts.marginTop]  Negative margin that pulls the card over
 *   the one before it.
 * @param {number} [opts.zIndex]      The stacking order — later is in front.
 * @param {number} [opts.paddingBottom] Extra bottom padding, so the band the
 *   next card covers holds no content.
 * @param {number} [opts.paddingBottomMobile] The same, at mobile.
 * @param {boolean} [opts.isFirst]     The first card, which has nothing in
 *   front of it and carries the lighter shadow.
 * @param {boolean} [opts.isLast]      The last card, which nothing covers.
 * @returns {object} The row element.
 */
function buildRow(tech, opts = {}) {
	const {
		marginTop = 0,
		zIndex = 1,
		paddingBottom = 32,
		paddingBottomMobile = 24,
		isFirst = false,
		isLast = false,
	} = opts;
	const mediaKey = tech.id;

	// The image: a fixed square, cover-fit, so both rows read identically and
	// the photo is never letterboxed.
	const imageNode = image({
		id: `technology-${mediaKey}-image`,
		mediaId: MEDIA[`${mediaKey}-card-image`],
		size: 'full',
		props: { alt: tech.cardImageAlt },
		style: [
			'width: 100%;',
			'height: 100%;',
			'object-fit: cover;',
			'border-radius: 16px;',
			'display: block;',
		].join('\n'),
	});

	const imageFrame = flex({
		id: `technology-${mediaKey}-media`,
		style: [
			'position: relative;',
			`flex: 0 0 ${IMAGE_SIZE}px;`,
			`width: ${IMAGE_SIZE}px;`,
			`height: ${IMAGE_SIZE}px;`,
			'align-self: flex-start;',
			'overflow: hidden;',
			'border-radius: 16px;',
			`background-color: ${C.slate100};`,
			// Elementor's flexbox base class carries `padding: 10px`. Left
			// alone it eats 10px off every side of the frame's content box,
			// so the cover-fit image renders at 300x300 inside a 320x320
			// frame — a grey band down the right and bottom of the photo.
			'padding: 0;',
			// The image is cover-fit, so it fills the square at every width.
			'@media(--mobile) {',
			'  width: 100%;',
			'  height: auto;',
			'  aspect-ratio: 16 / 9;',
			'  flex: 0 0 auto;',
			'  align-self: stretch;',
			'}',
		].join('\n'),
		children: [imageNode],
	});

	// The badge: a pill BESIDE the title, so the two technologies are
	// distinguishable at a glance.
	const badgeNode = para({
		id: `technology-${mediaKey}-badge`,
		text: tech.badge,
		style: [
			'display: inline-block;',
			'padding: 5px 12px;',
			'border-radius: 9999px;',
			`background-color: ${tech.badgeBg};`,
			`color: ${tech.badgeFg};`,
			'font-size: 13px;',
			'font-weight: 600;',
			'line-height: 1.4;',
			'margin: 0 0 12px;',
		].join('\n'),
	});

	// The wordmark, under the badge.
	//
	// The canonical height is PER WORDMARK, not a single value: the ECO AIR
	// motif fills only 65.6% of its box and the EARIA motif 98.2%, so at the
	// same height the EARIA letters render about 50% taller. The classic's
	// `h-11` / `h-7` pair makes the LETTERS the same size.
	const logoNode = image({
		id: `technology-${mediaKey}-logo`,
		mediaId: MEDIA[`${mediaKey}-logo`],
		size: 'full',
		props: { alt: tech.logoAlt },
		style: [
			'width: auto;',
			`height: ${tech.logoHeightPx ?? 36}px;`,
			'object-fit: contain;',
			'margin: 0 0 14px;',
			'display: block;',
		].join('\n'),
	});

	const titleNode = heading({
		id: `technology-${mediaKey}-title`,
		tag: 'h3',
		text: tech.title,
		style: [
			'font-weight: 700;',
			'font-size: 26px;',
			'line-height: 1.25;',
			`color: ${C.slate900};`,
			'margin: 0 0 10px;',
			'@media(--mobile) {',
			'  font-size: 24px;',
			'}',
		].join('\n'),
	});

	const claimNode = para({
		id: `technology-${mediaKey}-claim`,
		text: tech.claim,
		style: [
			'font-size: 17px;',
			'line-height: 1.55;',
			`color: ${C.slate600};`,
			'margin: 0 0 22px;',
			'@media(--mobile) {',
			'  font-size: 16px;',
			'}',
		].join('\n'),
	});

	// The CTA: a NATIVE e-button with the technology's own URL. The row is
	// no longer the anchor, so the button can carry the link itself.
	const ctaNode = button({
		id: `technology-${mediaKey}-cta`,
		text: tech.ctaLabel || 'Compare',
		href: tech.url,
		style: [
			'display: inline-flex;',
			'align-items: center;',
			'justify-content: center;',
			`background-color: ${C.blue700};`,
			`color: ${C.white};`,
			'font-size: 15px;',
			'font-weight: 600;',
			'line-height: 1.4;',
			'padding: 13px 26px;',
			'min-height: 46px;',
			'border-radius: 9999px;',
			'border: 0;',
			'text-decoration: none;',
			'transition: background-color 150ms ease;',
			'&:hover {',
			`  background-color: ${C.blue800};`,
			'}',
			'&:focus-visible {',
			'  outline: 2px solid #3B82F6;',
			'  outline-offset: 2px;',
			'}',
		].join('\n'),
	});

	const copy = flex({
		id: `technology-${mediaKey}-copy`,
		style: [
			'display: flex;',
			'flex-direction: column;',
			'align-items: flex-start;',
			'justify-content: center;',
			'flex: 1 1 auto;',
			'min-width: 0;',
			// Same Elementor default as the frame — and here it matters for
			// ALIGNMENT: the text has to start on the same edge as the image.
			'padding: 0;',
		].join('\n'),
		children: [badgeNode, logoNode, titleNode, claimNode, ctaNode],
	});

	return flex({
		id: `technology-${mediaKey}-row`,
		style: [
			'display: flex;',
			'flex-direction: row;',
			'align-items: flex-start;',
			'gap: 36px;',
			`background-color: ${C.white};`,
			// A visible edge: slate-100 on white against the section's
			// slate-50 is invisible, and the deck needs the card's outline
			// to read against the background.
			'border: 1px solid ' + C.slate200 + ';',
			'border-radius: 24px;',
			'padding: 32px;',
			// The overlapping-deck treatment: each card sits ON TOP of the
			// previous one instead of above it. The negative top margin
			// pulls the card up over its predecessor, and the z-index raises
			// it above, so the card in front reads as in front.
			'margin: 0;',
			// The card keeps its own measure and is centred, so the deck
			// reads as a deck rather than as two full-bleed bands.
			`max-width: ${ROW_WIDTH}px;`,
			'margin-inline: auto;',
			'align-self: center;',
			`margin-top: ${marginTop}px;`,
			'position: relative;',
			`z-index: ${zIndex};`,
			// The band the next card covers is padding, so the CTA stays
			// visible and clickable.
			`padding-bottom: ${paddingBottom}px;`,
			// The card in FRONT casts the stronger shadow, so the overlap
			// reads as depth rather than as a collision.
			isFirst
				? 'box-shadow: 0 10px 24px -14px rgba(15,23,42,0.20);'
				: 'box-shadow: 0 28px 56px -20px rgba(15,23,42,0.30);',
			'@media(--mobile) {',
			'  flex-direction: column;',
			'  gap: 24px;',
			// The bottom padding is spelled out: a `padding: 24px` shorthand
			// here would reset it, and the card in front would then clip the
			// bottom of this card's button.
			`  padding: 24px 24px ${paddingBottomMobile}px;`,
			'  max-width: 100%;',
			'}',
		].join('\n'),
		children: [imageFrame, copy],
	});
}

/**
 * Build the Technology section's children.
 *
 * The section ELEMENT already exists in the live document; only its children
 * are replaced.
 *
 * @param {string} lang 'en' | 'de' | 'es'.
 * @returns {object[]} The section's children.
 */
export function buildTechnologyRows(lang = 'en') {
	// Each language owns its own copy. The German document is NOT a copy of
	// the English one with a string map applied: it is built from the German
	// module, and the classic's German template is the specification.
	const t = 'de' === lang ? technologyContentDe : technologyContent;

	const titleNode = heading({
		id: 'technology-title',
		tag: 'h2',
		text: `${t.titleLead}<span style="color: ${C.blue700}">${t.titleAccent}</span>${t.titleTail}`,
		style: [
			'font-weight: 700;',
			'font-size: 36px;',
			'line-height: 1.2;',
			`color: ${C.slate900};`,
			'margin: 0 0 16px;',
			'text-align: center;',
			'@media(--mobile) {',
			'  font-size: 30px;',
			'}',
		].join('\n'),
	});

	const leadNode = para({
		id: 'technology-lead',
		text: t.lead,
		style: [
			'font-size: 18px;',
			'line-height: 1.625;',
			`color: ${C.slate600};`,
			'max-width: 768px;',
			'margin: 0 auto 40px;',
			'text-align: center;',
			'@media(--mobile) {',
			'  font-size: 17px;',
			'}',
		].join('\n'),
	});

	const header = flex({
		id: 'technology-header',
		style: [
			'display: flex;',
			'flex-direction: column;',
			'align-items: center;',
			// The section's own gap between its children is 80px (its
			// `--widgets-spacing`), so a positive margin here pushed the first
			// card 120px down. The classic uses mb-8 — 32px. The negative
			// margin cancels the difference; the section element itself is
			// not rebuilt, so its gap cannot be changed from here.
			'margin: 0 0 -48px;',
			// Elementor's flexbox base padding, cancelled.
			'padding: 0;',
		].join('\n'),
		children: [titleNode, leadNode],
	});

	// The two rows, as an OVERLAPPING DECK: each card sits in front of the
	// one before it instead of above it.
	//
	// The section's own gap is 80px between its children (the section
	// element is not rebuilt — only its children are), so a row's negative
	// top margin has to cancel that gap AND the overlap itself:
	//
	//   visual space between two rows = gap(80) + margin-bottom + margin-top
	//
	// For an OVERLAP of 56px the sum has to be -56, hence margin-top of
	// -136px on every row but the first.
	//
	// Each row also carries extra BOTTOM padding so the band the next card
	// covers is empty padding rather than the CTA — the button has to stay
	// visible and clickable, which is verified by tools/measure-deck.mjs.
	const OVERLAP = 56;
	const SECTION_GAP = 80;
	const rows = t.technologies.map((tech, index) => {
		const isLast = index === t.technologies.length - 1;
		const row = buildRow(tech, {
			// Every row but the first pulls up over its predecessor.
			marginTop: index === 0 ? 0 : -(SECTION_GAP + OVERLAP),
			// ...and sits in front of it.
			zIndex: index + 1,
			// The band the next card covers is padding, not content. The LAST
			// card has no card in front of it, so it keeps the plain padding.
			paddingBottom: isLast ? 32 : 32 + OVERLAP,
			paddingBottomMobile: isLast ? 24 : 24 + OVERLAP,
			// The first card has nothing in front of it.
			isFirst: index === 0,
			isLast,
		});
		return row;
	});

	// The CTA block at the foot.
	const ctaTitle = heading({
		id: 'technology-cta-title',
		tag: 'h3',
		text: t.ctaTitle,
		style: [
			'font-weight: 700;',
			'font-size: 24px;',
			'line-height: 1.3;',
			`color: ${C.slate900};`,
			'margin: 0 0 16px;',
			'@media(--mobile) {',
			'  font-size: 20px;',
			'}',
		].join('\n'),
	});

	const ctaButton = button({
		id: 'technology-cta-button',
		text: t.ctaPrimaryLabel,
		style: [
			'display: inline-flex;',
			'align-items: center;',
			'justify-content: center;',
			`background-color: ${C.blue700};`,
			`color: ${C.white};`,
			'font-size: 16px;',
			'font-weight: 600;',
			'line-height: 1.4;',
			'padding: 14px 28px;',
			'min-height: 48px;',
			'border-radius: 9999px;',
			'border: 0;',
			'text-decoration: none;',
			'transition: background-color 150ms ease;',
			'&:hover {',
			`  background-color: ${C.blue800};`,
			'}',
			'&:focus-visible {',
			'  outline: 2px solid #3B82F6;',
			'  outline-offset: 2px;',
			'}',
		].join('\n'),
	});

	const ctaCard = flex({
		id: 'technology-cta-card',
		style: [
			'display: flex;',
			'flex-direction: column;',
			'align-items: center;',
			'text-align: center;',
			// The same measure as the cards, so the section reads as one
			// column rather than as two unrelated widths.
			`max-width: ${ROW_WIDTH}px;`,
			// The section's 80px gap plus the classic's mb-10 (40px).
			'margin: -40px auto 0;',
			`background-color: ${C.blue50};`,
			'border-radius: 24px;',
			'padding: 32px;',
			'@media(--mobile) {',
			'  padding: 24px;',
			'}',
		].join('\n'),
		children: [ctaTitle, ctaButton],
	});

	return [header, ...rows, ctaCard];
}
