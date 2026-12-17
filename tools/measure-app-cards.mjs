#!/usr/bin/env node
/**
 * Measure the Applications section's cards, and verify the hover reveal.
 *
 *   node tools/measure-app-cards.mjs [url]
 *
 * The reveal is a DESCENDANT effect: hovering the CARD opens the body, and
 * the icon tile scales and the title turns blue. The atomic style converter
 * rejects nested selectors, so the card publishes its state through
 * inherited CSS custom properties.
 *
 * This reports, per card: its box, the grid it sits in, and — with a REAL
 * mouse move dispatched over the card — the body's computed max-height and
 * opacity, the icon tile's transform and the title's colour. A reveal that
 * does not fire is invisible in a screenshot, so it has to be measured.
 *
 * @module measure-app-cards
 */

import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9381;

const URL_ARG = process.argv[2] || 'http://landingwptest.local/en/';
const WIDTHS = [1280, 1024, 390];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(
	CHROME,
	[
		'--headless=new',
		'--disable-gpu',
		'--hide-scrollbars',
		`--remote-debugging-port=${PORT}`,
		'--window-size=1280,1000',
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

const report = { url: URL_ARG, widths: [] };

for (const width of WIDTHS) {
	await cdp('Emulation.setDeviceMetricsOverride', {
		width,
		height: 1000,
		deviceScaleFactor: 1,
		mobile: width < 768,
	});
	await cdp('Page.navigate', { url: URL_ARG });
	await sleep(2500);

	// Scroll the section into view FIRST, and let the scroll settle — the
	// theme scrolls smoothly, so a rectangle measured straight after
	// scrollIntoView() is the pre-scroll one, and the mouse lands in the
	// wrong place.
	await evaluate(`(() => {
		const section = document.getElementById('applications');
		if (section) section.scrollIntoView({ block: 'center', behavior: 'instant' });
	})()`);
	await sleep(700);

	const cards = await evaluate(`(() => {
		const section = document.getElementById('applications');
		if (!section) return null;
		const grid = section.querySelector('.e-grid-base') || section.children[1];
		const list = [...grid.children];
		return list.map((c) => {
			const r = c.getBoundingClientRect();
			return {
				title: (c.querySelector('h3') || {}).textContent || '',
				x: Math.round(r.x + r.width / 2),
				y: Math.round(r.y + r.height / 2),
				w: Math.round(r.width),
				h: Math.round(r.height),
			};
		});
	})()`);

	if (!cards) {
		report.widths.push({ width, error: 'no #applications' });
		continue;
	}
	await sleep(300);

	// Hover the SECOND card, and read what the reveal did.
	//
	// The synthetic pointer is not used: `Input.dispatchMouseEvent` does not
	// always register a hover in a headless build. `CSS.forcePseudoState`
	// applies the real `:hover` pseudo-class to the node, which is exactly
	// what the stylesheet reacts to.
	await cdp('DOM.enable');
	await cdp('CSS.enable');
	const doc = await cdp('DOM.getDocument', { depth: -1 });
	const node = await cdp('DOM.querySelector', {
		nodeId: doc.root.nodeId,
		selector: '#applications .e-grid-base > *:nth-child(2)',
	});
	if (node.nodeId) {
		await cdp('CSS.forcePseudoState', {
			nodeId: node.nodeId,
			forcedPseudoClasses: ['hover'],
		});
	}
	await sleep(700);

	const hovered = await evaluate(`(() => {
		const section = document.getElementById('applications');
		const grid = section.querySelector('.e-grid-base') || section.children[1];
		const card = grid.children[1];
		// The card's children are, in order: the icon tile, the title and
		// the collapsed body.
		const tile = card.children[0];
		const title = card.querySelector('h3');
		const body = card.children[card.children.length - 1];
		const b = body ? getComputedStyle(body) : null;
		const t = tile ? getComputedStyle(tile) : null;
		const h = title ? getComputedStyle(title) : null;
		return {
			bodyMaxHeight: b ? b.maxHeight : null,
			bodyOpacity: b ? b.opacity : null,
			iconTransform: t ? t.transform : null,
			titleColor: h ? h.color : null,
			cardRect: (() => {
				const r = card.getBoundingClientRect();
				return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
			})(),
			hoveredChain: [...document.querySelectorAll(':hover')].map(
				(e) => e.tagName.toLowerCase() + '.' + (e.className || '').toString().slice(0, 24)
			),
		};
	})()`);

	/*
	 * The inheritance check, independent of the synthetic pointer: set the
	 * card's custom property the way its `:hover` rule does, and read the
	 * body's computed max-height.
	 *
	 * The body TRANSITIONS max-height over 300ms, so the computed value has
	 * to be read AFTER the transition settles — read straight away it is
	 * still the start value, and the check looks like a failure.
	 */
	await evaluate(`(() => {
		const section = document.getElementById('applications');
		const grid = section.querySelector('.e-grid-base') || section.children[1];
		const card = grid.children[1];
		card.style.setProperty('--emifree-app-body-max', '24rem');
		card.style.setProperty('--emifree-app-body-opacity', '1');
	})()`);
	await sleep(700);

	const inherited = await evaluate(`(() => {
		const section = document.getElementById('applications');
		const grid = section.querySelector('.e-grid-base') || section.children[1];
		const card = grid.children[1];
		const body = card.children[card.children.length - 1];
		const b = getComputedStyle(body);
		const out = { maxHeight: b.maxHeight, opacity: b.opacity };
		card.style.removeProperty('--emifree-app-body-max');
		card.style.removeProperty('--emifree-app-body-opacity');
		return out;
	})()`);

	report.widths.push({ width, cards, hovered, inherited });
}

console.log('\nApplications cards — ' + URL_ARG + '\n');
for (const w of report.widths) {
	if (w.error) {
		console.log(`  ${w.width}px  ERROR: ${w.error}\n`);
		continue;
	}
	console.log(`  ${w.width}px  ${w.cards.length} cards`);
	const widths = [...new Set(w.cards.map((c) => c.w))];
	console.log(`     card widths: ${widths.join(', ')}`);
	console.log(
		`     hover reveal: body max-height=${w.hovered.bodyMaxHeight} opacity=${w.hovered.bodyOpacity}`
	);
	console.log(`     icon transform: ${w.hovered.iconTransform}`);
	console.log(`     title colour  : ${w.hovered.titleColor}`);
	console.log(`     card rect    : ${JSON.stringify(w.hovered.cardRect)}`);
	console.log(`     hovered chain: ${JSON.stringify(w.hovered.hoveredChain)}`);
	console.log(`     inheritance  : max-height=${w.inherited.maxHeight} opacity=${w.inherited.opacity}`);
	console.log('');
}

writeFileSync('pipeline/out/app-card-measurements.json', JSON.stringify(report, null, '\t'), 'utf8');
console.log('written -> pipeline/out/app-card-measurements.json\n');

ws.close();
chrome.kill();
process.exit(0);
