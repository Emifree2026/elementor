#!/usr/bin/env node
/**
 * Elementor MCP — stdio bridge.
 *
 *   node tools/elementor-mcp-bridge.mjs
 *
 * Register it with the MCP client as a STDIO server:
 *
 *   {
 *     "mcpServers": {
 *       "elementor": {
 *         "type": "stdio",
 *         "command": "node",
 *         "args": ["C:/Users/vpedr/Projects/emifree-elementor/tools/elementor-mcp-bridge.mjs"]
 *       }
 *     }
 *   }
 *
 * WHY A BRIDGE
 * ------------
 * The Elementor MCP endpoint is a WordPress REST route
 * (`/wp-json/elementor/mcp/`) that answers the MCP HTTP transport. The
 * native HTTP MCP client in this session cannot complete the handshake
 * against it — it fails with `405 Not Allowed` — while the very same
 * endpoint, called with the headers the MCP HTTP transport requires,
 * completes `initialize` and lists all 22 abilities.
 *
 * The difference is the REQUEST, not the server: the route registers
 * `POST`, and the native client's request is rejected before it reaches
 * WordPress. Rather than keep guessing at the client's request shape, this
 * bridge does the one thing that is known to work — it speaks the same HTTP
 * transport as `tools/mcpcall.js` — and exposes it over stdio, which every
 * MCP client speaks natively.
 *
 * It also means agents get the abilities DIRECTLY, as `mcp__elementor__*`
 * tools, instead of shelling out to `node tools/mcprun.js` and parsing
 * files.
 *
 * The URL and the Authorization header are read from the user config
 * (`~/.claude.json`), never hardcoded — so a typo cannot produce a 401 that
 * looks like a missing server.
 *
 * @module elementor-mcp-bridge
 */

import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const CONFIG = process.env.USERPROFILE + '/.claude.json';

/* ------------------------------------------------------------------ *
 * The upstream endpoint
 * ------------------------------------------------------------------ */

let server = null;
try {
	const cfg = JSON.parse(readFileSync(CONFIG, 'utf8'));
	server = cfg.mcpServers?.['landing_wp_test-elementor'] ?? null;
} catch {
	/* handled below */
}

if (!server?.url) {
	process.stderr.write(
		'[elementor-mcp-bridge] no "landing_wp_test-elementor" entry in ~/.claude.json\n'
	);
	process.exit(1);
}

const URL = server.url;
const AUTH = server.headers?.Authorization;

let sessionId = null;

/**
 * One JSON-RPC call to the upstream endpoint.
 *
 * @param {string} method JSON-RPC method.
 * @param {object} [params] JSON-RPC params.
 * @returns {Promise<object|null>} The parsed response, or null for a notification.
 */
async function upstream(method, params) {
	const headers = {
		'Content-Type': 'application/json',
		// The MCP HTTP transport requires BOTH media types in Accept.
		Accept: 'application/json, text/event-stream',
		Authorization: AUTH,
	};
	if (sessionId) headers['Mcp-Session-Id'] = sessionId;

	const body = { jsonrpc: '2.0', method };
	if (params !== undefined) body.params = params;
	if (method !== 'notifications/initialized') {
		body.id = Math.floor(Math.random() * 1e9);
	}

	const res = await fetch(URL, { method: 'POST', headers, body: JSON.stringify(body) });

	const sid = res.headers.get('mcp-session-id');
	if (sid) sessionId = sid;

	const text = await res.text();
	if (!text.trim()) return null;

	// The endpoint may answer as application/json or as an SSE frame.
	if (res.headers.get('content-type')?.includes('text/event-stream')) {
		const dataLine = text.split('\n').find((l) => l.startsWith('data:'));
		if (!dataLine) return null;
		return JSON.parse(dataLine.slice(5).trim());
	}
	try {
		return JSON.parse(text);
	} catch {
		return null;
	}
}

/**
 * Establish the MCP session with the upstream endpoint.
 */
async function handshake() {
	await upstream('initialize', {
		protocolVersion: '2025-06-18',
		capabilities: {},
		clientInfo: { name: 'elementor-mcp-bridge', version: '1.0.0' },
	});
	await upstream('notifications/initialized');
}

/* ------------------------------------------------------------------ *
 * The stdio side
 * ------------------------------------------------------------------ */

const rl = createInterface({ input: process.stdin });

/**
 * Handle one client request.
 *
 * @param {object} msg The JSON-RPC message from the client.
 */
async function handle(msg) {
	const { id, method, params } = msg;

	// A notification has no id and expects no answer.
	const isNotification = id === undefined || id === null;

	try {
		if (method === 'initialize') {
			const res = await upstream('initialize', params);
			const result = res?.result ?? {};
			if (!isNotification) {
				write({
					jsonrpc: '2.0',
					id,
					result: {
						protocolVersion: result.protocolVersion ?? '2025-06-18',
						capabilities: result.capabilities ?? { tools: {} },
						serverInfo: result.serverInfo ?? { name: 'elementor', version: '4.3.5' },
					},
				});
			}
			return;
		}

		if (method === 'notifications/initialized') {
			await upstream('notifications/initialized');
			return;
		}

		const res = await upstream(method, params);
		if (isNotification) return;

		if (res?.error) {
			write({ jsonrpc: '2.0', id, error: res.error });
			return;
		}
		write({ jsonrpc: '2.0', id, result: res?.result ?? res ?? {} });
	} catch (e) {
		if (!isNotification) {
			write({
				jsonrpc: '2.0',
				id,
				error: { code: -32603, message: `bridge: ${e.message}` },
			});
		}
	}
}

/**
 * Write one JSON-RPC message to stdout, newline-delimited.
 *
 * @param {object} msg The message.
 */
function write(msg) {
	process.stdout.write(JSON.stringify(msg) + '\n');
}

let queue = Promise.resolve();

rl.on('line', (line) => {
	const trimmed = line.trim();
	if (!trimmed) return;
	let msg;
	try {
		msg = JSON.parse(trimmed);
	} catch {
		return;
	}
	// Serialize the calls: the upstream session is stateful.
	queue = queue.then(() => handle(msg)).catch(() => {});
});

process.on('SIGINT', () => process.exit(0));
process.on('SIGTERM', () => process.exit(0));

await handshake();
process.stderr.write('[elementor-mcp-bridge] ready\n');
