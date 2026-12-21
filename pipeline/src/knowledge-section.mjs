/**
 * The Knowledge section — the classic's four chips and the featured article.
 *
 * ── THE CLASSIC'S LAYOUT ──────────────────────────────────────────────────
 *
 *   <section id="knowledge" class="pt-6 md:pt-10 pb-12 md:pb-16 bg-white">
 *     <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
 *       <div class="text-center mb-8 md:mb-10">
 *         <h2 class="text-4xl md:text-5xl font-bold text-zinc-900 mb-6">
 *           Resources & <span class="text-blue-700">Knowledge</span>
 *         <p class="text-xl text-slate-600 max-w-3xl mx-auto">Select a category below …</p>
 *       <div class="flex … gap-3 md:gap-4 mb-12" role="group" aria-label="Knowledge areas">
 *         <a class="emifree-knowledge-chip …"><svg …/>Technical Guides</a>   ×3
 *         <a class="emifree-knowledge-chip …"><svg …/>Free Calculators<svg …/></a>
 *       <h3 class="text-2xl md:text-3xl font-bold text-zinc-900 flex items-center gap-3 mb-8">
 *         <svg class="w-7 h-7 text-amber-500" …/>Featured Articles</h3>
 *       <a class="group block bg-white rounded-3xl overflow-hidden shadow-lg …" aria-label="Read article: …">
 *         <div class="grid grid-cols-1 lg:grid-cols-5">
 *           <div class="lg:col-span-2 aspect-video lg:aspect-auto … relative overflow-hidden">
 *             <img class="absolute inset-0 w-full h-full object-cover …">
 *             <span class="absolute top-4 left-4 bg-red-600 text-white px-3 py-1 rounded-full text-sm font-semibold">Safety Guide</span>
 *           <div class="lg:col-span-3 p-6 lg:p-8 flex flex-col justify-center">
 *             <div class="flex items-center gap-4 text-sm text-slate-500 mb-3">
 *               <span class="inline-flex items-center gap-1"><svg …/>October 14, 2026</span>
 *               <span class="inline-flex items-center gap-1"><svg …/>6 min read</span>
 *             <h3 class="text-2xl lg:text-3xl font-bold text-zinc-900 mb-3 group-hover:text-blue-700">…</h3>
 *             <p class="text-slate-600 mb-4 text-base lg:text-lg">…</p>
 *             <span class="inline-flex items-center gap-1 text-blue-700 font-medium">Read article<svg …/></span>
 *
 * ── WHY THE CHIP ROW IS NOT A TABLIST ─────────────────────────────────────
 *
 * Since 2026-12-07 the four chips are PLAIN LINKS, each to its own crawlable
 * page. Nothing on the homepage is "selected", so no chip carries
 * aria-current, there is no role="tab" / role="tabpanel", and there is no
 * switching JS. The Elementor version renders them as four real links.
 *
 * ── WHY THE SECTION'S CHILDREN ARE FLAT ───────────────────────────────────
 *
 * The classic wraps the heading and the card in a panel, because the panel
 * was the tabpanel. There is no tablist any more, so the panel has no job —
 * and dropping it puts the feature card at level 1, which keeps the whole
 * section inside the depth-3 rule WITHOUT needing an exception: the card's
 * body column is level 2 and the meta row inside it level 3.
 *
 * ── THE CHIP'S OWN STYLE ──────────────────────────────────────────────────
 *
 * The classic styles the chips from `assets/css/main.css`, scoped to
 * `#knowledge`, so they are white pills with a hairline border that turn
 * solid brand blue on hover. The Elementor line has no such stylesheet, so
 * the chip's colours are written inline here.
 *
 * @module knowledge-section
 */

import { el, flex, heading, para, image, link } from './atomic.mjs';
import { CONTAINER } from './container.mjs';
import { knowledge as knowledgeContent } from './content.mjs';
import { knowledge as knowledgeContentDe } from './landing-content-de.mjs';
import { knowledge as knowledgeContentEs } from './landing-content-es.mjs';

/* ------------------------------------------------------------------ *
 * Palette
 * ------------------------------------------------------------------ */

const C = {
	white: '#FFFFFF',
	zinc900: '#18181B',
	slate200: '#E2E8F0',
	slate500: '#64748B',
	slate600: '#475569',
	slate700: '#334155',
	blue700: '#1D4ED8',
	amber500: '#F59E0B',
	red600: '#DC2626',
};

/**
 * The Media Library attachment ids.
 *
 * The lucide glyphs the classic renders inline, and the HEPA featured
 * image.
 */
const MEDIA = {
	'book-open': 111,
	users: 126,
	download: 115,
	wrench: 307,
	'arrow-right': 81,
	award: 109,
	calendar: 112,
	clock: 114,
	'chevron-right': 113,
	'hepa-feature-image': 127,
};

/**
 * A lucide glyph.
 *
 * @param {string} attachmentId The Media Library attachment id.
 * @param {object} [opts]
 * @param {number} [opts.size]  The box size in px.
 * @param {string} [opts.color] The stroke colour.
 * @param {string} [opts.id]     The configuration id.
 * @returns {object} The element.
 */
function icon(attachmentId, opts = {}) {
	const { size = 20, color = 'currentColor', id } = opts;
	return el('e-svg', {
		id,
		props: { svg: { id: attachmentId } },
		style: [
			`width: ${size}px;`,
			`height: ${size}px;`,
			`color: ${color};`,
			'flex-shrink: 0;',
			'display: block;',
		].join('\n'),
	});
}

/**
 * Build the Knowledge section's children.
 *
 * The section ELEMENT already exists in the live document; only its children
 * are replaced.
 *
 * @param {string} lang 'en' | 'de' | 'es'.
 * @returns {object[]} The section's children.
 */
export function buildKnowledgeSection(lang = 'en') {
	// Each language owns its own copy.
	const k = ( { en: knowledgeContent, de: knowledgeContentDe, es: knowledgeContentEs } )[ lang ] || knowledgeContent;

	/* ---- the masthead ---- */

	const titleNode = heading({
		id: 'knowledge-title',
		tag: 'h2',
		// The accent word is a span inside the heading's inline HTML, and
		// Elementor's sanitizer strips a `style` attribute from it — so the
		// colour comes from the theme's landing-elementor.css, which
		// targets this heading's `_cssid` (rendered as its DOM id).
		props: { _cssid: 'knowledge-title' },
		text: `${k.titleLead}<span>${k.titleAccent}</span>`,
		style: [
			'font-weight: 700;',
			'font-size: 36px;',
			'line-height: 1.2;',
			`color: ${C.zinc900};`,
			'margin: 0 0 24px;',
			'text-align: center;',
			'@media(--tablet) {',
			'  font-size: 48px;',
			'}',
		].join('\n'),
	});

	const leadNode = para({
		id: 'knowledge-lead',
		text: k.lead,
		style: [
			'font-size: 20px;',
			'line-height: 1.625;',
			`color: ${C.slate600};`,
			'max-width: 768px;',
			'margin: 0 auto;',
			'text-align: center;',
		].join('\n'),
	});

	const masthead = flex({
		id: 'knowledge-masthead',
		style: [
			'display: flex;',
			'flex-direction: column;',
			'align-items: center;',
			// The section's own gap is 0 — the Technology section's element
			// carries 80px, but this one was built by an earlier script and
			// has none — so the spacing between the section's children comes
			// from their own margins. These are the classic's: 32px after
			// the masthead, 48px after the chip row, 32px after the heading.
			'margin: 0 0 32px;',
			...CONTAINER,
			// Elementor's flexbox base class carries `padding: 10px`.
			'padding: 0;',
		].join('\n'),
		children: [titleNode, leadNode],
	});

	/* ---- the chip row: four plain links ---- */

	const chips = k.chips.map((chip) => {
		const children = [
			icon(MEDIA[chip.icon], { size: 20, id: `knowledge-chip-${chip.id}-icon` }),
			para({
				id: `knowledge-chip-${chip.id}-label`,
				text: chip.label,
				style: [
					'font-size: 16px;',
					'font-weight: 600;',
					'line-height: 1.4;',
					'margin: 0;',
					// The label is a widget of its own, and the atomic
					// `e-paragraph-base` class gives it a colour of its
					// own — so the chip's hover colour never reached it
					// and it stayed grey on a blue chip. The chip
					// publishes its state through an inherited custom
					// property and the label reads it: that is the only
					// way a descendant can follow the hover of its
					// ancestor here, because the style converter
					// rejects nested selectors.
					`color: var(--emifree-chip-label-color, ${C.slate700});`,
				].join('\n'),
			}),
		];

		// The fourth chip carries a chevron: it points at the tools page
		// rather than being a destination in its own right.
		if (chip.arrow) {
			children.push(
				icon(MEDIA['chevron-right'], { size: 16, id: `knowledge-chip-${chip.id}-arrow` })
			);
		}

		return flex({
			id: `knowledge-chip-${chip.id}`,
			props: { tag: 'a', link: link(chip.href) },
			style: [
				'display: inline-flex;',
				'align-items: center;',
				'gap: 8px;',
				'flex-shrink: 0;',
				// An atomic flexbox defaults to `width: 100%`, and a flex
				// item with `flex-basis: auto` takes its base size from the
				// width property — so without this the chips each stretch
				// to the full row width instead of hugging their label.
				'width: auto;',
				'padding: 16px 20px;',
				'border-radius: 999px;',
				`background-color: ${C.white};`,
				`color: ${C.slate700};`,
				`border: 1px solid ${C.slate200};`,
				'box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);',
				'text-decoration: none;',
				'transition: background-color 300ms ease, color 300ms ease, border-color 300ms ease, box-shadow 300ms ease;',
				// The label's colour, published to the chip's children.
				`--emifree-chip-label-color: ${C.slate700};`,
				'&:hover {',
				`  background-color: ${C.blue700};`,
				`  color: ${C.white};`,
				`  border-color: ${C.blue700};`,
				'  box-shadow: 0 4px 12px rgba(29, 78, 216, 0.25);',
				`  --emifree-chip-label-color: ${C.white};`,
				'}',
				'&:focus-visible {',
				'  outline: 2px solid #3B82F6;',
				'  outline-offset: 2px;',
				'}',
				'@media(--tablet) {',
				'  padding: 16px 32px;',
				'}',
			].join('\n'),
			children,
		});
	});

	const chipRow = flex({
		id: 'knowledge-chips',
		style: [
			'display: flex;',
			'flex-direction: row;',
			'align-items: center;',
			'justify-content: center;',
			'gap: 12px;',
			// Elementor's flexbox base class carries `padding: 10px`.
			'padding: 0;',
			// The classic's spacing after the chip row is 48px.
			'margin: 0 0 48px;',
			...CONTAINER,
			'@media(--tablet) {',
			'  gap: 16px;',
			'}',
			'@media(--mobile) {',
			// The classic lets the row scroll sideways on a phone rather
			// than wrapping it.
			'  justify-content: flex-start;',
			'  overflow-x: auto;',
			'  flex-wrap: nowrap;',
			'}',
		].join('\n'),
		children: chips,
	});

	/* ---- the "Featured Articles" heading ---- */

	const featuredBar = flex({
		id: 'knowledge-featured-bar',
		style: [
			'display: flex;',
			'flex-direction: row;',
			'align-items: center;',
			'gap: 12px;',
			// The classic's spacing after the heading is 32px.
			'margin: 0 0 32px;',
			'padding: 0;',
			...CONTAINER,
		].join('\n'),
		children: [
			icon(MEDIA.award, { size: 28, color: C.amber500, id: 'knowledge-featured-icon' }),
			heading({
				id: 'knowledge-featured-title',
				tag: 'h3',
				text: k.featuredTitle,
				style: [
					'font-weight: 700;',
					'font-size: 24px;',
					'line-height: 1.3;',
					`color: ${C.zinc900};`,
					'margin: 0;',
					'@media(--tablet) {',
					'  font-size: 30px;',
					'}',
				].join('\n'),
			}),
		],
	});

	/* ---- the featured card ---- */

	const feature = k.feature;

	// The image column: the photo, cropped to fill, with the category pill
	// in its top-left corner.
	const media = flex({
		id: 'knowledge-feature-media',
		style: [
			'position: relative;',
			'flex: 2 1 0;',
			'min-width: 0;',
			'overflow: hidden;',
			'background: linear-gradient(135deg, #F1F5F9 0%, #EFF6FF 100%);',
			'align-items: center;',
			'justify-content: center;',
			'padding: 0;',
			// On a phone the classic gives the image a 16:9 box; from lg up
			// it fills the column's height.
			'@media(--mobile) {',
			'  flex: 0 0 auto;',
			'  width: 100%;',
			'  aspect-ratio: 16 / 9;',
			'}',
		].join('\n'),
		children: [
			image({
				id: 'knowledge-feature-image',
				mediaId: MEDIA['hepa-feature-image'],
				size: 'full',
				props: { alt: feature.imageAlt },
				style: [
					'position: absolute;',
					'top: 0;',
					'left: 0;',
					'width: 100%;',
					'height: 100%;',
					'object-fit: cover;',
					'display: block;',
				].join('\n'),
			}),
			para({
				id: 'knowledge-feature-category',
				text: feature.category,
				style: [
					'position: absolute;',
					'top: 16px;',
					'left: 16px;',
					`background-color: ${C.red600};`,
					`color: ${C.white};`,
					'padding: 4px 12px;',
					'border-radius: 999px;',
					'font-size: 14px;',
					'font-weight: 600;',
					'line-height: 1.4;',
					'margin: 0;',
				].join('\n'),
			}),
		],
	});

	// The meta row: the date and the reading time, each with its glyph.
	const metaRow = flex({
		id: 'knowledge-feature-meta',
		style: [
			'display: flex;',
			'flex-direction: row;',
			'align-items: center;',
			// The glyph sits 4px from its label (the classic's gap-1) and
			// 16px from the next item (its gap-4), so the date label carries
			// the extra margin.
			'gap: 4px;',
			`color: ${C.slate500};`,
			'font-size: 14px;',
			'margin: 0 0 12px;',
			'padding: 0;',
		].join('\n'),
		children: [
			icon(MEDIA.calendar, { size: 16, id: 'knowledge-feature-calendar' }),
			para({
				id: 'knowledge-feature-date',
				text: feature.date,
				style: [
					'margin: 0 12px 0 0;',
					'white-space: nowrap;',
				].join('\n'),
			}),
			icon(MEDIA.clock, { size: 16, id: 'knowledge-feature-clock' }),
			para({
				id: 'knowledge-feature-read-time',
				text: feature.readTime,
				style: ['margin: 0;', 'white-space: nowrap;'].join('\n'),
			}),
		],
	});

	const titleCard = heading({
		id: 'knowledge-feature-title',
		tag: 'h3',
		text: feature.title,
		style: [
			'font-weight: 700;',
			'font-size: 24px;',
			'line-height: 1.25;',
			`color: ${C.zinc900};`,
			'margin: 0 0 12px;',
			'@media(--tablet) {',
			'  font-size: 30px;',
			'}',
		].join('\n'),
	});

	const excerptNode = para({
		id: 'knowledge-feature-excerpt',
		text: feature.excerpt,
		style: [
			'font-size: 16px;',
			'line-height: 1.625;',
			`color: ${C.slate600};`,
			'margin: 0 0 16px;',
			'@media(--tablet) {',
			'  font-size: 18px;',
			'}',
		].join('\n'),
	});

	const readLink = flex({
		id: 'knowledge-feature-read',
		style: [
			'display: inline-flex;',
			'flex-direction: row;',
			'align-items: center;',
			'gap: 4px;',
			`color: ${C.blue700};`,
			'font-size: 16px;',
			'font-weight: 500;',
			'margin: 0;',
			'padding: 0;',
		].join('\n'),
		children: [
			para({
				id: 'knowledge-feature-read-label',
				text: feature.readLabel,
				style: ['margin: 0;'].join('\n'),
			}),
			icon(MEDIA['chevron-right'], { size: 16, id: 'knowledge-feature-read-arrow' }),
		],
	});

	const body = flex({
		id: 'knowledge-feature-body',
		style: [
			'display: flex;',
			'flex-direction: column;',
			'align-items: flex-start;',
			'justify-content: center;',
			'flex: 3 1 0;',
			'min-width: 0;',
			'padding: 24px;',
			'@media(--tablet) {',
			'  padding: 32px;',
			'}',
		].join('\n'),
		children: [metaRow, titleCard, excerptNode, readLink],
	});

	const featureCard = flex({
		id: 'knowledge-feature-card',
		props: { tag: 'a', link: link(feature.url) },
		style: [
			'display: flex;',
			'flex-direction: row;',
			'align-items: stretch;',
			'gap: 0;',
			// Elementor's flexbox base class carries `padding: 10px`.
			'padding: 0;',
			...CONTAINER,
			`background-color: ${C.white};`,
			'border-radius: 24px;',
			'overflow: hidden;',
			'box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.10), 0 4px 6px -4px rgba(0, 0, 0, 0.10);',
			'text-decoration: none;',
			'transition: box-shadow 300ms ease;',
			'&:hover {',
			'  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.12), 0 8px 10px -6px rgba(0, 0, 0, 0.10);',
			'}',
			'&:focus-visible {',
			'  outline: 2px solid #3B82F6;',
			'  outline-offset: 2px;',
			'}',
			'@media(--mobile) {',
			'  flex-direction: column;',
			'}',
		].join('\n'),
		children: [media, body],
	});

	return [masthead, chipRow, featuredBar, featureCard];
}
