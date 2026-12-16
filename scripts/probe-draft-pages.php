<?php
/**
 * Report the DRAFT pages in the install, and whether any of them hold
 * content.
 *
 *   php probe-draft-pages.php
 *
 * READ-ONLY. The Elementor admin titles a newly created, abandoned page
 * "Elementor #<id>" (assets/js/admin.js:3302), so a run of those in the
 * page list is the residue of pages that were started and never used. They
 * sit ABOVE the real documents in every list Elementor shows, because the
 * list is sorted by date and a draft's date is empty.
 *
 * This probe says exactly what each draft holds, so the decision to remove
 * them is made on facts.
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

global $wpdb;

$emifree_rows = $wpdb->get_results(
	"SELECT ID, post_title, post_status, post_type, post_date, post_modified, post_parent
	 FROM {$wpdb->posts}
	 WHERE post_type IN ('page', 'post') AND post_status IN ('draft', 'pending', 'auto-draft', 'private')
	 ORDER BY ID"
);

if ( ! $emifree_rows ) {
	echo "no draft pages\n";
	exit( 0 );
}

foreach ( $emifree_rows as $emifree_row ) {
	$emifree_meta = get_post_meta( $emifree_row->ID );
	$emifree_elementor = get_post_meta( $emifree_row->ID, '_elementor_data', true );
	$emifree_content = (string) get_post_field( 'post_content', $emifree_row->ID );

	printf(
		"%-5d %-24s %-9s %-9s modified=%-20s content=%-6d elementor_data=%-7s meta=[%s]\n",
		$emifree_row->ID,
		mb_substr( (string) $emifree_row->post_title, 0, 24 ),
		$emifree_row->post_status,
		$emifree_row->post_type,
		$emifree_row->post_modified,
		strlen( $emifree_content ),
		$emifree_elementor ? 'yes' : 'no',
		implode( ',', array_keys( $emifree_meta ) )
	);
}
