<?php
/**
 * Render a landing route (/en/ or /de/) end to end, without HTTP.
 *
 *   php -c tools/php-guard.ini scripts/probe-landing-route.php en
 *   php -c tools/php-guard.ini scripts/probe-landing-route.php de
 *   php -c tools/php-guard.ini scripts/probe-landing-route.php en fallback
 *
 * The probe fakes the request, boots WordPress' own query, lets the
 * theme's template_redirect dispatcher pick the template, and renders
 * it — the same sequence wp-includes/template-loader.php performs.
 *
 * Two modes:
 *
 *   elementor (default) — the language has an Elementor document, so the
 *     route must serve it. Checks:
 *       - the route resolves to the Elementor shim (front-page-elementor.php)
 *         and not to the PHP landing page;
 *       - the document is rendered, wrapped in Elementor's .elementor box
 *         (the atomic stylesheet is `.elementor .e-<hash> { … }`, so both
 *         the stylesheet and the wrapper are mandatory);
 *       - the document's stylesheet is enqueued in <head>;
 *       - the German route renders the German header and the German copy,
 *         the English route the English ones;
 *       - the language-correct internal links are in the markup.
 *
 *   fallback — the language has NO Elementor document (forced with a
 *     filter), so the route must fall back to the PHP landing page and
 *     still render real content.
 */

define( 'WP_USE_THEMES', false );

$emifree_lang = ( isset( $argv[1] ) && 'de' === $argv[1] ) ? 'de' : 'en';
$emifree_mode = ( isset( $argv[2] ) && 'fallback' === $argv[2] ) ? 'fallback' : 'elementor';
$emifree_path = '/' . $emifree_lang . '/';

$_SERVER['REQUEST_URI']    = $emifree_path;
$_SERVER['REQUEST_METHOD'] = 'GET';
$_SERVER['HTTP_HOST']      = 'localhost';
$_SERVER['SERVER_NAME']    = 'localhost';
$_SERVER['SERVER_PORT']    = '80';
$_SERVER['HTTPS']          = '';
$_SERVER['SCRIPT_NAME']    = '/index.php';
$_SERVER['PHP_SELF']       = '/index.php';

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

// Now that the site URL is known, point the fake request at it.
$emifree_host = wp_parse_url( home_url(), PHP_URL_HOST );
if ( $emifree_host ) {
	$_SERVER['HTTP_HOST']   = $emifree_host;
	$_SERVER['SERVER_NAME'] = $emifree_host;
}

// Fallback mode: pretend the language has no Elementor document.
if ( 'fallback' === $emifree_mode ) {
	add_filter(
		'emifree_landing_elementor_document_id',
		static function () {
			return 0;
		},
		99
	);
}

// Run the real query: the rewrite rule `^en/?$` has to resolve to
// index.php?emifree_homepage_lang=en for the dispatcher to fire.
wp();

// template-loader.php fires template_redirect before it resolves the
// template — that is where the theme's dispatcher swaps in the
// Elementor shim, so the probe has to fire it too.
do_action( 'template_redirect' );

printf( "mode               : %s\n", $emifree_mode );
printf( "request            : %s\n", $emifree_path );
printf( "query var          : %s\n", get_query_var( 'emifree_homepage_lang' ) ?: '(unset)' );
printf( "is_home            : %s\n", is_home() ? 'yes' : 'no' );
printf( "is_front_page      : %s\n", is_front_page() ? 'yes' : 'no' );

// Resolve the template the way wp-includes/template-loader.php does:
// the conditional loop first, then the `template_include` filter — which
// is where the theme's dispatcher swaps in the Elementor shim.
$emifree_tag_templates = array(
	'is_embed'             => 'get_embed_template',
	'is_404'               => 'get_404_template',
	'is_search'            => 'get_search_template',
	'is_front_page'        => 'get_front_page_template',
	'is_home'              => 'get_home_template',
	'is_privacy_policy'    => 'get_privacy_policy_template',
	'is_post_type_archive' => 'get_post_type_archive_template',
	'is_tax'               => 'get_taxonomy_template',
	'is_attachment'        => 'get_attachment_template',
	'is_single'            => 'get_single_template',
	'is_page'              => 'get_page_template',
	'is_singular'          => 'get_singular_template',
	'is_category'          => 'get_category_template',
	'is_tag'               => 'get_tag_template',
	'is_author'            => 'get_author_template',
	'is_date'              => 'get_date_template',
	'is_archive'           => 'get_archive_template',
);
$emifree_template = false;
$emifree_from    = '';
foreach ( $emifree_tag_templates as $emifree_tag => $emifree_getter ) {
	if ( call_user_func( $emifree_tag ) ) {
		$emifree_template = call_user_func( $emifree_getter );
		$emifree_from     = $emifree_tag;
	}
	if ( $emifree_template ) {
		break;
	}
}
if ( ! $emifree_template ) {
	$emifree_template = get_index_template();
	$emifree_from     = 'index';
}
$emifree_before_filter = basename( $emifree_template );
$emifree_template      = apply_filters( 'template_include', $emifree_template );
printf(
	"template           : %s (from %s, hierarchy gave %s)\n",
	basename( $emifree_template ),
	$emifree_from,
	$emifree_before_filter
);

$emifree_fail = 0;

$emifree_expected_template = ( 'fallback' === $emifree_mode )
	? ( 'de' === $emifree_lang ? 'front-page-de.php' : 'front-page.php' )
	: 'front-page-elementor.php';

if ( $emifree_expected_template !== basename( $emifree_template ) ) {
	printf( "    [FAIL] expected %s.\n", $emifree_expected_template );
	$emifree_fail++;
} else {
	printf( "    [ok]   the route resolves to %s.\n", $emifree_expected_template );
}

// Render the template the way template-loader.php does.
ob_start();
require $emifree_template;
$emifree_html = ob_get_clean();

printf( "rendered           : %d bytes\n", strlen( $emifree_html ) );

/* 1. Elementor wrapper — the atomic stylesheet needs this ancestor. */
$emifree_has_wrapper = false !== strpos( $emifree_html, 'class="elementor elementor-' );
if ( 'fallback' === $emifree_mode ) {
	printf( "    [%s] no elementor wrapper (PHP fallback)\n", $emifree_has_wrapper ? 'UNEXPECTED' : 'ok' );
	if ( $emifree_has_wrapper ) {
		$emifree_fail++;
	}
} else {
	printf( "    [%s] elementor wrapper\n", $emifree_has_wrapper ? 'ok' : 'MISSING' );
	if ( ! $emifree_has_wrapper ) {
		$emifree_fail++;
	}
}

/* 2. The document's stylesheet is in <head>. */
$emifree_css = preg_match_all( '/local-(\d+)-frontend-(desktop|tablet|mobile)\.css/', $emifree_html, $emifree_css_hits );
if ( 'fallback' === $emifree_mode ) {
	printf( "    [%s] no atomic stylesheet (PHP fallback)\n", $emifree_css ? 'UNEXPECTED' : 'ok' );
	if ( $emifree_css ) {
		$emifree_fail++;
	}
} else {
	printf(
		"    [%s] atomic stylesheet(s): %s\n",
		$emifree_css ? 'ok' : 'MISSING',
		implode( ', ', $emifree_css_hits[0] )
	);
	if ( ! $emifree_css ) {
		$emifree_fail++;
	}
}

/* 3. Language-correct copy.
 *
 * The contact heading is one string in the Elementor document
 * ("Ready for cleaner air?") but two in the PHP fallback
 * ("Ready for <span>cleaner air?</span>"), so the marker differs. */
$emifree_markers = ( 'fallback' === $emifree_mode )
	? array(
		'en' => array( 'Low maintenance air filtration solutions', 'cleaner air?' ),
		'de' => array( 'Wartungsarme Luftfiltration', 'sauberere Luft?' ),
	)
	: array(
		'en' => array( 'Low maintenance air filtration solutions', 'Ready for cleaner air?' ),
		'de' => array( 'Wartungsarme Luftfiltration', 'Bereit für sauberere Luft?' ),
	);
foreach ( $emifree_markers[ $emifree_lang ] as $emifree_marker ) {
	$emifree_ok = false !== strpos( $emifree_html, $emifree_marker );
	printf( "    [%s] own copy    %s\n", $emifree_ok ? 'ok' : 'MISSING', $emifree_marker );
	if ( ! $emifree_ok ) {
		$emifree_fail++;
	}
}
foreach ( $emifree_markers as $emifree_other => $emifree_set ) {
	if ( $emifree_other === $emifree_lang ) {
		continue;
	}
	foreach ( $emifree_set as $emifree_marker ) {
		$emifree_bad = false !== strpos( $emifree_html, $emifree_marker );
		printf( "    [%s] foreign copy %s\n", $emifree_bad ? 'LEAK' : 'ok', $emifree_marker );
		if ( $emifree_bad ) {
			$emifree_fail++;
		}
	}
}

/* 4. The header is the one of this language. */
$emifree_header_de = false !== strpos( $emifree_html, 'aria-label="Primär"' );
printf(
	"    [%s] header language (%s)\n",
	( 'de' === $emifree_lang ) === $emifree_header_de ? 'ok' : 'WRONG',
	$emifree_header_de ? 'German' : 'English'
);
if ( ( 'de' === $emifree_lang ) !== $emifree_header_de ) {
	$emifree_fail++;
}

/* 5. Language-correct internal links. */
$emifree_prefix = '/' . $emifree_lang . '/';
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

printf( "\nRESULT: %s (%d problem(s))\n", $emifree_fail ? 'FAIL' : 'PASS', $emifree_fail );
exit( $emifree_fail ? 1 : 0 );
