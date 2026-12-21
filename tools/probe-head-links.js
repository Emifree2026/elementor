/*
 * Report the page's head: title, description, canonical and hreflangs.
 *
 *   node probe.js <url> <width> <height> <expression-file>
 */
(() => {
	const links = [...document.querySelectorAll('link[rel="alternate"], link[rel="canonical"]')].map((l) => ({
		rel: l.getAttribute('rel'),
		hreflang: l.getAttribute('hreflang'),
		href: l.getAttribute('href'),
	}));
	return {
		url: location.pathname,
		title: document.title,
		description: (document.querySelector('meta[name="description"]') || {}).content,
		ogLocale: (document.querySelector('meta[property="og:locale"]') || {}).content,
		links,
	};
})()
