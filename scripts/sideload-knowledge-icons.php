<?php
/**
 * Sideload a Knowledge-section glyph into the Media Library.
 *
 *   php scripts/sideload-knowledge-icons.php
 *
 * The classic theme renders the Knowledge section's icons as INLINE SVG in
 * `template-parts/section-knowledge.php`. The atomic Elementor line needs
 * real files: the `e-svg` widget takes a Media Library attachment id, the
 * same way the other lucide glyphs in `assets/icons/` are used.
 *
 * The glyph is the lucide "wrench" icon, stroke-only, `currentColor` —
 * path for path the one the classic renders inline. It is the icon on the
 * "Free Calculators" / "Kostenlose Rechner" chip.
 *
 * It is idempotent: a file already in the library is reused, not uploaded
 * twice.
 *
 * @package Emifree_Elementor
 */

define( 'WP_USE_THEMES', false );
require_once __DIR__ . '/../tools/wp-env.php';

$emifree_site = emifree_wp_boot( 'elementor' );

$emifree_src = $emifree_site['themeDir'] . '/assets/icons/wrench.svg';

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
		'meta_value'     => 'wrench.svg',
	)
);

if ( $emifree_existing ) {
	$emifree_id = (int) $emifree_existing[0];
	printf( "wrench.svg already in the library: attachment %d\n", $emifree_id );
	printf( "url: %s\n", wp_get_attachment_url( $emifree_id ) );
	exit( 0 );
}

$emifree_upload = wp_upload_bits( 'wrench.svg', null, file_get_contents( $emifree_src ) );

if ( ! empty( $emifree_upload['error'] ) ) {
	fwrite( STDERR, 'UPLOAD FAILED: ' . $emifree_upload['error'] . "\n" );
	exit( 1 );
}

$emifree_filetype = wp_check_filetype( $emifree_upload['file'], null );

$emifree_id = wp_insert_attachment(
	array(
		'post_mime_type' => $emifree_filetype['type'],
		'post_title'     => 'Knowledge section wrench glyph',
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
update_post_meta( $emifree_id, '_wp_attachment_image_alt', 'Tools / calculators glyph' );

printf( "sideloaded wrench.svg as attachment %d\n", $emifree_id );
printf( "url: %s\n", wp_get_attachment_url( $emifree_id ) );
