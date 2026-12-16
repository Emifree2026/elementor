<?php
/**
 * Report the scheduled events, and any that create pages.
 *
 * READ-ONLY. Five empty "Elementor #N" drafts have accumulated — one per
 * working session — and they sit above the real documents in every list
 * Elementor shows. Something creates them; this looks for the scheduler.
 */
require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

global $wpdb;
$crons = _get_cron_array();
if ( ! $crons ) { echo "no scheduled events\n"; }
foreach ( (array) $crons as $ts => $hooks ) {
	foreach ( $hooks as $hook => $events ) {
		foreach ( $events as $event ) {
			printf( "  %s  %-40s %s\n", gmdate( 'Y-m-d H:i', $ts ), $hook, substr( wp_json_encode( $event['args'] ?? [] ), 0, 60 ) );
		}
	}
}

echo "--- pages created in the last 2 days ---\n";
foreach ( $wpdb->get_results( "SELECT ID, post_title, post_status, post_date, post_modified FROM {$wpdb->posts} WHERE post_type='page' AND post_modified > DATE_SUB(NOW(), INTERVAL 2 DAY) ORDER BY ID" ) as $r ) {
	printf( "  %-5d %-22s %-8s %s\n", $r->ID, mb_substr( $r->post_title, 0, 22 ), $r->post_status, $r->post_modified );
}
