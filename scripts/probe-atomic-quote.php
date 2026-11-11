<?php
/**
 * Prove the server half of the ?quote= source-product attribution on the
 * Elementor Pro atomic form.
 *
 *   php -c tools/php-guard.ini scripts/probe-atomic-quote.php
 *
 * The probe boots WordPress (which loads the theme's functions.php and
 * with it inc/atomic-form.php), takes the *live* form settings of the
 * English document (post 72) and the German one (post 135) — read only,
 * the documents are never touched — builds synthetic atomic form fields
 * and runs them through the very filters Elementor Pro runs:
 *
 *   elementor_pro/atomic_forms/email_message  -> the body
 *   wp_mail                                    -> the subject
 *
 * Cases:
 *
 *   1. known slug     /en/?quote=mechanical  -> product in body + subject
 *   2. unknown slug   /en/?quote=laser       -> nothing
 *   3. no slug        /en/                   -> nothing
 *   4. DE page        /de/?quote=mechanical  -> the German product, in
 *                                               German (card 1.2 added
 *                                               "Emifree Kontakt" to the
 *                                               shared prefix list)
 *   5. not our form   some other form        -> nothing
 *   6. dirty slug     /en/?quote=Mechanical! -> sanitised, product found
 *
 * Nothing is sent: the probe runs the filters, prints what they produced
 * and checks the result. It never touches the database.
 */

define( 'WP_USE_THEMES', false );
require 'C:/Users/vpedr/Local Sites/landingwptest/app/public/wp-load.php';

if ( ! function_exists( 'emifree_contact_prefill_messages' ) ) {
	fwrite( STDERR, "The theme is not active — inc/atomic-form.php was not loaded.\n" );
	exit( 1 );
}

$emifree_en_post = 72;
$emifree_de_post = 135;

/* -------------------------------------------------------------------------
 * Helpers
 * ---------------------------------------------------------------------- */

/**
 * Unwrap the atomic ($$type / value) settings shape of the document into
 * the flat shape Elementor hands to the filters at runtime.
 */
function emifree_probe_unwrap( $value ) {
	if ( ! is_array( $value ) ) {
		return $value;
	}
	if ( isset( $value['$$type'] ) && array_key_exists( 'value', $value ) ) {
		return emifree_probe_unwrap( $value['value'] );
	}
	$out = array();
	foreach ( $value as $key => $item ) {
		$out[ $key ] = emifree_probe_unwrap( $item );
	}

	return $out;
}

/**
 * The atomic form element of a document (the one with a form-name).
 */
function emifree_probe_find_form( $post_id ) {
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
 *
 * The cssid is what the e-mail template uses in its [shortcode]s.
 */
function emifree_probe_cssid_map( $form_element ) {
	$map  = array();
	$walk = function ( $nodes ) use ( &$walk, &$map ) {
		foreach ( (array) $nodes as $node ) {
			$settings = emifree_probe_unwrap( (array) ( $node['settings'] ?? array() ) );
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
 */
function emifree_probe_fields( $cssid_map, $values, $quote_slug ) {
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
	if ( null !== $quote_slug ) {
		$fields[] = array(
			'id'    => 'emifree_quote',
			'type'  => 'hidden',
			'label' => '',
			'name'  => 'emifree_quote',
			'value' => $quote_slug,
		);
	}

	return $fields;
}

/**
 * The form data the e-mail action works with: keyed by the field id, the
 * values sanitized the way the atomic form controller sanitizes them.
 */
function emifree_probe_form_data( $fields ) {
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
function emifree_probe_resolve_template( $template, $cssid_map, $form_data ) {
	foreach ( $cssid_map as $cssid => $element_id ) {
		$token = '[' . $cssid . ']';
		if ( '[all-fields]' === $token ) {
			continue;
		}
		if ( false === strpos( $template, $token ) ) {
			continue;
		}
		$value   = isset( $form_data[ $element_id ] ) ? $form_data[ $element_id ] : '';
		$template = str_replace( $token, is_array( $value ) ? implode( ', ', $value ) : $value, $template );
	}

	return $template;
}

/**
 * Run one submission through the real filters and print the result.
 *
 * @param array $case Case description:
 *   label, post_id, form_element, cssid_map, widget_settings, values,
 *   quote_slug, expect_product.
 */
function emifree_probe_run_case( $case ) {
	$fields = emifree_probe_fields( $case['cssid_map'], $case['values'], $case['quote_slug'] );
	$data   = emifree_probe_form_data( $fields );

	// Emulate the request the atomic form controller receives.
	$_POST['post_id']     = $case['post_id'];
	$_POST['form_id']     = '6402f4f4';
	$_POST['form_fields'] = $fields;

	$settings = $case['widget_settings'];
	$email    = isset( $settings['email'] ) && is_array( $settings['email'] ) ? $settings['email'] : array();
	$to       = isset( $email['to'][0] ) ? $email['to'][0] : get_option( 'admin_email' );
	$subject  = isset( $email['subject'] ) ? $email['subject'] : '';
	$template = isset( $email['message'] ) ? $email['message'] : '';

	// The body the e-mail action builds before the filter runs.
	$body = emifree_probe_resolve_template( $template, $case['cssid_map'], $data );

	// --- the real filters, in the order Elementor Pro runs them -------------
	$body = apply_filters( 'elementor_pro/atomic_forms/email_message', $body, $data, $settings );

	$atts = array(
		'to'          => $to,
		'subject'     => $subject,
		'message'     => $body,
		'headers'     => array(),
		'attachments' => array(),
		'embeds'      => array(),
	);
	$atts = apply_filters( 'wp_mail', $atts );

	printf( "\n=== %s ===\n", $case['label'] );
	printf( "form name      : %s\n", isset( $settings['form-name'] ) ? $settings['form-name'] : '(none)' );
	printf( "document       : post %d (%s)\n", $case['post_id'], get_post_meta( $case['post_id'], 'emifree_language', true ) ?: '?' );
	printf( "quote field    : %s\n", null === $case['quote_slug'] ? '(none)' : $case['quote_slug'] );
	printf( "subject        : %s\n", $atts['subject'] );
	printf( "body:\n---\n%s\n---\n", $atts['message'] );

	$has_product = ( false !== strpos( $atts['message'], 'Source product: ' ) )
		|| ( false !== strpos( $atts['subject'], 'Mechanical Filtration' ) )
		|| ( false !== strpos( $atts['subject'], 'Elektrostatische Filtration' ) )
		|| ( false !== strpos( $atts['subject'], 'Dust Filtration' ) );
	$has_raw_row  = ( false !== strpos( $atts['message'], 'Emifree Quote' ) );
	$expect       = $case['expect_product'];

	$ok = ( $has_product === $expect );
	printf( "product        : %s (expected %s) [%s]\n", $has_product ? 'present' : 'absent', $expect ? 'present' : 'absent', $ok ? 'ok' : 'FAIL' );
	printf( "raw field row  : %s [%s]\n", $has_raw_row ? 'PRESENT' : 'absent', $has_raw_row ? 'FAIL' : 'ok' );

	return array( $ok && ! $has_raw_row, $atts );
}

/* -------------------------------------------------------------------------
 * The live documents (read only)
 * ---------------------------------------------------------------------- */

$emifree_en_form  = emifree_probe_find_form( $emifree_en_post );
$emifree_de_form  = emifree_probe_find_form( $emifree_de_post );
if ( ! $emifree_en_form || ! $emifree_de_form ) {
	fwrite( STDERR, "No atomic form found in post $emifree_en_post / $emifree_de_post.\n" );
	exit( 1 );
}

$emifree_en_settings = emifree_probe_unwrap( (array) ( $emifree_en_form['settings'] ?? array() ) );
$emifree_de_settings = emifree_probe_unwrap( (array) ( $emifree_de_form['settings'] ?? array() ) );
$emifree_en_cssids   = emifree_probe_cssid_map( $emifree_en_form );
$emifree_de_cssids   = emifree_probe_cssid_map( $emifree_de_form );

printf( "EN form name    : %s\n", $emifree_en_settings['form-name'] ?? '(none)' );
printf( "DE form name    : %s\n", $emifree_de_settings['form-name'] ?? '(none)' );
printf( "EN e-mail body  : %s\n", isset( $emifree_en_settings['email']['message'] ) ? str_replace( "\n", "\\n", $emifree_en_settings['email']['message'] ) : '(none)' );
printf( "known prefixes  : %s\n", implode( ', ', emifree_atomic_form_name_prefixes() ) );

$emifree_fail = 0;

/* 1. Known slug on the English document. */
list( $ok ) = emifree_probe_run_case(
	array(
		'label'          => '1. known slug (/en/?quote=mechanical)',
		'post_id'        => $emifree_en_post,
		'form_element'   => $emifree_en_form,
		'cssid_map'      => $emifree_en_cssids,
		'widget_settings' => $emifree_en_settings,
		'values'         => array(
			'name'    => 'Jane Doe',
			'email'   => 'jane@example.com',
			'company' => 'ACME',
			'message' => 'I would like a quote for Mechanical Filtration.',
		),
		'quote_slug'     => 'mechanical',
		'expect_product' => true,
	)
);
$emifree_fail += $ok ? 0 : 1;

/* 2. Unknown slug. */
list( $ok ) = emifree_probe_run_case(
	array(
		'label'          => '2. unknown slug (/en/?quote=laser)',
		'post_id'        => $emifree_en_post,
		'form_element'   => $emifree_en_form,
		'cssid_map'      => $emifree_en_cssids,
		'widget_settings' => $emifree_en_settings,
		'values'         => array(
			'name'    => 'Jane Doe',
			'email'   => 'jane@example.com',
			'company' => 'ACME',
			'message' => 'Hello, we have a question about your filters.',
		),
		'quote_slug'     => 'laser',
		'expect_product' => false,
	)
);
$emifree_fail += $ok ? 0 : 1;

/* 3. No slug at all. */
list( $ok ) = emifree_probe_run_case(
	array(
		'label'          => '3. no slug (/en/)',
		'post_id'        => $emifree_en_post,
		'form_element'   => $emifree_en_form,
		'cssid_map'      => $emifree_en_cssids,
		'widget_settings' => $emifree_en_settings,
		'values'         => array(
			'name'    => 'Jane Doe',
			'email'   => 'jane@example.com',
			'company' => 'ACME',
			'message' => 'Hello, we have a question about your filters.',
		),
		'quote_slug'     => null,
		'expect_product' => false,
	)
);
$emifree_fail += $ok ? 0 : 1;

/* 4. The German document: card 1.2 added "Emifree Kontakt" to the shared
 *    prefix list, so the German form is ours now — the product travels
 *    with the German label. */
list( $ok ) = emifree_probe_run_case(
	array(
		'label'          => '4. DE page (/de/?quote=mechanical) — the German form is ours since card 1.2',
		'post_id'        => $emifree_de_post,
		'form_element'   => $emifree_de_form,
		'cssid_map'      => $emifree_de_cssids,
		'widget_settings' => $emifree_de_settings,
		'values'         => array(
			'name'    => 'Hans Mustermann',
			'email'   => 'hans@example.com',
			'company' => 'ACME GmbH',
			'message' => 'Guten Tag, wir haben eine Frage zu Ihren Filtern.',
		),
		'quote_slug'     => 'mechanical',
		'expect_product' => true,
	)
);
$emifree_fail += $ok ? 0 : 1;

/* 5. A form that is not ours. */
$emifree_other_settings = $emifree_en_settings;
$emifree_other_settings['form-name'] = 'Some Other Form';
list( $ok ) = emifree_probe_run_case(
	array(
		'label'          => '5. a form that is not ours (Some Other Form)',
		'post_id'        => $emifree_en_post,
		'form_element'   => $emifree_en_form,
		'cssid_map'      => $emifree_en_cssids,
		'widget_settings' => $emifree_other_settings,
		'values'         => array(
			'name'    => 'Jane Doe',
			'email'   => 'jane@example.com',
			'company' => 'ACME',
			'message' => 'Hello, we have a question about your filters.',
		),
		'quote_slug'     => 'mechanical',
		'expect_product' => false,
	)
);
$emifree_fail += $ok ? 0 : 1;

/* 6. A slug that needs sanitising. */
list( $ok ) = emifree_probe_run_case(
	array(
		'label'          => '6. dirty slug (/en/?quote=Mechanical!) — sanitize_key()',
		'post_id'        => $emifree_en_post,
		'form_element'   => $emifree_en_form,
		'cssid_map'      => $emifree_en_cssids,
		'widget_settings' => $emifree_en_settings,
		'values'         => array(
			'name'    => 'Jane Doe',
			'email'   => 'jane@example.com',
			'company' => 'ACME',
			'message' => 'I would like a quote for Mechanical Filtration.',
		),
		'quote_slug'     => 'Mechanical!',
		'expect_product' => true,
	)
);
$emifree_fail += $ok ? 0 : 1;

/* 7. The visitor deletes the prefilled text: the attribution stays. */
list( $ok ) = emifree_probe_run_case(
	array(
		'label'          => '7. the visitor emptied the message — the attribution stays',
		'post_id'        => $emifree_en_post,
		'form_element'   => $emifree_en_form,
		'cssid_map'      => $emifree_en_cssids,
		'widget_settings' => $emifree_en_settings,
		'values'         => array(
			'name'    => 'Jane Doe',
			'email'   => 'jane@example.com',
			'company' => 'ACME',
			'message' => '',
		),
		'quote_slug'     => 'mechanical',
		'expect_product' => true,
	)
);
$emifree_fail += $ok ? 0 : 1;

/* The label of the German document: what card 1.2 will put in the mail. */
$_POST['post_id'] = $emifree_de_post;
printf( "\nlabel for the German document : %s\n", emifree_atomic_form_quote_label( 'mechanical' ) );
$_POST['post_id'] = $emifree_en_post;
printf( "label for the English document: %s\n", emifree_atomic_form_quote_label( 'mechanical' ) );

printf( "\nRESULT: %s (%d problem(s))\n", $emifree_fail ? 'FAIL' : 'PASS', $emifree_fail );
exit( $emifree_fail ? 1 : 0 );
