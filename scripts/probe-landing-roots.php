<?php
/**
 * Compare the two landing documents' ROOT elements.
 *
 *   php scripts/probe-landing-roots.php
 *
 * READ-ONLY. Every landing section is a root container in the document, and
 * the section builders do NOT rebuild the roots — they replace the roots'
 * CHILDREN. So the root's own props (its `_cssid`, which is the DOM id the
 * nav's anchors and the theme's CSS rely on) are the one thing a rebuild
 * never touches.
 *
 * This probe prints each root's title, its DOM id and its props, for both
 * documents, so a root that drifted from its twin is visible.
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot( 'elementor' );

/**
 * Print a value as a flat, readable string.
 *
 * @param mixed $value The value.
 * @return string
 */
function emifree_flat( $value ) {
	if ( is_array( $value ) ) {
		$parts = array();
		foreach ( $value as $k => $v ) {
			$parts[] = $k . '=' . ( is_array( $v ) ? '{' . implode( ',', $v ) . '}' : (string) $v );
		}
		return implode( ' ', $parts );
	}
	return (string) $value;
}

foreach ( array(
	72  => 'EN',
	135 => 'DE',
) as $emifree_id => $emifree_lang ) {
	$emifree_raw = get_post_meta( $emifree_id, '_elementor_data', true );
	$emifree_data = json_decode( $emifree_raw, true );
	if ( ! is_array( $emifree_data ) ) {
		echo "post {$emifree_id} ({$emifree_lang}): NO DATA\n\n";
		continue;
	}

	echo "post {$emifree_id} ({$emifree_lang})\n";
	foreach ( $emifree_data as $emifree_el ) {
		if ( ! is_array( $emifree_el ) ) {
			continue;
		}
		$emifree_settings = isset( $emifree_el['settings'] ) && is_array( $emifree_el['settings'] ) ? $emifree_el['settings'] : array();
		$emifree_title = isset( $emifree_settings['title'] ) ? $emifree_settings['title'] : ( isset( $emifree_el['title'] ) ? $emifree_el['title'] : '?' );
		echo '  title=' . str_pad( (string) $emifree_title, 22 )
			. ' type=' . str_pad( (string) ( isset( $emifree_el['elType'] ) ? $emifree_el['elType'] : '?' ), 12 ) . "\n";
		foreach ( $emifree_settings as $emifree_k => $emifree_v ) {
			if ( in_array( $emifree_k, array( 'elements' ), true ) ) {
				continue;
			}
			echo '        ' . $emifree_k . ' => ' . emifree_flat( $emifree_v ) . "\n";
		}
	}
	echo "\n";
}
