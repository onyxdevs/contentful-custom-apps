import type { IAlignment } from '@custom-apps/types';

export type TOptions = {
    readonly [TKey in keyof IAlignment]-?: readonly { value: NonNullable<IAlignment[TKey]>; label: string }[];
};
