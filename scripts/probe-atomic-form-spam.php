<?php
/**
 * Prove the server half of the atomic-form antispam guard — for the
 * English AND the German contact form.
 *
 *   php -c tools/php-guard.ini scripts/probe-atomic-form-spam.php
 *
 * The probe boots WordPress (which loads the theme's functions.php and
 * with it inc/atomic-form.php), takes the *live* form settings of the
 * English document (post 72) and the German one (post 135) — read only,
 * the documents are never touched — builds synthetic atomic form fields
 * and runs them through the very filters Elementor Pro runs:
 *
 *   elementor_pro/atomic_forms/spam_check    -> spam or not
 *   elementor_pro/atomic_forms/email_message -> the body
 *   wp_mail                                  -> the subject
 *
 * Cases:
 *
 *   1. one shared predicate knows both forms (and only ours)
 *   2. the localized client config carries the same list
 *   3. DE without emifree_ts     -> rejected (ts_missing)
 *   4. DE with a fresh timestamp -> rejected (ts_out_of_range)
 *   5. DE with a valid timestamp -> accepted
 *   6. EN without emifree_ts     -> rejected (ts_missing)   [unchanged]
 *   7. EN with a valid timestamp -> accepted                [unchanged]
 *   8. a form that is not ours   -> untouched
 *   9. the per-IP rate limit, shared by the English and the German form
 *  10. the German form still delivers mail
 *
 * Nothing is sent: the probe runs the filters, prints what they produced
 * and checks the result. It writes exactly one thing to the database —
 * the rate-limit transient of a synthetic TEST-NET address — and deletes
 * it again before it exits.
 */

define( 'WP_USE_THEMES', false );
require 'C:/Users/vpedr/Local Sites/landingwptest/app/public/wp-load.php';

if ( ! function_exists( 'emifree_contact_antispam_core' ) ) {
	fwrite( STDERR, "The theme is not active — inc/atomic-form.php was not loaded.\n" );
	exit( 1 );
}

$emifree_en_post = 72;
$emifree_de_post = 135;
$emifree_form_id = '6402f4f4';

/* The error_log() of the spam filter is redirected into this file, so the
 * probe can prove *which* error code the filter reported. */
$emifree_spam_probe_log_file = tempnam( sys_get_temp_dir(), 'emifree-spam-' );
ini_set( 'error_log', $emifree_spam_probe_log_file );

/* -------------------------------------------------------------------------
 * Helpers
 * ---------------------------------------------------------------------- */

/**
 * Unwrap the atomic ($$type / value) settings shape of the document into
 * the flat shape Elementor hands to the filters at runtime.
 */
function emifree_spam_probe_unwrap( $value ) {
	if ( ! is_array( $value ) ) {
		return $value;
	}
	if ( isset( $value['$$type'] ) && array_key_exists( 'value', $value ) ) {
		return emifree_spam_probe_unwrap( $value['value'] );
	}
	$out = array();
	foreach ( $value as $key => $item ) {
		$out[ $key ] = emifree_spam_probe_unwrap( $item );
	}

	return $out;
}

/**
 * The atomic form element of a document (the one with a form-name).
 */
function emifree_spam_probe_find_form( $post_id ) {
	$document = json_decode( get_post_meta( $post_id, '_elementor_data', true ), true );
	$found    = null;
	$walk     = function ( $nodes ) use ( &$walk, &$found ) {
		foreach ( (array) $nodes as $node ) {
			if ( ! is_array( $node ) ) {
				continue;
			}
			if ( isset( $node['settings']['form-name'] ) ) {
				$found = $node;
				return;
			}
			if ( ! empty( $node['elements'] ) ) {
				$walk( $node['elements'] );
				if ( $found ) {
					return;
				}
			}
		}
	};
	$walk( $document );

	return $found;
}

/**
 * cssid => element id of the fields of a form element.
 */
function emifree_spam_probe_cssid_map( $form_element ) {
	$map  = array();
	$walk = function ( $nodes ) use ( &$walk, &$map ) {
		foreach ( (array) $nodes as $node ) {
			if ( ! is_array( $node ) ) {
				continue;
			}
			$settings = emifree_spam_probe_unwrap( (array) ( $node['settings'] ?? array() ) );
			if ( ! empty( $settings['_cssid'] ) && ! empty( $node['id'] ) ) {
				$map[ (string) $settings['_cssid'] ] = (string) $node['id'];
			}
			if ( ! empty( $node['elements'] ) ) {
				$walk( $node['elements'] );
			}
		}
	};
	$walk( $form_element['elements'] ?? array() );

	return $map;
}

/**
 * The submitted fields, in the shape the atomic form handler posts them
 * (form_fields[i][id|type|label|name|value]).
 *
 * @param array $cssid_map cssid => element id.
 * @param array $values    cssid => value of the visible fields.
 * @param array $hidden    name => value of the hidden fields (emifree_ts …).
 */
function emifree_spam_probe_fields( $cssid_map, $values, $hidden = array() ) {
	$types  = array(
		'name'    => 'text',
		'email'   => 'email',
		'company' => 'text',
		'message' => 'textarea',
	);
	$labels = array(
		'name'    => 'Name',
		'email'   => 'Email',
		'company' => 'Company Name',
		'message' => 'Message',
	);
	$fields = array();
	foreach ( $values as $cssid => $value ) {
		$fields[] = array(
			'id'    => isset( $cssid_map[ $cssid ] ) ? $cssid_map[ $cssid ] : $cssid,
			'type'  => isset( $types[ $cssid ] ) ? $types[ $cssid ] : 'text',
			'label' => isset( $labels[ $cssid ] ) ? $labels[ $cssid ] : $cssid,
			'name'  => $cssid,
			'value' => $value,
		);
	}
	foreach ( $hidden as $name => $value ) {
		$fields[] = array(
			'id'    => $name,
			'type'  => 'hidden',
			'label' => '',
			'name'  => $name,
			'value' => $value,
		);
	}

	return $fields;
}

/**
 * The form data the e-mail action works with: keyed by the field id, the
 * values sanitized the way the atomic form controller sanitizes them.
 */
function emifree_spam_probe_form_data( $fields ) {
	$data = array();
	foreach ( $fields as $field ) {
		$id = sanitize_text_field( $field['id'] ?? '' );
		if ( ! $id ) {
			continue;
		}
		$value = $field['value'] ?? '';
		$type  = sanitize_text_field( $field['type'] ?? 'text' );
		if ( is_array( $value ) ) {
			$data[ $id ] = array_map( 'sanitize_text_field', $value );
		} elseif ( 'textarea' === $type ) {
			$data[ $id ] = sanitize_textarea_field( $value );
		} else {
			$data[ $id ] = sanitize_text_field( $value );
		}
	}

	return $data;
}

/**
 * Resolve the e-mail template, the way Elementor's cssid resolver does.
 */
function emifree_spam_probe_resolve_template( $template, $cssid_map, $form_data ) {
	foreach ( $cssid_map as $cssid => $element_id ) {
		$token = '[' . $cssid . ']';
		if ( '[all-fields]' === $token ) {
			continue;
		}
		if ( false === strpos( $template, $token ) ) {
			continue;
		}
		$value    = isset( $form_data[ $element_id ] ) ? $form_data[ $element_id ] : '';
		$template = str_replace( $token, is_array( $value ) ? implode( ', ', $value ) : $value, $template );
	}

	return $template;
}

/**
 * Run one submission through the real spam filter.
 *
 * @param int   $post_id  Document id.
 * @param array $settings Resolved settings of the form element.
 * @param array $fields   Submitted fields.
 * @return bool true = flagged as spam.
 */
function emifree_spam_probe_spam( $post_id, $settings, $fields ) {
	$_POST['post_id']     = $post_id;
	$_POST['form_id']     = $GLOBALS['emifree_form_id'];
	$_POST['form_fields'] = $fields;

	return (bool) apply_filters( 'elementor_pro/atomic_forms/spam_check', false, $fields, $settings, $post_id );
}

/**
 * Empty the captured error_log() of the spam filter.
 */
function emifree_spam_probe_log_reset() {
	file_put_contents( $GLOBALS['emifree_spam_probe_log_file'], '' );
}

/**
 * What the spam filter logged since the last reset.
 */
function emifree_spam_probe_log_read() {
	return (string) @file_get_contents( $GLOBALS['emifree_spam_probe_log_file'] );
}

/**
 * The error code the shared core reports for a timestamp.
 */
function emifree_spam_probe_error_code( $ts ) {
	$result = emifree_contact_antispam_core( $ts );

	return is_wp_error( $result ) ? $result->get_error_code() : 'none';
}

/* -------------------------------------------------------------------------
 * The check helper
 * ---------------------------------------------------------------------- */

$emifree_fail = 0;

function emifree_spam_probe_check( $label, $actual, $expected ) {
	global $emifree_fail;
	$ok = ( $actual === $expected );
	if ( ! $ok ) {
		$emifree_fail++;
	}
	printf( "  [%s] %s\n", $ok ? 'ok' : 'FAIL', $label );
	printf( "         expected: %s\n", var_export( $expected, true ) );
	printf( "         actual  : %s\n", var_export( $actual, true ) );
}

/* -------------------------------------------------------------------------
 * The live documents (read only)
 * ---------------------------------------------------------------------- */

$emifree_en_form = emifree_spam_probe_find_form( $emifree_en_post );
$emifree_de_form = emifree_spam_probe_find_form( $emifree_de_post );
if ( ! $emifree_en_form || ! $emifree_de_form ) {
	fwrite( STDERR, "No atomic form found in post $emifree_en_post / $emifree_de_post.\n" );
	exit( 1 );
}

$emifree_en_settings = emifree_spam_probe_unwrap( (array) ( $emifree_en_form['settings'] ?? array() ) );
$emifree_de_settings = emifree_spam_probe_unwrap( (array) ( $emifree_de_form['settings'] ?? array() ) );
$emifree_en_cssids   = emifree_spam_probe_cssid_map( $emifree_en_form );
$emifree_de_cssids   = emifree_spam_probe_cssid_map( $emifree_de_form );

/* The rate-limit bucket is keyed by IP only; the cases below must not
 * share one, so the address is empty (the rate limit is skipped then). */
$emifree_ip_original = isset( $_SERVER['REMOTE_ADDR'] ) ? $_SERVER['REMOTE_ADDR'] : '';
$_SERVER['REMOTE_ADDR'] = '';

$emifree_en_values = array(
	'name'    => 'Jane Doe',
	'email'   => 'jane@example.com',
	'company' => 'ACME',
	'message' => 'Hello, we have a question about your filters.',
);
$emifree_de_values = array(
	'name'    => 'Hans Mustermann',
	'email'   => 'hans@example.com',
	'company' => 'ACME GmbH',
	'message' => 'Guten Tag, wir haben eine Frage zu Ihren Filtern.',
);

printf( "EN form name    : %s\n", $emifree_en_settings['form-name'] ?? '(none)' );
printf( "DE form name    : %s\n", $emifree_de_settings['form-name'] ?? '(none)' );
printf( "known prefixes  : %s\n", implode( ', ', emifree_atomic_form_name_prefixes() ) );
printf( "min/max seconds : %d / %d\n",
	defined( 'EMIFREE_CONTACT_MIN_SECONDS' ) ? (int) EMIFREE_CONTACT_MIN_SECONDS : 3,
	defined( 'EMIFREE_CONTACT_MAX_SECONDS' ) ? (int) EMIFREE_CONTACT_MAX_SECONDS : 3600
);
printf( "rate limit      : %d per %d s\n",
	defined( 'EMIFREE_CONTACT_RATE_MAX' ) ? (int) EMIFREE_CONTACT_RATE_MAX : 3,
	defined( 'EMIFREE_CONTACT_RATE_WINDOW' ) ? (int) EMIFREE_CONTACT_RATE_WINDOW : HOUR_IN_SECONDS
);

/* -------------------------------------------------------------------------
 * 1. One shared predicate knows both forms.
 * ---------------------------------------------------------------------- */
print "\n=== 1. one shared predicate ===\n";
$emifree_prefixes = emifree_atomic_form_name_prefixes();
emifree_spam_probe_check( 'the prefix list holds the English form', in_array( 'Emifree Contact', $emifree_prefixes, true ), true );
emifree_spam_probe_check( 'the prefix list holds the German form', in_array( 'Emifree Kontakt', $emifree_prefixes, true ), true );
emifree_spam_probe_check( 'the predicate accepts "Emifree Contact (EN)"', emifree_atomic_form_is_ours( array( 'form-name' => 'Emifree Contact (EN)' ) ), true );
emifree_spam_probe_check( 'the predicate accepts "Emifree Kontakt (DE)"', emifree_atomic_form_is_ours( array( 'form-name' => 'Emifree Kontakt (DE)' ) ), true );
emifree_spam_probe_check( 'the predicate rejects "Some Other Form"', emifree_atomic_form_is_ours( array( 'form-name' => 'Some Other Form' ) ), false );
emifree_spam_probe_check( 'the predicate rejects an empty name', emifree_atomic_form_is_ours( array( 'form-name' => '' ) ), false );

/* -------------------------------------------------------------------------
 * 2. The localized client config carries the same list.
 * ---------------------------------------------------------------------- */
print "\n=== 2. the localized client config ===\n";
emifree_enqueue_atomic_form_script();
$emifree_localized = '';
foreach ( (array) wp_scripts()->get_data( 'emifree-atomic-form', 'data' ) as $emifree_chunk ) {
	$emifree_localized .= $emifree_chunk;
}
$emifree_config = array();
if ( preg_match( '/var emifreeAtomicForm = (.*);$/s', trim( $emifree_localized ), $emifree_match ) ) {
	$emifree_config = json_decode( $emifree_match[1], true );
}
emifree_spam_probe_check( 'the localized config was found', is_array( $emifree_config ) && array() !== $emifree_config, true );
emifree_spam_probe_check( 'namePrefixes is the very list of the server', $emifree_config['namePrefixes'] ?? null, $emifree_prefixes );
printf( "  localized object: %s\n", trim( $emifree_localized ) );

/* -------------------------------------------------------------------------
 * 3. + 4. + 5. The German form.
 * ---------------------------------------------------------------------- */
print "\n=== 3. German form without emifree_ts ===\n";
emifree_spam_probe_log_reset();
$emifree_fields = emifree_spam_probe_fields( $emifree_de_cssids, $emifree_de_values );
emifree_spam_probe_check( 'the submission is flagged as spam', emifree_spam_probe_spam( $emifree_de_post, $emifree_de_settings, $emifree_fields ), true );
emifree_spam_probe_check( 'the filter logged ts_missing', ( false !== strpos( emifree_spam_probe_log_read(), 'ts_missing' ) ), true );
emifree_spam_probe_check( 'the core reports ts_missing', emifree_spam_probe_error_code( '' ), 'ts_missing' );

print "\n=== 4. German form, submitted too early ===\n";
emifree_spam_probe_log_reset();
$emifree_fields = emifree_spam_probe_fields( $emifree_de_cssids, $emifree_de_values, array( 'emifree_ts' => (string) time() ) );
emifree_spam_probe_check( 'the submission is flagged as spam', emifree_spam_probe_spam( $emifree_de_post, $emifree_de_settings, $emifree_fields ), true );
emifree_spam_probe_check( 'the filter logged ts_out_of_range', ( false !== strpos( emifree_spam_probe_log_read(), 'ts_out_of_range' ) ), true );
emifree_spam_probe_check( 'the core reports ts_out_of_range', emifree_spam_probe_error_code( (string) time() ), 'ts_out_of_range' );

print "\n=== 5. German form with a valid timestamp ===\n";
emifree_spam_probe_log_reset();
$emifree_fields = emifree_spam_probe_fields( $emifree_de_cssids, $emifree_de_values, array( 'emifree_ts' => (string) ( time() - 30 ) ) );
emifree_spam_probe_check( 'the submission is not spam', emifree_spam_probe_spam( $emifree_de_post, $emifree_de_settings, $emifree_fields ), false );
emifree_spam_probe_check( 'nothing was logged', trim( emifree_spam_probe_log_read() ), '' );

/* -------------------------------------------------------------------------
 * 6. + 7. The English form — unchanged.
 * ---------------------------------------------------------------------- */
print "\n=== 6. English form without emifree_ts (unchanged) ===\n";
emifree_spam_probe_log_reset();
$emifree_fields = emifree_spam_probe_fields( $emifree_en_cssids, $emifree_en_values );
emifree_spam_probe_check( 'the submission is flagged as spam', emifree_spam_probe_spam( $emifree_en_post, $emifree_en_settings, $emifree_fields ), true );
emifree_spam_probe_check( 'the filter logged ts_missing', ( false !== strpos( emifree_spam_probe_log_read(), 'ts_missing' ) ), true );

print "\n=== 7. English form with a valid timestamp (unchanged) ===\n";
emifree_spam_probe_log_reset();
$emifree_fields = emifree_spam_probe_fields( $emifree_en_cssids, $emifree_en_values, array( 'emifree_ts' => (string) ( time() - 30 ) ) );
emifree_spam_probe_check( 'the submission is not spam', emifree_spam_probe_spam( $emifree_en_post, $emifree_en_settings, $emifree_fields ), false );
emifree_spam_probe_check( 'nothing was logged', trim( emifree_spam_probe_log_read() ), '' );

/* -------------------------------------------------------------------------
 * 8. A form that is not ours is left alone.
 * ---------------------------------------------------------------------- */
print "\n=== 8. a form that is not ours ===\n";
$emifree_other_settings               = $emifree_en_settings;
$emifree_other_settings['form-name'] = 'Some Other Form';
emifree_spam_probe_log_reset();
$emifree_fields = emifree_spam_probe_fields( $emifree_en_cssids, $emifree_en_values );
emifree_spam_probe_check( 'the submission is not spam', emifree_spam_probe_spam( $emifree_en_post, $emifree_other_settings, $emifree_fields ), false );
emifree_spam_probe_check( 'nothing was logged', trim( emifree_spam_probe_log_read() ), '' );

/* -------------------------------------------------------------------------
 * 9. The per-IP rate limit — shared by the English and the German form.
 * ---------------------------------------------------------------------- */
print "\n=== 9. the per-IP rate limit ===\n";
$emifree_rate_max = defined( 'EMIFREE_CONTACT_RATE_MAX' ) ? (int) EMIFREE_CONTACT_RATE_MAX : 3;
foreach ( array( '198.51.100.77', '198.51.100.78' ) as $emifree_ip ) {
	$_SERVER['REMOTE_ADDR'] = $emifree_ip;
	$emifree_rate_key       = 'emifree_contact_ip_' . hash( 'sha256', $emifree_ip );
	delete_transient( $emifree_rate_key );

	emifree_spam_probe_log_reset();
	$emifree_ok = 0;
	// The first three submissions fill the bucket: two of them through the
	// English form, one through the German one.
	foreach ( array( $emifree_en_post, $emifree_en_post, $emifree_de_post ) as $emifree_index => $emifree_post ) {
		$emifree_fields = emifree_spam_probe_fields(
			$emifree_de_post === $emifree_post ? $emifree_de_cssids : $emifree_en_cssids,
			$emifree_de_post === $emifree_post ? $emifree_de_values : $emifree_en_values,
			array( 'emifree_ts' => (string) ( time() - 30 ) )
		);
		$emifree_settings = $emifree_de_post === $emifree_post ? $emifree_de_settings : $emifree_en_settings;
		$emifree_spam     = emifree_spam_probe_spam( $emifree_post, $emifree_settings, $emifree_fields );
		if ( ! $emifree_spam ) {
			$emifree_ok++;
		}
	}
	emifree_spam_probe_check( "the first $emifree_rate_max submissions from $emifree_ip pass", $emifree_ok, $emifree_rate_max );
	emifree_spam_probe_check( "the bucket of $emifree_ip is keyed by the IP only", (int) get_transient( $emifree_rate_key ), $emifree_rate_max );

	// The fourth submission comes from the *other* form: the bucket is
	// shared, a bot does not get a fresh one per form.
	$emifree_fields = emifree_spam_probe_fields( $emifree_de_cssids, $emifree_de_values, array( 'emifree_ts' => (string) ( time() - 30 ) ) );
	emifree_spam_probe_check( "the 4th German submission from $emifree_ip is spam", emifree_spam_probe_spam( $emifree_de_post, $emifree_de_settings, $emifree_fields ), true );
	emifree_spam_probe_check( 'the filter logged rate_limited', ( false !== strpos( emifree_spam_probe_log_read(), 'rate_limited' ) ), true );

	// And the other way round: an English submission is rejected because of
	// the German ones.
	delete_transient( $emifree_rate_key );
	emifree_spam_probe_log_reset();
	for ( $emifree_index = 0; $emifree_index < $emifree_rate_max; $emifree_index++ ) {
		$emifree_fields = emifree_spam_probe_fields( $emifree_de_cssids, $emifree_de_values, array( 'emifree_ts' => (string) ( time() - 30 ) ) );
		emifree_spam_probe_spam( $emifree_de_post, $emifree_de_settings, $emifree_fields );
	}
	$emifree_fields = emifree_spam_probe_fields( $emifree_en_cssids, $emifree_en_values, array( 'emifree_ts' => (string) ( time() - 30 ) ) );
	emifree_spam_probe_check( "the 4th English submission from $emifree_ip is spam", emifree_spam_probe_spam( $emifree_en_post, $emifree_en_settings, $emifree_fields ), true );
	emifree_spam_probe_check( 'the filter logged rate_limited', ( false !== strpos( emifree_spam_probe_log_read(), 'rate_limited' ) ), true );

	delete_transient( $emifree_rate_key );
}
$_SERVER['REMOTE_ADDR'] = $emifree_ip_original;

/* -------------------------------------------------------------------------
 * 10. The German form still delivers mail.
 * ---------------------------------------------------------------------- */
print "\n=== 10. the German form still delivers mail ===\n";
$emifree_email    = isset( $emifree_de_settings['email'] ) && is_array( $emifree_de_settings['email'] ) ? $emifree_de_settings['email'] : array();
$emifree_to       = isset( $emifree_email['to'][0] ) ? $emifree_email['to'][0] : get_option( 'admin_email' );
$emifree_subject  = isset( $emifree_email['subject'] ) ? $emifree_email['subject'] : '';
$emifree_template = isset( $emifree_email['message'] ) ? $emifree_email['message'] : '';

$emifree_fields = emifree_spam_probe_fields(
	$emifree_de_cssids,
	$emifree_de_values,
	array(
		'emifree_ts'   => (string) ( time() - 30 ),
		'emifree_quote' => 'mechanical',
	)
);
$emifree_data = emifree_spam_probe_form_data( $emifree_fields );
emifree_spam_probe_check( 'a legitimate German submission is not spam', emifree_spam_probe_spam( $emifree_de_post, $emifree_de_settings, $emifree_fields ), false );

$emifree_body = emifree_spam_probe_resolve_template( $emifree_template, $emifree_de_cssids, $emifree_data );
$emifree_body = apply_filters( 'elementor_pro/atomic_forms/email_message', $emifree_body, $emifree_data, $emifree_de_settings );
$emifree_atts = apply_filters(
	'wp_mail',
	array(
		'to'          => $emifree_to,
		'subject'     => $emifree_subject,
		'message'     => $emifree_body,
		'headers'     => array(),
		'attachments' => array(),
		'embeds'      => array(),
	)
);

printf( "recipient        : %s\n", $emifree_atts['to'] );
printf( "subject          : %s\n", $emifree_atts['subject'] );
printf( "body:\n---\n%s\n---\n", $emifree_atts['message'] );
emifree_spam_probe_check( 'the recipient is the one of the document', $emifree_atts['to'], $emifree_to );
emifree_spam_probe_check( 'the body carries the visitor message', ( false !== strpos( $emifree_atts['message'], $emifree_de_values['message'] ) ), true );
emifree_spam_probe_check( 'the body carries the visitor email', ( false !== strpos( $emifree_atts['message'], $emifree_de_values['email'] ) ), true );
emifree_spam_probe_check( 'the body carries the German source product', ( false !== strpos( $emifree_atts['message'], 'Source product: Mechanische Filtration' ) ), true );
emifree_spam_probe_check( 'the subject carries the German source product', ( false !== strpos( $emifree_atts['subject'], '[Mechanische Filtration]' ) ), true );
emifree_spam_probe_check( 'the body has no raw timestamp row', ( false !== strpos( $emifree_atts['message'], 'emifree_ts' ) ), false );
emifree_spam_probe_check( 'the body has no raw quote row', ( false !== strpos( $emifree_atts['message'], 'Emifree Quote' ) ), false );

@unlink( $emifree_spam_probe_log_file );

printf( "\nRESULT: %s (%d problem(s))\n", $emifree_fail ? 'FAIL' : 'PASS', $emifree_fail );
exit( $emifree_fail ? 1 : 0 );
