import type { RenderResult } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

import type { IMockFieldSdk } from '../sdk/createMockFieldSdk.types';

export interface IRenderEditorResult extends RenderResult {
    sdk: IMockFieldSdk;
    user: UserEvent;
    /** Number of writes (set or remove) the editor has made to the field. */
    writeCount: () => number;
}
