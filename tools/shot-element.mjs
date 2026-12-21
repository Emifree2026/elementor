#!/usr/bin/env node
/**
 * Screenshot ONE element, zoomed in.
 *
 *   node tools/shot-element.mjs <url> <selector> <out.png> [scale]
 *
 * The contact cards' tiles are 48px across, which is too small to judge in
 * a full-section screenshot - so this clips to the element and renders it
 * at a device scale factor of 4, which is how a glyph's true shape (and
 * whether two things are drawn on top of each other) becomes visible.
 *
 * @module shot-element
 */

import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9393;

const URL_ARG = process.argv[2] || 'http://landingwptest.local/en/';
const SELECTOR = process.argv[3] || '#contact';
const OUT = process.argv[4] || 'pipeline/out/element.png';
const SCALE = parseFloat(process.argv[5] || '4');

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
await cdp('Emulation.setDeviceMetricsOverride', {
	width: 1280,
	height: 1000,
	deviceScaleFactor: SCALE,
	mobile: false,
});
await cdp('Page.navigate', { url: URL_ARG });
await sleep(2500);

const box = await evaluate(`(() => {
	const el = document.querySelector( ${JSON.stringify(SELECTOR)} );
	if ( ! el ) return null;
	el.scrollIntoView( { block: 'center', behavior: 'instant' } );
	const r = el.getBoundingClientRect();
	return { x: r.x + window.scrollX, y: r.y + window.scrollY, width: r.width, height: r.height };
})()`);

if (!box) {
	console.error(`no element matches ${SELECTOR}`);
	process.exit(1);
}
await sleep(500);

const shot = await cdp('Page.captureScreenshot', {
	format: 'png',
	clip: { x: box.x, y: box.y, width: box.width, height: box.height, scale: 1 },
	captureBeyondViewport: true,
});

writeFileSync(OUT, Buffer.from(shot.data, 'base64'));
console.log(`written -> ${OUT}`);
ws.close();
