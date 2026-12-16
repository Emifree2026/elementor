<?php
/**
 * Report what the Technology section of a landing document actually holds.
 *
 *   php probe-tech-state.php <post_id>
 *
 * Prints, for the section element and its descendants:
 *   - the element id
 *   - the editor title
 *   - whether the element's style carries the NEW deck geometry (820px row
 *     width, 360px image)
 *
 * The question it answers: does the LIVE `_elementor_data` hold the new
 * build, or did the publish not land?
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_post_id = isset( $argv[1] ) ? (int) $argv[1] : 72;

$emifree_raw = get_post_meta( $emifree_post_id, '_elementor_data', true );
if ( ! $emifree_raw ) {
	fwrite( STDERR, "post {$emifree_post_id}: no _elementor_data\n" );
	exit( 1 );
}

$emifree_tree = json_decode( $emifree_raw, true );
if ( ! is_array( $emifree_tree ) ) {
	fwrite( STDERR, "post {$emifree_post_id}: _elementor_data is not JSON\n" );
	exit( 1 );
}

/**
 * The editor title of an element.
 *
 * @param array $el The element.
 * @return string
 */
function emifree_editor_title( $el ) {
	return (string) ( $el['editor_settings']['title'] ?? '' );
}

/**
 * Flatten the atomic style props into readable CSS-ish text.
 *
 * The atomic store keeps a size as `{ size: 820, unit: "px" }`, so the
 * literal string "820px" never appears in the JSON — a substring search for
 * it finds nothing and every element looks unchanged. This renders the
 * typed values back out as "820px" so the search works.
 *
 * @param mixed $value A style value.
 * @return string
 */
function emifree_flatten_style( $value ) {
	if ( is_string( $value ) ) {
		return $value;
	}
	if ( is_numeric( $value ) ) {
		return (string) $value;
	}
	if ( ! is_array( $value ) ) {
		return '';
	}
	// A size: { size: N, unit: "px" }.
	if ( isset( $value['size'] ) && isset( $value['unit'] ) && count( $value ) <= 3 ) {
		return $value['size'] . $value['unit'];
	}
	// A typed envelope: { $$type: ..., value: ... }.
	if ( array_key_exists( '$$type', $value ) && array_key_exists( 'value', $value ) ) {
		return emifree_flatten_style( $value['value'] );
	}
	$out = array();
	foreach ( $value as $k => $v ) {
		$out[] = $k . ':' . emifree_flatten_style( $v );
	}
	return implode( ';', $out );
}

/**
 * The style string of an element, however it is stored.
 *
 * @param array $el The element.
 * @return string
 */
function emifree_style_of( $el ) {
	$out = '';
	if ( isset( $el['style'] ) && is_string( $el['style'] ) ) {
		$out .= $el['style'] . "\n";
	}
	if ( isset( $el['styles'] ) && is_array( $el['styles'] ) ) {
		foreach ( $el['styles'] as $k => $v ) {
			if ( is_string( $v ) ) {
				$out .= $v . "\n";
			} elseif ( is_array( $v ) ) {
				$out .= emifree_flatten_style( $v ) . "\n";
			}
		}
	}
	return $out;
}

printf( "post %d  (%s)\n", $emifree_post_id, get_the_title( $emifree_post_id ) );
printf( "  _elementor_data: %d bytes, %d top-level elements\n", strlen( $emifree_raw ), count( $emifree_tree ) );

$emifree_stack = $emifree_tree;
$emifree_found = 0;

while ( $emifree_stack ) {
	$emifree_el = array_shift( $emifree_stack );
	if ( ! is_array( $emifree_el ) ) {
		continue;
	}
	$emifree_id = $emifree_el['id'] ?? '?';
	$emifree_title = emifree_editor_title( $emifree_el );
	$emifree_style = emifree_style_of( $emifree_el );

	$emifree_is_tech = ( 'technology-section' === $emifree_title )
		|| ( false !== strpos( $emifree_style, 'technology-' ) )
		|| ( 0 === strpos( (string) $emifree_title, 'technology' ) );

	if ( $emifree_is_tech ) {
		$emifree_found++;
		printf(
			"  %-10s %-34s new-geometry:%s\n",
			$emifree_id,
			substr( $emifree_title, 0, 34 ),
			( false !== strpos( $emifree_style, '820px' ) )
				? 'YES'
				: ( false !== strpos( $emifree_style, '360px' ) ? 'partly(360)' : 'no' )
		);
	}

	foreach ( (array) ( $emifree_el['elements'] ?? [] ) as $emifree_child ) {
		$emifree_stack[] = $emifree_child;
	}
}

printf( "  %d technology-related elements\n", $emifree_found );

/* ---- the element cache ---------------------------------------------- */

$emifree_cache = get_post_meta( $emifree_post_id, '_elementor_element_cache', true );
printf( "  _elementor_element_cache: %s\n", $emifree_cache ? 'present (' . strlen( $emifree_cache ) . ' bytes)' : 'absent' );
printf( "  _elementor_css: %s\n", get_post_meta( $emifree_post_id, '_elementor_css', true ) ? 'present' : 'absent' );

/* ---- the generated stylesheet ---------------------------------------- */

$emifree_css_file = trailingslashit( wp_upload_dir()['basedir'] ) . 'elementor/css/local-' . $emifree_post_id . '-frontend-desktop.css';
if ( file_exists( $emifree_css_file ) ) {
	$emifree_body = file_get_contents( $emifree_css_file );
	printf(
		"  %s: %d bytes, mtime %s, new-geometry:%s\n",
		basename( $emifree_css_file ),
		strlen( $emifree_body ),
		gmdate( 'Y-m-d H:i:s', filemtime( $emifree_css_file ) ),
		( false !== strpos( $emifree_body, '820px' ) ) ? 'YES' : 'no'
	);
} else {
	printf( "  %s: MISSING\n", basename( $emifree_css_file ) );
}
