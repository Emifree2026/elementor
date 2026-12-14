<?php
/**
 * List the media-library attachments the Elementor product documents point at,
 * so they can be compared against the files the PHP templates use.
 *
 *   php probe-attachments.php [first-id] [last-id]
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$first = isset( $argv[1] ) ? (int) $argv[1] : 180;
$last  = isset( $argv[2] ) ? (int) $argv[2] : 215;

$base = wp_upload_dir()['baseurl'];

for ( $id = $first; $id <= $last; $id++ ) {
	$att = get_post( $id );
	if ( ! $att || 'attachment' !== $att->post_type ) {
		printf( "%3d  --\n", $id );
		continue;
	}
	$file = get_attached_file( $id );
	$url  = wp_get_attachment_url( $id );
	$name = $file ? basename( $file ) : '(no file)';
	$rel  = $url ? str_replace( $base, '', $url ) : '(no url)';
	$size = @getimagesize( $file );

	printf(
		"%3d  %-34s  %-46s  %s\n",
		$id,
		$name,
		$rel,
		$size ? $size[0] . 'x' . $size[1] : ''
	);
}
