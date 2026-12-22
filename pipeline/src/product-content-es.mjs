/**
 * Content for the three product landing pages (Spanish).
 *
 * Every string here is copied VERBATIM from the Spanish PHP templates
 * (`template-parts/page-products-*-es.php`). Nothing is invented and
 * nothing is paraphrased — including the quirks:
 *
 *   - The Spanish mechanical dimension row reads "Dimensiones [L×A×H]"
 *     (A = ancho), where the English row says "[L×W×H]" and the German
 *     one says "[L×B×H]".
 *   - The Spanish mechanical spec lead keeps the EN column names inside
 *     the Spanish sentence: "… en dos versiones: Advanced y Premium +
 *     HEPA." — the table headers are 'Especificación' / 'Advanced' /
 *     'Premium + HEPA'.
 *   - The Spanish electrostatic hero intro closes the parenthesis with
 *     the em dashes butted against the words ("—humo, niebla fina y
 *     olores industriales—,"), unlike the EN/DE strings which space
 *     their dashes.
 *   - The Spanish mechanical hero intro says "Nuestra planta de
 *     filtración mecánica utiliza la fuerza centrífuga…" — the DE copy
 *     is "Unsere mechanische Filtrationsanlage nutzt Zentrifugalkraft…",
 *     and the EN copy still has the subject/verb disagreement
 *     ("Our mechanical filtration system use centrifugal force…").
 *   - The Spanish mechanical brochure lead has no double space
 *     (EN: "ECO AIR CLEANER  catalogue") and the file size is
 *     Spanish-formatted ("3,9 MB").
 *   - The Spanish dust cross-link card is worded differently on the
 *     mechanical page ("… y materiales a granel.") than on the
 *     electrostatic page ("… y la manipulación de materiales a granel.").
 *   - The Spanish electrostatic "Alimentación eléctrica" row writes the
 *     premium cell '3-Ph. 400 V 50/60 Hz' (no middle dot) — the same
 *     wording the German table uses; the EN table writes '3-phase 400 V
 *     50/60 Hz'. The MECHANICAL table is the one that keeps the middle
 *     dot in BOTH cells ('3-Ph. 400 V · 50/60 Hz'), as EN and DE do.
 *   - The Spanish copy reads "Separación de partículas submicrónicas"
 *     (electrostatic) and "Filtración de polvos" (dust) — the Spanish
 *     tree calls the DUST line "polvos", not "polvo".
 *
 * When the PHP copy changes, this file changes with it. That is the
 * point: the PHP is the source of truth, this module is its
 * transcription into the Elementor build.
 *
 * The Spanish templates are SELF-CONTAINED: the shared helper
 * (`inc/products-page-helpers.php`) only has 'en' and 'de' branches, so
 * the Spanish copy — gallery, drawings, spec table, performance curves —
 * is inline in the templates and is read out of them directly.
 *
 * ---------------------------------------------------------------------------
 * KNOWN DIVERGENCES between the ES module and the EN / DE modules. These are
 * not translation artefacts — each was checked against the classic:
 *
 * 1. The EARIA "performance" section is GONE. Since 2026-12-01 both the
 *    EN and the DE classic templates render a "filtration principle"
 *    section (`<section id="filtration-principle">`) instead of the
 *    old performance-decay graph, and the classic's own docblock in
 *    `inc/products-page-helpers.php` says the old artwork
 *    (earia-performance-en.png / earia-performance-de.png) "is still on
 *    disk but no longer referenced".
 *    The pipeline's EN and DE modules (`product-content.mjs` /
 *    `product-content-de.mjs`) still carry the OLD section ("Stop
 *    Losing Performance" / "Kein Leistungsverlust mehr") with the old
 *    media keys — they have not caught up with the classic yet.
 *    This module follows the CLASSIC, so it uses `filtrationPrinciple`
 *    and the section id 'filtration-principle'. The builder has to grow
 *    a matching section builder; the EN and DE modules have to be
 *    re-transcribed the same way.
 *
 * 2. The ES electrostatic page has a `warranty` section (2026-12-01),
 *    which neither the EN nor the DE pipeline module has.
 *
 * 3. The ES electrostatic page has a `brochure` section (2026-12-04).
 *    The EN and DE pipeline modules' electrostatic product has no
 *    brochure at all.
 *
 * 4. The ES mechanical brochure points at the Nov-2026 manometer print
 *    (v2) with the meta line 'Nov 2026' / '3,9 MB', which is what the
 *    classic EN template uses today. The pipeline's EN module still
 *    says 'v4.2' / '2.1 MB' (the older catalogue) — again, the classic
 *    moved on and the module did not.
 *
 * 5. `navLabels` can no longer be ONE shared constant for Spanish: the
 *    mechanical rail reads Ir arriba / Dimensiones / Curva de rendimiento
 *    / Especificación / Catálogo, while the electrostatic rail reads Ir
 *    arriba / Dimensiones / Principio de filtración / Especificación /
 *    Garantía / Catálogo. The DE module can share one set because its
 *    two rails still agree on the labels they have in common.
 *
 * 6. The mobile table hint differs per page: "Deslice para ver más
 *    columnas" (mechanical) vs. "Deslice para ver todas las columnas"
 *    (electrostatic). The DE module uses the mechanical wording on both
 *    pages; the EN module's wording ("Swipe to see all columns") is the
 *    one the electrostatic ES page matches.
 *
 * 7. `applications` and `quoteCta` live at the TOP LEVEL of the product
 *    object (the place `inc/products.php` keeps them). Only the Spanish
 *    MECHANICAL template has an applications list — the ES electrostatic
 *    and ES dust templates have none, so the field is absent there.
 *    Note that the classic assigns `$emifree_applications` in the ES
 *    mechanical template but never ECHOES it, exactly like the DE
 *    mechanical template: the array is data without a rendered
 *    counterpart. The hero CTA (`$emifree_cta`) IS rendered, as the
 *    hero button.
 *
 * 8. The `alts` map is an extra field with no counterpart in the EN or
 *    DE module. The classic's Spanish templates carry their OWN alt
 *    text for every image (the DE templates reuse the EN alt from the
 *    helper), and the shared attachments can only hold ONE alt — so the
 *    Spanish wording is kept here as the record of what the classic
 *    renders. Note that Elementor ignores a widget's own alt for
 *    Media-Library sources, so applying this per language needs either
 *    ES-suffixed attachments (the `-de` precedent) or a widget that
 *    sets alt explicitly.
 *
 * ---------------------------------------------------------------------------
 * NOTE — media keys. The images are the SAME attachments in all three
 * languages; only the surrounding copy differs. The Spanish templates
 * deliberately reuse the ENGLISH artwork where no Spanish variant
 * exists:
 *
 *   - mech-dimension-4         (dimension-4-en.webp — no Spanish labels)
 *   - mech-performance-1 / -2  (performance-1200-en.png / -1500-en.png —
 *                               the axis labels only exist in EN and DE)
 *   - elec-dimension-3         (earia-dim-3-en.jpg — no Spanish callout)
 *   - elec-filtration-principle-1 (filtration_principle_electro-en.webp —
 *                               the "Filtration Principle" legend is
 *                               baked into the EN artwork)
 *   - elec-warranty-badge      (3_years_warranty_emifree_cutout.webp —
 *                               the badge reads "3 YEARS WARRANTY")
 *
 * The two keys marked above with no manifest entry yet —
 * `elec-filtration-principle-1` and `elec-warranty-badge` — still have
 * to be added to `scripts/sideload-product-media.php` and
 * `media-manifest.json` (the classic files are
 * `assets/products/electrostatic/filtration_principle_electro-en.webp`
 * and `assets/products/electrostatic/3_years_warranty_emifree_cutout.webp`).
 * They are named without a language suffix because the artwork itself is
 * the shared English file; the German twins would be
 * `elec-filtration-principle-1-de` (earia-filtrationsprenzip-de.webp)
 * and `elec-warranty-badge-de` (3_jahre_garantie_emifree_cutout.webp).
 *
 * @module product-content-es
 */

/** Home / section URLs used across the Spanish product pages. */
export const URLS_ES = {
	home: '/es/',
	products: '/es/#products',
	mechanical: '/es/productos/filtracion-mecanica/',
	electrostatic: '/es/productos/filtracion-electrostatica/',
	dust: '/es/productos/filtracion-polvos/',
	contact: '/es/?quote=mechanical#contact',
};

/**
 * @typedef {object} ProductPageEs
 * @property {string}   slug
 * @property {string}   label        breadcrumb / page label
 * @property {string}   cssid        stable DOM id prefix (for JS scoping)
 * @property {string}   magnifyLabel the zoom panel's caption
 * @property {object}   hero
 * @property {object}   [dimensions]
 * @property {object}   [performance]
 * @property {object}   [specs]
 * @property {object}   [brochure]
 * @property {object}   [crossLinks]
 * @property {string[]} [applications]
 * @property {string}   [quoteCta]
 */

/**
 * The right-rail navigator labels, mechanical page.
 * Copied verbatim from `template-parts/page-products-mechanical-es.php`
 * (the rail and the floating "Ir arriba" button).
 */
export const NAV_LABELS_ES = {
	top: 'Ir arriba',
	dimensions: 'Dimensiones',
	performance: 'Curva de rendimiento',
	specs: 'Especificación',
	brochure: 'Catálogo',
	up: 'Ir arriba',
};

/**
 * The right-rail navigator labels, electrostatic page.
 * Copied verbatim from `template-parts/page-products-electrostatic-es.php`.
 * The third and fifth entries exist only on this page.
 */
export const NAV_LABELS_ES_ELECTROSTATIC = {
	top: 'Ir arriba',
	dimensions: 'Dimensiones',
	filtrationPrinciple: 'Principio de filtración',
	specs: 'Especificación',
	warranty: 'Garantía',
	brochure: 'Catálogo',
	up: 'Ir arriba',
};

/** The "swipe the table" hint above the specs table (mobile only), mechanical page. */
export const SWIPE_HINT_ES = 'Deslice para ver más columnas';

/** The same hint on the electrostatic page — worded differently there. */
export const SWIPE_HINT_ES_ELECTROSTATIC = 'Deslice para ver todas las columnas';

/** @type {ProductPageEs[]} */
export const PRODUCTS_ES = [
	{
		slug: 'mechanical',
		label: 'Filtración mecánica',
		cssid: 'mech',
		backLabel: 'Volver al inicio',
		navLabels: NAV_LABELS_ES,
		magnifyLabel: 'Vista ampliada',
		sections: ['hero', 'dimensions', 'performance', 'specs', 'brochure'],
		hero: {
			backLink: URLS_ES.home,
			breadcrumb: [
				{ text: 'Inicio', href: URLS_ES.home },
				{ text: 'Productos', href: URLS_ES.products },
				{ text: 'Filtración mecánica' },
			],
			eyebrow: 'Filtración mecánica',
			h1: 'Extracción industrial de niebla de aceite',
			cta: { text: 'Solicitar un presupuesto', href: '/es/?quote=mechanical#contact' },
			intro:
				'Nuestra planta de filtración mecánica utiliza la fuerza centrífuga para separar la niebla de aceite y los vapores de refrigerante directamente en la fuente, en entornos exigentes de mecanizado CNC.',
			logo: 'mech-logo',
			gallery: ['mech-gallery-1', 'mech-gallery-2', 'mech-gallery-3'],
		},
		dimensions: {
			heading: 'Dimensiones',
			lead: 'Planos técnicos del ECO AIR Cleaner en las versiones estándar y HEPA. Todas las medidas en milímetros.',
			images: ['mech-dimension-1', 'mech-dimension-2', 'mech-dimension-3', 'mech-dimension-4'],
		},
		performance: {
			heading: 'Curva de rendimiento',
			lead: 'Curvas de pérdida de presión / caudal de las dos variantes del ECO AIR Cleaner. La marca roja de cada curva indica el punto de trabajo nominal del equipo.',
			figures: [
				{ media: 'mech-performance-1', caption: '1200 m³/h' },
				{ media: 'mech-performance-2', caption: '1500 m³/h' },
			],
		},
		specs: {
			heading: 'Especificación',
			lead: 'Comparación técnica del ECO AIR Cleaner en dos versiones: Advanced y Premium + HEPA. Las variantes opcionales y los accesorios están indicados como corresponde.',
			headers: ['Especificación', 'Advanced', 'Premium + HEPA'],
			swipeHint: SWIPE_HINT_ES,
			rows: [
				['Designación', 'EAC12-2 / EAC15-2 + CS-X-X', 'EAC12-2 / EAC15-2 + CS-C-F'],
				['Dimensiones [L×A×H]', '818 × 466 × 566 mm', '818 × 470 × 961 mm'],
				['Caudal de aire', 'hasta 1200 / 1500 m³/h', '—'],
				['Alimentación eléctrica', '3-Ph. 400 V · 50/60 Hz', '3-Ph. 400 V · 50/60 Hz'],
				['Potencia', '1,5 kW (IE3)', '1,5 kW (IE3)'],
				['Intensidad de corriente', '2,3 A', '2,3 A'],
				['Grado de protección', 'IP54', 'IP54'],
				['Nivel de ruido', '70 dB', '70 dB'],
				['Conexión de tubería', 'DN 200 mm (opc. DN 150 mm)', 'DN 200 mm (opc. DN 150 mm)'],
				['Color estándar', 'RAL 7035 (opc. otros colores RAL)', 'RAL 7035 (opc. otros colores RAL)'],
				['Peso', '95 / 96 kg', '110 / 111 kg + 20 kg'],
				['Prefiltro', '✓', '✓'],
				['Sistema de limpieza', '✓', '✓'],
				['Sistema de control avanzado', '—', '✓'],
				['Convertidor de frecuencia', '—', '✓'],
			],
		},
		brochure: {
			heading: 'Catálogo',
			lead: 'Descargue el catálogo ECO AIR CLEANER para obtener más información.',
			cardTitle: 'Catálogo ECO AIR Cleaner',
			meta: ['Nov 2026', '·', '3,9 MB', '·', 'EN'],
			href: '/wp-content/themes/emifree-landing/assets/catalog/emifree_eco_air_cleaner_manometer_print_Nov_2026_v2_EN.pdf',
			linkLabel: 'Descargar PDF',
		},
		crossLinks: {
			heading: 'Otras gamas de productos',
			cards: [
				{
					title: 'Filtración electrostática',
					body: 'Separación de partículas submicrónicas para humo, niebla fina y cargas de olores industriales.',
					href: URLS_ES.electrostatic,
				},
				{
					title: 'Filtración de polvos',
					body: 'Soluciones de filtros de cartucho y de manguera para el mecanizado de la madera, el rectificado de metal y materiales a granel.',
					href: URLS_ES.dust,
				},
			],
			backLabel: 'Volver al inicio',
			backHref: URLS_ES.home,
		},
		// The applications list the classic assigns in
		// page-products-mechanical-es.php ($emifree_applications) — but
		// never echoes. Kept as data, like the DE module keeps the
		// German counterpart out of the rendered shape.
		applications: ['Mecanizado CNC', 'Rectificado', 'Tornado', 'Fresado', 'Electroerosión'],
		quoteCta: 'Solicitar un presupuesto',
		alts: {
			'mech-logo': 'Logotipo ECO AIR Cleaner',
			'mech-gallery-1': 'ECO AIR Cleaner, vista lateral',
			'mech-gallery-2': 'ECO AIR Cleaner, panel de control',
			'mech-gallery-3': 'ECO AIR Cleaner, instalado',
			'mech-dimension-1': 'Dimensiones del ECO AIR, vista 1',
			'mech-dimension-2': 'Dimensiones del ECO AIR, vista 2',
			'mech-dimension-3': 'Dimensiones del ECO AIR, vista 3',
			'mech-dimension-4': 'Carcasa del ECO AIR con llamada del indicador analógico de presión diferencial (EN)',
			'mech-performance-1': 'Curva de rendimiento del ECO AIR Cleaner, variante de 1200 m³/h',
			'mech-performance-2': 'Curva de rendimiento del ECO AIR Cleaner, variante de 1500 m³/h',
		},
	},

	{
		slug: 'electrostatic',
		label: 'Filtración electrostática',
		cssid: 'elec',
		backLabel: 'Volver al inicio',
		navLabels: NAV_LABELS_ES_ELECTROSTATIC,
		magnifyLabel: 'Vista ampliada',
		sections: ['hero', 'dimensions', 'filtration-principle', 'specs', 'warranty', 'brochure'],
		hero: {
			backLink: URLS_ES.home,
			breadcrumb: [
				{ text: 'Inicio', href: URLS_ES.home },
				{ text: 'Productos', href: URLS_ES.products },
				{ text: 'Filtración electrostática' },
			],
			eyebrow: 'Filtración electrostática',
			h1: 'Separación de partículas submicrónicas',
			cta: { text: 'Solicitar un presupuesto', href: '/es/?quote=electrostatic#contact' },
			intro:
				'El electroseparador EARIA 1000 m³/h separa directamente en la fuente las partículas submicrónicas —humo, niebla fina y olores industriales—, con caudal ajustable y sistema de control opcional mediante panel táctil.',
			logo: 'elec-logo',
			gallery: ['elec-gallery-1', 'elec-gallery-2', 'elec-gallery-3'],
		},
		dimensions: {
			heading: 'Dimensiones',
			lead: 'Planos acotados del electroseparador EARIA 1000 m³/h en la versión estándar y en la versión con panel táctil. Todas las medidas en milímetros.',
			images: ['elec-dimension-1', 'elec-dimension-2', 'elec-dimension-3'],
		},
		// The third section of the page. Since 2026-12-01 it shows the
		// filtration-principle diagram, not the old performance graph.
		// The classic renders it as ONE figure WITHOUT a caption.
		filtrationPrinciple: {
			heading: 'EARIA elimina los cables rotos y las paradas no planificadas',
			lead: 'La filtración por cable convencional sufre paradas no planificadas cuando los cables se rompen. Nuestra tecnología única de ionizador y geometría de púas (spiked-blade) elimina la rotura de cables y el tiempo de parada derivado.',
			figures: [{ media: 'elec-filtration-principle-1', caption: '' }],
		},
		specs: {
			heading: 'Especificación',
			lead: 'Comparación técnica del EARIA 1000 m³/h en dos versiones: Basic y Premium.',
			headers: ['Versión', 'Basic', 'Premium'],
			swipeHint: SWIPE_HINT_ES_ELECTROSTATIC,
			rows: [
				['Designación', 'EAR-10-CS-X', 'EAR-10-CS-X'],
				['Dimensiones', '818 x 466 x 566 mm (L x W x H)', '818 x 466 x 566 mm [L x W x H]'],
				['Caudal de aire', 'ajustable, hasta 1000 m³/h', 'ajustable, hasta 1000 m³/h'],
				['Ajuste del caudal de aire', 'mediante potenciómetro', 'vía panel táctil'],
				['Alimentación eléctrica', '1-Ph. 230 V 50/60 Hz', '3-Ph. 400 V 50/60 Hz'],
				['Potencia', '0,4 kW', '0,5 kW'],
				['Clase de protección', 'IP54', 'IP54'],
				['Ruido', '68 dB', '68 dB'],
				['Conexión de tubería', 'DN 200 mm', 'DN 200 mm'],
				['Color estándar', 'RAL 9002 (opc. otros colores RAL)', 'RAL 9002 (opc. otros colores RAL)'],
				['Peso', '120 kg', '130 kg'],
				['Prefiltro', '✓', '✓'],
				['Sistema de limpieza', '✓', '✓'],
				['Sistema de control', '—', '✓'],
			],
		},
		warranty: {
			heading: 'Garantía',
			body: 'EARIA suministra un módulo generador de alta tensión de calidad, que produce la descarga corona responsable de la ionización y de la carga de las partículas en el electroseparador. Nuestros generadores de alta tensión, construidos según los estándares más exigentes, incorporan una protección integrada contra cortocircuitos; por eso podemos conceder con confianza una garantía de 3 años para este componente.',
			badge: {
				media: 'elec-warranty-badge',
				alt: 'Distintivo de garantía de 3 años de Emifree',
				width: 1343,
				height: 1791,
			},
		},
		brochure: {
			heading: 'Catálogo',
			lead: 'Descargue el catálogo del producto EARIA 1000 para obtener más información.',
			cardTitle: 'Catálogo del producto EARIA 1000',
			meta: ['2026', '·', '5,3 MB', '·', 'EN'],
			href: '/wp-content/themes/emifree-landing/assets/catalog/emifree_EARIA_1000_electrostatic_brochure_EN_2026.pdf',
			linkLabel: 'Descargar PDF',
		},
		crossLinks: {
			heading: 'Otras gamas de productos',
			cards: [
				{
					title: 'Filtración mecánica',
					body: 'Filtración centrífuga de autolimpieza para niebla de aceite y vapores de refrigerante en máquinas de mecanizado CNC.',
					href: URLS_ES.mechanical,
				},
				{
					title: 'Filtración de polvos',
					body: 'Soluciones de filtros de cartucho y de manguera para el mecanizado de la madera, el rectificado de metal y la manipulación de materiales a granel.',
					href: URLS_ES.dust,
				},
			],
			backLabel: 'Volver al inicio',
			backHref: URLS_ES.home,
		},
		quoteCta: 'Solicitar un presupuesto',
		alts: {
			'elec-logo': 'Logotipo EARIA',
			'elec-gallery-1': 'Electroseparador EARIA, vista frontal',
			'elec-gallery-2': 'Electroseparador EARIA, vista lateral con la puerta abatible abierta',
			'elec-gallery-3': 'Electroseparador EARIA, detalle de la bisagra',
			'elec-dimension-1': 'Dimensiones del EARIA, vista 1 — alzado lateral',
			'elec-dimension-2': 'Dimensiones del EARIA, vista 2 — vista frontal',
			'elec-dimension-3': 'Dimensiones del EARIA, vista 3 — vista de montaje, 6 × fijaciones M10',
			'elec-filtration-principle-1':
				'Principio de filtración: el aire de impulsión con niebla de emulsión y aerosol (1) se separa mediante descarga corona y adhesión a las placas colectoras (2); el aire purificado sale de la unidad como aire de extracción (3).',
			'elec-warranty-badge': 'Distintivo de garantía de 3 años de Emifree',
		},
	},

	{
		slug: 'dust',
		label: 'Filtración de polvos',
		cssid: 'dust',
		backLabel: 'Volver al inicio',
		navLabels: NAV_LABELS_ES,
		magnifyLabel: 'Vista ampliada',
		sections: [],
		hero: {
			backLink: URLS_ES.home,
			breadcrumb: [
				{ text: 'Inicio', href: URLS_ES.home },
				{ text: 'Productos', href: URLS_ES.products },
				{ text: 'Filtración de polvos', href: URLS_ES.dust },
			],
			eyebrow: 'Filtración de polvos',
			h1: 'Detenga el polvo en la fuente',
			cta: { text: 'Solicitar un presupuesto', href: '/es/?quote=dust#contact' },
			intro: null,
			introList: [
				['Funcionamiento continuo 24/7', 'Turbina de alto rendimiento para el uso industrial ininterrumpido.'],
				['Regulación inteligente del caudal', 'El convertidor de frecuencia (FC) optimiza el flujo de aire y ahorra energía.'],
				['Limpieza sin tiempo de parada', 'La limpieza automática con aire comprimido prolonga significativamente la vida útil del filtro.'],
				['Extracción versátil', 'Captura humos de soldadura, polvo de rectificado y partículas en suspensión complejas.'],
			],
			logo: null,
			gallery: ['dust-gallery-1', 'dust-gallery-2', 'dust-gallery-3'],
		},
		quoteCta: 'Solicitar un presupuesto',
		alts: {
			'dust-gallery-1':
				'Unidad de filtrado de polvos Emifree, vista de tres cuartos con panel de control y brazo de extracción',
			'dust-gallery-2':
				'Unidad de filtrado de polvos Emifree, vista completa del armario con conducto lateral y depósito de recogida',
			'dust-gallery-3':
				'Unidad de filtrado de polvos Emifree, vista frontal con ciclón integrado y baliza de aviso',
		},
	},
];

/**
 * Look a Spanish product up by slug.
 * @param {string} slug
 * @returns {ProductPageEs}
 */
export function getProductEs(slug) {
	const found = PRODUCTS_ES.find((p) => p.slug === slug);
	if (!found) throw new Error(`unknown product slug: ${slug}`);
	return found;
}
