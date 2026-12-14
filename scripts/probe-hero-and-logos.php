<?php
/**
 * Parity for the two remaining landing assets: the hero video and the six
 * marquee logos.
 *
 *   php probe-hero-and-logos.php
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$theme = get_template_directory();

$md5 = static function ( $path ) {
	return ( $path && file_exists( $path ) ) ? md5_file( $path ) : null;
};

echo "=== hero video ===\n";

$pairs = array(
	array( 54, 'assets/videos/Video Project hero.mp4', 'hero background (first <source>)' ),
	array( 54, 'assets/videos/Landing Video_2.1.mp4', 'hero background (second <source>)' ),
);

foreach ( $pairs as $p ) {
	list( $id, $rel, $label ) = $p;
	$media_file = get_attached_file( $id );
	$theme_file = $theme . '/' . $rel;
	printf(
		"%-42s att %-4d media %s\n%-42s          theme %s  %s\n\n",
		$label,
		$id,
		$media_file ? md5( $media_file ) . '  ' . basename( $media_file ) : '(none)',
		'',
		basename( $rel ),
		( $md5( $media_file ) && $md5( $theme_file ) && $md5( $media_file ) === $md5( $theme_file ) )
			? 'IDENTICAL'
			: 'DIFFERENT'
	);
}

echo "=== marquee logos (shortcode resolves by stem) ===\n";

$logos = array(
	'mb_svg.svg'       => 65,
	'bmw.svg'          => 66,
	'gm.svg'           => 67,
	'NSK.svg'          => 68,
	'knorr.svg'        => 69,
	'siemens_logo.svg' => 70,
);

foreach ( $logos as $file => $att ) {
	$media_file = get_attached_file( $att );
	$theme_file = $theme . '/assets/logo_clients/' . $file;
	$same = ( $md5( $media_file ) && $md5( $theme_file ) && $md5( $media_file ) === $md5( $theme_file ) );
	printf(
		"%-18s att %-4d media %-24s theme %-18s %s\n",
		$file,
		$att,
		$media_file ? basename( $media_file ) : '(none)',
		basename( $theme_file ),
		$same ? 'IDENTICAL' : 'DIFFERENT'
	);
}
