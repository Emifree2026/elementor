<?php
/**
 * Show what the extractor's element-text pass can see, and why.
 *
 *   php probe-extractor-order.php <template-file>
 *
 * READ-ONLY. The extractor strips comments and PHP blocks before it reads
 * the markup for visible copy, and the ORDER matters more than it looks:
 *
 *   the `//` stripper runs first   →  it eats the tag that CLOSES a PHP
 *                                    block, the block stays open, and the
 *                                    next block merges with it — so the
 *                                    removal swallows the MARKUP between
 *                                    the two
 *   the PHP blocks run first        →  the markup survives
 *
 * That bug hid "Featured Articles", "Free Calculators" and "Read article"
 * from the Knowledge section, and the drift gate reported them as "only in
 * the pipeline" when the classic has them. This tool prints the two
 * results side by side, so a change to the extractor can be checked at once.
 */

$emifree_file = $argv[1] ?? '';

if ( ! $emifree_file || ! is_readable( $emifree_file ) ) {
	fwrite( STDERR, "usage: php probe-extractor-order.php <template-file>\n" );
	exit( 1 );
}

$emifree_src = file_get_contents( $emifree_file );

/**
 * The element-text pass, under one preprocessing order.
 *
 * @param string $src      The template source.
 * @param bool   $php_first Whether the PHP blocks are removed first.
 * @return string[]
 */
function emifree_element_text( $src, $php_first ) {
	$src = preg_replace( '#<!--.*?-->#s', ' ', $src );
	$src = preg_replace( '#/\*.*?\*/#s', ' ', $src );

	if ( $php_first ) {
		$src = preg_replace( '#<\?php.*?\?>#s', ' ', $src );
		$src = preg_replace( '#//[^\n]*#', ' ', $src );
	} else {
		$src = preg_replace( '#//[^\n]*#', ' ', $src );
		$src = preg_replace( '#<\?php.*?\?>#s', ' ', $src );
	}

	preg_match_all(
		'#<(h1|h2|h3|h4|p|li|a|button|span|figcaption|blockquote)\b[^>]*>(.*?)</\1>#is',
		(string) $src,
		$emifree_matches,
		PREG_SET_ORDER
	);

	$emifree_out = array();
	foreach ( $emifree_matches as $emifree_match ) {
		$emifree_inner = preg_replace( '#<svg\b.*?</svg>#is', ' ', $emifree_match[2] );
		$emifree_inner = trim( preg_replace( '/\s+/', ' ', strip_tags( (string) $emifree_inner ) ) );
		if ( '' === $emifree_inner ) {
			continue;
		}
		$emifree_out[] = $emifree_inner;
	}

	return $emifree_out;
}

$emifree_current = emifree_element_text( $emifree_src, false );
$emifree_php_first = emifree_element_text( $emifree_src, true );

printf( "file: %s\n", $emifree_file );
printf( "  // first (the old order): %d strings\n", count( $emifree_current ) );
printf( "  PHP first (the order now): %d strings\n\n", count( $emifree_php_first ) );

$emifree_only = array_diff( $emifree_php_first, $emifree_current );
if ( $emifree_only ) {
	echo "  visible only with the PHP blocks removed first:\n";
	foreach ( $emifree_only as $emifree_string ) {
		printf( "    %s\n", substr( $emifree_string, 0, 90 ) );
	}
}
