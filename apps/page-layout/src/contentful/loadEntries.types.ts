import type { ContentType } from '@contentful/app-sdk';

/** The field's locale first, then the space's default one: a field that is not localized has only that. */
export type TLocales = readonly [field: string, fallback: string];

export type TContentField = ContentType['fields'][number];
