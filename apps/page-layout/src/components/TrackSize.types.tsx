import type { TGridTrack } from '@custom-apps/types';

import type { TAxis } from '../layout/edits.types';

export interface ITrackSizeProps {
    axis: TAxis;
    /** Counted from 0. */
    index: number;
    track: TGridTrack;
    /** Where the middle of the track is along its edge of the grid, in pixels. */
    middle: number;
    isDisabled: boolean;
    onChange: (track: TGridTrack) => void;
}
