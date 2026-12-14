<?php
require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_ids = array( 72, 135 );
foreach ( $emifree_ids as $emifree_id ) {
	$emifree_p = get_post( $emifree_id );
	if ( ! $emifree_p ) { echo "post $emifree_id missing\n"; continue; }
	printf(
		"post %d | %s | lang=%s | translation_of=%s | status=%s | template=%s\n",
		$emifree_id,
		$emifree_p->post_title,
		get_post_meta( $emifree_id, 'emifree_language', true ),
		get_post_meta( $emifree_id, 'emifree_translation_of', true ),
		$emifree_p->post_status,
		get_post_meta( $emifree_id, '_wp_page_template', true )
	);
}

/* DE blog posts: slug parity map. */
$emifree_de = get_posts( array(
	'post_type'   => 'post',
	'post_status' => 'publish',
	'numberposts' => -1,
	'meta_query'  => array(
		array( 'key' => 'emifree_language', 'value' => 'de' ),
	),
) );
echo "\n--- DE posts ---\n";
foreach ( $emifree_de as $emifree_post ) {
	printf( "%d | %s | %s\n", $emifree_post->ID, $emifree_post->post_name, $emifree_post->post_title );
}
