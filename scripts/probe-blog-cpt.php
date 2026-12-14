<?php
require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_all = get_posts( array(
	'post_type'   => 'blog_post',
	'post_status' => 'any',
	'numberposts' => -1,
) );
printf( "blog_post count: %d\n", count( $emifree_all ) );
foreach ( $emifree_all as $emifree_p ) {
	printf(
		"%d | lang=%-3s | of=%-4s | %-55s | %s\n",
		$emifree_p->ID,
		get_post_meta( $emifree_p->ID, 'emifree_language', true ),
		get_post_meta( $emifree_p->ID, 'emifree_translation_of', true ),
		$emifree_p->post_name,
		$emifree_p->post_title
	);
}
