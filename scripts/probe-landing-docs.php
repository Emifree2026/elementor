<?php
/**
 * Report the landing documents: their identity, their state and their title.
 *
 *   php probe-landing-docs.php
 *
 * READ-ONLY. The two landing documents are the things the owner edits, and
 * they are ordinary WordPress pages:
 *
 *   post  72  "Emifree Landing"      slug emifree-landing      language en
 *   post 135  "Emifree Landing — DE" slug emifree-landing-de   language de
 *
 * They show up in WP → Pages, and in Elementor's own page list. The page
 * list is sorted so that pages with no date — the drafts — come FIRST, and
 * an abandoned "Elementor #<id>" draft therefore sits above the real
 * documents in every list.
 *
 * This probe reports what each document carries, so that can be checked
 * without opening the admin.
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

global $wpdb;

$emifree_rows = $wpdb->get_results(
	"SELECT ID, post_title, post_name, post_status, post_type, post_modified
	 FROM {$wpdb->posts}
	 WHERE post_type = 'page'
	 ORDER BY post_status = 'publish' DESC, post_modified DESC"
);

$emifree_landing = array();
foreach ( $emifree_rows as $emifree_row ) {
	if ( get_post_meta( $emifree_row->ID, 'emifree_language', true ) ) {
		$emifree_landing[] = $emifree_row;
	}
}

echo "=== the landing documents ===\n";
foreach ( $emifree_landing as $emifree_row ) {
	printf(
		"post %-5d %-24s slug=%-20s language=%-4s twin=%-5s status=%-8s modified=%s\n",
		$emifree_row->ID,
		mb_substr( $emifree_row->post_title, 0, 24 ),
		$emifree_row->post_name,
		get_post_meta( $emifree_row->ID, 'emifree_language', true ),
		get_post_meta( $emifree_row->ID, 'emifree_translation_of', true ),
		$emifree_row->post_status,
		$emifree_row->post_modified
	);
	printf(
		"          edit: %s\n",
		str_replace( home_url(), '', (string) get_edit_post_link( $emifree_row->ID ) )
	);
	printf(
		"          view: %s\n",
		str_replace( home_url(), '', (string) get_permalink( $emifree_row->ID ) )
	);
}

echo "\n=== the drafts that sit above them in every list ===\n";
$emifree_junk = $wpdb->get_results(
	"SELECT ID, post_title, post_status, post_modified, LENGTH(post_content) AS len
	 FROM {$wpdb->posts}
	 WHERE post_type = 'page' AND post_status = 'draft'
	 ORDER BY post_modified DESC"
);
foreach ( $emifree_junk as $emifree_row ) {
	$emifree_elementor = get_post_meta( $emifree_row->ID, '_elementor_data', true );
	printf(
		"post %-5d %-22s modified=%-20s content=%-4d bytes  elementor_data=%s\n",
		$emifree_row->ID,
		mb_substr( $emifree_row->post_title, 0, 22 ),
		$emifree_row->post_modified,
		$emifree_row->len,
		$emifree_elementor ? 'present' : 'none'
	);
}
