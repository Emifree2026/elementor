<?php
/**
 * Clear the transient that gates the theme's rewrite-rule flush.
 *
 *   php clear-route-flush-transient.php
 *
 * The theme registers its virtual routes on `init` and flushes them once
 * per release, gated by the `emifree_section_routes_flushed_v16`
 * transient (functions.php → emifree_maybe_flush_section_routes()). A NEW
 * route — the Spanish /es/ homepage — therefore does not reach the
 * rewrite rules until the next release bump.
 *
 * Clearing the transient makes the theme flush on the next request, which
 * is the same thing a version bump does, without touching the version.
 *
 * It deletes ONE transient. Nothing else is written.
 *
 * @package Emifree_Elementor
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot( 'elementor' );

$emifree_transient = 'emifree_section_routes_flushed_v16';
$emifree_existed   = (bool) get_transient( $emifree_transient );

delete_transient( $emifree_transient );

printf(
	"transient %s: %s — the theme flushes the rewrite rules on the next request\n",
	$emifree_transient,
	$emifree_existed ? 'cleared' : 'was not set'
);
