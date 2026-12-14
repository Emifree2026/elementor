#!/usr/bin/env node
/**
 * Environment-independence guard.
 *
 *   node tools/check-env-independence.mjs        # exits 1 on a violation
 *
 * The project's rules, enforced mechanically:
 *
 *   1. No probe hardcodes the site root. The site lives in
 *      specs/environment.json and its ports are resolved at runtime.
 *   2. No probe hardcodes a MySQL port. Local reassigns it on every restart.
 *   3. Every probe that boots WordPress does it through emifree_wp_boot(),
 *      never a literal wp-load.php require.
 *   4. The guard ini does not pin a port.
 *
 * WHY THIS EXISTS
 * ---------------
 * The project carried ~101 hardcoded references to one site's path and a
 * pinned port. When Local reassigned the port, every probe died with "Error
 * establishing a database connection" — and a probe pointed at the WRONG site
 * did not fail loudly, it connected and reported a content failure that did
 * not exist. That cost a full review cycle.
 *
 * A guard turns "someone re-hardcoded a path" from a silent trap into a
 * failing check.
 */

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = dirname(HERE);

/** Directories that hold runnable probes. */
const PROBE_DIRS = ['scripts', 'tools'];

/** Files that legitimately mention the old pattern — they document it. */
const EXEMPT = new Set(['tools/check-env-independence.mjs', 'tools/resolve-env.mjs', 'tools/wp-env.php']);

const SITE_PATH = /Local Sites[\\/]landingwptest/i;
const PINNED_PORT = /mysqli\.default_port\s*=\s*\d+/;
const LITERAL_REQUIRE = /require\s*\(?\s*['"][^'"]*wp-load\.php['"]/;

const violations = [];

/**
 * Scan a file for violations.
 *
 * @param {string} abs Absolute path.
 * @param {string} rel Repo-relative path, for the report.
 */
function scan(abs, rel) {
	if (EXEMPT.has(rel)) return;
	const src = readFileSync(abs, 'utf8');

	if (SITE_PATH.test(src)) {
		const lines = src.split('\n');
		lines.forEach((line, i) => {
			if (SITE_PATH.test(line) && !line.trim().startsWith('*') && !line.trim().startsWith('//')) {
				violations.push({ file: rel, line: i + 1, rule: 'hardcoded site path', text: line.trim() });
			}
		});
	}

	if (rel.endsWith('.php') && PINNED_PORT.test(src)) {
		violations.push({ file: rel, line: 0, rule: 'pinned MySQL port', text: PINNED_PORT.exec(src)[0] });
	}

	if (rel.endsWith('.php') && LITERAL_REQUIRE.test(src)) {
		violations.push({ file: rel, line: 0, rule: 'literal wp-load.php require', text: 'require ... wp-load.php' });
	}
}

// PHP probes.
for (const dir of PROBE_DIRS) {
	const abs = join(REPO, dir);
	if (!existsSync(abs)) continue;
	for (const file of readdirSync(abs)) {
		if (!file.endsWith('.php')) continue;
		scan(join(abs, file), `${dir}/${file}`);
	}
}

// The guard ini.
const ini = join(REPO, 'tools', 'php-guard.ini');
if (existsSync(ini) && PINNED_PORT.test(readFileSync(ini, 'utf8'))) {
	violations.push({
		file: 'tools/php-guard.ini',
		line: 0,
		rule: 'pinned MySQL port',
		text: PINNED_PORT.exec(readFileSync(ini, 'utf8'))[0],
	});
}

// Node tooling must not hardcode the site either.
for (const file of readdirSync(join(REPO, 'tools'))) {
	if (!file.endsWith('.mjs') && !file.endsWith('.js')) continue;
	const rel = `tools/${file}`;
	if (EXEMPT.has(rel)) continue;
	const src = readFileSync(join(REPO, 'tools', file), 'utf8');
	if (SITE_PATH.test(src) && !/^\s*(\*|\/\/)/m.test(src.split('\n').find((l) => SITE_PATH.test(l)) ?? '')) {
		const line = src.split('\n').find((l) => SITE_PATH.test(l) && !l.trim().startsWith('*'));
		if (line) {
			violations.push({ file: rel, line: 0, rule: 'hardcoded site path', text: line.trim() });
		}
	}
}

console.log('\nEnvironment-independence guard\n');
if (!violations.length) {
	console.log('  [ok  ] no probe hardcodes a site path, a MySQL port, or a wp-load.php require\n');
	process.exit(0);
}

console.log(`  [FAIL] ${violations.length} violation(s)\n`);
for (const v of violations) {
	console.log(`    ${v.file}${v.line ? ':' + v.line : ''} — ${v.rule}`);
	console.log(`      ${v.text}`);
}
console.log('\n  Use specs/environment.json and tools/wp-env.php instead.\n');
process.exit(1);
