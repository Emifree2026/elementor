<?php
/**
 * Print the SVG markup of the attachments the landing document uses, so the
 * icons can be compared with the inline SVG the PHP templates draw.
 *
 *   php probe-svg-content.php
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$ids = array( 81, 84, 85, 86, 87, 88, 89, 90, 91, 95, 96, 102, 113, 115 );

foreach ( $ids as $id ) {
	$att = get_post( $id );
	if ( ! $att || 'attachment' !== $att->post_type ) {
		printf( "%3d  --\n", $id );
		continue;
	}
	$file = get_attached_file( $id );
	$body = $file && file_exists( $file ) ? file_get_contents( $file ) : '';

	// Strip the XML prolog and the outer <svg> wrapper so only the drawing
	// remains — that is what has to match the theme's inline markup.
	$body = preg_replace( '/<\?xml.*?\?>/s', '', $body );
	$body = preg_replace( '/<!DOCTYPE.*?>/s', '', $body );
	$body = preg_replace( '/<svg[^>]*>/', '', $body );
	$body = preg_replace( '/<\/svg>/', '', $body );
	$body = trim( preg_replace( '/\s+/', ' ', $body ) );

	printf( "%3d  %-52s %s\n", $id, basename( $file ), substr( $body, 0, 150 ) );
}
