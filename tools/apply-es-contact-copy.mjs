#!/usr/bin/env node
/**
 * Put the Spanish copy on the contact section's header and its form.
 *
 *   node tools/apply-es-contact-copy.mjs [post_id]
 *
 * ── WHY THIS IS A TOOL AND NOT A BUILDER ────────────────────────────────
 *
 * The contact section has no builder: only its INFO COLUMN is built (see
 * pipeline/src/contact-section.mjs). The section's header and the form
 * itself were built by a one-off script, so their copy lives in the
 * document and is edited here.
 *
 * When the contact section gets a full builder, this moves into it.
 *
 * ── THE COPY ─────────────────────────────────────────────────────────────
 *
 * From the classic's `template-parts/section-contact-es.php` (the heading
 * and the form card's title) and from the shared form partial
 * (`template-parts/partials/contact-form.php`, whose string table carries
 * the 'es' column).
 *
 * The element ids are the live document's — they are read from the
 * document, never invented, and they are the same in every landing
 * document because the three are copies of one another.
 *
 * @module apply-es-contact-copy
 */

import { callTool, init } from './mcpcall.js';

const POST_ID = parseInt(process.argv[2] || '337', 10);

/**
 * The updates: element id -> the settings to merge.
 *
 * The ids are the ones the live document uses (the contact section's
 * header, the form card and the four form rows). The form's success and
 * error messages are NOT here: they are empty in the live document — the
 * Elementor form fills them from the server's response — and the classic's
 * banner is empty too.
 */
const UPDATES = [
	// The section heading, with the accent word the classic wraps in a span.
	//
	// The `_cssid` gives the heading a DOM id, which is what the theme's
	// CSS colours the accent word from (the editor's sanitizer strips the
	// span's class, so the colour has to come from the theme — see
	// assets/css/landing-elementor.css). The other sections' headings
	// already carry one.
	{
		element_id: '2ed12c53',
		settings: {
			title: 'Listo para <span class="text-blue-700">un aire más limpio</span>?',
			_cssid: 'contact-title',
		},
	},
	{
		element_id: '274005d8',
		settings: {
			paragraph:
				'Planifique su próximo proyecto de filtración con nosotros y concierte una consulta gratuita con nuestro equipo de ingeniería.',
		},
	},
	// The form card's heading.
	{
		element_id: '4a8c9dac',
		settings: { title: 'Escríbanos un mensaje' },
	},
	// The four field labels and their placeholders.
	{
		element_id: '4b7da892',
		settings: { text: 'Nombre' },
	},
	{
		element_id: '7e83f8be',
		settings: { placeholder: 'Su nombre' },
	},
	{
		element_id: '65218298',
		settings: { text: 'E-mail' },
	},
	{
		element_id: '2f99e00a',
		settings: { placeholder: 'Su e-mail' },
	},
	{
		element_id: '771ff928',
		settings: { text: 'Nombre de la empresa' },
	},
	{
		element_id: '2eb63f4',
		settings: { placeholder: 'Nombre de la empresa' },
	},
	{
		element_id: '4f59a9b5',
		settings: { text: 'Mensaje' },
	},
	{
		element_id: '3853e948',
		settings: { placeholder: 'Cuéntenos su proyecto...' },
	},
	// The submit button.
	{
		element_id: '716f90e2',
		settings: { text: 'Enviar mensaje' },
	},
];

await init();

console.log(`post ${POST_ID}: ${UPDATES.length} updates`);

const result = await callTool('elementor-manage-elements', {
	post_id: POST_ID,
	operations: UPDATES.map((u) => ({ action: 'update', ...u })),
});

const content = result?.result?.content ?? [];
const text = content.map((c) => (c.type === 'text' ? c.text : '')).join('\n');
console.log(text.replace(/\s+/g, ' ').slice(0, 1200));

if (/error|invalid|failed/i.test(text)) {
	console.error('\nThe ability reported a problem — read the payload above.');
	process.exit(1);
}

/*
 * The write protocol, the same one every other write in this project uses:
 *
 *   1. elementor-manage-elements   stage the copy into the autosave
 *   2. elementor-publish-document   promote the autosave to the live doc
 *   3. elementor-update-page-settings  settings {} — busts the 24 h
 *                                      _elementor_element_cache
 *
 * Skipping step 2 leaves the front end serving the previous tree — the
 * update above lands in the autosave, and the page keeps the English copy.
 * Skipping step 3 leaves the stylesheet stale.
 */
console.log('\npublish-document …');
const published = await callTool('elementor-publish-document', { post_id: POST_ID });
const publishedText = (published?.result?.content ?? [])
	.map((c) => (c.type === 'text' ? c.text : ''))
	.join('\n');
console.log(publishedText.replace(/\s+/g, ' ').slice(0, 300));

console.log('update-page-settings …');
const settings = await callTool('elementor-update-page-settings', {
	post_id: POST_ID,
	settings: {},
});
const settingsText = (settings?.result?.content ?? [])
	.map((c) => (c.type === 'text' ? c.text : ''))
	.join('\n');
console.log(settingsText.replace(/\s+/g, ' ').slice(0, 300));

if (/error|invalid|failed/i.test(publishedText + settingsText)) {
	console.error('\nThe promote reported a problem — read the payload above.');
	process.exit(1);
}

console.log(`\ndone — the contact header and form of post ${POST_ID} carry the Spanish copy.`);
