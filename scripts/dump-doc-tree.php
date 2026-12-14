<?php
/**
 * Print the live Elementor tree of a document, one line per element.
 *
 *   php -c tools/php-guard.ini scripts/dump-doc-tree.php 72
 *   php -c tools/php-guard.ini scripts/dump-doc-tree.php 135 2
 *
 * The output is the tree the blueprint (§6) has to describe: the
 * container depth, the widget type, the element id, the editor title
 * and the CSS id (`_cssid`, which becomes the DOM id). Depth is counted
 * in editor containers only — an `e-accordion`, `e-tabs`,
 * `e-background-video` or `e-form` is a widget and adds no level
 * (constraints.md §3.1).
 *
 * The optional second argument is the depth at which to start
 * printing (1 = the whole tree).
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_pid   = (int) ( $argv[1] ?? 72 );
$emifree_min   = max( 1, (int) ( $argv[2] ?? 1 ) );
$emifree_doc   = json_decode( get_post_meta( $emifree_pid, '_elementor_data', true ), true );

/** Widgets that do NOT count as an editor container level. */
$emifree_widgets = array( 'e-accordion', 'e-tabs', 'e-background-video', 'e-form', 'e-form-field', 'e-form-input', 'e-form-textarea', 'e-form-label', 'e-form-submit-button', 'e-form-checkbox', 'e-form-radio', 'e-form-select', 'e-form-hidden', 'e-form-date', 'e-form-upload', 'e-form-stepper' );

$emifree_walk = function ( $nodes, $depth, $path ) use ( &$emifree_walk, $emifree_min, $emifree_widgets ) {
	foreach ( (array) $nodes as $emifree_node ) {
		$emifree_type  = $emifree_node['widgetType'] ?? ( $emifree_node['elType'] ?? '?' );
		$emifree_el    = $emifree_node['elType'] ?? 'container';
		$emifree_title = $emifree_node['editor_settings']['title'] ?? ( $emifree_node['id'] ?? '' );
		$emifree_css   = $emifree_node['settings']['_cssid']['value'] ?? '';
		$emifree_is_widget = in_array( $emifree_type, $emifree_widgets, true );

		// Editor containers count; widgets do not.
		$emifree_level = $emifree_is_widget ? $depth : $depth + 1;

		if ( $emifree_level >= $emifree_min ) {
			printf(
				"%sL%d %-22s %-14s %s%s  [%s]\n",
				str_repeat( '  ', $emifree_level - 1 ),
				$emifree_level,
				$emifree_title,
				$emifree_type,
				$emifree_css ? ( '#' . $emifree_css ) : '',
				$emifree_is_widget ? '  [widget]' : '',
				$path
			);
		}

		if ( ! empty( $emifree_node['elements'] ) ) {
			$emifree_walk( $emifree_node['elements'], $emifree_level, $path . '/' . $emifree_title );
		}
	}
};

printf( "post %d — %s\n", $emifree_pid, get_the_title( $emifree_pid ) );
$emifree_walk( $emifree_doc, 0, '' );
