import { screen, waitFor } from '@testing-library/react';

import { openAccordion, renderEditor } from '@custom-apps/shared/testing';

import { ResponsivenessEditor } from './ResponsivenessEditor';

const open = (user: ReturnType<typeof renderEditor>['user']): Promise<void> =>
    openAccordion(user, 'Responsiveness values');

describe('ResponsivenessEditor', () => {
    it('leaves an empty field empty when opened', async () => {
        const { sdk, user, writeCount } = renderEditor(<ResponsivenessEditor />);

        await open(user);

        expect(writeCount()).toBe(0);
        expect(sdk.field.getValue()).toBeUndefined();
    });

    it('has a row for the base breakpoint with every control', async () => {
        const { user } = renderEditor(<ResponsivenessEditor />);

        await open(user);

        for (const column of ['Width', 'Offset', 'Order', 'Visibility']) {
            expect(screen.getByLabelText(`${column}, all screens`)).toBeInTheDocument();
        }
    });

    it('stores numbers as numbers and visibility as a boolean', async () => {
        const { sdk, user } = renderEditor(<ResponsivenessEditor />);

        await open(user);
        await user.selectOptions(screen.getByLabelText('Width, all screens'), '12');
        await user.selectOptions(screen.getByLabelText('Width, tablets and up'), 'auto');
        await user.selectOptions(screen.getByLabelText('Offset, tablets and up'), '0');
        await user.type(screen.getByLabelText('Order, tablets and up'), '-2');
        await user.selectOptions(screen.getByLabelText('Visibility, laptops and up'), 'hidden');
        await user.selectOptions(screen.getByLabelText('Visibility, desktops and up'), 'visible');

        await waitFor(() =>
            expect(sdk.field.getValue()).toEqual({
                xs: { span: 12 },
                md: { span: 'auto', offset: 0, order: -2 },
                xl: { hide: true },
                xxl: { hide: false },
            }),
        );
    });

    it('never stores a space or other non-number as an order', async () => {
        const { sdk, user } = renderEditor(<ResponsivenessEditor />, { xs: { order: 1 } });

        await open(user);

        const order = screen.getByLabelText('Order, all screens');

        await user.clear(order);
        await user.type(order, ' ');

        await waitFor(() => expect(sdk.field.getValue()).toBeUndefined());

        await user.type(order, '1.5');

        expect(order).toBeInvalid();
        expect(screen.getByText(/Order must be a whole number/)).toBeInTheDocument();
        await waitFor(() => expect(sdk.field.getValue()).toEqual({ xs: { order: 1 } }));
    });

    it('shows stored values', async () => {
        const { user } = renderEditor(<ResponsivenessEditor />, { md: { span: 6, offset: 3, order: 0, hide: true } });

        await open(user);

        expect(screen.getByLabelText('Width, tablets and up')).toHaveValue('6');
        expect(screen.getByLabelText('Offset, tablets and up')).toHaveValue('3');
        expect(screen.getByLabelText('Order, tablets and up')).toHaveValue('0');
        expect(screen.getByLabelText('Visibility, tablets and up')).toHaveValue('hidden');
    });
});
