import type { DialogAppSDK } from '@contentful/app-sdk';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { FieldSdkProvider } from '@custom-apps/shared';

import { ContentfulLayoutDialog } from './ContentfulLayoutDialog';
import { ContentfulLayoutEditor } from './ContentfulLayoutEditor';
import { createMockContentfulSdk, link } from './testing/mockContentfulSdk';

type TOptions = Parameters<typeof createMockContentfulSdk>[0];

const page = (...ids: string[]) => ({ items: ids.map((id) => ({ entry: id })) });

let closeDialog: (() => void) | undefined;

afterEach(() => {
    closeDialog?.();
    closeDialog = undefined;
});

/** The editor in its field, «Full screen» clicked, and the dialog Contentful would open with what it was given. */
const openFullScreen = async (options: TOptions = {}) => {
    const mock = createMockContentfulSdk(options);
    const user = userEvent.setup();

    mock.dialogs.openCurrentApp.mockImplementation(
        () =>
            new Promise((resolve) => {
                closeDialog = () => resolve(undefined);
            }),
    );
    render(
        <FieldSdkProvider sdk={mock.sdk}>
            <ContentfulLayoutEditor />
        </FieldSdkProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Full screen' }));

    const [opened] = mock.dialogs.openCurrentApp.mock.calls[0]!;
    const close = vi.fn();
    const dialogSdk = {
        parameters: { invocation: opened!.parameters },
        cma: mock.cma,
        dialogs: mock.dialogs,
        navigator: mock.navigator,
        locales: { default: 'en-US' },
        window: { startAutoResizer: () => undefined, stopAutoResizer: () => undefined },
        close,
    } as unknown as DialogAppSDK;
    const { container } = render(<ContentfulLayoutDialog sdk={dialogSdk} />);

    return { ...mock, user, opened, close, dialog: within(container) };
};

const item = (title: string) => ({ name: new RegExp(`^${title}(,|$)`) });

describe('Page Layout in full screen', () => {
    it("opens itself in Contentful's widest dialog with what the field holds, and writes nothing", async () => {
        const mock = await openFullScreen({ value: page('welcome'), accepts: ['hero'] });

        expect(mock.opened).toStrictEqual({
            title: 'Page Layout',
            width: 'fullWidth',
            minHeight: '80vh',
            shouldCloseOnEscapePress: false,
            shouldCloseOnOverlayClick: true,
            parameters: {
                channel: expect.stringMatching(/^page-layout-/),
                fieldId: 'layout',
                locale: 'en-US',
                isDisabled: false,
                value: page('welcome'),
                contentTypes: ['hero'],
            },
        });
        expect(await mock.dialog.findByRole('group', item('Welcome'))).toBeVisible();
        expect(mock.dialog.queryByRole('button', { name: 'Full screen' })).not.toBeInTheDocument();
        expect(mock.layoutWrites()).toBe(0);
        expect(mock.listWrites()).toBe(0);
    });

    it('stores a change made in the dialog through the field, its list of references included', async () => {
        const mock = await openFullScreen({ value: page('welcome') });

        mock.dialogs.selectMultipleEntries.mockResolvedValue(mock.content.entries.filter((e) => e.sys.id === 'start'));
        await mock.user.click(await mock.dialog.findByRole('button', { name: 'Add content' }));

        await waitFor(() => expect(mock.sdk.field.getValue()).toStrictEqual(page('welcome', 'start')));
        await waitFor(() => expect(mock.listValue()).toStrictEqual([link('welcome'), link('start')]));
        expect(mock.layoutWrites()).toBe(1);
        // The editor behind the dialog shows it too
        expect(await screen.findAllByRole('group', item('Get started'))).toHaveLength(2);
    });

    it('empties the field when the last item is removed in the dialog', async () => {
        const mock = await openFullScreen({ value: page('welcome'), listValues: { 'en-US': [link('welcome')] } });

        await mock.user.click(await mock.dialog.findByRole('group', item('Welcome')));
        await mock.user.click(mock.dialog.getByRole('button', { name: 'Remove' }));

        await waitFor(() => expect(mock.sdk.field.getValue()).toBeUndefined());
        await waitFor(() => expect(mock.listValue()).toBeUndefined());
    });

    it('shows in the dialog what changes in the field meanwhile', async () => {
        const mock = await openFullScreen({ value: page('welcome') });

        act(() => mock.sdk.emitExternalValue(page('boat')));

        expect(await mock.dialog.findByRole('group', item('A boat'))).toBeVisible();
        expect(mock.layoutWrites()).toBe(0);
    });

    it('shows the stored layout again when the field refuses a write from the dialog', async () => {
        const mock = await openFullScreen({ value: page('welcome') });

        const refuse = vi.fn(() => Promise.reject(new Error('forbidden')));

        mock.sdk.field.setValue = refuse;
        await mock.user.click(await mock.dialog.findByRole('button', { name: 'Group' }));

        await waitFor(() => expect(refuse).toHaveBeenCalledTimes(1));
        await waitFor(() => expect(mock.dialog.queryByText('group, not an entry')).not.toBeInTheDocument());
        expect(mock.sdk.field.getValue()).toStrictEqual(page('welcome'));
    });

    it('closes to have an entry edited, since the slide-in would open behind the dialog', async () => {
        const mock = await openFullScreen({ value: page('welcome') });

        await mock.user.click(
            within(await mock.dialog.findByRole('group', item('Welcome'))).getByRole('button', { name: 'Actions' }),
        );
        await mock.user.click(await screen.findByRole('menuitem', { name: 'Edit' }));

        expect(mock.close).toHaveBeenCalledWith({ edit: 'welcome' });
        expect(mock.navigator.openEntry).not.toHaveBeenCalled();
    });

    it('opens the entry a dialog closed for, and the dialog again once that is done', async () => {
        const mock = createMockContentfulSdk({ value: page('welcome') });
        let finishEditing!: () => void;

        mock.dialogs.openCurrentApp.mockResolvedValueOnce({ edit: 'welcome' }).mockImplementation(
            () =>
                new Promise((resolve) => {
                    closeDialog = () => resolve(undefined);
                }),
        );
        mock.navigator.openEntry.mockImplementation(
            () =>
                new Promise((resolve) => {
                    finishEditing = () => resolve({ navigated: true });
                }),
        );
        render(
            <FieldSdkProvider sdk={mock.sdk}>
                <ContentfulLayoutEditor />
            </FieldSdkProvider>,
        );
        await userEvent.setup().click(screen.getByRole('button', { name: 'Full screen' }));

        await waitFor(() =>
            expect(mock.navigator.openEntry).toHaveBeenCalledWith('welcome', { slideIn: { waitForClose: true } }),
        );
        expect(mock.dialogs.openCurrentApp).toHaveBeenCalledTimes(1);

        await act(async () => finishEditing());

        await waitFor(() => expect(mock.dialogs.openCurrentApp).toHaveBeenCalledTimes(2));
        expect(mock.layoutWrites()).toBe(0);
    });

    it('stops listening to the dialog once it is closed', async () => {
        const mock = await openFullScreen({ value: page('welcome') });
        const { channel } = mock.opened!.parameters as { channel: string };
        const stray = new BroadcastChannel(channel);

        await act(async () => {
            closeDialog!();
            await new Promise((resolve) => setTimeout(resolve, 0));
        });
        stray.postMessage({ type: 'write', id: 1, value: page('boat') });
        await new Promise((resolve) => setTimeout(resolve, 20));
        stray.close();

        expect(mock.sdk.field.getValue()).toStrictEqual(page('welcome'));
        expect(mock.layoutWrites()).toBe(0);
    });
});
