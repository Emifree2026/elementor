<?php
/**
 * Read the landing document's section element ids.
 *
 *   php scripts/landing-section-ids.php 72
 *
 * Writes `pipeline/out/section-ids-post-<id>.json`:
 *
 *   { "post_id": 72, "sections": { "hero-root": "49847864", ... } }
 *
 * WHY
 * ---
 * A section is written by passing its element id as `parent_id` to
 * `elementor-build-composition` with `mode: replace_children`, so the other
 * five sections of the document are left alone. That makes the element id
 * load-bearing — and it CHANGES when the section is rebuilt, so it cannot be
 * hardcoded in the pipeline. It has to be read from the live document.
 *
 * The lookup is by the element's EDITOR TITLE. The DOM id (`settings._cssid`)
 * is a different thing: it is what the JavaScript scopes to, and it differs
 * from the editor title by a trailing index (`emifree-gallery-main` vs
 * `emifree-gallery-main-11`). Reading one for the other makes a correct plan
 * look wrong.
 *
 * @package Emifree_Elementor
 */

define( 'WP_USE_THEMES', false );
require_once __DIR__ . '/../tools/wp-env.php';

$emifree_site = emifree_wp_boot( 'elementor' );

$emifree_post_id = isset( $argv[1] ) ? (int) $argv[1] : 0;
if ( ! $emifree_post_id ) {
	fwrite( STDERR, "usage: php scripts/landing-section-ids.php <post_id>\n" );
	exit( 2 );
}

$emifree_raw = get_post_meta( $emifree_post_id, '_elementor_data', true );
if ( ! $emifree_raw ) {
	fwrite( STDERR, "post {$emifree_post_id} has no _elementor_data\n" );
	exit( 2 );
}

$emifree_decoded = json_decode( (string) $emifree_raw, true );
$emifree_elements = is_array( $emifree_decoded ) ? ( $emifree_decoded['elements'] ?? $emifree_decoded ) : array();

$emifree_sections = array();

$emifree_walk = function ( $node ) use ( &$emifree_walk, &$emifree_sections ) {
	$emifree_title = $node['editor_settings']['title'] ?? '';
	if ( '' !== $emifree_title ) {
		// The FIRST node with a given editor title wins — a section's children
		// can carry titles too ("panel-eco-title"), and the section is the
		// outermost one.
		if ( ! isset( $emifree_sections[ $emifree_title ] ) ) {
			$emifree_sections[ $emifree_title ] = $node['id'];
		}
	}
	foreach ( (array) ( $node['elements'] ?? array() ) as $emifree_child ) {
		$emifree_walk( $emifree_child );
	}
};

foreach ( $emifree_elements as $emifree_element ) {
	$emifree_walk( $emifree_element );
}

$emifree_out = array(
	'post_id'  => $emifree_post_id,
	'sections' => $emifree_sections,
);

$emifree_dir = dirname( __DIR__ ) . '/pipeline/out';
if ( ! is_dir( $emifree_dir ) ) {
	mkdir( $emifree_dir, 0777, true );
}
$emifree_file = $emifree_dir . "/section-ids-post-{$emifree_post_id}.json";
file_put_contents( $emifree_file, wp_json_encode( $emifree_out, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES ) );

echo "post {$emifree_post_id}: " . count( $emifree_sections ) . " titled elements\n";
foreach ( $emifree_sections as $emifree_title => $emifree_id ) {
	// Only the top-level section titles are interesting here; the rest are
	// the section's children.
	$emifree_depth = 0;
	echo "  {$emifree_title} => {$emifree_id}\n";
}
echo "written -> {$emifree_file}\n";
