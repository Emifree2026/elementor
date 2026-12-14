<?php
/**
 * Reproduce the whole MCP write path in-process on a throwaway page and
 * read the link back out of _elementor_data.
 *
 *   php probe-link-save.php
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

use Elementor\Core\Utils\Document\Document_Mutator;
use Elementor\Modules\Mcp\Abilities\Utils\Composition_Compiler;
use Elementor\Modules\Mcp\Abilities\Utils\Document_Mutation_Save;
use Elementor\Plugin;

$emifree_admin = get_users( array( 'role' => 'administrator', 'number' => 1 ) );
if ( $emifree_admin ) {
	wp_set_current_user( $emifree_admin[0]->ID );
}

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
		'probe-title' => array( 'tag' => 'h3', 'title' => 'Probe' ),
	),
);

$emifree_scratch = wp_insert_post(
	array(
		'post_title'  => 'ZZ link probe',
		'post_name'   => 'zz-link-probe',
		'post_type'   => 'page',
		'post_status' => 'draft',
	)
);

$emifree_document = Plugin::$instance->documents->get( $emifree_scratch );
if ( ! $emifree_document ) {
	echo "no document\n";
	exit( 1 );
}

$emifree_compiled = Composition_Compiler::make()->compile( $emifree_input, $emifree_document, array(), 'document' );
if ( is_wp_error( $emifree_compiled ) ) {
	echo 'compile failed: ' . $emifree_compiled->get_error_message() . "\n";
	exit( 1 );
}

echo "compiled link: " . wp_json_encode( $emifree_compiled['elements'][0]['settings']['link'] ) . "\n\n";

$emifree_mutator = Document_Mutator::instance();
$emifree_tree    = $emifree_document->get_elements_data();
$emifree_tree    = $emifree_mutator->insert_subtree( $emifree_tree, 'document', null, $emifree_compiled['elements'][0] );
if ( is_wp_error( $emifree_tree ) ) {
	echo 'insert failed: ' . $emifree_tree->get_error_message() . "\n";
	exit( 1 );
}

echo "after insert:  " . wp_json_encode( $emifree_tree[0]['settings']['link'] ?? null ) . "\n";

Document_Mutation_Save::elements_preserving_live_status( $emifree_mutator, $emifree_document, $emifree_tree );

$emifree_saved = json_decode( get_post_meta( $emifree_scratch, '_elementor_data', true ), true );
echo "after save:    " . wp_json_encode( $emifree_saved[0]['settings']['link'] ?? null ) . "\n";
echo "isTargetBlank => " . var_export( $emifree_saved[0]['settings']['link']['value']['isTargetBlank']['value'] ?? 'MISSING', true ) . "\n";

wp_delete_post( $emifree_scratch, true );
echo "scratch removed: " . ( get_post( $emifree_scratch ) ? 'NO' : 'yes' ) . "\n";
