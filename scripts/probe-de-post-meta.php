<?php
require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();
foreach ( array( 24, 25, 26 ) as $emifree_id ) {
	$emifree_p = get_post( $emifree_id );
	echo "== $emifree_id | " . $emifree_p->post_name . "\n";
	foreach ( get_post_meta( $emifree_id ) as $emifree_k => $emifree_v ) {
		if ( strpos( $emifree_k, '_' ) === 0 ) { continue; }
		echo "   $emifree_k = " . ( is_scalar( $emifree_v[0] ) ? $emifree_v[0] : wp_json_encode( $emifree_v[0] ) ) . "\n";
	}
}
