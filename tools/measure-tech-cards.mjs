#!/usr/bin/env node
/**
 * Measure the Technology section's cards.
 *
 *   node tools/measure-tech-cards.mjs [url]
 *
 * The two technologies are stacked side by side, each card a fixed measure
 * with an image panel on the left and the copy on the right. This reports,
 * per width:
 *
 *   - the two cards' boxes: equal width, equal height, side by side
 *   - the image panel's box and its aspect ratio (the classic's is 4:3)
 *   - the photo's box inside the panel, and the mat the `contain` leaves
 *   - the copy column's width
 *   - the CTA's box, its link, and its hit target
 *   - the AI badge: present on the ECO AIR card, absent on the EARIA one
 *   - horizontal overflow
 *
 * @module measure-tech-cards
 */

import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9377;

const URL_ARG = process.argv[2] || 'http://landingwptest.local/en/';
const WIDTHS = [1280, 1024, 767, 390];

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

const MEASURE = `(() => {
	const section = document.getElementById('technology');
	if (!section) return { err: 'no #technology' };

	// The cards are the grid's children. The atomic grid widget's class is
	// e-grid-base.
	const grid = section.querySelector('.e-grid-base');
	if (!grid) return { err: 'no card grid' };
	const cards = [...grid.children];

	const describe = (card) => {
		const box = card.getBoundingClientRect();
		const img = card.querySelector('img');
		const cta = card.querySelector('a');
		// The panel is the element that holds the card image.
		const panelEl = img ? img.parentElement : null;
		const pr = panelEl ? panelEl.getBoundingClientRect() : null;
		const ir = img ? img.getBoundingClientRect() : null;
		const cr = cta ? cta.getBoundingClientRect() : null;

		// The IMG element fills the panel; the PAINTED photo is contained
		// inside it, so the mat is what the contain leaves over. The painted
		// size follows from the natural aspect ratio.
		let painted = null;
		if (ir && img.naturalWidth && img.naturalHeight) {
			const ratio = img.naturalWidth / img.naturalHeight;
			const w = Math.min(ir.width, ir.height * ratio);
			const h = w / ratio;
			painted = { w: Math.round(w), h: Math.round(h) };
		}

		return {
			box: { x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.width), h: Math.round(box.height) },
			panel: pr ? { w: Math.round(pr.width), h: Math.round(pr.height), ratio: +(pr.width / pr.height).toFixed(3) } : null,
			photo: painted,
			cta: cr ? { w: Math.round(cr.width), h: Math.round(cr.height), text: cta.textContent.trim(), href: cta.getAttribute('href') } : null,
			hasBadge: !!card.querySelector('svg'),
		};
	};

	const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;

	return {
		cards: cards.map(describe),
		overflow,
	};
})()`;

const report = { url: URL_ARG, widths: [] };

for (const width of WIDTHS) {
	await cdp('Emulation.setDeviceMetricsOverride', {
		width,
		height: 1000,
		deviceScaleFactor: 1,
		mobile: width < 768,
	});
	await cdp('Page.navigate', { url: URL_ARG });
	await sleep(2400);

	// The card images are lazy, and the section sits below the fold — so
	// scroll it into view and wait for them, or the natural size is 0 and
	// the painted photo cannot be worked out.
	await evaluate(`(async () => {
		const el = document.getElementById('technology');
		if (!el) return;
		el.scrollIntoView({ block: 'center' });
		await new Promise(r => setTimeout(r, 400));
		const deadline = new Promise(r => setTimeout(r, 3000));
		await Promise.race([
			Promise.all([...el.querySelectorAll('img')].map(i => i.complete ? null : i.decode().catch(() => {}))),
			deadline,
		]);
	})()`);
	await sleep(600);

	const m = await evaluate(MEASURE);
	if (m.err) {
		report.widths.push({ width, error: m.err });
		continue;
	}
	report.widths.push({ width, ...m });
}

console.log('\nTechnology cards — ' + URL_ARG + '\n');
for (const w of report.widths) {
	if (w.error) {
		console.log(`  ${w.width}px  ERROR: ${w.error}\n`);
		continue;
	}
	const [a, b] = w.cards;
	const sideBySide = b.box.x >= a.box.x + a.box.w;
	console.log(`  ${w.width}px`);
	console.log(
		`     card 1  ${a.box.w}x${a.box.h} at x=${a.box.x}   badge:${a.hasBadge ? 'yes' : 'no'}`
	);
	console.log(
		`     card 2  ${b.box.w}x${b.box.h} at x=${b.box.x}   badge:${b.hasBadge ? 'yes' : 'no'}`
	);
	if (sideBySide) {
		// Side by side, the two cards are one row and must match.
		console.log(
			`     equal size: ${a.box.w === b.box.w && a.box.h === b.box.h ? 'yes' : 'NO (widths ' +
				a.box.w + '/' + b.box.w + ', heights ' + a.box.h + '/' + b.box.h + ')'}`
		);
		console.log('     layout: side by side');
	} else {
		// Stacked, each card sizes to its own content.
		console.log('     layout: stacked (one column)');
	}
	for (const [i, c] of [a, b].entries()) {
		if (!c.panel) continue;
		const photo = c.photo
			? `photo ${c.photo.w}x${c.photo.h}  mat ${Math.round((c.panel.w - c.photo.w) / 2)}px/side`
			: 'photo (not loaded)';
		console.log(
			`     card ${i + 1} panel ${c.panel.w}x${c.panel.h} ratio ${c.panel.ratio}` +
				`  ${photo}` +
				`  cta ${c.cta.w}x${c.cta.h} "${c.cta.text}" -> ${c.cta.href}`
		);
	}
	console.log(`     horizontal overflow: ${w.overflow}px`);
	console.log('');
}

writeFileSync('pipeline/out/tech-card-measurements.json', JSON.stringify(report, null, '\t'), 'utf8');
console.log('written -> pipeline/out/tech-card-measurements.json\n');

ws.close();
chrome.kill();
process.exit(0);
