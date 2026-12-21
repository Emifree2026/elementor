/*
 * Report every phone-ish icon on the page and the colour it paints in.
 *
 *   node probe.js <url> <width> <height> <expression-file>
 */
(() => {
	const hits = [];
	const looks = (el) => {
		const hay = [
			el.id || '',
			el.className && el.className.toString ? el.className.toString() : '',
			el.getAttribute && (el.getAttribute('src') || ''),
			el.getAttribute && (el.getAttribute('data-e-settings') || ''),
		].join(' ');
		return /phone|tel|llama|contact/i.test(hay);
	};
	for (const el of document.querySelectorAll('svg, img, a, span, button, div')) {
		if (!looks(el)) continue;
		const cs = getComputedStyle(el);
		hits.push({
			tag: el.tagName,
			cls: (el.className && el.className.toString ? el.className.toString() : '').slice(0, 60),
			src: (el.getAttribute && el.getAttribute('src')) ? el.getAttribute('src').split('/').pop() : null,
			color: cs.color,
			fill: cs.fill,
			stroke: cs.stroke,
			bg: cs.backgroundColor,
		});
	}
	// Deduplicate by class+src.
	const seen = new Set();
	return hits.filter((h) => {
		const key = h.cls + '|' + h.src;
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	}).slice(0, 25);
})()
