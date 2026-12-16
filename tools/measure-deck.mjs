#!/usr/bin/env node
/**
 * Verify the overlapping-deck geometry of the Technology section.
 *
 *   node tools/measure-deck.mjs [url]
 *
 * The deck treatment pulls each card up over the one before it, so the
 * question is whether the overlap COVERS anything the visitor needs. This
 * measures, per card:
 *
 *   - the card's own box and its z-index
 *   - how far the next card overlaps it
 *   - whether the CTA button of the BACK card is covered by the FRONT card
 *   - whether the CTA is inside its own card's visible area
 *
 * A card in front must overlap the one behind it (that is the design), but
 * it must NOT cover the back card's CTA.
 *
 * @module measure-deck
 */

import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9357;

const URL_ARG = process.argv[2] || 'http://landingwptest.local/emifree-landing/';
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
	// The section is found by its ID, not by its heading text — the German
	// document's heading is "Wählen Sie die richtige Filtrationstechnologie
	// für Ihren Prozess", so an English text match would find nothing.
	const section = document.getElementById('technology')
		|| [...document.querySelectorAll('h2')]
			.find(x => x.textContent.includes('Filtration Technology'))
			?.closest('.e-con');
	if (!section) return { err: 'no technology section' };
	// The rows are the elements whose COMPUTED z-index is 1 or 2 — the deck
	// stacks them. The z-index lives in a CSS class, not an inline style.
	const rows = [...section.querySelectorAll('div, a')]
		.filter(r => {
			const cs = getComputedStyle(r);
			const z = Number(cs.zIndex) || 0;
			return (z === 1 || z === 2) && r.querySelector('a, button') && r.querySelector('img');
		})
		.map(r => {
			const b = r.getBoundingClientRect();
			const cs = getComputedStyle(r);
			const cta = r.querySelector('a, button');
			const cr = cta ? cta.getBoundingClientRect() : null;
			return {
				box: { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) },
				zIndex: Number(cs.zIndex) || 0,
				marginTop: cs.marginTop,
				paddingBottom: cs.paddingBottom,
				cta: cr ? { x: Math.round(cr.x), y: Math.round(cr.y), w: Math.round(cr.width), h: Math.round(cr.height), text: cta.textContent.trim() } : null,
			};
		})
		.sort((a, b) => a.box.y - b.box.y);

	// Does each card's CTA get covered by the card in front?
	const overlaps = [];
	for (let i = 0; i < rows.length - 1; i++) {
		const back = rows[i];
		const front = rows[i + 1];
		const overlapPx = Math.round((back.box.y + back.box.h) - front.box.y);
		// The front card's top edge, vs the back card's CTA.
		const ctaBottom = back.cta ? back.cta.y + back.cta.h : null;
		const ctaCovered = ctaBottom !== null ? front.box.y < ctaBottom : false;
		// Also: is the CTA the topmost thing at its own centre point?
		const coveredBy = (() => {
			if (!back.cta) return false;
			const cx = back.cta.x + back.cta.w / 2;
			const cy = back.cta.y + back.cta.h / 2;
			const el = document.elementFromPoint(cx, cy);
			return el ? !back.cta.contains(el) && !el.contains(back.cta) : false;
		})();
		overlaps.push({
			backCardTop: back.box.y, frontCardTop: front.box.y,
			overlapPx,
			zIndexFront: front.zIndex, zIndexBack: back.zIndex,
			frontInFront: front.zIndex > back.zIndex,
			ctaCoveredByFrontEdge: ctaCovered,
			ctaHitTestCovered: coveredBy,
		});
	}
	return { rows, overlaps };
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

	const m = await evaluate(MEASURE);
	if (m.err) {
		report.widths.push({ width, error: m.err });
		continue;
	}
	report.widths.push({ width, rows: m.rows, overlaps: m.overlaps });
}

console.log('\nDeck geometry — ' + URL_ARG + '\n');
for (const w of report.widths) {
	if (w.error) {
		console.log(`  ${w.width}px  ERROR: ${w.error}\n`);
		continue;
	}
	console.log(`  ${w.width}px`);
	for (const r of w.rows) {
		console.log(
			`     card y=${String(r.box.y).padStart(5)} h=${String(r.box.h).padStart(4)}` +
				`  z=${r.zIndex}  margin-top=${r.marginTop}  pad-bottom=${r.paddingBottom}` +
				`  cta "${r.cta ? r.cta.text : '-'}"`
		);
	}
	for (const o of w.overlaps) {
		console.log(
			`     overlap ${String(o.overlapPx).padStart(4)}px` +
				`  front z=${o.zIndexFront} > back z=${o.zIndexBack}: ${o.frontInFront}` +
				`  | CTA covered by edge: ${o.ctaCoveredByFrontEdge}` +
				`  | CTA hit-test covered: ${o.ctaHitTestCovered}`
		);
	}
	console.log('');
}

writeFileSync('pipeline/out/deck-measurements.json', JSON.stringify(report, null, '\t'), 'utf8');
console.log('written -> pipeline/out/deck-measurements.json\n');

ws.close();
chrome.kill();
process.exit(0);
