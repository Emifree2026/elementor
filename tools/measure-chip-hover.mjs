#!/usr/bin/env node
/**
 * Measure the Knowledge chips' hover state.
 *
 *   node tools/measure-chip-hover.mjs [url]
 *
 * The classic's chip turns BLUE with a WHITE label on hover. The clone's
 * chip carries the same `&:hover` block in its own style, but the label is
 * a separate widget (an `e-paragraph`) and the icon a separate `e-svg`, so
 * the anchor's own colour may not reach them.
 *
 * A hover is invisible in a screenshot, so it has to be measured: the tool
 * forces the real `:hover` pseudo-class with CSS.forcePseudoState (a
 * synthetic mouse move does not always register in a headless build) and
 * reads the computed colours of the chip, its label and its icon.
 *
 * @module measure-chip-hover
 */

import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9387;

const URL_ARG = process.argv[2] || 'http://landingwptest.local/en/';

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
await cdp('DOM.enable');
await cdp('CSS.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1000, deviceScaleFactor: 1 });
await cdp('Page.navigate', { url: URL_ARG });
await sleep(2500);

// Scroll the Knowledge section into view: the chips are below the fold, and
// a screenshot of the hero says nothing about them.
await evaluate(`(() => {
	const section = document.getElementById('knowledge');
	if (section) section.scrollIntoView({ block: 'center', behavior: 'instant' });
})()`);
await sleep(700);

const READ = `(() => {
	const section = document.getElementById('knowledge');
	if (!section) return null;
	const chips = [...section.querySelectorAll('a')].filter((a) => a.querySelector('.e-svg-base'));
	return chips.map((chip) => {
		const label = chip.querySelector('p');
		const svg = chip.querySelector('svg');
		const cs = getComputedStyle(chip);
		const lcs = label ? getComputedStyle(label) : null;
		const scs = svg ? getComputedStyle(svg) : null;
		return {
			text: (label ? label.textContent : chip.textContent).trim(),
			chipBg: cs.backgroundColor,
			chipColor: cs.color,
			chipBorder: cs.borderTopColor,
			labelColor: lcs ? lcs.color : null,
			svgColor: scs ? scs.color : null,
			svgStroke: svg ? (svg.getAttribute('stroke') || '') : null,
		};
	});
})()`;

const before = await evaluate(READ);

// Force the hover on the SECOND chip.
const doc = await cdp('DOM.getDocument', { depth: -1 });
const node = await cdp('DOM.querySelector', {
	nodeId: doc.root.nodeId,
	selector: '#knowledge a:has(> .e-svg-base):nth-of-type(2)',
});
if (!node.nodeId) {
	// nth-of-type counts among siblings of the same tag; the chips sit in
	// their own row, so fall back to the second matching anchor.
	const found = await evaluate(`(() => {
		const chips = [...document.querySelectorAll('#knowledge a')].filter((a) => a.querySelector('.e-svg-base'));
		return chips[1] ? chips[1].getAttribute('data-id') : null;
	})()`);
	if (found) {
		const n2 = await cdp('DOM.querySelector', {
			nodeId: doc.root.nodeId,
			selector: `[data-id="${found}"]`,
		});
		node.nodeId = n2.nodeId;
	}
}
if (node.nodeId) {
	await cdp('CSS.forcePseudoState', { nodeId: node.nodeId, forcedPseudoClasses: ['hover'] });
}
await sleep(600);

const after = await evaluate(READ);

// A picture of the hovered chip, so the result can be eyeballed too.
const shot = await cdp('Page.captureScreenshot', { format: 'png' });
if (shot.data) {
	const file = 'pipeline/out/chip-hover.png';
	writeFileSync(file, Buffer.from(shot.data, 'base64'));
	console.log('screenshot -> ' + file);
}

console.log(JSON.stringify({ url: URL_ARG, before, after }, null, 1));
ws.close();
