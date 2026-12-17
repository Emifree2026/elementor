<?php
/**
 * Report the Media Library attachments a knowledge section would need.
 *
 *   php probe-knowledge-assets.php
 *
 * READ-ONLY. The section needs the HEPA featured image and nine lucide
 * glyphs (book-open, users, download, wrench, arrow-right, award, calendar,
 * clock, chevron-right). The atomic `e-svg` widget takes an attachment id,
 * so the question is which of them are already in the library.
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

global $wpdb;

$emifree_wanted = array(
	'book-open',
	'users',
	'download',
	'wrench',
	'arrow-right',
	'award',
	'calendar',
	'clock',
	'chevron-right',
);

$emifree_attachments = $wpdb->get_results(
	"SELECT p.ID, p.post_title, p.post_mime_type, m.meta_value AS file
	 FROM {$wpdb->posts} p
	 JOIN {$wpdb->postmeta} m ON m.post_id = p.ID AND m.meta_key = '_wp_attached_file'
	 WHERE p.post_type = 'attachment'
	 ORDER BY p.ID"
);

$emifree_by_file = array();
foreach ( $emifree_attachments as $emifree_att ) {
	$emifree_by_file[ basename( $emifree_att->file ) ] = $emifree_att;
}

echo "=== the glyphs the section needs ===\n";
foreach ( $emifree_wanted as $emifree_name ) {
	$emifree_key = $emifree_name . '.svg';
	printf(
		"  %-16s %s\n",
		$emifree_key,
		isset( $emifree_by_file[ $emifree_key ] )
			? 'attachment ' . $emifree_by_file[ $emifree_key ]->ID
			: 'MISSING'
	);
}

echo "\n=== the HEPA image ===\n";
foreach ( $emifree_by_file as $emifree_name => $emifree_att ) {
	if ( false !== strpos( $emifree_name, 'hepa' ) ) {
		printf(
			"  %-28s attachment %-5d %s\n",
			$emifree_name,
			$emifree_att->ID,
			$emifree_att->post_mime_type
		);
	}
}

echo "\n=== every SVG in the library ===\n";
foreach ( $emifree_by_file as $emifree_name => $emifree_att ) {
	if ( 'svg' === substr( $emifree_att->post_mime_type, -3 ) ) {
		printf( "  %-28s attachment %-5d\n", $emifree_name, $emifree_att->ID );
	}
}
