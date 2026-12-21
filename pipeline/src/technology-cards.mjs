/**
 * The Technology section — the two cards, side by side.
 *
 * ── WHY THIS IS THE CLASSIC'S LAYOUT ──────────────────────────────────────
 *
 * The classic theme lays the two technologies out SIDE BY SIDE:
 *
 *   <div class="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 mb-10">
 *     <a class="group block bg-white rounded-3xl shadow-xl p-6 border border-slate-100">
 *       <div class="grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-5 items-center">
 *         <figure class="relative rounded-2xl overflow-hidden bg-slate-100 aspect-[4/3] … p-2">
 *           [the AI badge]
 *           <img class="w-full h-full object-contain p-6">
 *         </figure>
 *         <div>
 *           <span class="… px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold mb-3">
 *           <img class="h-11 w-auto mb-3">        <!-- the wordmark -->
 *           <h3 class="text-xl font-bold text-slate-900">
 *           <p class="text-slate-600 text-base mt-2">
 *           <span class="… text-sm font-semibold text-blue-700">Learn more →</span>
 *         </div>
 *       </div>
 *     </a>
 *   </div>
 *
 * Everything here follows that: the two-column grid, the 1.15fr / 1fr inner
 * split, the 4:3 image panel on a slate-100 mat with the photo CONTAINED
 * (never cropped), the badge pill, the wordmark, and the CTA.
 *
 * ── WHY IT WAS NOT A STACK OF FULL-WIDTH ROWS ────────────────────────────
 *
 * It was, for a while — first as "rows", then as an overlapping deck of
 * 1216px-wide cards. Both put the same content across the full container
 * width, which left a 290px void beside the copy and ran the card's edges
 * into the viewport. Side by side, each card is ~592px and the proportions
 * are the classic's own.
 *
 * A stack also CROPPED the EARIA photograph: the deck's frame was a square
 * with `object-fit: cover`, which cut ~25% off it. The classic's panel is
 * 4:3 with `object-fit: contain`, so the whole photo shows.
 *
 * ── WHAT IS DELIBERATELY DIFFERENT ────────────────────────────────────────
 *
 * The classic's card is an `<a>` — the WHOLE card is the link — and its
 * "Learn more" cue is a decorative span that fades in on hover. Here the
 * card is a container and the CTA is a NATIVE `e-button` carrying the link:
 *
 *   - the owner can SEE and edit the button in the editor;
 *   - it is a real link with a 44px touch target, rather than a cue that
 *     only appears on hover (and never on a touch screen);
 *   - a button inside an `<a>` would be invalid HTML, so the card cannot
 *     be a link AND carry one.
 *
 * The wording is the classic's: "Learn more →" / "Mehr anzeigen →".
 *
 * @module technology-cards
 */

import { el, flex, grid, heading, para, button, image, link } from './atomic.mjs';
import { CONTAINER } from './container.mjs';
import { technology as technologyContent } from './content.mjs';
import { technology as technologyContentDe } from './landing-content-de.mjs';
import { technology as technologyContentEs } from './landing-content-es.mjs';

/* ------------------------------------------------------------------ *
 * Palette
 * ------------------------------------------------------------------ */

const C = {
	white: '#FFFFFF',
	slate100: '#F1F5F9',
	slate300: '#CBD5E1',
	slate600: '#475569',
	slate800: '#1E293B',
	slate900: '#0F172A',
	blue50: '#EFF6FF',
	blue700: '#1D4ED8',
};

/**
 * The Media Library attachment ids.
 *
 * The card images and the wordmarks, plus the AI badge's brain glyph.
 */
const MEDIA = {
	'eco-air-card-image': 272,
	'earia-card-image': 273,
	'eco-air-logo': 274,
	'earia-logo': 275,
	'ai-badge-icon': 302,
};

/**
 * The AI-disclosure badge.
 *
 * The classic renders it as an absolutely positioned pill in the bottom-left
 * of the image panel: `left: 10px; bottom: 10px`, a translucent capsule over
 * the media so the picture shows through, a brain disc, and the label.
 *
 * The classic's `assets/css/ai-disclosure.css` does not exist in the
 * Elementor line, so the styles are written inline here — the capsule, the
 * disc and the text halo are all plain CSS on the element.
 *
 * The badge rides on the ECO AIR card only: that artwork is AI-generated,
 * and the EARIA photograph is real.
 *
 * @param {object} tech The technology's content.
 * @param {string} lang 'en' | 'de'.
 * @returns {object} The badge element.
 */
function buildAiBadge(tech, lang) {
	if (!tech.aiGenerated) return null;

	const label = ( { en: 'AI-generated', de: 'KI-generiert', es: 'Generado con IA' } )[ lang ] || 'AI-generated';

	const iconNode = el('e-svg', {
		id: `technology-${tech.id}-badge-icon`,
		props: { svg: { id: MEDIA['ai-badge-icon'] } },
		style: [
			'width: 20px;',
			'height: 20px;',
			'flex: 0 0 20px;',
			'padding: 2px;',
			'border-radius: 999px;',
			'background: radial-gradient(circle at 32% 26%, rgba(140, 147, 160, 0.38) 0%, rgba(58, 63, 71, 0.38) 52%, rgba(27, 30, 35, 0.38) 100%);',
			'box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.28), 0 1px 2px rgba(0, 0, 0, 0.40);',
			`color: ${C.white};`,
			// SVG strokes take no text-shadow, so the halo on the glyph is a
			// drop-shadow filter instead.
			'filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.85));',
			'display: block;',
		].join('\n'),
	});

	const textNode = para({
		id: `technology-${tech.id}-badge-text`,
		text: label,
		style: [
			'display: block;',
			`color: ${C.white};`,
			'font-size: 10px;',
			'font-weight: 800;',
			'letter-spacing: 0.09em;',
			'line-height: 1;',
			'text-transform: uppercase;',
			'white-space: nowrap;',
			'text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85), 0 0 4px rgba(0, 0, 0, 0.55);',
			'margin: 0;',
		].join('\n'),
	});

	return flex({
		id: `technology-${tech.id}-ai-badge`,
		style: [
			'position: absolute;',
			'left: 10px;',
			'bottom: 10px;',
			'z-index: 25;',
			'display: inline-flex;',
			'align-items: center;',
			'gap: 7px;',
			'padding: 3px 11px 3px 3px;',
			'border-radius: 999px;',
			// The 80% transparent capsule: the media shows through, so the
			// badge never competes with the picture it labels.
			'background: linear-gradient(180deg, rgba(52, 58, 66, 0.12) 0%, rgba(27, 30, 35, 0.12) 100%);',
			'border: 1px solid rgba(255, 255, 255, 0.22);',
			'box-shadow: 0 1px 4px rgba(0, 0, 0, 0.22);',
			// The whole badge shrinks into its corner, so it never drifts
			// away from the edge it is anchored to.
			'transform: scale(0.7);',
			'transform-origin: left bottom;',
			'pointer-events: none;',
			'user-select: none;',
			'@media(--mobile) {',
			'  transform: scale(0.85);',
			'}',
		].join('\n'),
		children: [iconNode, textNode],
	});
}

/**
 * Build one technology card.
 *
 * @param {object} tech  The technology's content.
 * @param {string} lang  'en' | 'de'.
 * @returns {object} The card element.
 */
function buildCard(tech, lang) {
	const mediaKey = tech.id;

	// The image panel: a 4:3 slate-100 mat, the photo CONTAINED so it is
	// never cropped, and the AI badge in its bottom-left corner.
	const imageNode = image({
		id: `technology-${mediaKey}-image`,
		mediaId: MEDIA[`${mediaKey}-card-image`],
		size: 'full',
		props: { alt: tech.cardImageAlt },
		style: [
			'width: 100%;',
			'height: 100%;',
			'object-fit: contain;',
			// No padding on the image: the panel's own slate-100 background
			// IS the mat, and `object-fit: contain` leaves the slack on the
			// slack axis. A padded image would shrink the photo inside that
			// slack — the classic's reference artwork shows the photo at
			// nearly the full height of the panel.
			'padding: 0;',
			'display: block;',
		].join('\n'),
	});

	const badge = buildAiBadge(tech, lang);

	const imageFrame = flex({
		id: `technology-${mediaKey}-media`,
		style: [
			'position: relative;',
			'flex: 1.15 1 0;',
			'min-width: 0;',
			`background-color: ${C.slate100};`,
			'border-radius: 16px;',
			'overflow: hidden;',
			'aspect-ratio: 4 / 3;',
			'display: flex;',
			'align-items: center;',
			'justify-content: center;',
			// Elementor's flexbox base class carries `padding: 10px`; left
			// alone it would shrink the panel's content box, and the mat
			// around the photo would not be the size the classic renders.
			// The 4px is the rim the classic's own figure padding leaves —
			// the rest of the mat is the slack `object-fit: contain` leaves
			// on the slack axis.
			'padding: 4px;',
			'@media(--mobile) {',
			'  flex: 0 0 auto;',
			'  width: 100%;',
			'}',
		].join('\n'),
		children: badge ? [imageNode, badge] : [imageNode],
	});

	// The badge pill above the wordmark.
	const badgeNode = para({
		id: `technology-${mediaKey}-badge`,
		text: tech.badge,
		style: [
			'display: inline-block;',
			'padding: 3px 12px;',
			'border-radius: 999px;',
			`background-color: ${tech.badgeBg};`,
			`color: ${tech.badgeFg};`,
			'font-size: 12px;',
			'font-weight: 600;',
			'line-height: 1.5;',
			'margin: 0 0 12px;',
		].join('\n'),
	});

	// The wordmark. The canonical height is PER WORDMARK: the ECO AIR motif
	// fills only 65.6% of its box and the EARIA motif 98.2%, so at the same
	// height the EARIA letters render about 50% taller. The classic's
	// `h-11` / `h-7` pair (44px / 28px) makes the LETTERS the same size.
	const logoNode = image({
		id: `technology-${mediaKey}-logo`,
		mediaId: MEDIA[`${mediaKey}-logo`],
		size: 'full',
		props: { alt: tech.logoAlt },
		style: [
			'width: auto;',
			`height: ${tech.logoHeightPx ?? 36}px;`,
			'object-fit: contain;',
			'margin: 0 0 12px;',
			'display: block;',
		].join('\n'),
	});

	const titleNode = heading({
		id: `technology-${mediaKey}-title`,
		tag: 'h3',
		text: tech.title,
		style: [
			'font-weight: 700;',
			'font-size: 20px;',
			'line-height: 1.25;',
			`color: ${C.slate900};`,
			'margin: 0;',
		].join('\n'),
	});

	const claimNode = para({
		id: `technology-${mediaKey}-claim`,
		text: tech.claim,
		style: [
			'font-size: 16px;',
			'line-height: 1.55;',
			`color: ${C.slate600};`,
			'margin: 8px 0 0;',
		].join('\n'),
	});

	// The CTA: a NATIVE e-button carrying the technology's own URL, in the
	// classic's own wording and colour.
	const ctaNode = button({
		id: `technology-${mediaKey}-cta`,
		text: `${tech.ctaLabel} →`,
		href: tech.url,
		style: [
			'display: inline-flex;',
			'align-items: center;',
			'justify-content: flex-start;',
			`color: ${C.blue700};`,
			'font-size: 14px;',
			'font-weight: 600;',
			'line-height: 1.4;',
			'background-color: transparent;',
			'border: 0;',
			'border-radius: 0;',
			'padding: 10px 0;',
			'min-height: 44px;',
			'margin: 16px 0 0;',
			'text-decoration: none;',
			'text-align: left;',
			'transition: color 150ms ease;',
			'&:hover {',
			'  color: #1E40AF;',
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
			'flex: 1 1 0;',
			'min-width: 0;',
			// Elementor's flexbox base class carries `padding: 10px`.
			'padding: 0;',
		].join('\n'),
		children: [badgeNode, logoNode, titleNode, claimNode, ctaNode],
	});

	return flex({
		id: `technology-${mediaKey}-card`,
		style: [
			'display: flex;',
			'flex-direction: row;',
			'align-items: center;',
			'gap: 20px;',
			`background-color: ${C.white};`,
			'border: 1px solid ' + C.slate100 + ';',
			'border-radius: 24px;',
			'padding: 24px;',
			'box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.10), 0 8px 10px -6px rgba(0, 0, 0, 0.10);',
			'transition: box-shadow 300ms ease;',
			'&:hover {',
			'  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);',
			'}',
			'@media(--mobile) {',
			'  flex-direction: column;',
			'  gap: 16px;',
			'  padding: 20px;',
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
export function buildTechnologyCards(lang = 'en') {
	// Each language owns its own copy. The German document is NOT a copy of
	// the English one with a string map applied: it is built from the German
	// module, and the classic's German template is the specification.
	const t = ( { en: technologyContent, de: technologyContentDe, es: technologyContentEs } )[ lang ] || technologyContent;

	const titleNode = heading({
		id: 'technology-title',
		tag: 'h2',
		// The accent word is a span inside the heading's inline HTML, and
		// Elementor's sanitizer strips a `style` attribute from it — so the
		// colour comes from the theme's landing-elementor.css, which
		// targets this heading's `_cssid` (rendered as its DOM id).
		props: { _cssid: 'technology-title' },
		text: `${t.titleLead}<span>${t.titleAccent}</span>${t.titleTail}`,
		style: [
			'font-weight: 700;',
			'font-size: 30px;',
			'line-height: 1.2;',
			`color: ${C.slate900};`,
			'margin: 0 0 16px;',
			'text-align: center;',
			'@media(--tablet) {',
			'  font-size: 36px;',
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
			'margin: 0 auto;',
			'text-align: center;',
			'@media(--tablet) {',
			'  font-size: 20px;',
			'}',
		].join('\n'),
	});

	const header = flex({
		id: 'technology-header',
		style: [
			'display: flex;',
			'flex-direction: column;',
			'align-items: center;',
			// The section's own gap between its children is 80px; the
			// classic's spacing after the header is 32px. The negative
			// margin cancels the difference — the section element itself is
			// not rebuilt, so its gap cannot be changed from here.
			'margin: 0 0 -48px;',
			// Elementor's flexbox base class carries `padding: 10px`.
			'padding: 0;',
			...CONTAINER,
		].join('\n'),
		children: [titleNode, leadNode],
	});

	// The two cards, side by side.
	const cardGrid = grid({
		id: 'technology-cards',
		columns: 'repeat(2, 1fr)',
		rows: 'auto',
		style: [
			'display: grid;',
			'grid-template-columns: repeat(2, 1fr);',
			'grid-template-rows: auto;',
			'gap: 32px;',
			// The classic's spacing after the cards is 40px.
			'margin: 0 0 -40px;',
			// Elementor's grid base class carries `padding: 10px`.
			'padding: 0;',
			...CONTAINER,
			'@media(--mobile) {',
			'  grid-template-columns: 1fr;',
			'  gap: 24px;',
			'}',
		].join('\n'),
		children: t.technologies.map((tech) => buildCard(tech, lang)),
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
			'margin: 0 0 24px;',
			'@media(--tablet) {',
			'  font-size: 30px;',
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
			`background-color: ${C.white};`,
			`border: 1px solid ${C.slate300};`,
			`color: ${C.slate800};`,
			'font-size: 16px;',
			'font-weight: 500;',
			'line-height: 1.4;',
			'padding: 14px 24px;',
			'min-height: 44px;',
			'border-radius: 999px;',
			'text-decoration: none;',
			'transition: background-color 150ms ease;',
			'&:hover {',
			'  background-color: #F8FAFC;',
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
			'max-width: 896px;',
			'margin: 0 auto;',
			`background-color: ${C.blue50};`,
			'border-radius: 24px;',
			'box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.10), 0 8px 10px -6px rgba(0, 0, 0, 0.10);',
			'padding: 24px;',
			'@media(--tablet) {',
			'  padding: 32px;',
			'}',
		].join('\n'),
		children: [ctaTitle, ctaButton],
	});

	return [header, cardGrid, ctaCard];
}
