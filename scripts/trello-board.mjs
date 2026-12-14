/**
 * Board seeder for the SHOP EMIFREE Trello board.
 *
 *   node scripts/trello-board.mjs seed     # create labels, epic card, task cards + checklists
 *   node scripts/trello-board.mjs list     # dump the board's lists/cards (read-only)
 *
 * The card set is derived from specs/board-tasks.json — that file is the source of
 * truth. Re-seed rather than hand-editing acceptance criteria on the board.
 *
 * Credentials live in the trello-mcp folder's gitignored `env` file. This script
 * never prints them.
 */
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..');
const MCP_DIR = process.env.TRELLO_MCP_DIR || 'C:/Users/vpedr/Projects/trello-mcp';
const PLAN_FILE = join(REPO, 'specs', 'board-tasks.json');
const STATE_FILE = join(REPO, 'specs', 'board-state.json');

// ---------------------------------------------------------------- MCP client

class Trello {
	constructor() {
		this.child = spawn(process.execPath, [join(MCP_DIR, 'server.mjs')], {
			cwd: MCP_DIR,
			stdio: ['pipe', 'pipe', 'pipe'],
		});
		this.buf = '';
		this.pending = new Map();
		this.nextId = 1;
		this.stderr = '';
		this.child.stdout.on('data', (d) => this._onData(d.toString()));
		this.child.stderr.on('data', (d) => (this.stderr += d.toString()));
		this.child.on('exit', () => {
			for (const { reject } of this.pending.values()) {
				reject(new Error('trello mcp server exited: ' + this.stderr.slice(0, 400)));
			}
			this.pending.clear();
		});
	}

	_onData(chunk) {
		this.buf += chunk;
		let idx;
		while ((idx = this.buf.indexOf('\n')) !== -1) {
			const line = this.buf.slice(0, idx).trim();
			this.buf = this.buf.slice(idx + 1);
			if (!line.startsWith('{')) continue;
			let msg;
			try {
				msg = JSON.parse(line);
			} catch {
				continue;
			}
			const waiter = this.pending.get(msg.id);
			if (!waiter) continue;
			this.pending.delete(msg.id);
			if (msg.error) waiter.reject(new Error(JSON.stringify(msg.error)));
			else waiter.resolve(msg.result);
		}
	}

	_send(method, params) {
		const id = this.nextId++;
		return new Promise((resolve, reject) => {
			const timer = setTimeout(() => {
				this.pending.delete(id);
				reject(new Error(`timeout on ${method} #${id}`));
			}, 45000);
			this.pending.set(id, {
				resolve: (v) => {
					clearTimeout(timer);
					resolve(v);
				},
				reject: (e) => {
					clearTimeout(timer);
					reject(e);
				},
			});
			this.child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
		});
	}

	async init() {
		await this._send('initialize', {
			protocolVersion: '2024-11-05',
			capabilities: {},
			clientInfo: { name: 'trello-board', version: '1.0.0' },
		});
		this.child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
	}

	async call(name, args) {
		const res = await this._send('tools/call', { name, arguments: args });
		const text = (res.content ?? []).map((c) => c.text ?? '').join('\n');
		if (res.isError) throw new Error(`${name} -> ${text}`);
		return parseFirstJson(text);
	}

	close() {
		try {
			this.child.kill();
		} catch {
			/* already gone */
		}
	}
}

// ---------------------------------------------------------------- helpers

const log = (...a) => console.log(...a);

/**
 * The Trello MCP server concatenates more than one JSON document into a single
 * text block (e.g. the card array followed by the checklist array), so a plain
 * JSON.parse() of the whole string fails. Pull out the first balanced value.
 */
function parseFirstJson(text) {
	const s = String(text ?? '').trim();
	if (!s) return s;
	try {
		return JSON.parse(s);
	} catch {
		/* fall through to the scanner */
	}
	const open = s[0];
	const close = { '{': '}', '[': ']' }[open];
	if (!close) return s;
	let depth = 0;
	let inStr = false;
	let esc = false;
	for (let i = 0; i < s.length; i++) {
		const ch = s[i];
		if (inStr) {
			if (esc) esc = false;
			else if (ch === '\\') esc = true;
			else if (ch === '"') inStr = false;
			continue;
		}
		if (ch === '"') inStr = true;
		else if (ch === open) depth++;
		else if (ch === close) {
			depth--;
			if (depth === 0) {
				try {
					return JSON.parse(s.slice(0, i + 1));
				} catch {
					return s.slice(0, i + 1);
				}
			}
		}
	}
	return s;
}

function cardIdOf(result) {
	const c = result?.card ?? result?.data ?? result;
	return c?.id ?? c?.shortLink ?? null;
}

function checklistIdOf(result) {
	const c = result?.checklist ?? result?.data ?? result;
	return c?.id ?? null;
}

function itemIdOf(result) {
	const i = result?.checkItem ?? result?.item ?? result?.data ?? result;
	return i?.id ?? null;
}

// ---------------------------------------------------------------- commands

/** Find a card by exact name, searching every list on the board. */
async function findCard(t, boardId, lists, name) {
	for (const listId of Object.values(lists)) {
		const cards = await t.call('get_cards_by_list_id', { boardId, listId, fields: 'name,id,idList' });
		const arr = Array.isArray(cards) ? cards : cards?.cards ?? [];
		const hit = arr.find((c) => c.name === name);
		if (hit) return hit;
	}
	return null;
}

/** The list a card currently sits in, by list id. */
function listNameOf(lists, listId) {
	if (!listId) return null;
	for (const [name, id] of Object.entries(lists)) {
		if (id === listId) return name;
	}
	return null;
}

/** Ensure a checklist exists on a card; returns {id, created}. */
async function ensureChecklist(t, boardId, cardId, name) {
	try {
		const found = await t.call('get_checklist_by_name', { boardId, cardId, name });
		const arr = Array.isArray(found) ? found : found?.checklists ?? [];
		if (arr.length) return { id: arr[0].id, created: false };
	} catch {
		/* the tool errors when the checklist does not exist yet */
	}
	const made = await t.call('create_checklist', { cardId, name });
	return { id: checklistIdOf(made), created: true };
}

/** Read a checklist's items. The read tools take `name`, the write tool takes `checkListName`. */
async function checklistItems(t, boardId, cardId, name) {
	try {
		const got = await t.call('get_checklist_items', { boardId, cardId, name });
		return Array.isArray(got) ? got : got?.items ?? got?.checkItems ?? [];
	} catch {
		return [];
	}
}

async function seed(t) {
	const plan = JSON.parse(readFileSync(PLAN_FILE, 'utf8'));
	const boardId = plan.board.id;
	const L = plan.lists;

	// 1. labels ------------------------------------------------------------
	const existing = await t.call('get_board_labels', { boardId });
	const existingList = Array.isArray(existing) ? existing : existing?.labels ?? [];
	const labelIds = new Map(existingList.map((l) => [l.name, l.id]));
	for (const l of plan.labels) {
		if (labelIds.has(l.name)) {
			log(`label  ${l.name.padEnd(10)} exists  ${labelIds.get(l.name)}`);
			continue;
		}
		const made = await t.call('create_label', { boardId, name: l.name, color: l.color });
		const id = made?.label?.id ?? made?.id ?? made?.data?.id;
		if (!id) throw new Error('create_label returned no id for ' + l.name + ': ' + JSON.stringify(made));
		labelIds.set(l.name, id);
		log(`label  ${l.name.padEnd(10)} created ${id}`);
	}

	// 2. epic card ---------------------------------------------------------
	let epic = await findCard(t, boardId, L, plan.epic.name);
	let epicId;
	if (epic) {
		epicId = epic.id;
		log(`card   EPIC exists  ${epicId}`);
	} else {
		const made = await t.call('add_card_to_list', {
			boardId,
			listId: L[plan.epic.list],
			name: plan.epic.name,
			description: plan.epic.description,
			labels: [...labelIds.values()],
		});
		epicId = cardIdOf(made);
		if (!epicId) throw new Error('epic card id missing: ' + JSON.stringify(made));
		log(`card   EPIC created ${epicId}`);
	}

	await t.call('move_card', { boardId, cardId: epicId, listId: L[plan.epic.moveTo], pos: 'top' });
	log(`card   EPIC moved  ${plan.epic.list} -> ${plan.epic.moveTo}`);

	const epicCl = await ensureChecklist(t, boardId, epicId, 'Phases');
	const epicChecklistId = epicCl.id;
	for (const t_ of plan.tasks) {
		const arr = await checklistItems(t, boardId, epicId, 'Phases');
		if (!arr.some((i) => i.text === t_.name)) {
			await t.call('add_checklist_item', {
				cardId: epicId,
				boardId,
				checkListName: 'Phases',
				text: t_.name,
			});
		}
	}
	log(`card   EPIC checklist 'Phases' ${epicChecklistId}`);

	// 3. task cards --------------------------------------------------------
	const state = {
		board: plan.board,
		seededAt: new Date().toISOString(),
		labels: Object.fromEntries(labelIds),
		epic: { id: epicId, checklistId: epicChecklistId },
		tasks: {},
	};

	for (const task of plan.tasks) {
		const md = task.criteria.map((c) => `- [ ] ${c}`).join('\n');
		// The card is the contract the worker reads, so the branch and the
		// merge target belong on the card body, not only in the plan file.
		const routing = task.branch
			? `**Branch:** \`${task.branch}\`${task.mergeTarget ? ` — merge target: \`${task.mergeTarget}\`` : ''}\n\n`
			: '';
		const description = `${task.description}\n\n${routing}---\n\n### Acceptance criteria\n\n${md}\n`;
		const labelIdsForCard = (task.label ? [labelIds.get(task.label)] : []).filter(Boolean);
		if (task.extraLabel) {
			const extra = labelIds.get(task.extraLabel);
			if (extra) labelIdsForCard.push(extra);
		}

		const existingCard = await findCard(t, boardId, L, task.name);
		let id;
		if (existingCard) {
			id = existingCard.id;
			log(`card   ${task.phase.padEnd(5)} ${id}  exists`);
			// The plan is the source of truth for the card body. A plan edit
			// (new criterion, new branch) must reach the board, otherwise the
			// card and specs/board-tasks.json drift apart.
			await t.call('update_card_details', {
				boardId,
				cardId: id,
				name: task.name,
				description,
				labels: labelIdsForCard,
			});
		} else {
			const made = await t.call('add_card_to_list', {
				boardId,
				listId: L[task.list],
				name: task.name,
				description,
				labels: labelIdsForCard,
			});
			id = cardIdOf(made);
			if (!id) throw new Error('card id missing for ' + task.name + ': ' + JSON.stringify(made));
			log(`card   ${task.phase.padEnd(5)} ${id}  created`);
		}

		const cl = await ensureChecklist(t, boardId, id, 'Acceptance criteria');
		const clId = cl.id;

		const currentItems = await checklistItems(t, boardId, id, 'Acceptance criteria');

		// reconcile: drop items that the plan no longer lists, so an edited
		// plan and the board never drift apart
		for (const i of currentItems) {
			if (!task.criteria.some((c) => c === i.text)) {
				await t.call('delete_checklist_item', { cardId: id, checkItemId: i.id });
				log(`  - removed stale item: ${String(i.text).slice(0, 70)}`);
			}
		}

		const itemIds = [];
		for (const c of task.criteria) {
			const already = currentItems.find((i) => i.text === c);
			if (already) {
				itemIds.push({ id: already.id, text: c });
				continue;
			}
			const item = await t.call('add_checklist_item', {
				cardId: id,
				boardId,
				checkListName: 'Acceptance criteria',
				text: c,
			});
			itemIds.push({ id: itemIdOf(item), text: c });
		}

		state.tasks[task.phase] = {
			cardId: id,
			name: task.name,
			// The card's REAL list, not the plan's. A card that the PM has
			// moved to REVIEW must not be dragged back to ASSIGNED by a
			// re-seed — the board, not the plan, owns the lifecycle state.
			list: listNameOf(L, existingCard?.idList) ?? task.list,
			checklistId: clId,
			items: itemIds,
		};
	}

	// 4. a comment on the epic summarising the plan -----------------------
	const summary = [
		'🤖 **Plan seeded from `specs/board-tasks.json`.**',
		'',
		`${plan.tasks.length} task cards across 4 phases, each with an *Acceptance criteria* checklist.`,
		'',
		...plan.tasks.map((x) => `- **${x.phase}** — ${x.name.replace(/^\[Phase [^\]]+\]\s*/, '')}`),
		'',
		'**One item was added during scoping that was not in the original plan:**',
		'`[Phase 1.2] Close the German form\'s antispam gap` — the German atomic form is named',
		'"Emifree Kontakt (DE)" while every "is this one of ours?" check matches the literal prefix',
		'"Emifree Contact". The German form therefore never receives the `emifree_ts` timestamp, never gets',
		'the client timing guard, and the server-side spam filter never runs for it — `/de/` has an',
		'unprotected contact form that can be POSTed directly.',
		'',
		'**Note:** the `emifree-elementor-bridge` plugin is not tracked by git, so Phase 1.3 is a live-site',
		'change and will not appear in the Phase 4 commit.',
	].join('\n');
	// Only post the plan summary once — re-seeding after a plan edit must not
	// stack a second identical comment on the epic.
	const MARKER = '🤖 **Plan seeded from `specs/board-tasks.json`.**';
	const seen = await t.call('get_card_comments', { cardId: epicId });
	const seenArr = Array.isArray(seen) ? seen : seen?.comments ?? [];
	if (seenArr.some((c) => String(c?.data?.text ?? c?.text ?? '').includes(MARKER))) {
		log('card   EPIC plan summary already posted — not repeating');
	} else {
		await t.call('add_comment', { cardId: epicId, text: summary });
		log('card   EPIC plan summary posted');
	}

	writeFileSync(STATE_FILE, JSON.stringify(state, null, '\t') + '\n', 'utf8');
	log('');
	log(`state written to ${STATE_FILE}`);
	return state;
}

async function list(t) {
	const plan = JSON.parse(readFileSync(PLAN_FILE, 'utf8'));
	for (const [name, id] of Object.entries(plan.lists)) {
		const cards = await t.call('get_cards_by_list_id', { boardId: plan.board.id, listId: id });
		const arr = Array.isArray(cards) ? cards : cards?.cards ?? [];
		log(`\n== ${name} (${arr.length})`);
		for (const c of arr) log(`   ${c.id}  ${c.name}`);
	}
}

// ------------------------------------------------------- card lifecycle

/** Resolve a task phase ("1.1") to its card on the board. */
async function taskCard(t, plan, phase) {
	const task = plan.tasks.find((x) => x.phase === phase);
	if (!task) throw new Error('unknown phase: ' + phase);
	const hit = await findCard(t, plan.board.id, plan.lists, task.name);
	if (!hit) throw new Error('no card on the board for phase ' + phase);
	return { task, card: hit };
}

async function cmdMove(t, plan, phase, listName) {
	const listId = plan.lists[listName];
	if (!listId) throw new Error('unknown list: ' + listName + ' (have: ' + Object.keys(plan.lists).join(', ') + ')');
	const { task, card } = await taskCard(t, plan, phase);
	await t.call('move_card', { boardId: plan.board.id, cardId: card.id, listId, pos: 'top' });
	// Persist the new list, so board-state.json matches the board even when
	// nobody re-seeds.
	try {
		const state = JSON.parse(readFileSync(STATE_FILE, 'utf8'));
		if (state.tasks?.[phase]) {
			state.tasks[phase].list = listName;
			writeFileSync(STATE_FILE, JSON.stringify(state, null, '\t') + '\n', 'utf8');
		}
	} catch {
		/* no state file yet — seed() will create it */
	}
	log(`${phase} -> ${listName}  (${card.id})  ${task.name}`);
}

async function cmdComment(t, plan, phase, text) {
	const { card } = await taskCard(t, plan, phase);
	// `@path` reads the comment body from a file — long comments survive quoting.
	if (text.startsWith('@')) {
		text = readFileSync(text.slice(1), 'utf8').replace(/\r\n/g, '\n').trimEnd();
	}
	await t.call('add_comment', { cardId: card.id, text });
	log(`${phase} commented (${card.id}) — ${text.length} chars`);
}

/** Tick acceptance criteria. `tick 1.1` ticks all; `tick 1.1 3,7` ticks those indices (1-based). */
async function cmdTick(t, plan, phase, which) {
	const { card } = await taskCard(t, plan, phase);
	const items = await checklistItems(t, plan.board.id, card.id, 'Acceptance criteria');
	let targets;
	if (!which || which === 'all') {
		targets = items;
	} else {
		const idx = which.split(',').map((n) => parseInt(n, 10) - 1);
		targets = items.filter((i) => idx.includes(items.indexOf(i)));
	}
	for (const i of targets) {
		await t.call('update_checklist_item', {
			cardId: card.id,
			checkItemId: i.id,
			state: 'complete',
		});
		log(`  [x] ${i.text.slice(0, 90)}`);
	}
	log(`${phase}: ${targets.length} item(s) ticked`);
}

async function cmdShow(t, plan, phase) {
	const { task, card } = await taskCard(t, plan, phase);
	const items = await checklistItems(t, plan.board.id, card.id, 'Acceptance criteria');
	log(`${phase}  ${card.id}`);
	log(task.name);
	log(task.description);
	log('--- acceptance criteria ---');
	items.forEach((i, n) => log(`${i.state === 'complete' ? '[x]' : '[ ]'} ${n + 1}. ${i.text}`));
}

/** Read a card body back off the board — confirms a seed actually landed. */
async function cmdDesc(t, plan, phase) {
	const { card } = await taskCard(t, plan, phase);
	const got = await t.call('get_card', { cardId: card.id });
	const c = got?.card ?? got?.data ?? got;
	log(`${phase}  ${card.id}  ${c?.name ?? ''}`);
	log('--- description on the board ---');
	log(c?.desc ?? c?.description ?? '(none)');
}

async function cmdComments(t, plan, phase) {
	const { card } = await taskCard(t, plan, phase);
	const got = await t.call('get_card_comments', { cardId: card.id });
	const arr = Array.isArray(got) ? got : got?.comments ?? [];
	for (const c of arr) {
		log(`--- ${c.date} ---`);
		log(c?.data?.text ?? c?.text ?? '');
	}
}

/** Delete one comment. `rmcomment <phase|epic> <commentId>` */
async function cmdRmComment(t, plan, target, commentId) {
	let cardId;
	if (target === 'epic') {
		const state = JSON.parse(readFileSync(STATE_FILE, 'utf8'));
		cardId = state.epic.id;
	} else {
		const { card } = await taskCard(t, plan, target);
		cardId = card.id;
	}
	await t.call('delete_comment', { commentId });
	log(`deleted comment ${commentId} on ${target} (${cardId})`);
}

// ---------------------------------------------------------------- main

const cmd = process.argv[2] || 'seed';
const t = new Trello();
try {
	await t.init();
	const plan = JSON.parse(readFileSync(PLAN_FILE, 'utf8'));
	if (cmd === 'seed') await seed(t);
	else if (cmd === 'list') await list(t);
	else if (cmd === 'move') await cmdMove(t, plan, process.argv[3], process.argv[4]);
	else if (cmd === 'comment') await cmdComment(t, plan, process.argv[3], process.argv.slice(4).join(' '));
	else if (cmd === 'tick') await cmdTick(t, plan, process.argv[3], process.argv[4]);
	else if (cmd === 'show') await cmdShow(t, plan, process.argv[3]);
	else if (cmd === 'comments') await cmdComments(t, plan, process.argv[3]);
	else if (cmd === 'desc') await cmdDesc(t, plan, process.argv[3]);
	else if (cmd === 'rmcomment') await cmdRmComment(t, plan, process.argv[3], process.argv[4]);
	else throw new Error('unknown command: ' + cmd);
} catch (e) {
	console.error('FAILED:', e.message);
	if (t.stderr.trim()) console.error('stderr:', t.stderr.trim().slice(0, 800));
	process.exitCode = 1;
} finally {
	t.close();
}
