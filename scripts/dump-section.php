<?php
/**
 * Print one section subtree of a document: content, links and styles.
 *
 *   php -c tools/php-guard.ini scripts/dump-section.php 72 knowledge
 *   php -c tools/php-guard.ini scripts/dump-section.php 135 knowledge de
 *
 * The filter matches the editor title of a TOP-LEVEL element (case
 * insensitive); the whole subtree below it is printed. A second,
 * optional argument filters the printed copy to one language, which
 * is what the DE mirror needs (the German document holds both the
 * German strings and the shared English ones).
 *
 * Output per element: the tree path, the widget type, the CSS id, the
 * text content, the link destination and the stored style variants as
 * plain CSS. That is everything the blueprint needs to describe a
 * section that already exists.
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_pid   = (int) ( $argv[1] ?? 72 );
$emifree_match = strtolower( $argv[2] ?? '' );
$emifree_lang  = ( isset( $argv[3] ) && 'de' === $argv[3] ) ? 'de' : 'en';
$emifree_doc   = json_decode( get_post_meta( $emifree_pid, '_elementor_data', true ), true );

/** Flatten an atomic prop to a readable scalar. */
$emifree_flat = function ( $value ) {
	if ( ! is_array( $value ) ) {
		return is_scalar( $value ) ? (string) $value : '';
	}
	if ( isset( $value['$$type'] ) ) {
		$type = $value['$$type'];
		$raw  = $value['value'] ?? null;

		switch ( $type ) {
			case 'size':
				return ( $raw['size'] ?? '' ) . ( $raw['unit'] ?? '' );
			case 'dimensions':
				$parts = array();
				foreach ( (array) $raw as $key => $dim ) {
					$val  = is_array( $dim ) && isset( $dim['value'] ) ? $dim['value'] : array();
					$parts[] = $key . ':' . ( $val['size'] ?? '' ) . ( $val['unit'] ?? '' );
				}
				return implode( ' ', $parts );
			case 'color':
			case 'string':
			case 'number':
			case 'boolean':
			case 'url':
				return is_scalar( $raw ) ? (string) $raw : wp_json_encode( $raw );
			case 'background':
				$bg = array();
				if ( ! empty( $raw['color'] ) ) {
					$bg[] = 'color:' . ( $raw['color']['value'] ?? '' );
				}
				return implode( ' ', $bg );
			case 'box-shadow':
				$out = array();
				foreach ( (array) $raw as $shadow ) {
					$s = $shadow['value'] ?? array();
					$out[] = sprintf(
						'%s %s %s %s %s',
						$s['hOffset']['value']['size'] ?? '0',
						$s['vOffset']['value']['size'] ?? '0',
						$s['blur']['value']['size'] ?? '0',
						$s['spread']['value']['size'] ?? '0',
						$s['color']['value'] ?? ''
					);
				}
				return implode( ' , ', $out );
			case 'flex':
				return sprintf(
					'%s %s %s',
					$raw['flexGrow']['value'] ?? '',
					$raw['flexShrink']['value'] ?? '',
					$raw['flexBasis']['value']['size'] ?? ''
				);
			case 'link':
				return ( $raw['destination']['value'] ?? '' );
			default:
				return wp_json_encode( $raw );
		}
	}
	return '';
};

/** The visible text of an element, by widget type. */
$emifree_text = function ( $node ) {
	$settings = $node['settings'] ?? array();
	foreach ( array( 'title', 'paragraph', 'text', 'label' ) as $key ) {
		if ( isset( $settings[ $key ]['value'] ) && is_scalar( $settings[ $key ]['value'] ) ) {
			return (string) $settings[ $key ]['value'];
		}
	}
	return '';
};

$emifree_printed = false;

$emifree_walk = function ( $nodes, $depth, $path ) use ( &$emifree_walk, &$emifree_printed, $emifree_match, $emifree_flat, $emifree_text ) {
	foreach ( (array) $nodes as $node ) {
		$title = $node['editor_settings']['title'] ?? ( $node['id'] ?? '' );
		$type  = $node['widgetType'] ?? ( $node['elType'] ?? '?' );
		$css   = $node['settings']['_cssid']['value'] ?? '';

		if ( ! $emifree_printed ) {
			// Top level: only descend into the element that matches.
			if ( '' === $emifree_match || false !== stripos( $title, $emifree_match ) ) {
				$emifree_printed = true;
				printf( "=== %s · %s · %s%s\n\n", $title, $type, $css ? ( '#' . $css ) : '', PHP_EOL );
			} else {
				continue;
			}
		}

		$text = $emifree_text( $node );
		$link = '';
		foreach ( array( 'link', 'url' ) as $key ) {
			if ( isset( $node['settings'][ $key ] ) ) {
				$link = $emifree_flat( $node['settings'][ $key ] );
				if ( $link ) {
					break;
				}
			}
		}

		printf(
			"%s%s · %s%s%s\n",
			str_repeat( '  ', max( 0, $depth - 1 ) ),
			$title,
			$type,
			$css ? ( ' #' . $css ) : '',
			$text ? ( '  text: ' . $text ) : ''
		);
		if ( $link ) {
			printf( "%s  link: %s\n", str_repeat( '  ', max( 0, $depth - 1 ) ), $link );
		}

		foreach ( (array) ( $node['styles'] ?? array() ) as $style ) {
			foreach ( (array) ( $style['variants'] ?? array() ) as $variant ) {
				$meta = $variant['meta'] ?? array();
				$bp   = $meta['breakpoint'] ?? '?';
				$st   = $meta['state'] ?? '—';

				$props = array();
				foreach ( (array) ( $variant['props'] ?? array() ) as $prop => $val ) {
					$props[] = $prop . ': ' . $emifree_flat( $val );
				}

				$css_raw = '';
				if ( ! empty( $variant['custom_css']['raw'] ) ) {
					$css_raw = trim( base64_decode( $variant['custom_css']['raw'] ) );
				}

				if ( $props || $css_raw ) {
					printf(
						"%s  [%s/%s] %s%s\n",
						str_repeat( '  ', max( 0, $depth - 1 ) ),
						$bp,
						$st,
						implode( '; ', $props ),
						$css_raw ? ( '  || ' . $css_raw ) : ''
					);
				}
			}
		}

		if ( ! empty( $node['elements'] ) ) {
			$emifree_walk( $node['elements'], $depth + 1, $path . '/' . $title );
		}
	}
};

$emifree_walk( $emifree_doc, 1, '' );

if ( ! $emifree_printed ) {
	printf( "no top-level element matched '%s' in post %d\n", $emifree_match, $emifree_pid );
}
