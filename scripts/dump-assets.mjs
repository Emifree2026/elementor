/**
 * List every media-backed widget in an Elementor atomic dump with the
 * attachment it points at.
 *
 *   node dump-assets.mjs <dump.json>
 *
 * Prints e-image, e-svg and e-background-video widgets with their
 * attachment id, so the list can be diffed against the PHP template's
 * asset list.
 */
import { readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) {
	console.error('usage: node dump-assets.mjs <dump.json>');
	process.exit(1);
}

const root = JSON.parse(readFileSync(file, 'utf8'));
const top = Array.isArray(root) ? root : root.elements ?? [];

const dig = (node, ...path) => {
	let cur = node;
	for (const p of path) {
		if (cur === undefined || cur === null) return undefined;
		cur = cur[p];
	}
	return cur;
};

const walk = (node, path) => {
	if (!node || typeof node !== 'object') return;
	const title = node.editor_settings?.title ?? node.id;
	const here = `${path}/${title}`;
	const wt = node.widgetType;

	if (wt === 'e-image' || wt === 'e-svg' || wt === 'e-background-video') {
		const s = node.settings ?? {};
		const id =
			dig(s, 'image', 'value', 'src', 'value', 'id', 'value') ??
			dig(s, 'svg', 'value', 'id', 'value') ??
			dig(s, 'source', 'value', 'id', 'value') ??
			dig(s, 'source', 'value', 'url', 'value');
		const size = dig(s, 'image', 'value', 'size', 'value');
		const url = typeof id === 'string' && id.startsWith('http') ? id : '';
		console.log(`${wt.padEnd(20)} att=${String(id).padEnd(6)} size=${String(size ?? '-').padEnd(10)} ${title}`);
		if (url) console.log(`${' '.repeat(20)} url=${url}`);
	}

	(node.elements ?? []).forEach((c) => walk(c, here));
};

top.forEach((n) => walk(n, ''));
