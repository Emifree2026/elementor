#!/usr/bin/env node
/**
 * Dump the CSS cascade that applies to a selector.
 *
 *   node tools/probe-css.mjs <url> <selector> [width]
 *
 * Prints every rule in document order whose selector matches, so a computed
 * value can be traced back to the rule that won it. Useful when a rendered
 * box does not match the rule you wrote — an Elementor widget default, a
 * later rule, or a flexbox side effect.
 *
 * @module probe-css
 */

import { spawn } from 'node:child_process';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9371;

const [url, selector, widthArg] = process.argv.slice(2);
if (!url || !selector) {
	console.error('usage: node tools/probe-css.mjs <url> <selector> [width]');
	process.exit(1);
}
const WIDTH = Number(widthArg) || 1280;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(
	CHROME,
	[
		'--headless=new',
		'--disable-gpu',
		'--hide-scrollbars',
		`--remote-debugging-port=${PORT}`,
		`--window-size=${WIDTH},1000`,
		'about:blank',
	],
	{ stdio: 'ignore' }
);
process.on('exit', () => chrome.kill());

let targets;
for (let i = 0; i < 60; i++) {
	try {
		const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
		if (r.ok) {
			targets = await r.json();
			break;
		}
	} catch {
		/* not up yet */
	}
	await sleep(200);
}

const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let nextId = 1;
const pending = new Map();

await new Promise((resolve, reject) => {
	ws.addEventListener('open', resolve);
	ws.addEventListener('error', reject);
});
ws.addEventListener('message', (ev) => {
	const msg = JSON.parse(ev.data);
	if (msg.id && pending.has(msg.id)) {
		pending.get(msg.id)(msg);
		pending.delete(msg.id);
	}
});

/**
 * One CDP command.
 *
 * @param {string} method The method.
 * @param {object} [params] The params.
 * @returns {Promise<object>} The result.
 */
function cdp(method, params = {}) {
	const id = nextId++;
	return new Promise((resolve) => {
		pending.set(id, (m) => resolve(m.result ?? m));
		ws.send(JSON.stringify({ id, method, params }));
	});
}

/**
 * Evaluate in the page.
 *
 * @param {string} expression The JS.
 * @returns {Promise<*>} The value.
 */
async function evaluate(expression) {
	const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
	if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
	return r.result?.value;
}

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Emulation.setDeviceMetricsOverride', {
	width: WIDTH,
	height: 1000,
	deviceScaleFactor: 1,
	mobile: WIDTH < 768,
});
await cdp('Page.navigate', { url });
await sleep(2500);

const dump = await evaluate(`(() => {
	const sel = ${JSON.stringify(selector)};
	const el = document.querySelector(sel);
	if (!el) return { err: 'no element for ' + sel };
	const cs = getComputedStyle(el);
	const out = {
		tag: el.tagName.toLowerCase(),
		classes: el.className,
		computed: {
			width: cs.width, height: cs.height, padding: cs.padding, boxSizing: cs.boxSizing,
			display: cs.display, flex: cs.flex, alignSelf: cs.alignSelf, maxWidth: cs.maxWidth,
			minWidth: cs.minWidth, flexBasis: cs.flexBasis, flexShrink: cs.flexShrink,
			objectFit: cs.objectFit, overflow: cs.overflow,
			gap: cs.gap, rowGap: cs.rowGap, columnGap: cs.columnGap,
			marginTop: cs.marginTop, marginBottom: cs.marginBottom,
		},
		rules: [],
	};
	const matches = (ruleSel, node) => {
		try { return node.matches(ruleSel); } catch { return false; }
	};
	for (const sheet of document.styleSheets) {
		let rules;
		try { rules = sheet.cssRules; } catch { continue; }
		for (const rule of rules) {
			if (!rule.selectorText) continue;
			if (!matches(rule.selectorText, el)) continue;
			out.rules.push({
				href: (sheet.href || 'inline').split('/').pop(),
				selector: rule.selectorText,
				style: rule.style.cssText,
			});
		}
	}
	return out;
})()`);

if (dump.err) {
	console.error(dump.err);
	process.exit(1);
}

console.log(`\n${dump.tag}.${dump.classes}\n`);
console.log('  computed:');
for (const [k, v] of Object.entries(dump.computed)) {
	console.log(`    ${k.padEnd(12)} ${v}`);
}
console.log('\n  matching rules (document order):');
for (const r of dump.rules) {
	console.log(`    [${r.href}] ${r.selector}`);
	console.log(`        { ${r.style} }`);
}
console.log('');

ws.close();
chrome.kill();
process.exit(0);
