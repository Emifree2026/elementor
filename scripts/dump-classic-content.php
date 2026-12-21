<?php
/**
 * Extract the CLASSIC theme's content as normalized JSON.
 *
 *   php -c tools/php-guard.ini scripts/dump-classic-content.php > /tmp/classic.json
 *   node tools/drift-gate.mjs /tmp/classic.json
 *
 * WHY
 * ---
 * The classic PHP theme is the specification. The Elementor pipeline is a
 * transcription of it, transcribed BY HAND. Hand transcriptions rot: the
 * Technology section was cut down on 2026-12-01 and re-cut on 2026-12-07, the
 * Spanish tree appeared on 2026-12-09, and neither reached pipeline/src/.
 * Nothing failed loudly — each task verified "my slice is right" while the
 * site moved underneath it.
 *
 * This script is the gate's input side. It reads the classic theme's OWN data
 * functions — the same ones the live templates call — and emits them as JSON,
 * so the pipeline can be diffed against the source of truth.
 *
 * HOW
 * ---
 * The classic data modules need only a handful of WordPress functions
 * (home_url, esc_html, esc_attr, __, get_template_directory). Rather than
 * booting WordPress — which needs the site running, and which would fail with
 * an opaque database error — this script stubs those functions and includes the
 * modules directly. It therefore runs even when the classic site is stopped,
 * which is the common case.
 *
 * Only pure-data modules are extracted. Modules that read the database
 * (knowledge.php: blog posts, catalogue PDFs) are skipped and reported, because
 * their content is WordPress content rather than theme copy.
 *
 * @package Emifree_Elementor
 */

declare( strict_types = 1 );

/**
 * The classic theme's directory, from specs/environment.json.
 *
 * Read from the environment config rather than hardcoded, so the gate follows
 * the theme if its location changes.
 *
 * @return string
 */
function emifree_classic_theme_dir(): string {
	$config = json_decode(
		(string) file_get_contents( dirname( __DIR__ ) . '/specs/environment.json' ),
		true
	);
	if ( ! is_array( $config ) || ! isset( $config['sites']['classic']['themeDir'] ) ) {
		fwrite( STDERR, "environment.json does not describe the classic site\n" );
		exit( 2 );
	}
	$dir = $config['sites']['classic']['themeDir'];
	if ( 0 === strpos( $dir, '~/' ) || 0 === strpos( $dir, '~\\' ) ) {
		$dir = getenv( 'USERPROFILE' ) . substr( $dir, 1 );
	}
	return rtrim( str_replace( '\\', '/', $dir ), '/' );
}

/**
 * Stub the WordPress functions the classic data modules call.
 *
 * These return deliberately inert values: the gate compares the theme's COPY
 * against the pipeline's copy, and a stubbed home_url() would otherwise inject
 * a machine-specific path into every comparison.
 */
function home_url( $path = '' ): string {
	return 'https://example.invalid' . $path;
}
function get_template_directory(): string {
	global $emifree_theme_dir;
	return $emifree_theme_dir;
}
function get_template_directory_uri(): string {
	return 'https://example.invalid/wp-content/themes/emifree-landing';
}
function esc_html( $s ) {
	return htmlspecialchars( (string) $s, ENT_QUOTES, 'UTF-8' );
}
function esc_attr( $s ) {
	return htmlspecialchars( (string) $s, ENT_QUOTES, 'UTF-8' );
}
function wp_kses_post( $s ) {
	return (string) $s;
}
/**
 * Strip every tag, leaving the text content.
 *
 * @param string $s Markup.
 * @return string
 */
function wp_strip_all_tags( $s ) {
	$s = preg_replace( '@<(script|style)[^>]*?>.*?</\\1>@si', '', (string) $s );
	return trim( strip_tags( (string) $s ) );
}
function __( $s, $domain = null ) {
	return $s;
}
function _e( $s, $domain = null ) {
	echo $s;
}
function apply_filters( $tag, $value ) {
	return $value;
}
function get_option( $name, $default = false ) {
	return $default;
}
function get_bloginfo( $what = '', $filter = 'raw' ) {
	return '';
}
function get_post( $p = null ) {
	return null;
}
function get_search_form( $args = array() ) {
	return '';
}
function wp_get_attachment_url( $id ) {
	return '';
}
function is_wp_error( $thing ) {
	return false;
}

$emifree_theme_dir = emifree_classic_theme_dir();

if ( ! is_dir( $emifree_theme_dir ) ) {
	fwrite( STDERR, "classic theme not found at {$emifree_theme_dir}\n" );
	exit( 2 );
}

define( 'ABSPATH', $emifree_theme_dir . '/' );

/**
 * The modules to extract, and the function that carries each one's data.
 *
 * 'skip' marks a module that reads the database — its content is WordPress
 * content (posts, catalogue files), not theme copy, so it is not part of the
 * transcription the pipeline performs.
 */
$emifree_modules = array(
	'hero'         => array( 'file' => 'inc/hero.php', 'fn' => 'emifree_hero_data' ),
	'technology'   => array( 'file' => 'inc/technology.php', 'fn' => 'emifree_technologies' ),
	'applications' => array( 'file' => 'inc/applications.php', 'fn' => 'emifree_applications' ),
	'contact'      => array( 'file' => 'inc/contact.php', 'fn' => 'emifree_contact_info' ),
	'nav'          => array( 'file' => 'inc/nav.php', 'fn' => 'emifree_nav_items' ),
);

$emifree_skipped = array(
	'knowledge-posts' => 'inc/knowledge.php — the blog-post query reads WordPress content, not theme copy',
	'products'        => 'inc/products-page-helpers.php — per-product copy; see the product extractors below',
);

$emifree_out = array();

/*
 * The catalogue PDFs are PURE DATA — a literal array with no database call
 * — so the catalogue's copy (titles and file sizes) is part of the
 * specification and has to be compared. The blog-post query in the same file
 * DOES read the database, so that part stays skipped.
 */
$emifree_knowledge_php = $emifree_theme_dir . '/inc/knowledge.php';
if ( is_readable( $emifree_knowledge_php ) ) {
	require_once $emifree_knowledge_php;
	if ( function_exists( 'emifree_catalog_pdfs' ) ) {
		$emifree_out['catalogue'] = emifree_catalog_pdfs();
	}
}

foreach ( $emifree_modules as $key => $spec ) {
	$path = $emifree_theme_dir . '/' . $spec['file'];
	if ( ! is_readable( $path ) ) {
		fwrite( STDERR, "missing module: {$spec['file']}\n" );
		exit( 2 );
	}
	require_once $path;

	if ( ! function_exists( $spec['fn'] ) ) {
		fwrite( STDERR, "module {$spec['file']} does not define {$spec['fn']}()\n" );
		exit( 2 );
	}
	$emifree_out[ $key ] = call_user_func( $spec['fn'] );
}

// The product pages: the per-product copy the pipeline transcribes into
// product-content.mjs / product-content-de.mjs.
//
// The classic helpers take a language argument ('en' default, 'de'), so each
// line is extracted twice — once per language — matching the pipeline's
// separate EN and DE product modules.
$emifree_helpers = $emifree_theme_dir . '/inc/products-page-helpers.php';
if ( is_readable( $emifree_helpers ) ) {
	require_once $emifree_helpers;
	$emifree_products = array();
	foreach ( array( 'en', 'de' ) as $emifree_lang ) {
		foreach ( array( 'mechanical', 'electrostatic', 'dust' ) as $emifree_line ) {
			$emifree_line_data = array();
			foreach ( array( 'gallery', 'specs_rows', 'applications', 'cta', 'quotation_heading', 'quotation_intro' ) as $emifree_part ) {
				$emifree_fn = "emifree_get_{$emifree_line}_{$emifree_part}";
				if ( ! function_exists( $emifree_fn ) ) {
					continue;
				}
				$emifree_ref = new ReflectionFunction( $emifree_fn );
				// Only pass the language when the helper accepts one.
				$emifree_args = array();
				foreach ( $emifree_ref->getParameters() as $emifree_param ) {
					if ( 'emifree_lang' === $emifree_param->getName() ) {
						$emifree_args[] = $emifree_lang;
					}
				}
				$emifree_line_data[ $emifree_part ] = call_user_func_array( $emifree_fn, $emifree_args );
			}
			// The electrostatic line carries two extras the other two do not.
			foreach ( array( 'filtration_principle', 'warranty_badge', 'dimension_images', 'performance_curves' ) as $emifree_part ) {
				$emifree_fn = "emifree_get_{$emifree_line}_{$emifree_part}";
				if ( ! function_exists( $emifree_fn ) ) {
					continue;
				}
				$emifree_ref = new ReflectionFunction( $emifree_fn );
				$emifree_args = array();
				foreach ( $emifree_ref->getParameters() as $emifree_param ) {
					if ( 'emifree_lang' === $emifree_param->getName() ) {
						$emifree_args[] = $emifree_lang;
					}
				}
				$emifree_line_data[ $emifree_part ] = call_user_func_array( $emifree_fn, $emifree_args );
			}
			if ( $emifree_line_data ) {
				$emifree_key              = 'en' === $emifree_lang ? $emifree_line : "{$emifree_line}-{$emifree_lang}";
				$emifree_products[ $emifree_key ] = $emifree_line_data;
			}
		}
	}
	if ( $emifree_products ) {
		$emifree_out['products'] = $emifree_products;
	}
}

// The section HEADINGS and CTA labels are not in the data functions — they
// are literals inside the section templates. Without them the gate would
// report every heading as "only in the pipeline", which is exactly the noise
// that makes a gate unusable.
//
// Each section's template is scanned for its literal text, so the two sides
// are compared over the same surface: the copy the visitor actually reads.
$emifree_templates = array(
	'hero'         => 'template-parts/section-hero.php',
	'hero-de'      => 'template-parts/section-hero-de.php',
	'hero-es'      => 'template-parts/section-hero-es.php',
	'products'     => 'template-parts/section-products.php',
	'products-de'  => 'template-parts/section-products-de.php',
	'products-es'  => 'template-parts/section-products-es.php',
	'applications' => 'template-parts/section-applications.php',
	'applications-de' => 'template-parts/section-applications-de.php',
	'applications-es' => 'template-parts/section-applications-es.php',
	'technology'   => 'template-parts/section-technology.php',
	'technology-de' => 'template-parts/section-technology-de.php',
	'technology-es' => 'template-parts/section-technology-es.php',
	'knowledge'    => 'template-parts/section-knowledge.php',
	'knowledge-de' => 'template-parts/section-knowledge-de.php',
	'knowledge-es' => 'template-parts/section-knowledge-es.php',
	/*
	 * The Knowledge HUB's own pages (page-knowledge-insights.php and
	 * friends) are SEPARATE ROUTES with their own copy. The landing section
	 * renders none of it — verified: section-knowledge.php does not include
	 * any of them. So their copy is NOT part of the landing page's
	 * specification, and comparing it against the landing module would
	 * report every hub string as landing drift.
	 *
	 * They are therefore not extracted. The hub's copy that the landing
	 * page DOES reference — the "View All Articles" link, the "Open Our
	 * Free Engineering Tools" CTA, the "Product Brochures" heading — lives
	 * in the same files, and the catalogue PDF list is pure data that IS
	 * compared (see the 'catalogue' section).
	 */
	'contact'      => 'template-parts/section-contact.php',
	'contact-de'   => 'template-parts/section-contact-de.php',
	'contact-es'   => 'template-parts/section-contact-es.php',
);

$emifree_template_literals = array();

foreach ( $emifree_templates as $key => $rel ) {
	$path = $emifree_theme_dir . '/' . $rel;
	if ( ! is_readable( $path ) ) {
		continue;
	}
	$src = file_get_contents( $path );

	/*
	 * Extract the text of each block-level element separately.
	 *
	 * A template's copy is split across its markup: a heading in an <h2>, a
	 * lead in a <p>, a CTA in an <a>. Splitting the file by LINE would glue a
	 * heading to the paragraph below it and produce blobs that match nothing
	 * on the pipeline side. Extracting per element gives one string per piece
	 * of copy, which is the same granularity the pipeline stores it at.
	 */
	$src = preg_replace( '#<!--.*?-->#s', ' ', $src );

	/*
	 * The inline PHP arrays carry copy too — the Knowledge section's stats
	 * ("500+", "Clients Worldwide"), its mission values, the catalogue
	 * entries. They are stripped along with the PHP blocks, so without this
	 * pass the gate would report every one of them as "the classic dropped
	 * it", which is the opposite of the truth.
	 *
	 * Two shapes are taken:
	 *   'key' => 'text'   a keyed value (the stats, the mission values)
	 *   'text',           a BARE value in a list (the clients strip)
	 *
	 * Nested arrays and function calls are skipped — they are structure,
	 * not copy.
	 */
	if ( preg_match_all( "/'([a-z_]+)'\s*=>\s*'((?:[^'\\\\]|\\\\.)*)'/i", (string) $src, $emifree_pairs, PREG_SET_ORDER ) ) {
		foreach ( $emifree_pairs as $emifree_pair ) {
			$emifree_value = wp_strip_all_tags( $emifree_pair[2] );
			$emifree_value = html_entity_decode( $emifree_value, ENT_QUOTES, 'UTF-8' );
			$emifree_value = trim( preg_replace( '/\s+/', ' ', $emifree_value ) );
			// The cap has to clear a real sentence. The Knowledge section's
			// HEPA excerpt is ~220 characters, and at the old 160 cap it was
			// dropped SILENTLY — so the gate reported the pipeline's copy as
			// "the site dropped it" when the site still has it.
			if ( '' === $emifree_value || strlen( $emifree_value ) > 400 ) {
				continue;
			}
			$emifree_template_literals[ $key ][] = $emifree_value;
		}
	}

	// A bare list of strings: 'Mercedes-Benz', 'BMW', 'General Motors', …
	// The clients strip and the logo row are plain lists, not keyed values.
	// The value must look like COPY — a short phrase with no markup, no
	// path and no punctuation soup — or it is a fragment of some other
	// construct that happens to be a quoted string.
	if ( preg_match_all( "/^\s*'((?:[^'\\\\<>]|\\\\.){3,60})',\s*$/m", (string) $src, $emifree_bare, PREG_SET_ORDER ) ) {
		foreach ( $emifree_bare as $emifree_item ) {
			$emifree_value = wp_strip_all_tags( $emifree_item[1] );
			$emifree_value = html_entity_decode( $emifree_value, ENT_QUOTES, 'UTF-8' );
			$emifree_value = trim( preg_replace( '/\s+/', ' ', $emifree_value ) );
			if ( '' === $emifree_value ) {
				continue;
			}
			// Copy-like: letters and spaces, maybe a hyphen or an ampersand.
			if ( ! preg_match( "/^[A-Za-z0-9][A-Za-z0-9 &.,'’()\\/-]*$/u", $emifree_value ) ) {
				continue;
			}
			$emifree_template_literals[ $key ][] = $emifree_value;
		}
	}

	/*
	 * A TRANSLATED string is copy too.
	 *
	 * The hero's chips carry an aria suffix the template sets with
	 * `__( 'see the technology behind it', 'emifree-landing' )` — the string
	 * is in the source, but not in a data array and not in the markup, so
	 * the keyed-value pass and the element-text pass both miss it. Without
	 * this the gate reported the pipeline's copy as "the site dropped it"
	 * when the site still has it.
	 */
	if ( preg_match_all( "/__\(\s*'((?:[^'\\\\]|\\\\.){3,160})'\s*,\s*'[^']*'\s*\)/", (string) $src, $emifree_translated, PREG_SET_ORDER ) ) {
		foreach ( $emifree_translated as $emifree_match ) {
			$emifree_value = html_entity_decode( $emifree_match[1], ENT_QUOTES, 'UTF-8' );
			$emifree_value = trim( preg_replace( '/\s+/', ' ', $emifree_value ) );
			if ( '' === $emifree_value || ! preg_match( '/[\p{L}\p{N}]/u', $emifree_value ) ) {
				continue;
			}
			$emifree_template_literals[ $key ][] = $emifree_value;
		}
	}

	// The PHP comments are NOT copy. A comment often QUOTES the visible
	// string ("the \"View All Articles\" button"), and taking it would
	// report a button that was removed as still present.
	//
	// ORDER MATTERS. The PHP blocks are removed FIRST, because the `//`
	// stripper would otherwise eat the tag that CLOSES a PHP block — a line
	// that ends with a phpcs:ignore comment loses its closing tag, the
	// block stays open, and the next PHP block merges with it — so the
	// removal regex swallows the MARKUP between the two blocks. On the
	// Knowledge section that hid "Featured Articles", "Free Calculators"
	// and "Read article", and the gate reported them as "only in the
	// pipeline" when the classic has them.
	$src = preg_replace( '#<\?php.*?\?>#s', ' ', (string) $src );
	$src = preg_replace( '#/\*.*?\*/#s', ' ', (string) $src );
	$src = preg_replace( '#//[^\n]*#', ' ', (string) $src );

	if ( preg_match_all(
		'#<(h1|h2|h3|h4|p|li|a|button|span|figcaption|blockquote)\b[^>]*>(.*?)</\1>#is',
		(string) $src,
		$matches,
		PREG_SET_ORDER
	) ) {
		foreach ( $matches as $m ) {
			// An inline SVG icon inside a heading contributes no copy. Left in
			// place it glues itself to the text around it ("Read article
			// Based in Berlin, Germany ..."), which matches nothing on the
			// pipeline side.
			$inner = preg_replace( '#<svg\b.*?</svg>#is', ' ', $m[2] );
			$inner = wp_strip_all_tags( (string) $inner );
			$inner = html_entity_decode( $inner, ENT_QUOTES, 'UTF-8' );
			$inner = trim( preg_replace( '/\s+/', ' ', $inner ) );
			if ( '' === $inner ) {
				continue;
			}
			/*
			 * A fragment with no letter or digit is not copy.
			 *
			 * The applications template renders the SEO question as
			 *
			 *     &ldquo;<?php echo esc_html( $emifree_app['question'] ); ?>&rdquo;
			 *
			 * so removing the PHP leaves the two curly quotes on their own
			 * — a fragment the pipeline can never contain, because its
			 * question string carries the quotes AND the text. Without this
			 * rule the gate reports "“ ”" as copy the pipeline is missing.
			 */
			if ( ! preg_match( '/[\p{L}\p{N}]/u', $inner ) ) {
				continue;
			}
			$emifree_template_literals[ $key ][] = $inner;
		}
	}

	/*
	 * An `alt` attribute is COPY too — it is what a screen reader reads and
	 * what shows when the image fails to load. The German knowledge
	 * template's own alt ("Standort Berlin") lives in the markup, not in a
	 * data array, so without this pass the gate reported the pipeline's
	 * copy as "the site dropped it" when the site still has it.
	 */
	if ( preg_match_all( '/\salt="([^"]{2,300})"/i', (string) $src, $emifree_alts, PREG_SET_ORDER ) ) {
		foreach ( $emifree_alts as $emifree_alt ) {
			$emifree_value = html_entity_decode( $emifree_alt[1], ENT_QUOTES, 'UTF-8' );
			$emifree_value = trim( preg_replace( '/\s+/', ' ', $emifree_value ) );
			if ( '' === $emifree_value ) {
				continue;
			}
			$emifree_template_literals[ $key ][] = $emifree_value;
		}
	}
}

if ( $emifree_template_literals ) {
	$emifree_out['templates'] = $emifree_template_literals;
}

$emifree_out['_meta'] = array(
	'theme_dir' => $emifree_theme_dir,
	'skipped'    => $emifree_skipped,
	'sections'   => array_keys( $emifree_out ),
);

echo json_encode( $emifree_out, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
echo "\n";
