<?php
/**
 * Compare an EN product document with its DE twin, structurally.
 *
 *   php -c tools/php-guard.ini scripts/probe-product-parity.php 44 45
 *
 * The EN and DE product documents are built from the same source tree
 * (pipeline/src/product-sections.mjs), so they must have the SAME
 * element tree — same element ids, same titles, same widget types —
 * and differ only in the text and in the link destinations.
 *
 * This probe reports:
 *   - the element count of each document
 *   - the elements that exist in one document but not the other
 *   - the elements whose widget type differs
 *   - the anchors (_cssid) that exist in one document but not the other
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_en = (int) ( $argv[1] ?? 44 );
$emifree_de = (int) ( $argv[2] ?? 45 );

/**
 * Flatten a document to title => widget type, and collect its _cssid anchors.
 */
$emifree_flatten = function ( &$nodes, &$emifree_out, &$emifree_anchors ) use ( &$emifree_flatten ) {
	foreach ( (array) $nodes as $emifree_node ) {
		$emifree_title = $emifree_node['editor_settings']['title'] ?? ( $emifree_node['id'] ?? '?' );
		$emifree_type  = $emifree_node['widgetType'] ?? ( $emifree_node['elType'] ?? '?' );
		$emifree_out[ $emifree_title ] = $emifree_type;

		$emifree_cssid = $emifree_node['settings']['_cssid']['value'] ?? '';
		if ( $emifree_cssid ) {
			$emifree_anchors[ $emifree_cssid ] = true;
		}

		if ( ! empty( $emifree_node['elements'] ) ) {
			$emifree_flatten( $emifree_node['elements'], $emifree_out, $emifree_anchors );
		}
	}
};

$emifree_read = function ( $pid ) use ( $emifree_flatten ) {
	$emifree_raw = get_post_meta( $pid, '_elementor_data', true );
	$emifree_doc = json_decode( $emifree_raw, true );
	$emifree_out = array();
	$emifree_anchors = array();
	if ( is_array( $emifree_doc ) ) {
		$emifree_flatten( $emifree_doc, $emifree_out, $emifree_anchors );
	}
	return array( $emifree_doc, $emifree_out, $emifree_anchors );
};

list( $emifree_en_doc, $emifree_en_map, $emifree_en_anchors ) = $emifree_read( $emifree_en );
list( $emifree_de_doc, $emifree_de_map, $emifree_de_anchors ) = $emifree_read( $emifree_de );

printf( "EN post %d (%s) — %d elements, %d anchors\n", $emifree_en, get_the_title( $emifree_en ), count( $emifree_en_map ), count( $emifree_en_anchors ) );
printf( "DE post %d (%s) — %d elements, %d anchors\n\n", $emifree_de, get_the_title( $emifree_de ), count( $emifree_de_map ), count( $emifree_de_anchors ) );

$emifree_fail = 0;

if ( count( $emifree_en_map ) !== count( $emifree_de_map ) ) {
	printf( "FAIL: element count differs (%d vs %d).\n", count( $emifree_en_map ), count( $emifree_de_map ) );
	$emifree_fail++;
} else {
	printf( "ok: same element count (%d).\n", count( $emifree_en_map ) );
}

$emifree_only_en = array_diff_key( $emifree_en_map, $emifree_de_map );
$emifree_only_de = array_diff_key( $emifree_de_map, $emifree_en_map );

if ( $emifree_only_en ) {
	echo "FAIL: only in EN:\n";
	foreach ( $emifree_only_en as $emifree_t => $emifree_type ) {
		printf( "   %s (%s)\n", $emifree_t, $emifree_type );
	}
	$emifree_fail++;
}
if ( $emifree_only_de ) {
	echo "FAIL: only in DE:\n";
	foreach ( $emifree_only_de as $emifree_t => $emifree_type ) {
		printf( "   %s (%s)\n", $emifree_t, $emifree_type );
	}
	$emifree_fail++;
}
if ( ! $emifree_only_en && ! $emifree_only_de ) {
	echo "ok: no element exists in one document only.\n";
}

$emifree_type_diff = array();
foreach ( $emifree_en_map as $emifree_t => $emifree_type ) {
	if ( isset( $emifree_de_map[ $emifree_t ] ) && $emifree_de_map[ $emifree_t ] !== $emifree_type ) {
		$emifree_type_diff[ $emifree_t ] = array( $emifree_type, $emifree_de_map[ $emifree_t ] );
	}
}
if ( $emifree_type_diff ) {
	echo "FAIL: widget type differs:\n";
	foreach ( $emifree_type_diff as $emifree_t => $emifree_pair ) {
		printf( "   %s — EN %s vs DE %s\n", $emifree_t, $emifree_pair[0], $emifree_pair[1] );
	}
	$emifree_fail++;
} else {
	echo "ok: every shared element has the same widget type.\n";
}

$emifree_anchor_diff = array_diff_key( $emifree_en_anchors, $emifree_de_anchors );
$emifree_anchor_diff2 = array_diff_key( $emifree_de_anchors, $emifree_en_anchors );
if ( $emifree_anchor_diff || $emifree_anchor_diff2 ) {
	echo "FAIL: anchors differ:\n";
	foreach ( $emifree_anchor_diff as $emifree_a => $emifree_x ) {
		printf( "   only in EN: %s\n", $emifree_a );
	}
	foreach ( $emifree_anchor_diff2 as $emifree_a => $emifree_x ) {
		printf( "   only in DE: %s\n", $emifree_a );
	}
	$emifree_fail++;
} else {
	echo "ok: the same anchors.\n";
}

printf( "\nRESULT: %s (%d problem(s))\n", $emifree_fail ? 'FAIL' : 'PASS', $emifree_fail );
exit( $emifree_fail ? 1 : 0 );
