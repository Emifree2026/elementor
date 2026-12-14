<?php
/**
 * Dump the visible text and the _cssid anchors of a product document.
 *
 *   php -c tools/php-guard.ini scripts/dump-product-text.php 48 49
 *
 * Used to write honest expectations for scripts/probe-product-render.php:
 * every string a product document actually contains, and the anchors it
 * actually exposes.
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_ids = array_slice( $argv, 1 );
if ( ! $emifree_ids ) {
	fwrite( STDERR, "usage: php dump-product-text.php <post_id ...>\n" );
	exit( 1 );
}

$emifree_walk = function ( $nodes ) use ( &$emifree_walk ) {
	foreach ( (array) $nodes as $node ) {
		$type = $node['widgetType'] ?? ( $node['elType'] ?? '?' );
		$cssid = $node['settings']['_cssid']['value'] ?? '';
		$title = $node['editor_settings']['title'] ?? '';

		$text = '';
		foreach ( (array) ( $node['settings']['title']['value'] ?? $node['settings']['text']['value'] ?? $node['settings']['paragraph']['value'] ?? '' ) as $line ) {
			$text .= ( is_array( $line ) ? '' : (string) $line ) . ' ';
		}
		if ( '' !== $text ) {
			$text = trim( preg_replace( '/\s+/u', ' ', $text ) );
		}

		printf(
			"  %-14s %-18s %-34s %s\n",
			$type,
			$cssid ?: '-',
			$title ?: '-',
			$text ? mb_substr( $text, 0, 90 ) : ''
		);

		if ( ! empty( $node['elements'] ) ) {
			$emifree_walk( $node['elements'] );
		}
	}
};

foreach ( $emifree_ids as $emifree_id ) {
	$pid = (int) $emifree_id;
	printf( "\n=== post %d — %s\n", $pid, get_the_title( $pid ) );
	$raw = get_post_meta( $pid, '_elementor_data', true );
	$doc = json_decode( $raw, true );
	if ( ! is_array( $doc ) ) {
		echo "  (no _elementor_data)\n";
		continue;
	}
	$emifree_walk( $doc );
}
