/**
 * The Applications section — six cards in a three-column grid.
 *
 * ── THE CLASSIC'S LAYOUT ──────────────────────────────────────────────────
 *
 *   <section id="applications" class="py-12 md:py-24 bg-white">
 *     <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
 *       <div class="text-center mb-20">
 *         <h2 class="text-4xl md:text-5xl font-bold mb-6"
 *             style="background: linear-gradient(90deg, #1d4ed8 0%, #06b6d4 100%);
 *                    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
 *                    background-clip: text; color: transparent;">
 *         <p class="text-xl text-zinc-600 max-w-3xl mx-auto">
 *       <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
 *         <article tabindex="0" aria-label="…" class="group relative bg-white rounded-2xl p-6
 *                  group-hover:p-8 shadow-lg hover:shadow-2xl border border-slate-100">
 *           <div class="w-16 h-16 rounded-2xl flex items-center justify-center mb-6
 *                       group-hover:scale-110"
 *                style="background: linear-gradient(135deg, #2563eb 0%, #06b6d4 100%);
 *                       box-shadow: 0 10px 25px rgba(37, 99, 235, 0.25);">
 *             <svg class="w-8 h-8" fill="none" stroke="#ffffff" stroke-width="2.2" …>
 *           <h3 class="text-xl font-bold text-zinc-900 mb-4 group-hover:text-blue-700">
 *           <div class="max-h-0 opacity-0 overflow-hidden transition-all duration-300
 *                       group-hover:max-h-96 group-hover:opacity-100">
 *             <p class="text-zinc-600 leading-relaxed mb-4 pt-2">
 *             <p class="text-sm text-zinc-600 italic">
 *       <div class="text-center mt-16">
 *         <a href="#products" class="text-white px-8 py-4 rounded-full font-semibold text-lg"
 *            style="background: linear-gradient(90deg, #1d4ed8 0%, #06b6d4 100%);
 *                   box-shadow: 0 10px 25px rgba(6, 182, 212, 0.25);">
 *
 * ── WHY THE REVEAL IS A CUSTOM PROPERTY ───────────────────────────────────
 *
 * The reveal is a DESCENDANT effect: hovering the CARD opens the BODY, and
 * the icon tile scales and the title turns blue. The atomic style converter
 * rejects every nested selector but `&:hover` / `&:focus` / `&:active`, and
 * those apply to the element itself — so a card cannot reach its own
 * children.
 *
 * A CSS custom property solves it, because custom properties INHERIT: the
 * card sets them on hover, and the children read them.
 *
 *   the card   & :hover { --emifree-app-body-max: 24rem; … }
 *   the body   max-height: var(--emifree-app-body-max, 0rem);
 *
 * The collapsed state is the FALLBACK, so a card whose custom properties
 * never arrive stays collapsed rather than open.
 *
 * ── WHY THE CARD IS OPENED BY A CLICK ON A PHONE ──────────────────────────
 *
 * The classic's card carries `tabindex="0"`, so tapping it focuses it and
 * `group-focus-within` opens it. An atomic container cannot be given a
 * tabindex — the widget's schema has only `tag` and `link` — so a tap on a
 * phone would do nothing.
 *
 * The theme's `assets/js/sections/applications.js` gives the cards the
 * classic's semantics and behaviour: it makes each card focusable, labels
 * it with its own title, and toggles the same custom properties the hover
 * rule sets. On a device with a pointer the CSS hover does the opening and
 * the script only leaves the card keyboard-operable; on a touch device the
 * script does the opening.
 *
 * The text is in the DOM either way, so screen readers, search engines and
 * "find in page" all see it — the classic's own reasoning.
 *
 * @module applications-section
 */

import { el, flex, grid, heading, para, button, image, link } from './atomic.mjs';
import { CONTAINER } from './container.mjs';
import { applications as applicationsContent } from './content.mjs';
import { applications as applicationsContentDe } from './landing-content-de.mjs';
import { applications as applicationsContentEs } from './landing-content-es.mjs';

/* ------------------------------------------------------------------ *
 * Palette
 * ------------------------------------------------------------------ */

const C = {
	white: '#FFFFFF',
	zinc600: '#52525B',
	zinc900: '#18181B',
	blue700: '#1D4ED8',
	cyan600: '#06B6D4',
	slate100: '#F1F5F9',
	slate200: '#E2E8F0',
};

/**
 * The Media Library attachment ids of the six application glyphs.
 *
 * The classic renders them inline; the Elementor line has them as files in
 * `assets/icons/` — the same lucide shapes under the pipeline's own names
 * (app-cnc is the cog, app-metal the flame, app-grinding the sparkles,
 * app-bearing the wrench, app-heavy the factory, app-auto the car).
 */
const MEDIA = {
	cnc: 84,
	metal: 85,
	grinding: 86,
	bearing: 87,
	heavy: 88,
	auto: 89,
	// The CNC card's glyph is a raster file rather than a lucide stroke:
	// a bending press. It is black line art, so the tile whitens it with
	// the same filter the theme's own icons get.
	bending: 320,
};

/**
 * Build one application card.
 *
 * @param {object} card The card's content.
 * @returns {object} The card element.
 */
function buildCard(card) {
	// The glyph in the tile: a lucide SVG, or — for the CNC card — a raster
	// file, which is black line art and has to be whitened to sit on the
	// gradient tile like the others.
	const glyph = card.iconIsImage
		? image({
				id: `app-${card.id}-glyph`,
				mediaId: MEDIA[card.icon],
				size: 'full',
				props: { alt: card.iconAlt || '' },
				style: [
					'width: 32px;',
					'height: 32px;',
					'object-fit: contain;',
					'flex-shrink: 0;',
					'display: block;',
					// Black to white, keeping the alpha channel.
					'filter: brightness(0) invert(1) drop-shadow(0 1px 2px rgba(0, 0, 0, 0.2));',
				].join('\n'),
			})
		: el('e-svg', {
				id: `app-${card.id}-glyph`,
				props: { svg: { id: MEDIA[card.icon] } },
				style: [
					'width: 32px;',
					'height: 32px;',
					`color: ${C.white};`,
					'flex-shrink: 0;',
					'display: block;',
					'filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.2));',
				].join('\n'),
			});

	const tile = flex({
		id: `app-${card.id}-tile`,
		style: [
			'width: 64px;',
			'height: 64px;',
			'border-radius: 16px;',
			'display: flex;',
			'align-items: center;',
			'justify-content: center;',
			'margin: 0 0 24px;',
			`background: linear-gradient(135deg, #2563EB 0%, ${C.cyan600} 100%);`,
			'box-shadow: 0 10px 25px rgba(37, 99, 235, 0.25);',
			// The tile scales when the card is hovered — the custom property
			// carries the card's state down to it.
			'transform: scale(var(--emifree-app-icon-scale, 1));',
			'transition: transform 300ms ease;',
			'flex-shrink: 0;',
			'padding: 0;',
		].join('\n'),
		children: [glyph],
	});

	const titleNode = heading({
		id: `app-${card.id}-title`,
		tag: 'h3',
		text: card.title,
		style: [
			'font-weight: 700;',
			'font-size: 20px;',
			'line-height: 1.3;',
			`color: var(--emifree-app-title-color, ${C.zinc900});`,
			'margin: 0 0 16px;',
			'transition: color 300ms ease;',
		].join('\n'),
	});

	const descriptionNode = para({
		id: `app-${card.id}-description`,
		text: card.description,
		style: [
			'font-size: 16px;',
			'line-height: 1.625;',
			`color: ${C.zinc600};`,
			'margin: 0 0 16px;',
			'padding-top: 8px;',
		].join('\n'),
	});

	const questionNode = para({
		id: `app-${card.id}-question`,
		text: `“${card.question}”`,
		style: [
			'font-size: 14px;',
			'line-height: 1.5;',
			`color: ${C.zinc600};`,
			'font-style: italic;',
			'margin: 0;',
		].join('\n'),
	});

	const body = flex({
		id: `app-${card.id}-body`,
		props: { _cssid: `app-${card.id}-body` },
		style: [
			'display: flex;',
			'flex-direction: column;',
			'align-items: flex-start;',
			// The collapsed state is the FALLBACK, so a card whose custom
			// properties never arrive stays collapsed.
			'max-height: var(--emifree-app-body-max, 0rem);',
			'opacity: var(--emifree-app-body-opacity, 0);',
			'overflow: hidden;',
			'transition: max-height 300ms ease-out, opacity 300ms ease-out;',
			'padding: 0;',
		].join('\n'),
		children: [descriptionNode, questionNode],
	});

	return flex({
		id: `app-${card.id}-card`,
		props: { _cssid: `app-${card.id}-card` },
		style: [
			'display: flex;',
			'flex-direction: column;',
			'align-items: flex-start;',
			'position: relative;',
			`background-color: ${C.white};`,
			'border-radius: 16px;',
			'padding: 24px;',
			`border: 1px solid ${C.slate100};`,
			'box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.10), 0 4px 6px -4px rgba(0, 0, 0, 0.10);',
			'transition: padding 300ms ease, box-shadow 300ms ease, border-color 300ms ease;',
			// The card's state, published to its children through the
			// inherited custom properties.
			'--emifree-app-body-max: 0rem;',
			'--emifree-app-body-opacity: 0;',
			'--emifree-app-icon-scale: 1;',
			`--emifree-app-title-color: ${C.zinc900};`,
			'&:hover {',
			'  --emifree-app-body-max: 24rem;',
			'  --emifree-app-body-opacity: 1;',
			'  --emifree-app-icon-scale: 1.1;',
			`  --emifree-app-title-color: ${C.blue700};`,
			'  padding: 32px;',
			'  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);',
			`  border-color: ${C.slate200};`,
			'}',
		].join('\n'),
		children: [tile, titleNode, body],
	});
}

/**
 * Build the Applications section's children.
 *
 * @param {string} lang 'en' | 'de' | 'es'.
 * @returns {object[]} The section's children.
 */
export function buildApplications(lang = 'en') {
	// Each language owns its own copy.
	const a = ( { en: applicationsContent, de: applicationsContentDe, es: applicationsContentEs } )[ lang ] || applicationsContent;

	/* ---- the masthead ---- */

	const titleNode = heading({
		id: 'applications-title',
		tag: 'h2',
		text: a.title,
		style: [
			'font-weight: 700;',
			'font-size: 36px;',
			'line-height: 1.2;',
			'margin: 0 0 24px;',
			'text-align: center;',
			// The classic's gradient heading: the text is painted with the
			// gradient and the fill made transparent.
			`background: linear-gradient(90deg, ${C.blue700} 0%, ${C.cyan600} 100%);`,
			'-webkit-background-clip: text;',
			'-webkit-text-fill-color: transparent;',
			'background-clip: text;',
			'color: transparent;',
			'@media(--tablet) {',
			'  font-size: 48px;',
			'}',
		].join('\n'),
	});

	const leadNode = para({
		id: 'applications-lead',
		text: a.lead,
		style: [
			'font-size: 20px;',
			'line-height: 1.625;',
			`color: ${C.zinc600};`,
			'max-width: 768px;',
			'margin: 0 auto;',
			'text-align: center;',
		].join('\n'),
	});

	const header = flex({
		id: 'applications-header',
		style: [
			'display: flex;',
			'flex-direction: column;',
			'align-items: center;',
			// The classic's spacing after the masthead is 80px.
			'margin: 0 0 80px;',
			// Elementor's flexbox base class carries `padding: 10px`.
			'padding: 0;',
			...CONTAINER,
		].join('\n'),
		children: [titleNode, leadNode],
	});

	/* ---- the six cards ---- */

	const cardGrid = grid({
		id: 'applications-grid',
		columns: 'repeat(3, 1fr)',
		rows: 'auto',
		style: [
			'display: grid;',
			'grid-template-columns: repeat(3, 1fr);',
			'grid-template-rows: auto;',
			'gap: 32px;',
			'align-items: start;',
			// The classic's grid is a plain div inside the container, and
			// Elementor's grid base class carries `padding: 10px`.
			'padding: 0;',
			...CONTAINER,
			'@media(--tablet) {',
			'  grid-template-columns: repeat(2, 1fr);',
			'}',
			'@media(--mobile) {',
			'  grid-template-columns: 1fr;',
			'  gap: 24px;',
			'}',
		].join('\n'),
		children: a.cards.map((card) => buildCard(card)),
	});

	/* ---- the CTA ---- */

	const ctaButton = button({
		id: 'applications-cta-button',
		text: a.ctaLabel,
		href: a.ctaHref,
		style: [
			'display: inline-flex;',
			'align-items: center;',
			'justify-content: center;',
			`color: ${C.white};`,
			'font-size: 18px;',
			'font-weight: 600;',
			'line-height: 1.4;',
			'padding: 16px 32px;',
			'border-radius: 999px;',
			`background: linear-gradient(90deg, ${C.blue700} 0%, ${C.cyan600} 100%);`,
			'box-shadow: 0 10px 25px rgba(6, 182, 212, 0.25);',
			'text-decoration: none;',
			'transition: box-shadow 300ms ease;',
			'&:hover {',
			'  box-shadow: 0 14px 30px rgba(6, 182, 212, 0.35);',
			'}',
			'&:focus-visible {',
			'  outline: 2px solid #3B82F6;',
			'  outline-offset: 2px;',
			'}',
		].join('\n'),
	});

	const cta = flex({
		id: 'applications-cta',
		style: [
			'display: flex;',
			'flex-direction: row;',
			'align-items: center;',
			'justify-content: center;',
			// The classic's spacing before the CTA is 64px.
			'margin: 64px 0 0;',
			'padding: 0;',
			...CONTAINER,
		].join('\n'),
		children: [ctaButton],
	});

	return [header, cardGrid, cta];
}
