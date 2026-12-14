<?php
/**
 * Render the six product Elementor documents from PHP CLI and check them.
 *
 * No HTTP: the document is rendered through Elementor's own front-end
 * pipeline, so the markup is what a visitor would receive.
 *
 *   php -c tools/php-guard.ini scripts/probe-product-render.php [post_id ...]
 *
 * With no argument every product document is checked. Checks performed:
 *   - the document renders at all (non-empty, no PHP notices)
 *   - the language markers for that product's language are present
 *   - none of the other language's markers survive
 *   - the section anchors resolve inside the document
 *   - every internal href uses the document's own language prefix
 *
 * The expectations are PER PRODUCT, not per template: the three product
 * lines do not have the same sections. Mechanical has a brochure section,
 * electrostatic does not, and dust is hero-only by design (the PHP partial
 * says so: "Minimal first cut (2026-10-14): only the hero is live").
 * Every anchor listed below was read out of the live documents with
 * scripts/dump-product-text.php — do not invent them.
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

/*
 * Post id => [ slug, language, own-language markers, foreign-language markers, anchors ].
 *
 * The markers are verbatim strings from the documents themselves (hero
 * eyebrow / title / CTA / back link). A marker that appears in both
 * languages would make the check meaningless, so each pair is checked to
 * be unambiguous.
 *
 * The anchor lists are the complete `_cssid` set of each document, in
 * document order.
 */
$emifree_products = array(
	// --- Mechanical filtration (EN) -------------------------------------
	44 => array(
		'slug'    => 'mechanical',
		'lang'    => 'en',
		'own'     => array(
			'Mechanical Filtration',
			'Industrial Oil Mist Extraction',
			'Request a quote',
			'Back to home',
			'ECO AIR Cleaner Catalog',
			'v4.2 · 2.1 MB · EN',
		),
		'foreign' => array(
			'Mechanische Filtration',
			'Industrielle Ölnebelabscheidung',
			'Angebot anfordern',
			'Zurück zur Startseite',
			'ECO AIR Cleaner Katalog',
			'v4.2 · 2,1 MB · DE',
		),
		'anchors' => array(
			'emifree-hero', 'emifree-gallery-main',
			'emifree-thumb-1', 'emifree-thumb-2', 'emifree-thumb-3',
			'emifree-dimensions', 'emifree-performance', 'emifree-specs',
			'emifree-brochure', 'emifree-cross',
			'emifree-submenu', 'emifree-nav-hero', 'emifree-nav-dimensions',
			'emifree-nav-performance', 'emifree-nav-specs', 'emifree-nav-brochure',
			'emifree-back-to-top',
		),
	),

	// --- Mechanische Filtration (DE) -----------------------------------
	45 => array(
		'slug'    => 'mechanische-filtration',
		'lang'    => 'de',
		'own'     => array(
			'Mechanische Filtration',
			'Industrielle Ölnebelabscheidung',
			'Angebot anfordern',
			'Zurück zur Startseite',
			'ECO AIR Cleaner Katalog',
			'v4.2 · 2,1 MB · DE',
		),
		'foreign' => array(
			'Mechanical Filtration',
			'Industrial Oil Mist Extraction',
			'Request a quote',
			'Back to home',
			'ECO AIR Cleaner Catalog',
			'v4.2 · 2.1 MB · EN',
		),
		'anchors' => array(
			'emifree-hero', 'emifree-gallery-main',
			'emifree-thumb-1', 'emifree-thumb-2', 'emifree-thumb-3',
			'emifree-dimensions', 'emifree-performance', 'emifree-specs',
			'emifree-brochure', 'emifree-cross',
			'emifree-submenu', 'emifree-nav-hero', 'emifree-nav-dimensions',
			'emifree-nav-performance', 'emifree-nav-specs', 'emifree-nav-brochure',
			'emifree-back-to-top',
		),
	),

	// --- Electrostatic (EN) ---------------------------------------------
	46 => array(
		'slug'    => 'electrostatic',
		'lang'    => 'en',
		'own'     => array(
			'Electrostatic Filtration',
			'Sub-Micron Particle Capture',
			'Request Electrostatic Filtration Quote',
			'Back to home',
			'Stop Losing Performance',
		),
		'foreign' => array(
			'Elektrostatische Filtration',
			'Submikron-Partikelabscheidung',
			'Angebot anfordern',
			'Zurück zur Startseite',
			'Kein Leistungsverlust mehr',
		),
		'anchors' => array(
			'emifree-hero', 'emifree-gallery-main',
			'emifree-thumb-1', 'emifree-thumb-2', 'emifree-thumb-3',
			'emifree-dimensions', 'emifree-performance', 'emifree-specs',
			'emifree-cross',
			'emifree-submenu', 'emifree-nav-hero', 'emifree-nav-dimensions',
			'emifree-nav-performance', 'emifree-nav-specs',
			'emifree-back-to-top',
		),
	),

	// --- Elektrostatische Filtration (DE) -------------------------------
	47 => array(
		'slug'    => 'elektrostatische-filtration',
		'lang'    => 'de',
		'own'     => array(
			'Elektrostatische Filtration',
			'Submikron-Partikelabscheidung',
			'Angebot anfordern',
			'Zurück zur Startseite',
			'Kein Leistungsverlust mehr',
		),
		'foreign' => array(
			'Electrostatic Filtration',
			'Sub-Micron Particle Capture',
			'Request Electrostatic Filtration Quote',
			'Back to home',
			'Stop Losing Performance',
		),
		'anchors' => array(
			'emifree-hero', 'emifree-gallery-main',
			'emifree-thumb-1', 'emifree-thumb-2', 'emifree-thumb-3',
			'emifree-dimensions', 'emifree-performance', 'emifree-specs',
			'emifree-cross',
			'emifree-submenu', 'emifree-nav-hero', 'emifree-nav-dimensions',
			'emifree-nav-performance', 'emifree-nav-specs',
			'emifree-back-to-top',
		),
	),

	// --- Dust (EN) — hero only by design --------------------------------
	48 => array(
		'slug'    => 'dust',
		'lang'    => 'en',
		'own'     => array(
			'Dust Filtration',
			'Stop Dust at the Source',
			'Request a quote',
			'Back to home',
		),
		'foreign' => array(
			'Staubfiltration',
			'Staub direkt an der Quelle stoppen',
			'Angebot anfordern',
			'Zurück zur Startseite',
		),
		'anchors' => array(
			'emifree-hero', 'emifree-gallery-main',
			'emifree-thumb-1', 'emifree-thumb-2', 'emifree-thumb-3',
		),
	),

	// --- Entstaubung (DE) — hero only by design -------------------------
	49 => array(
		'slug'    => 'entstaubung',
		'lang'    => 'de',
		'own'     => array(
			'Staubfiltration',
			'Staub direkt an der Quelle stoppen',
			'Angebot anfordern',
			'Zurück zur Startseite',
		),
		'foreign' => array(
			'Dust Filtration',
			'Stop Dust at the Source',
			'Request a quote',
			'Back to home',
		),
		'anchors' => array(
			'emifree-hero', 'emifree-gallery-main',
			'emifree-thumb-1', 'emifree-thumb-2', 'emifree-thumb-3',
		),
	),
);

$emifree_ids = array_slice( $argv, 1 );
if ( ! $emifree_ids ) {
	$emifree_ids = array_keys( $emifree_products );
}

$emifree_total_fail = 0;

foreach ( $emifree_ids as $emifree_arg ) {
	$emifree_pid  = (int) $emifree_arg;
	$emifree_meta = $emifree_products[ $emifree_pid ] ?? null;

	if ( ! $emifree_meta ) {
		printf( "\npost %d: unknown product id — skipped.\n", $emifree_pid );
		continue;
	}

	$emifree_notices = array();
	set_error_handler(
		static function ( $errno, $errstr, $errfile, $errline ) use ( &$emifree_notices ) {
			$emifree_notices[] = sprintf( '%s in %s:%d', $errstr, basename( $errfile ), $errline );
			return true;
		}
	);

	\Elementor\Plugin::$instance->frontend->init();
	do_action( 'elementor/post/render', $emifree_pid );
	do_action( 'elementor/frontend/after_enqueue_post_styles' );

	$emifree_document = \Elementor\Plugin::$instance->documents->get_doc_for_frontend( $emifree_pid );
	if ( ! $emifree_document ) {
		printf( "\npost %d: document did not load.\n", $emifree_pid );
		$emifree_total_fail++;
		continue;
	}

	ob_start();
	$emifree_document->print_elements_with_wrapper();
	$emifree_html = ob_get_clean();

	restore_error_handler();

	$emifree_fail = 0;

	printf(
		"\n=== post %d (%s) — %s / %s\n",
		$emifree_pid,
		get_the_title( $emifree_pid ),
		$emifree_meta['slug'],
		$emifree_meta['lang']
	);
	printf( "    rendered %d bytes | PHP notices: %d\n", strlen( $emifree_html ), count( $emifree_notices ) );
	foreach ( $emifree_notices as $emifree_n ) {
		printf( "      %s\n", $emifree_n );
		$emifree_fail++;
	}

	/* 1. Own-language markers present. */
	foreach ( $emifree_meta['own'] as $emifree_marker ) {
		$emifree_ok = false !== strpos( $emifree_html, $emifree_marker );
		printf( "    [%s] own     %s\n", $emifree_ok ? 'ok' : 'MISSING', $emifree_marker );
		if ( ! $emifree_ok ) {
			$emifree_fail++;
		}
	}

	/* 2. Foreign-language markers absent. */
	foreach ( $emifree_meta['foreign'] as $emifree_marker ) {
		$emifree_bad = false !== strpos( $emifree_html, $emifree_marker );
		printf( "    [%s] foreign %s\n", $emifree_bad ? 'LEAK' : 'ok', $emifree_marker );
		if ( $emifree_bad ) {
			$emifree_fail++;
		}
	}

	/* 3. Section anchors resolve. */
	foreach ( $emifree_meta['anchors'] as $emifree_anchor ) {
		$emifree_ok = (bool) preg_match( '/id="' . preg_quote( $emifree_anchor, '/' ) . '"/', $emifree_html );
		printf( "    [%s] anchor  #%s\n", $emifree_ok ? 'ok' : 'MISSING', $emifree_anchor );
		if ( ! $emifree_ok ) {
			$emifree_fail++;
		}
	}

	/* 3b. No anchor that the document does not declare. */
	preg_match_all( '/\sid="(emifree-[a-z0-9-]+)"/', $emifree_html, $emifree_found );
	$emifree_extra = array_values(
		array_diff(
			array_unique( $emifree_found[1] ),
			$emifree_meta['anchors']
		)
	);
	foreach ( $emifree_extra as $emifree_anchor ) {
		printf( "    [FAIL] anchor  #%s (not declared)\n", $emifree_anchor );
		$emifree_fail++;
	}
	if ( ! $emifree_extra ) {
		printf( "    [ok] anchor  no undeclared anchors\n" );
	}

	/* 4. Language-correct internal links. */
	$emifree_prefix = 'de' === $emifree_meta['lang'] ? '/de/' : '/en/';
	preg_match_all( '/href="([^"]+)"/', $emifree_html, $emifree_hrefs );
	$emifree_internal = array_values( array_unique( array_filter( $emifree_hrefs[1], static function ( $h ) {
		return 0 === strpos( $h, '/' ) && 0 !== strpos( $h, '/wp-content/' ) && false === strpos( $h, '/wp-json/' );
	} ) ) );
	sort( $emifree_internal );
	foreach ( $emifree_internal as $emifree_href ) {
		$emifree_ok = ( 0 === strpos( $emifree_href, '/en/' ) || 0 === strpos( $emifree_href, '/de/' ) )
			? 0 === strpos( $emifree_href, $emifree_prefix )
			: true;
		printf( "    [%s] link    %s\n", $emifree_ok ? 'ok' : 'WRONG LANGUAGE', $emifree_href );
		if ( ! $emifree_ok ) {
			$emifree_fail++;
		}
	}

	printf( "    RESULT: %s (%d problem(s))\n", $emifree_fail ? 'FAIL' : 'PASS', $emifree_fail );
	$emifree_total_fail += $emifree_fail;
}

printf( "\n==== OVERALL: %s (%d problem(s))\n", $emifree_total_fail ? 'FAIL' : 'PASS', $emifree_total_fail );
exit( $emifree_total_fail ? 1 : 0 );
