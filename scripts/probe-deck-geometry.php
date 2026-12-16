<?php
/**
 * Compare the Technology section across the landing documents.
 *
 *   php probe-deck-geometry.php [post_id ...]
 *
 * For each document it reports:
 *   - the live `_elementor_data`, and whether it carries the CURRENT deck
 *     geometry (the 820px card measure) or the previous one (a 320px image
 *     frame);
 *   - the generated `local-<id>-frontend-desktop.css`, and whether it carries
 *     the same geometry — a document can hold the new tree while the
 *     stylesheet on disk is still the old one;
 *   - whether the element cache is present.
 *
 * The atomic store keeps a size as `{ size: 820, unit: "px" }`, so the
 * literal text "820px" never appears in the JSON. The values are flattened
 * back to CSS units first, or every element looks unchanged.
 *
 * WHY IT EXISTS
 * -------------
 * `elementor-publish-document` promotes the staged autosave with
 * `Revisions_Manager::restore_revision()` and DISCARDS its return value, so
 * a failed promote still answers "success". On 2026-12-16 the German
 * document (post 135) reported a successful Technology apply while its live
 * tree kept the previous geometry. This probe is the read-only check that
 * tells the two states apart.
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

/**
 * Flatten an atomic style value back into CSS-ish text.
 *
 * @param mixed $value The value.
 * @return string
 */
function emifree_flatten( $value ) {
	if ( is_string( $value ) ) {
		return $value;
	}
	if ( is_numeric( $value ) ) {
		return (string) $value;
	}
	if ( ! is_array( $value ) ) {
		return '';
	}
	if ( isset( $value['size'] ) && isset( $value['unit'] ) && count( $value ) <= 3 ) {
		return $value['size'] . $value['unit'];
	}
	if ( array_key_exists( '$$type', $value ) && array_key_exists( 'value', $value ) ) {
		return emifree_flatten( $value['value'] );
	}
	$out = array();
	foreach ( $value as $k => $v ) {
		$out[] = $k . ':' . emifree_flatten( $v );
	}
	return implode( ';', $out );
}

/**
 * The flattened styles of a document's live tree.
 *
 * @param int $post_id The document.
 * @return string
 */
function emifree_live_styles( $post_id ) {
	$raw = get_post_meta( $post_id, '_elementor_data', true );
	if ( ! $raw ) {
		return '';
	}
	return emifree_flatten( json_decode( $raw, true ) );
}

$emifree_ids = array_slice( $argv, 1 );
if ( ! $emifree_ids ) {
	$emifree_ids = array( 72, 135 );
}

$emifree_css_dir = trailingslashit( wp_upload_dir()['basedir'] ) . 'elementor/css/';

foreach ( $emifree_ids as $emifree_id ) {
	$emifree_id = (int) $emifree_id;
	$emifree_post = get_post( $emifree_id );

	if ( ! $emifree_post ) {
		printf( "post %d: MISSING\n", $emifree_id );
		continue;
	}

	$emifree_styles = emifree_live_styles( $emifree_id );
	$emifree_has_new = ( false !== strpos( $emifree_styles, 'max-width:820px' ) );
	$emifree_has_old = ( false !== strpos( $emifree_styles, 'width:320px' ) );

	printf(
		"post %-4d %-28s live:%-9s old-320:%-4s",
		$emifree_id,
		get_the_title( $emifree_id ),
		$emifree_has_new ? 'NEW(820)' : ( $emifree_has_old ? 'OLD(320)' : 'neither' ),
		$emifree_has_old ? 'yes' : 'no'
	);

	$emifree_file = $emifree_css_dir . 'local-' . $emifree_id . '-frontend-desktop.css';
	if ( file_exists( $emifree_file ) ) {
		$emifree_css = file_get_contents( $emifree_file );
		printf(
			"  css:%-9s (%s, %d bytes)",
			( false !== strpos( $emifree_css, '820px' ) ) ? 'NEW(820)' : ( false !== strpos( $emifree_css, '320px' ) ? 'OLD(320)' : 'neither' ),
			gmdate( 'Y-m-d H:i', filemtime( $emifree_file ) ),
			strlen( $emifree_css )
		);
	} else {
		printf( '  css:MISSING' );
	}

	printf(
		"  cache:%s\n",
		get_post_meta( $emifree_id, '_elementor_element_cache', true ) ? 'present' : 'absent'
	);
}
