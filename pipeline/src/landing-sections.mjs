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
import { buildProducts } from './products-section.mjs';
import { buildTechnologyCards } from './technology-cards.mjs';
import { buildKnowledgeSection } from './knowledge-section.mjs';
import { buildApplications } from './applications-section.mjs';
import { buildHero } from './hero-section.mjs';
import { buildContactInfo } from './contact-section.mjs';
import manifest from './media-manifest.json' with { type: 'json' };

/* ------------------------------------------------------------------ *
 * Palette — the resolved values from tokens.mjs
 * ------------------------------------------------------------------ */

/**
 * The NAMED inline groups — exception E1 in specs/constraints.md §3.1.
 *
 * These are the only containers allowed to sit one level deeper than the
 * depth-3 rule. The landing page has one of its own: the AI-disclosure
 * badge inside the Technology card's image frame is an inline group (a brain
 * glyph and a label laid out in a row), and the frame is already L3.
 *
 * The names are listed here so the depth checker's E1 set is explicit rather
 * than empty-by-accident — `product-sections.mjs` carries the four that
 * exist there.
 */
export const E1_GROUP_NAMES = ['technology-eco-air-ai-badge'];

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

/** Card body copy — `text-slate-600 text-base`. */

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

/**
 * Build the Technology section's CHILDREN.
 *
 * The implementation lives in `technology-cards.mjs` — the two cards, side
 * by side, in the classic's own proportions. This wrapper keeps the old
 * import path working for the whole-document builder.
 *
 * @param {string} lang 'en' | 'de' | 'es'.
 * @returns {object[]} The section's children.
 */
export function buildTechnology(lang = 'en') {
	return buildTechnologyCards(lang);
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
	'technology-section': buildTechnologyCards,
	'products-section': buildProducts,
	'knowledge-section': buildKnowledgeSection,
	'applications-section': buildApplications,
	'hero-root': buildHero,
	// The contact section's info column — the heading and the three cards
	// under it. The FORM is a separate widget (an `e-form` with its own
	// server-side handling) and is not part of this.
	'contact-info': buildContactInfo,
};
