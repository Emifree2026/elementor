#!/usr/bin/env node
/**
 * Drift gate — the classic theme is the specification, the pipeline is the
 * transcription, and this gate fails when the two disagree.
 *
 *   node tools/drift-gate.mjs                     # gate: non-zero on drift
 *   node tools/drift-gate.mjs --report            # report only, always exit 0
 *   node tools/drift-gate.mjs --json              # machine-readable
 *
 * WHY THIS EXISTS
 * ---------------
 * The pipeline's copy was transcribed from the classic theme BY HAND, and the
 * transcription rotted in silence:
 *
 *   - 2026-12-01  the Technology section lost its "How it works" panels.
 *   - 2026-12-07  the Technology card copy was re-cut (title = filtration type,
 *                 logo instead of text, `claim` instead of subtitle/description).
 *   - 2026-12-09  the Spanish tree landed in the classic theme.
 *
 * None of that reached pipeline/src/. Nothing failed loudly, because every task
 * verified "my slice is right" while the site moved underneath it. The Spanish
 * tree is still absent from the pipeline entirely — the classic theme has nine
 * product templates (3 products x 3 languages) and the pipeline has six
 * payloads (3 x 2).
 *
 * HOW
 * ---
 * Two sides, one shape:
 *
 *   classic side   scripts/dump-classic-content.php  -> JSON of the classic
 *                  theme's own data functions. Runs without the classic site
 *                  being up (it stubs the handful of WP functions the modules
 *                  call).
 *   pipeline side  pipeline/src/comparable.mjs        -> the same shape, built
 *                  from the transcribed content.
 *
 * Both are flattened to SETS OF COPY STRINGS per section, because the two use
 * different key names (`badge_bg` vs `badgeBg`) — a key diff would be noise.
 * The gate then diffs the sets in BOTH directions:
 *
 *   only in classic   the site has copy the pipeline never picked up
 *   only in pipeline  the pipeline still carries copy the site has dropped
 *
 * The second direction is the one that catches deletions like the Technology
 * panels; the first catches additions like the new claim copy and Spanish.
 *
 * EXIT CODES
 * ----------
 *   0  no drift
 *   1  drift found (the gate failed)
 *   2  the gate could not run — environment problem, NOT drift
 */

import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = dirname(HERE);

/**
 * Run the classic extractor and parse its JSON.
 *
 * @param {string} php Path to the PHP binary.
 * @param {string} guard Path to the php guard ini.
 * @returns {object}
 */
function extractClassic(php, guard) {
	const script = join(REPO, 'scripts', 'dump-classic-content.php');
	let out;
	try {
		out = execFileSync(php, ['-c', guard, script], {
			encoding: 'utf8',
			maxBuffer: 64 * 1024 * 1024,
		});
	} catch (e) {
		const stderr = e.stderr ? String(e.stderr) : '';
		throw new Error(
			`the classic extractor failed — this is an ENVIRONMENT problem, not drift.\n${stderr}`
		);
	}
	try {
		return JSON.parse(out);
	} catch {
		throw new Error('the classic extractor did not emit valid JSON');
	}
}

/**
 * Flatten the classic JSON into per-section comparison surfaces.
 *
 * Uses the SAME normalizer as the pipeline side (imported from
 * pipeline/src/comparable.mjs). If the two sides filtered differently, every
 * difference would be a false positive.
 *
 * Each section yields TWO things:
 *   text    the section's visible copy as one blob — used for CONTAINMENT
 *           checks, because the classic theme wraps its copy across source
 *           lines while the pipeline holds whole sentences (and vice versa:
 *           the pipeline splits the accent word out of a heading, the classic
 *           does not).
 *   chunks  the individual meaningful strings — used to name WHAT drifted.
 *
 * @param {object} classic Extracted classic content.
 * @param {(node: *) => string[]} stringsOf Shared normalizer.
 * @param {Set<string>} [ownedDe] The `<section>-de` buckets the pipeline
 *   owns a German module for. A German template whose section is in this set
 *   is compared against that bucket instead of the catch-all `landing-de`.
 * @returns {Record<string, {text: string, chunks: string[]}>}
 */
function classicBySection(classic, stringsOf, ownedDe = new Set()) {
	const out = {};

	const merge = (key, chunks) => {
		out[key] = out[key] ?? { text: '', chunks: [] };
		out[key].chunks.push(...chunks);
		out[key].text = (out[key].text + ' ' + chunks.join(' ')).trim();
	};

	// The language a section's copy belongs to. The classic theme serves three
	// languages, and the pipeline's landing copy is EN (with the German page
	// carried by specs/de-landing-map.json). Comparing the German template
	// against the English module would report every German sentence as
	// "missing from the pipeline", which is noise.
	//
	// The data functions hold the EN copy; the `-de` / `-es` templates hold
	// the translations.
	const langOf = (key) => {
		if (/-de$/.test(key)) return 'de';
		if (/-es$/.test(key)) return 'es';
		return 'en';
	};

	for (const [section, value] of Object.entries(classic)) {
		if (section.startsWith('_')) continue;
		if (section === 'products') {
			for (const [line, data] of Object.entries(value)) {
				// The classic keys are `mechanical` / `mechanical-de`; the
				// pipeline's are `products-mechanical` / `products-de-mechanical`.
				merge(`products-${line}`, stringsOf(data));
			}
			continue;
		}
		if (section === 'catalogue') {
			// The catalogue PDF list — pure data on both sides.
			merge('catalogue', stringsOf(value));
			continue;
		}
		if (section === 'templates') {
			// The section HEADINGS and CTA labels live in the templates, not in
			// the data functions. Fold them into their section so the two sides
			// are compared over the same surface — the copy a visitor reads.
			//
			// The EN templates fold into the plain section name. The DE and ES
			// templates fold into `landing-de` / `landing-es` — the catch-all
			// buckets for a whole language.
			//
			// EXCEPT for a section the pipeline owns a German module for: the
			// copy map is retired, so each German section is built from its
			// own module, and the classic's German template is compared
			// against THAT module — in its own `<section>-de` bucket. The
			// lines also stay in the catch-all, because the copy map still
			// carries the sections that have not graduated yet, and the map
			// is flat: several of its strings serve more than one section.
			for (const [key, lines] of Object.entries(value)) {
				const lang = langOf(key);
				// The Knowledge HUB's sub-pages fold into one section — they
				// are one surface, not four.
				if (key.startsWith('knowledge-hub')) {
					merge(lang === 'en' ? 'knowledge-hub' : `landing-${lang}`, lines.flatMap((l) => stringsOf(l)));
					continue;
				}
				const base = key.replace(/-de$|-es$/, '');
				// Each line is one element's text — flatten them SEPARATELY.
				// Joining them first would rebuild the blob this split exists
				// to avoid.
				const chunks = lines.flatMap((l) => stringsOf(l));
				if (lang === 'en') {
					merge(base, chunks);
					continue;
				}
				merge(`landing-${lang}`, chunks);
				if ('de' === lang && ownedDe.has(`${base}-de`)) {
					merge(`${base}-de`, chunks);
				}
			}
			continue;
		}
		merge(section, stringsOf(value));
	}

	return out;
}

/**
 * Does `needle` appear in `haystack`?
 *
 * Containment, not equality: the classic wraps a sentence across source lines
 * and the pipeline splits the accent word out of a heading, so exact equality
 * would report every heading as drifted.
 *
 * @param {string} haystack The full section text.
 * @param {string} needle   The string to look for.
 * @returns {boolean}
 */
function contains(haystack, needle) {
	if (!needle) return false;
	return haystack.includes(needle);
}

/**
 * Compare two section surfaces.
 *
 * Containment in BOTH directions:
 *   - a pipeline string the classic text does not contain -> the pipeline
 *     carries copy the site has dropped (or never had).
 *   - a classic chunk the pipeline text does not contain -> the pipeline is
 *     missing copy the site has.
 *
 * @param {{text: string, chunks: string[]}} classic Classic surface.
 * @param {{text: string, chunks: string[]}} pipeline Pipeline surface.
 * @returns {{onlyClassic: string[], onlyPipeline: string[]}}
 */
function diffSurfaces(classic, pipeline) {
	return {
		onlyClassic: classic.chunks.filter((c) => !contains(pipeline.text, c)),
		onlyPipeline: pipeline.chunks.filter((p) => !contains(classic.text, p)),
	};
}

/**
 * Shorten a string for display.
 *
 * @param {string} s String.
 * @returns {string}
 */
function clip(s, n = 96) {
	return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

async function main() {
	const args = process.argv.slice(2);
	const reportOnly = args.includes('--report');
	const asJson = args.includes('--json');

	const env = JSON.parse(
		readFileSync(join(REPO, 'specs', 'environment.json'), 'utf8')
	);
	const php = env.tools.php;
	const guard = join(REPO, 'tools', 'php-guard.ini');

	if (!existsSync(php)) {
		console.error(`[ENV ERROR] PHP binary not found: ${php}`);
		process.exit(2);
	}

	let classic;
	try {
		classic = extractClassic(php, guard);
	} catch (e) {
		console.error(`[ENV ERROR] ${e.message}`);
		process.exit(2);
	}

	// The environment-independence guard runs first: a probe that hardcodes a
	// site path or a port can report a content failure that does not exist, so
	// the drift result would not be trustworthy until that is clean.
	try {
		const guardPath = fileURLToPath(new URL('./check-env-independence.mjs', import.meta.url));
		execFileSync(process.execPath, [guardPath], {
			encoding: 'utf8',
			stdio: 'pipe',
		});
	} catch (e) {
		throw new Error(
			`the environment-independence guard failed — a probe hardcodes a site path or a port.\n` +
				(e.stdout ?? '') +
				(e.stderr ?? '')
		);
	}

	const { comparableBySection, stringsOf, ownedDeSections } = await import(
		new URL('../pipeline/src/comparable.mjs', import.meta.url).href
	);
	const pipelineRaw = comparableBySection();

	// The pipeline side gets the same surface shape as the classic side.
	const pipeline = {};
	for (const [section, chunks] of Object.entries(pipelineRaw)) {
		pipeline[section] = { text: chunks.join(' '), chunks };
	}

	const classicSections = classicBySection(classic, stringsOf, ownedDeSections());

	const findings = [];
	const sectionsChecked = [];

	for (const section of Object.keys(classicSections).sort()) {
		const c = classicSections[section];
		const p = pipeline[section] ?? { text: '', chunks: [] };

		// A section the pipeline has no counterpart for is a whole-section
		// gap — report it as such rather than a hundred line diffs.
		if (!pipeline[section]) {
			findings.push({
				section,
				kind: 'missing-section',
				onlyClassic: c.chunks,
				onlyPipeline: [],
			});
			continue;
		}

		sectionsChecked.push(section);

		const { onlyClassic, onlyPipeline } = diffSurfaces(c, p);
		if (onlyClassic.length || onlyPipeline.length) {
			findings.push({
				section,
				kind: 'string-drift',
				onlyClassic,
				onlyPipeline,
			});
		}
	}

	// Sections the pipeline has that the classic extract does not cover.
	for (const section of Object.keys(pipeline).sort()) {
		if (!classicSections[section]) {
			findings.push({
				section,
				kind: 'extra-section',
				onlyClassic: [],
				onlyPipeline: pipeline[section].chunks,
			});
		}
	}

	if (asJson) {
		console.log(JSON.stringify({ findings, sectionsChecked }, null, 2));
		process.exit(findings.length && !reportOnly ? 1 : 0);
	}

	console.log('\nDrift gate — classic theme (spec) vs pipeline (transcription)\n');
	console.log(`  classic theme: ${classic._meta?.theme_dir ?? '?'}`);
	console.log(`  sections compared: ${sectionsChecked.length}`);

	if (!findings.length) {
		console.log('\n  [ok  ] no drift — the pipeline matches the classic theme\n');
		process.exit(0);
	}

	for (const f of findings) {
		console.log(`\n  [DRIFT] ${f.section}  (${f.kind})`);
		if (f.onlyClassic.length) {
			console.log(`    only in CLASSIC (${f.onlyClassic.length}) — the pipeline is missing:`);
			f.onlyClassic.slice(0, 25).forEach((s) => console.log(`       - ${clip(s)}`));
			if (f.onlyClassic.length > 25) {
				console.log(`       … and ${f.onlyClassic.length - 25} more`);
			}
		}
		if (f.onlyPipeline.length) {
			console.log(`    only in PIPELINE (${f.onlyPipeline.length}) — the site has dropped these:`);
			f.onlyPipeline.slice(0, 25).forEach((s) => console.log(`       - ${clip(s)}`));
			if (f.onlyPipeline.length > 25) {
				console.log(`       … and ${f.onlyPipeline.length - 25} more`);
			}
		}
	}

	console.log(
		`\nRESULT: FAIL — ${findings.length} section(s) drifted from the classic theme.\n` +
			'The classic theme is the specification. Reconcile the pipeline against it.\n'
	);
	process.exit(reportOnly ? 0 : 1);
}

main().catch((e) => {
	console.error(`[ENV ERROR] ${e.message}`);
	process.exit(2);
});
