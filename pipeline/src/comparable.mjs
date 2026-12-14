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
	/^\/[-a-z0-9_/]*$/i,
	/\.(webp|png|jpe?g|svg|gif|mp4|webm|pdf|avif)$/i,
	/^(h|w|text|bg|border|rounded|flex|grid|gap|p|px|py|m|mx|my|absolute|relative|inline|block|max|min)-[a-z0-9./-]+$/i,
	// Tailwind gradient definitions: "from-blue-600 to-cyan-700".
	/^from-[a-z]+-\d+ to-[a-z]+-\d+$/i,
	/^(via|from|to)-[a-z]+-\d+$/i,
	/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/i, // a bare lowercase identifier: map-pin, cog, cnc
	/^#[0-9a-f]{3,8}$/i,
	/^[\d\s.,%]+$/,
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
		.replace(/&[a-z]+;/gi, ' ') // strip entities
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

	// The knowledge section's copy lives in content.mjs; the classic side
	// reads it from the database (blog posts), so it is compared only where
	// both sides have literal copy.
	out.knowledge = stringsOf(knowledge);

	// The nav labels: EN from the product module, DE from its counterpart.
	out.nav = stringsOf([...Object.values(NAV_LABELS), ...Object.values(NAV_LABELS_DE)]);

	// The German LANDING page is not a translated module — it is a copy map
	// applied to a copy of the EN document (specs/de-landing-map.json). Its
	// German strings are therefore the pipeline's German landing content, and
	// they must be compared against the classic theme's German templates.
	out['landing-de'] = stringsOf(deLandingMap());

	// The classic theme also serves Spanish. The pipeline has no Spanish
	// landing content at all — that is a real gap, reported by the gate as a
	// missing section rather than hidden.
	out['landing-es'] = [];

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
 * The pipeline's copy strings, per section — the shape the gate consumes.
 *
 * @returns {Record<string, string[]>}
 */
export function comparableBySection() {
	return toComparable();
}
