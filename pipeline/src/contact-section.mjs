/**
 * The contact section's INFO COLUMN — the "Get in touch" heading and the
 * three cards under it.
 *
 * ── What the classic renders ─────────────────────────────────────────────
 *
 *   <div>
 *     <h3 class="text-2xl md:text-3xl font-bold text-zinc-900 mb-6">Get in touch</h3>
 *     <div class="space-y-6">
 *       <div class="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl
 *                   transition-all duration-300 flex items-start gap-4">
 *         <div class="w-12 h-12 rounded-xl flex items-center justify-center
 *                     flex-shrink-0"
 *              style="background: linear-gradient(135deg, #2563eb 0%, #06b6d4 100%);
 *                     box-shadow: 0 8px 20px rgba(37, 99, 235, 0.2);">
 *           <svg class="w-6 h-6 text-white" …>…</svg>
 *         </div>
 *         <div>
 *           <h4 class="font-semibold text-zinc-900 mb-1">Email Us</h4>
 *           <a href="mailto:info@emifree.com"
 *              class="text-slate-700 hover:text-blue-700 …">info@emifree.com</a>
 *           <p class="text-sm text-slate-500 mt-1">Send us an email anytime</p>
 *         </div>
 *       </div>
 *       …phone, address…
 *     </div>
 *   </div>
 *
 * So each card is a ROW: the gradient tile with the white glyph on the
 * left, and the title / value / description in a column on the right.
 *
 * ── What the clone had ───────────────────────────────────────────────────
 *
 * The cards, and the column, were built by a one-off script: the three
 * cards carried the title, the value and the description, but NOT the icon
 * tile — so the contact section lost the icons the classic has.
 *
 * This module rebuilds the column the classic's way. The FORM is not part
 * of it: the form is an `e-form` widget with its own server-side handling
 * (inc/atomic-form.php) and its own copy, and it is left alone.
 *
 * @module contact-section
 */

import { el, flex, heading, para, image } from './atomic.mjs';

/* ------------------------------------------------------------------ *
 * The palette, from tokens.mjs.
 * ------------------------------------------------------------------ */

const C = {
	white: '#FFFFFF',
	zinc900: '#18181B',
	slate500: '#64748B',
	slate700: '#334155',
	blue600: '#2563EB',
	cyan500: '#06B6D4',
};

/* ------------------------------------------------------------------ *
 * The lucide glyphs, from the Media Library.
 *
 * These are the ids of the uploaded SVG files — never invented. They are
 * the same glyphs the classic renders inline.
 * ------------------------------------------------------------------ */

const MEDIA = {
	mail: 119,
	'map-pin': 120,
	// The "call us" glyph is the owner's own icon (a phone with waves),
	// supplied as a PNG and recoloured to white for the tile — so it is an
	// `e-image`, not an `e-svg`.
	'phone-call': 346,
};

/**
 * The three cards, per language.
 *
 * The copy is the classic's: `emifree_contact_info()` in inc/contact.php
 * for English, and the array in template-parts/section-contact-de.php for
 * German. The address card has no link — the classic renders its value as
 * plain text.
 */
export const CONTACT_INFO = {
	en: {
		title: 'Get in touch',
		cards: [
			{
				id: 'email',
				icon: 'mail',
				title: 'Email Us',
				value: 'info@emifree.com',
				href: 'mailto:info@emifree.com',
				description: 'Send us an email anytime',
			},
			{
				id: 'phone',
				icon: 'phone-call',
				title: 'Call Us',
				value: '+49 307 628 3520',
				href: 'tel:+493076283520',
				description: 'Mon-Fri from 8am to 6pm',
			},
			{
				id: 'address',
				icon: 'map-pin',
				title: 'Direction',
				value: 'Pestalozzistraße 13',
				href: '',
				description: '12557 Berlin, Germany.',
			},
		],
	},
	de: {
		title: 'Kontakt aufnehmen',
		cards: [
			{
				id: 'email',
				icon: 'mail',
				title: 'E-Mail an uns',
				value: 'info@emifree.com',
				href: 'mailto:info@emifree.com',
				description: 'Schreiben Sie uns jederzeit eine E-Mail',
			},
			{
				id: 'phone',
				icon: 'phone-call',
				title: 'Rufen Sie uns an',
				value: '+49 307 628 3520',
				href: 'tel:+493076283520',
				description: 'Mo bis Fr von 8 bis 18 Uhr',
			},
			{
				id: 'address',
				icon: 'map-pin',
				title: 'Anfahrt',
				value: 'Pestalozzistraße 13',
				href: '',
				description: '12557 Berlin, Deutschland.',
			},
		],
	},
	es: {
		// From `template-parts/section-contact-es.php`.
		title: 'Póngase en contacto',
		cards: [
			{
				id: 'email',
				icon: 'mail',
				title: 'E-mail',
				value: 'info@emifree.com',
				href: 'mailto:info@emifree.com',
				description: 'Escríbanos un e-mail en cualquier momento',
			},
			{
				id: 'phone',
				icon: 'phone-call',
				title: 'Llámenos',
				value: '+49 307 628 3520',
				href: 'tel:+493076283520',
				description: 'De lunes a viernes, de 8:00 a 18:00 h',
			},
			{
				id: 'address',
				icon: 'map-pin',
				title: 'Cómo llegar',
				value: 'Pestalozzistraße 13',
				href: '',
				description: '12557 Berlín, Alemania.',
			},
		],
	},
};

/**
 * The white glyph on the gradient tile.
 *
 * The `e-svg` widget carries the attachment id; the SVG files in the
 * library are the lucide set, stroked with `currentColor`, so the widget's
 * own colour is what paints them.
 *
 * The "call us" glyph is a PNG — the owner's own icon — so it is an
 * `e-image` instead. It was recoloured to white when it was prepared
 * (scripts/prepare-phone-icon.php), because the tile is a blue gradient
 * and a black glyph would disappear into it.
 *
 * @param {object} card The card the glyph belongs to.
 * @param {number} size The glyph's size in pixels.
 * @param {string} id   The configuration id.
 * @returns {object} The element.
 */
function glyph(card, size, id) {
	if ('phone-call' === card.icon) {
		return image({
			id,
			mediaId: MEDIA['phone-call'],
			size: 'full',
			props: { alt: '' },
			style: [
				`width: ${size}px;`,
				`height: ${size}px;`,
				'object-fit: contain;',
				'flex-shrink: 0;',
				'display: block;',
			].join('\n'),
		});
	}
	return el('e-svg', {
		id,
		props: { svg: { id: MEDIA[card.icon] } },
		style: [
			`width: ${size}px;`,
			`height: ${size}px;`,
			`color: ${C.white};`,
			'flex-shrink: 0;',
			'display: block;',
		].join('\n'),
	});
}

/**
 * Build one info card: the tile on the left, the text on the right.
 *
 * @param {object} card The card's content.
 * @returns {object} The card element.
 */
function buildCard(card) {
	// The tile: the classic's 48px gradient square with the glyph in it.
	const tile = flex({
		id: `contact-info-${card.id}-tile`,
		style: [
			'display: flex;',
			'align-items: center;',
			'justify-content: center;',
			'width: 48px;',
			'height: 48px;',
			'flex-shrink: 0;',
			'border-radius: 12px;',
			`background-image: linear-gradient(135deg, ${C.blue600} 0%, ${C.cyan500} 100%);`,
			'background-repeat: repeat;',
			'background-attachment: scroll;',
			'background-size: auto auto;',
			'background-position: 0% 0%;',
			'box-shadow: 0 8px 20px rgba(37, 99, 235, 0.2);',
			// Elementor's flexbox base class carries `padding: 10px`.
			'padding: 0;',
		].join('\n'),
		children: [glyph(card, 24, `contact-info-${card.id}-icon`)],
	});

	// The value: a link when the card has one, plain text otherwise.
	const valueNode = para({
		id: `contact-info-${card.id}-value`,
		text: card.href ? `<a href="${card.href}">${card.value}</a>` : card.value,
		style: [
			'font-size: 16px;',
			'line-height: 1.5;',
			`color: ${C.slate700};`,
			'margin: 0;',
		].join('\n'),
	});

	// The title, the value and the description, in a column.
	const body = flex({
		id: `contact-info-${card.id}-body`,
		style: [
			'display: flex;',
			'flex-direction: column;',
			'align-items: flex-start;',
			// Elementor's flexbox base class carries `padding: 10px`.
			'padding: 0;',
		].join('\n'),
		children: [
			heading({
				id: `contact-info-${card.id}-title`,
				tag: 'h4',
				text: card.title,
				style: [
					'font-size: 16px;',
					'font-weight: 600;',
					'line-height: 1.5;',
					`color: ${C.zinc900};`,
					'margin: 0 0 4px;',
				].join('\n'),
			}),
			valueNode,
			para({
				id: `contact-info-${card.id}-description`,
				text: card.description,
				style: [
					'font-size: 14px;',
					'line-height: 1.5;',
					`color: ${C.slate500};`,
					'margin: 4px 0 0;',
				].join('\n'),
			}),
		],
	});

	// The card: a row, the tile on the left and the text on the right.
	return flex({
		id: `contact-info-${card.id}`,
		style: [
			'display: flex;',
			'flex-direction: row;',
			'align-items: flex-start;',
			'gap: 16px;',
			`background-color: ${C.white};`,
			'border-radius: 16px;',
			'padding: 24px;',
			'box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);',
			'transition: box-shadow 300ms ease;',
			'&:hover {',
			'  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);',
			'}',
			// Elementor's flexbox base class carries `padding: 10px`.
			'padding: 24px;',
		].join('\n'),
		children: [tile, body],
	});
}

/**
 * Build the info column's children.
 *
 * The column ELEMENT already exists in the live document; only its
 * children are replaced.
 *
 * @param {string} lang 'en' | 'de' | 'es'.
 * @returns {object[]} The column's children.
 */
export function buildContactInfo(lang = 'en') {
	const info = CONTACT_INFO[lang] || CONTACT_INFO.en;

	const titleNode = heading({
		id: 'contact-info-title',
		tag: 'h3',
		text: info.title,
		style: [
			'font-weight: 700;',
			'font-size: 30px;',
			'line-height: 1.2;',
			`color: ${C.zinc900};`,
			'margin: 0 0 24px;',
			'@media(--tablet) {',
			'  font-size: 24px;',
			'}',
		].join('\n'),
	});

	// The classic's `space-y-6` — 24px between the cards.
	const cardStack = flex({
		id: 'contact-info-cards',
		style: [
			'display: flex;',
			'flex-direction: column;',
			'gap: 24px;',
			// Elementor's flexbox base class carries `padding: 10px`.
			'padding: 0;',
		].join('\n'),
		children: info.cards.map((card) => buildCard(card)),
	});

	return [titleNode, cardStack];
}
