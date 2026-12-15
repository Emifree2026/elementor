#!/usr/bin/env node
/**
 * Diagnose why the NATIVE MCP client cannot reach the Elementor MCP, while
 * `tools/mcpcall.js` can.
 *
 *   node tools/mcp-diagnose.mjs
 *
 * WHY
 * ---
 * The native MCP client fails with "Error POSTing to endpoint: ... 405 Not
 * Allowed" — but `mcpcall.js` reaches the same URL with the same
 * credentials and gets a session. So the difference is in the REQUEST, not
 * the server or the config.
 *
 * The credential is read from the user config and NEVER printed — only the
 * status codes and the response bodies are shown.
 *
 * @module mcp-diagnose
 */

import { readFileSync } from 'node:fs';

const cfg = JSON.parse(
	readFileSync(process.env.USERPROFILE + '/.claude.json', 'utf8')
);
const server = cfg.mcpServers['landing_wp_test-elementor'];
const URL = server.url;
const AUTH = server.headers.Authorization;

const BASE = {
	'Content-Type': 'application/json',
	Accept: 'application/json, text/event-stream',
	Authorization: AUTH,
};

const INIT = {
	jsonrpc: '2.0',
	id: 1,
	method: 'initialize',
	params: {
		protocolVersion: '2024-11-05',
		capabilities: {},
		clientInfo: { name: 'diagnose', version: '1' },
	},
};

/**
 * One probe: a method, a body, and any header changes.
 *
 * @param {string} label What is being probed.
 * @param {object} opts  method, body, headers, extra.
 */
async function probe(label, opts = {}) {
	const method = opts.method ?? 'POST';
	const headers = { ...BASE, ...(opts.headers ?? {}) };
	const init = {
		method: 'POST',
		headers,
		body: JSON.stringify(INIT),
	};
	if (opts.headers) delete init.headers['Content-Type'];

	try {
		const r = await fetch(opts.url ?? URL, init);
		const text = await r.text();
		const allow = r.headers.get('allow') ?? '';
		const ctype = r.headers.get('content-type') ?? '';
		const serverHdr = r.headers.get('server') ?? '';
		console.log(
			`  ${String(r.status).padEnd(4)} ${label.padEnd(46)}` +
				`${allow ? ' allow=' + allow : ''}${ctype ? ' ' + ctype.split(';')[0] : ''}` +
				`${serverHdr ? ' [' + serverHdr.slice(0, 24) + ']' : ''}`
		);
		if (r.status >= 400) {
			console.log(`       body: ${text.slice(0, 150).replace(/\s+/g, ' ')}`);
		}
		return r.status;
	} catch (e) {
		console.log(`  ERR  ${label.padEnd(46)} ${e.message}`);
		return 0;
	}
}

console.log('\nElementor MCP endpoint diagnosis\n');
console.log(`  url: ${URL}\n`);

console.log('  A. the handshake mcpcall.js performs');
await probe('POST initialize (full headers)');

console.log('\n  B. method / header variants');
await probe('GET on the endpoint', { method: 'GET' });
await probe('POST initialize, Accept: text/event-stream only', {
	headers: { Accept: 'text/event-stream' },
});
await probe('POST initialize, no Accept header', {
	headers: { Accept: undefined },
});
await probe('POST initialize, no Content-Type', {
	headers: { 'Content-Type': undefined },
});

console.log('\n  C. path variants');
await probe('POST, no trailing slash', { url: URL.replace(/\/$/, '') });
await probe('POST, /wp-json/elementor/mcp (no trailing slash, no slash-prefix)', {
	url: URL.replace('/wp-json/elementor/mcp/', '/wp-json/elementor/mcp'),
});
await probe('POST, index.php?rest_route form', {
	url: URL.replace('/wp-json/elementor/mcp/', '/index.php?rest_route=/elementor/mcp'),
});

console.log('\n  D. what the native client may send that we do not');
await probe('POST initialize + MCP-Protocol-Version 2025-06-18', {
	headers: { 'MCP-Protocol-Version': '2025-06-18' },
});
await probe('POST initialize + Origin header', {
	headers: { Origin: 'http://landingwptest.local' },
});
await probe('POST initialize, body with no params', {
	headers: {},
});
console.log('');
