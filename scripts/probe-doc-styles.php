<?php
/**
 * Compact dump of every element's stored style in a document.
 *
 * One line per element: id · title · elType · depth
 * then one line per variant:   [bp/state] prop: value; prop: value
 *
 *   php probe-doc-styles.php 72
 *   php probe-doc-styles.php 72 hero
 *
 * The filter matches the element id OR the editor title (case-insensitive substring).
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_post_id   = isset( $argv[1] ) ? (int) $argv[1] : 72;
$emifree_filter    = strtolower( $argv[2] ?? '' );
$emifree_doc       = json_decode( get_post_meta( $emifree_post_id, '_elementor_data', true ), true );

/* Flatten an atomic prop value to a readable scalar. */
$emifree_flat = function ( $value ) {
	if ( ! is_array( $value ) ) {
		return (string) $value;
	}
	if ( isset( $value['$$type'] ) ) {
		$emifree_type = $value['$$type'];
		$emifree_raw  = $value['value'] ?? null;

		switch ( $emifree_type ) {
			case 'size':
				return ( isset( $emifree_raw['size'] ) && '' !== $emifree_raw['size'] ? $emifree_raw['size'] : '' ) .
					( $emifree_raw['unit'] ?? '' );
			case 'dimensions':
				$emifree_parts = array();
				foreach ( (array) $emifree_raw as $emifree_key => $emifree_dim ) {
					$emifree_val  = is_array( $emifree_dim ) && isset( $emifree_dim['value'] ) ? $emifree_dim['value'] : array();
					$emifree_parts[] = $emifree_key . ':' .
						( isset( $emifree_val['size'] ) ? $emifree_val['size'] : '' ) .
						( isset( $emifree_val['unit'] ) ? $emifree_val['unit'] : '' );
				}
				return implode( ' ', $emifree_parts );
			case 'color':
			case 'string':
			case 'number':
			case 'boolean':
			case 'url':
				return is_scalar( $emifree_raw ) ? (string) $emifree_raw : wp_json_encode( $emifree_raw );
			case 'background':
				$emifree_bg = array();
				if ( ! empty( $emifree_raw['color'] ) ) {
					$emifree_bg[] = 'color:' . ( $emifree_raw['color']['value'] ?? '' );
				}
				if ( ! empty( $emifree_raw['background-overlay']['value'] ) ) {
					foreach ( $emifree_raw['background-overlay']['value'] as $emifree_overlay ) {
						$emifree_ov  = $emifree_overlay['value'] ?? array();
						$emifree_type = is_array( $emifree_ov['type'] ?? null ) ? ( $emifree_ov['type']['value'] ?? '' ) : ( $emifree_ov['type'] ?? '' );
						$emifree_bg[] = 'overlay:' . $emifree_type .
							( isset( $emifree_ov['angle'] ) ? '(' . $emifree_ov['angle'] . 'deg)' : '' );
					}
				}
				return implode( ' ', $emifree_bg );
			case 'box-shadow':
				$emifree_shadows = array();
				foreach ( (array) $emifree_raw as $emifree_shadow ) {
					$emifree_s = $emifree_shadow['value'] ?? array();
					$emifree_shadows[] = sprintf(
						'%s/%s/%s/%s %s',
						$emifree_s['hOffset']['value']['size'] ?? '0',
						$emifree_s['vOffset']['value']['size'] ?? '0',
						$emifree_s['blur']['value']['size'] ?? '0',
						$emifree_s['spread']['value']['size'] ?? '0',
						$emifree_s['color']['value'] ?? ''
					);
				}
				return implode( ' , ', $emifree_shadows );
			case 'flex':
				return sprintf(
					'%s %s %s',
					$emifree_raw['flexGrow']['value'] ?? '',
					$emifree_raw['flexShrink']['value'] ?? '',
					isset( $emifree_raw['flexBasis']['value']['size'] ) ? $emifree_raw['flexBasis']['value']['size'] : ''
				);
			case 'transition':
				$emifree_trans = array();
				foreach ( (array) $emifree_raw as $emifree_t ) {
					$emifree_tv = $emifree_t['value'] ?? array();
					$emifree_trans[] = ( $emifree_tv['selection']['value']['key'] ?? '' ) . ' ' .
						( $emifree_tv['size']['value']['size'] ?? '' ) . ( $emifree_tv['size']['value']['unit'] ?? '' );
				}
				return implode( ',', $emifree_trans );
			case 'link':
				return ( $emifree_raw['destination']['value'] ?? '' ) . ' target=' .
					( ! empty( $emifree_raw['isTargetBlank']['value'] ) ? 'blank' : 'self' );
			default:
				return wp_json_encode( $emifree_raw );
		}
	}

	/* Raw (non-$$type) arrays, e.g. the settings bag. */
	$emifree_out = array();
	foreach ( $value as $emifree_key => $emifree_item ) {
		$emifree_out[] = $emifree_key . '=' . ( is_scalar( $emifree_item ) ? $emifree_item : '…' );
	}
	return implode( ' ', $emifree_out );
};

$emifree_walk = function ( $nodes, $depth ) use ( &$emifree_walk, $emifree_filter, $emifree_flat ) {
	foreach ( (array) $nodes as $emifree_node ) {
		$emifree_id    = $emifree_node['id'] ?? '';
		$emifree_title = $emifree_node['editor_settings']['title'] ?? $emifree_id;

		$emifree_hit = '' === $emifree_filter ||
			false !== stripos( $emifree_title, $emifree_filter ) ||
			false !== stripos( $emifree_id, $emifree_filter );

		if ( $emifree_hit ) {
			printf(
				"%s%s · %s · %s\n",
				str_repeat( '  ', $depth ),
				$emifree_id,
				$emifree_title,
				$emifree_node['elType'] ?? '?'
			);

			$emifree_classes = $emifree_node['settings']['classes']['value'] ?? array();
			if ( $emifree_classes ) {
				printf( "%s  classes: %s\n", str_repeat( '  ', $depth ), implode( ', ', (array) $emifree_classes ) );
			}

			foreach ( (array) ( $emifree_node['styles'] ?? array() ) as $emifree_style ) {
				foreach ( (array) ( $emifree_style['variants'] ?? array() ) as $emifree_variant ) {
					$emifree_meta = $emifree_variant['meta'] ?? array();
					$emifree_bp    = $emifree_meta['breakpoint'] ?? '?';
					$emifree_state = $emifree_meta['state'] ?? '—';

					$emifree_props = array();
					foreach ( (array) ( $emifree_variant['props'] ?? array() ) as $emifree_prop => $emifree_val ) {
						$emifree_props[] = $emifree_prop . ': ' . $emifree_flat( $emifree_val );
					}

					$emifree_css = '';
					if ( ! empty( $emifree_variant['custom_css']['raw'] ) ) {
						$emifree_css = base64_decode( $emifree_variant['custom_css']['raw'] );
					}

					printf(
						"%s  [%s/%s] %s%s\n",
						str_repeat( '  ', $depth ),
						$emifree_bp,
						$emifree_state,
						implode( '; ', $emifree_props ),
						$emifree_css ? '  ||custom: ' . trim( $emifree_css ) : ''
					);
				}
			}
		}

		if ( ! empty( $emifree_node['elements'] ) ) {
			$emifree_walk( $emifree_node['elements'], $emifree_hit ? $depth + 1 : $depth );
		}
	}
};

$emifree_walk( $emifree_doc, 0 );
