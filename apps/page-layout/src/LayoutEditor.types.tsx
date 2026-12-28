import type { IEntrySource } from './entries.types';

export interface ILayoutEditorProps {
    entries?: IEntrySource;
    /** Shows the editor large: «Full screen» is offered when this is given. */
    onFullScreen?: () => void;
}
