<?php
/**
 * Verify the German twin of the landing page.
 *
 * Compares the EN document (post 72) with the DE twin (post 135):
 *   - same element tree (ids, titles, widget types) — i.e. the copy is
 *     structurally identical, only the copy changed;
 *   - every text value in the DE document;
 *   - any value that is still byte-identical to EN (candidates for a
 *     missed translation).
 *
 *   php verify-de-twin.php [en_post] [de_post]
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_en = (int) ( $argv[1] ?? 72 );
$emifree_de = (int) ( $argv[2] ?? 135 );

/**
 * Flatten a document to: id => [ title, elType, widgetType, texts[] ].
 */
$emifree_flatten = function ( $nodes, &$out ) use ( &$emifree_flatten ) {
	foreach ( (array) $nodes as $emifree_node ) {
		$emifree_id  = $emifree_node['id'] ?? '';
		$emifree_txt = array();

		foreach ( (array) ( $emifree_node['settings'] ?? array() ) as $emifree_k => $emifree_v ) {
			if ( ! is_array( $emifree_v ) ) {
				continue;
			}
			$emifree_type = $emifree_v['$$type'] ?? '';
			if ( ( 'escaped-html' === $emifree_type || 'string' === $emifree_type ) && is_string( $emifree_v['value'] ?? null ) ) {
				$emifree_txt[] = $emifree_k . ': ' . $emifree_v['value'];
			} elseif ( 'link' === $emifree_type ) {
				$emifree_txt[] = $emifree_k . ' -> ' . ( $emifree_v['value']['destination']['value'] ?? '' );
			}
		}

		$out[ $emifree_id ] = array(
			'title'      => $emifree_node['editor_settings']['title'] ?? $emifree_id,
			'elType'     => $emifree_node['elType'] ?? '',
			'widgetType' => $emifree_node['widgetType'] ?? '',
			'texts'      => $emifree_txt,
			'styles'     => array_keys( (array) ( $emifree_node['styles'] ?? array() ) ),
		);

		if ( ! empty( $emifree_node['elements'] ) ) {
			$emifree_flatten( $emifree_node['elements'], $out );
		}
	}
};

$emifree_doc_en = json_decode( get_post_meta( $emifree_en, '_elementor_data', true ), true );
$emifree_doc_de = json_decode( get_post_meta( $emifree_de, '_elementor_data', true ), true );

$emifree_flat_en = array();
$emifree_flat_de = array();
$emifree_flatten( $emifree_doc_en, $emifree_flat_en );
$emifree_flatten( $emifree_doc_de, $emifree_flat_de );

printf( "EN %s: %d elements\n", $emifree_en, count( $emifree_flat_en ) );
printf( "DE %s: %d elements\n\n", $emifree_de, count( $emifree_flat_de ) );

/* 1. Tree parity. */
$emifree_only_en = array_diff_key( $emifree_flat_en, $emifree_flat_de );
$emifree_only_de = array_diff_key( $emifree_flat_de, $emifree_flat_en );
printf( "Only in EN: %d   Only in DE: %d\n", count( $emifree_only_en ), count( $emifree_only_de ) );

$emifree_struct_diff = 0;
foreach ( $emifree_flat_en as $emifree_id => $emifree_meta ) {
	if ( ! isset( $emifree_flat_de[ $emifree_id ] ) ) {
		continue;
	}
	$emifree_a = array( $emifree_meta['title'], $emifree_meta['elType'], $emifree_meta['widgetType'], $emifree_meta['styles'] );
	$emifree_b = array( $emifree_flat_de[ $emifree_id ]['title'], $emifree_flat_de[ $emifree_id ]['elType'], $emifree_flat_de[ $emifree_id ]['widgetType'], $emifree_flat_de[ $emifree_id ]['styles'] );
	if ( $emifree_a !== $emifree_b ) {
		$emifree_struct_diff++;
		printf( "  STRUCT DIFF %s (%s): EN=%s | DE=%s\n", $emifree_id, $emifree_meta['title'], wp_json_encode( $emifree_a ), wp_json_encode( $emifree_b ) );
	}
}
printf( "Structural diffs: %d\n\n", $emifree_struct_diff );

/* 2. Values still identical to EN (candidate missed translations). */
$emifree_en_values = array();
foreach ( $emifree_flat_en as $emifree_meta ) {
	foreach ( $emifree_meta['texts'] as $emifree_t ) {
		$emifree_en_values[ $emifree_t ] = true;
	}
}

echo "--- DE values identical to EN (review) ---\n";
$emifree_same = 0;
foreach ( $emifree_flat_de as $emifree_id => $emifree_meta ) {
	foreach ( $emifree_meta['texts'] as $emifree_t ) {
		if ( isset( $emifree_en_values[ $emifree_t ] ) ) {
			$emifree_same++;
			printf( "  %-8s %-46s %s\n", $emifree_id, $emifree_meta['title'], $emifree_t );
		}
	}
}
printf( "  (%d identical)\n\n", $emifree_same );

/* 3. Full DE text inventory. */
echo "--- DE text inventory ---\n";
foreach ( $emifree_flat_de as $emifree_id => $emifree_meta ) {
	foreach ( $emifree_meta['texts'] as $emifree_t ) {
		printf( "  %-46s %s\n", $emifree_meta['title'], $emifree_t );
	}
}

/* 4. Twin meta. */
echo "\n--- twin meta ---\n";
foreach ( array( $emifree_en, $emifree_de ) as $emifree_id ) {
	printf(
		"  post %d | lang=%s | translation_of=%s | status=%s | title=%s\n",
		$emifree_id,
		get_post_meta( $emifree_id, 'emifree_language', true ),
		get_post_meta( $emifree_id, 'emifree_translation_of', true ),
		get_post( $emifree_id )->post_status,
		get_the_title( $emifree_id )
	);
}
