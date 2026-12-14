<?php
/**
 * Two parity checks that the landing-page rebuild needs:
 *
 *  1. the hero logo marquee: the shortcode resolves each logo by server-side
 *     filename, so compare each media copy with the theme file;
 *  2. the technology step images: production renders 3 ECO steps and 4 EARIA
 *     steps, so find a media attachment for every one of the seven files.
 *
 *   php probe-ticker-and-tech-media.php
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$theme = get_template_directory();

$md5 = static function ( $path ) {
	return ( $path && file_exists( $path ) ) ? md5_file( $path ) : null;
};

$size = static function ( $path ) {
	if ( ! $path || ! file_exists( $path ) ) {
		return 'MISSING';
	}
	$info = @getimagesize( $path );
	return $info ? $info[0] . 'x' . $info[1] : 'svg';
};

/**
 * Find the attachment whose server-side file matches a basename.
 *
 * @param string $basename e.g. 'bmw.svg'.
 * @return int Attachment id, 0 when not found.
 */
$find_att = static function ( $basename ) {
	global $wpdb;
	$rows = $wpdb->get_results(
		$wpdb->prepare(
			"SELECT post_id FROM {$wpdb->postmeta} WHERE meta_key = '_wp_attached_file' AND meta_value LIKE %s ORDER BY CHAR_LENGTH(meta_value) ASC",
			'%/'.$basename
		)
	);
	return $rows ? (int) $rows[0]->post_id : 0;
};

echo "=== hero logo marquee ===\n";
$logos = array(
	'mb_svg.svg'       => 'Mercedes-Benz',
	'bmw.svg'          => 'BMW',
	'gm.svg'           => 'GM',
	'NSK.svg'          => 'NSK',
	'knorr.svg'        => 'Knorr-Bremse',
	'siemens_logo.svg' => 'Siemens',
);

foreach ( $logos as $file => $name ) {
	$att = $find_att( $file );
	$media_file = $att ? get_attached_file( $att ) : null;
	$theme_file = $theme . '/assets/logo_clients/' . $file;

	$identical = ( $md5( $media_file ) && $md5( $theme_file ) && $md5( $media_file ) === $md5( $theme_file ) );

	printf(
		"%-18s att %-4d media %-30s theme %-18s %s\n",
		$name,
		$att,
		$media_file ? basename( $media_file ) : '(none)',
		basename( $theme_file ),
		$identical ? 'IDENTICAL' : 'DIFFERENT'
	);
}

echo "\n=== technology step images ===\n";
$tech = array(
	'Step1.1_ECOAIR.jpg'  => 'ECO step 1 - Pre-Filtration',
	'Step2.1_ECOAIR.webp' => 'ECO step 2 - Coalescence',
	'Step3_clean.webp'    => 'ECO step 3 - Self-Cleaning (initial)',
	'Step 1.webp'         => 'EARIA step 1 - stainless pre-filter (initial)',
	'Step 2.webp'         => 'EARIA step 2 - Ionization',
	'Step 3.webp'         => 'EARIA step 3 - Collector plates',
	'Step 4.webp'         => 'EARIA step 4 - Oil particle collection',
);

foreach ( $tech as $file => $label ) {
	$att = $find_att( $file );
	$media_file = $att ? get_attached_file( $att ) : null;
	$theme_file = $theme . '/assets/tech/' . $file;

	$identical = ( $md5( $media_file ) && $md5( $theme_file ) && $md5( $media_file ) === $md5( $theme_file ) );

	printf(
		"%-42s att %-4d media %-46s theme %-24s %s\n",
		$label,
		$att,
		$media_file ? basename( $media_file ) : '(none)',
		basename( $theme_file ) . ' ' . $size( $theme_file ),
		$identical ? 'IDENTICAL' : ( $att ? 'DIFFERENT' : 'NOT IN MEDIA' )
	);
}
