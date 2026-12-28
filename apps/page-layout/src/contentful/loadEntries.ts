/** Reads the facts of entries through the Content Management API, in as few calls as it allows. */
import type { Asset, ContentType, Entry } from '@contentful/app-sdk';

import type { IEntrySummary } from '../entries.types';
import type { TLocales, TContentField } from './loadEntries.types';
import type { IContentfulSdk } from './sdk';

/** Ids in one `in` query. */
const CHUNK = 100;

/** A picture tile is at most about this wide, on a sharp screen; a thumbnail is a small square. */
const PICTURE_PARAMS = 'w=1000';
const THUMBNAIL_PARAMS = 'w=160&h=160&fit=thumb';

const inLocale = <T>(entity: Entry | Asset, field: string, locales: TLocales): T | undefined => {
    const values = (entity.fields as Record<string, Record<string, T> | undefined> | undefined)?.[field];

    return locales.map((locale) => values?.[locale]).find((value) => value !== undefined);
};

const textOf = (entry: Entry, field: string, locales: TLocales): string | undefined =>
    locales
        .map((locale) => (entry.fields as Record<string, Record<string, unknown>> | undefined)?.[field]?.[locale])
        .find((value): value is string => typeof value === 'string' && value.trim() !== '')
        ?.trim();

const statusOf = ({ sys }: Entry): IEntrySummary['status'] => {
    if (sys.archivedVersion) return 'archived';
    if (!sys.publishedVersion) return 'draft';

    // Publishing itself raises the version by one
    return sys.version > sys.publishedVersion + 1 ? 'changed' : 'published';
};

const isMedia = (field: TContentField): boolean => field.linkType === 'Asset' || field.items?.linkType === 'Asset';

const isLongText = (field: TContentField): boolean => field.type === 'Text' || field.type === 'RichText';

/** The asset in an entry's first media field. */
const imageIdOf = (entry: Entry, type: ContentType | undefined, locales: TLocales): string | undefined => {
    const field = type?.fields.find(isMedia);
    const value = field && inLocale<{ sys: { id: string } } | { sys: { id: string } }[]>(entry, field.id, locales);

    return (Array.isArray(value) ? value[0] : value)?.sys.id;
};

/** The address of an asset's file if it is an image. */
const imageUrl = (asset: Asset | undefined, locales: TLocales): string | undefined => {
    const file = asset && inLocale<{ url?: string; contentType?: string }>(asset, 'file', locales);

    return file?.contentType?.startsWith('image/') ? file.url : undefined;
};

/** Contentful's own file addresses have no scheme, and its Images API resizes what they point at. */
const resized = (url: string, params: string): string => (url.startsWith('//') ? `https:${url}?${params}` : url);

const summarize = (
    entry: Entry,
    type: ContentType | undefined,
    image: string | undefined,
    locales: TLocales,
): IEntrySummary => {
    const title = (type?.displayField && textOf(entry, type.displayField, locales)) || 'Untitled';
    const facts = { id: entry.sys.id, title, contentType: type?.name ?? '', status: statusOf(entry) };

    if (image && !type?.fields.some(isLongText)) {
        return {
            ...facts,
            kind: 'picture',
            background: `center / cover url(${JSON.stringify(resized(image, PICTURE_PARAMS))})`,
        };
    }

    const description = type?.fields.find(
        (field) =>
            (field.type === 'Symbol' || field.type === 'Text') &&
            field.id !== type.displayField &&
            !/\bslug\b/i.test(field.name),
    );

    return {
        ...facts,
        kind: 'text',
        description: description && textOf(entry, description.id, locales),
        thumbnail: image && resized(image, THUMBNAIL_PARAMS),
    };
};

/** Every entity with one of `ids` that exists and that this user may read. */
const byIds = async <T>(
    getMany: (options: { query: Record<string, string | number> }) => Promise<{ items: T[] }>,
    ids: readonly string[],
): Promise<T[]> => {
    const chunks = Array.from({ length: Math.ceil(ids.length / CHUNK) }, (_, n) =>
        ids.slice(n * CHUNK, (n + 1) * CHUNK),
    );
    const found = await Promise.all(
        chunks.map((chunk) => getMany({ query: { 'sys.id[in]': chunk.join(','), limit: CHUNK } })),
    );

    return found.flatMap(({ items }) => items);
};

const unique = (ids: readonly (string | undefined)[]): string[] => [...new Set(ids.filter((id) => id !== undefined))];

/** Returns a reader of entry facts that asks for the space's content types only once. */
export function entryLoader(cma: IContentfulSdk['cma'], locales: TLocales) {
    const types = new Map<string, ContentType>();

    return async (ids: readonly string[]): Promise<Map<string, IEntrySummary>> => {
        const entries = await byIds<Entry>((options) => cma.entry.getMany(options), ids);

        // Also read again for a type made while the editor was open
        if (entries.some((entry) => !types.has(entry.sys.contentType.sys.id))) {
            const { items } = await cma.contentType.getMany({ query: { limit: 1000 } });

            items.forEach((type) => types.set(type.sys.id, type));
        }

        const typeOf = (entry: Entry): ContentType | undefined => types.get(entry.sys.contentType.sys.id);
        const imageIds = unique(entries.map((entry) => imageIdOf(entry, typeOf(entry), locales)));
        // Without its image an entry is still shown
        const assets = await byIds<Asset>((options) => cma.asset.getMany(options), imageIds).catch(() => []);
        const images = new Map(assets.map((asset) => [asset.sys.id, imageUrl(asset, locales)]));

        return new Map(
            entries.map((entry) => {
                const image = images.get(imageIdOf(entry, typeOf(entry), locales) ?? '');

                return [entry.sys.id, summarize(entry, typeOf(entry), image, locales)];
            }),
        );
    };
}
