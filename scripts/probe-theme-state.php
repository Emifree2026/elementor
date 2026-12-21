<?php
/**
 * Report which theme the site runs, and what the language resolver says.
 *
 * READ-ONLY.
 */
require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

printf( "active template : %s\n", get_option( 'template' ) );
printf( "active stylesheet: %s\n", get_option( 'stylesheet' ) );
printf( "theme dir        : %s\n", get_stylesheet_directory() );
printf( "emifree_get_lang : %s\n", function_exists( 'emifree_get_lang' ) ? emifree_get_lang() : 'n/a' );
printf( "post_language(135): %s\n", function_exists( 'emifree_get_post_language' ) ? var_export( emifree_get_post_language( 135 ), true ) : 'n/a' );
printf( "meta 135         : %s\n", var_export( get_post_meta( 135, 'emifree_language', true ), true ) );
printf( "GET preview_id   : %s\n", var_export( isset( $_GET['preview_id'] ) ? $_GET['preview_id'] : '(unset)', true ) );
