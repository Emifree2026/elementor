<?php
/**
 * Prove that the ?emifree_bridge_test=1 debug endpoint is retired (card 1.3).
 *
 *   php -c tools/php-guard.ini scripts/probe-bridge-test-retired.php
 *
 * The probe answers, without a single HTTP request:
 *
 *   1. the function emifree_bridge_dev_test_handler() no longer exists;
 *   2. it is no longer registered on template_redirect;
 *   3. the [emifree_contact_form] shortcode still works — only the debug
 *      endpoint was retired, nothing else in the plugin;
 *   4. the plugin file carries no wp_print_scripts(), no do_shortcode() and
 *      no "emifree-elementor-bridge test" string any more;
 *   5. the BEHAVIOUR is right: a request to /?emifree_bridge_test=1 never
 *      renders the test page.
 *
 * On the behaviour, the measured reality is:
 *
 *   - without an emifree_lang cookie the bare homepage is a 301 to /de/.
 *     The theme's emifree_maybe_redirect_home_to_de() sits on template_redirect
 *     at priority 5 and calls exit(), so it wins over everything registered
 *     later. The plugin's handler used to sit at priority 10 and never ran.
 *   - with emifree_lang=en the request falls through to the ordinary front
 *     page.
 *
 * Either way the response must NOT be the debug page. The discriminator is
 * the EXACT title tag: the old 403 page carried the phrase "the
 * emifree-elementor-bridge test endpoint requires the manage_options
 * capability" in its message, so a bare grep for "emifree-elementor-bridge
 * test" is a false positive.
 *
 * Three behavioural cases, covering every row of the measured reachability
 * matrix:
 *
 *   (b) anonymous + emifree_lang=en — the old 403 path.
 *   (c) administrator + emifree_lang=en — the ONLY row that ever rendered
 *       the debug page (200). Exercised so the probe covers the path that
 *       actually leaked, not just the one that was already blocked.
 *   (a) no cookie — the 301 to /de/.
 *
 * ORDER MATTERS — the behavioural cases run cookie-first, cookie-absent
 * second, and the reason is a hook-state invariant:
 *
 * The redirect is captured by throwing out of the `wp_redirect` filter, which
 * stops the theme's exit() from killing the CLI process. An exception thrown
 * out of WP_Hook::apply_filters() unwinds before its cleanup runs, so the
 * hook's nesting level and its per-priority iterator are left behind. A
 * LATER do_action() on the same hook still walks the priority list from the
 * top, but it runs one level deeper than it should, and `doing_action` stays
 * true. Running the throwing case LAST means no assertion ever depends on
 * that residue — and the cookie case, which runs FIRST, is measured against a
 * pristine hook chain.
 *
 * The cookie case is not vacuous: the probe asserts that the theme's
 * priority-5 redirect callback is still registered, so "no redirect" can only
 * mean "the callback ran and declined", never "the callback never ran".
 *
 * A wp_die() is intercepted the same way a redirect is: the retired
 * endpoint answered an anonymous visitor with wp_die() (that was the 403
 * "Forbidden" page), and a plain die() would end the probe mid-run with no
 * RESULT line and no failing exit code — a gate reading "EXIT 0" as "PASS"
 * would be fooled by the very defect it hunts. The wp_die handler is
 * therefore replaced with one that throws, so the mutant case reports a
 * failure and exits 1.
 */

define( 'WP_USE_THEMES', false );

/**
 * The plugin file under test.
 *
 * The plugin lives in wp-content/plugins/, outside the theme, so it is not
 * part of the theme repository.
 *
 * The environment variable EMIFREE_BRIDGE_PLUGIN overrides the path. It
 * exists for the red side of the proof only: the static checks can then be
 * pointed at a COPY of the plugin that still carries the retired handler,
 * so the red run never has to modify the live plugin file.
 */
// The plugins directory is resolved from specs/environment.json — the site
// path is not hardcoded. The STATIC checks below run BEFORE WordPress boots
// (they read the plugin file as text), so the path is resolved with
// emifree_resolve_site(), which needs no database.
require_once __DIR__ . '/../tools/wp-env.php';

$emifree_plugin_file = getenv( 'EMIFREE_BRIDGE_PLUGIN' );
if ( ! $emifree_plugin_file ) {
	$emifree_plugin_file = emifree_resolve_site( getenv( 'EMIFREE_SITE' ) ?: 'elementor' )['pluginsDir']
		. '/emifree-elementor-bridge/emifree-elementor-bridge.php';
}

$emifree_fail = 0;

/**
 * Whether the probe reached its end.
 *
 * The retired handler ended with exit(), and exit() cannot be intercepted
 * by a filter. If the handler were back, the administrator case would take
 * the PHP process down with it: the probe would stop silently, with no
 * RESULT line and no failing exit code — the same hole the wp_die()
 * interception closes for the anonymous case. The shutdown handler below
 * closes it for this one.
 */
$emifree_probe_completed = false;

register_shutdown_function(
	function () use ( &$emifree_probe_completed ) {
		if ( $emifree_probe_completed ) {
			return;
		}
		// A path that died inside an ob_start() left its buffer open.
		// Collect what is in it and print it: the buffer may hold the very
		// error that killed the process, and swallowing it would hide the
		// cause. (Collecting with ob_get_clean() and echoing the result is
		// the same as flushing, but it lets the diagnosis below look at
		// what was printed.)
		$emifree_leftover = '';
		while ( ob_get_level() > 0 ) {
			$emifree_leftover = ob_get_clean() . $emifree_leftover;
		}
		if ( '' !== $emifree_leftover ) {
			echo $emifree_leftover;
		}
		// The most likely cause of a mid-run death is the retired handler
		// being back: it ends with exit(), which no filter can intercept.
		// Say so, instead of leaving the reader to guess.
		if ( preg_match( '#<title>\s*emifree-elementor-bridge\s+test\s*</title>#i', $emifree_leftover ) ) {
			echo "\nRESULT: FAIL (the retired debug endpoint answered — the debug page title was in the response)\n";
			exit( 1 );
		}
		echo "\nRESULT: FAIL (the probe was killed mid-run — the process ended before the probe finished)\n";
		exit( 1 );
	}
);

/**
 * Print one check result and count the failures.
 *
 * @param string $label  What is being checked.
 * @param bool   $ok     Did it hold?
 * @param string $detail Extra context for the reader.
 * @return void
 */
function emifree_check( $label, $ok, $detail = '' ) {
	global $emifree_fail;
	if ( ! $ok ) {
		$emifree_fail++;
	}
	printf(
		"    [%s] %s%s\n",
		$ok ? 'ok  ' : 'FAIL',
		$label,
		'' !== $detail ? ' — ' . $detail : ''
	);
}

/**
 * The probe's copy of core's template-resolution table.
 *
 * This mirrors the $tag_templates map in wp-includes/template-loader.php:
 * the conditional -> getter mapping core walks to decide which template to
 * include. The probe needs the map to resolve the template the way core
 * would, without booting an HTTP request.
 *
 * A copy can drift from core, so it is checked against core's own source
 * on every run — see emifree_core_tag_templates() and the parity assertion
 * in the probe body. If core changes the map, the probe fails loudly
 * instead of quietly testing the wrong template.
 *
 * @return array Conditional name => template getter.
 */
function emifree_probe_tag_templates() {
	return array(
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
}

/**
 * Core's template-resolution table, read out of core's own source.
 *
 * @return array|null Conditional name => template getter, or null when
 *                    core's source could not be read or parsed.
 */
function emifree_core_tag_templates() {
	$emifree_core_file = ABSPATH . WPINC . '/template-loader.php';
	if ( ! is_readable( $emifree_core_file ) ) {
		return null;
	}
	$emifree_core = file_get_contents( $emifree_core_file );
	if ( ! preg_match( '/\$tag_templates\s*=\s*array\((.*?)\n\s*\);/s', $emifree_core, $emifree_match ) ) {
		return null;
	}
	preg_match_all(
		'/([\'"])(is_[a-z0-9_]+)\1\s*=>\s*([\'"])(get_[a-z0-9_]+_template)\3/',
		$emifree_match[1],
		$emifree_pairs,
		PREG_SET_ORDER
	);
	$emifree_table = array();
	foreach ( $emifree_pairs as $emifree_pair ) {
		$emifree_table[ $emifree_pair[2] ] = $emifree_pair[4];
	}
	return $emifree_table;
}

/**
 * The redirect the probe intercepted instead of following.
 *
 * wp_safe_redirect() applies the `wp_redirect` filter BEFORE it emits the
 * header, so throwing from that filter captures the target and keeps the
 * theme's exit() from killing the CLI process.
 */
class Emifree_Probe_Redirect extends Exception {
	/** @var string */
	public $location;
	/** @var int */
	public $status;

	public function __construct( $location, $status ) {
		parent::__construct( 'redirect' );
		$this->location = (string) $location;
		$this->status   = (int) $status;
	}
}

/**
 * The debug endpoint used to kill the request with wp_die() when the
 * visitor was not an administrator — that was the 403 "Forbidden" page.
 *
 * Left alone, that wp_die() prints the error page and ends the PHP
 * process: the probe would stop mid-run, print no RESULT line, and —
 * because die() carries no status of its own — exit 0. A gate that reads
 * "EXIT 0" as "PASS" would then be fooled by exactly the defect it is
 * looking for. So the die handler is intercepted and turned into an
 * exception: the probe survives it, reports the failure and exits
 * non-zero.
 */
class Emifree_Probe_Die extends Exception {
	/** @var string */
	public $die_message;

	public function __construct( $die_message ) {
		parent::__construct( 'wp_die' );
		$this->die_message = (string) $die_message;
	}
}

/**
 * The wp_die handler the probe installs (see Emifree_Probe_Die).
 *
 * @param string|WP_Error $message The die message.
 * @param string          $title   The page title.
 * @param array           $args    Die arguments.
 * @throws Emifree_Probe_Die Always.
 * @return void
 */
function emifree_probe_die_handler( $message, $title = '', $args = array() ) {
	if ( is_wp_error( $message ) ) {
		$message = $message->get_error_message();
	}
	throw new Emifree_Probe_Die( $message );
}

/* -------------------------------------------------------------------------
 * 1. Static checks on the plugin file — no WordPress needed.
 * ---------------------------------------------------------------------- */

echo "plugin file\n";
printf( "    %s\n", $emifree_plugin_file );

$emifree_exists = file_exists( $emifree_plugin_file );
emifree_check( 'the plugin file is present', $emifree_exists );
if ( ! $emifree_exists ) {
	printf( "\nRESULT: FAIL (%d problem(s))\n", $emifree_fail );
	exit( 1 );
}

$emifree_source = file_get_contents( $emifree_plugin_file );

// The static checks are written as patterns, not as literal strings: the
// runtime checks below (function_exists / has_action) are the authority —
// they cannot be defeated by re-formatting — but a literal grep would
// miss a re-registered handler written as add_action("template_redirect",
// ...), so the file check matches on shape too.
emifree_check(
	'the dev handler function is gone',
	! preg_match( '/function\s+emifree_bridge_dev_test_handler\b/', $emifree_source )
);
emifree_check(
	'the template_redirect registration is gone',
	! preg_match( '/add_action\s*\(\s*([\'"])template_redirect\1/', $emifree_source )
);
emifree_check(
	'wp_print_scripts() is gone',
	! preg_match( '/wp_print_scripts\s*\(/', $emifree_source )
);
emifree_check(
	'do_shortcode() is gone',
	! preg_match( '/do_shortcode\s*\(/', $emifree_source )
);
emifree_check(
	'the test page title is gone',
	! preg_match( '/emifree-elementor-bridge\s+test/i', $emifree_source )
);
emifree_check(
	'the [emifree_contact_form] shortcode is still registered',
	preg_match( '/add_shortcode\s*\(\s*([\'"])emifree_contact_form\1/', $emifree_source )
);
emifree_check(
	'the partial-path helper is still there',
	preg_match( '/function\s+emifree_bridge_contact_form_partial_path\s*\(/', $emifree_source )
);

/* -------------------------------------------------------------------------
 * 2. Boot WordPress with a faked request for the debug endpoint.
 * ---------------------------------------------------------------------- */

$_GET = array( 'emifree_bridge_test' => '1' );

$_SERVER['REQUEST_URI']    = '/?emifree_bridge_test=1';
$_SERVER['QUERY_STRING']   = 'emifree_bridge_test=1';
$_SERVER['REQUEST_METHOD'] = 'GET';
$_SERVER['HTTP_HOST']      = 'localhost';
$_SERVER['SERVER_NAME']    = 'localhost';
$_SERVER['SERVER_PORT']    = '80';
$_SERVER['HTTPS']          = '';
$_SERVER['SCRIPT_NAME']    = '/index.php';
$_SERVER['PHP_SELF']       = '/index.php';

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

/*
 * Optional mutant harness — RED SIDE OF THE PROOF ONLY.
 *
 * If the environment variable EMIFREE_PROBE_HARNESS points at a PHP file,
 * that file is included here: after WordPress is booted, before the
 * behavioural cases run. It lets the red run re-register the retired
 * handler on template_redirect, exactly as the plugin used to, WITHOUT the
 * live plugin file being modified — the handler lives in the harness
 * (a throwaway file outside the repository), not in this probe.
 *
 * The probe therefore never carries a copy of the retired handler: it
 * contains neither the debug page's title nor wp_print_scripts(), and the
 * green run is unaffected.
 */
$emifree_harness = getenv( 'EMIFREE_PROBE_HARNESS' );
if ( $emifree_harness && is_readable( $emifree_harness ) ) {
	echo "\n    (mutant harness loaded: $emifree_harness)\n";
	require $emifree_harness;
}

// Now that the site URL is known, point the fake request at it.
$emifree_host = wp_parse_url( home_url(), PHP_URL_HOST );
if ( $emifree_host ) {
	$_SERVER['HTTP_HOST']   = $emifree_host;
	$_SERVER['SERVER_NAME'] = $emifree_host;
}

// From here on, any wp_die() is turned into an exception the probe can
// report on instead of killing the process silently.
//
// The filter does not receive the die message — it receives the default
// handler name and its RETURN value is the handler wp_die() calls. So the
// filter returns the probe's handler; that handler is the one that gets
// the real message, and it throws.
add_filter(
	'wp_die_handler',
	static function () {
		return 'emifree_probe_die_handler';
	}
);

/* -------------------------------------------------------------------------
 * 3. The plugin is loaded — is anything of the debug endpoint left?
 * ---------------------------------------------------------------------- */

echo "\nplugin state\n";

emifree_check(
	'emifree_bridge_dev_test_handler() does not exist',
	false === function_exists( 'emifree_bridge_dev_test_handler' )
);
emifree_check(
	'nothing is registered on template_redirect for it',
	false === has_action( 'template_redirect', 'emifree_bridge_dev_test_handler' )
);
emifree_check(
	'[emifree_contact_form] is still a registered shortcode',
	shortcode_exists( 'emifree_contact_form' )
);
global $shortcode_tags;
// Reported as information, not as a check — the check above is the one
// that passes or fails. The old version printed a hardcoded "[ok  ]"
// here, which claimed success even when the check above had failed.
printf(
	"    shortcode callback: %s\n",
	isset( $shortcode_tags['emifree_contact_form'] ) ? $shortcode_tags['emifree_contact_form'] : '(none)'
);

/* -------------------------------------------------------------------------
 * 4. Behaviour, case (b): the emifree_lang=en cookie.
 *
 * This case runs FIRST, on a pristine hook chain. The theme's redirect is
 * skipped, so the request falls through to the ordinary front page. Render
 * it and look for the debug page.
 * ---------------------------------------------------------------------- */

echo "\nbehaviour (b) — emifree_lang=en cookie\n";

$emifree_redirect = null;
$emifree_throw    = false;

add_filter(
	'wp_redirect',
	static function ( $location, $status ) use ( &$emifree_redirect, &$emifree_throw ) {
		$emifree_redirect = array(
			'location' => (string) $location,
			'status'   => (int) $status,
		);
		if ( $emifree_throw ) {
			throw new Emifree_Probe_Redirect( $location, $status );
		}
		return $location;
	},
	10,
	2
);

// The theme's redirect callback has to be registered, otherwise "no redirect"
// in the case below could only mean "the callback never ran".
emifree_check(
	"the theme's / → /de/ redirect is registered on template_redirect at priority 5",
	5 === has_action( 'template_redirect', 'emifree_maybe_redirect_home_to_de' ),
	'priority ' . var_export( has_action( 'template_redirect', 'emifree_maybe_redirect_home_to_de' ), true )
);

$_COOKIE['emifree_lang'] = 'en';

// The real query, then the hook the plugin used to sit on.
wp();

$emifree_die = null;

try {
	do_action( 'template_redirect' );
} catch ( Emifree_Probe_Redirect $e ) {
	// Not expected in this case, but caught so the probe can report it.
} catch ( Emifree_Probe_Die $e ) {
	// The retired endpoint answered an anonymous visitor with wp_die().
	// Caught here so the probe reports the failure and exits non-zero
	// instead of dying with the error page.
	$emifree_die = $e->die_message;
}

emifree_check(
	'no redirect — the request falls through to the front page',
	null === $emifree_redirect
);

emifree_check(
	'no wp_die() — the retired endpoint did not answer',
	null === $emifree_die,
	null === $emifree_die ? '' : 'the request was killed with: ' . $emifree_die
);
if ( null !== $emifree_die ) {
	emifree_check(
		'the 403 page prose is gone',
		false === strpos( $emifree_die, 'the emifree-elementor-bridge test endpoint requires the manage_options capability' ),
		$emifree_die
	);
}

// Resolve the template the way wp-includes/template-loader.php does: the
// conditional loop first, then the `template_include` filter.
$emifree_tag_templates = emifree_probe_tag_templates();
$emifree_core_table   = emifree_core_tag_templates();

emifree_check(
	"the probe's template table still matches core's",
	is_array( $emifree_core_table ) && $emifree_core_table === $emifree_tag_templates,
	is_array( $emifree_core_table )
		? 'core has ' . count( $emifree_core_table ) . ' entries, the probe has ' . count( $emifree_tag_templates )
		: "core's template-loader.php could not be parsed"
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
$emifree_template = apply_filters( 'template_include', $emifree_template );

printf(
	"    template: %s (from %s)\n",
	basename( $emifree_template ),
	$emifree_from
);

// Which front-page template wins is NOT this probe's business. The theme
// is migrating the landing page to Elementor: once that ships, the
// theme's template_include dispatch swaps front-page.php for
// front-page-elementor.php. The probe has to keep working across that
// change — otherwise the gate fails for the wrong reason and stops being
// evidence about the retired endpoint. So the check is "some front-page
// template is served", and the template that actually won is printed.
emifree_check(
	'a front-page template is served',
	0 === strpos( basename( $emifree_template ), 'front-page' ),
	basename( $emifree_template )
);

// Render it, the way template-loader.php does.
ob_start();
require $emifree_template;
$emifree_html = ob_get_clean();

printf( "    rendered: %d bytes\n", strlen( $emifree_html ) );

// The exact title tag — the debug page's title. A bare grep for
// "emifree-elementor-bridge test" would be a false positive, because the
// old 403 page carried that phrase in its message.
//
// The match is case- and whitespace-tolerant on purpose: the contract is
// "no response carries the debug page's title", and a variant spelling
// ("<TITLE> emifree-elementor-bridge test </TITLE>") would be the same
// defect wearing different markup.
emifree_check(
	'the response carries no <title>emifree-elementor-bridge test</title>',
	! preg_match( '#<title>\s*emifree-elementor-bridge\s+test\s*</title>#i', $emifree_html )
);

// The debug page printed the shortcode on its own: a bare <body> with no
// body_class() output, no theme header, no <main>. The ordinary front page
// is the theme's own document — header.php emits a <body> tag carrying
// body_class() output — so the themed page has a class attribute the debug
// page never had. Checking that (rather than guessing the old page's
// opening bytes) is what makes "the standalone shortcode output" detectable
// without hard-coding the retired markup.
//
// NOTE: never write a literal PHP close tag inside a comment here — a
// question mark followed by a greater-than sign ends PHP mode even inside
// a // comment, and everything after it in this file would be echoed as
// inline HTML instead of executed.
emifree_check(
	'the response is not the bare shortcode output — it is a themed page',
	preg_match( '/<body\s+class=/i', $emifree_html )
);

// A complete themed document carries the theme's header and footer chrome.
// That holds for BOTH front-page templates — the classic front-page.php and
// the Elementor shim front-page-elementor.php — so this check survives the
// landing page's migration to Elementor. The retired debug page had neither:
// it was a bare <body> holding nothing but the shortcode's output.
//
// This replaces an earlier check for the classic hero copy, which was
// coupled to the pre-Elementor front page and would have broken the day
// the landing document went live.
emifree_check(
	'the response is a complete themed page — header and footer chrome',
	false !== strpos( $emifree_html, 'id="emifree-header"' )
		&& false !== strpos( $emifree_html, '<footer' )
);

/* -------------------------------------------------------------------------
 * 4b. Behaviour, case (c): administrator + the emifree_lang=en cookie.
 *
 * This is the ONE row of the measured reachability matrix that actually
 * rendered the debug page — a logged-in administrator holding the EN
 * cookie. It is exercised here so the probe covers every reachable path,
 * not just the anonymous one.
 *
 * The retired handler ended with exit(), so if it were back this case
 * would take the process down. The shutdown handler installed above turns
 * that into a reported failure with a non-zero exit code.
 * ---------------------------------------------------------------------- */

echo "\nbehaviour (c) — administrator + emifree_lang=en cookie\n";

// The administrator case needs a user that actually holds manage_options.
// User ID 1 is the usual administrator, but that is not guaranteed on every
// install, so the role is looked up and ID 1 is only the fallback. The
// capability is asserted immediately below, so a site where the probe
// cannot act as an administrator FAILS LOUDLY instead of silently
// weakening the one case that ever reached the debug page.
$emifree_admin_id = 0;
$emifree_admins    = get_users(
	array(
		'role'   => 'administrator',
		'number' => 1,
		'fields' => 'ID',
	)
);
if ( ! empty( $emifree_admins ) ) {
	$emifree_admin_id = (int) $emifree_admins[0];
} else {
	$emifree_admin_id = 1;
}

wp_set_current_user( $emifree_admin_id );

emifree_check(
	'the probe can act as an administrator (manage_options)',
	current_user_can( 'manage_options' ),
	'user ' . $emifree_admin_id . ' — current_user_can( manage_options ) is '
		. ( current_user_can( 'manage_options' ) ? 'true' : 'false' )
);

$_COOKIE['emifree_lang'] = 'en';

$emifree_die      = null;
$emifree_redirect = null;

ob_start();
try {
	do_action( 'template_redirect' );
} catch ( Emifree_Probe_Redirect $e ) {
	$emifree_redirect = array(
		'location' => $e->location,
		'status'   => $e->status,
	);
} catch ( Emifree_Probe_Die $e ) {
	$emifree_die = $e->die_message;
}
$emifree_admin_output = ob_get_clean();

printf( "    administrator response: %d bytes\n", strlen( $emifree_admin_output ) );

emifree_check(
	'no redirect for the administrator case',
	null === $emifree_redirect
);

emifree_check(
	'no wp_die() for the administrator case',
	null === $emifree_die,
	null === $emifree_die ? '' : 'the request was killed with: ' . $emifree_die
);

// The retired handler was the only callback on this hook that produced
// output: it echoed the debug page and then exited. So an EMPTY response is
// the strong statement here — nothing answered the administrator at all.
//
// This case deliberately does not render the template a second time. The
// plugin's handler answered on the hook, so the hook's output is what has
// to be inspected; and rendering the front page twice in one process is not
// reliable, because get_header() goes through locate_template() with
// require_once, so the second render would silently skip header.php.
emifree_check(
	'nothing answered the administrator on the hook',
	'' === trim( $emifree_admin_output ),
	strlen( $emifree_admin_output ) . ' bytes of output'
);

emifree_check(
	'the administrator response carries no <title>emifree-elementor-bridge test</title>',
	! preg_match( '#<title>\s*emifree-elementor-bridge\s+test\s*</title>#i', $emifree_admin_output )
);

// Back to an anonymous visitor for the last case.
wp_set_current_user( 0 );

/* -------------------------------------------------------------------------
 * 5. Behaviour, case (a): no emifree_lang cookie. RUNS LAST.
 *
 * The bare homepage is a 301 to /de/ (the theme redirects at priority 5 and
 * exits). The probe intercepts the redirect instead of following it. This is
 * the last thing the probe does, because the interception throws out of the
 * hook and leaves the hook's internal state half-wound.
 *
 * Worth being precise about what this case proves: the 301 comes ENTIRELY
 * from the theme's emifree_maybe_redirect_home_to_de(), which runs at
 * priority 5 — before any plugin handler registered later could run. So
 * case (a) is an assertion about the THEME's behaviour, not a discriminator
 * for the plugin: it would read the same with the handler fully restored.
 * The plugin's fate is decided by cases (b) and (c) and by the runtime
 * checks (function_exists / has_action), which are formatting-independent.
 * ---------------------------------------------------------------------- */

echo "\nbehaviour (a) — no emifree_lang cookie\n";

unset( $_COOKIE['emifree_lang'] );

$emifree_throw    = true;
$emifree_redirect = null;
$emifree_die      = null;

try {
	do_action( 'template_redirect' );
} catch ( Emifree_Probe_Redirect $e ) {
	// Expected: the theme's 301 was intercepted.
} catch ( Emifree_Probe_Die $e ) {
	// Not expected: the theme's redirect runs at priority 5 and exits
	// before anything registered later could answer.
	$emifree_die = $e->die_message;
}

if ( $emifree_redirect ) {
	printf(
		"    redirect -> %s (%d)\n",
		$emifree_redirect['location'],
		$emifree_redirect['status']
	);
} else {
	printf( "    redirect -> (none)\n" );
}

emifree_check(
	'the request is redirected (not rendered)',
	null !== $emifree_redirect
);
if ( $emifree_redirect ) {
	emifree_check(
		'the redirect is a 301',
		301 === $emifree_redirect['status'],
		'status ' . $emifree_redirect['status']
	);
	$emifree_path = wp_parse_url( $emifree_redirect['location'], PHP_URL_PATH );
	emifree_check(
		'the redirect targets /de/',
		'/de/' === $emifree_path,
		'path ' . $emifree_path
	);
}

$emifree_probe_completed = true;
printf( "\nRESULT: %s (%d problem(s))\n", $emifree_fail ? 'FAIL' : 'PASS', $emifree_fail );
exit( $emifree_fail ? 1 : 0 );
