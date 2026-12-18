<?php
/**
 * List the SVG attachments in the Media Library.
 *
 *   php probe-svg-attachments.php
 *
 * The pipeline's glyphs are `e-svg` widgets pointing at SVG attachments
 * (the lucide set the classic renders inline). Their ids have to come
 * from the library — they are never invented.
 *
 * READ-ONLY.
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot( 'elementor' );

global $wpdb;

$emifree_rows = $wpdb->get_results(
	"SELECT ID, post_title, post_name, guid
	 FROM {$wpdb->posts}
	 WHERE post_type = 'attachment'
	   AND post_mime_type = 'image/svg+xml'
	 ORDER BY ID"
);

printf( "%-6s %-34s %s\n", 'ID', 'post_name', 'title' );
foreach ( $emifree_rows as $emifree_row ) {
	printf(
		"%-6d %-34s %s\n",
		$emifree_row->ID,
		$emifree_row->post_name,
		$emifree_row->post_title
	);
}
printf( "\n%d SVG attachments\n", count( $emifree_rows ) );
