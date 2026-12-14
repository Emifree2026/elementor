<?php
/**
 * Register the Elementor landing documents with the theme.
 *
 *   php -c tools/php-guard.ini scripts/set-landing-documents.php 72
 *
 * The theme serves /en/ and /de/ from a WordPress page that carries an
 * Elementor document (see inc/elementor-landing-docs.php in the theme).
 * Which page is which is DATA, not code: the theme reads the options
 * emifree_landing_document_en / _de, because post IDs differ between
 * environments.
 *
 * This script writes those two options. It takes the English document's
 * post ID and derives the German one from the translation-twin link
 * (emifree_translation_of), so the pair can never drift apart.
 *
 * Idempotent: run it again after a database import or a duplicate site.
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_en = (int) ( $argv[1] ?? 0 );

if ( ! $emifree_en ) {
	fwrite( STDERR, "usage: php set-landing-documents.php <en_post_id>\n" );
	exit( 1 );
}

$emifree_report = function ( $pid ) {
	$post = get_post( $pid );
	if ( ! $post ) {
		return "post {$pid}: NOT FOUND";
	}
	$data = get_post_meta( $pid, '_elementor_data', true );
	return sprintf(
		"post %d | %s | lang=%s | twin_of=%s | status=%s | elements=%s",
		$pid,
		$post->post_title,
		get_post_meta( $pid, 'emifree_language', true ) ?: '-',
		get_post_meta( $pid, 'emifree_translation_of', true ) ?: '-',
		$post->post_status,
		empty( $data ) ? 'none' : (string) count( json_decode( $data, true ) )
	);
};

echo $emifree_report( $emifree_en ) . "\n";

$emifree_de = (int) get_post_meta( $emifree_en, 'emifree_translation_of', true );
if ( ! $emifree_de ) {
	fwrite( STDERR, "post {$emifree_en} has no translation twin (emifree_translation_of).\n" );
	exit( 1 );
}

echo $emifree_report( $emifree_de ) . "\n\n";

// Only swap an option when the document is actually usable, so a typo
// cannot take the live homepage down.
$emifree_check = function ( $pid, $lang ) {
	$post = get_post( $pid );
	if ( ! $post || 'publish' !== $post->post_status ) {
		return "post {$pid} is not published";
	}
	$data = get_post_meta( $pid, '_elementor_data', true );
	if ( empty( $data ) || '[]' === trim( (string) $data ) ) {
		return "post {$pid} has no Elementor content";
	}
	$doc_lang = get_post_meta( $pid, 'emifree_language', true );
	if ( $doc_lang && $doc_lang !== $lang ) {
		return "post {$pid} is tagged '{$doc_lang}', expected '{$lang}'";
	}
	return '';
};

$emifree_problems = array_filter(
	array(
		$emifree_check( $emifree_en, 'en' ),
		$emifree_check( $emifree_de, 'de' ),
	)
);

if ( $emifree_problems ) {
	fwrite( STDERR, "refusing to write the options:\n  " . implode( "\n  ", $emifree_problems ) . "\n" );
	exit( 1 );
}

update_option( 'emifree_landing_document_en', $emifree_en, false );
update_option( 'emifree_landing_document_de', $emifree_de, false );

printf(
	"emifree_landing_document_en = %d\nemifree_landing_document_de = %d\n",
	(int) get_option( 'emifree_landing_document_en' ),
	(int) get_option( 'emifree_landing_document_de' )
);
