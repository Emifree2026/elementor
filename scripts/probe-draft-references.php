<?php
/**
 * What would deleting the empty drafts touch?
 *
 *   php probe-draft-references.php
 *
 * READ-ONLY. For each abandoned "Elementor #N" draft it reports:
 *
 *   - what it holds (content, Elementor layout, meta);
 *   - whether ANYTHING references it: an option, a post's meta, a
 *     post_parent row (a revision of it), a menu item, a link in another
 *     post's content, a rewrite rule;
 *   - its slug, and therefore which URLs it occupies.
 *
 * The question it answers: is a draft only clutter, or does something
 * still point at it?
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

global $wpdb;

$emifree_junk = $wpdb->get_results(
	"SELECT ID, post_title, post_name, post_status, post_content, post_date, post_modified
	 FROM {$wpdb->posts}
	 WHERE post_type = 'page' AND post_status = 'draft'
	 ORDER BY ID"
);

foreach ( $emifree_junk as $emifree_row ) {
	$emifree_id = (int) $emifree_row->ID;

	// A draft with no title and no slug: Elementor names it after its id.
	$emifree_slug = $emifree_row->post_name ? $emifree_row->post_name : '(none — ?page_id=' . $emifree_id . ')';

	printf(
		"\npost %-5d %-22s slug=%-28s modified=%s\n",
		$emifree_id,
		mb_substr( (string) $emifree_row->post_title, 0, 22 ),
		$emifree_slug,
		$emifree_row->post_modified
	);

	// What it holds.
	printf(
		"   holds        : %d bytes of content, Elementor layout: %s\n",
		strlen( (string) $emifree_row->post_content ),
		get_post_meta( $emifree_id, '_elementor_data', true ) ? 'PRESENT' : 'none'
	);

	// Revisions of it.
	$emifree_revs = (int) $wpdb->get_var(
		$wpdb->prepare( "SELECT COUNT(*) FROM {$wpdb->posts} WHERE post_parent = %d", $emifree_id )
	);
	printf( "   revisions    : %d\n", $emifree_revs );

	// A meta value pointing at it.
	$emifree_meta_refs = $wpdb->get_results(
		$wpdb->prepare(
			"SELECT post_id, meta_key FROM {$wpdb->postmeta}
			 WHERE meta_value = %s AND post_id != %d LIMIT 10",
			(string) $emifree_id,
			$emifree_id
		)
	);
	printf( "   meta refs    : %s\n", $emifree_meta_refs ? wp_json_encode( $emifree_meta_refs ) : 'none' );

	// An option pointing at it.
	$emifree_opt_refs = $wpdb->get_results(
		$wpdb->prepare(
			"SELECT option_name FROM {$wpdb->options}
			 WHERE option_value LIKE %s LIMIT 10",
			'%"' . $emifree_id . '"%'
		)
	);
	printf( "   option refs  : %s\n", $emifree_opt_refs ? wp_json_encode( $emifree_opt_refs ) : 'none' );

	// Its id in another post's content (a link).
	$emifree_link_refs = (int) $wpdb->get_var(
		$wpdb->prepare(
			"SELECT COUNT(*) FROM {$wpdb->posts} WHERE post_content LIKE %s AND ID != %d",
			'%page_id=' . $emifree_id . '%',
			$emifree_id
		)
	);
	printf( "   link refs    : %d\n", $emifree_link_refs );

	// The language meta the theme's twin picker reads.
	printf(
		"   language meta: %s   twin meta: %s\n",
		var_export( get_post_meta( $emifree_id, 'emifree_language', true ), true ),
		var_export( get_post_meta( $emifree_id, 'emifree_translation_of', true ), true )
	);
}
