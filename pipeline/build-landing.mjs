/**
 * Build the `build-composition` payload for the Elementor LANDING page.
 *
 *   node pipeline/build-landing.mjs en
 *   node pipeline/build-landing.mjs de
 *
 * Writes the payload to `pipeline/out/landing-<lang>.json` and prints a short
 * report (element count, container depth, any depth violations).
 *
 * The payload is sent to WordPress by `tools/apply-landing.mjs`, which drives
 * the MCP abilities in the order the write protocol demands:
 *
 *   build-composition -> publish-document -> update-page-settings
 *
 * The EN and DE payloads differ only in their copy: the DE landing page is a
 * copy map applied over the EN document (specs/de-landing-map.json), which
 * `tools/apply-landing.mjs` does as a separate step.
 *
 * @module build-landing
 */

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { resetIds, serializeAll, depthOf, checkDepth, collectE1 } from './src/atomic.mjs';
import { buildTechnology, E1_GROUP_NAMES } from './src/landing-sections.mjs';
import manifest from './src/media-manifest.json' with { type: 'json' };

const HERE = dirname(fileURLToPath(import.meta.url));

/** The landing document ids. Post 72 is EN, post 135 is the German twin. */
export const POST_IDS = {
	en: 72,
	de: 135,
};

const lang = process.argv[2] || 'en';

if (!POST_IDS[lang]) {
	console.error('usage: node pipeline/build-landing.mjs <en|de>');
	process.exit(1);
}

const media = manifest.media;

resetIds();
const roots = buildTechnology(media);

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
const postId = POST_IDS[lang];

const out = {
	post_id: postId,
	parent_id: 'document',
	mode: 'replace_children',
	...payload,
};

const outDir = resolve(HERE, 'out');
mkdirSync(outDir, { recursive: true });
const outFile = resolve(outDir, `landing-${lang}.json`);
writeFileSync(outFile, JSON.stringify(out, null, '\t'), 'utf8');

/* ---- report --------------------------------------------------------- */

console.log(`landing      : ${lang} -> post ${postId}`);
console.log(`root elements: ${roots.length}`);
console.log(`containers   : ${containers}`);
console.log(`widgets      : ${widgets}`);
console.log(`by type      : ${Object.entries(byType).map(([k, v]) => `${k}=${v}`).join(' ')}`);
console.log(`max depth    : ${maxDepth}  ${deepest ? deepest.join(' > ') : ''}`);
console.log(`violations   : ${problems.length ? problems.join(' | ') : 'none'}`);
console.log(`xml bytes    : ${out.xml_structure.length}`);
console.log(`written      : ${outFile}`);

if (problems.length) {
	console.error('');
	console.error('DEPTH VIOLATIONS — the E1 inline-group exceptions are the only allowed L4.');
	process.exitCode = 1;
}
