/**
 * Dump the JSON schema of selected Trello MCP tools.
 *   node scripts/trello-schemas.mjs add_card_to_list create_label ...
 */
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';

const HERE = 'C:/Users/vpedr/Projects/trello-mcp';
const want = process.argv.slice(2);

const child = spawn(process.execPath, [join(HERE, 'server.mjs')], {
	cwd: HERE,
	stdio: ['pipe', 'pipe', 'pipe'],
});

let out = '';
let err = '';
child.stdout.on('data', (d) => (out += d.toString()));
child.stderr.on('data', (d) => (err += d.toString()));

const send = (obj) => child.stdin.write(JSON.stringify(obj) + '\n');

send({
	jsonrpc: '2.0',
	id: 1,
	method: 'initialize',
	params: {
		protocolVersion: '2024-11-05',
		capabilities: {},
		clientInfo: { name: 'trello-schemas', version: '1.0.0' },
	},
});

setTimeout(() => {
	send({ jsonrpc: '2.0', method: 'notifications/initialized' });
	send({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
}, 1200);

setTimeout(() => {
	child.kill();
	for (const line of out.split('\n')) {
		if (!line.trim().startsWith('{')) continue;
		let msg;
		try {
			msg = JSON.parse(line);
		} catch {
			continue;
		}
		if (msg.id !== 2) continue;
		const tools = msg.result?.tools ?? [];
		const picked = want.length ? tools.filter((t) => want.includes(t.name)) : tools;
		for (const t of picked) {
			console.log('=== ' + t.name + ' ===');
			console.log(JSON.stringify(t.inputSchema, null, 1));
			console.log('');
		}
		if (want.length) {
			for (const w of want) {
				if (!tools.some((t) => t.name === w)) console.log('=== ' + w + ' === NOT FOUND');
			}
		}
	}
	if (err.trim()) console.log('STDERR:', err.trim().slice(0, 600));
	process.exit(0);
}, 9000);
