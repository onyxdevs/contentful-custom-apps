import { screen, waitFor } from '@testing-library/react';

import { openAccordion, renderEditor } from '@custom-apps/shared/testing';

import { SpacingEditor } from './SpacingEditor';

const open = (user: ReturnType<typeof renderEditor>['user']): Promise<void> => openAccordion(user, 'Spacing values');

describe('SpacingEditor', () => {
    it('leaves an empty field empty when opened', async () => {
        const { sdk, user, writeCount } = renderEditor(<SpacingEditor />);

        await open(user);

        expect(writeCount()).toBe(0);
        expect(sdk.field.getValue()).toBeUndefined();
    });

    it('stores a value only once it is valid CSS', async () => {
        const { sdk, user } = renderEditor(<SpacingEditor />);

        await open(user);

        const top = screen.getByLabelText('Top, all screens');

        await user.type(top, '16');

        // "1" and "16" are not valid yet: shown and flagged, but nothing is stored
        expect(top).toHaveValue('16');
        expect(top).toBeInvalid();
        expect(sdk.field.getValue()).toBeUndefined();
        expect(screen.getByText(/has not been saved/)).toBeInTheDocument();

        await user.type(top, 'px');

        expect(top).toBeValid();
        await waitFor(() => expect(sdk.field.getValue()).toEqual({ xs: { top: '16px' } }));
        expect(screen.queryByText(/has not been saved/)).not.toBeInTheDocument();
    });

    it('keeps the last valid value stored while the text is being edited into something invalid', async () => {
        const { sdk, user } = renderEditor(<SpacingEditor />, { md: { left: '2rem' } });

        await open(user);

        const left = screen.getByLabelText('Left, tablets and up');

        await user.type(left, 'x');

        expect(left).toHaveValue('2remx');
        expect(left).toBeInvalid();
        expect(sdk.field.getValue()).toEqual({ md: { left: '2rem' } });
    });

    it('accepts zero, percentages and auto', async () => {
        const { sdk, user } = renderEditor(<SpacingEditor />);

        await open(user);
        await user.type(screen.getByLabelText('Top, all screens'), '0');
        await user.type(screen.getByLabelText('Right, all screens'), '5%');
        await user.type(screen.getByLabelText('Left, all screens'), 'auto');

        await waitFor(() => expect(sdk.field.getValue()).toEqual({ xs: { top: '0', right: '5%', left: 'auto' } }));
    });

    it('empties the field when the last value is cleared', async () => {
        const { sdk, user } = renderEditor(<SpacingEditor />, { xl: { bottom: '1rem' } });

        await open(user);
        await user.clear(screen.getByLabelText('Bottom, laptops and up'));

        await waitFor(() => expect(sdk.field.getValue()).toBeUndefined());
    });
});
