#!/usr/bin/env node
/**
 * DEPRECATED — use `scripts/restore-elementor-data.php` instead.
 *
 * This tool reconstructed an atomic `build-composition` payload from a
 * backup dump and published it. That reconstruction is LOSSY:
 *
 *   - the dump stores `elType: "widget"` plus a `widgetType`, and the
 *     payload needs the widgetType as the TAG;
 *   - the editor requires an `e-background-video-controls` child even when
 *     the dump's `show_controls` is false;
 *   - the global class handles (`e-225deb18-a850`) are not the label names
 *     the payload's `classes` map takes.
 *
 * And it REPORTED SUCCESS when `build-composition` had errored, so a failed
 * restore looked like a successful one. Do not use this for restores.
 *
 * A backup dump IS `_elementor_data`, so the correct restore writes it back
 * verbatim:
 *
 *   php scripts/restore-elementor-data.php <post_id> <backup.json>
 *
 * That script round-trip-checks the stored tree against the backup and
 * refuses to claim success on a mismatch. The Elementor cache is then
 * busted with `elementor-update-page-settings { post_id, settings: {} }`.
 *
 * @deprecated
 * @module restore-document
 */

process.stderr.write(
	'tools/restore-document.mjs is deprecated.\n' +
		'Use: php scripts/restore-elementor-data.php <post_id> <backup.json>\n'
);
process.exit(1);
