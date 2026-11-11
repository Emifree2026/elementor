#!/usr/bin/env node
'use strict';
/*
 * Check the client half of the ?quote= source-product attribution of the
 * Elementor Pro atomic form.
 *
 *   node scripts/probe-atomic-quote-js.mjs
 *
 * No HTTP, no browser: the theme's assets/js/sections/atomic-form.js is
 * executed against a stub DOM (the parts of it the script touches), with
 * the same window.emifreeAtomicForm object the server localizes. That
 * proves the prefill, the hidden field and the language switch without
 * touching the site.
 *
 * Checks:
 *   1. EN page, ?quote=mechanical -> hidden emifree_quote field + the
 *      English starter sentence in the textarea
 *   2. DE page, ?quote=mechanical -> the German starter sentence
 *   3. ?quote=laser (unknown slug) -> nothing
 *   4. no ?quote -> nothing
 *   5. the visitor already typed something -> the text stays, the hidden
 *      field is still added (the slug travels even when the text is gone)
 *   6. the German form is ours too (card 1.2) -> timestamp, timing guard
 *      and the German prefill
 *   7. a form that is not ours -> untouched
 *   8. the localization carries no prefix list -> the hard-coded fallback
 *      still knows the German form
 *   9. the antispam timestamp field is still injected
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const THEME = 'C:/Users/vpedr/Local Sites/landingwptest/app/public/wp-content/themes/emifree-landing';
const SCRIPT = path.join(THEME, 'assets/js/sections/atomic-form.js');

const MESSAGES = {
    mechanical: {
        en: { label: 'Mechanical Filtration', message: 'I would like a quote for Mechanical Filtration.' },
        de: { label: 'Mechanische Filtration', message: 'Ich möchte ein Angebot für Mechanische Filtration anfordern.' },
    },
    electrostatic: {
        en: { label: 'Electrostatic Filtration', message: 'I would like a quote for Electrostatic Filtration.' },
        de: { label: 'Elektrostatische Filtration', message: 'Ich möchte ein Angebot für Elektrostatische Filtration anfordern.' },
    },
    dust: {
        en: { label: 'Dust Filtration', message: 'I would like a quote for Dust Filtration.' },
        de: { label: 'Staubfiltration', message: 'Ich möchte ein Angebot für Staubfiltration anfordern.' },
    },
};

/* The form-name prefixes of "our" forms, as the server sends them:
   emifreeAtomicForm.namePrefixes is emifree_atomic_form_name_prefixes()
   in inc/atomic-form.php. scripts/probe-atomic-form-spam.php proves the
   server side of the very same list. */
const NAME_PREFIXES = ['Emifree Contact', 'Emifree Kontakt'];

/* ----- a very small DOM ---------------------------------------------------- */

class El {
    constructor(tag, attrs) {
        attrs = attrs || {};
        this.tagName = tag.toUpperCase();
        this.attributes = Object.assign({}, attrs);
        this.dataset = {};
        this.children = [];
        this.listeners = {};
        this.value = attrs.value || '';
    }

    /* The DOM reflects .name / .type / .value into the attributes — the
       script sets field.name = 'emifree_quote', so the stub has to see it. */
    get type() {
        return this.attributes.type || '';
    }

    set type(value) {
        this.attributes.type = value;
    }

    get name() {
        return this.attributes.name || '';
    }

    set name(value) {
        this.attributes.name = value;
    }

    setAttribute(key, value) {
        this.attributes[key] = value;
        if (key.indexOf('data-') === 0) {
            const camel = key.slice(5).replace(/-([a-z])/g, (m, c) => c.toUpperCase());
            this.dataset[camel] = value;
        }
    }

    getAttribute(key) {
        return Object.prototype.hasOwnProperty.call(this.attributes, key) ? this.attributes[key] : null;
    }

    appendChild(child) {
        this.children.push(child);
        return child;
    }

    addEventListener(type, fn) {
        (this.listeners[type] = this.listeners[type] || []).push(fn);
    }

    removeEventListener(type, fn) {
        const list = this.listeners[type] || [];
        const i = list.indexOf(fn);
        if (i >= 0) {
            list.splice(i, 1);
        }
    }

    descendants() {
        const out = [];
        this.children.forEach((child) => {
            out.push(child);
            out.push.apply(out, child.descendants());
        });
        return out;
    }

    matches(selector) {
        const m = /^([a-z0-9-]+)(?:\[([a-z0-9_-]+)="([^"]*)"\])?$/i.exec(selector);
        if (!m) {
            return false;
        }
        if (m[1].toUpperCase() !== this.tagName) {
            return false;
        }
        if (!m[2]) {
            return true;
        }
        return this.getAttribute(m[2]) === m[3];
    }

    querySelector(selector) {
        return this.descendants().find((el) => el.matches(selector)) || null;
    }

    querySelectorAll(selector) {
        return this.descendants().filter((el) => el.matches(selector));
    }
}

/**
 * Build a page: one atomic form with the four fields of the live document.
 */
function buildPage(options) {
    options = options || {};
    const form = new El('form', {
        'data-element_type': 'e-form',
        'data-form-name': options.formName || 'Emifree Contact (EN)',
    });

    const field = (cssid, tag, value) => {
        const input = new El(tag, { name: cssid, value: value || '' });
        input.setAttribute('data-interaction-id', cssid === 'message' ? '3853e948' : cssid + '-id');
        return input;
    };

    form.appendChild(field('name', 'input'));
    form.appendChild(field('email', 'input'));
    form.appendChild(field('company', 'input'));
    form.appendChild(field('message', 'textarea', options.message));

    const document = {
        readyState: 'complete',
        createElement: (tag) => new El(tag, {}),
        addEventListener: () => {},
        querySelector: (sel) => form.querySelector(sel),
        querySelectorAll: (sel) => {
            const all = [form].concat(form.descendants());
            return all.filter((el) => el.matches(sel));
        },
    };

    const config = {
        minSeconds: '3',
        prefillMessages: MESSAGES,
        lang: options.lang || 'en',
    };
    // The server hands the prefix list over — unless the case asks for the
    // fallback path (the localization without a prefix list).
    if (options.withPrefixes !== false) {
        config.namePrefixes = NAME_PREFIXES;
    }

    const window = {
        location: { href: options.href || 'http://localhost/en/' },
        emifreeAtomicForm: config,
    };

    return { document, window, form };
}

/**
 * Run the theme script against a stub page and report what it did.
 */
function run(options) {
    const page = buildPage(options);
    const code = fs.readFileSync(SCRIPT, 'utf8');
    const sandbox = {
        window: page.window,
        document: page.document,
        URL: URL,
        Date: Date,
        Math: Math,
        String: String,
        parseInt: parseInt,
        setTimeout: setTimeout,
        Event: class {},
    };
    sandbox.window.document = page.document;
    vm.runInNewContext(code, sandbox, { filename: SCRIPT });

    const quoteField = page.form.querySelector('input[data-interaction-id="emifree_quote"]');
    const tsField = page.form.querySelector('input[data-interaction-id="emifree_ts"]');
    const textarea = page.form.querySelector('textarea[name="message"]');

    return {
        quoteValue: quoteField ? quoteField.value : null,
        quoteName: quoteField ? quoteField.getAttribute('name') : null,
        quoteInteractionId: quoteField ? quoteField.getAttribute('data-interaction-id') : null,
        quoteFieldPresent: !!quoteField,
        tsFieldPresent: !!tsField,
        timingGuard: page.form.dataset.emifreeTimingGuard === '1',
        message: textarea ? textarea.value : null,
    };
}

/* ----- the checks ---------------------------------------------------------- */

let failed = 0;

function check(label, actual, expected) {
    const ok = JSON.stringify(actual) === JSON.stringify(expected);
    if (!ok) {
        failed++;
    }
    console.log(`  [${ok ? 'ok' : 'FAIL'}] ${label}`);
    console.log(`         expected: ${JSON.stringify(expected)}`);
    console.log(`         actual  : ${JSON.stringify(actual)}`);
}

console.log('1. EN page, ?quote=mechanical');
let r = run({ href: 'http://localhost/en/?quote=mechanical#contact', lang: 'en' });
check('hidden field present', r.quoteFieldPresent, true);
check('hidden field name', r.quoteName, 'emifree_quote');
check('hidden field data-interaction-id', r.quoteInteractionId, 'emifree_quote');
check('hidden field value', r.quoteValue, 'mechanical');
check('message textarea', r.message, 'I would like a quote for Mechanical Filtration.');
check('timestamp field still injected', r.tsFieldPresent, true);
check('timing guard still installed', r.timingGuard, true);

console.log('\n2. DE page, ?quote=mechanical');
r = run({ href: 'http://localhost/de/?quote=mechanical#contact', lang: 'de' });
check('hidden field value', r.quoteValue, 'mechanical');
check('message textarea', r.message, 'Ich möchte ein Angebot für Mechanische Filtration anfordern.');

console.log('\n3. unknown slug (?quote=laser)');
r = run({ href: 'http://localhost/en/?quote=laser#contact', lang: 'en' });
check('hidden field present', r.quoteFieldPresent, false);
check('message textarea', r.message, '');

console.log('\n4. no ?quote');
r = run({ href: 'http://localhost/en/#contact', lang: 'en' });
check('hidden field present', r.quoteFieldPresent, false);
check('message textarea', r.message, '');

console.log('\n5. the visitor already typed something');
r = run({
    href: 'http://localhost/en/?quote=mechanical#contact',
    lang: 'en',
    message: 'We need a quote for 12 units.',
});
check('message textarea keeps the visitor text', r.message, 'We need a quote for 12 units.');
check('hidden field still added', r.quoteValue, 'mechanical');

console.log('\n6. the German form is ours too (card 1.2)');
r = run({
    href: 'http://localhost/de/?quote=mechanical#contact',
    lang: 'de',
    formName: 'Emifree Kontakt (DE)',
});
check('hidden field present', r.quoteFieldPresent, true);
check('hidden field value', r.quoteValue, 'mechanical');
check('message textarea', r.message, 'Ich möchte ein Angebot für Mechanische Filtration anfordern.');
// The German form gets the timestamp and the timing guard now — that is
// the gap card 1.2 closed ("Emifree Kontakt" was not in the list).
check('timestamp field injected', r.tsFieldPresent, true);
check('timing guard installed', r.timingGuard, true);

console.log('\n7. a form that is not ours (Some Other Form)');
r = run({
    href: 'http://localhost/de/?quote=mechanical#contact',
    lang: 'de',
    formName: 'Some Other Form',
});
check('hidden field present', r.quoteFieldPresent, false);
check('message textarea', r.message, '');
check('timestamp field injected', r.tsFieldPresent, false);
check('timing guard installed', r.timingGuard, false);

console.log('\n8. the localization carries no prefix list — the fallback still knows the German form');
r = run({
    href: 'http://localhost/de/?quote=mechanical#contact',
    lang: 'de',
    formName: 'Emifree Kontakt (DE)',
    withPrefixes: false,
});
check('timestamp field injected', r.tsFieldPresent, true);
check('timing guard installed', r.timingGuard, true);
check('hidden field present', r.quoteFieldPresent, true);

console.log(`\nRESULT: ${failed ? 'FAIL' : 'PASS'} (${failed} problem(s))`);
process.exit(failed ? 1 : 0);
