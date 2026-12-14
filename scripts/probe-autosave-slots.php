<?php
/**
 * List WP autosave slots ("<parent>-autosave-v<user>") for the given posts.
 * elementor/publish-document promotes the current user's autosave onto the
 * live document, so this must be empty before a PHP-side document write is
 * published.
 *
 *   php probe-autosave-slots.php [post_id ...]
 */
require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

global $wpdb;

$emifree_ids = array_slice( $argv, 1 );
if ( ! $emifree_ids ) {
	$emifree_ids = array( 72, 135 );
}

foreach ( $emifree_ids as $emifree_id ) {
	$emifree_id = (int) $emifree_id;
	$emifree_rows = $wpdb->get_results(
		$wpdb->prepare(
			"SELECT ID, post_name, post_status, post_modified
			 FROM {$wpdb->posts}
			 WHERE post_parent = %d AND post_name LIKE %s
			 ORDER BY ID",
			$emifree_id,
			$wpdb->esc_like( $emifree_id . '-autosave' ) . '%'
		)
	);
	printf( "post %d: %d autosave slot(s)\n", $emifree_id, count( $emifree_rows ) );
	foreach ( $emifree_rows as $emifree_row ) {
		printf( "   %d | %s | %s | %s\n", $emifree_row->ID, $emifree_row->post_name, $emifree_row->post_status, $emifree_row->post_modified );
	}
}
