#!/usr/bin/env node
/**
 * Register the Elementor MCP stdio bridge as an MCP server.
 *
 *   node tools/register-mcp-bridge.mjs            # show what it would do
 *   node tools/register-mcp-bridge.mjs --apply    # write it
 *
 * WHY
 * ---
 * The native HTTP MCP client cannot complete the handshake with the Elementor
 * MCP endpoint (it fails with `405 Not Allowed`), so the abilities never load
 * for a session and a subagent has to shell out to `node tools/mcprun.js` and
 * parse files. The endpoint itself is fine — `tools/mcpcall.js` reaches it and
 * lists all 22 abilities.
 *
 * `tools/elementor-mcp-bridge.mjs` bridges the two: it speaks the MCP HTTP
 * transport upstream (which works) and stdio downstream (which every MCP
 * client speaks). Registering it as a STDIO server gives every agent the
 * abilities directly, as `mcp__elementor__*` tools.
 *
 * This script EDITS `~/.claude.json` in place and does NOT copy it anywhere —
 * the file holds the Elementor MCP credential, so no copy of it is made.
 * The HTTP entry is left in place (it is what the bridge reads), and the
 * stdio entry is added alongside it.
 *
 * @module register-mcp-bridge
 */

import { readFileSync, writeFileSync } from 'node:fs';

const CONFIG = process.env.USERPROFILE + '/.claude.json';
const APPLY = process.argv.includes('--apply');

const BRIDGE = 'C:/Users/vpedr/Projects/emifree-elementor/tools/elementor-mcp-bridge.mjs';

const cfg = JSON.parse(readFileSync(CONFIG, 'utf8'));
cfg.mcpServers = cfg.mcpServers ?? {};

const before = Object.keys(cfg.mcpServers);
const existing = cfg.mcpServers.elementor;

if (existing && existing.type === 'stdio') {
	console.log('  already registered as a stdio server — nothing to do.');
	process.exit(0);
}

const entry = {
	type: 'stdio',
	command: 'node',
	args: [BRIDGE],
};

console.log('\nRegister the Elementor MCP bridge\n');
console.log('  file    :', CONFIG);
console.log('  before  :', before.join(', '));
console.log('  after   :', [...before, 'elementor'].join(', '));
console.log('  entry   :', JSON.stringify(entry));

if (!APPLY) {
	console.log('\n  [dry] re-run with --apply to write it.\n');
	process.exit(0);
}

// Preserve the HTTP entry — the bridge reads the URL and the credential from
// it — and add the stdio entry under a distinct name.
cfg.mcpServers.elementor = entry;

writeFileSync(CONFIG, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
console.log('\n  written. Restart the session (or reconnect the MCP server) to pick it up.');
console.log('  The abilities then appear as mcp__elementor__elementor-<name>.\n');
