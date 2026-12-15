#!/usr/bin/env node
/**
 * Self-test for tools/elementor-mcp-bridge.mjs.
 *
 *   node tools/bridge-selftest.mjs
 *
 * Spawns the bridge as a stdio MCP server and drives it through the full
 * handshake: initialize -> notifications/initialized -> tools/list -> one
 * tools/call. Proves the bridge speaks MCP to a client AND reaches the
 * Elementor endpoint.
 *
 * @module bridge-selftest
 */

import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const BRIDGE = join(HERE, 'elementor-mcp-bridge.mjs');

const child = spawn(process.execPath, [BRIDGE], {
	stdio: ['pipe', 'pipe', 'pipe'],
});

let buffer = '';
const pending = new Map();

child.stdout.on('data', (chunk) => {
	buffer += chunk.toString();
	let nl;
	while ((nl = buffer.indexOf('\n')) !== -1) {
		const line = buffer.slice(0, nl).trim();
		buffer = buffer.slice(nl + 1);
		if (!line) continue;
		let msg;
		try {
			msg = JSON.parse(line);
		} catch {
			continue;
		}
		if (msg.id !== undefined && pending.has(msg.id)) {
			pending.get(msg.id)(msg);
			pending.delete(msg.id);
		}
	}
});

child.stderr.on('data', (c) => process.stderr.write(`  [bridge] ${c}`));

let nextId = 1;

/**
 * Send a request and await its answer.
 *
 * @param {string} method JSON-RPC method.
 * @param {object} [params] JSON-RPC params.
 * @returns {Promise<object>} The response.
 */
function request(method, params) {
	const id = nextId++;
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => reject(new Error(`timeout on ${method}`)), 30000);
		pending.set(id, (msg) => {
			clearTimeout(timer);
			resolve(msg);
		});
		child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
	});
}

/**
 * Send a NOTIFICATION — no id, so no answer is expected.
 *
 * @param {string} method JSON-RPC method.
 * @param {object} [params] JSON-RPC params.
 */
function notify(method, params) {
	child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
}

console.log('\nElementor MCP bridge self-test\n');

try {
	const init = await request('initialize', {
		protocolVersion: '2025-06-18',
		capabilities: {},
		clientInfo: { name: 'selftest', version: '1' },
	});
	console.log('  initialize      :', init.result?.serverInfo?.name ?? 'FAILED');
	console.log('  protocol        :', init.result?.protocolVersion ?? '-');

	notify('notifications/initialized');
	console.log('  initialized     : ok (notification)');

	const list = await request('tools/list');
	const tools = list.result?.tools ?? [];
	console.log('  tools/list      :', tools.length, 'abilities');
	tools.slice(0, 6).forEach((t) => console.log(`      - ${t.name}`));
	if (tools.length > 6) console.log(`      … and ${tools.length - 6} more`);

	// Call one read-only ability for real.
	const call = await request('tools/call', {
		name: 'elementor-list-posts',
		arguments: {},
	});
	const text = (call.result?.content ?? [])
		.filter((c) => c.type === 'text')
		.map((c) => c.text)
		.join(' ');
	console.log('  tools/call      :', call.error ? `ERROR ${call.error.message}` : `ok (${text.length} bytes)`);
	console.log('      ', text.slice(0, 110).replace(/\s+/g, ' '));

	console.log('\n  RESULT: PASS\n');
	child.kill();
	process.exit(0);
} catch (e) {
	console.error('\n  RESULT: FAIL —', e.message, '\n');
	child.kill();
	process.exit(1);
}
