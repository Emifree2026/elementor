/**
 * Content for the three product landing pages (English).
 *
 * Every string here is copied VERBATIM from the PHP templates and the
 * helpers in `inc/products-page-helpers.php`. Nothing is invented and nothing
 * is paraphrased — including the quirks:
 *
 *   - "Our mechanical filtration system use centrifugal force…" (subject/verb
 *     disagreement, present in the source since 2026-10).
 *   - "Download the ECO AIR CLEANER  catalogue…" (double space before
 *     "catalogue").
 *   - The mechanical table says "Premium + HEPA" while the product schema
 *     description says "Basis and Premium variants" (a separate copy bug in
 *     `page-products-electrostatic.php`).
 *   - The EARIA section headings and body copy spell the brand "Earia"
 *     (mixed case) while the brochure card title says "EARIA 1000
 *     Product Brochure" (all caps).
 *
 * When the PHP copy changes, this file changes with it. That is the point:
 * the PHP is the source of truth, this module is its transcription into the
 * Elementor build.
 *
 * ── THE EARIA PAGE SINCE 2026-12-01 ────────────────────────────────────────
 *
 * The electrostatic page no longer has a performance section. It renders a
 * "filtration principle" diagram instead, plus a warranty section (both
 * added 2026-12-01) and a brochure section (added 2026-12-04). The old
 * performance graph (`earia-performance-en.png`) is still on disk but the
 * classic no longer references it — see the docblock of
 * `emifree_get_electrostatic_filtration_principle()` in
 * `inc/products-page-helpers.php`.
 *
 * The mechanical page DOES still have its performance section (the
 * pressure-loss / airflow curves with the "1200 m³/h" / "1500 m³/h"
 * captions) — only the EARIA page changed.
 *
 * The right-rail labels are PER PAGE now, because the two rails no longer
 * agree: the mechanical rail reads To the top / Dimensions / Performance /
 * Specs / Brochure, the electrostatic rail reads To the top / Dimensions /
 * Filtration Principle / Specs / Warranty / Brochure. The module therefore
 * exports `NAV_LABELS` (mechanical) and `NAV_LABELS_ELECTROSTATIC`. The
 * mobile table hint is the same on both English pages ("Swipe to see all
 * columns"), so `SWIPE_HINT` stays a single constant here — unlike German,
 * where the two pages differ.
 *
 * Media keys refer to `pipeline/src/media-manifest.json`, which is written by
 * `scripts/sideload-product-media.php`.
 *
 * @module product-content
 */

/** Home / section URLs used across the product pages. */
export const URLS = {
	home: '/en/',
	products: '/en/#products',
	mechanical: '/en/products/mechanical/',
	electrostatic: '/en/products/electrostatic/',
	dust: '/en/products/dust/',
	contact: '/en/?quote=mechanical#contact',
};

/**
 * @typedef {object} ProductPage
 * @property {string}   slug
 * @property {string}   label        breadcrumb / page label
 * @property {string}   cssid        stable DOM id prefix (for JS scoping)
 * @property {string}   magnifyLabel the zoom panel's caption
 * @property {object}   hero
 * @property {object}   [dimensions]
 * @property {object}   [performance]
 * @property {object}   [filtrationPrinciple]
 * @property {object}   [warranty]
 * @property {object}   [specs]
 * @property {object}   [brochure]
 * @property {object}   [crossLinks]
 */

/**
 * The right-rail navigator labels, mechanical page. Copied verbatim from
 * `template-parts/page-products-mechanical.php`.
 */
export const NAV_LABELS = {
	top: 'To the top',
	dimensions: 'Dimensions',
	performance: 'Performance',
	specs: 'Specs',
	brochure: 'Brochure',
	up: 'Up',
};

/**
 * The right-rail navigator labels, electrostatic page. Copied verbatim from
 * `template-parts/page-products-electrostatic.php`.
 *
 * The third and fifth entries exist only on this page: the EARIA rail links
 * to the filtration-principle diagram and to the warranty section, not to a
 * performance section (which the page no longer has).
 */
export const NAV_LABELS_ELECTROSTATIC = {
	top: 'To the top',
	dimensions: 'Dimensions',
	filtrationPrinciple: 'Filtration Principle',
	specs: 'Specs',
	warranty: 'Warranty',
	brochure: 'Brochure',
	up: 'Up',
};

/** The "Swipe to see all columns" hint above the specs table (mobile only). */
export const SWIPE_HINT = 'Swipe to see all columns';

/** @type {ProductPage[]} */
export const PRODUCTS = [
	{
		slug: 'mechanical',
		label: 'Mechanical',
		cssid: 'mech',
		backLabel: 'Back to home',
		navLabels: NAV_LABELS,
		magnifyLabel: 'Magnified view',
		sections: ['hero', 'dimensions', 'performance', 'specs', 'brochure'],
		hero: {
			backLink: URLS.home,
			breadcrumb: [
				{ text: 'Home', href: URLS.home },
				{ text: 'Products', href: URLS.products },
				{ text: 'Mechanical' },
			],
			eyebrow: 'Mechanical Filtration',
			h1: 'Industrial Oil Mist Extraction',
			cta: { text: 'Request a quote', href: '/en/?quote=mechanical#contact' },
			intro:
				'Our mechanical filtration system use centrifugal force to separate oil mist and coolant fumes directly at the source for heavy-duty CNC machining environments.',
			logo: 'mech-logo',
			gallery: ['mech-gallery-1', 'mech-gallery-2', 'mech-gallery-3'],
		},
		dimensions: {
			heading: 'Dimensions',
			lead: 'Mechanical drawings of the ECO AIR Cleaner in its standard and HEPA-equipped configurations. All measurements are in millimeters.',
			images: ['mech-dimension-1', 'mech-dimension-2', 'mech-dimension-3', 'mech-dimension-4'],
		},
		performance: {
			heading: 'Performance',
			lead: 'Pressure-loss / airflow curves for the two ECO AIR Cleaner variants. The red marker on each curve shows the unit\'s nominal operating point.',
			figures: [
				{ media: 'mech-performance-1', caption: '1200 m³/h' },
				{ media: 'mech-performance-2', caption: '1500 m³/h' },
			],
		},
		specs: {
			heading: 'Specs',
			lead: 'Technical comparison of the ECO AIR Cleaner in its two configurations: Advanced and Premium + HEPA. Optional variants and accessories are listed where applicable.',
			headers: ['Specification', 'Advanced', 'Premium + HEPA'],
			swipeHint: SWIPE_HINT,
			rows: [
				['Designation', 'EAC12-2 / EAC15-2 + CS-X-X', 'EAC12-2 / EAC15-2 + CS-C-F'],
				['Dimensions [L×W×H]', '818 × 466 × 566 mm', '818 × 470 × 961 mm'],
				['Airflow', 'up to 1200 / 1500 m³/h', '—'],
				['Electrical', '3-Ph. 400 V · 50/60 Hz', '3-Ph. 400 V · 50/60 Hz'],
				['Power', '1.5 kW (IE3)', '1.5 kW (IE3)'],
				['Current', '2.3 A', '2.3 A'],
				['Protection class', 'IP54', 'IP54'],
				['Noise level', '70 dB', '70 dB'],
				['Pipe connection', 'DN 200 mm (opt. DN 150 mm)', 'DN 200 mm (opt. DN 150 mm)'],
				['Standard color', 'RAL 7035 (opt. other RAL colors)', 'RAL 7035 (opt. other RAL colors)'],
				['Weight', '95 / 96 kg', '110 / 111 kg + 20 kg'],
				['Pre-filter', '✓', '✓'],
				['Cleaning system', '✓', '✓'],
				['Advanced control system', '—', '✓'],
				['Frequency converter', '—', '✓'],
			],
		},
		brochure: {
			heading: 'Brochure',
			lead: 'Download the ECO AIR CLEANER  catalogue for more information.',
			cardTitle: 'ECO AIR Cleaner Catalog',
			meta: ['Nov 2026', '·', '3.9 MB', '·', 'EN'],
			href: '/wp-content/themes/emifree-landing/assets/catalog/emifree_eco_air_cleaner_manometer_print_Nov_2026_v2_EN.pdf',
			linkLabel: 'Download PDF',
		},
		crossLinks: {
			heading: 'Other product lines',
			cards: [
				{
					title: 'Electrostatic Filtration',
					body: 'Sub-micron particle capture for smoke, fine mist, and industrial odor control.',
					href: URLS.electrostatic,
				},
				{
					title: 'Dust Filtration',
					body: 'Cartridge and baghouse solutions for woodworking, metal grinding, and bulk material handling.',
					href: URLS.dust,
				},
			],
			backLabel: 'Back to home',
			backHref: URLS.home,
		},
		// The classic's alt text for every image on this page, read out of
		// `inc/products-page-helpers.php` and the template itself. The
		// Media Library carries the same strings, but the `alts` map is the
		// per-language record — see the note in the German module.
		alts: {
			'mech-logo': 'ECO AIR Cleaner wordmark',
			'mech-gallery-1': 'ECO AIR Cleaner, side view',
			'mech-gallery-2': 'ECO AIR Cleaner, control panel',
			'mech-gallery-3': 'ECO AIR Cleaner, installed',
			'mech-dimension-1': 'ECO AIR dimensions, view 1',
			'mech-dimension-2': 'ECO AIR dimensions, view 2',
			'mech-dimension-3': 'ECO AIR dimensions, view 3',
			'mech-dimension-4': 'ECO AIR enclosure with analog differential pressure indicator callout (EN)',
			'mech-performance-1': 'ECO AIR Cleaner performance curve, 1200 m³/h variant',
			'mech-performance-2': 'ECO AIR Cleaner performance curve, 1500 m³/h variant',
		},
	},

	{
		slug: 'electrostatic',
		label: 'Electrostatic',
		cssid: 'elec',
		backLabel: 'Back to home',
		navLabels: NAV_LABELS_ELECTROSTATIC,
		magnifyLabel: 'Magnified view',
		sections: ['hero', 'dimensions', 'filtration-principle', 'specs', 'warranty', 'brochure'],
		hero: {
			backLink: URLS.home,
			breadcrumb: [
				{ text: 'Home', href: URLS.home },
				{ text: 'Products', href: URLS.products },
				{ text: 'Electrostatic' },
			],
			eyebrow: 'Electrostatic Filtration',
			h1: 'Sub-Micron Particle Capture',
			cta: { text: 'Request Electrostatic Filtration Quote', href: '/en/?quote=electrostatic#contact' },
			intro:
				'The EARIA 1000 m³/h electrostatic precipitator captures sub-micron particles — smoke, fine mist, and industrial odor — directly at the source, with adjustable airflow and an optional touch-panel control system.',
			logo: 'elec-logo',
			gallery: ['elec-gallery-1', 'elec-gallery-2', 'elec-gallery-3'],
		},
		dimensions: {
			heading: 'Dimensions',
			lead: 'Mechanical drawings of the EARIA 1000 m³/h electrostatic precipitator in its standard and touch-panel configurations. All measurements are in millimeters.',
			images: ['elec-dimension-1', 'elec-dimension-2', 'elec-dimension-3'],
		},
		// The third section of the page. Since 2026-12-01 it shows the
		// filtration-principle diagram, not the old performance graph.
		// The classic renders it as ONE figure WITHOUT a caption.
		filtrationPrinciple: {
			heading: 'Earia eliminates broken wires and the unplanned shutdowns',
			lead: 'Conventional wire filtration suffers unplanned shutdowns when wires break. Our unique ionizer spiked-blade technology eliminates wire breakage and the downtime that comes with it.',
			figures: [{ media: 'elec-filtration-principle-1', caption: '' }],
		},
		specs: {
			heading: 'Specs',
			lead: 'Technical comparison of the EARIA 1000 m³/h in its two configurations: Basic and Premium.',
			headers: ['Version', 'Basic', 'Premium'],
			swipeHint: SWIPE_HINT,
			rows: [
				['Designation', 'EAR-10-CS-X', 'EAR-10-CS-X'],
				['Dimensions', '818 x 466 x 566 mm (L x W x H)', '818 x 466 x 566 mm [L x W x H]'],
				['Flow Rate', 'Adjustable up to 1000 m³/h', 'Adjustable up to 1000 m³/h'],
				['Flow Rate Adjustment', 'via potentiometer', 'via touch panel'],
				['Electrical', '1-Ph. 230 V 50/60 Hz', '3-phase 400 V 50/60 Hz'],
				['Power', '0.4 kW', '0.5 kW'],
				['Protection Class', 'IP54', 'IP54'],
				['Noise', '68 dB', '68 dB'],
				['Pipe Connection', 'DN 200 mm', 'DN 200 mm'],
				['Standard Color', 'RAL 9002 (opt. other RAL colors)', 'RAL 9002 (other RAL colors available)'],
				['Weight', '120 kg', '130 kg'],
				['Pre-filter', '✓', '✓'],
				['Cleaning System', '✓', '✓'],
				['Control System', '—', '✓'],
			],
		},
		warranty: {
			heading: 'Warranty',
			body: 'Earia delivers a premium high-voltage generator module that creates the corona discharge responsible for ionizing and charging particles in electrostatic precipitators. Built to the highest standards, our high-voltage generators feature integrated short-circuit protection which is why we confidently offer a 3-year warranty on this component.',
			badge: {
				media: 'elec-warranty-badge',
				alt: 'Emifree 3-year warranty badge',
				width: 1343,
				height: 1791,
			},
		},
		brochure: {
			heading: 'Brochure',
			lead: 'Download the EARIA 1000 product brochure for more information.',
			cardTitle: 'EARIA 1000 Product Brochure',
			meta: ['2026', '·', '5.3 MB', '·', 'EN'],
			href: '/wp-content/themes/emifree-landing/assets/catalog/emifree_EARIA_1000_electrostatic_brochure_EN_2026.pdf',
			linkLabel: 'Download PDF',
		},
		crossLinks: {
			heading: 'Other product lines',
			cards: [
				{
					title: 'Mechanical Filtration',
					body: 'Self-cleaning centrifugal filtration for oil mist and coolant fumes at CNC machining sources.',
					href: URLS.mechanical,
				},
				{
					title: 'Dust Filtration',
					body: 'Cartridge and baghouse solutions for woodworking, metal grinding, and bulk material handling.',
					href: URLS.dust,
				},
			],
			backLabel: 'Back to home',
			backHref: URLS.home,
		},
		alts: {
			'elec-logo': 'EARIA wordmark',
			'elec-gallery-1': 'EARIA electrostatic precipitator, front view',
			'elec-gallery-2': 'EARIA electrostatic precipitator, side with hinged door open',
			'elec-gallery-3': 'EARIA electrostatic precipitator, hinge detail',
			'elec-dimension-1': 'EARIA dimensions, view 1 — side elevation',
			'elec-dimension-2': 'EARIA dimensions, view 2 — front view',
			'elec-dimension-3': 'EARIA dimensions, view 3 — mounting view, 6 × M10 fasteners',
			'elec-filtration-principle-1':
				'Filtration principle: supply air carrying emulsion mist and aerosol (1) is separated by corona discharge and adhesion to the collector plates (2); purified air leaves the unit as exhaust air (3).',
			'elec-warranty-badge': 'Emifree 3-year warranty badge',
		},
	},

	{
		slug: 'dust',
		label: 'Dust',
		cssid: 'dust',
		backLabel: 'Back to home',
		navLabels: NAV_LABELS,
		magnifyLabel: 'Magnified view',
		sections: [],
		hero: {
			backLink: URLS.home,
			breadcrumb: [
				{ text: 'Home', href: URLS.home },
				{ text: 'Products', href: URLS.products },
				{ text: 'Dust', href: URLS.dust },
			],
			eyebrow: 'Dust Filtration',
			h1: 'Stop Dust at the Source',
			cta: { text: 'Request a quote', href: '/en/?quote=dust#contact' },
			intro: null,
			introList: [
				['Continuous 24/7 Operation', 'High-performance turbine built for non-stop industrial use.'],
				['Smart Volume Control', 'Frequency converter (FC) technology optimizes air flow and saves energy.'],
				['Zero-Downtime Cleaning', 'Automatic compressed air cleaning extends filter life dramatically.'],
				['Versatile Extraction', 'Handles welding fumes, grinding dust, and complex suspended particles.'],
			],
			logo: null,
			gallery: ['dust-gallery-1', 'dust-gallery-2', 'dust-gallery-3'],
		},
		alts: {
			'dust-gallery-1':
				'Emifree dust filtration unit, three-quarter view with control panel and extraction arm',
			'dust-gallery-2':
				'Emifree dust filtration unit, full cabinet view with side ducting and collection bin',
			'dust-gallery-3':
				'Emifree dust filtration unit, front view with integrated cyclone and warning beacon',
		},
	},
];

/**
 * Look a product up by slug.
 * @param {string} slug
 * @returns {ProductPage}
 */
export function getProduct(slug) {
	const found = PRODUCTS.find((p) => p.slug === slug);
	if (!found) throw new Error(`unknown product slug: ${slug}`);
	return found;
}
