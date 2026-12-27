import { screen, waitFor, within } from '@testing-library/react';

import { openAccordion, renderEditor } from '@custom-apps/shared/testing';

import { TableEditor } from './TableEditor';

const table = {
    rows: [
        ['Size', 'EU'],
        ['Small', ''],
    ],
    headerRow: false,
    headerColumn: false,
};

const open = (user: ReturnType<typeof renderEditor>['user']): Promise<void> => openAccordion(user, 'Table values');

describe('TableEditor', () => {
    it('leaves an empty field empty when opened', async () => {
        const { sdk, user, writeCount } = renderEditor(<TableEditor />);

        await open(user);

        expect(writeCount()).toBe(0);
        expect(sdk.field.getValue()).toBeUndefined();
        expect(screen.queryByRole('button', { name: 'Add column' })).not.toBeInTheDocument();
    });

    it('builds a table from nothing', async () => {
        const { sdk, user } = renderEditor(<TableEditor />);

        await open(user);

        await user.click(screen.getByRole('button', { name: 'Add row' }));
        await user.click(screen.getByRole('button', { name: 'Add column' }));
        await user.type(screen.getByLabelText('Row 1, column 2'), 'Hi');

        await waitFor(() =>
            expect(sdk.field.getValue()).toEqual({ rows: [['', 'Hi']], headerRow: false, headerColumn: false }),
        );
    });

    it('stores the header switches', async () => {
        const { sdk, user } = renderEditor(<TableEditor />, table);

        await open(user);

        await user.click(screen.getByLabelText('First row is a header'));

        await waitFor(() => expect(sdk.field.getValue()).toEqual({ ...table, headerRow: true }));
    });

    it('removes an empty column at once but asks before removing one with text', async () => {
        const { sdk, user } = renderEditor(<TableEditor />, {
            ...table,
            rows: [
                ['Size', ''],
                ['Small', ''],
            ],
        });

        await open(user);

        await user.click(screen.getByRole('button', { name: 'Remove column 2' }));
        await waitFor(() => expect(sdk.field.getValue()).toMatchObject({ rows: [['Size'], ['Small']] }));

        // One column left: it cannot be removed
        expect(screen.queryByRole('button', { name: 'Remove column 1' })).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Remove row 1' }));

        const dialog = await screen.findByRole('dialog');

        expect(sdk.field.getValue()).toMatchObject({ rows: [['Size'], ['Small']] });

        await user.click(within(dialog).getByRole('button', { name: 'Remove' }));
        await waitFor(() => expect(sdk.field.getValue()).toMatchObject({ rows: [['Small']] }));
    });

    it('empties the field when the last row is removed', async () => {
        const { sdk, user } = renderEditor(<TableEditor />, { rows: [['']], headerRow: true, headerColumn: false });

        await open(user);

        await user.click(screen.getByRole('button', { name: 'Remove row 1' }));

        await waitFor(() => expect(sdk.field.getValue()).toBeUndefined());
    });

    it('duplicates a row', async () => {
        const { sdk, user } = renderEditor(<TableEditor />, table);

        await open(user);

        await user.click(screen.getByRole('button', { name: 'Duplicate row 1' }));

        await waitFor(() =>
            expect(sdk.field.getValue()).toMatchObject({
                rows: [
                    ['Size', 'EU'],
                    ['Size', 'EU'],
                    ['Small', ''],
                ],
            }),
        );
    });

    it('pastes spreadsheet cells and keeps the header settings', async () => {
        const { sdk, user } = renderEditor(<TableEditor />, { ...table, headerRow: true });

        await open(user);

        await user.click(screen.getByRole('button', { name: 'Paste a table' }));

        const dialog = await screen.findByRole('dialog');

        await user.click(within(dialog).getByRole('textbox'));
        await user.paste('A\tB\tC\n1\t2');
        await user.click(within(dialog).getByRole('button', { name: 'Replace table' }));

        await waitFor(() =>
            expect(sdk.field.getValue()).toEqual({
                rows: [
                    ['A', 'B', 'C'],
                    ['1', '2', ''],
                ],
                headerRow: true,
                headerColumn: false,
            }),
        );
    });

    it('explains a bad paste, keeps the table, and forgets the error when reopened', async () => {
        const { sdk, user } = renderEditor(<TableEditor />, table);

        await open(user);

        await user.click(screen.getByRole('button', { name: 'Paste a table' }));

        let dialog = await screen.findByRole('dialog');

        await user.click(within(dialog).getByRole('textbox'));
        await user.paste('[["a"');
        await user.click(within(dialog).getByRole('button', { name: 'Replace table' }));

        expect(within(dialog).getByText(/could not be read/)).toBeInTheDocument();
        expect(sdk.field.getValue()).toEqual(table);

        await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        await user.click(screen.getByRole('button', { name: 'Paste a table' }));

        dialog = await screen.findByRole('dialog');

        expect(within(dialog).queryByText(/could not be read/)).not.toBeInTheDocument();
        expect(within(dialog).getByRole('textbox')).toHaveValue('');
    });

    it('repairs an uneven stored table on the next edit', async () => {
        const { sdk, user } = renderEditor(<TableEditor />, {
            rows: [['a'], ['b', 'c']],
            headerRow: false,
            headerColumn: false,
        });

        await open(user);

        await user.type(screen.getByLabelText('Row 1, column 2'), 'x');

        await waitFor(() =>
            expect(sdk.field.getValue()).toMatchObject({
                rows: [
                    ['a', 'x'],
                    ['b', 'c'],
                ],
            }),
        );
    });
});
