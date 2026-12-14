<?php
/**
 * Where does `isTargetBlank: false` become `true`?
 *
 * Runs the three stages the MCP build-composition path runs on a link
 * setting and prints the value after each one:
 *
 *   1. Plain_Values_Resolver::resolve()  — the MCP applier
 *   2. Props_Parser::parse()              — the document save
 *   3. the value as it sits in _elementor_data
 *
 *   php probe-link-resolve.php
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

use Elementor\Modules\AtomicWidgets\Module;
use Elementor\Modules\AtomicWidgets\Parsers\Props_Parser;
use Elementor\Modules\AtomicWidgets\PropTypes\Link_Prop_Type;

$emifree_plain = array(
	'destination'   => '/en/products/mechanical/',
	'isTargetBlank' => false,
	'tag'           => 'a',
);

echo "input\n";
echo '  ' . wp_json_encode( $emifree_plain ) . "\n\n";

/* Stage 1 — the MCP applier. */
$emifree_resolver = Module::instance()->get_settings_plain_values_resolver();
$emifree_resolved = $emifree_resolver->resolve( $emifree_plain, Link_Prop_Type::make() );

echo "stage 1  Plain_Values_Resolver::resolve()\n";
echo '  ' . wp_json_encode( $emifree_resolved ) . "\n";
echo '  isTargetBlank => ' . var_export( $emifree_resolved['value']['isTargetBlank']['value'] ?? 'MISSING', true ) . "\n\n";

/* Stage 2 — the document save. */
$emifree_element = \Elementor\Plugin::$instance->elements_manager->get_element_types( 'e-flexbox' );
$emifree_schema  = $emifree_element ? $emifree_element::get_props_schema() : array( 'link' => Link_Prop_Type::make() );

echo "stage 2  Props_Parser::parse() with the real e-flexbox schema\n";
echo '  schema keys: ' . implode( ', ', array_keys( $emifree_schema ) ) . "\n";

$emifree_parsed = Props_Parser::make( $emifree_schema )->parse(
	array(
		'tag'  => array( '$$type' => 'string', 'value' => 'a' ),
		'link' => $emifree_resolved,
	)
);

echo '  valid: ' . ( $emifree_parsed->is_valid() ? 'yes' : 'NO — ' . $emifree_parsed->errors()->to_string() ) . "\n";
$emifree_out = $emifree_parsed->unwrap();
echo '  ' . wp_json_encode( $emifree_out ) . "\n";
echo '  isTargetBlank => ' . var_export( $emifree_out['link']['value']['isTargetBlank']['value'] ?? 'MISSING', true ) . "\n\n";

/* Stage 3 — what is actually stored on the live document. */
$emifree_doc = json_decode( get_post_meta( 72, '_elementor_data', true ), true );
$emifree_walk = function ( $nodes ) use ( &$emifree_walk ) {
	foreach ( (array) $nodes as $emifree_node ) {
		if ( isset( $emifree_node['settings']['link']['value']['isTargetBlank'] ) ) {
			printf(
				"  %-24s %-6s isTargetBlank => %s\n",
				$emifree_node['editor_settings']['title'] ?? $emifree_node['id'],
				$emifree_node['elType'],
				var_export( $emifree_node['settings']['link']['value']['isTargetBlank']['value'], true )
			);
		}
		if ( ! empty( $emifree_node['elements'] ) ) {
			$emifree_walk( $emifree_node['elements'] );
		}
	}
};

echo "stage 3  stored in post 72\n";
$emifree_walk( $emifree_doc );
