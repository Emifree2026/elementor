<?php
/**
 * Sideload a file into the Media Library and print its attachment id.
 *
 *   php sideload-file.php <source-path> [alt-text]
 *
 * READ-THEN-WRITE, and idempotent: a file already in the library is reused
 * rather than uploaded twice, and the existing attachment id is printed.
 *
 * The atomic `e-image` widget takes a Media Library attachment id, the same
 * way the `e-svg` widget does — so an icon that the classic renders as a
 * raster file has to be in the library before the builder can reference it.
 */

define( 'WP_USE_THEMES', false );
require_once __DIR__ . '/../tools/wp-env.php';

$emifree_site = emifree_wp_boot( 'elementor' );

$emifree_source = $argv[1] ?? '';
$emifree_alt    = $argv[2] ?? '';

if ( ! $emifree_source || ! is_readable( $emifree_source ) ) {
	fwrite( STDERR, "usage: php sideload-file.php <source-path> [alt-text]\n" );
	exit( 1 );
}

$emifree_basename = basename( $emifree_source );

$emifree_existing = get_posts(
	array(
		'post_type'      => 'attachment',
		'post_status'    => 'inherit',
		'posts_per_page' => 1,
		'fields'         => 'ids',
		'meta_key'       => '_wp_attached_file',
		'meta_value'     => $emifree_basename,
	)
);

if ( $emifree_existing ) {
	printf( "%s already in the library: attachment %d\n", $emifree_basename, $emifree_existing[0] );
	printf( "url: %s\n", wp_get_attachment_url( $emifree_existing[0] ) );
	exit( 0 );
}

$emifree_upload = wp_upload_bits( $emifree_basename, null, file_get_contents( $emifree_source ) );

if ( ! empty( $emifree_upload['error'] ) ) {
	fwrite( STDERR, 'UPLOAD FAILED: ' . $emifree_upload['error'] . "\n" );
	exit( 1 );
}

$emifree_filetype = wp_check_filetype( $emifree_upload['file'], null );

$emifree_id = wp_insert_attachment(
	array(
		'post_mime_type' => $emifree_filetype['type'],
		'post_title'     => $emifree_alt ? $emifree_alt : $emifree_basename,
		'post_content'   => '',
		'post_status'    => 'inherit',
	),
	$emifree_upload['file']
);

if ( is_wp_error( $emifree_id ) ) {
	fwrite( STDERR, 'ATTACHMENT FAILED: ' . $emifree_id->get_error_message() . "\n" );
	exit( 1 );
}

require_once ABSPATH . 'wp-admin/includes/image.php';
wp_update_attachment_metadata( $emifree_id, wp_generate_attachment_metadata( $emifree_id, $emifree_upload['file'] ) );

if ( $emifree_alt ) {
	update_post_meta( $emifree_id, '_wp_attachment_image_alt', $emifree_alt );
}

printf( "sideloaded %s as attachment %d\n", $emifree_basename, $emifree_id );
printf( "url: %s\n", wp_get_attachment_url( $emifree_id ) );
