<?php
/** Dump the raw settings bag of every element in a document (keys only + value preview). */
require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_pid  = isset( $argv[1] ) ? (int) $argv[1] : 72;
$emifree_match = strtolower( $argv[2] ?? '' );
$emifree_doc  = json_decode( get_post_meta( $emifree_pid, '_elementor_data', true ), true );

$emifree_walk = function ( $nodes ) use ( &$emifree_walk, $emifree_match ) {
	foreach ( (array) $nodes as $emifree_node ) {
		$emifree_title = $emifree_node['editor_settings']['title'] ?? ( $emifree_node['id'] ?? '' );
		if ( '' === $emifree_match || false !== stripos( $emifree_title, $emifree_match ) ) {
			echo "=== {$emifree_node['id']} · {$emifree_title} · " . ( $emifree_node['elType'] ?? '' ) . "\n";
			echo wp_json_encode( $emifree_node['settings'] ?? array(), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES ) . "\n\n";
		}
		if ( ! empty( $emifree_node['elements'] ) ) {
			$emifree_walk( $emifree_node['elements'] );
		}
	}
};
$emifree_walk( $emifree_doc );
