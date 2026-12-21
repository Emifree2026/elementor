<?php
/**
 * Print the id of a landing document.
 *
 *   php landing-document-id.php [en|de|es]
 *
 * The landing documents are registered with the theme through the
 * `emifree_landing_document_{lang}` options (inc/elementor-landing-docs.php),
 * so the option is where the pipeline reads the id from — the ids differ
 * between environments, and the Spanish document is created by
 * scripts/create-es-landing-document.php, which picks its own id.
 *
 * Prints the id, or nothing when the language has no document.
 *
 * READ-ONLY.
 *
 * @package Emifree_Elementor
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot( 'elementor' );

$emifree_lang = isset( $argv[1] ) ? (string) $argv[1] : 'en';
if ( ! in_array( $emifree_lang, array( 'en', 'de', 'es' ), true ) ) {
	fwrite( STDERR, "usage: php landing-document-id.php [en|de|es]\n" );
	exit( 2 );
}

$emifree_id = (int) get_option( 'emifree_landing_document_' . $emifree_lang, 0 );
if ( $emifree_id ) {
	echo $emifree_id . "\n";
}
