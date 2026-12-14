<?php
/**
 * Compare the stored settings of a card container (isTargetBlank => true)
 * with a knowledge link container (isTargetBlank => false) to find what
 * makes the difference.
 *
 *   php probe-link-stored.php
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_doc = json_decode( get_post_meta( 72, '_elementor_data', true ), true );

$emifree_find = function ( $nodes, $title ) use ( &$emifree_find ) {
	foreach ( (array) $nodes as $emifree_node ) {
		if ( ( $emifree_node['editor_settings']['title'] ?? '' ) === $title ) {
			return $emifree_node;
		}
		if ( ! empty( $emifree_node['elements'] ) ) {
			$emifree_hit = $emifree_find( $emifree_node['elements'], $title );
			if ( $emifree_hit ) {
				return $emifree_hit;
			}
		}
	}
	return null;
};

foreach ( array( 'card-mechanical', 'knowledge-tools-link' ) as $emifree_title ) {
	$emifree_node = $emifree_find( $emifree_doc, $emifree_title );
	if ( ! $emifree_node ) {
		echo "== $emifree_title: NOT FOUND\n\n";
		continue;
	}

	echo "== $emifree_title (" . $emifree_node['elType'] . ", id " . $emifree_node['id'] . ")\n";
	echo "settings keys: " . implode( ', ', array_keys( $emifree_node['settings'] ) ) . "\n";
	echo "link: " . wp_json_encode( $emifree_node['settings']['link'] ?? null ) . "\n";
	echo "tag:  " . wp_json_encode( $emifree_node['settings']['tag'] ?? null ) . "\n";
	echo "\n";
}
