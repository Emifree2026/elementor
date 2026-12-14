#!/usr/bin/env node
/**
 * Environment resolver.
 *
 *   node tools/resolve-env.mjs                # JSON for every site
 *   node tools/resolve-env.mjs elementor      # JSON for one site
 *   node tools/resolve-env.mjs elementor --sh # shell exports (source this)
 *   node tools/resolve-env.mjs --check        # probe the sites' health
 *
 * Why this exists: Local assigns the nginx and MySQL ports DYNAMICALLY. A site
 * that is stopped and restarted, or recreated, comes back on a different port.
 * Every path in this project used to hardcode `mysqli.default_port = 10005` in
 * tools/php-guard.ini, so the moment that moved, every probe died with
 * "Error establishing a database connection" — or, worse, connected to the WRONG
 * site and reported a content failure that did not exist.
 *
 * This resolver reads Local's own registry (`Local/sites.json`) to map a site to
 * its run directory, then reads that run directory's nginx + php configs for the
 * live ports. Nothing is hardcoded except the logical site names.
 *
 * Usage from a probe (PHP):
 *   $env = json_decode( shell_exec( 'node tools/resolve-env.mjs elementor' ), true );
 *   define( 'EMIFREE_MYSQL_PORT', $env['mysqlPort'] );
 */

import { readFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import net from 'node:net';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = dirname(HERE);

/** Expand a leading `~` to the user's home directory. */
function expand(p) {
	if (!p) return p;
	if (p === '~') return homedir();
	if (p.startsWith('~/') || p.startsWith('~\\')) return join(homedir(), p.slice(2));
	return p;
}

/** Read the repo's environment.json. */
function loadConfig() {
	const file = join(REPO, 'specs', 'environment.json');
	return JSON.parse(readFileSync(file, 'utf8'));
}

/** Local's registry: site id -> { name, domain, path }. */
function loadRegistry(config) {
	const file = expand(config.tools.localRegistry);
	if (!existsSync(file)) {
		throw new Error(`Local registry not found at ${file} — is Local installed?`);
	}
	const raw = JSON.parse(readFileSync(file, 'utf8'));
	const list = Array.isArray(raw) ? raw : (raw.sites ?? Object.values(raw));
	return list;
}

/**
 * Read the live ports for one Local run directory.
 *
 * The MySQL port lives in `conf/php/php.ini` as `mysqli.default_port`; the nginx
 * port in `conf/nginx/site.conf` as `listen 127.0.0.1:<port>`. Both are written
 * by Local when the site is created, so they are always in sync with the running
 * services.
 */
function readPorts(runDir) {
	const result = { mysqlPort: null, nginxPort: null, phpIni: null, domain: null };

	const phpIni = join(runDir, 'conf', 'php', 'php.ini');
	if (existsSync(phpIni)) {
		result.phpIni = phpIni;
		const ini = readFileSync(phpIni, 'utf8');
		const m = ini.match(/mysqli\.default_port\s*=\s*(\d+)/);
		if (m) result.mysqlPort = Number(m[1]);
	}

	const siteConf = join(runDir, 'conf', 'nginx', 'site.conf');
	if (existsSync(siteConf)) {
		const conf = readFileSync(siteConf, 'utf8');
		const n = conf.match(/listen\s+127\.0\.0\.1:(\d+)/);
		if (n) result.nginxPort = Number(n[1]);
		const d = conf.match(/server_name\s+([^\s;]+)/);
		if (d) result.domain = d[1];
	}

	return result;
}

/** Resolve one logical site (e.g. "elementor") into a full, absolute descriptor. */
export function resolveSite(key, config = loadConfig(), registry = loadRegistry(config)) {
	const site = config.sites[key];
	if (!site) {
		throw new Error(
			`Unknown site "${key}". Known: ${Object.keys(config.sites).join(', ')}`
		);
	}

	const match = registry.find((s) => s.name === site.localName);
	if (!match) {
		throw new Error(
			`Local has no site named "${site.localName}" (logical "${key}"). ` +
				`Local knows: ${registry.map((s) => s.name).join(', ')}`
		);
	}

	const runDir = join(expand(config.tools.localRunDir), match.id);
	const ports = readPorts(runDir);

	return {
		key,
		localName: site.localName,
		domain: site.domain,
		role: site.role,
		path: expand(site.path),
		wpRoot: expand(site.wpRoot),
		themeDir: expand(site.themeDir),
		pluginsDir: expand(site.pluginsDir),
		muPluginsDir: expand(site.muPluginsDir),
		gitRepo: expand(site.gitRepo),
		gitRemote: site.gitRemote,
		baseBranch: site.baseBranch,
		expectsPlugins: site.expectsPlugins ?? [],
		expectsMuPlugins: site.expectsMuPlugins ?? false,
		expectsPosts: site.expectsPosts ?? [],
		runDir,
		mysqlPort: ports.mysqlPort,
		nginxPort: ports.nginxPort,
		phpIni: ports.phpIni,
	};
}

/** Probe a site's MySQL port with a real TCP connect. */
export function probeMysql(site) {
	return new Promise((resolve) => {
		if (!site.mysqlPort) {
			return resolve({ up: false, reason: 'no mysql port resolved' });
		}
		const socket = net.createConnection({ host: '127.0.0.1', port: site.mysqlPort });
		const done = (up, reason) => {
			socket.destroy();
			resolve({ up, reason });
		};
		socket.setTimeout(2000);
		socket.on('connect', () => done(true, 'connected'));
		socket.on('timeout', () => done(false, 'connect timeout'));
		socket.on('error', (e) => done(false, e.code ?? e.message));
	});
}

function emitSh(site) {
	const env = {
		EMIFREE_SITE: site.key,
		EMIFREE_WP_ROOT: site.wpRoot,
		EMIFREE_THEME_DIR: site.themeDir,
		EMIFREE_PLUGINS_DIR: site.pluginsDir,
		EMIFREE_MU_PLUGINS_DIR: site.muPluginsDir,
		EMIFREE_MYSQL_PORT: site.mysqlPort ?? '',
		EMIFREE_NGINX_PORT: site.nginxPort ?? '',
		EMIFREE_PHP_INI: site.phpIni ?? '',
		EMIFREE_DOMAIN: site.domain,
	};
	for (const [k, v] of Object.entries(env)) {
		process.stdout.write(`export ${k}="${String(v).replace(/"/g, '\\"')}"\n`);
	}
}

async function main() {
	const args = process.argv.slice(2);
	const config = loadConfig();

	if (args[0] === '--check') {
		const registry = loadRegistry(config);
		let bad = 0;
		for (const key of Object.keys(config.sites)) {
			let site;
			try {
				site = resolveSite(key, config, registry);
			} catch (e) {
				console.log(`  [FAIL] ${key}: ${e.message}`);
				bad++;
				continue;
			}
			const probe = await probeMysql(site);
			const status = probe.up ? 'ok  ' : 'DOWN';
			console.log(
				`  [${status}] ${key.padEnd(10)} ${site.domain.padEnd(22)} ` +
					`mysql=${site.mysqlPort ?? '?'} nginx=${site.nginxPort ?? '?'} ` +
					`${probe.up ? '' : '(' + probe.reason + ')'}`
			);
			if (!probe.up) bad++;
		}
		process.exit(bad ? 1 : 0);
	}

	const key = args[0];
	if (!key) {
		const registry = loadRegistry(config);
		const all = {};
		for (const k of Object.keys(config.sites)) all[k] = resolveSite(k, config, registry);
		console.log(JSON.stringify(all, null, 2));
		return;
	}

	const site = resolveSite(key, config);
	if (args[1] === '--sh') emitSh(site);
	else console.log(JSON.stringify(site, null, 2));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	main().catch((e) => {
		console.error('FATAL', e.message);
		process.exit(1);
	});
}
