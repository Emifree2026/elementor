<?php
/**
 * Prepare the new "call us" glyph for the contact card's tile.
 *
 *   php prepare-phone-icon.php
 *
 * The glyph the owner supplied (Downloads/phone-call.png) is a 512x512
 * PALETTE image: a solid black phone with waves, transparent background.
 *
 * The contact card's tile is a blue gradient square with a WHITE glyph on
 * it (the classic's treatment), so the black glyph has to become white -
 * and a palette image has to become truecolour first, or every pixel read
 * returns a palette INDEX rather than a colour.
 *
 * The alpha channel is kept exactly as it is: the glyph's shape lives in
 * the alpha, and the colour only paints what is already opaque.
 *
 * It writes the white glyph into the THEME's assets (so the theme repo
 * carries it) and prints the path. The Media Library copy is a separate
 * step — scripts/sideload-file.php — because the atomic `e-image` widget
 * needs a real attachment id.
 *
 * @package Emifree_Elementor
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot( 'elementor' );

$emifree_source = 'C:/Users/vpedr/Downloads/phone-call.png';

// The theme lives beside this repo, not inside it.
$emifree_theme = 'C:/Users/vpedr/Local Sites/landingwptest/app/public/wp-content/themes/emifree-landing';
$emifree_target = $emifree_theme . '/assets/icons/contact-phone-call-white.png';

if ( ! file_exists( $emifree_source ) ) {
	fwrite( STDERR, "source not found: {$emifree_source}\n" );
	exit( 2 );
}

// Never overwrite by default: the target is a NEW asset, and a second run
// would silently replace a glyph that has already been sideloaded. The
// --force flag is for redoing the recolouring after a fix — and then the
// Media Library copy has to be replaced with it too.
$emifree_force = in_array( '--force', $argv, true );
if ( file_exists( $emifree_target ) && ! $emifree_force ) {
	fwrite( STDERR, "{$emifree_target} already exists — refusing to overwrite it (pass --force to redo it)\n" );
	exit( 2 );
}

$emifree_image = imagecreatefrompng( $emifree_source );
if ( ! $emifree_image ) {
	fwrite( STDERR, "could not read the PNG\n" );
	exit( 2 );
}
imagepalettetotruecolor( $emifree_image );
imagealphablending( $emifree_image, false );
imagesavealpha( $emifree_image, true );

$emifree_w = imagesx( $emifree_image );
$emifree_h = imagesy( $emifree_image );

$emifree_painted = 0;
for ( $emifree_y = 0; $emifree_y < $emifree_h; $emifree_y++ ) {
	for ( $emifree_x = 0; $emifree_x < $emifree_w; $emifree_x++ ) {
		$emifree_c = imagecolorat( $emifree_image, $emifree_x, $emifree_y );
		// GD's alpha runs the other way round from CSS: 0 is FULLY OPAQUE
		// and 127 is fully transparent. Reading that backwards once left
		// the glyph black and painted the transparent background white.
		$emifree_a = ( $emifree_c >> 24 ) & 0x7F;
		if ( $emifree_a >= 127 ) {
			// Fully transparent: leave it alone.
			continue;
		}
		// Keep the alpha, make the paint white.
		imagesetpixel( $emifree_image, $emifree_x, $emifree_y, imagecolorallocatealpha( $emifree_image, 255, 255, 255, $emifree_a ) );
		$emifree_painted++;
	}
}

if ( ! imagepng( $emifree_image, $emifree_target, 9 ) ) {
	fwrite( STDERR, "could not write {$emifree_target}\n" );
	exit( 2 );
}

printf(
	"wrote %s (%dx%d, %d painted pixels)\n",
	$emifree_target,
	$emifree_w,
	$emifree_h,
	$emifree_painted
);
printf( "now sideload it:\n  php scripts/sideload-file.php %s \"Call us\"\n", $emifree_target );
