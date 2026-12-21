/*
 * Report the contact form's label widgets and their classes.
 *
 *   node probe.js <url> <width> <height> <expression-file>
 */
(() => {
	const rows = [...document.querySelectorAll('#contact [data-id]')].map((el) => ({
		dataId: el.getAttribute('data-id'),
		tag: el.tagName,
		cls: (el.className || '').toString().split(/\s+/).filter((c) => c.startsWith('e-')).join(' '),
		text: (el.textContent || '').trim().slice(0, 40),
	})).filter((r) => r.tag === 'LABEL' || /label/i.test(r.cls));
	return { url: location.pathname, labels: rows };
})()
