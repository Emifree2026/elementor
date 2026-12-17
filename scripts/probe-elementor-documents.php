<?php
/**
 * Report the Elementor documents in the install and what they hold.
 *
 *   php probe-elementor-documents.php [post_id ...]
 *
 * READ-ONLY. Every Elementor document — the landing pages, the product
 * pages — with its title, slug, language, status, whether its layout is
 * present, and when it was last changed. It answers "which document is
 * this, and is it still the shape we expect?" without opening the admin,
 * where the pages are listed under titles that do not say what they are.
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

global $wpdb;

$emifree_ids = array_slice( $argv, 1 );
if ( ! $emifree_ids ) {
	$emifree_ids = $wpdb->get_col(
		"SELECT DISTINCT post_id FROM {$wpdb->postmeta} WHERE meta_key = '_elementor_data' ORDER BY post_id"
	);
}

printf( "%-6s %-30s %-22s %-6s %-9s %-9s %s\n", 'ID', 'title', 'slug', 'lang', 'status', 'layout', 'modified' );

foreach ( $emifree_ids as $emifree_id ) {
	$emifree_post = get_post( (int) $emifree_id );
	if ( ! $emifree_post ) {
		printf( "%-6s MISSING\n", $emifree_id );
		continue;
	}

	$emifree_data = get_post_meta( $emifree_post->ID, '_elementor_data', true );
	$emifree_tree = json_decode( (string) $emifree_data, true );

	printf(
		"%-6s %-30s %-22s %-6s %-9s %-9s %s\n",
		$emifree_post->ID,
		mb_substr( (string) $emifree_post->post_title, 0, 30 ),
		mb_substr( (string) $emifree_post->post_name, 0, 22 ),
		(string) get_post_meta( $emifree_post->ID, 'emifree_language', true ),
		$emifree_post->post_status,
		is_array( $emifree_tree ) ? count( $emifree_tree ) . ' roots' : 'NONE',
		$emifree_post->post_modified
	);
}
