/** A small space and the part of Contentful's SDK the app talks to, in memory. */
import type { Asset, ContentType, Entry } from '@contentful/app-sdk';

import { createMockFieldSdk, type IMockFieldSdk } from '@custom-apps/shared';

import type { IContentfulSdk } from '../sdk';
import type { TValues, ILink, IOptions, IGetMany } from './mockContentfulSdk.types';

export const link = (id: string, linkType = 'Entry'): ILink => ({ sys: { type: 'Link', linkType, id } });

const contentType = (id: string, name: string, displayField: string, fields: object[]): ContentType =>
    ({ sys: { id }, name, displayField, fields }) as unknown as ContentType;

const symbol = (id: string): object => ({ id, name: id, type: 'Symbol' });
const media = { id: 'image', name: 'image', type: 'Link', linkType: 'Asset' };

export const contentTypes: ContentType[] = [
    contentType('page', 'Page', 'title', [
        symbol('title'),
        { id: 'slug', name: 'Slug', type: 'Symbol' },
        symbol('summary'),
    ]),
    contentType('hero', 'Hero', 'title', [symbol('title'), { id: 'body', name: 'body', type: 'Text' }, media]),
    contentType('button', 'Button', 'label', [symbol('label'), symbol('url')]),
    contentType('picture', 'Picture', 'title', [symbol('title'), media]),
];

const localized = (fields: TValues): TValues =>
    Object.fromEntries(Object.entries(fields).map(([field, value]) => [field, { 'en-US': value }]));

/** `publishedVersion` and `archivedVersion` as `sys` has them: together with `version` they are the status. */
export const entry = (id: string, type: string, fields: TValues, sys: object = {}): Entry =>
    ({
        sys: { id, version: 3, publishedVersion: 2, contentType: { sys: { id: type } }, ...sys },
        fields: localized(fields),
    }) as unknown as Entry;

export const asset = (id: string, mimeType = 'image/png'): Asset =>
    ({
        sys: { id },
        fields: localized({ file: { url: `//images.example.net/${id}`, contentType: mimeType } }),
    }) as unknown as Asset;

export const space = (): { entries: Entry[]; assets: Asset[] } => ({
    entries: [
        entry('home', 'page', { title: 'Home', slug: 'home', summary: 'The front page' }),
        entry('welcome', 'hero', { title: 'Welcome', body: 'Long words', image: link('sea', 'Asset') }, { version: 5 }),
        entry('start', 'button', { label: 'Get started', url: '/start' }, { publishedVersion: undefined }),
        entry('boat', 'picture', { title: 'A boat', image: link('boat', 'Asset') }),
        entry('old', 'button', { label: 'Old offer' }, { archivedVersion: 2 }),
    ],
    assets: [asset('sea'), asset('boat')],
});

export function createMockContentfulSdk(options: IOptions = {}) {
    const locale = options.locale ?? 'en-US';
    const base: IMockFieldSdk = createMockFieldSdk({
        initialValue: options.value,
        isDisabled: options.isDisabled,
        fieldId: 'layout',
        locale,
    });
    const content = space();
    const listValues: TValues = { ...options.listValues };
    let layoutWrites = 0;
    const { setValue, removeValue } = base.field;

    base.field.setValue = (next) => {
        layoutWrites += 1;

        return setValue(next);
    };

    base.field.removeValue = () => {
        layoutWrites += 1;

        return removeValue();
    };

    // Like the SDK, the list field holds a new value at once, whether or not the write gets through
    const list = {
        type: 'Array',
        items: {
            type: 'Link',
            linkType: 'Entry',
            validations: options.accepts ? [{ linkContentType: options.accepts }] : [],
        },
        locales: options.listLocales ?? ['en-US'],
        getValue: (name: string) => listValues[name],
        setValue: vi.fn(async (next: unknown, name: string) => {
            listValues[name] = next;
        }),
        removeValue: vi.fn(async (name: string) => {
            delete listValues[name];
        }),
    };
    const fields = {
        layout: {
            type: 'Object',
            locales: options.layoutLocales ?? ['en-US'],
            getValue: (name: string) => (name === locale ? base.field.getValue() : options.otherLayouts?.[name]),
        },
        ...(options.list !== 'missing' && {
            layoutEntries: options.list === 'text' ? { type: 'Symbol', locales: ['en-US'] } : list,
        }),
    };

    const getMany = <T extends { sys: { id: string } }>(all: () => T[]) =>
        vi.fn(async ({ query }: IGetMany) => {
            const ids = query['sys.id[in]']?.toString().split(',');

            return { items: structuredClone(all().filter((item) => !ids || ids.includes(item.sys.id))) };
        });
    const cma = {
        entry: { getMany: getMany(() => content.entries) },
        asset: { getMany: getMany(() => content.assets) },
        contentType: { getMany: getMany(() => contentTypes) },
    };
    const dialogs = {
        selectMultipleEntries: vi.fn(async (): Promise<unknown> => null),
        openCurrentApp: vi.fn(async (_options?: { parameters?: unknown }): Promise<unknown> => undefined),
    };
    const navigator = { openEntry: vi.fn(async (): Promise<unknown> => ({ navigated: true })) };

    const sdk = Object.assign(base, {
        entry: { fields },
        cma,
        dialogs,
        navigator,
        locales: { default: 'en-US' },
    }) as unknown as IMockFieldSdk & IContentfulSdk;

    return {
        sdk,
        content,
        cma,
        dialogs,
        navigator,
        list,
        listValue: (name = 'en-US') => listValues[name],
        listWrites: () => list.setValue.mock.calls.length + list.removeValue.mock.calls.length,
        layoutWrites: () => layoutWrites,
    };
}
