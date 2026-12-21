<?php
/**
 * Report the Media Library ids of the application card icons.
 *
 *   php probe-app-icons.php
 *
 * READ-ONLY. The classic renders the six application icons INLINE in
 * `template-parts/section-applications.php`, but the Elementor line has
 * them as files in `assets/icons/` (app-cnc.svg, app-metal.svg, …) — the
 * same lucide shapes under the pipeline's own names. The atomic `e-svg`
 * widget needs an attachment id.
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

global $wpdb;

$emifree_wanted = array( 'app-cnc', 'app-metal', 'app-grinding', 'app-bearing', 'app-heavy', 'app-auto' );

$emifree_attachments = $wpdb->get_results(
	"SELECT p.ID, p.post_mime_type, m.meta_value AS file
	 FROM {$wpdb->posts} p
	 JOIN {$wpdb->postmeta} m ON m.post_id = p.ID AND m.meta_key = '_wp_attached_file'
	 WHERE p.post_type = 'attachment'
	 ORDER BY p.ID"
);

$emifree_by_file = array();
foreach ( $emifree_attachments as $emifree_att ) {
	$emifree_by_file[ basename( $emifree_att->file ) ] = $emifree_att;
}

foreach ( $emifree_wanted as $emifree_name ) {
	$emifree_key = $emifree_name . '.svg';
	printf(
		"  %-20s %s\n",
		$emifree_key,
		isset( $emifree_by_file[ $emifree_key ] )
			? 'attachment ' . $emifree_by_file[ $emifree_key ]->ID
			: 'MISSING'
	);
}
