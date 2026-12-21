<?php
/**
 * Regenerate a document's atomic stylesheet through the SITE'S OWN mechanism.
 *
 *   php rebuild-css-via-site.php <post_id>
 *
 * The theme ships `mu-plugins/emifree-rebuild-72-css.php`, which rebuilds a
 * document's atomic stylesheet when the request carries
 * `?emifree_rebuild_css=<post_id>`. It drops the generated stylesheets,
 * invalidates the cached style tree and the element-cache snapshot, and
 * then runs the front-end CSS pipeline.
 *
 * This script runs that SAME code in-process: it sets the query argument and
 * lets WordPress boot, so the theme's own `init` handler does the work. No
 * HTTP request, no hand-copied logic — the site rebuilds its own stylesheet
 * exactly as it does for a front-end hit.
 *
 * The handler ends with `exit`, so this script's output is whatever the
 * theme wrote: `wp-content/emifree-rebuild-<post_id>.json`.
 *
 * WHY NOT scripts/rebuild-atomic-css.php
 * --------------------------------------
 * That script deletes the generated `local-<id>-*.css` files itself, and the
 * deletion of a working stylesheet is destructive for no reason: the cache
 * leaf can be invalidated and the file overwritten in place. The theme's
 * mechanism does both, so this is the sanctioned route either way.
 */

$emifree_pid = isset( $argv[1] ) ? (int) $argv[1] : 0;

if ( $emifree_pid <= 0 ) {
	fwrite( STDERR, "Usage: php rebuild-css-via-site.php <post_id>\n" );
	exit( 1 );
}

// Set BEFORE WordPress boots: the theme's init handler reads it.
$_GET['emifree_rebuild_css'] = $emifree_pid;

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

// The theme's handler exits at the end of its work.
fwrite( STDERR, "the theme's handler did not run for post {$emifree_pid}\n" );
exit( 1 );
