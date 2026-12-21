<?php
/**
 * Rebuild an Elementor atomic stylesheet for one document, from PHP CLI.
 *
 * WHY THIS EXISTS
 * ---------------
 * Elementor writes the atomic-widget stylesheet as a side effect of a normal
 * front-end render, not when the document is read:
 *
 *   elementor/post/render                     -> Atomic_Styles_Manager::$post_ids[]
 *   elementor/frontend/after_enqueue_post_styles -> Atomic_Styles_Manager::enqueue_styles()
 *       -> do_action('elementor/atomic-widgets/styles/register')  (registers ['local',<id>,'frontend'])
 *       -> CSS_Files_Manager::get()  -> writes
 *          uploads/elementor/css/local-<id>-frontend-{desktop,tablet,mobile}.css
 *
 * `Document::save()` (what the theme's emifree_flush_elementor_document_cache()
 * calls) regenerates the classic per-post CSS and drops the 24h element cache,
 * but NOT the atomic `local-*.css` files — those only appear on a render.
 * `CSS_Files_Manager::get()` regenerates whenever the expected file is missing
 * on disk, so a document that has never been rendered simply produces its
 * stylesheet on the first front-end hit.
 *
 * This script runs that same pipeline in CLI so the files exist without
 * waiting for a page view, and so a diff against the source document can be
 * taken at any time.
 *
 * It does NOT delete `_elementor_element_cache` / `_elementor_css`: use
 * elementor/update-page-settings with `{}` for that.
 *
 *   php rebuild-atomic-css.php <post_id> [post_id ...] [--force]
 *
 * `--force` INVALIDATES the stylesheet's cache leaf — the
 * `['local', <id>, 'frontend']` node of Elementor's cache-validity tree —
 * and then runs the render pipeline.
 *
 * That is what makes the file get rewritten. `CSS_Files_Manager::get()`
 * serves the file on disk while the cache leaf says "valid", and only
 * regenerates when the leaf is invalid:
 *
 *   if ( $is_cache_valid && $this->has_non_empty_file( $path ) ) { return the file; }
 *   $css = $get_css();  $this->write_atomically( $path, $css );
 *
 * So a document change leaves the OLD CSS on the page until the leaf is
 * invalidated. Invalidating is enough — the file is overwritten IN PLACE,
 * and nothing on disk is deleted.
 *
 * (The other route is to delete the generated files, which is what the
 * theme's own `?emifree_rebuild_css=<id>` mu-plugin does. That works too,
 * but it destroys a working stylesheet to rebuild it, and the invalidation
 * is the mechanism Elementor itself uses. The post META is not touched
 * either way — the generated files are derived artifacts.)
 */

require_once __DIR__ . '/../tools/wp-env.php';
$emifree_site = emifree_wp_boot();

$emifree_ids = array_slice( $argv, 1 );
$emifree_force = in_array( '--force', $emifree_ids, true );
$emifree_ids = array_values(
	array_filter(
		$emifree_ids,
		function ( $emifree_arg ) {
			return '-' !== substr( (string) $emifree_arg, 0, 1 );
		}
	)
);
if ( ! $emifree_ids ) {
	fwrite( STDERR, "Usage: php rebuild-atomic-css.php <post_id> [post_id ...] [--force]\n" );
	exit( 1 );
}

$emifree_css_dir = trailingslashit( wp_upload_dir()['basedir'] ) . 'elementor/css/';

\Elementor\Plugin::$instance->frontend->init();

foreach ( $emifree_ids as $emifree_arg ) {
	$emifree_pid = (int) $emifree_arg;

	if ( ! get_post( $emifree_pid ) ) {
		printf( "post %d: MISSING\n", $emifree_pid );
		continue;
	}

	if ( $emifree_force ) {
		// Drop the cache-validity leaf, so the render below rewrites the
		// stylesheet instead of serving the stale file.
		$emifree_cache = new \Elementor\Modules\AtomicWidgets\Styles\CacheValidity\Cache_Validity();
		$emifree_cache->invalidate( array( 'local', $emifree_pid, 'frontend' ) );
		printf( "post %d: invalidated the ['local',%d,'frontend'] cache leaf\n", $emifree_pid, $emifree_pid );
	}

	do_action( 'elementor/post/render', $emifree_pid );
	do_action( 'elementor/frontend/after_enqueue_post_styles' );

	$emifree_files = glob( $emifree_css_dir . 'local-' . $emifree_pid . '-*.css' );
	sort( $emifree_files );

	printf( "post %d (%s): %d stylesheet(s)\n", $emifree_pid, get_the_title( $emifree_pid ), count( $emifree_files ) );
	foreach ( $emifree_files as $emifree_file ) {
		printf(
			"   %-46s %7d bytes  %s\n",
			basename( $emifree_file ),
			filesize( $emifree_file ),
			gmdate( 'Y-m-d H:i:s', filemtime( $emifree_file ) )
		);
	}
}
