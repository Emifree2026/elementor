<?php
/**
 * Report the landing documents' metadata.
 *
 *   php probe-landing-meta.php [post_id ...]
 *
 * The Spanish document has to be a twin of the German one: the same
 * Elementor meta, the same language meta, the same option. This prints
 * what the twins carry, so the Spanish page can be created the same way.
 *
 * READ-ONLY.
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot( 'elementor' );

$emifree_ids = array_slice( $argv, 1 );
if ( ! $emifree_ids ) {
	$emifree_ids = array( 72, 135 );
}

foreach ( $emifree_ids as $emifree_id ) {
	$emifree_id = (int) $emifree_id;
	$emifree_post = get_post( $emifree_id );
	printf( "=== post %d — %s (slug %s, status %s)\n", $emifree_id, $emifree_post ? $emifree_post->post_title : '?', $emifree_post ? $emifree_post->post_name : '?', $emifree_post ? $emifree_post->post_status : '?' );
	foreach ( array( '_elementor_edit_mode', '_elementor_version', '_elementor_pro_version', '_elementor_template_type', '_elementor_data', '_elementor_page_settings', '_elementor_css', 'emifree_language', '_wp_page_template' ) as $emifree_key ) {
		$emifree_value = get_post_meta( $emifree_id, $emifree_key, true );
		if ( is_array( $emifree_value ) ) {
			$emifree_value = 'array(' . count( $emifree_value ) . ')';
		}
		printf( "  %-30s %s\n", $emifree_key, substr( (string) $emifree_value, 0, 70 ) );
	}
	echo "\n";
}

foreach ( array( 'emifree_landing_document_en', 'emifree_landing_document_de', 'emifree_landing_document_es' ) as $emifree_option ) {
	printf( "option %-34s %s\n", $emifree_option, var_export( get_option( $emifree_option ), true ) );
}
