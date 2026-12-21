#!/usr/bin/env node
/**
 * Screenshot one section of a page.
 *
 *   node tools/shot-section.mjs <url> <selector-or-id> <out.png> [width] [height]
 *
 * The page is loaded, the element is located, and the clip is taken from its
 * real bounding box — so the shot shows the section as it actually renders,
 * not whatever the fragment scrolled to.
 *
 * ── WHY THE VIEWPORT IS RESIZED FIRST ─────────────────────────────────────
 *
 * Two things go wrong with a naive clip capture of a section below the fold:
 *
 *   1. `loading="lazy"` images never enter the viewport, so they never
 *      fetch, and the shot shows empty grey frames.
 *   2. `captureBeyondViewport: true` — the way to photograph something taller
 *      than the viewport — RESIZES the viewport to the full page height,
 *      which resets the lazy-loading state and paints the images blank
 *      again.
 *
 * So the viewport is resized to the SECTION's height instead. The section then
 * fits in the viewport, its images load, and the clip needs no
 * `captureBeyondViewport` at all.
 *
 * @module shot-section
 */

import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9363;

const [url, target, out, widthArg, heightArg] = process.argv.slice(2);
if (!url || !target || !out) {
	console.error('usage: node tools/shot-section.mjs <url> <selector|id> <out.png> [width] [height]');
	process.exit(1);
}
const WIDTH = Number(widthArg) || 1280;
const MAX_HEIGHT = Number(heightArg) || 3000;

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

// The Silktide consent banner is fixed to the bottom-left and lands on top
// of whatever the shot is of. It is a screenshot concern only — nothing on
// the page changes.
await evaluate(`(() => {
	const s = document.createElement('style');
	s.id = 'emifree-shot-hide-overlays';
	s.textContent = '#stcm-wrapper, #stcm-banner { display: none !important; }';
	document.head.appendChild(s);
	return true;
})()`);
await sleep(400);

const FIND = `(() => {
	const el = document.getElementById(${JSON.stringify(target)}) ||
		document.querySelector(${JSON.stringify(target)});
	if (!el) return null;
	const r = el.getBoundingClientRect();
	return {
		x: Math.round(r.x),
		y: Math.round(r.y),
		// The screenshot clip is in PAGE coordinates; getBoundingClientRect is
		// viewport-relative. Both are needed.
		pageY: Math.round(r.y + window.scrollY),
		width: Math.round(r.width),
		height: Math.round(r.height),
	};
})()`;

let box = await evaluate(FIND);
if (!box) {
	console.error('element not found: ' + target);
	process.exit(1);
}

// Resize the viewport to the section, so the section fits and its lazy
// images are inside the viewport.
const viewHeight = Math.min(Math.max(box.height + 40, 400), MAX_HEIGHT);
await cdp('Emulation.setDeviceMetricsOverride', {
	width: WIDTH,
	height: viewHeight,
	deviceScaleFactor: 1,
	mobile: WIDTH < 768,
});
await sleep(1200);

box = await evaluate(FIND);
if (!box) {
	console.error('element vanished after the viewport resize: ' + target);
	process.exit(1);
}

// Bring it to the top of the viewport and let its images fetch. The wait is
// bounded: `img.decode()` never settles for an image the browser decided not
// to fetch, and an unbounded awaitPromise hangs the whole capture.
await evaluate(`(async () => {
	const el = document.getElementById(${JSON.stringify(target)}) ||
		document.querySelector(${JSON.stringify(target)});
	if (!el) return 0;
	el.scrollIntoView({ block: 'start' });
	await new Promise(r => setTimeout(r, 400));
	const deadline = new Promise(r => setTimeout(r, 3000));
	await Promise.race([
		Promise.all([...el.querySelectorAll('img')].map(i => i.complete ? null : i.decode().catch(() => {}))),
		deadline,
	]);
	return el.querySelectorAll('img').length;
})()`);
await sleep(1200);

box = await evaluate(FIND);
console.log(`element box: ${JSON.stringify(box)}  viewport: ${WIDTH}x${viewHeight}`);

const shot = await cdp('Page.captureScreenshot', {
	format: 'png',
	clip: {
		x: box.x,
		y: box.pageY,
		width: box.width,
		height: Math.min(box.height, viewHeight),
		scale: 1,
	},
	captureBeyondViewport: false,
});

writeFileSync(out, Buffer.from(shot.data, 'base64'));
console.log('written -> ' + out);

ws.close();
chrome.kill();
process.exit(0);
