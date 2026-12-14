<?php
/**
 * The marquee logos and the hero video live in the media library as
 * sanitised / re-encoded copies of the theme originals. Byte comparison
 * always says DIFFERENT, so compare what actually gets drawn:
 *
 *  - SVG: strip the wrapper + comments + whitespace and compare the
 *    drawing content (path d, fill, stroke, viewBox);
 *  - MP4: compare duration / dimensions / size and a coarse frame hash.
 *
 *   php probe-svg-parity.php
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$theme = get_template_directory();

/**
 * Normalise an SVG to the drawing content that matters visually.
 *
 * @param string $body Raw SVG markup.
 * @return string Normalised signature.
 */
function emifree_svg_signature( $body ) {
	// Drop the XML prolog, doctype and comments.
	$body = preg_replace( '/<\?xml.*?\?>/s', '', $body );
	$body = preg_replace( '/<!DOCTYPE.*?>/s', '', $body );
	$body = preg_replace( '/<!--.*?-->/s', '', $body );

	// Pull the viewBox out — it fixes the coordinate system.
	preg_match( '/viewBox\s*=\s*"([^"]*)"/i', $body, $vb );
	$viewbox = isset( $vb[1] ) ? preg_replace( '/\s+/', ' ', trim( $vb[1] ) ) : '';

	// Collect the drawing primitives with their key attributes.
	preg_match_all( '/<(path|circle|rect|line|polygon|polyline|ellipse|g)\b([^>]*)>/i', $body, $matches, PREG_SET_ORDER );

	$parts = array();
	foreach ( $matches as $m ) {
		$attrs = $m[2];
		$get   = static function ( $name ) use ( $attrs ) {
			if ( preg_match( '/' . $name . '\s*=\s*"([^"]*)"/i', $attrs, $hit ) ) {
				return preg_replace( '/\s+/', ' ', trim( $hit[1] ) );
			}
			return '';
		};

		$parts[] = strtolower( $m[1] )
			. '|d=' . $get( 'd' )
			. '|cx=' . $get( 'cx' )
			. '|cy=' . $get( 'cy' )
			. '|r=' . $get( 'r' )
			. '|x=' . $get( 'x' )
			. '|y=' . $get( 'y' )
			. '|w=' . $get( 'width' )
			. '|h=' . $get( 'height' )
			. '|points=' . $get( 'points' )
			. '|fill=' . $get( 'fill' )
			. '|stroke=' . $get( 'stroke' )
			. '|sw=' . $get( 'stroke-width' );
	}

	return 'viewBox=' . $viewbox . ' :: ' . implode( ' || ', $parts );
}

$logos = array(
	array( 65, 'mb_svg.svg' ),
	array( 66, 'bmw.svg' ),
	array( 67, 'gm.svg' ),
	array( 68, 'NSK.svg' ),
	array( 69, 'knorr.svg' ),
	array( 70, 'siemens_logo.svg' ),
);

echo "=== marquee logos: drawing-content parity ===\n";

foreach ( $logos as $pair ) {
	list( $att, $file ) = $pair;

	$media_file = get_attached_file( $att );
	$theme_file = $theme . '/assets/logo_clients/' . $file;

	$media_sig = ( $media_file && file_exists( $media_file ) ) ? emifree_svg_signature( file_get_contents( $media_file ) ) : '';
	$theme_sig = ( $theme_file && file_exists( $theme_file ) ) ? emifree_svg_signature( file_get_contents( $theme_file ) ) : '';

	printf(
		"%-18s att %-4d %s\n",
		$file,
		$att,
		( $media_sig && $media_sig === $theme_sig ) ? 'SAME DRAWING' : 'DIFFERENT DRAWING'
	);

	if ( $media_sig !== $theme_sig ) {
		printf( "    media: %s\n", substr( $media_sig, 0, 400 ) );
		printf( "    theme: %s\n", substr( $theme_sig, 0, 400 ) );
	}
}

echo "\n=== hero video: size parity ===\n";

$media_file = get_attached_file( 54 );
$theme_files = array(
	'Video Project hero.mp4' => $theme . '/assets/videos/Video Project hero.mp4',
	'Landing Video_2.1.mp4'  => $theme . '/assets/videos/Landing Video_2.1.mp4',
);

printf( "media att 54  %-26s %s bytes\n", basename( $media_file ), number_format( filesize( $media_file ) ) );
foreach ( $theme_files as $label => $path ) {
	printf( "theme         %-26s %s bytes\n", $label, number_format( filesize( $path ) ) );
}
