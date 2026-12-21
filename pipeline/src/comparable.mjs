/**
 * Comparable export of the pipeline's content — the pipeline side of the
 * drift gate.
 *
 * The drift gate compares the CLASSIC theme's copy (the specification) against
 * the pipeline's copy (the transcription). Both sides are flattened to SETS OF
 * COPY STRINGS per section, because the two use different key names — the
 * classic uses `badge_bg`, the pipeline `badgeBg` — so a key-by-key diff would
 * be noise.
 *
 * The gate then diffs the sets in BOTH directions:
 *
 *   only in classic   the site has copy the pipeline never picked up
 *   only in pipeline  the pipeline still carries copy the site has dropped
 *
 * The second direction is what catches the Technology section: the classic cut
 * the "How it works" panels on 2026-12-01, and the pipeline still had
 * `processTitle: 'How ECO AIR Works'`.
 *
 * IMPORTANT: the normalizer below is shared with the classic side — the gate
 * imports `normalizeCopy` from here and applies it to BOTH sides. If the two
 * sides used different filters, every difference would be a false positive.
 */

import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { hero, products, applications, technology, knowledge, contact } from './content.mjs';
import {
	technology as technologyDe,
	products as productsDe,
	knowledge as knowledgeDe,
	applications as applicationsDe,
} from './landing-content-de.mjs';
import {
	technology as technologyEs,
	products as productsEs,
	knowledge as knowledgeEs,
	applications as applicationsEs,
	hero as heroEs,
	contact as contactEs,
} from './landing-content-es.mjs';
import { PRODUCTS, NAV_LABELS } from './product-content.mjs';
import { PRODUCTS_DE, NAV_LABELS_DE } from './product-content-de.mjs';

const REPO = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

/**
 * Values that are NOT copy, and would only add noise to the diff.
 *
 * - URLs and paths: the classic stubs home_url() to a machine-independent
 *   value, the pipeline carries real paths; and neither is copy.
 * - Tailwind utility classes and gradient definitions: styling, not copy.
 *   (`h-11`, `bg-amber-100`, `from-blue-600 to-cyan-700`)
 * - Asset filenames and icon identifiers: `Step3_clean.webp`, `mb_svg.svg`,
 *   `map-pin`, `cog`. These are KEYS, not copy — they are the same on both
 *   sides and would otherwise drown the signal.
 * - Colour values, bare numbers.
 */
const NOISE = [
	/^https?:\/\//i,
	/^[a-z0-9-]+:\/\//i,
	// A URL: a path, or a fragment. The classic's hrefs are not copy, and
	// the applications section's own CTA points at "#products".
	/^\/[-a-z0-9_/]*$/i,
	/^#[-\w\/]*$/,
	/\.(webp|png|jpe?g|svg|gif|mp4|webm|pdf|avif)$/i,
	/^(h|w|text|bg|border|rounded|flex|grid|gap|p|px|py|m|mx|my|absolute|relative|inline|block|max|min)-[a-z0-9./-]+$/i,
	// Tailwind gradient definitions: "from-blue-600 to-cyan-700".
	/^from-[a-z]+-\d+ to-[a-z]+-\d+$/i,
	/^(via|from|to)-[a-z]+-\d+$/i,
	/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/i, // a bare lowercase identifier: map-pin, cog, cnc
	/^#[0-9a-f]{3,8}$/i,
	/^[\d\s.,%]+$/,
	// CSS values, not copy: the classic's Spanish templates carry inline
	// styles the English and German ones express as Tailwind classes —
	// `clamp(28px, 4.5vw, 50px)` and friends. Same reasoning as the
	// Tailwind classes above: styling, not words.
	/^(clamp|calc|min|max|var|env|cubic-bezier|linear-gradient|radial-gradient|translate[A-Za-z]*|rotate|skew|scale)\(/i,
];

/**
 * Normalize one value into a copy string, or null when it is not copy.
 *
 * @param {*} value Candidate value.
 * @returns {string|null}
 */
export function normalizeCopy(value) {
	if (typeof value !== 'string') return null;
	const s = value
		.replace(/<[^>]*>/g, '') // strip HTML: `<strong>x</strong>` -> `x`
		// Decode the entities both sides use, so `&amp;` (the pipeline's
		// stored form) and `&` (the classic's rendered form) compare equal.
		// The classic template writes `&amp;` inside a PHP array and the
		// extractor decodes it; the pipeline stores the encoded string.
		.replace(/&amp;/gi, '&')
		.replace(/&quot;/gi, '"')
		.replace(/&#0?39;|&apos;/gi, "'")
		.replace(/&nbsp;/gi, ' ')
		.replace(/&[a-z]+;/gi, ' ') // strip any other entity
		.replace(/\s+/g, ' ')
		.trim();
	if (s.length < 2) return null;
	if (NOISE.some((re) => re.test(s))) return null;
	return s;
}

/**
 * Flatten a value into the set of copy strings it contains.
 *
 * @param {*} node Value to walk.
 * @returns {string[]} Sorted, normalized strings.
 */
export function stringsOf(node) {
	const out = new Set();
	const walk = (n) => {
		const s = normalizeCopy(n);
		if (s !== null) {
			out.add(s);
			return;
		}
		if (n === null || n === undefined) return;
		if (typeof n !== 'object') return;
		if (Array.isArray(n)) {
			n.forEach(walk);
			return;
		}
		Object.values(n).forEach(walk);
	};
	walk(node);
	return [...out].sort();
}

/**
 * The pipeline's content, as section-keyed string sets.
 *
 * Section names match the classic extractor's names so the two can be diffed
 * directly. The product lines are split per product (mechanical / electrostatic
 * / dust) because the classic theme exposes them per product too — the
 * extractor emits `products.mechanical`, `products.electrostatic`,
 * `products.dust`.
 *
 * @returns {Record<string, string[]>}
 */
export function toComparable() {
	const out = {
		hero: stringsOf(hero),
		technology: stringsOf(technology),
		applications: stringsOf(applications),
		contact: stringsOf(contact),
		products: stringsOf(products),
	};

	/*
	 * The knowledge module carries copy from TWO different surfaces, and the
	 * classic theme keeps them in two different files:
	 *
	 *   the LANDING section   template-parts/section-knowledge.php
	 *                          title, lead, the chip row, the featured
	 *                          article, Our Story, Our Mission, the clients
	 *                          strip
	 *   the KNOWLEDGE HUB     template-parts/page-knowledge-about.php,
	 *   sub-pages             -downloads.php, -insights.php, -tools.php
	 *                          "Trusted by Industry Leaders", "View All
	 *                          Articles", "Need Custom Documentation?", the
	 *                          brochure list
	 *
	 * Comparing them as one section makes every hub string look like landing
	 * drift. They are compared separately, against the classic file each one
	 * actually comes from.
	 */
	out.knowledge = stringsOf({
		titleLead: knowledge.titleLead,
		titleAccent: knowledge.titleAccent,
		title: knowledge.title,
		lead: knowledge.lead,
		featuredTitle: knowledge.featuredTitle,
		chips: knowledge.chips,
		feature: knowledge.feature,
		story: knowledge.story,
		mission: knowledge.mission,
		clientsTitle: knowledge.clientsTitle,
		clients: knowledge.clients,
		// The classic's landing section still carries the brochures panel's
		// call to action, hidden — its content now lives on the dedicated
		// downloads page the "Brochures" chip links to. The pipeline's
		// module carries the same copy (it is the hub's), so the landing
		// surface compares the same strings the classic's markup holds.
		customDocTitle: knowledge.customDocTitle,
		customDocLead: knowledge.customDocLead,
		customDocCta: knowledge.customDocCta,
	});

	/*
	 * The Knowledge HUB's own copy — the parts of the module that belong to
	 * the hub's sub-pages rather than to the landing section: the "View All
	 * Articles" link, the "Open Our Free Engineering Tools" CTA and the
	 * "Product Brochures" heading.
	 *
	 * The hub PAGES themselves (page-knowledge-insights.php and friends) are
	 * separate routes with their own copy, and the landing section renders
	 * none of it — so the gate compares the hub's module copy against the
	 * hub's module copy, not against the sub-page templates.
	 */
	out['knowledge-hub'] = stringsOf({
		ctaLabel: knowledge.ctaLabel,
		ctaHref: knowledge.ctaHref,
		viewAllLabel: knowledge.viewAllLabel,
		viewAllHref: knowledge.viewAllHref,
		brochuresTitle: knowledge.brochuresTitle,
		customDocTitle: knowledge.customDocTitle,
		customDocLead: knowledge.customDocLead,
		customDocCta: knowledge.customDocCta,
		customDocHref: knowledge.customDocHref,
	});

	// The catalogue PDF list — pure data on the classic side too.
	out.catalogue = stringsOf(knowledge.brochures ?? []);

	// The nav labels: EN from the product module, DE from its counterpart.
	out.nav = stringsOf([...Object.values(NAV_LABELS), ...Object.values(NAV_LABELS_DE)]);

	// The German LANDING page is not a translated module — it is a copy map
	// applied to a copy of the EN document (specs/de-landing-map.json). Its
	// German strings are therefore the pipeline's German landing content, and
	// they must be compared against the classic theme's German templates.
	out['landing-de'] = stringsOf(deLandingMap());

	/*
	 * The copy map is RETIRED. A German section that owns its own module is
	 * compared against the classic's German template in its own bucket, so
	 * the gate checks the German section's copy rather than the map's.
	 *
	 * Each of these sections graduates out of the `landing-de` catch-all as
	 * it is migrated — see `ownedDeSections()`.
	 */
	out['technology-de'] = stringsOf(technologyDe);
	out['products-de'] = stringsOf(productsDe);
	out['knowledge-de'] = stringsOf(knowledgeDe);
	out['applications-de'] = stringsOf(applicationsDe);

	// The classic theme also serves Spanish, and the pipeline now does too:
	// the Spanish landing copy lives in its own module (the classic's
	// Spanish templates are a self-contained translation), so the gate
	// compares it against the classic's Spanish templates.
	out['landing-es'] = stringsOf( [
		heroEs,
		productsEs,
		applicationsEs,
		technologyEs,
		knowledgeEs,
		contactEs,
	] );

	// Per product line, so the gate can point at ONE product. The key shapes
	// match the classic extractor's: `products-mechanical` / `products-mechanical-de`.
	for (const p of PRODUCTS) {
		out[`products-${p.slug}`] = stringsOf(p);
	}
	for (const p of PRODUCTS_DE) {
		out[`products-${p.slug}-de`] = stringsOf(p);
	}

	return out;
}

/**
 * The German landing copy map — the pipeline's German landing content.
 *
 * @returns {string[]}
 */
function deLandingMap() {
	const file = join(REPO, 'specs', 'de-landing-map.json');
	if (!existsSync(file)) return [];
	const map = JSON.parse(readFileSync(file, 'utf8'));
	return [...Object.values(map.strings ?? {}), ...Object.values(map.links ?? {})];
}

/**
 * The German sections the pipeline owns a content module for.
 *
 * The copy map is retired: each German section is now built from its own
 * module, and the classic's German template is the specification for it. A
 * section listed here is compared against the classic's German template in
 * its own `<section>-de` bucket, instead of the `landing-de` catch-all that
 * holds the sections still carried by the map.
 *
 * Add a section here when its German module is written.
 *
 * @returns {Set<string>}
 */
export function ownedDeSections() {
	return new Set(['technology-de', 'products-de', 'knowledge-de', 'applications-de']);
}

/**
 * The pipeline's copy strings, per section — the shape the gate consumes.
 *
 * @returns {Record<string, string[]>}
 */
export function comparableBySection() {
	return toComparable();
}
