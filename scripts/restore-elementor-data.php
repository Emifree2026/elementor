<?php
/**
 * Restore an Elementor document's `_elementor_data` from a backup dump.
 *
 *   php scripts/restore-elementor-data.php <post_id> <backup.json>
 *
 * WHY THIS EXISTS
 * ---------------
 * Publishing the rebuilt Technology section replaced the WHOLE landing
 * document, because the builder emits `mode: replace_children` with
 * `parent_id: document` - correct for the product pages, where one document
 * IS the page, but wrong for the landing page, whose document carries six
 * sections.
 *
 * A backup dump IS `_elementor_data`, so writing it back is byte-exact.
 * Reconstructing an atomic `build-composition` payload from it is NOT: the
 * dump stores `elType: "widget"` + `widgetType`, the editor requires an
 * `e-background-video-controls` child even when `show_controls` is false,
 * and the global class handles (`e-225deb18-a850`) are not the label names
 * the payload's `classes` map takes. Every reconstruction loses something.
 *
 * This script therefore writes the dump back verbatim.
 *
 * The Elementor CACHE is then busted through the MCP:
 *
 *   elementor-update-page-settings { post_id, settings: {} }
 *
 * which is the same third step as a normal write. Never delete
 * `_elementor_element_cache` or `_elementor_css` by hand - the permission
 * layer denies it and the MCP does it correctly.
 *
 * @package Emifree_Elementor
 */

define( 'WP_USE_THEMES', false );
require_once __DIR__ . '/../tools/wp-env.php';

$emifree_site = emifree_wp_boot( 'elementor' );

$emifree_post_id = isset( $argv[1] ) ? (int) $argv[1] : 0;
$emifree_file    = $argv[2] ?? '';

if ( ! $emifree_post_id || ! $emifree_file ) {
	fwrite( STDERR, "usage: php scripts/restore-elementor-data.php <post_id> <backup.json>\n" );
	exit( 2 );
}

if ( ! is_readable( $emifree_file ) ) {
	fwrite( STDERR, "backup not readable: {$emifree_file}\n" );
	exit( 2 );
}

$emifree_json = json_decode( (string) file_get_contents( $emifree_file ), true );
if ( ! is_array( $emifree_json ) ) {
	fwrite( STDERR, "backup is not valid JSON: {$emifree_file}\n" );
	exit( 2 );
}

// A backup-post.php dump is { elements: [...] }; a bare tree is also accepted.
$emifree_elements = isset( $emifree_json['elements'] ) && is_array( $emifree_json['elements'] )
	? $emifree_json['elements']
	: $emifree_json;

if ( ! $emifree_elements ) {
	fwrite( STDERR, "backup carries no elements\n" );
	exit( 2 );
}

$emifree_post = get_post( $emifree_post_id );
if ( ! $emifree_post ) {
	fwrite( STDERR, "no post {$emifree_post_id}\n" );
	exit( 2 );
}

// What is there now, so the report can say what changed.
$emifree_before = get_post_meta( $emifree_post_id, '_elementor_data', true );
$emifree_before_count = 0;
if ( $emifree_before ) {
	$emifree_before_decoded = json_decode( (string) $emifree_before, true );
	$emifree_before_count = is_array( $emifree_before_decoded )
		? count( $emifree_before_decoded['elements'] ?? $emifree_before_decoded )
		: 0;
}

// Write the tree back VERBATIM. wp_slash() because update_post_meta runs
// through wp_unslash() on the way in.
update_post_meta(
	$emifree_post_id,
	'_elementor_data',
	wp_slash( (string) wp_json_encode( $emifree_elements ) )
);

$emifree_after = get_post_meta( $emifree_post_id, '_elementor_data', true );
$emifree_after_decoded = json_decode( (string) $emifree_after, true );
$emifree_after_count = is_array( $emifree_after_decoded )
	? count( $emifree_after_decoded['elements'] ?? $emifree_after_decoded )
	: 0;

printf(
	"post %d: _elementor_data restored - %d top-level element(s) before, %d after\n",
	$emifree_post_id,
	$emifree_before_count,
	$emifree_after_count
);

// A round-trip check: the tree that went in must be the tree that came out.
$emifree_roundtrip = json_decode( (string) $emifree_after, true );
if ( json_encode( $emifree_roundtrip ) !== json_encode( $emifree_elements ) ) {
	fwrite( STDERR, "ROUND-TRIP MISMATCH - the stored tree differs from the backup\n" );
	exit( 1 );
}
echo "round-trip: identical to the backup\n";
echo "next: elementor-update-page-settings {} to bust the 24 h _elementor_element_cache\n";
