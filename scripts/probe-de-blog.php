<?php
require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_all = get_posts( array(
	'post_type'   => array( 'post', 'page', 'emifree_cpt' ),
	'post_status' => 'publish',
	'numberposts' => -1,
) );
echo "--- posts with any language meta ---\n";
foreach ( $emifree_all as $emifree_p ) {
	$emifree_lang = get_post_meta( $emifree_p->ID, 'emifree_language', true );
	if ( $emifree_lang ) {
		printf( "%d | %-12s | lang=%s | %s | %s\n", $emifree_p->ID, $emifree_p->post_type, $emifree_lang, $emifree_p->post_name, $emifree_p->post_title );
	}
}
echo "\n--- all posts named like hepa / pressure ---\n";
foreach ( $emifree_all as $emifree_p ) {
	if ( false !== strpos( $emifree_p->post_name, 'hepa' ) || false !== strpos( $emifree_p->post_name, 'pressure' ) ) {
		printf( "%d | %-12s | lang=%s | %s | %s\n", $emifree_p->ID, $emifree_p->post_type, get_post_meta( $emifree_p->ID, 'emifree_language', true ), $emifree_p->post_name, $emifree_p->post_title );
	}
}
echo "\n--- post types registered ---\n";
print_r( get_post_types( array(), 'names' ) );
