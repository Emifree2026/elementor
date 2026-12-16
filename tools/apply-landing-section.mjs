#!/usr/bin/env node
/**
 * Apply ONE section of the landing page to its live document.
 *
 *   node tools/apply-landing-section.mjs technology-section en [--dry]
 *
 * ── WHY THIS IS SEPARATE FROM apply-landing.mjs ───────────────────────────
 *
 * `apply-landing.mjs` applied a payload with `parent_id: 'document'`, which
 * replaces the WHOLE document. On the landing page that wiped five of the six
 * sections on 2026-12-14 — the six sections live in ONE document, and
 * `replace_children` on the document root replaces all of them.
 *
 * A section is written by passing the SECTION's element id as `parent_id` with
 * `mode: replace_children`. The other five sections are then untouched, and the
 * blast radius of a mistake is one section.
 *
 * The three steps are the same write protocol as everywhere else, and the order
 * matters:
 *
 *   1. elementor-build-composition   stage the section into the autosave
 *   2. elementor-publish-document      promote the autosave to the live doc
 *   3. elementor-update-page-settings  settings {} — busts the 24 h
 *                                      `_elementor_element_cache`
 *
 * Skipping step 3 leaves the front end serving the previous tree.
 *
 * ── WHY THE WRITE IS VERIFIED ──────────────────────────────────────────────
 *
 * `elementor-publish-document` promotes the staged autosave with
 * `Revisions_Manager::restore_revision()`, whose return value the ability
 * DISCARDS. If the restore fails, the ability still answers `success` — the
 * document is untouched and the caller is told it worked. That happened to
 * the German document (post 135) on 2026-12-16: the apply reported success
 * and the live document kept the old tree.
 *
 * So the tool does not trust the responses:
 *
 *   1. every response is parsed, and a WP_Error payload aborts the run;
 *   2. after the promote, the document is read BACK and the new root element
 *      ids — the ones the build assigned — must be present under the section.
 *      If they are not, the promote did not land.
 *
 * A run that cannot prove the write landed exits non-zero.
 *
 * ── WHY A STALE PAYLOAD IS REFUSED ────────────────────────────────────────
 *
 * The payload in `pipeline/out/` is a GENERATED artifact: `pipeline/src/` is
 * the source of truth and the payload is rebuilt per language. Applying a
 * payload that predates the source writes the PREVIOUS design and reports
 * success — on 2026-12-16 the German document was written with a payload
 * built before the deck was re-proportioned, so it kept the old 320px
 * geometry while the English document got the new one.
 *
 * So the payload's timestamp is compared against the newest source file, and
 * a stale payload aborts the run.
 *
 * @module apply-landing-section
 */

import { readFileSync, statSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { init, callTool } = require('./mcpcall.js');

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');

/**
 * Call an MCP ability and return its text payload.
 *
 * @param {string} name Ability name.
 * @param {object} args Arguments.
 * @returns {Promise<string>}
 */
async function call(name, args) {
	const r = await callTool(name, args);
	if (r?.error) throw new Error(`${name}: ${JSON.stringify(r.error)}`);
	const content = r?.result?.content ?? [];
	return (
		content
			.filter((b) => b.type === 'text')
			.map((b) => b.text)
			.join('\n') || JSON.stringify(r, null, 1)
	);
}

/**
 * Parse an MCP text payload as JSON.
 *
 * @param {string} text The payload.
 * @returns {object} The parsed object.
 */
function parseJson(text) {
	try {
		return JSON.parse(text);
	} catch {
		return {};
	}
}

/**
 * Pull a WP_Error out of an ability response.
 *
 * An ability that fails answers with `success: false` or with the error's
 * `code` / `message` fields. Both are checked, because the two abilities
 * that matter here report differently.
 *
 * @param {string} name The ability name.
 * @param {string} text The raw response.
 * @returns {string|null} The error message, or null when the response is fine.
 */
function responseError(name, text) {
	let data;
	try {
		data = JSON.parse(text);
	} catch {
		return null;
	}
	if (data && typeof data === 'object') {
		if (data.success === false) {
			return `${name}: ${data.message || data.code || 'reported failure'}`;
		}
		if (data.code && data.message && !data.status && !data.preview_url) {
			return `${name}: ${data.code} — ${data.message}`;
		}
	}
	return null;
}

/**
 * Collect every element id in a page-structure tree.
 *
 * @param {object[]} elements The tree.
 * @param {Set<string>} [into] The accumulator.
 * @returns {Set<string>} The ids.
 */
function collectIds(elements, into = new Set()) {
	for (const el of elements ?? []) {
		if (el?.id) into.add(String(el.id));
		collectIds(el?.elements, into);
	}
	return into;
}

/**
 * The children of one element in a page-structure tree.
 *
 * @param {object[]} elements The tree.
 * @param {string} id The element id.
 * @returns {object[]} The children.
 */
function childrenOf(elements, id) {
	for (const el of elements ?? []) {
		if (String(el?.id) === String(id)) return el.elements ?? [];
		const deeper = childrenOf(el?.elements, id);
		if (deeper.length) return deeper;
	}
	return [];
}

const section = process.argv[2];
const lang = process.argv[3] || 'en';
const dry = process.argv.includes('--dry');

if (!section) {
	console.error('usage: node tools/apply-landing-section.mjs <section> <en|de|es> [--dry]');
	process.exit(1);
}

const file = resolve(REPO, 'pipeline', 'out', `section-${section}-${lang}.json`);
const payload = JSON.parse(readFileSync(file, 'utf8'));

console.log(`section   : ${section} (${lang})`);
console.log(`post      : ${payload.post_id}`);
console.log(`parent_id : ${payload.parent_id}   <- the SECTION element`);
console.log(`mode      : ${payload.mode}`);
console.log(`elements  : ${Object.keys(payload.element_config ?? {}).length} configured, ${payload.xml_structure.length} xml bytes`);

/* ---- the payload must not predate its source ------------------------- */

const srcDir = resolve(REPO, 'pipeline', 'src');
let newestSource = null;
let newestName = '';
for (const name of readdirSync(srcDir)) {
	if (!name.endsWith('.mjs')) continue;
	const mtime = statSync(resolve(srcDir, name)).mtimeMs;
	if (newestSource === null || mtime > newestSource) {
		newestSource = mtime;
		newestName = name;
	}
}
const payloadMtime = statSync(file).mtimeMs;

if (newestSource !== null && payloadMtime < newestSource) {
	console.error(
		'\nREFUSING: the payload is STALE.\n' +
			`  payload : ${file}\n` +
			`            ${new Date(payloadMtime).toISOString()}\n` +
			`  source  : pipeline/src/${newestName}\n` +
			`            ${new Date(newestSource).toISOString()}\n` +
			'\n  The payload in pipeline/out/ is a generated artifact. Applying it would\n' +
			'  write the PREVIOUS design into the document and report success.\n' +
			`\n  Rebuild it first:\n` +
			`    node pipeline/build-landing-section.mjs ${section} ${lang}\n`
	);
	process.exit(1);
}

if (payload.parent_id === 'document') {
	console.error(
		'\nREFUSING: parent_id is "document". On the landing page that replaces ALL SIX\n' +
			'sections, not one. The section id must come from\n' +
			'scripts/landing-section-ids.php.'
	);
	process.exit(1);
}

if (dry) {
	console.log('\n[dry] nothing written.');
	process.exit(0);
}

await init();

/**
 * Run one ability, print its response, and abort on an error payload.
 *
 * @param {string} name The ability name.
 * @param {object} args The arguments.
 * @returns {Promise<string>} The raw response.
 */
async function step(name, args) {
	const text = await call(name, args);
	const error = responseError(name, text);
	console.log(`  ${text.replace(/\s+/g, ' ').slice(0, 300)}`);
	if (error) {
		console.error(`\nFAILED at ${name}:\n  ${error}\n`);
		process.exit(1);
	}
	return text;
}

console.log('\nbuild-composition …');
const builtText = await step('elementor-build-composition', {
	post_id: payload.post_id,
	xml_structure: payload.xml_structure,
	element_config: payload.element_config,
	style: payload.style,
	classes: payload.classes,
	parent_id: payload.parent_id,
	mode: payload.mode,
});

const built = parseJson(builtText);
const newRootIds = (built.root_element_ids ?? []).map(String);
if (!newRootIds.length) {
	console.error(
		'\nFAILED at elementor-build-composition: the response carries no root_element_ids,\n' +
			'so the write cannot be verified afterwards. Refusing to claim success.\n'
	);
	process.exit(1);
}
console.log(`  new root element ids: ${newRootIds.join(', ')}`);

console.log('publish-document …');
await step('elementor-publish-document', { post_id: payload.post_id });

console.log('update-page-settings …');
await step('elementor-update-page-settings', {
	post_id: payload.post_id,
	settings: {},
});

/* ---- verify the write actually landed -------------------------------- */

console.log('verify …');
const structureText = await call('elementor-get-page-structure', { post_id: payload.post_id });
const structure = parseJson(structureText);
const liveIds = collectIds(structure.elements);
const sectionChildren = childrenOf(structure.elements, payload.parent_id);
const childIds = new Set(sectionChildren.map((el) => String(el.id)));

const missing = newRootIds.filter((id) => !childIds.has(id));
if (missing.length) {
	console.error(
		'\nFAILED: the promote did NOT land.\n' +
			`  section ${payload.parent_id} of post ${payload.post_id} holds ${sectionChildren.length} child(ren),\n` +
			`  and ${missing.length} of the new root ids are missing from it: ${missing.join(', ')}\n` +
			'  The live document still holds the previous tree. The MCP reported success because\n' +
			'  elementor-publish-document discards the return value of restore_revision().\n'
	);
	process.exit(1);
}

console.log(`  the section holds all ${newRootIds.length} new root ids — the write landed.`);

console.log(`\ndone — the "${section}" section of post ${payload.post_id} was replaced.`);
console.log('The other sections of the document were NOT touched.');
console.log('Next: regenerate the stylesheet (?emifree_rebuild_css=<post_id>) —');
console.log('Elementor writes the atomic CSS as a side effect of a front-end render.');
