#!/usr/bin/env node
/**
 * Check that the section's images actually LOAD, and that they fill their
 * frame.
 *
 *   node tools/check-images.mjs [url] [sectionId]
 *
 * A clip-capture can photograph a section without scrolling it into view, so
 * `loading="lazy"` images never fetch and the shot shows empty frames. This
 * scrolls the section into view first, waits for the images to decode, and
 * reports each one's natural size — so a genuinely broken image is
 * distinguishable from a capture artefact.
 *
 * It also reports the parent chain, which is how an image that renders
 * SMALLER than its frame shows up: the frame's content box is what the
 * image's `width: 100%` resolves against, and Elementor's flexbox base
 * class puts 10px of padding on it.
 *
 * @module check-images
 */

import { spawn } from 'node:child_process';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9369;

const URL_ARG = process.argv[2] || 'http://landingwptest.local/emifree-landing/';
const SECTION = process.argv[3] || 'technology';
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
		/* not up */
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
	deviceScaleFactor: 1,
	mobile: false,
});
await cdp('Page.navigate', { url: URL_ARG });
await sleep(2500);

// Scroll the section into view so the lazy images fetch.
await evaluate(`(() => {
	const el = document.getElementById(${JSON.stringify(SECTION)});
	if (el) el.scrollIntoView({ block: 'center' });
})()`);
await sleep(2000);
// Walk down the section so every lazy image in it is triggered.
await evaluate(`(() => {
	const el = document.getElementById(${JSON.stringify(SECTION)});
	if (!el) return;
	const r = el.getBoundingClientRect();
	for (let y = 0; y < r.height; y += 300) window.scrollBy(0, 300);
})()`);
await sleep(2000);

const imgs = await evaluate(`(() => {
	const el = document.getElementById(${JSON.stringify(SECTION)});
	if (!el) return { err: 'no section' };
	return [...el.querySelectorAll('img')].map(i => {
		const r = i.getBoundingClientRect();
		const cs = getComputedStyle(i);
		// The parent chain: an image only fills its frame if the box it
		// resolves against is the frame itself.
		const chain = [];
		for (let p = i.parentElement, d = 0; p && d < 3; p = p.parentElement, d++) {
			const pr = p.getBoundingClientRect();
			const pcs = getComputedStyle(p);
			chain.push({
				tag: p.tagName.toLowerCase(),
				cls: (p.className || '').toString().split(' ').slice(0, 2).join('.'),
				box: [Math.round(pr.width), Math.round(pr.height)],
				display: pcs.display,
				overflow: pcs.overflow,
				bg: pcs.backgroundColor,
			});
		}
		return {
			src: (i.currentSrc || i.src || '').split('/').pop(),
			natural: [i.naturalWidth, i.naturalHeight],
			rendered: [Math.round(r.width), Math.round(r.height)],
			complete: i.complete,
			loading: i.loading,
			alt: i.alt,
			imgStyle: { w: cs.width, h: cs.height, display: cs.display, objectFit: cs.objectFit },
			chain,
		};
	});
})()`);

console.log('\nImage load check — ' + URL_ARG + '  #' + SECTION + '\n');
if (imgs.err) {
	console.log('  ERROR: ' + imgs.err + '\n');
} else {
	for (const i of imgs) {
		const loaded = i.natural[0] > 0;
		console.log(
			`  ${loaded ? '[ok  ]' : '[FAIL]'} ${i.src.padEnd(34)}` +
				` natural ${i.natural[0]}x${i.natural[1]}`.padEnd(18) +
				` rendered ${i.rendered[0]}x${i.rendered[1]}`.padEnd(16) +
				` loading=${i.loading}`
		);
		console.log(`         img css: w=${i.imgStyle.w} h=${i.imgStyle.h} display=${i.imgStyle.display} fit=${i.imgStyle.objectFit}`);
		for (const p of i.chain) {
			console.log(`         ${'  '.repeat(1)}<${p.tag}.${p.cls}> box ${p.box[0]}x${p.box[1]} display=${p.display} overflow=${p.overflow} bg=${p.bg}`);
		}
	}
	const failed = imgs.filter((i) => i.natural[0] === 0).length;
	console.log(`\n  ${imgs.length} images, ${failed} failed to load\n`);
}

ws.close();
chrome.kill();
process.exit(0);
