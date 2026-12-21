/*
 * Report the contact cards' icon glyphs — the SVG each card renders.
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
			const svg = card.querySelector('svg');
			const title = card.querySelector('h3, .e-heading-base');
			return {
				title: title ? title.textContent.trim() : '?',
				svgClass: svg ? svg.className : null,
				paths: svg ? [...svg.querySelectorAll('path,circle,rect')].map((p) => p.getAttribute('d') || p.tagName) : [],
			};
		}),
	};
})()
