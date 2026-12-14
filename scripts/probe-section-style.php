<?php
/**
 * Dump the stored style of one element of a document, straight from
 * _elementor_data — no HTTP, no cache busting.
 *
 *   php probe-section-style.php 72 1d342fa3
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_post_id    = isset( $argv[1] ) ? (int) $argv[1] : 72;
$emifree_wanted_id  = $argv[2] ?? '';

$emifree_doc = json_decode( get_post_meta( $emifree_post_id, '_elementor_data', true ), true );

$emifree_walk = function ( $nodes ) use ( &$emifree_walk, $emifree_wanted_id ) {
	foreach ( (array) $nodes as $emifree_node ) {
		$emifree_id    = $emifree_node['id'] ?? '';
		$emifree_title = $emifree_node['editor_settings']['title'] ?? $emifree_id;

		if ( '' === $emifree_wanted_id || $emifree_wanted_id === $emifree_id || $emifree_wanted_id === $emifree_title ) {
			printf(
				"id=%s  title=%s  elType=%s\n",
				$emifree_id,
				$emifree_title,
				$emifree_node['elType'] ?? '?'
			);
			echo "  settings: " . wp_json_encode( $emifree_node['settings'] ?? array() ) . "\n";
			echo "  styles  : " . wp_json_encode( $emifree_node['styles'] ?? array() ) . "\n\n";
		}

		if ( ! empty( $emifree_node['elements'] ) ) {
			$emifree_walk( $emifree_node['elements'] );
		}
	}
};

$emifree_walk( $emifree_doc );
