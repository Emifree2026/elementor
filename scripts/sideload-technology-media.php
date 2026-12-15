<?php
/**
 * Sideload the two Technology card images into the Media Library.
 *
 *   php scripts/sideload-technology-media.php [--manifest out.json]
 *
 * The classic Technology section shows ONE image per card since the
 * 2026-12-01 cut:
 *
 *   eco-air  assets/tech/Step3_clean.webp         (AI-generated artwork)
 *   earia    assets/tech/spikedblade_closeup.jpg  (a real photograph)
 *
 * The atomic `e-image` widget wants a real attachment id, so both files are
 * sideloaded. The alt text lives on the ATTACHMENT — an atomic image with an
 * id source ignores the widget's own `alt`.
 *
 * The two card LOGOS are already in the Media Library (the product pages use
 * them), so they are reused rather than uploaded twice.
 *
 * @package Emifree_Elementor
 */

define( 'WP_USE_THEMES', false );
require_once __DIR__ . '/../tools/wp-env.php';

$emifree_site = emifree_wp_boot( 'elementor' );

$emifree_theme_dir = $emifree_site['themeDir'];

/**
 * The media to sideload: logical key => [ path relative to the theme, alt ].
 */
$emifree_media = array(
	'eco-air-card-image' => array(
		'assets/tech/Step3_clean.webp',
		'Self-cleaning nozzles rinse the separation medium and recycle the collected oil',
	),
	'earia-card-image'   => array(
		'assets/tech/spikedblade_closeup.jpg',
		'Close-up of the ionizer spiked blades that charge the particles without any wire to break',
	),
	// The wordmarks the product pages already carry.
	'eco-air-logo'       => array(
		'assets/products/mechanical/eco_air_final.png',
		'ECO AIR Cleaner wordmark',
	),
	'earia-logo'         => array(
		'assets/products/electrostatic/earia_final.png',
		'EARIA wordmark',
	),
);

$emifree_manifest = array();

foreach ( $emifree_media as $emifree_key => $emifree_item ) {
	list( $emifree_rel, $emifree_alt ) = $emifree_item;
	$emifree_src = $emifree_theme_dir . '/' . $emifree_rel;

	if ( ! file_exists( $emifree_src ) ) {
		fwrite( STDERR, "MISSING  {$emifree_key}: {$emifree_rel}\n" );
		continue;
	}

	$emifree_basename = basename( $emifree_src );

	// Reuse the attachment when one with the same slug and file already
	// exists — the product pages uploaded several of these already.
	$emifree_existing = get_posts(
		array(
			'post_type'      => 'attachment',
			'name'           => sanitize_title( pathinfo( $emifree_basename, PATHINFO_FILENAME ) ),
			'post_status'    => 'inherit',
			'posts_per_page' => 1,
			'fields'         => 'ids',
		)
	);

	$emifree_id = 0;
	if ( $emifree_existing ) {
		$emifree_id = (int) $emifree_existing[0];
		$emifree_file = get_attached_file( $emifree_id );
		if ( ! $emifree_file || ! file_exists( $emifree_file ) || basename( $emifree_file ) !== $emifree_basename ) {
			$emifree_id = 0;
		}
	}

	if ( $emifree_id ) {
		echo "reused  {$emifree_key} -> #{$emifree_id}\n";
	} else {
		require_once ABSPATH . 'wp-admin/includes/file.php';
		require_once ABSPATH . 'wp-admin/includes/media.php';
		require_once ABSPATH . 'wp-admin/includes/image.php';
		$emifree_id = media_handle_sideload(
			array(
				'name'     => $emifree_basename,
				'tmp_name' => $emifree_src,
			),
			0
		);
		if ( is_wp_error( $emifree_id ) ) {
			fwrite( STDERR, "FAILED   {$emifree_key}: " . $emifree_id->get_error_message() . "\n" );
			continue;
		}
		echo "sideloaded {$emifree_key} -> #{$emifree_id}\n";
	}

	// The alt text belongs on the attachment.
	wp_update_post(
		array(
			'ID'           => $emifree_id,
			'post_excerpt' => $emifree_alt,
		)
	);

	$emifree_path = get_attached_file( $emifree_id );
	$emifree_size = @wp_getimagesize( $emifree_path );

	$emifree_manifest[ $emifree_key ] = array(
		'id'     => $emifree_id,
		'url'    => wp_get_attachment_url( $emifree_id ),
		'alt'    => $emifree_alt,
		'width'  => $emifree_size ? $emifree_size[0] : 0,
		'height' => $emifree_size ? $emifree_size[1] : 0,
		'mime'   => get_post_mime_type( $emifree_id ),
	);
}

// Merge into the shared media manifest, so the landing builder and the
// product builder read one file.
$emifree_manifest_path = dirname( __DIR__ ) . '/pipeline/src/media-manifest.json';
$emifree_existing_manifest = json_decode( (string) file_get_contents( $emifree_manifest_path ), true );
if ( ! is_array( $emifree_existing_manifest ) ) {
	$emifree_existing_manifest = array( 'media' => array() );
}
foreach ( $emifree_manifest as $emifree_key => $emifree_entry ) {
	$emifree_existing_manifest['media'][ $emifree_key ] = $emifree_entry;
}
$emifree_existing_manifest['generated'] = gmdate( 'c' );
file_put_contents(
	$emifree_manifest_path,
	wp_json_encode( $emifree_existing_manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE )
);

echo "\nmanifest -> {$emifree_manifest_path}\n";
echo 'entries : ' . count( $emifree_manifest ) . "\n";
