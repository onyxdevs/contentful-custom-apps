import { render, screen, type RenderResult } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { ReactElement } from 'react';

import { createMockFieldSdk, type IMockFieldSdk } from '../sdk/createMockFieldSdk';
import { FieldSdkProvider } from '../sdk/FieldSdkProvider';

interface IRenderEditorResult extends RenderResult {
    sdk: IMockFieldSdk;
    user: UserEvent;
    /** Number of writes (set or remove) the editor has made to the field. */
    writeCount: () => number;
}

/** Renders an editor against a mock field holding `initialValue`. */
export function renderEditor(
    editor: ReactElement,
    initialValue?: unknown,
    options: { isDisabled?: boolean } = {},
): IRenderEditorResult {
    const sdk = createMockFieldSdk({ initialValue, isDisabled: options.isDisabled });
    let writes = 0;
    const { setValue, removeValue } = sdk.field;

    sdk.field.setValue = (next) => {
        writes += 1;

        return setValue(next);
    };

    sdk.field.removeValue = () => {
        writes += 1;

        return removeValue();
    };

    return {
        sdk,
        user: userEvent.setup(),
        writeCount: () => writes,
        ...render(<FieldSdkProvider sdk={sdk}>{editor}</FieldSdkProvider>),
    };
}

/**
 * Expands a Forma 36 accordion and waits until its content is really shown.
 * The panel only becomes visible on the next animation frame, and until then
 * its controls cannot be focused or found by role.
 */
export async function openAccordion(user: UserEvent, title: string): Promise<void> {
    await user.click(screen.getByRole('button', { name: title }));
    await screen.findByRole('region');
}
