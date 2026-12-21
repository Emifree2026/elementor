/*
 * Report what draws each contact card's tile: the CSS pseudo-element and
 * any icon widget inside the card.
 *
 *   node probe.js <url> <width> <height> <expression-file>
 */
(() => {
	const cards = [...document.querySelectorAll('#contact .e-div-block-base')].filter(
		(el) => !el.querySelector('.e-form-base')
	);
	return {
		url: location.pathname,
		cards: cards.map((card) => {
			const title = card.querySelector('.e-heading-base');
			const before = getComputedStyle(card, '::before');
			const svgs = [...card.querySelectorAll('svg')].map((s) => ({
				cls: s.className,
				paths: s.innerHTML.length,
				first: (s.innerHTML || '').slice(0, 90),
			}));
			return {
				title: title ? title.textContent.trim() : '?',
				beforeContent: before.content,
				beforeImage: before.backgroundImage.slice(0, 90),
				beforeWidth: before.width,
				svgs,
			};
		}),
	};
})()
