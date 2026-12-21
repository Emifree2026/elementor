#!/usr/bin/env node
/**
 * Verify the language switcher: from each tree, where does each option go?
 *
 *   node tools/measure-lang-switch.mjs
 *
 * The switcher remaps between the trees, and each tree has its own hub
 * stems and its own sub-page slugs, so the target URL depends on BOTH the
 * language picked and the page the visitor is on. The mapping is a table
 * in assets/js/sections/header.js, and a table is easy to get subtly
 * wrong — so it is measured, not read.
 *
 * The click is REAL: the option navigates. So every case starts from a
 * fresh load of the page under test, and the result is where the browser
 * ended up.
 *
 * @module measure-lang-switch
 */

import { spawn } from 'node:child_process';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9391;

/** The pages the switcher is measured on, and the tree each belongs to. */
const PAGES = [
	['http://landingwptest.local/en/', 'EN home'],
	['http://landingwptest.local/de/', 'DE home'],
	['http://landingwptest.local/es/', 'ES home'],
	['http://landingwptest.local/en/knowledge/about/', 'EN knowledge hub'],
	['http://landingwptest.local/de/wissen/ueber-uns/', 'DE knowledge hub'],
	['http://landingwptest.local/en/products/mechanical/', 'EN products hub'],
	['http://landingwptest.local/de/produkte/mechanische-filtration/', 'DE products hub'],
	['http://landingwptest.local/impressum/', 'EN legal page'],
];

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

const report = [];

for (const [url, label] of PAGES) {
	const row = { page: label, from: new URL(url).pathname, to: {} };

	// Which options does this page offer?
	await cdp('Page.navigate', { url });
	await sleep(1800);
	const codes = await evaluate(
		`[...document.querySelectorAll( '.emifree-lang-option' )].map( ( b ) => b.getAttribute( 'data-lang' ) )`
	);

	for (const code of codes) {
		// A fresh load for every case: the click navigates for real.
		await cdp('Page.navigate', { url });
		await sleep(1500);
		await evaluate(
			`(() => {
				const btn = document.querySelector( '.emifree-lang-option[data-lang="${code}"]' );
				if ( btn ) btn.click();
				return null;
			})()`
		);
		await sleep(1500);
		row.to[code] = await evaluate(`location.pathname + location.search`);
	}

	report.push(row);
}

console.log(JSON.stringify(report, null, 1));
ws.close();
