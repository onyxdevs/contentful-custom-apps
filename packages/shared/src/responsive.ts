import { BREAKPOINTS, type TBreakpoint, type TResponsive } from '@custom-apps/types';

/**
 * Returns a copy of a responsive value with one property set, or removed when
 * `next` is `undefined`. Breakpoints left with no properties are dropped, and
 * `undefined` is returned when nothing is left, so the field can be emptied
 * instead of storing `{}`.
 */
export function setResponsiveProperty<TValue extends object, TKey extends keyof TValue>(
    value: TResponsive<TValue> | undefined,
    breakpoint: TBreakpoint,
    key: TKey,
    next: TValue[TKey] | undefined,
): TResponsive<TValue> | undefined {
    const result: TResponsive<TValue> = {};

    for (const name of BREAKPOINTS) {
        const properties: Partial<TValue> = { ...value?.[name] };

        if (name === breakpoint) {
            if (next === undefined) {
                delete properties[key];
            } else {
                properties[key] = next;
            }
        }

        if (Object.keys(properties).length > 0) {
            result[name] = properties as TValue;
        }
    }

    return Object.keys(result).length > 0 ? result : undefined;
}
