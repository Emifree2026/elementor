<?php
require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();
$emifree_pid = (int) ( $argv[1] ?? 72 );
$emifree_id  = $argv[2] ?? '';
$emifree_doc = json_decode( get_post_meta( $emifree_pid, '_elementor_data', true ), true );
$emifree_walk = function ( $nodes, $emifree_d ) use ( &$emifree_walk, $emifree_id ) {
	foreach ( (array) $nodes as $emifree_node ) {
		if ( ( $emifree_node['id'] ?? '' ) === $emifree_id ) {
			echo wp_json_encode( $emifree_node, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES );
			exit;
		}
		if ( ! empty( $emifree_node['elements'] ) ) { $emifree_walk( $emifree_node['elements'], $emifree_d + 1 ); }
	}
};
$emifree_walk( $emifree_doc, 0 );
