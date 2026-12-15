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
 * @module apply-landing-section
 */

import { readFileSync } from 'node:fs';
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

console.log('\nbuild-composition …');
const built = await call('elementor-build-composition', {
	post_id: payload.post_id,
	xml_structure: payload.xml_structure,
	element_config: payload.element_config,
	style: payload.style,
	classes: payload.classes,
	parent_id: payload.parent_id,
	mode: payload.mode,
});
console.log(`  ${built.replace(/\s+/g, ' ').slice(0, 300)}`);

console.log('publish-document …');
const published = await call('elementor-publish-document', { post_id: payload.post_id });
console.log(`  ${published.replace(/\s+/g, ' ').slice(0, 250)}`);

console.log('update-page-settings …');
const settings = await call('elementor-update-page-settings', {
	post_id: payload.post_id,
	settings: {},
});
console.log(`  ${settings.replace(/\s+/g, ' ').slice(0, 250)}`);

console.log(`\ndone — the "${section}" section of post ${payload.post_id} was replaced.`);
console.log('The other sections of the document were NOT touched.');
console.log('Next: regenerate the stylesheet (?emifree_rebuild_css=<post_id>) —');
console.log('Elementor writes the atomic CSS as a side effect of a front-end render.');
