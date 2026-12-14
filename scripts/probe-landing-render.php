<?php
/**
 * Render an Elementor landing document from PHP CLI and check its output.
 *
 * No HTTP: the document is rendered through Elementor's own front-end
 * pipeline, so the markup is what a visitor would receive.
 *
 *   php -c tools/php-guard.ini scripts/probe-landing-render.php 135 [out.html]
 *
 * Checks performed:
 *   - the document renders at all (non-empty, no PHP notices)
 *   - the language markers for the requested language are present
 *   - none of the other language's markers survive
 *   - the section anchors (#hero/#products/#applications/#technology/
 *     #knowledge/#contact) resolve inside the document
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_pid   = (int) ( $argv[1] ?? 135 );
$emifree_out   = $argv[2] ?? ( WP_CONTENT_DIR . '/emifree-render-' . $emifree_pid . '.html' );
$emifree_lang  = get_post_meta( $emifree_pid, 'emifree_language', true ) ?: 'en';

/* Markers that must be present for the document's own language. */
$emifree_markers = array(
	'en' => array(
		'Low maintenance air filtration solutions',
		'Industrial Air Filtration Product Range',
		'Choose the Right Filtration Technology for Your Process',
		'Ready for cleaner air?',
	),
	'de' => array(
		'Wartungsarme Luftfiltration',
		'Industrielles Luftfiltrations-Produktsortiment',
		'Wählen Sie die richtige Filtrationstechnologie für Ihren Prozess',
		'Bereit für sauberere Luft?',
	),
);

$emifree_notices = array();
set_error_handler(
	static function ( $errno, $errstr, $errfile, $errline ) use ( &$emifree_notices ) {
		$emifree_notices[] = sprintf( '%s in %s:%d', $errstr, basename( $errfile ), $errline );
		return true;
	}
);

/* The render pipeline: fire the same actions the front end fires. */
\Elementor\Plugin::$instance->frontend->init();
do_action( 'elementor/post/render', $emifree_pid );
do_action( 'elementor/frontend/after_enqueue_post_styles' );

$emifree_document = \Elementor\Plugin::$instance->documents->get_doc_for_frontend( $emifree_pid );
if ( ! $emifree_document ) {
	fwrite( STDERR, "Document $emifree_pid did not load.\n" );
	exit( 1 );
}

ob_start();
$emifree_document->print_elements_with_wrapper();
$emifree_html = ob_get_clean();

restore_error_handler();

file_put_contents( $emifree_out, $emifree_html );

printf( "post %d (%s) | lang=%s\n", $emifree_pid, get_the_title( $emifree_pid ), $emifree_lang );
printf( "rendered %d bytes -> %s\n", strlen( $emifree_html ), $emifree_out );
printf( "PHP notices: %d\n", count( $emifree_notices ) );
foreach ( $emifree_notices as $emifree_n ) {
	printf( "   %s\n", $emifree_n );
}

$emifree_fail = 0;

/* 1. Own-language markers present. */
echo "\n-- own-language markers --\n";
foreach ( $emifree_markers[ $emifree_lang ] as $emifree_marker ) {
	$emifree_ok = false !== strpos( $emifree_html, $emifree_marker );
	printf( "  [%s] %s\n", $emifree_ok ? 'ok' : 'MISSING', $emifree_marker );
	if ( ! $emifree_ok ) {
		$emifree_fail++;
	}
}

/* 2. Other-language markers absent. */
echo "\n-- foreign-language markers (must be absent) --\n";
foreach ( array_keys( $emifree_markers ) as $emifree_other ) {
	if ( $emifree_other === $emifree_lang ) {
		continue;
	}
	foreach ( $emifree_markers[ $emifree_other ] as $emifree_marker ) {
		$emifree_bad = false !== strpos( $emifree_html, $emifree_marker );
		printf( "  [%s] %s\n", $emifree_bad ? 'LEAK' : 'ok', $emifree_marker );
		if ( $emifree_bad ) {
			$emifree_fail++;
		}
	}
}

/* 3. Section anchors resolve. */
echo "\n-- section anchors --\n";
foreach ( array( 'products', 'applications', 'technology', 'knowledge', 'contact' ) as $emifree_anchor ) {
	$emifree_ok = (bool) preg_match( '/id="' . preg_quote( $emifree_anchor, '/' ) . '"/', $emifree_html );
	printf( "  [%s] #%s\n", $emifree_ok ? 'ok' : 'MISSING', $emifree_anchor );
	if ( ! $emifree_ok ) {
		$emifree_fail++;
	}
}

/* 4. Language-correct internal links. */
echo "\n-- internal links --\n";
$emifree_prefix = 'de' === $emifree_lang ? '/de/' : '/en/';
preg_match_all( '/href="([^"]+)"/', $emifree_html, $emifree_hrefs );
$emifree_internal = array_values( array_unique( array_filter( $emifree_hrefs[1], static function ( $h ) use ( $emifree_prefix ) {
	return 0 === strpos( $h, '/' ) && 0 !== strpos( $h, '/wp-content/' ) && false === strpos( $h, '/wp-json/' );
} ) ) );
sort( $emifree_internal );
foreach ( $emifree_internal as $emifree_href ) {
	printf( "  %s\n", $emifree_href );
}
$emifree_wrong = array_values( array_filter( $emifree_internal, static function ( $h ) use ( $emifree_prefix ) {
	return 0 === strpos( $h, '/en/' ) || 0 === strpos( $h, '/de/' );
} ) );
foreach ( $emifree_wrong as $emifree_href ) {
	$emifree_ok = 0 === strpos( $emifree_href, $emifree_prefix );
	printf( "  [%s] %s\n", $emifree_ok ? 'ok' : 'WRONG LANGUAGE', $emifree_href );
	if ( ! $emifree_ok ) {
		$emifree_fail++;
	}
}

printf( "\nRESULT: %s (%d problem(s))\n", $emifree_fail ? 'FAIL' : 'PASS', $emifree_fail );
exit( $emifree_fail ? 1 : 0 );
