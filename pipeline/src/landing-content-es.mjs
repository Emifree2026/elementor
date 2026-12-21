/**
 * Spanish content for the landing page.
 *
 * Every string here is copied VERBATIM from the classic theme's Spanish
 * templates — `template-parts/section-hero-es.php`, `section-products-es.php`,
 * `section-applications-es.php`, `section-technology-es.php`,
 * `section-knowledge-es.php` and `section-contact-es.php`. Nothing is
 * invented, nothing is paraphrased, nothing is translated by hand: the
 * Spanish templates are a self-contained translation of the English ones,
 * so their copy is read out of them directly.
 *
 * ── WHY THIS MODULE EXISTS ───────────────────────────────────────────────
 *
 * The Spanish tree landed in the classic theme on 2026-12-09 and the
 * pipeline never followed: the drift gate reported the whole Spanish
 * landing surface as copy the pipeline had never picked up.
 *
 * The German side solved this by giving each language its own content
 * module (`landing-content-de.mjs`) instead of a copy map over the English
 * document — a copy map cannot survive the owner editing the page, and
 * rebuilding a SECTION from the English module overwrites the translated
 * copy the map had put there. This module is the Spanish one: the same
 * five section exports, the same field names, the same nesting, so a
 * builder consumes either.
 *
 * ── WHAT IS DIFFERENT FROM THE GERMAN MODULE ─────────────────────────────
 *
 * Two things, both forced by the classic and both noted in place below:
 *
 *   - The URL SCHEME. The Spanish tree has its own slugs; the German one
 *     is a different scheme again (`/de/produkte/mechanische-filtration/`
 *     against `/es/productos/filtracion-mecanica/`). The URLs are read out
 *     of the Spanish templates, not translated from the English ones.
 *
 *   - The CONTACT export. The German module has no `contact` export: the
 *     German contact copy still lives in the retired `specs/de-landing-map.json`
 *     and in the builder's own `CONTACT_INFO` table. The Spanish tree has
 *     neither, so the classic's `section-contact-es.php` copy lives here.
 *
 * ── THE MEDIA IS SHARED WITH ENGLISH AND GERMAN ──────────────────────────
 *
 * The images are the same attachments in all three languages — only the
 * surrounding copy differs. Every file name and every intrinsic dimension
 * below is the one the classic's Spanish template names, and it is the
 * same file the English and German modules use.
 *
 * @module landing-content-es
 */

/**
 * The Technology section, Spanish.
 *
 * The shape is identical to the English `technology` export in
 * `content.mjs` and to the German one in `landing-content-de.mjs`, so the
 * builder can take either one.
 */
export const technology = {
	// The classic template renders the heading as
	//   Elija la <span class="text-blue-700">tecnología de filtración</span> adecuada para su proceso
	// so the accent word is the only part that differs between the three.
	titleLead: 'Elija la ',
	titleAccent: 'tecnología de filtración',
	titleTail: ' adecuada para su proceso',
	// The joined form, for the drift gate — it compares against the whole
	// string the classic renders.
	title: 'Elija la tecnología de filtración adecuada para su proceso',
	lead:
		'Ya sean niebla de aceite, emulsiones, humo o aerosoles ultrafinos, nuestros sistemas de filtración ofrecen un aire más limpio, menos mantenimiento y un rendimiento estable.',
	technologies: [
		{
			id: 'eco-air',
			badge: 'Ideal para niebla de aceite y emulsiones',
			// The classic's Spanish template uses the same Tailwind classes as
			// the German one — `bg-amber-100` / `text-amber-800` — so the
			// resolved colours are the German module's.
			badgeBg: '#FEF3C7',
			badgeFg: '#92400E',
			title: 'Filtración mecánica',
			url: '/es/productos/filtracion-mecanica/',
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
				'Olvide la mantenimiento manual frecuente con nuestro <strong>sistema de autolimpieza</strong> automático',
			cardImage: 'Step3_clean.webp',
			cardImageAlt:
				'Las tochas de autolimpieza aclarar el medio de separación y reciclan el aceite recolectado',
			// Die Selbstreinigungs-Stufe: KI-generiert, deshalb sitzt hier
			// das Art.-50-Badge (siehe inc/ai-disclosure.php).
			aiGenerated: true,
			imageWidth: 1024,
			imageHeight: 1024,
			// The classic's card cue, in Spanish.
			ctaLabel: 'Ver más',
		},
		{
			id: 'earia',
			badge: 'Ideal para humo y aerosoles finos',
			badgeBg: '#F3E8FF',
			badgeFg: '#6B21A8',
			title: 'Filtración electrostática',
			url: '/es/productos/filtracion-electrostatica/',
			logo: 'electrostatic/earia_final.png',
			logoAlt: 'EARIA',
			// Smaller canonical box, the same letter height as the ECO AIR
			// wordmark — see the note on the eco-air entry.
			logoHeight: 'h-7',
			logoHeightPx: 28,
			claim:
				'Elimina los alambres rotos y las paradas no planificadas gracias a nuestra <strong>tecnología de lámina con púas</strong>',
			cardImage: 'spikedblade_closeup.jpg',
			cardImageAlt:
				'Primer plano de los ionizadores de lámina con púas, que cargan las partículas sin un alambre que pueda romperse',
			// Ein echtes Foto des Spikelblatt-Ionisators, deshalb ohne
			// KI-Badge.
			aiGenerated: false,
			imageWidth: 1888,
			imageHeight: 1280,
			// Der klassische Kartenhinweis, in derselben Wortwahl.
			ctaLabel: 'Ver más',
		},
	],
	ctaTitle: '¿No está seguro de qué tecnología de filtración se ajusta a su aplicación?',
	ctaPrimaryLabel: 'Solicitar una recomendación gratuita de un experto',
};

/**
 * The Products section, Spanish.
 *
 * From `template-parts/section-products-es.php`, which carries its own card
 * array rather than reading the shared helper — the image filename is
 * hardcoded per card, because the user picked a specific photo for each.
 */
export const products = {
	title: 'Gama de productos de filtración de aire industrial',
	lead:
		'Sistemas de filtración profesionales para talleres de CNC, metalistería y entornos de producción industrial.',
	cards: [
		{
			id: 'mechanical',
			title: 'Filtración mecánica',
			href: '/es/productos/filtracion-mecanica/',
			ariaLabel: 'Filtración mecánica — ver la categoría',
		},
		{
			id: 'electrostatic',
			title: 'Filtración electrostática',
			href: '/es/productos/filtracion-electrostatica/',
			ariaLabel: 'Filtración electrostática — ver la categoría',
		},
		{
			id: 'dust',
			title: 'Filtración de polvo',
			href: '/es/productos/filtracion-polvos/',
			ariaLabel: 'Filtración de polvo — ver la categoría',
		},
	],
	// The card's hover cue. The classic renders it as a SPAN with an SVG
	// arrow; the builder appends the arrow character.
	ctaLabel: 'Ver más',
};

/**
 * The Hero section, Spanish.
 *
 * From `template-parts/section-hero-es.php`, which is a self-contained
 * translation of the English hero.
 */
export const hero = {
	headline: 'Filtración de aire con poco mantenimiento',
	chips: [
		{
			id: 'cycle',
			label: 'Autolimpieza',
			icon: 'cycle',
			href: '#technology',
			ariaSuffix: 'ver la tecnología que hay detrás',
		},
		{
			id: 'energy',
			label: 'Ahorro energético',
			icon: 'energy',
			href: null,
			ariaSuffix: null,
		},
		{
			id: 'hepa',
			label: 'Filtros HEPA',
			icon: 'hepa',
			href: '/es/conocimiento/filtros-hepa-cnc-talleres-industriales/',
			ariaSuffix: 'saber más sobre los filtros HEPA en talleres de CNC',
		},
	],
	secondaryLabel: 'Ver la tecnología que hay detrás →',
	primaryLabel: '¡Contáctenos!',
	logosLabel: 'La confianza de los líderes del sector',
};

/**
 * The Applications section, Spanish.
 *
 * From `template-parts/section-applications-es.php`, which is a
 * self-contained translation: its own icon map, its own data array, its own
 * copy. The icon names are the pipeline's (the lucide shapes under the
 * Elementor line's own file names — app-cnc is the cog, app-metal the
 * flame, and so on).
 */
export const applications = {
	title: 'Filtración de aire industrial para cada aplicación',
	lead:
		'Desde el pequeño taller hasta la gran nave de producción, los sistemas Emifree capturan niebla de aceite, humo de soldadura y polvo directamente en el origen.',
	ctaLabel: 'Encuentre su solución',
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
			// The classic's Spanish title reads "Mecanizado CNC y construcción
			// deHerramientas" — the missing space is in the classic, and it
			// is copied as it stands.
			title: 'Mecanizado CNC y construcción deHerramientas',
			description:
				'Elimine el niebla de aceite y los vapores de refrigerante de los tornos, fresas y centros de mecanizado CNC sin interrumpir la producción. Mantenga sus máquinas limpias y a sus operarios sanos.',
			question:
				'¿Cómo elimino el niebla de aceite de mi máquina CNC sin interrumpir la producción?',
		},
		{
			id: 'metal',
			icon: 'metal',
			title: 'Metalistería y Soldadura',
			description:
				'Capture el humo de soldadura, el polvo metálico y las partículas de rectificado justo en el origen. Proteja a sus operarios contra los polvos finos nocivos y cumpla las normas de seguridad de la UE.',
			question:
				'¿Cuál es el mejor método para filtrar el humo de soldadura en un taller pequeño?',
		},
		{
			id: 'grinding',
			icon: 'grinding',
			title: 'Rectificado y Pulido',
			description:
				'Extraiga el polvo de rectificado de los procesos de rectificado plano, cilíndrico y pulido. Prolongue la vida útil de sus instalaciones y mejore la calidad de la superficie.',
			question: '¿Cómo se controla el polvo en las rectificadoras planas?',
		},
		{
			id: 'bearing',
			icon: 'bearing',
			title: 'Almacenaje y Fabricación de Piezas de Precisión',
			description:
				'Garantice aire limpio en el almacenaje, la fabricación de engranajes y la mecánica de precisión. Proteja los componentes delicados frente a la contaminación.',
			question:
				'La mejor filtración de aire para salas limpias en la fabricación de almacenaje',
		},
		{
			id: 'heavy',
			icon: 'heavy',
			title: 'Industria Pesada y Transformación de Metales',
			description:
				'Resuelva las altas cargas de polvo y niebla en naves de producción, prensas y líneas de montaje. Filtración de grado industrial para entornos exigentes.',
			question:
				'Instalación industrial de aspiración de polvo para plantas de transformación de metales',
		},
		{
			id: 'auto',
			icon: 'auto',
			title: 'Industria Automotriz',
			description:
				'Capture niebla de aceite, aerosoles de refrigerante y humo de soldadura en las líneas de producción del automóvil. Mantenga las cabinas de pintura libres de partículas y las salas limpias para el montaje de baterías EV dentro de la norma.',
			question:
				'La mejor planta de filtrado de aire para la aspiración de niebla de aceite y humo de soldadura en la fabricación de automóviles',
		},
	],
};

/**
 * The Knowledge section, Spanish.
 *
 * From `template-parts/section-knowledge-es.php`, which is a self-contained
 * translation: its own icon map, its own chip array and its own copy of the
 * HEPA featured card — none of it is read from the shared helper.
 *
 * The chip row is NOT a tablist. Since 2026-12-07 the four chips are plain
 * links, each to its own crawlable page, so nothing on the homepage is
 * "selected", no chip carries aria-current, and there is no switching JS.
 *
 * The ES strings were machine-translated (2026-10-19) and the classic's own
 * comment says they need an editorial read before publication.
 */
export const knowledge = {
	titleLead: 'Recursos y ',
	titleAccent: 'conocimiento',
	title: 'Recursos y conocimiento',
	lead:
		'Elija una categoría para acceder a guías técnicas, calculadoras gratuitas y catálogos de producto.',
	// Die Überschrift über dem Featured-Artikel; im klassischen Template ein
	// h3 mit einem amberfarbenen Award-Glyph daneben.
	featuredTitle: 'Artículos destacados',
	ctaLabel: 'Calculadoras gratuitas',
	ctaHref: '/es/conocimiento/calculadoras/',
	chips: [
		{ id: 'blog', label: 'Guías técnicas', icon: 'book-open', href: '/es/blog/' },
		{ id: 'about', label: 'Sobre nosotros', icon: 'users', href: '/es/conocimiento/sobre-nosotros/' },
		{ id: 'downloads', label: 'Catálogos', icon: 'download', href: '/es/conocimiento/descargas/' },
		{ id: 'tools', label: 'Calculadoras gratuitas', icon: 'wrench', href: '/es/conocimiento/calculadoras/', arrow: true },
	],
	feature: {
		url: '/es/conocimiento/filtros-hepa-cnc-talleres-industriales/',
		image: 'hepa-1.webp',
		imageAlt: 'Primer plano de un filtro HEPA',
		title: 'Filtros HEPA en talleres de CNC e industriales: uso, límites y seguridad',
		category: 'Guía de seguridad',
		date: '14 de octubre de 2026',
		readTime: '6 min de lectura',
		excerpt:
			'Cómo reducen los filtros HEPA el polvo fino en talleres de CNC e industriales: qué retienen y qué no (gases, vapores, niebla de aceite), y qué reglas de seguridad hay que respetar con polvo combustible antes de instalarlos.',
		readLabel: 'Leer el artículo',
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
		title: 'Nuestra historia',
		body:
			'La Emifree GmbH, fundada en Berlín en 2010, nació de la visión de desarrollar soluciones de filtración que combinen el rendimiento industrial con la responsabilidad ecológica. Lo que empezó como un pequeño equipo de ingeniería centrado en aplicaciones de mecanizado CNC es hoy uno de los principales proveedores mundiales de tecnología de filtración de aire.',
		stats: [
			{ value: '2010', label: 'Fundación' },
			{ value: '500+', label: 'Clientes en el mundo' },
			{ value: '15+', label: 'Países' },
		],
		imageAlt: 'Sede en Berlín',
		imageCaption: 'Con sede en Berlín, Alemania',
		imageSub: 'Al servicio de la industria en todo el mundo desde 2010',
	},
	mission: {
		title: 'Nuestra misión',
		lead:
			'Creemos que el aire limpio es un derecho fundamental en cualquier puesto de trabajo. Nuestra misión consiste en desarrollar tecnologías de filtración innovadoras que protejan a los operarios, reduzcan el impacto ambiental y ayuden a la industria a trabajar de forma más sostenible.',
		values: [
			{
				icon: 'leaf',
				title: 'Sostenibilidad',
				desc: 'Desarrollo de productos que minimizan la huella ecológica',
			},
			{
				icon: 'shield',
				title: 'La seguridad primero',
				desc: 'Protección de la salud de los operarios mediante una eficiencia de filtración probada',
			},
			{
				icon: 'settings',
				title: 'Innovación',
				desc: 'Mejora continua de nuestra tecnología y nuestros procesos',
			},
			{
				icon: 'target',
				title: 'Fiabilidad',
				desc: 'Un rendimiento constante en el que nuestros clientes pueden confiar',
			},
		],
	},
	clientsTitle: 'La confianza de los líderes del sector',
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
	brochuresTitle: 'Catálogos',
	// The classic's Spanish template still carries the GERMAN note here.
	brochuresNote: '(demnächst verfügbar)',
	customDocTitle: '¿Necesita documentación específica?',
	customDocLead:
		'¿No encuentra lo que busca? Contacte con nuestro equipo técnico para fichas de datos individuales, dibujos CAD o documentación específica para su aplicación.',
	customDocCta: 'Contactar con el soporte técnico',
	// The classic links to home_url( '/es/#contact' ) — the contact section of
	// the Spanish landing page, which is the page the section lives on. The
	// pipeline stores the anchor the way the English module does.
	customDocHref: '#contact',
	// Die Katalog-PDFs — dieselben vier Dateien wie im EN-Pendant, mit dem
	// spanischen Anzeigenamen für die spanische Ausgabe.
	brochures: [
		{
			title: 'Catálogo ECO AIR Cleaner — Noviembre 2026',
			lang: 'EN',
			size: '3.9 MB',
			file: 'emifree_eco_air_cleaner_manometer_print_Nov_2026_v2_EN.pdf',
			available: true,
		},
		{
			title: 'Catálogo ECO AIR Cleaner — Noviembre 2026',
			lang: 'DE',
			size: '3.5 MB',
			file: 'emifree_eco_air_cleaner_manometer_print_Nov_2026_v2.pdf',
			available: true,
		},
		{
			title: 'Folleto del producto EARIA 1000 — 2026',
			lang: 'EN',
			size: '5.3 MB',
			file: 'emifree_EARIA_1000_electrostatic_brochure_EN_2026.pdf',
			available: true,
		},
		{
			title: 'Folleto del producto EARIA 1000 — 2026',
			lang: 'DE',
			size: '5.2 MB',
			file: 'emifree_EARIA_1000_Elektrostatische_Filtration_Broschuere_DE.pdf',
			available: true,
		},
	],
};

/**
 * The Contact section, Spanish.
 *
 * From `template-parts/section-contact-es.php`, which carries its own info
 * array — the same shape the English `contact` export in `content.mjs` has.
 *
 * The German module has no `contact` export, because the German contact
 * copy still lives in the retired `specs/de-landing-map.json` and in the
 * builder's own `CONTACT_INFO` table. The Spanish tree has neither, so the
 * classic's Spanish contact copy lives here.
 *
 * The FORM is deliberately NOT in this export: its field labels and
 * placeholders live in the shared partial `template-parts/partials/contact-form.php`
 * (the `es` branch) and, on the Elementor side, in the atomic form widget
 * — the same place the English and German form copy lives.
 */
export const contact = {
	// The classic template renders the heading as
	//   Listo para <span class="text-blue-700">un aire más limpio</span>?
	// — the question mark sits OUTSIDE the accent span here, so it is the
	// tail rather than part of the accent word.
	titleLead: 'Listo para ',
	titleAccent: 'un aire más limpio',
	titleTail: '?',
	// The joined form, for the drift gate — it compares against the whole
	// string the classic renders.
	title: 'Listo para un aire más limpio?',
	lead:
		'Planifique su próximo proyecto de filtración con nosotros y concierte una consulta gratuita con nuestro equipo de ingeniería.',
	formTitle: 'Escríbanos un mensaje',
	infoTitle: 'Póngase en contacto',
	info: [
		{
			icon: 'mail',
			title: 'E-mail',
			content: 'info@emifree.com',
			description: 'Escríbanos un e-mail en cualquier momento',
			href: 'mailto:info@emifree.com',
		},
		{
			icon: 'phone',
			title: 'Llámenos',
			content: '+49 307 628 3520',
			description: 'De lunes a viernes, de 8:00 a 18:00 h',
			href: 'tel:+493076283520',
		},
		{
			icon: 'map-pin',
			title: 'Cómo llegar',
			content: 'Pestalozzistraße 13',
			description: '12557 Berlín, Alemania.',
			href: null,
		},
	],
};

/*
 * ── NOT PART OF THE ELEMENTOR LANDING ──────────────────────────────────────
 *
 * `template-parts/section-banner-es.php` is a separate band ABOVE the hero:
 * the ECO AIR CLEANER promo strip ("La misma tecnología de autolimpieza,
 * ahora en negro" / "Mejore la filtración de aire de su CNC con nuestro ECO
 * AIR CLEANER autolimpiable" / "Más información"), with the product shot
 * `assets/images/banners/eco-air-cleaner-black.webp` (901 × 1203).
 *
 * The Elementor landing page does not have this band, so its copy is
 * deliberately NOT in this module and it is not part of any export — it
 * belongs to the banner band alone, exactly as in the classic theme.
 */
