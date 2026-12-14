<?php
/**
 * Does the REST/abilities layer strip `false` on the way in?
 *
 *   php probe-link-rest.php
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_ability = wp_get_ability( 'elementor/build-composition' );
$emifree_schema  = $emifree_ability ? $emifree_ability->get_input_schema() : array();

echo "ability input schema properties: " . implode( ', ', array_keys( $emifree_schema['properties'] ?? array() ) ) . "\n";
echo "element_config schema: " . wp_json_encode( $emifree_schema['properties']['element_config'] ?? null ) . "\n\n";

$emifree_input = array(
	'post_id'       => 72,
	'xml_structure' => '<e-flexbox configuration-id="probe-card"></e-flexbox>',
	'element_config' => array(
		'probe-card' => array(
			'tag'  => 'a',
			'link' => array(
				'destination'   => '/en/products/mechanical/',
				'isTargetBlank' => false,
				'tag'           => 'a',
			),
		),
	),
);

echo "before: " . wp_json_encode( $emifree_input['element_config'] ) . "\n";

$emifree_validated = rest_validate_value_from_schema( $emifree_input, $emifree_schema, 'input' );
echo "rest_validate_value_from_schema: " . ( is_wp_error( $emifree_validated ) ? 'ERROR — ' . $emifree_validated->get_error_message() : 'ok' ) . "\n";

$emifree_sanitized = rest_sanitize_value_from_schema( $emifree_input, $emifree_schema );
echo "after : " . wp_json_encode( $emifree_sanitized['element_config'] ?? null ) . "\n";
echo "isTargetBlank => " . var_export( $emifree_sanitized['element_config']['probe-card']['link']['isTargetBlank'] ?? 'MISSING', true ) . "\n";
