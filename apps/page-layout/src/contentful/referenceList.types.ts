import type { EntryFieldAPI } from '@contentful/app-sdk';

export type TReferenceList = Extract<EntryFieldAPI, { type: 'Array' }>;

export interface IEntryLink {
    sys: { type: 'Link'; linkType: 'Entry'; id: string };
}
