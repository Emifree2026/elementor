/**
 * Build a `build-composition` payload for ONE section of the landing page.
 *
 *   node pipeline/build-landing-section.mjs technology en
 *   node pipeline/build-landing-section.mjs technology de
 *
 * Writes the payload to `pipeline/out/section-technology-en.json`.
 *
 * ── WHY THIS IS SEPARATE FROM build-landing.mjs ────────────────────────────
 *
 * `build-landing.mjs` builds the WHOLE document and is applied with
 * `parent_id: 'document'`. That is right for the product pages, where one
 * document IS the page. It is CATASTROPHIC for the landing page, whose
 * document carries six sections: on 2026-12-14 it replaced all six with one.
 *
 * This builder emits only the SECTION's children, and the apply step targets
 * the section's own element id as `parent_id` with `mode: replace_children`.
 * The other five sections of the document are then untouched, and the blast
 * radius of a mistake is one section.
 *
 * ── WHERE THE PARENT ID COMES FROM ─────────────────────────────────────────
 *
 * The section's element id lives in the LIVE document, and it CHANGES when the
 * section is rebuilt — so it cannot be hardcoded. It is read from the live
 * document by `scripts/landing-section-ids.php`, which looks each section up by
 * its EDITOR TITLE (`settings._cssid` is the DOM id and differs from the
 * editor title by a trailing index — see the project memory).
 *
 * @module build-landing-section
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { resetIds, serializeAll, depthOf, checkDepth, collectE1 } from './src/atomic.mjs';
import { buildTechnology, buildSections, E1_GROUP_NAMES } from './src/landing-sections.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));

/** The landing documents. The German twin is its own document, not a copy. */
export const POST_IDS = {
	en: 72,
	de: 135,
	es: null, // the Spanish document — read from the theme's option, see below
};

/**
 * The landing document of a language, read from the theme's option.
 *
 * The ids differ between environments, and the Spanish document picks its
 * own id when it is created (scripts/create-es-landing-document.php), so
 * the option is the authority — not a constant here.
 *
 * @param {string} lang 'en' | 'de' | 'es'.
 * @returns {number} The document id, or 0 when the language has none.
 */
function readDocumentId(lang) {
	if (POST_IDS[lang]) {
		return POST_IDS[lang];
	}
	try {
		// The PHP binary is not on the PATH — it is read from
		// specs/environment.json, like every other tool in the project.
		const env = JSON.parse(
			readFileSync(resolve(HERE, '..', 'specs', 'environment.json'), 'utf8')
		);
		const out = execFileSync(
			env.tools.php,
			[
				'-c',
				resolve(HERE, '..', 'tools', 'php-guard.ini'),
				resolve(HERE, '..', 'scripts', 'landing-document-id.php'),
				lang,
			],
			{ encoding: 'utf8' }
		);
		return parseInt(String(out).trim(), 10) || 0;
	} catch {
		return 0;
	}
}

/**
 * The section ids, read from the live document.
 *
 * @param {number} postId The document.
 * @returns {Record<string, string>} Editor title -> element id.
 */
function readSectionIds(postId) {
	const file = resolve(HERE, 'out', `section-ids-post-${postId}.json`);
	if (!existsSync(file)) {
		throw new Error(
			`section ids for post ${postId} not found at ${file}.\n` +
				'Run: php scripts/landing-section-ids.php ' +
				postId
		);
	}
	return JSON.parse(readFileSync(file, 'utf8')).sections ?? {};
}

const section = process.argv[2];
const lang = process.argv[3] || 'en';

const postId = readDocumentId(lang);

if (!section || !postId) {
	console.error('usage: node pipeline/build-landing-section.mjs <section> <en|de|es>');
	console.error('  sections: ' + Object.keys(buildSections).join(', '));
	if (!postId) {
		console.error(
			`  the ${lang} landing document does not exist yet — create it with\n` +
				'    php scripts/create-es-landing-document.php'
		);
	}
	process.exit(1);
}

// The section key is the EDITOR TITLE the live document uses - that is what
// scripts/landing-section-ids.php looks the element up by.
const builder = buildSections[section];
if (!builder) {
	console.error(`unknown section "${section}". Known: ${Object.keys(buildSections).join(', ')}`);
	process.exit(1);
}

const ids = readSectionIds(postId);

const parentId = ids[section];
if (!parentId) {
	console.error(
		`section "${section}" not found in post ${postId}.\n` +
			`known: ${Object.keys(ids).join(', ')}`
	);
	process.exit(1);
}

// The builder returns the section's CHILDREN — the section element itself
// already exists in the document and keeps its own id, cssid and styles.
const children = builder(lang);

resetIds();
const roots = children.map((c) => c);

/* ---- depth check ---------------------------------------------------- */

const e1Ids = collectE1(roots, E1_GROUP_NAMES);
const problems = [];
let maxDepth = 0;
let deepest = null;
roots.forEach((root) => {
	const d = depthOf(root);
	if (d.depth > maxDepth) {
		maxDepth = d.depth;
		deepest = d.path;
	}
	checkDepth(root, 3, e1Ids).forEach((p) => problems.push(p));
});

/* ---- element counts ------------------------------------------------- */

let containers = 0;
let widgets = 0;
const byType = {};
roots.forEach((root) => {
	const stack = [root];
	while (stack.length) {
		const node = stack.pop();
		byType[node.type] = (byType[node.type] || 0) + 1;
		if (['e-heading', 'e-paragraph', 'e-button', 'e-image', 'e-svg'].includes(node.type)) widgets += 1;
		else containers += 1;
		(node.children || []).forEach((c) => stack.push(c));
	}
});

/* ---- payload -------------------------------------------------------- */

const payload = serializeAll(roots);

const out = {
	post_id: postId,
	// The SECTION's element id — NOT 'document'. This is the whole point.
	parent_id: parentId,
	mode: 'replace_children',
	...payload,
};

const outDir = resolve(HERE, 'out');
mkdirSync(outDir, { recursive: true });
const outFile = resolve(outDir, `section-${section}-${lang}.json`);
writeFileSync(outFile, JSON.stringify(out, null, '\t'), 'utf8');

/* ---- report --------------------------------------------------------- */

console.log(`section       : ${section} (${lang}) -> post ${postId}`);
console.log(`parent_id     : ${parentId}   <- the SECTION, not the document`);
console.log(`mode          : replace_children`);
console.log(`root elements : ${roots.length}`);
console.log(`containers    : ${containers}`);
console.log(`widgets       : ${widgets}`);
console.log(`by type       : ${Object.entries(byType).map(([k, v]) => `${k}=${v}`).join(' ')}`);
console.log(`max depth     : ${maxDepth}  ${deepest ? deepest.join(' > ') : ''}`);
console.log(`violations    : ${problems.length ? problems.join(' | ') : 'none'}`);
console.log(`xml bytes     : ${out.xml_structure.length}`);
console.log(`written       : ${outFile}`);

if (problems.length) {
	console.error('');
	console.error('DEPTH VIOLATIONS — the E1 inline-group exceptions are the only allowed L4.');
	process.exitCode = 1;
}
