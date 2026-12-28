import { useCallback, useState } from 'react';

import type { IInvalidDrafts } from './useInvalidDrafts.types';

/**
 * Holds text that is not valid yet (`16` on the way to `16px`). Such text is shown
 * and flagged in its input but must never reach the field, which keeps its last
 * valid value in the meantime.
 */
export function useInvalidDrafts<TKey extends string>(): IInvalidDrafts<TKey> {
    const [drafts, setDrafts] = useState<Partial<Record<TKey, string>>>({});

    const setDraft = useCallback((key: TKey, text: string | undefined): void => {
        setDrafts((current) => {
            const next = { ...current };

            if (text === undefined) {
                delete next[key];
            } else {
                next[key] = text;
            }

            return next;
        });
    }, []);

    return { drafts, setDraft, hasDrafts: Object.keys(drafts).length > 0 };
}
