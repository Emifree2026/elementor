<?php
/**
 * Compare the images the Elementor documents point at with the files the
 * PHP templates use, so a visual difference can be traced to a cause.
 *
 *   php probe-image-parity.php
 *
 * For every attachment used by the six product documents and by the
 * landing page, this prints:
 *   - the media-library file and its pixel size,
 *   - the theme asset the PHP template serves, and its pixel size,
 *   - whether the two files are byte-identical.
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$theme = get_template_directory();

/**
 * attachment id => [ theme-relative path, label ]
 */
$map = array(
	// --- mechanical product page (posts 44 / 45) ---
	188 => array( 'assets/products/mechanical/eco_air_final.png', 'mech hero logo' ),
	189 => array( 'assets/products/fotom1-gallery.webp', 'mech gallery 1 / thumb 1' ),
	190 => array( 'assets/products/fotom5-gallery.webp', 'mech gallery 2 / thumb 2' ),
	191 => array( 'assets/products/fotom6-gallery.webp', 'mech gallery 3 / thumb 3' ),
	192 => array( 'assets/products/mechanical/dimension-1.webp', 'mech dimension 1' ),
	193 => array( 'assets/products/mechanical/dimension-2.webp', 'mech dimension 2' ),
	194 => array( 'assets/products/mechanical/dimension-3.webp', 'mech dimension 3' ),
	195 => array( 'assets/products/mechanical/dimension-4-en.webp', 'mech dimension 4 EN' ),
	196 => array( 'assets/products/mechanical/performance-1200-en.png', 'mech perf 1200 EN' ),
	197 => array( 'assets/products/mechanical/performance-1500-en.png', 'mech perf 1500 EN' ),

	// --- electrostatic product page (posts 46 / 47) ---
	198 => array( 'assets/products/electrostatic/earia_final.png', 'el hero logo' ),
	199 => array( 'assets/products/fotoe1.webp', 'el gallery 1 / thumb 1' ),
	200 => array( 'assets/products/fotoe2.webp', 'el gallery 2 / thumb 2' ),
	201 => array( 'assets/products/fotoe3.webp', 'el gallery 3 / thumb 3' ),
	202 => array( 'assets/products/electrostatic/earia-dim-1.jpg', 'el dimension 1' ),
	203 => array( 'assets/products/electrostatic/earia-dim-2.jpg', 'el dimension 2' ),
	204 => array( 'assets/products/electrostatic/earia-dim-3-en.jpg', 'el dimension 3 EN' ),
	205 => array( 'assets/products/electrostatic/earia-performance-en.png', 'el performance EN' ),

	// --- dust product page (posts 48 / 49) ---
	206 => array( 'assets/products/dust/dust-1.webp', 'dust gallery 1 / thumb 1' ),
	207 => array( 'assets/products/dust/dust-2.webp', 'dust gallery 2 / thumb 2' ),
	208 => array( 'assets/products/dust/dust-3.webp', 'dust gallery 3 / thumb 3' ),

	// --- landing page (post 72) ---
	78  => array( 'assets/products/fotom1.webp', 'landing card 1 (mechanical)' ),
	79  => array( 'assets/products/fotoe2.webp', 'landing card 2 (electrostatic)' ),
	80  => array( 'assets/products/dust_filter-emi.png', 'landing card 3 (dust)' ),
	98  => array( 'assets/tech/Step3_clean.webp', 'landing technology eco' ),
	99  => array( 'assets/tech/Step 4.webp', 'landing technology earia' ),
	127 => array( 'assets/products/hepa/hepa-1.webp', 'landing knowledge feature' ),
);

$size = static function ( $path ) {
	if ( ! $path || ! file_exists( $path ) ) {
		return 'MISSING';
	}
	$info = @getimagesize( $path );
	return $info ? $info[0] . 'x' . $info[1] . '  ' . number_format( filesize( $path ) ) . 'b' : 'not-an-image';
};

printf( "%-4s %-34s %-40s %s\n", 'id', 'media library file', 'theme file (served by PHP)', 'sizes' );

foreach ( $map as $id => $entry ) {
	list( $rel, $label ) = $entry;

	$att = get_post( $id );
	if ( ! $att || 'attachment' !== $att->post_type ) {
		printf( "%-4s %-34s %-40s %s\n", $id, '---', $rel, 'attachment missing' );
		continue;
	}

	$media_file = get_attached_file( $id );
	$theme_file = $theme . '/' . $rel;

	$identical = ( $media_file && $theme_file && file_exists( $media_file ) && file_exists( $theme_file ) )
		&& ( md5_file( $media_file ) === md5_file( $theme_file ) );

	printf(
		"%-4s %-34s %-40s %s\n",
		$id,
		$media_file ? basename( $media_file ) : '(none)',
		basename( $rel ),
		sprintf(
			'media %s | theme %s | %s',
			$size( $media_file ),
			$size( $theme_file ),
			$identical ? 'IDENTICAL' : 'DIFFERENT'
		)
	);
}
