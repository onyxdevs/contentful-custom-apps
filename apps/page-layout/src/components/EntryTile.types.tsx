import type { TFoundEntry } from '../entries.types';

export interface IEntryTileProps {
    id: string;
    entry: TFoundEntry;
    /** Absent when the entry cannot be opened: the source cannot edit, or does not know it. */
    onEdit?: () => void;
    /** Absent when the field may not be changed. */
    onRemove?: () => void;
}
