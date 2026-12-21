/*
 * Report the Technology section's AI badge.
 *
 *   node probe.js <url> <width> <height> <expression-file>
 */
(() => {
	const card = document.getElementById('technology-eco-air-card');
	const badge = card ? card.querySelector('.e-paragraph-base, [class*="badge"]') : null;
	const all = card
		? [...card.querySelectorAll('.e-paragraph-base')].map((p) => p.textContent.trim().slice(0, 40))
		: [];
	return { url: location.pathname, badgeText: badge ? badge.textContent.trim() : null, paragraphs: all };
})()
