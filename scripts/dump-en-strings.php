<?php
/**
 * Dump every user-visible text string + link from an Elementor document.
 *
 *   php dump-en-strings.php 72 [filter]
 */
require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_pid   = isset( $argv[1] ) ? (int) $argv[1] : 72;
$emifree_filter = strtolower( $argv[2] ?? '' );
$emifree_doc   = json_decode( get_post_meta( $emifree_pid, '_elementor_data', true ), true );

/* Keys whose value is display copy (as opposed to config). */
$emifree_text_keys = array(
	'title', 'paragraph', 'text', 'label', 'placeholder', 'description',
	'caption', 'content', 'alt', 'editor', 'value',
);

$emifree_out = array();

$emifree_walk = function ( $nodes, $path ) use ( &$emifree_walk, &$emifree_out, $emifree_text_keys ) {
	foreach ( (array) $nodes as $emifree_node ) {
		$emifree_id    = $emifree_node['id'] ?? '';
		$emifree_title = $emifree_node['editor_settings']['title'] ?? $emifree_id;
		$emifree_here  = $path . '/' . $emifree_title;

		foreach ( (array) ( $emifree_node['settings'] ?? array() ) as $emifree_key => $emifree_val ) {
			$emifree_text = null;
			$emifree_type = $emifree_val['$$type'] ?? ( is_string( $emifree_val ) ? 'raw' : '' );

			if ( 'escaped-html' === $emifree_type || 'string' === $emifree_type ) {
				$emifree_text = $emifree_val['value'] ?? null;
			} elseif ( 'link' === $emifree_type ) {
				$emifree_text = '[LINK] ' . ( $emifree_val['value']['destination']['value'] ?? '' );
			}

			if ( null === $emifree_text || '' === trim( (string) $emifree_text ) ) {
				continue;
			}
			if ( 'string' === $emifree_type && ! in_array( $emifree_key, $emifree_text_keys, true ) ) {
				continue;
			}
			if ( ! in_array( $emifree_key, array_merge( $emifree_text_keys, array( 'link' ) ), true ) && 'link' !== $emifree_type ) {
				continue;
			}

			$emifree_out[] = array(
				'path' => $emifree_here,
				'id'   => $emifree_id,
				'key'  => $emifree_key,
				'type' => $emifree_type,
				'text' => $emifree_text,
			);
		}

		if ( ! empty( $emifree_node['elements'] ) ) {
			$emifree_walk( $emifree_node['elements'], $emifree_here );
		}
	}
};

$emifree_walk( $emifree_doc, '' );
echo wp_json_encode( $emifree_out, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES );
