<?php
/**
 * Print the md5 of a set of theme files and of the media-library files they
 * correspond to, so "same picture, different file" can be told apart from
 * "different picture".
 *
 *   php probe-file-equality.php
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$theme = get_template_directory();

/**
 * [ attachment id, theme-relative path, label ]
 */
$pairs = array(
	array( 98, 'assets/tech/Step3_clean.webp', 'landing ECO tech image' ),
	array( 99, 'assets/tech/Step 1.webp', 'landing EARIA tech image  vs Step 1' ),
	array( 99, 'assets/tech/Step 4.webp', 'landing EARIA tech image  vs Step 4' ),
	array( 84, 'assets/svgs/app-cnc.svg', 'app-cnc.svg (unused)' ),
	array( 102, 'assets/svgs/app-cnc.svg', 'app-cnc-icon points here' ),
	array( 113, 'assets/svgs/chevron-right.svg', 'chevron-right' ),
);

foreach ( $pairs as $pair ) {
	list( $id, $rel, $label ) = $pair;

	$att = get_post( $id );
	if ( ! $att || 'attachment' !== $att->post_type ) {
		printf( "%-40s attachment %d missing\n", $label, $id );
		continue;
	}

	$media_file = get_attached_file( $id );
	$theme_file = $theme . '/' . $rel;

	printf(
		"%-40s att %3d  media %s\n%-40s          theme %s  %s\n\n",
		$label,
		$id,
		$media_file ? md5_file( $media_file ) . '  ' . basename( $media_file ) : '(none)',
		'',
		$theme_file && file_exists( $theme_file )
			? md5_file( $theme_file ) . '  ' . basename( $rel )
			: 'MISSING  ' . $rel,
		( $media_file && $theme_file && file_exists( $theme_file ) && md5_file( $media_file ) === md5_file( $theme_file ) )
			? 'IDENTICAL'
			: 'DIFFERENT'
	);
}

// Which theme SVGs exist at all?
echo "theme svgs folder\n";
foreach ( glob( $theme . '/assets/svgs/*.svg' ) as $f ) {
	printf( "  %s\n", basename( $f ) );
}
