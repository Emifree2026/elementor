<?php
/**
 * Create the Spanish landing document — the third landing page.
 *
 *   php create-es-landing-document.php [--apply]
 *
 * ── WHAT THIS DOES ───────────────────────────────────────────────────────
 *
 * The site has three landing pages now:
 *
 *   post  72  "Emifree Landing"      slug emifree-landing      language en
 *   post 135  "Emifree Landing — DE" slug emifree-landing-de   language de
 *   post  ?   "Emifree Landing — ES" slug emifree-landing-es   language es
 *
 * The Spanish page is created as a TWIN of the English one: the same
 * Elementor meta and the same element tree, so the six section roots exist
 * and the section builders can replace their children the way they do for
 * the other two pages.
 *
 * The tree it starts from holds the ENGLISH copy — every section is then
 * rebuilt from the Spanish content module
 * (pipeline/src/landing-content-es.mjs), so nothing English survives. The
 * copy is the structural base, not the content.
 *
 * The page is registered with the theme through the
 * `emifree_landing_document_es` option, which is what the /es/ route reads
 * (inc/elementor-landing-docs.php).
 *
 * ── WHY NOT THE MCP ───────────────────────────────────────────────────────
 *
 * `elementor-create-page` creates a blank document. The landing documents
 * need the section ROOTS — six containers the builders do not create, they
 * only replace the children of — so the page is created from a copy of a
 * document that already has them.
 *
 * ── IDEMPOTENCE ───────────────────────────────────────────────────────────
 *
 * Running it twice does not create a second page: an existing page with
 * the Spanish slug or the Spanish option is found and reused, and only the
 * meta is refreshed.
 *
 * @package Emifree_Elementor
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot( 'elementor' );

$emifree_slug        = 'emifree-landing-es';
$emifree_title       = 'Emifree Landing — ES';
$emifree_language    = 'es';
$emifree_source_id   = 72; // The English document: the structural base.
$emifree_option      = 'emifree_landing_document_' . $emifree_language;

/**
 * The Elementor meta a landing document carries.
 *
 * Read from the source document, so the new page is a twin and not a
 * near-twin. `_elementor_data` is the tree; the rest is the plumbing that
 * tells WordPress and Elementor what the page is.
 *
 * @param int $post_id The source document.
 * @return array<string, mixed>
 */
function emifree_es_landing_meta( $post_id ) {
	$meta = array();
	foreach (
		array(
			'_elementor_edit_mode',
			'_elementor_version',
			'_elementor_pro_version',
			'_elementor_template_type',
			'_elementor_data',
			'_elementor_global_class_usage_indexed',
		) as $key
	) {
		$value = get_post_meta( $post_id, $key, true );
		if ( '' !== $value && array() !== $value ) {
			$meta[ $key ] = $value;
		}
	}
	return $meta;
}

$emifree_source = emifree_es_landing_meta( $emifree_source_id );
if ( empty( $emifree_source['_elementor_data'] ) ) {
	fwrite( STDERR, "post {$emifree_source_id} has no _elementor_data — nothing to copy\n" );
	exit( 2 );
}

// Is there already a Spanish landing document?
$emifree_existing_id = (int) get_option( $emifree_option, 0 );
$emifree_existing    = $emifree_existing_id ? get_post( $emifree_existing_id ) : null;
if ( ! $emifree_existing ) {
	// Fall back to the slug, in case the option was never set.
	$emifree_by_slug = get_page_by_path( $emifree_slug, OBJECT, 'page' );
	$emifree_existing_id = $emifree_by_slug ? $emifree_by_slug->ID : 0;
	$emifree_existing    = $emifree_by_slug ? $emifree_by_slug : null;
}

if ( $emifree_existing ) {
	$emifree_page_id = (int) $emifree_existing->ID;
	echo "reusing the existing Spanish page: {$emifree_page_id} ({$emifree_existing->post_title})\n";

	// Refresh the meta, but never touch the tree: it holds the built
	// Spanish sections, and copying the source's tree over it would throw
	// away the work.
	foreach ( $emifree_source as $emifree_key => $emifree_value ) {
		if ( '_elementor_data' === $emifree_key ) {
			continue;
		}
		update_post_meta( $emifree_page_id, $emifree_key, $emifree_value );
	}
} else {
	$emifree_page_id = wp_insert_post(
		array(
			'post_title'   => $emifree_title,
			'post_name'    => $emifree_slug,
			'post_status'  => 'publish',
			'post_type'    => 'page',
			'post_content' => '',
		),
		true
	);

	if ( is_wp_error( $emifree_page_id ) ) {
		fwrite( STDERR, 'wp_insert_post failed: ' . $emifree_page_id->get_error_message() . "\n" );
		exit( 2 );
	}

	$emifree_page_id = (int) $emifree_page_id;
	echo "created the Spanish page: {$emifree_page_id}\n";

	foreach ( $emifree_source as $emifree_key => $emifree_value ) {
		update_post_meta( $emifree_page_id, $emifree_key, $emifree_value );
	}
}

// The page's own language declaration — the theme reads it when the path
// does not carry the language prefix.
update_post_meta( $emifree_page_id, 'emifree_language', $emifree_language );

// The route's registry: /es/ reads this option.
update_option( $emifree_option, (string) $emifree_page_id );

printf(
	"done — post %d is the %s landing document (option %s = %s)\n",
	$emifree_page_id,
	$emifree_language,
	$emifree_option,
	get_option( $emifree_option )
);
printf( "permalink: %s\n", get_permalink( $emifree_page_id ) );
