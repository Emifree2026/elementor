/**
 * The Hero section — the first screen of the landing page.
 *
 * ── THE CLASSIC'S LAYOUT ──────────────────────────────────────────────────
 *
 *   <section id="hero" class="relative overflow-hidden bg-neutral-950 min-h-[100dvh]">
 *     <div …>the background video</div>
 *     <div class="absolute inset-0 … the scrim"></div>
 *     <div class="relative z-30 text-center …">
 *       <h1 …>
 *       <ul …>the three chips</ul>
 *       <a href="#technology" class="text-white underline …">See the technology behind it →</a>
 *       <a href="#contact" class="… the gradient button …">Contact Us!</a>
 *     </div>
 *     <a href="#…" class="absolute … the scroll cue"><svg …/></a>
 *     <div class="absolute … the client logos strip">
 *   </section>
 *
 * ── WHAT IS DIFFERENT FROM THE CLASSIC, AND WHY ───────────────────────────
 *
 * **The secondary link is white.** The classic renders it as a quiet
 * underlined text link in white. An atomic paragraph carries its link in a
 * child `<a>`, and that child takes the KIT's link colour — blue — whatever
 * the paragraph's own colour says. So the link is a native `e-button`
 * instead: the button's own rule sets the colour on the `<a>` itself, the
 * same way the chips and the primary CTA already do.
 *
 * **The chips are containers.** The classic's chip is an `<a>` holding a
 * glyph and a label. An atomic button is a single element with a text
 * property, so the chip is an `e-flexbox` with `tag: 'a'`, holding the
 * glyph and the label as children.
 *
 * **The scroll cue's arrow is an asset.** The classic renders it inline; the
 * atomic `e-svg` widget takes a Media Library attachment id, so the glyph
 * lives in `assets/icons/hero-scroll-arrow.svg`. The BOUNCE is a keyframes
 * animation, which the atomic style converter cannot express, so it lives
 * in the theme's `assets/css/landing-elementor.css`.
 *
 * @module hero-section
 */

import { el, flex, heading, para, button, link } from './atomic.mjs';
import { hero as heroContent } from './content.mjs';
import { hero as heroContentDe } from './landing-content-de.mjs';
import { hero as heroContentEs } from './landing-content-es.mjs';

/* ------------------------------------------------------------------ *
 * Palette
 * ------------------------------------------------------------------ */

const C = {
	white: '#FFFFFF',
	neutral950: '#0A0A0A',
	blue300: '#93C5FD',
	blue700: '#1D4ED8',
	cyan500: '#06B6D4',
};

/**
 * The Media Library attachment ids.
 *
 * The background video and the four glyphs.
 */
const MEDIA = {
	video: 54,
	'hero-cycle': 325,
	'hero-energy': 326,
	'hero-hepa': 327,
	'hero-scroll-arrow': 328,
};

/**
 * A lucide glyph.
 *
 * @param {string} key        The key in MEDIA.
 * @param {object} [opts]
 * @param {number} [opts.size] The box size in px.
 * @param {string} [opts.color] The stroke colour.
 * @param {string} [opts.id]  The configuration id.
 * @returns {object} The element.
 */
function glyph(key, opts = {}) {
	const { size = 16, color = 'currentColor', id } = opts;
	return el('e-svg', {
		id,
		props: { svg: { id: MEDIA[key] } },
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
 * Build the hero section's children.
 *
 * The hero-root ELEMENT is not rebuilt — it already exists in the live
 * document, and it carries the video's positioning — so only its children
 * are replaced.
 *
 * @param {string} lang 'en' | 'de' | 'es'.
 * @returns {object[]} The section's children.
 */
export function buildHero(lang = 'en') {
	const h = ( { en: heroContent, de: heroContentDe, es: heroContentEs } )[ lang ] || heroContent;

	/* ---- the background video ---- */

	const video = el('e-background-video', {
		id: 'hero-video',
		props: {
			tag: 'div',
			source: { id: MEDIA.video },
			autoplay: true,
			mute: true,
			loop: true,
			show_controls: false,
		},
		style: [
			// The widget's base class is `position: relative` with no
			// height, so it collapses to the height of the video element —
			// twenty pixels. The classic's video is a FULL-BLEED backdrop
			// behind the scrim, so the widget is pinned to the hero.
			'position: absolute;',
			'inset: 0;',
			'width: 100%;',
			'height: 100%;',
			'padding: 0;',
			'z-index: 0;',
			'overflow: hidden;',
		].join('\n'),
		children: [
			el('e-background-video-content', {
				id: 'hero-video-content',
			}),
			// The native widget REQUIRES the controls as a direct child, and
			// the controls require the play and the pause button. The widget
			// stashes the controls when `show_controls` is false — but only
			// for its own default model, not for a child that was given
			// explicitly — so they are hidden here instead. The classic's
			// hero video has no controls.
			el('e-background-video-controls', {
				id: 'hero-video-controls',
				style: 'display: none;',
				children: [
					el('e-background-video-play', {
						id: 'hero-video-play',
						children: [ para( { id: 'hero-video-play-label', text: 'Play', style: 'margin: 0;' } ) ],
					} ),
					el('e-background-video-pause', {
						id: 'hero-video-pause',
						children: [ para( { id: 'hero-video-pause-label', text: 'Pause', style: 'margin: 0;' } ) ],
					} ),
				],
			}),
		],
	});

	/* ---- the scrim ---- */

	const scrim = flex({
		id: 'hero-scrim',
		style: [
			'width: 100%;',
			'height: 100%;',
			'position: absolute;',
			'inset: 0;',
			'z-index: 20;',
			'background-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.55) 0%, rgba(0, 0, 0, 0.50) 50%, rgba(0, 0, 0, 0.70) 100%);',
			'padding: 0;',
		].join('\n'),
	});

	/* ---- the three chips ---- */

	const chips = h.chips.map((chip) => {
		const children = [
			glyph(`hero-${chip.icon}`, {
				size: 16,
				color: C.blue300,
				id: `hero-chip-${chip.id}-icon`,
			}),
			para({
				id: `hero-chip-${chip.id}-label`,
				text: chip.label,
				style: [
					'margin: 0;',
					'white-space: nowrap;',
					`color: ${C.white};`,
				].join('\n'),
			}),
		];

		// The chip is a container so it can hold the glyph and the label.
		// The classic's chip is an `<a>`; the "Energy Saving" chip has no
		// destination and stays a plain span.
		const props = chip.href
			? {
					tag: 'a',
					link: link(chip.href),
					_cssid: `hero-chip-${chip.id}`,
				}
			: { _cssid: `hero-chip-${chip.id}` };

		return flex({
			id: `hero-chip-${chip.id}`,
			props,
			style: [
				'display: inline-flex;',
				'align-items: center;',
				'gap: 8px;',
				// An atomic flexbox defaults to `width: 100%`, and a flex item
				// with `flex-basis: auto` takes its base size from the width
				// property — so without this the chips each stretch to the
				// full row width instead of hugging their label.
				'width: auto;',
				'padding: 8px 16px;',
				'border-radius: 9999px;',
				'border: 1px solid rgba(255, 255, 255, 0.25);',
				`background-color: rgba(255, 255, 255, 0.10);`,
				'backdrop-filter: blur(4px);',
				`color: ${C.white};`,
				'font-size: 14px;',
				'font-weight: 500;',
				'white-space: nowrap;',
				'text-decoration: none;',
				'transition: background-color 300ms ease, color 300ms ease, border-color 300ms ease;',
				'&:hover, &:focus-visible {',
				'  border-color: rgba(255, 255, 255, 0.45);',
				'  background-color: rgba(255, 255, 255, 0.20);',
				'}',
			].join('\n'),
			children,
		});
	});

	const chipRow = flex({
		id: 'hero-chips',
		style: [
			'display: flex;',
			'flex-direction: row;',
			'flex-wrap: wrap;',
			'justify-content: center;',
			'align-items: center;',
			'gap: 12px;',
			'margin: 0 0 40px;',
			'padding: 0;',
		].join('\n'),
		children: chips,
	});

	/* ---- the two calls to action ---- */

	// The quiet underlined text link, in WHITE. It is a native button so the
	// white lands on the `<a>` itself — an atomic paragraph's link would
	// take the kit's blue.
	const secondary = button({
		id: 'hero-secondary',
		text: h.secondaryLabel,
		href: '#technology',
		style: [
			'display: inline-flex;',
			'align-items: center;',
			'justify-content: center;',
			`color: ${C.white};`,
			'font-size: 18px;',
			'font-weight: 500;',
			'line-height: 1.4;',
			'text-decoration: underline;',
			'text-underline-offset: 4px;',
			// The shadow lifts the small underlined text off a bright frame.
			'text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5), 0 2px 6px rgba(0, 0, 0, 0.4);',
			'background-color: transparent;',
			'border: 0;',
			'border-radius: 0;',
			'padding: 0;',
			'margin: 0 0 32px;',
			'transition: color 200ms ease;',
			'&:hover {',
			`  color: ${C.white};`,
			'}',
			'&:focus-visible {',
			'  outline: 2px solid #3B82F6;',
			'  outline-offset: 2px;',
			'}',
		].join('\n'),
	});

	const primary = button({
		id: 'hero-primary',
		text: h.primaryLabel,
		href: '#contact',
		style: [
			'display: inline-flex;',
			'align-items: center;',
			'justify-content: center;',
			`color: ${C.white};`,
			'font-size: 20px;',
			'font-weight: 600;',
			'line-height: 1.4;',
			'text-decoration: none;',
			'padding: 20px 40px;',
			'border-radius: 9999px;',
			`background-image: linear-gradient(90deg, ${C.blue700} 0%, ${C.cyan500} 100%);`,
			`background-color: #2563EB;`,
			'box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);',
			'transition: box-shadow 300ms ease;',
			'&:hover, &:focus-visible {',
			'  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.15);',
			'}',
			'&:focus-visible {',
			'  outline: 2px solid #3B82F6;',
			'  outline-offset: 2px;',
			'}',
		].join('\n'),
	});

	/* ---- the foreground content ---- */

	const titleNode = heading({
		id: 'hero-title',
		tag: 'h1',
		text: h.headline,
		style: [
			'font-weight: 700;',
			'font-size: clamp(2.25rem, 6vw, 3.75rem);',
			'line-height: 1.15;',
			'letter-spacing: -0.02em;',
			`color: ${C.white};`,
			'margin: 0 0 24px;',
			'text-align: center;',
		].join('\n'),
	});

	const content = flex({
		id: 'hero-content',
		style: [
			'position: relative;',
			'z-index: 30;',
			'display: flex;',
			'flex-direction: column;',
			'flex: 1 1 auto;',
			'justify-content: center;',
			'align-items: center;',
			'text-align: center;',
			'padding: 80px 20px 140px;',
			'@media(--mobile) {',
			'  padding: 64px 20px 120px;',
			'}',
		].join('\n'),
		children: [titleNode, chipRow, secondary, primary],
	});

	/* ---- the client logos strip ---- */

	const logosLabel = para({
		id: 'hero-logos-label',
		text: h.logosLabel,
		style: [
			'font-size: 11px;',
			'letter-spacing: 0.08em;',
			'text-transform: uppercase;',
			'color: rgba(255, 255, 255, 0.60);',
			'text-align: center;',
			'margin: 0 0 14px;',
		].join('\n'),
	});

	const logosRow = flex({
		id: 'hero-logos-row',
		style: [
			'display: flex;',
			'flex-direction: row;',
			'flex-wrap: wrap;',
			'justify-content: center;',
			'align-items: center;',
			'gap: 12px;',
			'max-width: 1024px;',
			'margin: 0 auto;',
			'padding: 0 16px;',
		].join('\n'),
		children: [
			el('shortcode', {
				id: 'hero-logos-ticker',
				props: { shortcode: '[emifree_logo_ticker]' },
			}),
		],
	});

	const logosBlock = flex({
		id: 'hero-logos-block',
		style: [
			'position: absolute;',
			'inset-inline: 0;',
			'inset-block-end: 40px;',
			'z-index: 20;',
			'display: flex;',
			'flex-direction: column;',
			'align-items: center;',
			'width: 100%;',
			'padding: 0;',
		].join('\n'),
		children: [logosLabel, logosRow],
	});

	/* ---- the scroll cue ---- */

	// It sits in the free band between the hero's CTA and the logos strip,
	// absolutely positioned inside the hero, so it scrolls away with the
	// hero and is only ever seen on the first screen.
	const scrollCue = flex({
		id: 'hero-scroll-cue',
		props: { tag: 'a', link: link('#products'), _cssid: 'hero-scroll-cue' },
		style: [
			'position: absolute;',
			'left: 50%;',
			'transform: translateX(-50%);',
			'bottom: 150px;',
			'z-index: 30;',
			'display: flex;',
			'align-items: center;',
			'justify-content: center;',
			'width: 40px;',
			'height: 40px;',
			'border-radius: 9999px;',
			'border: 1px solid rgba(255, 255, 255, 0.25);',
			'background-color: rgba(255, 255, 255, 0.10);',
			'backdrop-filter: blur(4px);',
			'color: rgba(255, 255, 255, 0.80);',
			'text-decoration: none;',
			'transition: border-color 300ms ease, background-color 300ms ease, color 300ms ease;',
			'&:hover {',
			'  border-color: rgba(255, 255, 255, 0.60);',
			'  background-color: rgba(255, 255, 255, 0.20);',
			`  color: ${C.white};`,
			'}',
			'&:focus-visible {',
			'  outline: 2px solid #FFFFFF;',
			'  outline-offset: 2px;',
			'}',
			'@media(--tablet) {',
			'  width: 44px;',
			'  height: 44px;',
			'  bottom: clamp(120px, 15vh, 160px);',
			'}',
		].join('\n'),
		children: [
			glyph('hero-scroll-arrow', {
				size: 20,
				id: 'hero-scroll-arrow',
			}),
		],
	});

	return [video, scrim, content, logosBlock, scrollCue];
}
