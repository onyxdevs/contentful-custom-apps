import type { IFieldSdk } from './types';

export interface IMockFieldSdk extends IFieldSdk {
    /** Simulates a change made outside the app (another user, another tab). */
    emitExternalValue: (value: unknown) => void;
    setDisabled: (isDisabled: boolean) => void;
}

export interface IMockFieldSdkOptions {
    initialValue?: unknown;
    isDisabled?: boolean;
    fieldId?: string;
    locale?: string;
}
