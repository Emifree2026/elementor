<?php
/**
 * Build the German mirror of the main landing page.
 *
 * Reads the English Elementor document (post 72), copies it into the
 * German twin (post 135) and swaps every EN string / link for its
 * German counterpart using specs/de-landing-map.json.
 *
 * The copy is a plain document copy: post 72's styling is entirely
 * per-element ("local" classes stored inside each element), so the
 * twin is self-contained and editing the DE document can never
 * mutate the EN one.
 *
 *   php apply-de-landing-map.php            # apply
 *   php apply-de-landing-map.php --dry-run  # report only, no writes
 *
 * Writes:
 *   - _elementor_data / _elementor_edit_mode / _elementor_template_type /
 *     _elementor_page_settings on the target post
 *   - emifree_language + emifree_translation_of on BOTH posts (symmetric)
 *
 * The Elementor cache is flushed through the theme helper
 * emifree_flush_elementor_document_cache(), which uses Elementor's own
 * Document::save() API (it regenerates the per-post CSS and drops the
 * 24h element cache row) — no raw meta delete, no wp_cache_flush().
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_repo   = dirname( __DIR__ );
$emifree_map    = json_decode( file_get_contents( $emifree_repo . '/specs/de-landing-map.json' ), true );
$emifree_dry    = in_array( '--dry-run', $argv, true );
$emifree_source = (int) ( $emifree_map['source_post'] ?? 72 );
$emifree_target = (int) ( $emifree_map['target_post'] ?? 135 );

$emifree_strings = $emifree_map['strings'] ?? array();
$emifree_links   = $emifree_map['links'] ?? array();

if ( empty( $emifree_strings ) && empty( $emifree_links ) ) {
	fwrite( STDERR, "Map is empty — aborting.\n" );
	exit( 1 );
}

/* ------------------------------------------------------------------ */
/* Walk the document and apply the map.                                 */
/* ------------------------------------------------------------------ */

$emifree_used_strings = array();
$emifree_used_links   = array();
$emifree_hits         = array();

/**
 * Apply the map to every $$type value inside an arbitrary settings bag.
 *
 * Only two shapes are touched:
 *   - {"$$type":"escaped-html"|"string","value":"..."}  -> strings map
 *   - {"$$type":"link","value":{"destination":{...}}}   -> links map
 *
 * Everything else is copied through untouched.
 *
 * @param array  $bag     Settings bag (or a nested part of one).
 * @param string $path    Human-readable path, for the report.
 * @param string $context 'settings' or 'link' — where we currently are.
 */
$emifree_apply = function ( &$bag, $path, $context = 'settings' ) use ( &$emifree_apply, &$emifree_used_strings, &$emifree_used_links, &$emifree_hits, $emifree_strings, $emifree_links ) {
	foreach ( $bag as $emifree_key => &$emifree_value ) {
		if ( ! is_array( $emifree_value ) ) {
			continue;
		}

		$emifree_type = $emifree_value['$$type'] ?? '';

		if ( 'escaped-html' === $emifree_type || 'string' === $emifree_type ) {
			$emifree_text = $emifree_value['value'] ?? null;
			if ( is_string( $emifree_text ) && isset( $emifree_strings[ $emifree_text ] ) ) {
				$emifree_new = $emifree_strings[ $emifree_text ];
				$emifree_used_strings[ $emifree_text ] = true;
				$emifree_hits[] = sprintf( '  string  %s.%s', $path, $emifree_key );
				$emifree_value['value'] = $emifree_new;
			}
			continue;
		}

		if ( 'link' === $emifree_type ) {
			$emifree_dest = $emifree_value['value']['destination']['value'] ?? null;
			if ( is_string( $emifree_dest ) && isset( $emifree_links[ $emifree_dest ] ) ) {
				$emifree_new = $emifree_links[ $emifree_dest ];
				$emifree_used_links[ $emifree_dest ] = true;
				$emifree_hits[] = sprintf( '  link    %s.link -> %s', $path, $emifree_new );
				$emifree_value['value']['destination']['value'] = $emifree_new;
			}
			continue;
		}

		/* Plain nested array (e.g. a widget's `fields` list) — recurse. */
		$emifree_apply( $emifree_value, $path . '.' . $emifree_key, $context );
	}
};

/*
 * NOTE: $nodes and $emifree_node are both BY REFERENCE on purpose.
 * Iterating by value would hand $emifree_apply() a throwaway copy of
 * every node, and every translation would be silently discarded when
 * the iteration ended. scripts/verify-de-twin.php is what proves the
 * writes landed.
 */
$emifree_walk = function ( &$nodes ) use ( &$emifree_walk, &$emifree_apply ) {
	foreach ( $nodes as &$emifree_node ) {
		$emifree_id    = $emifree_node['id'] ?? '';
		$emifree_title = $emifree_node['editor_settings']['title'] ?? $emifree_id;
		$emifree_path  = '/' . $emifree_title;

		if ( ! empty( $emifree_node['settings'] ) && is_array( $emifree_node['settings'] ) ) {
			$emifree_apply( $emifree_node['settings'], $emifree_path );
		}
		if ( ! empty( $emifree_node['elements'] ) ) {
			$emifree_walk( $emifree_node['elements'] );
		}
	}
	unset( $emifree_node );
};

$emifree_doc = json_decode( get_post_meta( $emifree_source, '_elementor_data', true ), true );
if ( empty( $emifree_doc ) ) {
	fwrite( STDERR, "Source document $emifree_source has no _elementor_data — aborting.\n" );
	exit( 1 );
}

$emifree_walk( $emifree_doc );

/* Sanity check: re-read the tree and confirm the map actually landed.
 * Entries whose EN and German text are identical (e.g. "Name", the
 * phone number) are expected to survive the swap, so they don't count. */
$emifree_check = 0;
$emifree_verify = function ( $nodes ) use ( &$emifree_verify, &$emifree_check, $emifree_strings ) {
	foreach ( (array) $nodes as $emifree_node ) {
		foreach ( (array) ( $emifree_node['settings'] ?? array() ) as $emifree_v ) {
			if ( is_array( $emifree_v ) && in_array( $emifree_v['$$type'] ?? '', array( 'escaped-html', 'string' ), true ) ) {
				$emifree_text = $emifree_v['value'] ?? '';
				if ( isset( $emifree_strings[ $emifree_text ] ) && $emifree_strings[ $emifree_text ] !== $emifree_text ) {
					$emifree_check++;
				}
			}
		}
		if ( ! empty( $emifree_node['elements'] ) ) {
			$emifree_verify( $emifree_node['elements'] );
		}
	}
};
$emifree_verify( $emifree_doc );
if ( $emifree_check > 0 ) {
	fwrite( STDERR, "FATAL: $emifree_check EN strings are still in the tree — the walk did not write back. Aborting before the DB write.\n" );
	exit( 1 );
}
printf( "Post-walk verification: %d untranslated strings left in the tree (expected 0).\n\n", $emifree_check );

/* ------------------------------------------------------------------ */
/* Report                                                               */
/* ------------------------------------------------------------------ */

printf( "Source document : %d (%s)\n", $emifree_source, get_the_title( $emifree_source ) );
printf( "Target document : %d (%s)\n", $emifree_target, get_the_title( $emifree_target ) );
printf( "Map entries     : %d strings, %d links\n", count( $emifree_strings ), count( $emifree_links ) );
printf( "Applied         : %d strings, %d links\n\n", count( $emifree_used_strings ), count( $emifree_used_links ) );

$emifree_missing_strings = array_diff_key( $emifree_strings, $emifree_used_strings );
$emifree_missing_links   = array_diff_key( $emifree_links, $emifree_used_links );

if ( $emifree_missing_strings ) {
	echo "NOT APPLIED (string):\n";
	foreach ( $emifree_missing_strings as $emifree_k => $emifree_v ) {
		printf( "  %s\n", wp_json_encode( $emifree_k ) );
	}
	echo "\n";
}
if ( $emifree_missing_links ) {
	echo "NOT APPLIED (link):\n";
	foreach ( $emifree_missing_links as $emifree_k => $emifree_v ) {
		printf( "  %s\n", wp_json_encode( $emifree_k ) );
	}
	echo "\n";
}

if ( ! $emifree_dry ) {
	/* Write the twin document. */
	$emifree_json = wp_json_encode( $emifree_doc );
	update_post_meta( $emifree_target, '_elementor_data', wp_slash( $emifree_json ) );
	update_post_meta( $emifree_target, '_elementor_edit_mode', 'builder' );

	$emifree_template_type = get_post_meta( $emifree_source, '_elementor_template_type', true );
	if ( $emifree_template_type ) {
		update_post_meta( $emifree_target, '_elementor_template_type', $emifree_template_type );
	}
	$emifree_page_settings = get_post_meta( $emifree_source, '_elementor_page_settings', true );
	if ( $emifree_page_settings ) {
		update_post_meta( $emifree_target, '_elementor_page_settings', wp_slash( $emifree_page_settings ) );
	}

	/* Symmetric twin pointers. */
	update_post_meta( $emifree_source, 'emifree_language', 'en' );
	update_post_meta( $emifree_source, 'emifree_translation_of', $emifree_target );
	update_post_meta( $emifree_target, 'emifree_language', 'de' );
	update_post_meta( $emifree_target, 'emifree_translation_of', $emifree_source );

	/* Human-readable title for the twin. */
	$emifree_target_title = $emifree_map['target_title'] ?? '';
	if ( $emifree_target_title && get_the_title( $emifree_target ) !== $emifree_target_title ) {
		wp_update_post(
			array(
				'ID'         => $emifree_target,
				'post_title' => $emifree_target_title,
			)
		);
		echo "Retitled post $emifree_target -> $emifree_target_title\n";
	}

	/* Regenerate the per-post CSS + drop the 24h element cache. */
	if ( function_exists( 'emifree_flush_elementor_document_cache' ) ) {
		emifree_flush_elementor_document_cache( $emifree_target );
		echo "Elementor cache flushed for $emifree_target (via theme helper).\n";
	} else {
		echo "WARNING: emifree_flush_elementor_document_cache() not available — flush manually.\n";
	}

	echo "WROTE document $emifree_target.\n";
} else {
	echo "DRY RUN — nothing written.\n";
}
