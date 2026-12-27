import { useCallback, useEffect, useRef, useState } from 'react';

import { useFieldSdk } from './FieldSdkProvider';

export interface IFieldValue<TValue> {
    /** The stored value, or `undefined` while the field is empty. */
    value: TValue | undefined;
    /** Stores a new value. Passing `undefined` empties the field. */
    setValue: (next: TValue | undefined) => void;
    /** `true` when the user may not edit the field (no permission, or the entry is locked). */
    isDisabled: boolean;
}

const isSame = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/**
 * Reads and writes the JSON value of the field the app is attached to.
 *
 * The value is mirrored in local state so typing stays responsive: Contentful
 * echoes every write back asynchronously, and applying a stale echo while the
 * user is still typing would rewind the input. Echoes are therefore ignored
 * while a write is in flight; changes made elsewhere (another tab, another
 * user) still come through.
 *
 * Nothing is written until the user changes something, so merely opening an
 * entry never marks it as changed.
 */
export function useFieldValue<TValue>(): IFieldValue<TValue> {
    const { field } = useFieldSdk();
    const [value, setLocalValue] = useState<TValue | undefined>(() => field.getValue() ?? undefined);
    const [isDisabled, setIsDisabled] = useState<boolean>(() => field.getIsDisabled());
    const pendingWrites = useRef(0);

    useEffect(() => {
        const stopValue = field.onValueChanged((incoming: TValue | undefined) => {
            if (pendingWrites.current > 0) return;

            setLocalValue((current) => (isSame(current, incoming) ? current : (incoming ?? undefined)));
        });
        const stopDisabled = field.onIsDisabledChanged(setIsDisabled);

        return (): void => {
            stopValue();
            stopDisabled();
        };
    }, [field]);

    const setValue = useCallback(
        (next: TValue | undefined): void => {
            setLocalValue(next);
            pendingWrites.current += 1;

            const write: Promise<unknown> = next === undefined ? field.removeValue() : field.setValue(next);

            write
                .catch(() => {
                    // The write was rejected (lost permission, network): show what is really stored
                    setLocalValue(field.getValue() ?? undefined);
                })
                .finally(() => {
                    pendingWrites.current -= 1;
                });
        },
        [field],
    );

    return { value, setValue, isDisabled };
}
