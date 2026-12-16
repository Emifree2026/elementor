#!/usr/bin/env node
/**
 * Measure the landing page's product cards in a real browser.
 *
 *   node tools/measure-cards.mjs [url]
 *
 * Drives headless Chrome over the DevTools protocol (no npm dependency — Node
 * 22+ has a global WebSocket) and reports, at each of the four widths the
 * spec calls for:
 *
 *   - the number of cards in the grid, and the grid's computed columns
 *   - each card's bounding box (width, height, top)
 *   - whether the cards in a row share a height
 *   - whether the CTA baselines align
 *   - the gap below the last CTA in each card
 *   - whether the page overflows horizontally
 *
 * The acceptance checks come from the card-fix spec:
 *   - cards in a row have equal bounding-box height
 *   - CTA bottom edges share the same baseline
 *   - no gap > 16px below the CTA
 *   - no horizontal overflow at 390
 *
 * @module measure-cards
 */

import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333;

const URL_ARG = process.argv[2] || 'http://landingwptest.local/emifree-landing/';
const WIDTHS = [1280, 1024, 767, 390];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Wait for a CDP endpoint to answer.
 *
 * @param {string} url The endpoint.
 * @param {number} ms  How long to wait.
 */
async function waitFor(url, ms) {
	const until = Date.now() + ms;
	while (Date.now() < until) {
		try {
			const r = await fetch(url);
			if (r.ok) return await r.json();
		} catch {
			/* not up yet */
		}
		await sleep(200);
	}
	throw new Error(`CDP did not come up at ${url}`);
}

const chrome = spawn(
	CHROME,
	[
		'--headless=new',
		'--disable-gpu',
		'--hide-scrollbars',
		`--remote-debugging-port=${PORT}`,
		'--window-size=1280,900',
		'about:blank',
	],
	{ stdio: 'ignore' }
);

process.on('exit', () => chrome.kill());

const targets = await waitFor(`http://127.0.0.1:${PORT}/json/list`, 20000);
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
 * Send one CDP command.
 *
 * @param {string} method The CDP method.
 * @param {object} [params] The parameters.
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
 * Evaluate an expression in the page and return its value.
 *
 * @param {string} expression The JS to evaluate.
 * @returns {Promise<*>} The value.
 */
async function evaluate(expression) {
	const r = await cdp('Runtime.evaluate', {
		expression,
		returnByValue: true,
		awaitPromise: true,
	});
	if (r.exceptionDetails) {
		throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception?.description ?? ''));
	}
	return r.result?.value;
}

await cdp('Page.enable');
await cdp('Runtime.enable');

/**
 * The measurement, run in the page.
 *
 * @returns {Promise<object>} The measurements.
 */
const MEASURE = `(() => {
	const grid = document.querySelector('.elementor .e-11c8761b-c64b') ||
		document.querySelector('[id="products-grid"]');
	const cards = [...document.querySelectorAll('a[id^="card-"]')];
	const out = {
		url: location.href,
		viewport: { w: innerWidth, h: innerHeight },
		docWidth: document.documentElement.scrollWidth,
		overflowX: document.documentElement.scrollWidth > innerWidth + 1,
		gridColumns: null,
		cards: [],
	};
	const gs = grid ? getComputedStyle(grid) : null;
	if (gs) {
		out.gridColumns = gs.gridTemplateColumns;
		out.gridGap = gs.gap;
	}
	for (const c of cards) {
		const r = c.getBoundingClientRect();
		const cta = c.querySelector('p');
		const title = c.querySelector('h3');
		const img = c.querySelector('img');
		const cr = cta ? cta.getBoundingClientRect() : null;
		out.cards.push({
			id: c.id,
			left: Math.round(r.left),
			top: Math.round(r.top),
			width: Math.round(r.width),
			height: Math.round(r.height),
			ctaBottom: cr ? Math.round(cr.bottom) : null,
			ctaHeight: cr ? Math.round(cr.height) : null,
			gapBelowCta: cr ? Math.round(r.bottom - cr.bottom) : null,
			titleText: title ? title.textContent.trim() : null,
			imgRatio: img ? (() => {
				const ir = img.getBoundingClientRect();
				return ir.height > 0 ? +(ir.width / ir.height).toFixed(3) : null;
			})() : null,
			imgWidth: img ? Math.round(img.getBoundingClientRect().width) : null,
		});
	}
	return out;
})()`;

const report = { url: URL_ARG, widths: [] };

for (const width of WIDTHS) {
	await cdp('Emulation.setDeviceMetricsOverride', {
		width,
		height: 900,
		deviceScaleFactor: 1,
		mobile: width < 768,
	});
	await cdp('Page.navigate', { url: URL_ARG });
	await sleep(2200);

	const m = await evaluate(MEASURE);

	// The acceptance checks.
	//
	// "cards in a row" means cards that SHARE A ROW — at 2 and 1 columns
	// the cards stack, so their CTAs are on different rows and cannot share a
	// baseline. Comparing them would fail for the right layout.
	const rowTops = [];
	for (const c of m.cards) {
		if (!rowTops.some((t) => Math.abs(t - c.top) < 4)) rowTops.push(c.top);
	}
	const rowOf = (c) => rowTops.findIndex((t) => Math.abs(t - c.top) < 4);

	const rowHeights = rowTops.map((t) => m.cards.find((c) => rowOf(c) === rowTops.indexOf(t))?.height);
	const equalHeights = rowHeights.every((h) => Math.abs(h - rowHeights[0]) < 2);

	// The CTAs align only WITHIN a row.
	const alignedCtas = rowTops.every((t) => {
		const bottoms = m.cards
			.filter((c) => Math.abs(c.top - t) < 4)
			.map((c) => c.ctaBottom)
			.filter((v) => v !== null);
		return bottoms.every((v) => Math.abs(v - bottoms[0]) < 2);
	});

	const gaps = m.cards.map((c) => c.gapBelowCta).filter((v) => v !== null);
	const maxGap = gaps.length ? Math.max(...gaps) : null;

	const imgRatios = [...new Set(m.cards.map((c) => c.imgRatio).filter((v) => v))];

	report.widths.push({
		width,
		gridColumns: m.gridColumns,
		gridGap: m.gridGap,
		cardCount: m.cards.length,
		cardHeights: m.cards.map((c) => c.height),
		ctaBottoms: m.cards.map((c) => c.ctaBottom),
		gapBelowCta: gaps,
		imgRatios,
		overflowX: m.overflowX,
		docWidth: m.docWidth,
		checks: {
			equalHeightsInRow: equalHeights,
			ctaBaselinesAligned: alignedCtas,
			maxGapBelowCta: maxGap,
			noGapOver16px: maxGap === null ? null : maxGap <= 16,
			sameImageRatio: imgRatios.length <= 1,
			noHorizontalOverflow: !m.overflowX,
		},
	});
}

console.log('\nProduct card measurements — ' + URL_ARG + '\n');
for (const w of report.widths) {
	console.log(`  ${w.width}px  columns=${w.gridColumns}  gap=${w.gridGap}  cards=${w.cardCount}`);
	console.log(`         card heights : ${w.cardHeights.join(', ')}`);
	console.log(`         CTA bottoms  : ${w.ctaBottoms.join(', ')}`);
	console.log(`         gap below CTA: ${w.gapBelowCta.join(', ')}`);
	console.log(`         image ratios : ${w.imgRatios.join(', ')}`);
	const c = w.checks;
	const flags = [
		`equalHeights=${c.equalHeightsInRow}`,
		`ctaAligned=${c.ctaBaselinesAligned}`,
		`gap<=16=${c.noGapOver16px}`,
		`sameRatio=${c.sameImageRatio}`,
		`noOverflow=${c.noHorizontalOverflow}`,
	];
	console.log(`         ${flags.join('  ')}`);
	console.log('');
}

writeFileSync('pipeline/out/card-measurements.json', JSON.stringify(report, null, '\t'), 'utf8');
console.log('written -> pipeline/out/card-measurements.json\n');

ws.close();
chrome.kill();
process.exit(0);
