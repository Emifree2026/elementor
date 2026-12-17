#!/usr/bin/env node
/**
 * Apply a landing-page payload to WordPress.
 *
 *   node tools/apply-landing.mjs en [--dry]
 *
 * Drives the three MCP abilities in the order the write protocol demands —
 * the order matters:
 *
 *   1. elementor-build-composition   stage the tree into the autosave
 *   2. elementor-publish-document      promote the autosave to the live doc
 *   3. elementor-update-page-settings  settings {} — busts the 24 h
 *                                      `_elementor_element_cache`
 *
 * Skipping step 3 leaves the front end serving the previous tree. Skipping
 * step 2 leaves the live document untouched.
 *
 * The MCP credentials are read from the user config by `tools/mcpcall.js`;
 * nothing secret is ever written to disk or printed.
 *
 * @module apply-landing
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
 * @returns {string}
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
 * Apply one payload file through the three-step write protocol.
 *
 * @param {string} file   Payload path.
 * @param {boolean} [dry] only validate, do not write.
 */
async function apply(file, dry = false) {
	const payload = JSON.parse(readFileSync(file, 'utf8'));
	const label = file.split(/[\\/]/).pop().replace(/\.json$/, '');

	/*
	 * THE LANDING PAGE MUST NEVER BE WRITTEN WHOLE.
	 *
	 * `parent_id: 'document'` with `mode: replace_children` removes EVERY
	 * direct child of the document root. On the landing page that means all
	 * SIX sections — on 2026-12-14 it replaced them with one and five
	 * sections had to be restored from a backup.
	 *
	 * The landing documents are written one SECTION at a time, through
	 * `tools/apply-landing-section.mjs`, which targets the section's own
	 * element id. The product pages are the ones this tool is for: there,
	 * one document IS the page.
	 */
	if (payload.parent_id === 'document' && [72, 135].includes(Number(payload.post_id))) {
		console.error(
			'\nREFUSING: this is a landing document (post ' +
				payload.post_id +
				').\n' +
				'  Writing it with parent_id "document" replaces ALL SIX sections, not one.\n' +
				'  Use tools/apply-landing-section.mjs, which targets one section:\n' +
				'    node tools/apply-landing-section.mjs <section> <en|de>\n'
		);
		process.exit(1);
	}

	if (dry) {
		console.log(
			`[dry] ${label}: ${payload.xml_structure.length} xml bytes, ` +
				`${Object.keys(payload.element_config ?? {}).length} configured elements`
		);
		return;
	}

	console.log(`[${label}] build-composition …`);
	const built = await call('elementor-build-composition', {
		post_id: payload.post_id,
		xml_structure: payload.xml_structure,
		element_config: payload.element_config,
		style: payload.style,
		classes: payload.classes,
		parent_id: payload.parent_id,
		mode: payload.mode,
	});
	console.log(`  ${built.replace(/\s+/g, ' ').slice(0, 400)}`);

	console.log(`[${label}] publish-document …`);
	const published = await call('elementor-publish-document', { post_id: payload.post_id });
	console.log(`  ${published.replace(/\s+/g, ' ').slice(0, 300)}`);

	console.log(`[${label}] update-page-settings …`);
	const settings = await call('elementor-update-page-settings', {
		post_id: payload.post_id,
		settings: {},
	});
	console.log(`  ${settings.replace(/\s+/g, ' ').slice(0, 300)}`);

	console.log(`[${label}] done.`);
}

const lang = process.argv[2] || 'en';
const dry = process.argv.includes('--dry');

if (!['en', 'de'].includes(lang)) {
	console.error('usage: node tools/apply-landing.mjs <en|de> [--dry]');
	process.exit(1);
}

const file = resolve(REPO, 'pipeline', 'out', `landing-${lang}.json`);

await init();
await apply(file, dry);
