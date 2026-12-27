import type { IFieldSdk } from './types';

export interface IMockFieldSdk extends IFieldSdk {
    /** Simulates a change made outside the app (another user, another tab). */
    emitExternalValue: (value: unknown) => void;
    setDisabled: (isDisabled: boolean) => void;
}

interface IMockFieldSdkOptions {
    initialValue?: unknown;
    isDisabled?: boolean;
    fieldId?: string;
    locale?: string;
}

/**
 * An in-memory stand-in for Contentful's field SDK, used by the local playground
 * and by the tests. Like the real SDK, writes resolve asynchronously, values are
 * JSON round-tripped (so `undefined` properties disappear) and every write is
 * echoed to `onValueChanged` listeners.
 */
export function createMockFieldSdk(options: IMockFieldSdkOptions = {}): IMockFieldSdk {
    let value: unknown = options.initialValue;
    let isDisabled = options.isDisabled ?? false;
    const valueListeners = new Set<(value: unknown) => void>();
    const disabledListeners = new Set<(isDisabled: boolean) => void>();

    const store = (next: unknown): void => {
        value = next === undefined ? undefined : JSON.parse(JSON.stringify(next));
        valueListeners.forEach((listener) => listener(value));
    };

    return {
        field: {
            id: options.fieldId ?? 'playground',
            locale: options.locale ?? 'en-US',
            getValue: () => value,
            setValue: async (next) => {
                await Promise.resolve();
                store(next);

                return value as never;
            },
            removeValue: async () => {
                await Promise.resolve();
                store(undefined);
            },
            onValueChanged: (listener) => {
                valueListeners.add(listener);

                return () => valueListeners.delete(listener);
            },
            getIsDisabled: () => isDisabled,
            onIsDisabledChanged: (listener) => {
                disabledListeners.add(listener);

                return () => disabledListeners.delete(listener);
            },
        },
        window: {
            startAutoResizer: () => undefined,
            stopAutoResizer: () => undefined,
        },
        emitExternalValue: store,
        setDisabled: (next) => {
            isDisabled = next;
            disabledListeners.forEach((listener) => listener(next));
        },
    };
}
