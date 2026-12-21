/*
 * Report the contact heading's markup: its id, its classes and its inner HTML.
 *
 *   node probe.js <url> <width> <height> <expression-file>
 */
(() => {
	const h2 = document.querySelector('#contact h2');
	const spans = [...document.querySelectorAll('#contact h2 span')].map((s) => ({
		cls: s.className,
		text: s.textContent,
		color: getComputedStyle(s).color,
	}));
	return {
		url: location.pathname,
		h2id: h2 ? h2.id : null,
		h2html: h2 ? h2.innerHTML : null,
		spans,
	};
})()
