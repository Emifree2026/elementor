#!/usr/bin/env node
/**
 * Measure the Technology section in a real browser.
 *
 *   node tools/measure-tech.mjs [url]
 *
 * Reports, at each width, the things that decide whether the section reads
 * well: the card boxes, where each element sits inside its card, whether the
 * image is letterboxed inside its box, the visible size of the text, and
 * whether the two cards are visually distinguishable from each other.
 *
 * @module measure-tech
 */

import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9351;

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
	// The technology section: the h2 that names it, up to the next section's
	// heading. The landing page ALSO has a products section whose cards link
	// to the same URLs, so walking up from a card finds the WRONG section.
	const h2 = [...document.querySelectorAll('h2')].find(x => x.textContent.includes('Filtration Technology'));
	if (!h2) return { err: 'no technology heading' };
	// The section element that carries the id "technology".
	const section = document.getElementById('technology') || h2.closest('.e-con');
	if (!section) return { err: 'no technology section element' };
	const rect = (e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
	// The technology ROWS are the elements that hold the card image AND the
	// "Compare" button. The elements carry no DOM id (the rebuild drops the
	// cssid), so find them by structure: an image plus a button.
	const cards = [...section.querySelectorAll('.e-flexbox, .e-con')]
		.filter(c => c.querySelector('img') && c.querySelector('a, button'))
		.filter(c => {
			// The row must contain BOTH card images' siblings — i.e. it is a
			// technology row, not the section wrapper.
			const r = c.getBoundingClientRect();
			return r.width > 200 && r.height > 120;
		})
		.slice(0, 2)
		.map(c => {
		const r = c.getBoundingClientRect();
		const img = c.querySelector('img');
		const h3 = c.querySelector('h3');
		const p = c.querySelector('p');
		const ir = img ? img.getBoundingClientRect() : null;
		const cs = img ? getComputedStyle(img) : null;
		const pc = p ? getComputedStyle(p) : null;
		const hc = h3 ? getComputedStyle(h3) : null;
		// The row has SEVERAL paragraphs: the badge (a pill), the claim (the
		// body copy) and the button. The claim is the one that is not a pill
		// and not the button label.
		const paras = [...c.querySelectorAll('p')];
		const badgeP = paras.find(x => {
			const s = getComputedStyle(x);
			return s.borderRadius && s.borderRadius.includes('9999');
		});
		const claimP = paras.find(x => x !== badgeP && x.textContent.trim().length > 20);
		const claimCs = claimP ? getComputedStyle(claimP) : null;
		const badgeCs = badgeP ? getComputedStyle(badgeP) : null;
		const cta = c.querySelector('a, button');
		const ctaCs = cta ? getComputedStyle(cta) : null;
		return {
			href: c.getAttribute('href'),
			box: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
			imgBox: ir ? { w: Math.round(ir.width), h: Math.round(ir.height) } : null,
			imgFit: cs ? cs.objectFit : null,
			imgNatural: img ? [img.naturalWidth, img.naturalHeight] : null,
			letterbox: (ir && cs && cs.objectFit === 'contain' && img.naturalHeight > 0)
				? +(ir.height - (ir.width * img.naturalHeight / img.naturalWidth)).toFixed(1)
				: 0,
			h3: h3 ? { text: h3.textContent.trim(), size: hc ? hc.fontSize : null } : null,
			badge: badgeP ? { text: badgeP.textContent.trim(), size: badgeCs ? badgeCs.fontSize : null, bg: badgeCs ? badgeCs.backgroundColor : null, fg: badgeCs ? badgeCs.color : null } : null,
			claim: claimP ? { text: claimP.textContent.trim().slice(0, 60), size: claimCs ? claimCs.fontSize : null, color: claimCs ? claimCs.color : null } : null,
			cta: cta ? { text: cta.textContent.trim(), size: ctaCs ? ctaCs.fontSize : null, bg: ctaCs ? ctaCs.backgroundColor : null, color: ctaCs ? ctaCs.color : null, tag: cta.tagName } : null,
		};
	});
	return {
		section: rect(section),
		h2: { size: getComputedStyle(h2).fontSize, text: h2.textContent.trim() },
		cards,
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

	const m = await evaluate(MEASURE);
	if (m.err) {
		report.widths.push({ width, error: m.err });
		continue;
	}

	report.widths.push({
		width,
		h2: m.h2,
		section: m.section,
		cards: m.cards,
	});
}

console.log('\nTechnology section measurements — ' + URL_ARG + '\n');
for (const w of report.widths) {
	if (w.error) {
		console.log(`  ${w.width}px  ERROR: ${w.error}\n`);
		continue;
	}
	console.log(`  ${w.width}px   section ${w.section.w}x${w.section.h}   h2 ${w.h2.size}`);
	for (const c of w.cards) {
		console.log(
			`      row ${String(c.box.w).padStart(4)}x${String(c.box.h).padStart(4)}` +
				`  img ${c.imgBox ? c.imgBox.w + 'x' + c.imgBox.h : '-'} (${c.imgFit})` +
				`  h3 ${c.h3 ? c.h3.size : '-'}` +
				`  badge ${c.badge ? c.badge.size : '-'}` +
				`  claim ${c.claim ? c.claim.size : '-'}` +
				`  cta ${c.cta ? c.cta.tag + ' ' + c.cta.size + ' ' + c.cta.text : '-'}`
		);
	}
	console.log('');
}

writeFileSync('pipeline/out/tech-measurements.json', JSON.stringify(report, null, '\t'), 'utf8');
console.log('written -> pipeline/out/tech-measurements.json\n');

ws.close();
chrome.kill();
process.exit(0);
