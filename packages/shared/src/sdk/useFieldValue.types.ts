export interface IFieldValue<TValue> {
    /** The stored value, or `undefined` while the field is empty. */
    value: TValue | undefined;
    /** Stores a new value. Passing `undefined` empties the field. */
    setValue: (next: TValue | undefined) => void;
    /** `true` when the user may not edit the field (no permission, or the entry is locked). */
    isDisabled: boolean;
}
