<?php
/**
 * Ground-truth probe for the atomic CSS -> props converter.
 *
 * Runs candidate CSS declarations through the very same Css_Converter the
 * MCP style applier uses, and prints the resulting props + custom_css
 * fallback. No HTTP, no cache busting.
 *
 *   php probe-css-converter.php
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

use Elementor\Modules\AtomicWidgets\CssConverter\Converter_Registry_Factory;
use Elementor\Modules\AtomicWidgets\CssConverter\Css_Converter;
use Elementor\Modules\AtomicWidgets\CssConverter\Expander_Registry_Factory;
use Elementor\Modules\AtomicWidgets\CssConverter\Metrics\Null_Failure_Reporter;

$emifree_converter = new Css_Converter(
	Converter_Registry_Factory::create( null ),
	new Null_Failure_Reporter(),
	Expander_Registry_Factory::create( null ),
	null
);

$emifree_cases = array(
	'reset: background-image: none' =>
		'background-image: none;',
	'reset + colour' =>
		'background-color: #F8FAFC; background-image: none;',
	'gradient: direction keyword (current)' =>
		'background-image: linear-gradient(to bottom right, #F8FAFC 0%, #FFFFFF 50%, #EFF6FF 100%);',
	'gradient: angle 135deg' =>
		'background-image: linear-gradient(135deg, #F8FAFC 0%, #FFFFFF 50%, #EFF6FF 100%);',
	'gradient: angle 45deg' =>
		'background-image: linear-gradient(45deg, #F8FAFC 0%, #FFFFFF 50%, #EFF6FF 100%);',
	'gradient: background shorthand, angle' =>
		'background: linear-gradient(135deg, #F8FAFC 0%, #FFFFFF 50%, #EFF6FF 100%);',
	'gradient + colour, angle' =>
		'background-color: #F8FAFC; background-image: linear-gradient(135deg, #F8FAFC 0%, #FFFFFF 50%, #EFF6FF 100%);',
);

foreach ( $emifree_cases as $emifree_label => $emifree_css ) {
	echo "=== $emifree_label\n";
	echo "    in : $emifree_css\n";

	$emifree_result = $emifree_converter->convert( $emifree_css );

	echo '    props: ' . wp_json_encode( $emifree_result['props'] ) . "\n";
	echo '    css  : ' . var_export( $emifree_result['customCss'], true ) . "\n";
	echo '    rej  : ' . wp_json_encode( $emifree_result['rejected'] ) . "\n\n";
}
