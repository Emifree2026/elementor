<?php
/**
 * Sideload the AI-disclosure badge's brain glyph into the Media Library.
 *
 *   php scripts/sideload-ai-badge-icon.php
 *
 * The classic theme renders the badge's brain icon as INLINE SVG in
 * `inc/ai-disclosure.php`. The atomic Elementor line needs a real file: the
 * `e-svg` widget takes a Media Library attachment id, the same way the
 * other lucide glyphs in `assets/icons/` are used.
 *
 * The glyph is the lucide "brain" icon, stroke-only, `currentColor` — the
 * same one the classic renders inline, path for path.
 *
 * The badge's own styling (the translucent capsule, the disc, the text
 * halo) lives in `assets/css/ai-disclosure.css` in the classic theme. The
 * Elementor line does not carry that stylesheet, so the badge's styles are
 * written inline in the atomic style string instead.
 *
 * @package Emifree_Elementor
 */

define( 'WP_USE_THEMES', false );
require_once __DIR__ . '/../tools/wp-env.php';

$emifree_site = emifree_wp_boot( 'elementor' );

$emifree_src = $emifree_site['themeDir'] . '/assets/icons/brain.svg';

if ( ! file_exists( $emifree_src ) ) {
	fwrite( STDERR, "MISSING: {$emifree_src}\n" );
	exit( 1 );
}

// A file that is already in the library is reused, not uploaded twice.
$emifree_existing = get_posts(
	array(
		'post_type'      => 'attachment',
		'post_status'    => 'inherit',
		'posts_per_page' => 1,
		'fields'         => 'ids',
		'meta_key'       => '_wp_attached_file',
		'meta_value'     => 'brain.svg',
	)
);

if ( $emifree_existing ) {
	$emifree_id = (int) $emifree_existing[0];
	printf( "brain.svg already in the library: attachment %d\n", $emifree_id );
	printf( "url: %s\n", wp_get_attachment_url( $emifree_id ) );
	exit( 0 );
}

$emifree_upload = wp_upload_bits( 'brain.svg', null, file_get_contents( $emifree_src ) );

if ( ! empty( $emifree_upload['error'] ) ) {
	fwrite( STDERR, 'UPLOAD FAILED: ' . $emifree_upload['error'] . "\n" );
	exit( 1 );
}

$emifree_filetype = wp_check_filetype( $emifree_upload['file'], null );

$emifree_id = wp_insert_attachment(
	array(
		'post_mime_type' => $emifree_filetype['type'],
		'post_title'     => 'AI badge brain glyph',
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
update_post_meta( $emifree_id, '_wp_attachment_image_alt', 'AI-generated marker' );

printf( "sideloaded brain.svg as attachment %d\n", $emifree_id );
printf( "url: %s\n", wp_get_attachment_url( $emifree_id ) );
