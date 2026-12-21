<?php
/**
 * List the Elementor documents in the site — the migration's real surface.
 *
 *   php probe-elementor-surface.php
 *
 * A document is a page that carries an Elementor tree (`_elementor_data`).
 * Everything else is still a PHP template. This is the list of what the
 * migration has actually taken over, and — by the count — how much is left.
 *
 * READ-ONLY.
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot( 'elementor' );

global $wpdb;

$emifree_rows = $wpdb->get_results(
	"SELECT p.ID, p.post_title, p.post_name, p.post_status,
	        lm.meta_value AS lang
	 FROM {$wpdb->posts} p
	 LEFT JOIN {$wpdb->postmeta} lm ON lm.post_id = p.ID AND lm.meta_key = 'emifree_language'
	 WHERE p.post_type = 'page'
	   AND p.post_status IN ( 'publish', 'draft' )
	 ORDER BY p.ID"
);

printf( "%-6s %-10s %-24s %-28s %s\n", 'ID', 'status', 'slug', 'title', 'lang' );
$emifree_elementor = 0;
$emifree_templates = 0;
foreach ( $emifree_rows as $emifree_row ) {
	$emifree_data = get_post_meta( $emifree_row->ID, '_elementor_data', true );
	$emifree_is_elementor = ( ! empty( $emifree_data ) && '[]' !== trim( (string) $emifree_data ) );
	if ( $emifree_is_elementor ) {
		$emifree_elementor++;
	} else {
		$emifree_templates++;
	}
	printf(
		"%-6d %-10s %-24s %-28s %s%s\n",
		$emifree_row->ID,
		$emifree_row->post_status,
		$emifree_row->post_name,
		substr( (string) $emifree_row->post_title, 0, 27 ),
		$emifree_row->lang ? $emifree_row->lang : '-',
		$emifree_is_elementor ? '  <- Elementor' : ''
	);
}
printf( "\n%d pages carry an Elementor document, %d are still PHP templates\n", $emifree_elementor, $emifree_templates );
