/** The entries of the space as the editor asks for them: each is loaded on first sight and kept. */
import type { IEntrySummary } from '../entries.types';
import type { IEntryStore } from './entryStore.types';
import { entryLoader } from './loadEntries';
import type { TLocales } from './loadEntries.types';
import type { IContentfulSdk } from './sdk';

export function createEntryStore(cma: IContentfulSdk['cma'], locales: TLocales): IEntryStore {
    const load = entryLoader(cma, locales);
    const facts = new Map<string, IEntrySummary | undefined>();
    /** The latest batch each id was asked for in: an older answer that arrives late is dropped. */
    const asked = new Map<string, number>();
    const queue = new Set<string>();
    const listeners = new Set<() => void>();
    let batches = 0;
    let version = 0;

    const flush = async (): Promise<void> => {
        const ids = [...queue];
        const batch = ++batches;

        queue.clear();
        ids.forEach((id) => asked.set(id, batch));

        const found = await load(ids).catch(() => undefined);

        ids.filter((id) => asked.get(id) === batch).forEach((id) => {
            // A failed read forgets nothing that was already known
            if (found || !facts.has(id)) facts.set(id, found?.get(id));
        });
        version += 1;
        listeners.forEach((listener) => listener());
    };

    // Everything asked for while one screen is drawn goes into one batch
    const reload = (id: string): void => {
        if (queue.size === 0) queueMicrotask(() => void flush());

        queue.add(id);
    };

    return {
        find: (id) => {
            if (facts.has(id)) return facts.get(id);

            if (!asked.has(id)) reload(id);

            return 'loading';
        },
        reload,
        subscribe: (listener) => {
            listeners.add(listener);

            return (): void => void listeners.delete(listener);
        },
        version: () => version,
    };
}
