<?php
/**
 * The Elementor hero uses one background video (att 54); production cross-fades
 * two. Compare the attachment metadata of the media copy with the theme files.
 *
 *   php probe-hero-video-meta.php
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$att = 54;
$meta = wp_get_attachment_metadata( $att );
$file = get_attached_file( $att );

printf( "att %d  %s\n", $att, basename( $file ) );
printf( "  size      %s bytes\n", number_format( filesize( $file ) ) );
printf( "  width     %s\n", isset( $meta['width'] ) ? $meta['width'] : '?' );
printf( "  height    %s\n", isset( $meta['height'] ) ? $meta['height'] : '?' );
printf( "  length    %s s\n", isset( $meta['length'] ) ? $meta['length'] : '?' );
printf( "  mime      %s\n", isset( $meta['mime_type'] ) ? $meta['mime_type'] : '?' );
printf( "  file      %s\n", isset( $meta['filesize'] ) ? number_format( $meta['filesize'] ) . ' bytes' : '?' );

/**
 * Pull width/height/duration out of an mp4 without ffprobe.
 *
 * @param string $path MP4 path.
 * @return array.
 */
function emifree_mp4_info( $path ) {
	$out = array( 'width' => null, 'height' => null, 'duration' => null );

	$handle = fopen( $path, 'rb' );
	if ( ! $handle ) {
		return $out;
	}

	// Walk the top-level boxes; tkhd holds the dimensions, mvhd the duration.
	$size = filesize( $path );
	$offset = 0;

	while ( $offset < $size ) {
		fseek( $handle, $offset );
		$header = fread( $handle, 8 );
		if ( strlen( $header ) < 8 ) {
			break;
		}
		$box_size = unpack( 'N', substr( $header, 0, 4 ) )[1];
		$box_type = substr( $header, 4, 4 );
		$header_size = 8;

		if ( 1 === $box_size ) {
			$ext = fread( $handle, 8 );
			$box_size = unpack( 'J', $ext )[1];
			$header_size = 16;
		} elseif ( 0 === $box_size ) {
			$box_size = $size - $offset;
		}

		if ( 'moov' === $box_type || 'trak' === $box_type || 'mdia' === $box_type ) {
			$offset += $header_size;
			continue;
		}

		$read_len = min( 4096, max( 0, $box_size - $header_size ) );
		$body    = $read_len > 0 ? fread( $handle, $read_len ) : '';

		if ( 'tkhd' === $box_type && strlen( $body ) > 60 ) {
			$version = ord( $body[0] );
			$base = ( 1 === $version ) ? 96 : 84;
			// width/height are the last 8 bytes of the box as 16.16 fixed.
			$w = unpack( 'N', substr( $body, $base - 8, 4 ) )[1];
			$h = unpack( 'N', substr( $body, $base - 4, 4 ) )[1];
			$out['width']  = (int) round( $w / 65536 );
			$out['height'] = (int) round( $h / 65536 );
		}

		if ( 'mvhd' === $box_type && strlen( $body ) > 20 ) {
			$version = ord( $body[0] );
			if ( 1 === $version && strlen( $body ) > 28 ) {
				$timescale = unpack( 'N', substr( $body, 20, 4 ) )[1];
				$duration  = unpack( 'J', substr( $body, 24, 8 ) )[1];
			} elseif ( 0 === $version && strlen( $body ) > 20 ) {
				$timescale = unpack( 'N', substr( $body, 12, 4 ) )[1];
				$duration  = unpack( 'N', substr( $body, 16, 4 ) )[1];
			}
			if ( $timescale > 0 ) {
				$out['duration'] = round( $duration / $timescale, 2 );
			}
		}

		$offset += $box_size;
	}

	fclose( $handle );
	return $out;
}

echo "\n=== mp4 box inspection ===\n";
$theme = get_template_directory();
$files = array(
	'media att 54'      => $file,
	'theme primary'     => $theme . '/assets/videos/Video Project hero.mp4',
	'theme secondary'   => $theme . '/assets/videos/Landing Video_2.1.mp4',
);

foreach ( $files as $label => $path ) {
	if ( ! file_exists( $path ) ) {
		printf( "%-18s MISSING\n", $label );
		continue;
	}
	$info = emifree_mp4_info( $path );
	printf(
		"%-18s %-28s %sx%s  %ss  %s bytes\n",
		$label,
		basename( $path ),
		$info['width'] ?? '?',
		$info['height'] ?? '?',
		$info['duration'] ?? '?',
		number_format( filesize( $path ) )
	);
}
