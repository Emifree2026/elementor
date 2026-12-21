<?php
/**
 * Compare the Technology section across the landing documents.
 *
 *   php probe-deck-geometry.php [post_id ...]
 *
 * For each document it reports:
 *   - the live `_elementor_data`, and whether it carries the CURRENT
 *     geometry — the side-by-side cards, whose image panel is a 4:3 mat
 *     (`aspect-ratio:4/3`);
 *   - the generated `local-<id>-frontend-desktop.css`, and whether it
 *     carries the same geometry — a document can hold the new tree while
 *     the stylesheet on disk is still the old one;
 *   - whether the element cache is present.
 *
 * The older builds are recognised too, so a document that was never
 * re-written is visible rather than merely "neither":
 *
 *   deck  the overlapping 820px cards (2026-12-16)
 *   rows  the full-width rows with a 320px square image frame (2026-12-14)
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

/**
 * Which build a chunk of CSS carries.
 *
 * @param string $text The flattened CSS.
 * @return string
 */
function emifree_build_of( $text ) {
	// The side-by-side cards: the image panel is a 4:3 mat. The generated
	// CSS writes the ratio with spaces around the slash.
	if ( false !== strpos( $text, 'aspect-ratio' ) && false !== strpos( $text, '4 / 3' ) ) {
		return 'cards';
	}
	if ( false !== strpos( $text, 'max-width:820px' ) ) {
		return 'deck';
	}
	if ( false !== strpos( $text, 'width:320px' ) ) {
		return 'rows';
	}
	return 'unknown';
}

foreach ( $emifree_ids as $emifree_id ) {
	$emifree_id = (int) $emifree_id;
	$emifree_post = get_post( $emifree_id );

	if ( ! $emifree_post ) {
		printf( "post %d: MISSING\n", $emifree_id );
		continue;
	}

	$emifree_styles = emifree_live_styles( $emifree_id );

	printf(
		"post %-4d %-28s live:%-8s",
		$emifree_id,
		get_the_title( $emifree_id ),
		emifree_build_of( $emifree_styles )
	);

	$emifree_file = $emifree_css_dir . 'local-' . $emifree_id . '-frontend-desktop.css';
	if ( file_exists( $emifree_file ) ) {
		$emifree_css = file_get_contents( $emifree_file );
		printf(
			"  css:%-8s (%s, %d bytes)",
			emifree_build_of( $emifree_css ),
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
