/**
 * German content for the landing page.
 *
 * Every string here is copied VERBATIM from the classic theme's German
 * templates — currently `template-parts/section-technology-de.php`. Nothing is
 * invented and nothing is paraphrased.
 *
 * ── WHY THIS MODULE EXISTS ───────────────────────────────────────────────
 *
 * The German landing document (post 135) was originally built by copying the
 * English document and applying a STRING MAP (`specs/de-landing-map.json`).
 * That approach is retired: it cannot survive the owner editing the German
 * page, because the next map application overwrites their edit.
 *
 * It also fails in the other direction, which is what happened on 2026-12-16:
 * rebuilding a SECTION from the English module overwrites the German copy the
 * map had put there. The Technology section and the Products section were
 * both rebuilt from `content.mjs` and both went back to English.
 *
 * So each language is a **section-owned document** with its own content
 * module, and this is the German one. When the classic's German template
 * changes, this file changes with it — that is the point.
 *
 * ── THE DE TEMPLATE IS A SELF-CONTAINED TRANSLATION ──────────────────────
 *
 * `section-technology-de.php` does NOT read the shared helper in
 * `inc/technology.php`; it carries its own copy of the data array, its own
 * image dimensions and its own icons. That is why the German strings can be
 * transcribed here without consulting the English data function — and why
 * they do not always match it.
 *
 * @module landing-content-de
 */

/**
 * The Technology section, German.
 *
 * The shape is identical to the English `technology` export in
 * `content.mjs`, so the builder can take either one.
 */
export const technology = {
	// The classic template renders the heading as
	//   Wählen Sie die richtige <span class="text-blue-700">Filtrationstechnologie</span> für Ihren Prozess
	// so the accent word is the only part that differs between the three.
	titleLead: 'Wählen Sie die richtige ',
	titleAccent: 'Filtrationstechnologie',
	titleTail: ' für Ihren Prozess',
	// The joined form, for the drift gate — it compares against the whole
	// string the classic renders.
	title: 'Wählen Sie die richtige Filtrationstechnologie für Ihren Prozess',
	lead:
		'Ob Ölnebel, Emulsionen, Rauch oder ultrafeine Aerosole, unsere Filtersysteme liefern sauberere Luft, geringeren Wartungsaufwand und stabile Leistung.',
	technologies: [
		{
			id: 'eco-air',
			badge: 'Ideal für Ölnebel & Emulsionen',
			badgeBg: '#FEF3C7',
			badgeFg: '#92400E',
			title: 'Mechanische Filtration',
			url: '/de/produkte/mechanische-filtration/',
			logo: 'mechanical/eco_air_final.png',
			logoAlt: 'ECO AIR Cleaner',
			// The two wordmarks have very different transparent margins: the
			// ECO AIR motif fills only 65.6% of its canonical height, the
			// EARIA motif 98.2%. At the SAME canonical height the EARIA
			// letters appear about 50% taller. These two heights make the
			// LETTERS the same size — that is the point. (Tailwind's
			// `h-11` is 44px, `h-7` is 28px.)
			logoHeight: 'h-11',
			logoHeightPx: 44,
			claim:
				'Vergessen Sie häufige manuelle Wartung mit unserem automatischen <strong>Selbstreinigungssystem</strong>',
			cardImage: 'Step3_clean.webp',
			cardImageAlt:
				'Selbstreinigende Düsen spülen das Abscheidemedium ab und recyceln das gesammelte Öl',
			// Die Selbstreinigungs-Stufe: KI-generiert, deshalb sitzt hier
			// das Art.-50-Badge (siehe inc/ai-disclosure.php).
			aiGenerated: true,
			imageWidth: 1024,
			imageHeight: 1024,
			// The "Learn more" cue at the foot of each card — a SPAN in the
			// classic template, because the card itself is the link and a
			// nested <a> would be invalid HTML.
			learnMoreLabel: 'Mehr anzeigen',
			// The row is not an anchor, so the CTA carries the link itself.
			ctaLabel: 'Vergleichen',
		},
		{
			id: 'earia',
			badge: 'Ideal für Rauch & feine Aerosole',
			badgeBg: '#F3E8FF',
			badgeFg: '#6B21A8',
			title: 'Elektrostatische Filtration',
			url: '/de/produkte/elektrostatische-filtration/',
			logo: 'electrostatic/earia_final.png',
			logoAlt: 'EARIA',
			// Smaller canonical box, the same letter height as the ECO AIR
			// wordmark — see the note on the eco-air entry.
			logoHeight: 'h-7',
			logoHeightPx: 28,
			claim:
				'Beseitigt gebrochene Drähte und ungeplante Stillstände dank unserer <strong>Spikelblatt-Technologie</strong>',
			cardImage: 'spikedblade_closeup.jpg',
			cardImageAlt:
				'Nahaufnahme der Spikelblatt-Ionisatoren, die die Partikel ohne einen zu brechenden Draht aufladen',
			// Ein echtes Foto des Spikelblatt-Ionisators, deshalb ohne
			// KI-Badge.
			aiGenerated: false,
			imageWidth: 1888,
			imageHeight: 1280,
			learnMoreLabel: 'Mehr anzeigen',
			ctaLabel: 'Vergleichen',
		},
	],
	ctaTitle: 'Nicht sicher, welche Filtrationstechnologie zu Ihrer Anwendung passt?',
	ctaPrimaryLabel: 'Kostenlose Expertenempfehlung anfordern',
};

/**
 * The Products section, German.
 *
 * From `template-parts/section-products-de.php`, which carries its own card
 * array rather than reading the shared helper — the image filename is
 * hardcoded per card, because the user picked a specific photo for each.
 */
export const products = {
	title: 'Industrielles Luftfiltrations-Produktsortiment',
	lead:
		'Professionelle Filtrationssysteme für CNC-Werkstätten, Metallbearbeitungsbetriebe und industrielle Fertigungsumgebungen.',
	cards: [
		{
			id: 'mechanical',
			title: 'Mechanische Filtration',
			href: '/de/produkte/mechanische-filtration/',
			ariaLabel: 'Mechanische Filtration — Kategorie anzeigen',
		},
		{
			id: 'electrostatic',
			title: 'Elektrostatische Filtration',
			href: '/de/produkte/elektrostatische-filtration/',
			ariaLabel: 'Elektrostatische Filtration — Kategorie anzeigen',
		},
		{
			id: 'dust',
			title: 'Staubfiltration',
			href: '/de/produkte/entstaubung/',
			ariaLabel: 'Staubfiltration — Kategorie anzeigen',
		},
	],
	// The card's hover cue. The classic renders it as a SPAN with an SVG
	// arrow; the builder appends the arrow character.
	ctaLabel: 'Mehr anzeigen',
};
