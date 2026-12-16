/**
 * Atomic (V4) section builders for the Elementor LANDING page.
 *
 * ── Why this module exists ────────────────────────────────────────────────
 *
 * The six PRODUCT documents have a builder (`product-sections.mjs`). The
 * landing page (posts 72 / 135) had none: its sections were assembled by
 * one-off scripts that lived outside the repo and were never version
 * controlled. `pipeline/src/content.mjs` — the landing copy — was imported by
 * exactly one module, the drift gate's own comparator, so **nothing in the
 * repo consumed it** and a content edit changed no document.
 *
 * This module is that builder. It assembles the landing sections from
 * `content.mjs` in the shape the CLASSIC theme currently renders, so the
 * drift gate has something real to compare against.
 *
 * ── The tree grammar ──────────────────────────────────────────────────────
 *
 *   L1  section band          one per section, full-bleed background
 *   L2  inner row / grid      the section's content row
 *   L3  card / column         contains widgets only
 *
 * Maximum container depth = 3 (see `specs/constraints.md` §3.1). The
 * horizontal container is NOT a level: a section band centres its own content
 * with
 *
 *   padding: <v> max(32px, calc((100% - 1280px) / 2));
 *
 * so the band's content box IS the 1280 px container the PHP used
 * (`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`).
 *
 * ── DOM ids ───────────────────────────────────────────────────────────────
 *
 * Every element the JavaScript needs carries a fixed `_cssid`, because the
 * atomic editor drops `data-*` attributes. `_cssid` is the only working
 * anchor mechanism — the MCP's "title" field is the EDITOR title and differs
 * from the DOM id (it carries a trailing index).
 *
 * @module landing-sections
 */

import { el, flex, grid, heading, para, button, image, link } from './atomic.mjs';
import { technology as technologyContent } from './content.mjs';
import { buildProducts } from './products-section.mjs';
import { buildTechnologyRows } from './technology-rows.mjs';
import manifest from './media-manifest.json' with { type: 'json' };

/* ------------------------------------------------------------------ *
 * Palette — the resolved values from tokens.mjs
 * ------------------------------------------------------------------ */

/**
 * The NAMED inline groups — exception E1 in specs/constraints.md §3.1.
 *
 * These are the only containers allowed to sit one level deeper than the
 * depth-3 rule. The landing page has none of its own yet: the Technology
 * section's cards are L3 and hold widgets only. The names are listed here so
 * the depth checker's E1 set is explicit rather than empty-by-accident —
 * `product-sections.mjs` carries the four that exist.
 */
export const E1_GROUP_NAMES = [];

const C = {
	white: '#FFFFFF',
	slate50: '#F8FAFC',
	slate100: '#F1F5F9',
	slate200: '#E2E8F2',
	slate400: '#94A3B8',
	slate500: '#64748B',
	slate600: '#475569',
	slate700: '#334155',
	slate900: '#0F172A',
	blue50: '#EFF6FF',
	blue700: '#1D4ED8',
	blue800: '#1E40AF',
};

/* ------------------------------------------------------------------ *
 * Shared style fragments
 * ------------------------------------------------------------------ */

/**
 * A full-bleed section band whose content box is the 1280 px container.
 *
 * @param {object} [opts]
 * @param {string} [opts.bg]              background colour
 * @param {number} [opts.padTop]          desktop block padding, top
 * @param {number} [opts.padBottom]       desktop block padding, bottom
 * @param {number} [opts.padTopMobile]    mobile block padding, top
 * @param {number} [opts.padBottomMobile] mobile block padding, bottom
 * @returns {string}
 */
function band(opts = {}) {
	const {
		bg = C.white,
		padTop = 64,
		padBottom = 64,
		padTopMobile = 32,
		padBottomMobile = 32,
	} = opts;
	return [
		'display: flex;',
		'flex-direction: column;',
		`padding: ${padTop}px max(32px, calc((100% - 1280px) / 2)) ${padBottom}px;`,
		// The navigator links to these bands by id, and the sticky header is
		// 64 px tall.
		'scroll-margin-top: 80px;',
		bg ? `background-color: ${bg};` : '',
		'@media(--tablet) {',
		`  padding: ${padTop}px max(24px, calc((100% - 1280px) / 2)) ${padBottom}px;`,
		'}',
		'@media(--mobile) {',
		`  padding: ${padTopMobile}px 16px ${padBottomMobile}px;`,
		'}',
	]
		.filter(Boolean)
		.join('\n');
}

/** Section heading — `text-3xl md:text-4xl font-bold text-slate-900`. */
const H2 = [
	'font-size: 36px;',
	'font-weight: 700;',
	`color: ${C.slate900};`,
	'line-height: 1.2;',
	'margin: 0 0 16px;',
	'text-align: center;',
	'@media(--mobile) {',
	'  font-size: 30px;',
	'}',
].join('\n');

/** Section lead paragraph — `text-lg text-slate-600 max-w-3xl`. */
const LEAD = [
	'font-size: 18px;',
	`color: ${C.slate600};`,
	'line-height: 1.625;',
	'max-width: 768px;',
	'margin: 0 auto;',
	'@media(--mobile) {',
	'  font-size: 16px;',
	'}',
].join('\n');

/** Card heading — `text-xl font-bold text-slate-900`. */
const H3 = [
	'font-size: 20px;',
	'font-weight: 700;',
	`color: ${C.slate900};`,
	'line-height: 1.35;',
	'margin: 0 0 8px;',
].join('\n');

/** Card body copy — `text-slate-600 text-base`. */
const BODY = [
	'font-size: 16px;',
	`color: ${C.slate600};`,
	'line-height: 1.6;',
	'margin: 0;',
].join('\n');

/**
 * The badge pill — `inline-block px-3 py-1 rounded-full … text-xs font-semibold`.
 *
 * @param {string} bg   background colour
 * @param {string} fg   text colour
 * @returns {string}
 */
function pill(bg, fg) {
	return [
		'display: inline-block;',
		'padding: 4px 12px;',
		'border-radius: 9999px;',
		`background-color: ${bg};`,
		`color: ${fg};`,
		'font-size: 12px;',
		'font-weight: 600;',
		'margin: 0 0 12px;',
	]
		.filter(Boolean)
		.join('\n');
}

/**
 * The "Learn more" cue at the foot of a technology card.
 *
 * The classic template renders it as a SPAN, not a nested link — the card
 * itself is the link, and a nested <a> would be invalid HTML. From md up it
 * collapses to zero height and fades in on hover or keyboard focus; on phones
 * it stays in the flow, because there is no hover there.
 *
 * @param {string} label The cue text.
 * @returns {string}
 */
const LEARN_MORE = [
	'display: flex;',
	'align-items: center;',
	'gap: 8px;',
	'margin-top: 16px;',
	`color: ${C.blue700};`,
	'font-size: 14px;',
	'font-weight: 600;',
	'overflow: hidden;',
	'max-height: 24px;',
	'opacity: 1;',
	'transition: all 300ms ease;',
	'@media(--tablet) {',
	'  max-height: 0;',
	'  opacity: 0;',
	'}',
].join('\n');

/**
 * Build the Technology section's CHILDREN.
 *
 * The classic theme cut this section twice (2026-12-01 and 2026-12-07) and
 * the shape is now: a heading, a lead, TWO selector cards (one image, a
 * badge, a logo, the type of filtration, a claim, a "Learn more" cue), and a
 * CTA block at the foot. The tabbed "How it works" panels are gone.
 *
 * The SECTION ELEMENT itself is not built here: it already exists in the live
 * document, and the section is written by replacing its CHILDREN
 * (`parent_id` = the section's id, `mode` = replace_children). Building the
 * section element here as well would give it a new id and lose its cssid.
 *
 * @param {string} lang 'en' | 'de' | 'es'.
 * @returns {object[]} The section's children.
 */
export function buildTechnology(lang = 'en') {
	const t = technologyContent;
	const media = manifest.media ?? {};

	/* ---- the heading, with the accent word ---- */

	const headingNode = heading({
		id: 'technology-title',
		// The accent word is the only difference between the three parts, so
		// the heading is rendered as lead + <span> + tail — the accent keeps
		// its own colour.
		text: `${t.titleLead}<span style="color: ${C.blue700}">${t.titleAccent}</span>${t.titleTail}`,
		style: H2,
	});

	const leadNode = para({
		id: 'technology-lead',
		text: t.lead,
		style: LEAD,
	});

	/* ---- the two selector cards ---- */

	const cards = t.technologies.map((tech, index) => {
		const key = `technology-card-${tech.id}`;

		// The card image. Its alt text lives on the ATTACHMENT (an atomic
		// image with an id source ignores the widget's own alt).
		const imageNode = image({
			id: `${key}-image`,
			mediaId: media[`${tech.id}-card-image`]?.id,
			size: 'full',
			props: { alt: tech.cardImageAlt },
			style: [
				'width: 100%;',
				'height: 100%;',
				'object-fit: contain;',
			].join('\n'),
		});

		const badgeNode = para({
			id: `${key}-badge`,
			text: tech.badge,
			style: pill(tech.badgeBg, tech.badgeFg),
		});

		const logoNode = image({
			id: `${key}-logo`,
			mediaId: media[`${tech.id}-logo`]?.id,
			size: 'full',
			props: { alt: tech.logoAlt },
			style: [
				'width: auto;',
				'height: 44px;',
				'object-fit: contain;',
				'margin: 0 0 12px;',
			].join('\n'),
		});

		const titleNode = heading({
			id: `${key}-title`,
			tag: 'h3',
			text: tech.title,
			style: H3,
		});

		const claimNode = para({
			id: `${key}-claim`,
			text: tech.claim,
			style: BODY,
		});

		const learnMoreNode = para({
			id: `${key}-learn-more`,
			text: tech.learnMoreLabel,
			style: LEARN_MORE,
		});

		// The card is ONE link. The classic template wraps the whole card in
		// an <a>, and the "Learn more" cue is a span inside it.
		//
		// The card is L3 and holds WIDGETS ONLY (constraints.md §3.1), so the
		// classic template's two-column split cannot be reproduced with a
		// nested container per column. The rule's own answer is to make the
		// card itself a GRID — a grid is ONE element, and its children are
		// the widgets of each column:
		//
		//   L3  e-flexbox (the card, display:grid)
		//         e-image            <- the media column's widget
		//         e-paragraph        <- the badge
		//         e-image            <- the logo
		//         e-heading          <- the type of filtration
		//         e-paragraph        <- the claim
		//         e-paragraph        <- the "Learn more" cue
		//
		// The two columns are then placed with grid-column, so the visual
		// result matches the classic two-column card without a fourth level.
		const copyWidgets = [badgeNode, logoNode, titleNode, claimNode, learnMoreNode];

		const children = [imageNode, ...copyWidgets];

		return el('e-flexbox', {
			id: key,
			props: { link: link(tech.url) },
			style: [
				'display: grid;',
				'grid-template-columns: 1.15fr 1fr;',
				'align-items: center;',
				'gap: 20px;',
				`background-color: ${C.white};`,
				'border-radius: 24px;',
				'border: 1px solid #F1F5F9;',
				'padding: 24px;',
				'box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);',
				'transition: all 300ms ease;',
				'@media(--mobile) {',
				'  grid-template-columns: 1fr;',
				'}',
			].join('\n'),
			children,
		});
	});

	const cardsGrid = grid({
		id: 'technology-cards',
		columns: 'repeat(2, 1fr)',
		rows: 'auto',
		style: [
			'gap: 24px;',
			'margin: 0 0 40px;',
			'@media(--tablet) {',
			'  grid-template-columns: repeat(1, 1fr);',
			'}',
		].join('\n'),
		children: cards,
	});

	/* ---- the CTA block ---- */

	const ctaTitle = heading({
		id: 'technology-cta-title',
		tag: 'h3',
		text: t.ctaTitle,
		style: [
			'font-size: 30px;',
			'font-weight: 700;',
			`color: ${C.slate900};`,
			'line-height: 1.2;',
			'margin: 0 0 24px;',
			'@media(--mobile) {',
			'  font-size: 24px;',
			'}',
		].join('\n'),
	});

	const ctaButton = button({
		id: 'technology-cta-button',
		text: t.ctaPrimaryLabel,
		props: { dataEmifreeInquiry: 'technology' },
		style: [
			'display: inline-flex;',
			'align-items: center;',
			'justify-content: center;',
			`border: 1px solid ${C.slate200};`,
			`background-color: ${C.white};`,
			`color: ${C.slate800};`,
			'font-weight: 500;',
			'font-size: 16px;',
			'padding: 14px 24px;',
			'min-height: 44px;',
			'border-radius: 9999px;',
			'transition: background-color 150ms ease;',
			'&:hover {',
			`  background-color: ${C.slate50};`,
			'}',
		].join('\n'),
	});

	const ctaCard = flex({
		id: 'technology-cta-card',
		style: [
			'display: flex;',
			'flex-direction: column;',
			'align-items: center;',
			'max-width: 896px;',
			'margin: 0 auto;',
			`background-color: ${C.blue50};`,
			'border-radius: 24px;',
			'box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);',
			'padding: 24px;',
		].join('\n'),
		children: [ctaTitle, ctaButton],
	});

	/* ---- the section's children ---- */

	// The section ELEMENT already exists in the live document, and the section
	// is written by replacing its children. So what is returned here is the
	// section's CONTENT — the heading block, the cards grid and the CTA card —
	// and the band style is applied by the caller to the existing element.
	//
	// The heading block and the cards are siblings inside the band. The band is
	// the L1, and its children are L2 — so the heading block is an L2 too, and
	// the cards grid is an L2.

	return [
		flex({
			id: 'technology-header',
			style: [
				'display: flex;',
				'flex-direction: column;',
				'align-items: center;',
				'margin: 0 0 32px;',
			].join('\n'),
			children: [headingNode, leadNode],
		}),
		cardsGrid,
		ctaCard,
	];
}

/**
 * The band style for each section.
 *
 * The section ELEMENT lives in the live document, so its background and
 * padding are not rebuilt with the content — they are applied to the existing
 * element by the caller. The map is here so that the caller can style the
 * element it is replacing the children of.
 */
export const SECTION_BANDS = {
	technology: band({ bg: C.slate50, padTop: 40, padBottom: 40 }),
};

/**
 * The landing page's sections, by the EDITOR TITLE the live document uses.
 *
 * The key is the editor title, because that is what
 * `scripts/landing-section-ids.php` looks the element up by.
 */
export const buildSections = {
	// The editor title in the live document (post 72 / 135).
	'technology-section': buildTechnologyRows,
	'products-section': buildProducts,
};
