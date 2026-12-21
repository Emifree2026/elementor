/*
 * Report the contact form's success and error message copy.
 *
 *   node probe.js <url> <width> <height> <expression-file>
 */
(() => {
	const success = document.querySelector('.e-form-success-message');
	const error = document.querySelector('.e-form-error-message');
	const labels = [...document.querySelectorAll('.e-form-label')].map((l) => l.textContent.trim());
	const inputs = [...document.querySelectorAll('input, textarea')].map((i) => i.getAttribute('placeholder'));
	const submit = document.querySelector('.e-form-submit-button');
	return {
		url: location.pathname,
		success: success ? success.textContent.trim() : null,
		error: error ? error.textContent.trim() : null,
		labels,
		placeholders: inputs,
		submit: submit ? submit.textContent.trim() : null,
	};
})()
