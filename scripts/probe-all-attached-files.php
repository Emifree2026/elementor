<?php
/**
 * List every _wp_attached_file value, so the marquee-logo lookup can be checked.
 *
 *   php probe-all-attached-files.php
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

global $wpdb;

$rows = $wpdb->get_results(
	"SELECT post_id, meta_value FROM {$wpdb->postmeta} WHERE meta_key = '_wp_attached_file' ORDER BY meta_value ASC"
);

foreach ( $rows as $r ) {
	printf( "%-5d %s\n", $r->post_id, $r->meta_value );
}
