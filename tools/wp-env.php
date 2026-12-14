<?php
/**
 * PHP-side environment bootstrap.
 *
 *   require_once __DIR__ . '/../tools/wp-env.php';
 *   emifree_wp_boot( 'elementor' );
 *
 * Why this exists
 * ---------------
 * Two classes of bug kept ending the same way — a probe that could not reach
 * the database:
 *
 *   1. The MySQL port was hardcoded (`mysqli.default_port = 10005` in
 *      tools/php-guard.ini). Local assigns that port DYNAMICALLY, so the
 *      moment a site was stopped and restarted it came back on a different
 *      port and every probe died with "Error establishing a database
 *      connection".
 *   2. The wp-load.php path was hardcoded per script, so a probe aimed at the
 *      wrong site did not fail — it CONNECTED to the other site and reported
 *      a content failure that did not exist.
 *
 * This file removes both. It resolves the site from specs/environment.json,
 * finds the site's own Local run directory, reads the live MySQL port from
 * that run directory's php.ini, and applies it before WordPress connects.
 *
 * It also separates the two failure kinds, which the old probes conflated:
 *
 *   EMIFREE_ENV_ERROR   the environment is not ready (site stopped, plugin
 *                        missing, port unresolved). The probe must say so and
 *                        exit non-zero WITHOUT claiming a content failure.
 *   EMIFREE_ASSERT_FAIL a real content assertion failed.
 *
 * Usage:
 *   emifree_wp_boot( 'elementor' );            // boot WordPress
 *   emifree_env_fail( 'site is stopped' );     // environment problem -> exit 2
 *   emifree_assert( $ok, 'label' );            // content assertion
 */

/**
 * Exit code used for an environment failure (site down, plugin missing).
 *
 * Deliberately distinct from 1 (a content assertion failed) so a caller can
 * tell "the probe could not run" from "the content is wrong".
 */
const EMIFREE_ENV_EXIT = 2;

/**
 * Absolute path to the project root (the directory holding specs/ and tools/).
 *
 * @return string
 */
function emifree_project_root() {
	return dirname( __DIR__ );
}

/**
 * Expand a leading `~` to the user's home directory.
 *
 * @param string $p Path.
 * @return string
 */
function emifree_expand( $p ) {
	if ( ! is_string( $p ) || '' === $p ) {
		return $p;
	}
	if ( '~' === $p ) {
		return getenv( 'USERPROFILE' );
	}
	if ( 0 === strpos( $p, '~/' ) || 0 === strpos( $p, '~\\' ) ) {
		return getenv( 'USERPROFILE' ) . substr( $p, 1 );
	}
	return $p;
}

/**
 * Read and decode a JSON file.
 *
 * @param string $file Absolute path.
 * @return array
 */
function emifree_read_json( $file ) {
	if ( ! is_readable( $file ) ) {
		emifree_env_fail( "config file not readable: {$file}" );
	}
	$raw = file_get_contents( $file );
	$data = json_decode( $raw, true );
	if ( ! is_array( $data ) ) {
		emifree_env_fail( "config file is not valid JSON: {$file}" );
	}
	return $data;
}

/**
 * The project's environment configuration.
 *
 * @return array
 */
function emifree_env_config() {
	static $config = null;
	if ( null === $config ) {
		$config = emifree_read_json( emifree_project_root() . '/specs/environment.json' );
	}
	return $config;
}

/**
 * Report an ENVIRONMENT failure and stop.
 *
 * An environment failure is not a content failure: it means the probe could
 * not run at all. It must never be reported as "the content is wrong".
 *
 * @param string $reason Human-readable reason.
 * @return void
 */
function emifree_env_fail( $reason ) {
	fwrite( STDERR, "\n[ENV ERROR] {$reason}\n" );
	fwrite( STDERR, "[ENV ERROR] The probe could not run — this is NOT a content failure.\n" );
	exit( EMIFREE_ENV_EXIT );
}

/**
 * Resolve a logical site name into a full descriptor.
 *
 * The MySQL port and php.ini are read from the site's own Local run directory,
 * so they are always the live ones.
 *
 * @param string $key Logical name, e.g. 'elementor'.
 * @return array
 */
function emifree_resolve_site( $key ) {
	$config = emifree_env_config();

	if ( ! isset( $config['sites'][ $key ] ) ) {
		emifree_env_fail(
			"unknown site '{$key}'. Known: " . implode( ', ', array_keys( $config['sites'] ) )
		);
	}
	$site = $config['sites'][ $key ];

	$run_root = emifree_expand( $config['tools']['localRunDir'] );
	$needle  = rtrim( str_replace( '\\', '/', emifree_expand( $site['wpRoot'] ) ), '/' );

	$run_dir = null;
	$ports  = array();

	foreach ( (array) glob( $run_root . '/*', GLOB_ONLYDIR ) as $dir ) {
		$conf = $dir . '/conf/nginx/site.conf';
		if ( ! is_readable( $conf ) ) {
			continue;
		}
		$nginx = file_get_contents( $conf );
		if ( ! preg_match( '#root\s+"([^"]+)"#', $nginx, $m ) ) {
			continue;
		}
		$root = rtrim( str_replace( '\\', '/', $m[1] ), '/' );
		if ( $root !== $needle ) {
			continue;
		}
		$run_dir = $dir;
		if ( preg_match( '#listen\s+127\.0\.0\.1:(\d+)#', $nginx, $n ) ) {
			$ports['nginx'] = (int) $n[1];
		}
		break;
	}

	if ( null === $run_dir ) {
		emifree_env_fail(
			"no Local run directory serves '{$key}' ({$site['domain']}). " .
			'Is the site still registered in Local?'
		);
	}

	$php_ini = $run_dir . '/conf/php/php.ini';
	if ( is_readable( $php_ini ) ) {
		$ini = file_get_contents( $php_ini );
		if ( preg_match( '/mysqli\.default_port\s*=\s*(\d+)/', $ini, $p ) ) {
			$ports['mysql'] = (int) $p[1];
		}
	}

	return array(
		'key'        => $key,
		'domain'     => $site['domain'],
		'wpRoot'     => emifree_expand( $site['wpRoot'] ),
		'themeDir'   => emifree_expand( $site['themeDir'] ),
		'pluginsDir' => emifree_expand( $site['pluginsDir'] ),
		'muDir'      => emifree_expand( $site['muPluginsDir'] ),
		'runDir'     => $run_dir,
		'phpIni'     => is_readable( $php_ini ) ? $php_ini : null,
		'mysqlPort'  => $ports['mysql'] ?? null,
		'nginxPort'  => $ports['nginx'] ?? null,
		'expects'    => $site,
	);
}

/**
 * Is the site's MySQL accepting connections right now?
 *
 * Checked BEFORE WordPress boots: wp-load.php on a dead database prints
 * WordPress's own "Error establishing a database connection" page and exits 0,
 * which reads like a successful run that happened to print an error. That is
 * exactly the ambiguity this taxonomy exists to remove.
 *
 * @param int $port MySQL port.
 * @return bool
 */
function emifree_mysql_reachable( $port ) {
	if ( ! $port ) {
		return false;
	}
	$errno  = 0;
	$errstr = '';
	$sock   = @fsockopen( '127.0.0.1', (int) $port, $errno, $errstr, 2 );
	if ( ! $sock ) {
		return false;
	}
	fclose( $sock );
	return true;
}

/**
 * Boot WordPress against a resolved site, with the port applied first.
 *
 * The site defaults to the `elementor` site — the one the migration works on.
 * A different site can be selected with the EMIFREE_SITE environment variable,
 * which keeps the probes' own $argv[1] arguments free for their real purpose
 * (a case name, a post id, a language).
 *
 * @param string|null $key Logical site name, or null to take it from the env.
 * @return array The resolved descriptor.
 */
function emifree_wp_boot( $key = null ) {
	if ( null === $key || '' === $key ) {
		$key = getenv( 'EMIFREE_SITE' );
	}
	if ( ! $key ) {
		$key = 'elementor';
	}
	$site = emifree_resolve_site( $key );

	if ( ! $site['mysqlPort'] ) {
		emifree_env_fail( "could not resolve the MySQL port for '{$key}'" );
	}

	// Pre-flight: a stopped site must fail as an environment error, not as
	// WordPress's "Error establishing a database connection" page with exit 0.
	if ( ! emifree_mysql_reachable( $site['mysqlPort'] ) ) {
		emifree_env_fail(
			"the '{$key}' site ({$site['domain']}) is not running — " .
			"nothing is listening on its MySQL port {$site['mysqlPort']}. " .
			'Start it in Local, then re-run this probe.'
		);
	}

	// Apply the live port BEFORE WordPress opens the connection.
	ini_set( 'mysqli.default_port', (string) $site['mysqlPort'] );

	$wp_load = $site['wpRoot'] . '/wp-load.php';
	if ( ! is_readable( $wp_load ) ) {
		emifree_env_fail( "wp-load.php not found for '{$key}': {$wp_load}" );
	}

	if ( ! defined( 'WP_USE_THEMES' ) ) {
		define( 'WP_USE_THEMES', false );
	}

	require_once $wp_load;

	return $site;
}

/**
 * Assert a content expectation. Prints the result and tracks the failure count.
 *
 * @param bool   $ok    Whether the assertion held.
 * @param string $label What was asserted.
 * @return bool
 */
function emifree_assert( $ok, $label ) {
	global $emifree_assert_failures;
	if ( ! isset( $emifree_assert_failures ) ) {
		$emifree_assert_failures = 0;
	}
	if ( $ok ) {
		echo "    [ok  ] {$label}\n";
	} else {
		echo "    [FAIL] {$label}\n";
		$emifree_assert_failures++;
	}
	return (bool) $ok;
}

/**
 * Assert an environment expectation (a plugin is present, a post exists, ...).
 * A failure here is an ENVIRONMENT failure, not a content failure.
 *
 * @param bool   $ok    Whether the environment is ready.
 * @param string $label What was expected.
 * @return bool
 */
function emifree_expect_env( $ok, $label ) {
	if ( ! $ok ) {
		emifree_env_fail( $label );
	}
	return true;
}

/**
 * Print the probe's verdict and exit with the right code.
 *
 * @param string $summary One-line summary.
 * @return void
 */
function emifree_result( $summary ) {
	global $emifree_assert_failures;
	$fails = (int) ( $emifree_assert_failures ?? 0 );
	if ( $fails ) {
		echo "\nRESULT: FAIL ({$fails} problem(s)) — {$summary}\n";
		exit( 1 );
	}
	echo "\nRESULT: PASS — {$summary}\n";
	exit( 0 );
}
