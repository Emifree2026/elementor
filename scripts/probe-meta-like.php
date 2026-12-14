<?php
/**
 * Debug: why does the LIKE lookup for the marquee logos find nothing?
 *
 *   php probe-meta-like.php
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

global $wpdb;

foreach ( array( 'bmw.svg', 'Step 1.webp', 'Step3_clean.webp', 'mb_svg.svg' ) as $needle ) {
	$rows = $wpdb->get_results(
		$wpdb->prepare(
			"SELECT post_id, meta_value FROM {$wpdb->postmeta} WHERE meta_key = '_wp_attached_file' AND meta_value LIKE %s",
			'%/'.$needle
		)
	);
	printf( "%-22s -> %d row(s)\n", $needle, count( $rows ) );
	foreach ( $rows as $r ) {
		printf( "    att %-5d %s\n", $r->post_id, $r->meta_value );
	}
}

// Anything at all in the meta table?
$total = (int) $wpdb->get_var( "SELECT COUNT(*) FROM {$wpdb->postmeta} WHERE meta_key = '_wp_attached_file'" );
printf( "\n_wp_attached_file rows total: %d\n", $total );

$sample = $wpdb->get_results( "SELECT post_id, meta_value FROM {$wpdb->postmeta} WHERE meta_key = '_wp_attached_file' ORDER BY post_id DESC LIMIT 10" );
foreach ( $sample as $r ) {
	printf( "    att %-5d %s\n", $r->post_id, $r->meta_value );
}
