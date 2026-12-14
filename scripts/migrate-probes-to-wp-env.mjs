#!/usr/bin/env node
/**
 * Migrate the probes off the hardcoded site path onto `tools/wp-env.php`.
 *
 *   node scripts/migrate-probes-to-wp-env.mjs            # dry run, prints the plan
 *   node scripts/migrate-probes-to-wp-env.mjs --apply    # write the changes
 *
 * WHY
 * ---
 * Every probe hardcoded two lines:
 *
 *     define( 'WP_USE_THEMES', false );
 *     require 'C:/Users/vpedr/Local Sites/landingwptest/app/public/wp-load.php';
 *
 * Local assigns the MySQL port DYNAMICALLY, so a pinned port goes stale the
 * moment a site restarts, and every probe then dies with "Error establishing a
 * database connection". Worse, a probe pointed at the wrong site does not fail
 * loudly — it connects and reports a content failure that does not exist. That
 * exact trap cost a review cycle: the German form's shortcode was reported
 * missing because the probe had connected to a site where the plugin is not
 * installed.
 *
 * The replacement boots through the resolver, which reads Local's own registry
 * for the live port and pre-flight-checks the site:
 *
 *     require_once __DIR__ . '/../tools/wp-env.php';
 *     emifree_wp_boot();
 *
 * The site defaults to `elementor`; EMIFREE_SITE selects another, which keeps
 * each probe's own $argv[1] free for its real purpose.
 *
 * The three probes that reference the site path OUTSIDE the require are
 * handled separately — they need the resolved paths, not a literal.
 */

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPTS = HERE;
const APPLY = process.argv.includes('--apply');

const OLD_BLOCK = `define( 'WP_USE_THEMES', false );
require 'C:/Users/vpedr/Local Sites/landingwptest/app/public/wp-load.php';`;

const NEW_BLOCK = `require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();`;

// A probe that sets up a fake $_SERVER request BEFORE loading WordPress keeps
// its `define( 'WP_USE_THEMES', false )` where it is — the boot must come
// after the server vars, because WordPress reads them as it boots.
const OLD_REQUIRE_ONLY = `require 'C:/Users/vpedr/Local Sites/landingwptest/app/public/wp-load.php';`;

// Probes that reference the site path outside the require line. They are
// rewritten to use the resolved descriptor instead of a literal path.
const SPECIAL = {
	'probe-bridge-test-retired.php': {
		from: `$emifree_plugin_file = getenv( 'EMIFREE_BRIDGE_PLUGIN' );
if ( ! $emifree_plugin_file ) {
	$emifree_plugin_file = 'C:/Users/vpedr/Local Sites/landingwptest/app/public/wp-content/plugins/emifree-elementor-bridge/emifree-elementor-bridge.php';
}`,
		to: `$emifree_plugin_file = getenv( 'EMIFREE_BRIDGE_PLUGIN' );
if ( ! $emifree_plugin_file ) {
	$emifree_plugin_file = $emifree_site['pluginsDir'] . '/emifree-elementor-bridge/emifree-elementor-bridge.php';
}`,
	},
	'probe-theme-image-sizes.php': {
		from: `$theme = 'C:/Users/vpedr/Local Sites/landingwptest/app/public/wp-content/themes/emifree-landing';`,
		to: `$theme = $emifree_site['themeDir'];`,
	},
	'render-route.php': {
		from: `$root = 'C:/Users/vpedr/Local Sites/landingwptest/app/public';`,
		to: `$root = $emifree_site['wpRoot'];`,
	},
};

const files = readdirSync(SCRIPTS).filter((f) => f.endsWith('.php'));

let migrated = 0;
let skipped = [];
const specialDone = [];

for (const file of files) {
	const path = join(SCRIPTS, file);
	let src = readFileSync(path, 'utf8');
	const original = src;

	// The special cases first — they need the resolved descriptor, which the
	// new boot block provides as $emifree_site.
	if (SPECIAL[file]) {
		const { from, to } = SPECIAL[file];
		if (src.includes(from)) {
			src = src.replace(from, to);
			specialDone.push(file);
		}
	}

	if (src.includes(OLD_BLOCK)) {
		src = src.replace(OLD_BLOCK, NEW_BLOCK);
	} else if (src.includes(OLD_REQUIRE_ONLY)) {
		src = src.replace(OLD_REQUIRE_ONLY, NEW_BLOCK);
	} else if (src.includes('emifree_wp_boot();') && !src.includes('$emifree_site = emifree_wp_boot();')) {
		// Already migrated by an earlier run, but that run did not assign the
		// resolved descriptor — so a probe that needs the site's paths (the
		// theme dir, the plugins dir) would read an undefined variable.
		src = src.replace('emifree_wp_boot();', '$emifree_site = emifree_wp_boot();');
	}

	if (src !== original) {
		migrated++;
		if (APPLY) writeFileSync(path, src, 'utf8');
	} else if (src.includes('Local Sites/landingwptest')) {
		skipped.push(file);
	}
}

console.log(`\nmigrate-probes-to-wp-env — ${APPLY ? 'APPLIED' : 'DRY RUN'}\n`);
console.log(`  files scanned:      ${files.length}`);
console.log(`  files changed:      ${migrated}`);
console.log(`  special cases:      ${specialDone.length ? specialDone.join(', ') : 'none'}`);
if (skipped.length) {
	console.log(`  NOT migrated (${skipped.length}) — a different path shape, review by hand:`);
	skipped.forEach((f) => console.log(`    - ${f}`));
}

// Verify: no script may still name the site root.
const remaining = [];
for (const file of files) {
	const src = readFileSync(join(SCRIPTS, file), 'utf8');
	if (src.includes('Local Sites/landingwptest')) remaining.push(file);
}
console.log(`\n  files still naming the site root: ${remaining.length}`);
remaining.forEach((f) => console.log(`    - ${f}`));
