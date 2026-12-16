/**
 * The Technology section — "rows" design (proposal B).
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
 * This design keeps the classic's COPY and LINKS and replaces its geometry:
 *
 *   - each technology is a FULL-WIDTH ROW: a fixed square image on the left,
 *     the copy on the right;
 *   - the image is `object-fit: cover` in a fixed square, so it fills its
 *     box and both rows read identically;
 *   - the badge is a pill BESIDE the title, at a readable size;
 *   - the title is 28px and the claim 18px — body copy, not a caption;
 *   - the CTA is a NATIVE `e-button` with a real link, the technology's own
 *     URL. The row is no longer the anchor, so the button can be.
 *
 * Everything is a native Elementor V4 widget — `e-flexbox`, `e-grid`,
 * `e-image`, `e-heading`, `e-paragraph`, `e-button` — so the owner can edit
 * every word and swap every picture in the editor.
 *
 * @module technology-rows
 */

import { el, flex, grid, heading, para, button, image, link } from './atomic.mjs';
import { technology as technologyContent } from './content.mjs';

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
 * @param {object} tech The technology's content.
 * @returns {object} The row element.
 */
function buildRow(tech) {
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
			'flex: 0 0 320px;',
			'width: 320px;',
			'height: 320px;',
			'align-self: flex-start;',
			'overflow: hidden;',
			'border-radius: 16px;',
			`background-color: ${C.slate100};`,
			// The image is cover-fit, so it fills the square at every width.
			'@media(--mobile) {',
			'  width: 100%;',
			'  height: auto;',
			'  aspect-ratio: 16 / 9;',
			'  flex: 0 0 auto;',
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
			'padding: 6px 14px;',
			'border-radius: 9999px;',
			`background-color: ${tech.badgeBg};`,
			`color: ${tech.badgeFg};`,
			'font-size: 14px;',
			'font-weight: 600;',
			'line-height: 1.4;',
			'margin: 0 0 12px;',
		].join('\n'),
	});

	// The wordmark, under the badge.
	const logoNode = image({
		id: `technology-${mediaKey}-logo`,
		mediaId: MEDIA[`${mediaKey}-logo`],
		size: 'full',
		props: { alt: tech.logoAlt },
		style: [
			'width: auto;',
			'height: 40px;',
			'object-fit: contain;',
			'margin: 0 0 16px;',
			'display: block;',
		].join('\n'),
	});

	const titleNode = heading({
		id: `technology-${mediaKey}-title`,
		tag: 'h3',
		text: tech.title,
		style: [
			'font-weight: 700;',
			'font-size: 28px;',
			'line-height: 1.25;',
			`color: ${C.slate900};`,
			'margin: 0 0 12px;',
			'@media(--mobile) {',
			'  font-size: 24px;',
			'}',
		].join('\n'),
	});

	const claimNode = para({
		id: `technology-${mediaKey}-claim`,
		text: tech.claim,
		style: [
			'font-size: 18px;',
			'line-height: 1.55;',
			`color: ${C.slate600};`,
			'margin: 0 0 24px;',
			'max-width: 640px;',
			'@media(--mobile) {',
			'  font-size: 17px;',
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

	const copy = flex({
		id: `technology-${mediaKey}-copy`,
		style: [
			'display: flex;',
			'flex-direction: column;',
			'align-items: flex-start;',
			'justify-content: center;',
			'flex: 1 1 auto;',
			'min-width: 0;',
		].join('\n'),
		children: [badgeNode, logoNode, titleNode, claimNode, ctaNode],
	});

	return flex({
		id: `technology-${mediaKey}-row`,
		style: [
			'display: flex;',
			'flex-direction: row;',
			'align-items: flex-start;',
			'gap: 32px;',
			`background-color: ${C.white};`,
			'border: 1px solid ' + C.slate100 + ';',
			'border-radius: 24px;',
			'padding: 32px;',
			'margin: 0 0 24px;',
			'box-shadow: 0 1px 3px rgba(15,23,42,0.06);',
			'@media(--mobile) {',
			'  flex-direction: column;',
			'  gap: 24px;',
			'  padding: 24px;',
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
	const t = technologyContent;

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
			'margin: 0 0 40px;',
		].join('\n'),
		children: [titleNode, leadNode],
	});

	// The two rows.
	const rows = t.technologies.map((tech) => buildRow(tech));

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
			'max-width: 720px;',
			'margin: 40px auto 0;',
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
