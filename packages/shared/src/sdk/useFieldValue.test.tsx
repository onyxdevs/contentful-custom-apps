import { act, screen, waitFor } from '@testing-library/react';

import { renderEditor } from '../testing/renderEditor';
import { useFieldValue } from './useFieldValue';

function Probe(): React.ReactElement {
    const { value, setValue, isDisabled } = useFieldValue<{ text: string }>();

    return (
        <>
            <input
                aria-label="text"
                disabled={isDisabled}
                value={value?.text ?? ''}
                onChange={(event) => setValue(event.target.value ? { text: event.target.value } : undefined)}
            />
            <output>{value === undefined ? 'empty' : JSON.stringify(value)}</output>
        </>
    );
}

describe('useFieldValue', () => {
    it('does not write anything when an empty field is merely opened', async () => {
        const { sdk, writeCount } = renderEditor(<Probe />);

        await act(async () => {
            await Promise.resolve();
        });

        expect(writeCount()).toBe(0);
        expect(sdk.field.getValue()).toBeUndefined();
        expect(screen.getByRole('status')).toHaveTextContent('empty');
    });

    it('reads the stored value and writes changes back', async () => {
        const { sdk, user } = renderEditor(<Probe />, { text: 'a' });

        await user.type(screen.getByLabelText('text'), 'bc');

        await waitFor(() => expect(sdk.field.getValue()).toEqual({ text: 'abc' }));
        expect(screen.getByLabelText('text')).toHaveValue('abc');
    });

    it('empties the field instead of storing undefined', async () => {
        const { sdk, user } = renderEditor(<Probe />, { text: 'a' });

        await user.clear(screen.getByLabelText('text'));

        await waitFor(() => expect(sdk.field.getValue()).toBeUndefined());
    });

    it('shows changes made outside the app', () => {
        const { sdk } = renderEditor(<Probe />, { text: 'a' });

        act(() => sdk.emitExternalValue({ text: 'from another tab' }));

        expect(screen.getByLabelText('text')).toHaveValue('from another tab');
    });

    it('keeps every keystroke when writes are echoed back late', async () => {
        const { sdk, user } = renderEditor(<Probe />);
        const { setValue } = sdk.field;

        // Slow host: each write lands (and is echoed) 20ms after it was made
        sdk.field.setValue = (next) => new Promise((resolve) => setTimeout(resolve, 20)).then(() => setValue(next));

        await user.type(screen.getByLabelText('text'), 'hello');

        expect(screen.getByLabelText('text')).toHaveValue('hello');
        await waitFor(() => expect(sdk.field.getValue()).toEqual({ text: 'hello' }));
        expect(screen.getByLabelText('text')).toHaveValue('hello');
    });

    it('falls back to the stored value when a write is rejected', async () => {
        const { sdk, user } = renderEditor(<Probe />, { text: 'saved' });

        sdk.field.setValue = () => Promise.reject(new Error('forbidden'));

        await user.type(screen.getByLabelText('text'), '!');

        await waitFor(() => expect(screen.getByLabelText('text')).toHaveValue('saved'));
    });

    it('follows the disabled state of the field', () => {
        const { sdk } = renderEditor(<Probe />, undefined, { isDisabled: true });

        expect(screen.getByLabelText('text')).toBeDisabled();

        act(() => sdk.setDisabled(false));

        expect(screen.getByLabelText('text')).toBeEnabled();
    });
});
