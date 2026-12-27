import { screen, waitFor, within } from '@testing-library/react';

import { openAccordion, renderEditor } from '@custom-apps/shared/testing';

import { AlignmentEditor } from './AlignmentEditor';

const open = (user: ReturnType<typeof renderEditor>['user']): Promise<void> => openAccordion(user, 'Alignment values');

const optionValues = (select: HTMLElement): string[] =>
    within(select)
        .getAllByRole('option')
        .map((option) => (option as HTMLOptionElement).value);

describe('AlignmentEditor', () => {
    it('leaves an empty field empty when opened', async () => {
        const { sdk, user, writeCount } = renderEditor(<AlignmentEditor />);

        await open(user);

        expect(writeCount()).toBe(0);
        expect(sdk.field.getValue()).toBeUndefined();
    });

    it('offers text-align keywords in the Text column, not justify-content ones', async () => {
        const { user } = renderEditor(<AlignmentEditor />);

        await open(user);

        expect(optionValues(screen.getByLabelText('Text, all screens'))).toEqual([
            '',
            'start',
            'center',
            'end',
            'left',
            'right',
            'justify',
        ]);
        expect(optionValues(screen.getByLabelText('Main axis, all screens'))).toContain('space-between');
    });

    it('stores only what was chosen', async () => {
        const { sdk, user } = renderEditor(<AlignmentEditor />);

        await open(user);
        await user.selectOptions(screen.getByLabelText('Text, tablets and up'), 'right');
        await user.selectOptions(screen.getByLabelText('Direction, all screens'), 'column-reverse');

        await waitFor(() =>
            expect(sdk.field.getValue()).toEqual({ xs: { direction: 'column-reverse' }, md: { text: 'right' } }),
        );
    });

    it('empties the field when the last choice is set back to inherit', async () => {
        const { sdk, user } = renderEditor(<AlignmentEditor />, { lg: { main: 'center' } });

        await open(user);
        expect(screen.getByLabelText('Main axis, landscape tablets and up')).toHaveValue('center');

        await user.selectOptions(screen.getByLabelText('Main axis, landscape tablets and up'), '');

        await waitFor(() => expect(sdk.field.getValue()).toBeUndefined());
    });

    it('labels the empty choice "Default" on the base breakpoint and "Inherit" above it', async () => {
        const { user } = renderEditor(<AlignmentEditor />);

        await open(user);

        expect(within(screen.getByLabelText('Direction, all screens')).getAllByRole('option')[0]).toHaveTextContent(
            'Default',
        );
        expect(within(screen.getByLabelText('Direction, tablets and up')).getAllByRole('option')[0]).toHaveTextContent(
            'Inherit',
        );
    });

    it('disables every control when the field is read-only', async () => {
        const { user } = renderEditor(<AlignmentEditor />, undefined, { isDisabled: true });

        await open(user);

        for (const select of screen.getAllByRole('combobox')) {
            expect(select).toBeDisabled();
        }
    });
});
