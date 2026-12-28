/**
 * Where the editor learns about entries: the samples below in the playground,
 * the space's own entries inside Contentful (`contentful/`).
 */
import type { IEntrySummary, TFoundEntry, IEntrySource } from './entries.types';

export const entryName = (entry: TFoundEntry): string =>
    entry === 'loading' ? 'Loading entry' : (entry?.title ?? 'Unknown entry');

const picture = (id: string, title: string, from: string, to: string): IEntrySummary => ({
    id,
    title,
    kind: 'picture',
    contentType: 'Picture',
    status: 'published',
    background: `linear-gradient(150deg, ${from}, ${to})`,
});

const text = (
    id: string,
    title: string,
    description: string,
    status: IEntrySummary['status'] = 'published',
): IEntrySummary => ({ id, title, kind: 'text', contentType: 'Text block', status, description });

const samples: readonly IEntrySummary[] = [
    picture('image-hero', 'Hero picture', '#9cc7e8', '#5d8fb8'),
    picture('image-back', 'Backdrop', '#c8b6ea', '#6b57a8'),
    picture('image-1', 'Blue picture', '#9cc7e8', '#5d8fb8'),
    picture('image-2', 'Orange picture', '#f3c98b', '#d98f4e'),
    picture('image-3', 'Green picture', '#a9d8b8', '#5aa57a'),
    text('text-hero', 'Write once, place anywhere', 'One text entry with its title, words and button.'),
    text('text-1', 'Fast', 'Short text'),
    text('text-2', 'Clear', 'Short text', 'changed'),
    text('text-3', 'Yours', 'Short text', 'draft'),
];

export const sampleEntries: IEntrySource = {
    find: (id) => samples.find((entry) => entry.id === id),
    list: samples,
};
