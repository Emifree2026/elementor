<?php
/**
 * Decide whether two image files show the SAME picture at a different
 * resolution, or a genuinely different picture.
 *
 *   php probe-image-pixels.php
 *
 * Each pair is scaled to a small common canvas with GD and compared pixel by
 * pixel. A low mean difference means "same picture, different size"; a high
 * difference means "different picture".
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$theme = get_template_directory();

/**
 * [ media attachment id, theme-relative path, label ]
 */
$pairs = array(
	array( 79, 'assets/products/fotoe2.webp', 'landing card 2 (electrostatic)' ),
	array( 200, 'assets/products/fotoe2.webp', 'electrostatic gallery 2' ),
	array( 205, 'assets/products/electrostatic/earia-performance-en.png', 'electrostatic performance EN' ),
	array( 80, 'assets/products/dust_filter-emi.png', 'landing card 3 (dust)' ),
	array( 98, 'assets/tech/eco-air-diagram.webp', 'technology eco diagram' ),
	array( 99, 'assets/tech/earia-diagram.webp', 'technology earia diagram' ),
	array( 127, 'assets/products/mechanical/specifications_eco.jpg', 'knowledge specs image' ),
);

/**
 * Load an image into a 64x64 truecolor canvas, scaled to fit and centred on
 * a white background, so two files of different aspect ratio still compare.
 */
function emifree_canvas( $path, $size = 64 ) {
	if ( ! $path || ! file_exists( $path ) ) {
		return null;
	}
	$info = @getimagesize( $path );
	if ( ! $info ) {
		return null;
	}

	$src = null;
	switch ( $info['mime'] ) {
		case 'image/webp':
			if ( function_exists( 'imagecreatefromwebp' ) ) {
				$src = @imagecreatefromwebp( $path );
			}
			break;
		case 'image/png':
			$src = @imagecreatefrompng( $path );
			break;
		case 'image/jpeg':
			$src = @imagecreatefromjpeg( $path );
			break;
	}
	if ( ! $src ) {
		return null;
	}

	$canvas = imagecreatetruecolor( $size, $size );
	imagefill( $canvas, 0, 0, imagecolorallocate( $canvas, 255, 255, 255 ) );

	$w = imagesx( $src );
	$h = imagesy( $src );
	$scale = min( $size / $w, $size / $h );
	$nw = max( 1, (int) round( $w * $scale ) );
	$nh = max( 1, (int) round( $h * $scale ) );
	$dx = (int) round( ( $size - $nw ) / 2 );
	$dy = (int) round( ( $size - $nh ) / 2 );

	imagecopyresampled( $canvas, $src, $dx, $dy, 0, 0, $nw, $nh, $w, $h );
	imagedestroy( $src );

	return $canvas;
}

function emifree_diff( $a, $b ) {
	$sum  = 0;
	$max  = 0;
	$count = 0;
	for ( $y = 0; $y < imagesy( $a ); $y++ ) {
		for ( $x = 0; $x < imagesx( $a ); $x++ ) {
			$ca = imagecolorat( $a, $x, $y );
			$cb = imagecolorat( $b, $x, $y );
			$dr = abs( ( $ca >> 16 ) & 0xFF - ( ( $cb >> 16 ) & 0xFF ) );
			$dg = abs( ( $ca >> 8 ) & 0xFF - ( ( $cb >> 8 ) & 0xFF ) );
			$db = abs( ( $ca ) & 0xFF - ( ( $cb ) & 0xFF ) );
			$d  = ( $dr + $dg + $db ) / 3;
			$sum += $d;
			if ( $d > $max ) {
				$max = $d;
			}
			$count++;
		}
	}
	return array( $sum / max( 1, $count ), $max );
}

foreach ( $pairs as $pair ) {
	list( $id, $rel, $label ) = $pair;

	$att = get_post( $id );
	if ( ! $att || 'attachment' !== $att->post_type ) {
		printf( "%-46s attachment %d missing\n", $label, $id );
		continue;
	}

	$media_file = get_attached_file( $id );
	$theme_file = $theme . '/' . $rel;

	$a = emifree_canvas( $media_file );
	$b = emifree_canvas( $theme_file );

	if ( ! $a || ! $b ) {
		printf( "%-46s could not decode (GD/webp support)\n", $label );
		continue;
	}

	list( $mean, $max ) = emifree_diff( $a, $b );

	$mi = @getimagesize( $media_file );
	$ti = @getimagesize( $theme_file );

	printf(
		"%-46s media %4dx%-4d  theme %4dx%-4d  mean diff %6.2f  max %3d  => %s\n",
		$label,
		$mi[0],
		$mi[1],
		$ti[0],
		$ti[1],
		$mean,
		$max,
		$mean < 12 ? 'SAME PICTURE' : ( $mean < 40 ? 'SIMILAR' : 'DIFFERENT PICTURE' )
	);
}
