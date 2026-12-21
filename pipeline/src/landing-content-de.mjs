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
			// The classic's card cue, in German.
			ctaLabel: 'Mehr anzeigen',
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
			// Der klassische Kartenhinweis, in derselben Wortwahl.
			ctaLabel: 'Mehr anzeigen',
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

/**
 * The Hero section, German.
 *
 * From `template-parts/section-hero-de.php`, which is a self-contained
 * translation of the English hero.
 */
export const hero = {
	headline: 'Wartungsarme Luftfiltration',
	chips: [
		{
			id: 'cycle',
			label: 'Selbstreinigend',
			icon: 'cycle',
			href: '#technology',
			ariaSuffix: 'die Technologie dahinter ansehen',
		},
		{
			id: 'energy',
			label: 'Energiesparend',
			icon: 'energy',
			href: null,
			ariaSuffix: null,
		},
		{
			id: 'hepa',
			label: 'HEPA-Filter',
			icon: 'hepa',
			href: '/de/wissen/hepa-filter-cnc-industrielle-werkstaetten/',
			ariaSuffix: 'mehr über HEPA-Filter in CNC-Werkstätten erfahren',
		},
	],
	secondaryLabel: 'Die Technologie dahinter ansehen →',
	primaryLabel: 'Kontakt aufnehmen!',
	logosLabel: 'Vertraut von Branchenführern',
};

/**
 * The Applications section, German.
 *
 * From `template-parts/section-applications-de.php`, which is a
 * self-contained translation: its own icon map, its own data array, its own
 * copy. The icon names are the pipeline's (the lucide shapes under the
 * Elementor line's own file names — app-cnc is the cog, app-metal the
 * flame, and so on).
 */
export const applications = {
	title: 'Industrielle Luftfiltration für jede Anwendung',
	lead:
		'Vom kleinen Handwerksbetrieb bis zur großen Produktionshalle, Emifree-Systeme erfassen Ölnebel, Schweißrauch und Staub direkt an der Quelle.',
	ctaLabel: 'Finden Sie Ihre Lösung',
	ctaHref: '#products',
	cards: [
		{
			id: 'cnc',
			icon: 'bending',
			// The CNC glyph is a raster file (a bending press), not a
			// lucide stroke, so the tile renders it as an image.
			iconIsImage: true,
			// Decorative: the card's title carries the meaning, and the
			// classic's inline glyphs are aria-hidden.
			iconAlt: '',
			title: 'CNC-Bearbeitung & Werkzeugbau',
			description:
				'Entfernen Sie Ölnebel und Kühlmitteldämpfe von CNC-Drehmaschinen, Fräsmaschinen und Portalfräsen, ohne die Produktion zu unterbrechen. Halten Sie Ihre Maschinen sauber und Ihre Mitarbeiter gesund.',
			question:
				'Wie entferne ich Ölnebel von meiner CNC-Maschine, ohne die Produktion zu unterbrechen?',
		},
		{
			id: 'metal',
			icon: 'metal',
			title: 'Metallbearbeitung & Schweißen',
			description:
				'Erfassen Sie Schweißrauch, Metallstaub und Schleifpartikel direkt an der Quelle. Schützen Sie Ihre Mitarbeiter vor schädlichen Feinstäuben und erfüllen Sie EU-Sicherheitsstandards.',
			question:
				'Was ist die beste Methode, um Schweißrauch in einer kleinen Werkstatt zu filtern?',
		},
		{
			id: 'grinding',
			icon: 'grinding',
			title: 'Schleifen & Polieren',
			description:
				'Extrahieren Sie Schleifstaub aus Flachschleif-, Rundschleif- und Polierprozessen. Verlängern Sie die Lebensdauer Ihrer Anlagen und verbessern Sie die Oberflächengüte.',
			question: 'Wie lässt sich Staub von Flachschleifmaschinen kontrollieren?',
		},
		{
			id: 'bearing',
			icon: 'bearing',
			title: 'Lager- & Präzisionsteilefertigung',
			description:
				'Sorgen Sie für saubere Luft in der Lagerproduktion, Getriebefertigung und Präzisionstechnik. Schützen Sie empfindliche Bauteile vor Verunreinigung.',
			question: 'Beste Luftfiltration für Reinräume in der Lagerfertigung',
		},
		{
			id: 'heavy',
			icon: 'heavy',
			title: 'Schwerindustrie & Metallverarbeitung',
			description:
				'Bewältigen Sie hohe Staub- und Nebelbelastungen in Fertigungshallen, Presswerken und Montagelinien. Industrietaugliche Filtration für anspruchsvolle Umgebungen.',
			question: 'Industrielle Staubabsauganlage für Metallverarbeitungsbetriebe',
		},
		{
			id: 'auto',
			icon: 'auto',
			title: 'Automobilindustrie',
			description:
				'Erfassen Sie Ölnebel, Kühlmittelaerosole und Schweißrauch in Fertigungslinien der Automobilindustrie. Halten Sie Lackierkabinen partikelfrei und Reinräume für die EV-Batteriemontage normkonform.',
			question:
				'Beste Luftfiltrationsanlage für Ölnebel- und Schweißrauchabsaugung in der Automobilfertigung',
		},
	],
};

/**
 * The Knowledge section, German.
 *
 * From `template-parts/section-knowledge-de.php`, which is a self-contained
 * translation: its own icon map, its own chip array and its own copy of the
 * HEPA featured card — none of it is read from the shared helper.
 *
 * The chip row is NOT a tablist. Since 2026-12-07 the four chips are plain
 * links, each to its own crawlable page, so nothing on the homepage is
 * "selected", no chip carries aria-current, and there is no switching JS.
 *
 * The DE strings were machine-translated (2026-10-19) and the classic's own
 * comment says they need an editorial read before publication.
 */
export const knowledge = {
	titleLead: 'Ressourcen & ',
	titleAccent: 'Wissen',
	title: 'Ressourcen & Wissen',
	lead:
		'Wählen Sie unten eine Kategorie, um auf technische Leitfäden, kostenlose Größenrechner und Produktbroschüren zuzugreifen.',
	// Die Überschrift über dem Featured-Artikel; im klassischen Template ein
	// h3 mit einem amberfarbenen Award-Glyph daneben.
	featuredTitle: 'Empfohlene Artikel',
	ctaLabel: 'Kostenlose Rechner',
	ctaHref: '/de/wissen/tools/',
	chips: [
		{ id: 'blog', label: 'Technische Leitfäden', icon: 'book-open', href: '/de/blog/' },
		{ id: 'about', label: 'Über uns', icon: 'users', href: '/de/wissen/ueber-uns/' },
		{ id: 'downloads', label: 'Broschüren', icon: 'download', href: '/de/wissen/downloads/' },
		{ id: 'tools', label: 'Kostenlose Rechner', icon: 'wrench', href: '/de/wissen/tools/', arrow: true },
	],
	feature: {
		url: '/de/wissen/hepa-filter-cnc-industrielle-werkstaetten/',
		image: 'hepa-1.webp',
		imageAlt: 'HEPA-Filter Nahaufnahme',
		title: 'HEPA-Filter in CNC- &amp; Industriewerkstätten: Einsatz, Grenzen &amp; Sicherheit',
		category: 'Sicherheits-Leitfaden',
		date: '14. Oktober 2026',
		readTime: '6 Min. Lesezeit',
		excerpt:
			'Wie HEPA-Filter Feinstaub in CNC- und Industriewerkstätten reduzieren — was sie zurückhalten, was nicht (Gase, Dämpfe, Ölnebel), und welche Sicherheitsregeln für brennbaren Staub vor dem Einbau zu beachten sind.',
		readLabel: 'Artikel lesen',
	},
	/*
	 * The rest of the classic's landing-section copy: the ABOUT panel and
	 * the BROCHURES panel. The classic HIDES both panels — their content
	 * now lives on the dedicated pages the chips link to, and the classic's
	 * own comment calls them "Altlasten" (legacy leftovers).
	 *
	 * They are carried here so the module is the classic's content model
	 * for the section, exactly as the English module is, and the drift gate
	 * compares the same surface on both sides.
	 */
	story: {
		title: 'Unsere Geschichte',
		body:
			'Die 2010 in Berlin gegründete Emifree GmbH entstand aus der Vision, Filtrationslösungen zu entwickeln, die industrielle Leistungsfähigkeit mit ökologischer Verantwortung verbinden. Was als kleines Engineering-Team mit Fokus auf CNC-Bearbeitungsanwendungen begann, ist heute ein weltweit führender Anbieter von Luftfiltrationstechnologie.',
		stats: [
			{ value: '2010', label: 'Gegründet' },
			{ value: '500+', label: 'Kunden weltweit' },
			{ value: '15+', label: 'Länder' },
		],
		imageAlt: 'Standort Berlin',
		imageCaption: 'Mit Sitz in Berlin, Deutschland',
		imageSub: 'Bedient die Industrie weltweit seit 2010',
	},
	mission: {
		title: 'Unsere Mission',
		lead:
			'Wir glauben, dass saubere Luft ein Grundrecht an jedem Arbeitsplatz ist. Unsere Mission ist die Entwicklung innovativer Filtrationstechnologien, die Mitarbeiter schützen, die Umweltbelastung reduzieren und Industrien helfen, nachhaltiger zu arbeiten.',
		values: [
			{
				icon: 'leaf',
				title: 'Nachhaltigkeit',
				desc: 'Entwicklung von Produkten, die den ökologischen Fußabdruck minimieren',
			},
			{
				icon: 'shield',
				title: 'Sicherheit zuerst',
				desc: 'Schutz der Gesundheit der Mitarbeiter durch bewährte Filtrationseffizienz',
			},
			{
				icon: 'settings',
				title: 'Innovation',
				desc: 'Kontinuierliche Verbesserung unserer Technologie und Prozesse',
			},
			{
				icon: 'target',
				title: 'Zuverlässigkeit',
				desc: 'Konstante Leistung, auf die sich unsere Kunden verlassen können',
			},
		],
	},
	clientsTitle: 'Vertraut von Branchenführern',
	clients: [
		'Mercedes-Benz',
		'BMW',
		'General Motors',
		'NSK Bearings',
		'Knorr-Bremse',
		'Siemens',
		'Bosch',
		'ThyssenKrupp',
	],
	// Die Broschüren-Panel des klassischen Templates.
	brochuresTitle: 'Broschüren',
	brochuresNote: '(demnächst verfügbar)',
	customDocTitle: 'Benötigen Sie individuelle Dokumentation?',
	customDocLead:
		'Sie finden nicht, was Sie suchen? Kontaktieren Sie unser technisches Team für individuelle Datenblätter, CAD-Zeichnungen oder spezifische Dokumentation für Ihre Anwendung.',
	customDocCta: 'Technischen Support kontaktieren',
	customDocHref: '/de/kontakt/',
	// Die Katalog-PDFs — dieselben vier Dateien wie im EN-Pendant, mit dem
	// deutschen Anzeigenamen für die deutsche Ausgabe.
	brochures: [
		{
			title: 'ECO AIR Cleaner Catalog — November 2026',
			lang: 'EN',
			size: '3.9 MB',
			file: 'emifree_eco_air_cleaner_manometer_print_Nov_2026_v2_EN.pdf',
			available: true,
		},
		{
			title: 'ECO AIR Cleaner Katalog — November 2026',
			lang: 'DE',
			size: '3.5 MB',
			file: 'emifree_eco_air_cleaner_manometer_print_Nov_2026_v2.pdf',
			available: true,
		},
		{
			title: 'EARIA 1000 Product Brochure — 2026',
			lang: 'EN',
			size: '5.3 MB',
			file: 'emifree_EARIA_1000_electrostatic_brochure_EN_2026.pdf',
			available: true,
		},
		{
			title: 'EARIA 1000 Produktbroschüre — 2026',
			lang: 'DE',
			size: '5.2 MB',
			file: 'emifree_EARIA_1000_Elektrostatische_Filtration_Broschuere_DE.pdf',
			available: true,
		},
	],
};
