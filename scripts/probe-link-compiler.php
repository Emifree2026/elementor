<?php
/**
 * Run the MCP composition compiler in-process and print the link setting it
 * produces, then run the atomic element's own save transform on it.
 *
 *   php probe-link-compiler.php
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

use Elementor\Modules\Mcp\Abilities\Utils\Composition_Compiler;

$emifree_input = array(
	'xml_structure' => '<e-flexbox configuration-id="probe-card"><e-heading configuration-id="probe-title"></e-heading></e-flexbox>',
	'element_config' => array(
		'probe-card'  => array(
			'tag'  => 'a',
			'link' => array(
				'destination'   => '/en/products/mechanical/',
				'isTargetBlank' => false,
				'tag'           => 'a',
			),
		),
		'probe-title' => array( 'tag' => 'h3', 'title' => 'Mechanical Filtration' ),
	),
);

$emifree_compiled = Composition_Compiler::make()->compile( $emifree_input, null, array(), 'document' );

if ( is_wp_error( $emifree_compiled ) ) {
	echo 'compile failed: ' . $emifree_compiled->get_error_message() . "\n";
	exit( 1 );
}

echo "compiler output (the applier's node)\n";
$emifree_node = $emifree_compiled['elements'][0];
echo '  settings: ' . wp_json_encode( $emifree_node['settings'] ?? array() ) . "\n";
echo '  isTargetBlank => ' . var_export( $emifree_node['settings']['link']['value']['isTargetBlank']['value'] ?? 'MISSING', true ) . "\n\n";

echo "warnings\n";
foreach ( $emifree_compiled['warnings'] as $emifree_warning ) {
	echo '  - ' . $emifree_warning . "\n";
}
echo "\n";

/* Now the atomic element's own save transform. */
$emifree_element = \Elementor\Plugin::$instance->elements_manager->create_element_instance( $emifree_node );
$emifree_saved   = $emifree_element->get_data_for_save();

echo "get_data_for_save()\n";
echo '  settings: ' . wp_json_encode( $emifree_saved['settings'] ?? array() ) . "\n";
echo '  isTargetBlank => ' . var_export( $emifree_saved['settings']['link']['value']['isTargetBlank']['value'] ?? 'MISSING', true ) . "\n";
