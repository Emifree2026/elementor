<?php
/**
 * Print the pixel size and byte size of a list of theme image files.
 *
 *   php probe-theme-image-sizes.php
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$theme = $emifree_site['themeDir'];

$files = array(
	'assets/tech/Step 1.webp',
	'assets/tech/Step 2.webp',
	'assets/tech/Step 3.webp',
	'assets/tech/Step 4.webp',
	'assets/tech/Step1.1_ECOAIR.jpg',
	'assets/tech/Step2.1_ECOAIR.webp',
	'assets/tech/Step3_clean.webp',
	'assets/products/hepa/hepa-1.webp',
	'assets/icons/berlin.png',
	'assets/products/fotoe1.webp',
	'assets/products/fotoe2.webp',
	'assets/products/fotoe3.webp',
	'assets/products/dust_filter-emi.png',
	'assets/products/fotom1.webp',
);

foreach ( $files as $rel ) {
	$path = $theme . '/' . $rel;
	if ( ! file_exists( $path ) ) {
		printf( "%-42s MISSING\n", $rel );
		continue;
	}
	$info = @getimagesize( $path );
	printf(
		"%-42s %sx%s  %s b\n",
		$rel,
		$info ? $info[0] : '?',
		$info ? $info[1] : '?',
		number_format( filesize( $path ) )
	);
}
