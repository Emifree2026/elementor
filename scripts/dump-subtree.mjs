/**
 * Print the settings and styles of a subtree of an Elementor atomic dump.
 *
 *   node dump-subtree.mjs <dump.json> <title-regex>
 *
 * The style object is a map keyed by variant, not an array — the earlier
 * probe assumed an array and threw.
 */
import { readFileSync } from 'node:fs';

const [file, pattern] = process.argv.slice(2);
if (!file) {
	console.error('usage: node dump-subtree.mjs <dump.json> <title-regex>');
	process.exit(1);
}

const root = JSON.parse(readFileSync(file, 'utf8'));
const top = Array.isArray(root) ? root : root.elements ?? [];
const re = pattern ? new RegExp(pattern, 'i') : /./;

const walk = (node, depth, path) => {
	if (!node || typeof node !== 'object') return;
	const title = node.editor_settings?.title ?? node.id;
	const here = `${path}/${title}`;
	const isMatch = re.test(title);

	if (isMatch) {
		console.log(`${'  '.repeat(depth)}--- ${node.elType} [${node.widgetType ?? 'container'}] ${title}`);
		const s = node.settings ?? {};
		for (const [k, v] of Object.entries(s)) {
			if (k === 'classes') continue;
			console.log(`${'  '.repeat(depth)}    settings.${k} = ${JSON.stringify(v)}`);
		}
		const st = node.styles ?? {};
		if (typeof st === 'object' && !Array.isArray(st)) {
			for (const [variant, body] of Object.entries(st)) {
				console.log(`${'  '.repeat(depth)}    style[${variant}] = ${JSON.stringify(body)}`);
			}
		} else if (Array.isArray(st)) {
			st.forEach((s2, i) => console.log(`${'  '.repeat(depth)}    style[${i}] = ${JSON.stringify(s2)}`));
		}
	}

	(node.elements ?? []).forEach((c) => walk(c, depth + 1, here));
};

top.forEach((n) => walk(n, 0, ''));
