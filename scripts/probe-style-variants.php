<?php
/**
 * Run the FULL production style path (media splitter -> converter -> variant
 * builder) over a candidate CSS string and print the variants it produces.
 *
 * This is the exact chain Style_Applier::apply() uses, so what it prints is
 * what lands in _elementor_data.
 *
 *   php probe-style-variants.php
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

use Elementor\Modules\AtomicWidgets\CssConverter\Converter_Registry_Factory;
use Elementor\Modules\AtomicWidgets\CssConverter\Css_Converter;
use Elementor\Modules\AtomicWidgets\CssConverter\Expander_Registry_Factory;
use Elementor\Modules\AtomicWidgets\CssConverter\Metrics\Null_Failure_Reporter;
use Elementor\Modules\AtomicWidgets\CssConverter\Variable_Prop_Value_Transformer;
use Elementor\Modules\Mcp\Abilities\Utils\Bulk_Operations_Result;
use Elementor\Modules\Mcp\Abilities\Utils\Style_Variants_Merger;
use Elementor\Modules\Variables\Services\Variables_Service;
use Elementor\Plugin;

/* Mirror manage-elements-ability.php::create_css_converter(). */
$emifree_variables_service = null;
$emifree_kit               = Plugin::$instance->kits_manager->get_active_kit();

if ( $emifree_kit ) {
	$emifree_variables_service = new Variables_Service(
		new \Elementor\Modules\Variables\Storage\Variables_Repository(
			$emifree_kit
		),
		new \Elementor\Modules\Variables\Services\Batch_Operations\Batch_Processor()
	);
}

$emifree_converter = new Css_Converter(
	Converter_Registry_Factory::create( $emifree_variables_service ),
	new Null_Failure_Reporter(),
	Expander_Registry_Factory::create( $emifree_variables_service ),
	$emifree_variables_service ? new Variable_Prop_Value_Transformer( $emifree_variables_service ) : null
);

$emifree_breakpoints = array( 'desktop', 'tablet', 'mobile' );

$emifree_cases = array(
	'A. current (gradient keyword + mobile none)' =>
		"width: 100%; background-color: #F8FAFC; background-image: linear-gradient(to bottom right, #F8FAFC 0%, #FFFFFF 50%, #EFF6FF 100%);\n"
		. "@media(--mobile) { padding-block-start: 48px; background-image: none; }",

	'B. native gradient (135deg) + mobile none' =>
		"width: 100%; background-color: #F8FAFC; background-image: linear-gradient(135deg, #F8FAFC 0%, #FFFFFF 50%, #EFF6FF 100%);\n"
		. "@media(--mobile) { padding-block-start: 48px; background-image: none; }",

	'C. native gradient + mobile background: null' =>
		"width: 100%; background-color: #F8FAFC; background-image: linear-gradient(135deg, #F8FAFC 0%, #FFFFFF 50%, #EFF6FF 100%);\n"
		. "@media(--mobile) { padding-block-start: 48px; background: null; }",

	'D. native gradient + mobile background-image: none !important' =>
		"width: 100%; background-color: #F8FAFC; background-image: linear-gradient(135deg, #F8FAFC 0%, #FFFFFF 50%, #EFF6FF 100%);\n"
		. "@media(--mobile) { padding-block-start: 48px; background-image: none !important; }",

	'E. native gradient + mobile background-image: none (control)' =>
		"width: 100%; background-color: #F8FAFC; background-image: linear-gradient(135deg, #F8FAFC 0%, #FFFFFF 50%, #EFF6FF 100%);\n"
		. "@media(--mobile) { padding-block-start: 48px; background-image: none; }",
);

foreach ( $emifree_cases as $emifree_label => $emifree_css ) {
	echo "===================== $emifree_label\n";
	echo $emifree_css . "\n\n";

	$emifree_results = new Bulk_Operations_Result();
	$emifree_parsed   = Style_Variants_Merger::parse_css_string(
		$emifree_css,
		$emifree_breakpoints,
		0,
		'update',
		$emifree_results,
		fn() => $emifree_converter
	);

	if ( null === $emifree_parsed ) {
		echo "PARSE FAILED\n\n";
		continue;
	}

	$emifree_built = Style_Variants_Merger::build_variants_with_fallback_css( $emifree_parsed['breakpoint_blocks'], $emifree_converter );

	foreach ( $emifree_built['variants'] as $emifree_i => $emifree_variant ) {
		echo "  variant[$emifree_i] bp=" . ( $emifree_variant['meta']['breakpoint'] ?? '?' ) . " state=" . var_export( $emifree_variant['meta']['state'] ?? null, true ) . "\n";
		echo '    props: ' . wp_json_encode( $emifree_variant['props'] ?? array() ) . "\n";
		echo '    null_props: ' . wp_json_encode( $emifree_variant['null_props'] ?? array() ) . "\n";
		if ( ! empty( $emifree_variant['custom_css']['raw'] ) ) {
			echo '    custom_css: ' . base64_decode( $emifree_variant['custom_css']['raw'] ) . "\n";
		} else {
			echo "    custom_css: (none)\n";
		}
		echo "\n";
	}
}
