<?php
/**
 * Verify the translation-twin layer.
 *
 *   php probe-translation-twins.php
 *
 * Answers the question the site owner asked: "what happens if a user wants
 * to modify only the German page?" — and proves the answer:
 *
 *   1. every page carries its language and a link to its twin,
 *   2. the twin links are symmetric, and
 *   3. the EN document can be copied onto a target page without touching
 *      the source — the copy path is exercised on a THROWAWAY page, so no
 *      live document is modified.
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

// The copy path checks capabilities, so act as an administrator.
$emifree_admin = get_users( array( 'role' => 'administrator', 'number' => 1 ) );
if ( $emifree_admin ) {
	wp_set_current_user( $emifree_admin[0]->ID );
}

/**
 * The seeded pages and the twin each one must point at.
 */
$emifree_pairs = array(
	72  => 135, // EN landing  -> DE landing
	44  => 45,  // EN mechanical -> DE mechanical
	46  => 47,  // EN electrostatic -> DE electrostatic
	48  => 49,  // EN dust -> DE dust
);

echo "language + twin\n";
$emifree_ok = true;

foreach ( $emifree_pairs as $emifree_en => $emifree_de ) {
	$emifree_en_lang = emifree_get_post_language( $emifree_en );
	$emifree_de_lang = emifree_get_post_language( $emifree_de );
	$emifree_en_twin = emifree_get_translation_of( $emifree_en );
	$emifree_de_twin = emifree_get_translation_of( $emifree_de );

	$emifree_en_ok = ( 'en' === $emifree_en_lang ) && ( (int) $emifree_en_twin === (int) $emifree_de );
	$emifree_de_ok = ( 'de' === $emifree_de_lang ) && ( (int) $emifree_de_twin === (int) $emifree_en );

	$emifree_ok = $emifree_ok && $emifree_en_ok && $emifree_de_ok;

	printf(
		"  %3d %-26s %-3s -> %-3d %-7s | %3d %-26s %-3s -> %-3d %-7s | %s\n",
		$emifree_en,
		get_the_title( $emifree_en ),
		$emifree_en_lang ? $emifree_en_lang : '--',
		(int) $emifree_en_twin,
		$emifree_en_ok ? 'ok' : 'BROKEN',
		$emifree_de,
		get_the_title( $emifree_de ),
		$emifree_de_lang ? $emifree_de_lang : '--',
		(int) $emifree_de_twin,
		$emifree_de_ok ? 'ok' : 'BROKEN',
		( $emifree_en_ok && $emifree_de_ok ) ? 'ok' : 'BROKEN'
	);
}

// The pages that must carry a language even without a twin.
echo "\nother seeded pages\n";
foreach ( array( 42, 43 ) as $emifree_id ) {
	$emifree_lang = emifree_get_post_language( $emifree_id );
	printf( "  %3d %-30s %s\n", $emifree_id, get_the_title( $emifree_id ), $emifree_lang ? $emifree_lang : '(unset)' );
}

/* ---------------------------------------------------------------------------
 * The copy path — on a throwaway page.
 * ------------------------------------------------------------------------ */

echo "\ncopy the EN layout onto a throwaway page\n";

$emifree_source = 44;
$emifree_before = get_post_meta( $emifree_source, '_elementor_data', true );

$emifree_scratch = wp_insert_post(
	array(
		'post_title'  => 'ZZ scratch twin test',
		'post_name'   => 'zz-scratch-twin-test',
		'post_type'   => 'page',
		'post_status' => 'draft',
	)
);

if ( is_wp_error( $emifree_scratch ) || ! $emifree_scratch ) {
	echo "  could not create the scratch page\n";
	exit( 1 );
}

$emifree_result = emifree_copy_elementor_document( $emifree_source, $emifree_scratch );

if ( is_wp_error( $emifree_result ) ) {
	printf( "  FAILED: %s\n", $emifree_result->get_error_message() );
	$emifree_ok = false;
} else {
	$emifree_after = get_post_meta( $emifree_scratch, '_elementor_data', true );
	$emifree_mode  = get_post_meta( $emifree_scratch, '_elementor_edit_mode', true );
	$emifree_same  = ( $emifree_before === $emifree_after );

	printf( "  copied            : yes\n" );
	printf( "  layout identical  : %s\n", $emifree_same ? 'yes' : 'NO' );
	printf( "  edit mode         : %s\n", $emifree_mode ? $emifree_mode : '(none)' );
	printf( "  source untouched  : %s\n", ( get_post_meta( $emifree_source, '_elementor_data', true ) === $emifree_before ) ? 'yes' : 'NO' );

	$emifree_ok = $emifree_ok && $emifree_same && ( 'builder' === $emifree_mode );
}

// Remove the scratch page.
wp_delete_post( $emifree_scratch, true );
printf( "  scratch removed   : %s\n", get_post( $emifree_scratch ) ? 'NO' : 'yes' );

printf( "\n%s\n", $emifree_ok ? 'PASS — the German page can be edited on its own.' : 'FAIL' );
