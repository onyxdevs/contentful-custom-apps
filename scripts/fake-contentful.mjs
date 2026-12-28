/**
 * A stand-in for Contentful's web app, for trying the built Page Layout app without a space. It puts
 * the app in an iframe, speaks the App SDK's message protocol to it, and answers its picker, its
 * slide-in and its Content Management API calls from five made-up entries, kept in memory.
 *
 *   yarn workspace @custom-apps/page-layout build
 *   node scripts/fake-contentful.mjs          # prints the address to open; PORT picks one
 *
 * Add `?layout=sample` (or `gone`, with an entry that does not exist), `?list=missing`, or `?slow`
 * (the API takes two seconds) to the address.
 */
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'apps', 'page-layout', 'dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };

/** The host page's script: everything Contentful would do, run in the browser. */
function host() {
    const LOCALE = 'en-US';
    const query = new URLSearchParams(window.location.search);
    const frame = document.querySelector('iframe');

    const picture = (sky, land) =>
        `data:image/svg+xml,${encodeURIComponent(
            `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">` +
                `<rect width="800" height="500" fill="${sky}"/><circle cx="600" cy="130" r="60" fill="#fff" opacity=".85"/>` +
                `<path d="M0 380 220 210 420 370 560 280 800 430V500H0Z" fill="${land}"/></svg>`,
        )}`;
    const link = (id, linkType) => ({ sys: { type: 'Link', linkType, id } });
    const localized = (fields) =>
        Object.fromEntries(Object.entries(fields).map(([name, value]) => [name, { [LOCALE]: value }]));
    const entry = (id, type, sys, fields) => ({
        sys: { id, type: 'Entry', contentType: link(type, 'ContentType'), ...sys },
        fields: localized(fields),
    });
    const asset = (id, sky, land) => ({
        sys: { id, type: 'Asset' },
        fields: localized({ title: id, file: { url: picture(sky, land), contentType: 'image/svg+xml' } }),
    });
    const symbol = (id, name) => ({ id, name, type: 'Symbol' });
    const image = { id: 'image', name: 'Image', type: 'Link', linkType: 'Asset' };
    const contentType = (id, name, displayField, fields) => ({
        sys: { id, type: 'ContentType' },
        name,
        displayField,
        fields,
    });

    const contentTypes = [
        contentType('page', 'Page', 'title', [symbol('title', 'Title'), symbol('slug', 'Slug')]),
        contentType('textBlock', 'Text block', 'title', [
            symbol('title', 'Title'),
            { id: 'body', name: 'Body', type: 'Text' },
            image,
        ]),
        contentType('button', 'Button', 'label', [symbol('label', 'Label'), symbol('url', 'Address')]),
        contentType('picture', 'Picture', 'title', [symbol('title', 'Title'), image]),
    ];
    const published = { version: 3, publishedVersion: 2 };
    const entries = [
        entry('about', 'page', published, { title: 'About us', slug: 'about' }),
        entry(
            'welcome',
            'textBlock',
            { version: 6, publishedVersion: 2 },
            {
                title: 'Write once, place anywhere',
                body: 'One text entry with its title, words and picture.',
                image: link('hills', 'Asset'),
            },
        ),
        entry('start', 'button', { version: 1 }, { label: 'Get started', url: '/start' }),
        entry('sea', 'picture', published, { title: 'The sea', image: link('sea', 'Asset') }),
        entry('hills', 'picture', { version: 1 }, { title: 'The hills', image: link('hills', 'Asset') }),
    ];
    const assets = [asset('sea', '#9cc7e8', '#3f739b'), asset('hills', '#f3c98b', '#5aa57a')];

    const sample = {
        grid: { xs: { columns: [1] }, md: { columns: [3, 2] } },
        items: [
            { entry: 'welcome', at: { md: { column: [1, 2], row: [1, 2] } } },
            { entry: 'sea', at: { md: { column: [2, 3], row: [1, 2] } } },
            { entry: 'start', at: { md: { column: [1, 2], row: [2, 3] } } },
        ],
    };
    const gone = { ...sample, items: [...sample.items, { entry: 'deleted-long-ago' }] };

    const values = { title: { [LOCALE]: 'Home' }, layout: {}, layoutEntries: {} };
    const start = { sample, gone }[query.get('layout')];

    if (start) values.layout[LOCALE] = start;

    const fields = [
        { id: 'title', name: 'Title', type: 'Symbol' },
        { id: 'layout', name: 'Layout', type: 'Object' },
        query.get('list') !== 'missing' && {
            id: 'layoutEntries',
            name: 'Layout entries',
            type: 'Array',
            items: { type: 'Link', linkType: 'Entry', validations: [] },
        },
    ]
        .filter(Boolean)
        .map((field) => ({ required: false, validations: [], ...field }));

    /** What a test can read and set. `hold` keeps the API from answering until it is cleared. */
    const fake = (window.fake = { values, writes: [], calls: [], hold: false });

    const show = () => {
        document.querySelector('#layout').textContent = JSON.stringify(values.layout[LOCALE]) ?? 'empty';
        document.querySelector('#layoutEntries').textContent = values.layoutEntries[LOCALE]
            ? JSON.stringify(values.layoutEntries[LOCALE].map(({ sys }) => sys.id))
            : 'empty';
        document.querySelector('#writes').textContent = String(fake.writes.length);
    };
    const send = (message) => frame.contentWindow.postMessage(message, '*');

    const connect = () => ({
        id: 'fake',
        location: 'entry-field',
        parameters: { installation: {}, instance: {} },
        locales: {
            default: LOCALE,
            available: [LOCALE],
            names: { [LOCALE]: 'English' },
            fallbacks: {},
            optional: { [LOCALE]: false },
            direction: { [LOCALE]: 'ltr' },
        },
        user: { sys: { id: 'user' }, spaceMembership: { sys: { id: 'member' }, roles: [] } },
        initialContentTypes: contentTypes,
        ids: {
            space: 'space',
            environment: 'master',
            organization: 'organization',
            user: 'user',
            app: 'app',
            entry: 'home',
            contentType: 'landingPage',
            field: 'layout',
        },
        contentType: { sys: { id: 'landingPage' }, name: 'Landing page', displayField: 'title', fields },
        entry: { sys: { id: 'home', type: 'Entry', version: 1 } },
        fieldInfo: fields.map((field) => ({
            ...field,
            locales: [LOCALE],
            values: values[field.id],
            isDisabled: { [LOCALE]: false },
            schemaErrors: { [LOCALE]: [] },
        })),
        field: { ...fields[1], locale: LOCALE, value: values.layout[LOCALE], isDisabled: false, schemaErrors: [] },
        editorInterface: { controls: [] },
        editor: { localeSettings: { mode: 'single', focused: LOCALE }, showHiddenFields: false },
        hostnames: {},
    });

    const change = (field, locale, value) => {
        // The names come in a message from the app's frame: only a field and a language the fake has are written
        if (!Object.hasOwn(values, field) || locale !== LOCALE) {
            throw new Error(`The fake has no field ${field} in ${locale}`);
        }

        fake.writes.push({ field, value });

        if (value === undefined) delete values[field][locale];
        else values[field][locale] = value;

        send({ method: 'valueChanged', params: [field, locale, value] });
        show();
    };

    const api = async ({ entityType, action, params }) => {
        const all = { Entry: entries, Asset: assets, ContentType: contentTypes }[entityType];

        if (action !== 'getMany' || !all) throw new Error(`The fake has no ${entityType}.${action}`);

        const ids = params.query?.['sys.id[in]']?.split(',');

        fake.calls.push({ entityType, ids });

        if (query.has('slow')) await new Promise((resolve) => setTimeout(resolve, 2000));

        while (fake.hold) await new Promise((resolve) => setTimeout(resolve, 100));

        const items = all.filter((item) => !ids || ids.includes(item.sys.id));

        return { sys: { type: 'Array' }, total: items.length, skip: 0, limit: items.length, items };
    };

    const dialog = (html) => {
        const element = document.createElement('dialog');

        element.innerHTML = html;
        document.body.append(element);
        element.showModal();

        return element;
    };

    const titleOf = ({ sys, fields: held }) =>
        held[contentTypes.find((type) => type.sys.id === sys.contentType.sys.id).displayField][LOCALE];

    const pick = ({ contentTypes: accepted }) =>
        new Promise((resolve) => {
            const offered = entries.filter((item) => !accepted || accepted.includes(item.sys.contentType.sys.id));
            const element = dialog(
                `<h2>Insert existing entries</h2>${offered
                    .map((item) => `<label><input type="checkbox" value="${item.sys.id}"> ${titleOf(item)}</label><br>`)
                    .join('')}<p><button value="insert">Insert</button> <button value="cancel">Cancel</button></p>`,
            );

            element.addEventListener('click', ({ target }) => {
                if (target.tagName !== 'BUTTON') return;

                const chosen = [...element.querySelectorAll('input:checked')].map((box) =>
                    offered.find((item) => item.sys.id === box.value),
                );

                element.remove();
                resolve(target.value === 'insert' ? chosen : null);
            });
        });

    const slideIn = ({ id }) =>
        new Promise((resolve) => {
            const opened = entries.find((item) => item.sys.id === id);
            const { displayField } = contentTypes.find((type) => type.sys.id === opened.sys.contentType.sys.id);
            const element = dialog(`<h2>Entry editor</h2><label>Title <input></label><p><button>Close</button></p>`);
            const input = element.querySelector('input');

            input.value = titleOf(opened);
            element.querySelector('button').addEventListener('click', () => {
                if (input.value !== titleOf(opened)) {
                    opened.fields[displayField][LOCALE] = input.value;
                    opened.sys.version += 1;
                }

                element.remove();
                resolve({ navigated: true });
            });
        });

    const methods = {
        setValue: (field, locale, value) => {
            change(field, locale, value);

            return value;
        },
        removeValue: (field, locale) => {
            change(field, locale, undefined);

            return null;
        },
        openDialog: (_type, options) => pick(options),
        navigateToContentEntity: slideIn,
        CMAAdapterCall: api,
    };

    window.addEventListener('message', async ({ source, data }) => {
        if (source !== frame.contentWindow) return;

        const { id, method, params } = data;

        if (method === 'init') return send({ method: 'connect', params: [connect(), []] });
        if (method === 'setHeight') return void (frame.style.height = `${params[0]}px`);
        if (!methods[method]) return undefined;

        try {
            send({ id, result: await methods[method](...params) });
        } catch (error) {
            console.error(error);
            send({ id, error: { message: error.message } });
        }

        return undefined;
    });

    show();
    frame.src = 'app/index.html';
}

const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Fake Contentful: Page Layout</title>
<style>
    body { margin: 0; padding: 16px 24px; font: 14px system-ui, sans-serif; color: #111b2b; }
    iframe { display: block; width: 100%; height: 400px; border: 0; }
    pre { white-space: pre-wrap; word-break: break-all; padding: 8px; background: #f7f9fa; }
    dialog { border: 1px solid #cfd9e0; border-radius: 6px; min-width: 22rem; }
</style>
</head>
<body>
<iframe title="Page Layout"></iframe>
<h4>layout</h4><pre id="layout"></pre>
<h4>layoutEntries</h4><pre id="layoutEntries"></pre>
<p>Writes to the fields since opening: <span id="writes"></span></p>
<script>(${host})();</script>
</body>
</html>`;

const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');

    if (pathname === '/') {
        response.writeHead(200, { 'content-type': TYPES['.html'] }).end(PAGE);

        return;
    }

    try {
        // `normalize` on the absolute path resolves every `..` before it can leave the build
        const file = join(DIST, normalize(pathname.replace(/^\/app\//, '/')));

        const body = await readFile(file);

        response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch {
        response.writeHead(404).end('Not found. Build the app first.');
    }
});

server.listen(Number(process.env.PORT ?? 0), '127.0.0.1', () => {
    console.log(`Fake Contentful: http://127.0.0.1:${server.address().port}/`);
});
