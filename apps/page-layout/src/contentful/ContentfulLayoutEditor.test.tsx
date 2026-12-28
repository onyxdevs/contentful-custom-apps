import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { FieldSdkProvider } from '@custom-apps/shared';

import { ContentfulLayoutEditor } from './ContentfulLayoutEditor';
import { createMockContentfulSdk, entry, link } from './testing/mockContentfulSdk';

type TMock = ReturnType<typeof createMockContentfulSdk>;

const open = (options: Parameters<typeof createMockContentfulSdk>[0] = {}, change?: (mock: TMock) => void) => {
    const mock = createMockContentfulSdk(options);

    change?.(mock);
    render(
        <FieldSdkProvider sdk={mock.sdk}>
            <ContentfulLayoutEditor />
        </FieldSdkProvider>,
    );

    return { ...mock, user: userEvent.setup() };
};

/** The entry's tile on the canvas, once its facts have arrived. */
const item = (title: string): Promise<HTMLElement> =>
    screen.findByRole('group', { name: new RegExp(`^${title}(,|$)`) });

const stored = (mock: TMock): unknown => mock.sdk.field.getValue();

const picks = (mock: TMock, ...ids: string[]): void => {
    mock.dialogs.selectMultipleEntries.mockResolvedValue(mock.content.entries.filter((e) => ids.includes(e.sys.id)));
};

/** Opens the actions menu of a tile and picks from it. */
const choose = async (
    mock: TMock & { user: ReturnType<typeof userEvent.setup> },
    tile: HTMLElement,
    action: string,
) => {
    await mock.user.click(within(tile).getAllByRole('button', { name: 'Actions' }).at(-1)!);
    await mock.user.click(await screen.findByRole('menuitem', { name: action }));
};

const page = (...ids: string[]) => ({ items: ids.map((id) => ({ entry: id })) });
const links = (...ids: string[]) => ids.map((id) => link(id));

/** Lets every write that was started finish. */
const settle = (): Promise<void> => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

describe('ContentfulLayoutEditor: entries', () => {
    it('writes neither field when a page is opened and looked at', async () => {
        const mock = open({ value: page('welcome', 'boat'), listValues: { 'en-US': links('start') } });

        await mock.user.click(await item('Welcome'));
        await mock.user.click(screen.getByRole('button', { name: 'Phone' }));
        await settle();

        expect(mock.layoutWrites()).toBe(0);
        expect(mock.listWrites()).toBe(0);
    });

    it("adds what was chosen in Contentful's picker, in one change", async () => {
        const mock = open();

        picks(mock, 'welcome', 'start');
        await mock.user.click(screen.getByRole('button', { name: 'Add content' }));
        await item('Get started');

        expect(mock.dialogs.selectMultipleEntries).toHaveBeenCalledWith({ locale: 'en-US' });
        expect(stored(mock)).toStrictEqual(page('welcome', 'start'));
        expect(mock.layoutWrites()).toBe(1);
        expect(mock.listValue()).toStrictEqual(links('welcome', 'start'));
        expect(screen.getByRole('region', { name: 'Selected item' })).toHaveTextContent('WelcomeHero');
    });

    it('offers only the content types the reference list accepts', async () => {
        const mock = open({ accepts: ['hero', 'button'] });

        await mock.user.click(screen.getByRole('button', { name: 'Add content' }));

        expect(mock.dialogs.selectMultipleEntries).toHaveBeenCalledWith({
            locale: 'en-US',
            contentTypes: ['hero', 'button'],
        });
    });

    it.each([
        ['is cancelled', null],
        ['returns nothing', []],
    ])('writes nothing when the picker %s', async (_, answer) => {
        const mock = open();

        mock.dialogs.selectMultipleEntries.mockResolvedValue(answer);
        await mock.user.click(screen.getByRole('button', { name: 'Add content' }));
        await settle();

        expect(mock.layoutWrites()).toBe(0);
        expect(mock.listWrites()).toBe(0);
    });

    it('adds to the selected group', async () => {
        const mock = open({ value: { items: [{ items: [{ entry: 'boat' }] }] } });

        picks(mock, 'start');
        await mock.user.click(await screen.findByRole('group', { name: /^Group 1/ }));
        await mock.user.click(screen.getByRole('button', { name: 'Add to group 1' }));
        await item('Get started');

        expect(stored(mock)).toStrictEqual({ items: [{ items: [{ entry: 'boat' }, { entry: 'start' }] }] });
        expect(mock.listValue()).toStrictEqual(links('boat', 'start'));
    });

    it('adds to the layout as it is when the picker answers, not as it was when it opened', async () => {
        const mock = open({ value: page('boat') });

        let answer: (entries: unknown) => void = () => {};

        mock.dialogs.selectMultipleEntries.mockReturnValue(new Promise((resolve) => (answer = resolve)));
        await mock.user.click(screen.getByRole('button', { name: 'Add content' }));
        act(() => mock.sdk.emitExternalValue(page('welcome')));
        await act(async () => answer([mock.content.entries[2]]));

        await waitFor(() => expect(stored(mock)).toStrictEqual(page('welcome', 'start')));
    });

    it.each([
        ['published', 'boat', 'A boat'],
        ['changed', 'welcome', 'Welcome'],
        ['draft', 'start', 'Get started'],
        ['archived', 'old', 'Old offer'],
    ])('shows the status %s', async (status, id, title) => {
        // Pictures carry no badge, so this space has none
        open({ value: page(id) }, ({ content }) => (content.assets.length = 0));

        expect(within(await item(title)).getByText(status)).toBeInTheDocument();
    });

    it.each([
        ['the field locale', { 'de-DE': 'Willkommen', 'en-US': 'Welcome' }, 'Willkommen'],
        ['the default locale', { 'en-US': 'Welcome' }, 'Welcome'],
        ['the default locale, when its own is blank', { 'de-DE': '  ', 'en-US': 'Welcome' }, 'Welcome'],
        ['«Untitled», with no value', undefined, 'Untitled'],
    ])('takes the title from %s', async (_, title, shown) => {
        open({ value: page('welcome'), locale: 'de-DE' }, (mock) => {
            (mock.content.entries[1]!.fields as Record<string, unknown>).title = title;
        });

        expect(await item(shown)).toBeInTheDocument();
    });

    it('describes an entry by its first text field that is neither title nor slug', async () => {
        open({ value: page('home') });

        expect(await item('Home')).toHaveTextContent('The front page');
    });

    it('shows an entry that is gone as unknown and keeps its id', async () => {
        const mock = open({ value: page('gone', 'start') });

        await mock.user.click(await item('Get started'));
        await mock.user.click(screen.getByRole('button', { name: 'Move earlier' }));

        expect(await item('Unknown entry')).toHaveTextContent('gone');
        await waitFor(() => expect(stored(mock)).toStrictEqual(page('start', 'gone')));
        await mock.user.click(await item('Unknown entry'));
        expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    });

    it('shows a loading card until the facts arrive', async () => {
        const mock = open({ value: page('boat') }, (m) => m.cma.entry.getMany.mockReturnValue(new Promise(() => {})));

        expect(await item('Loading entry')).toBeInTheDocument();
        expect(document.querySelector('[data-test-id="cf-ui-skeleton-form"]')).not.toBeNull();
        await mock.user.click(await item('Loading entry'));
        expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    });

    it('asks for all the entries of a layout in one call, and for content types once', async () => {
        const mock = open({ value: page('boat', 'welcome', 'home') });

        picks(mock, 'start');
        await item('Home');
        await mock.user.click(screen.getByRole('button', { name: 'Add content' }));
        await item('Get started');

        expect(mock.cma.entry.getMany.mock.calls.map(([{ query }]) => query['sys.id[in]'])).toStrictEqual([
            'boat,welcome,home',
            'start',
        ]);
        expect(mock.cma.contentType.getMany).toHaveBeenCalledTimes(1);
    });

    it('draws a picture as a tile, and anything with words as a card with a thumbnail', async () => {
        open({ value: page('boat', 'welcome', 'start') });

        const picture = (await item('A boat')).firstElementChild as HTMLElement;

        expect(picture).toHaveClass('picture');
        expect(picture.getAttribute('style')).toContain('url("https://images.example.net/boat?w=1000")');

        const hero = await item('Welcome');

        expect(hero.querySelector('img')).toHaveAttribute(
            'src',
            'https://images.example.net/sea?w=160&h=160&fit=thumb',
        );
        expect(hero).toHaveTextContent('Long words');
        expect((await item('Get started')).querySelector('img')).toBeNull();
    });

    it('shows the status of a picture that is not published, and of no other', async () => {
        open({ value: page('boat', 'dune') }, ({ content }) => {
            const fields = { title: 'A dune', image: link('sea', 'Asset') };

            content.entries.push(entry('dune', 'picture', fields, { publishedVersion: undefined }));
        });

        expect(await item('A dune')).toHaveTextContent(/^A dunedraft$/);
        expect(await item('A boat')).toHaveTextContent(/^A boat$/);
    });

    it('draws no picture for a media file that is not an image', async () => {
        open({ value: page('boat') }, ({ content }) => {
            (content.assets[1]!.fields.file['en-US'] as { contentType: string }).contentType = 'video/mp4';
        });

        expect((await item('A boat')).querySelector('.picture, img')).toBeNull();
    });

    it("opens an entry in Contentful's slide-in and reads that one again when it closes", async () => {
        const mock = open({ value: page('start', 'welcome') });

        await mock.user.click(await item('Get started'));
        mock.navigator.openEntry.mockImplementation(async () => {
            (mock.content.entries[2]!.fields as Record<string, unknown>).label = { 'en-US': 'Begin' };
        });
        await mock.user.click(screen.getByRole('button', { name: 'Edit' }));

        expect(await item('Begin')).toBeInTheDocument();
        expect(mock.navigator.openEntry).toHaveBeenCalledWith('start', { slideIn: { waitForClose: true } });
        expect(mock.cma.entry.getMany.mock.lastCall![0].query['sys.id[in]']).toBe('start');
        expect(mock.layoutWrites()).toBe(0);
    });

    it("opens an entry from its tile's actions menu, without selecting or moving it", async () => {
        const mock = open({ value: { items: [{ entry: 'welcome' }, { items: [{ entry: 'start' }] }] } });
        const value = stored(mock);

        await choose(mock, await item('Welcome'), 'Edit');
        await choose(mock, await screen.findByRole('group', { name: 'Get started, in group 1' }), 'Edit');

        expect(mock.navigator.openEntry.mock.calls).toStrictEqual([
            ['welcome', { slideIn: { waitForClose: true } }],
            ['start', { slideIn: { waitForClose: true } }],
        ]);
        expect(screen.queryByRole('region', { name: 'Selected item' })).not.toBeInTheDocument();
        expect(stored(mock)).toStrictEqual(value);
        expect(mock.layoutWrites()).toBe(0);
    });

    it("removes an entry from its tile's actions menu, and from the list of references", async () => {
        const mock = open({
            value: { items: [{ entry: 'welcome' }, { items: [{ entry: 'start' }, { entry: 'boat' }] }] },
            listValues: { 'en-US': links('welcome', 'start', 'boat') },
        });

        await choose(mock, await screen.findByRole('group', { name: 'Get started, in group 1' }), 'Remove');
        await waitFor(() =>
            expect(stored(mock)).toStrictEqual({ items: [{ entry: 'welcome' }, { items: [{ entry: 'boat' }] }] }),
        );

        await choose(mock, await item('Welcome'), 'Remove');
        await waitFor(() => expect(stored(mock)).toStrictEqual({ items: [{ items: [{ entry: 'boat' }] }] }));
        await waitFor(() => expect(mock.listValue()).toStrictEqual(links('boat')));
        expect(mock.layoutWrites()).toBe(2);
    });

    it('offers no removal on a field that may not be changed', async () => {
        const mock = open({ value: page('welcome'), isDisabled: true });

        await mock.user.click(within(await item('Welcome')).getByRole('button', { name: 'Actions' }));

        expect(await screen.findByRole('menuitem', { name: 'Edit' })).toBeVisible();
        expect(screen.queryByRole('menuitem', { name: 'Remove' })).not.toBeInTheDocument();
    });

    it('keeps what it knows when reading again fails', async () => {
        const mock = open({ value: page('start') });

        await mock.user.click(await item('Get started'));
        mock.cma.entry.getMany.mockRejectedValue(new Error('offline'));
        await mock.user.click(screen.getByRole('button', { name: 'Edit' }));
        await settle();

        expect(await item('Get started')).toBeInTheDocument();
    });
});

describe('ContentfulLayoutEditor: the reference list', () => {
    const grouped = {
        items: [{ entry: 'start' }, { items: [{ entry: 'boat' }, { entry: 'start' }] }, { entry: 'welcome' }],
    };

    /** Stores the layout again by moving its first item a place later. */
    const moveFirstForward = async (mock: ReturnType<typeof open>, title: string): Promise<void> => {
        await mock.user.click(await item(title));
        await mock.user.click(screen.getByRole('button', { name: 'Move later' }));
        await settle();
    };

    it('holds every entry once, in the order of the layout, those in groups included', async () => {
        const mock = open({ value: grouped });
        const [first] = await screen.findAllByRole('group', { name: /^Get started/ });

        await mock.user.click(first!);
        await mock.user.click(screen.getByRole('button', { name: 'Move later' }));
        await settle();

        expect(mock.listValue()).toStrictEqual(links('boat', 'start', 'welcome'));
    });

    it('is not written when it already says the same', async () => {
        const mock = open({ value: page('start', 'boat'), listValues: { 'en-US': links('start', 'boat') } });

        await item('Get started');
        // A change that leaves the entries and their order alone
        await mock.user.click(screen.getByRole('button', { name: 'Grid settings' }));
        await mock.user.click(screen.getByRole('button', { name: 'Add column' }));
        await settle();

        expect(mock.layoutWrites()).toBe(1);
        expect(mock.listWrites()).toBe(0);
    });

    it('is emptied with the layout', async () => {
        const mock = open({ value: page('start'), listValues: { 'en-US': links('start') } });

        await mock.user.click(await item('Get started'));
        await mock.user.click(screen.getByRole('button', { name: 'Remove' }));
        await settle();

        expect(stored(mock)).toBeUndefined();
        expect(mock.list.removeValue).toHaveBeenCalledWith('en-US');
        expect(mock.listValue()).toBeUndefined();
    });

    it('holds the entries of every language of the layout when the languages share it', async () => {
        const mock = open({
            value: page('start', 'boat'),
            locale: 'de-DE',
            layoutLocales: ['en-US', 'de-DE'],
            otherLayouts: { 'en-US': page('welcome', 'boat') },
        });

        await moveFirstForward(mock, 'Get started');

        expect(mock.listValue('en-US')).toStrictEqual(links('welcome', 'boat', 'start'));
        expect(mock.listValue('de-DE')).toBeUndefined();
    });

    it('is written in its own language when layout and list are both localized', async () => {
        const mock = open({
            value: page('start', 'boat'),
            locale: 'de-DE',
            layoutLocales: ['en-US', 'de-DE'],
            otherLayouts: { 'en-US': page('welcome') },
            listLocales: ['en-US', 'de-DE'],
        });

        await moveFirstForward(mock, 'Get started');

        expect(mock.listValue('de-DE')).toStrictEqual(links('boat', 'start'));
        expect(mock.listValue('en-US')).toBeUndefined();
    });

    it('is written in every language when only the list is localized', async () => {
        const mock = open({ value: page('start', 'boat'), listLocales: ['en-US', 'de-DE'] });

        await moveFirstForward(mock, 'Get started');

        expect(mock.listValue('en-US')).toStrictEqual(links('boat', 'start'));
        expect(mock.listValue('de-DE')).toStrictEqual(links('boat', 'start'));
    });

    it.each([
        ['is missing', 'missing', /Add a field with the ID «layoutEntries»/],
        ['has another type', 'text', /in place of the one that has that ID and another type/],
    ] as const)('says what to add when it %s, and everything else works', async (_, list, says) => {
        const mock = open({ list });

        picks(mock, 'start');
        await mock.user.click(screen.getByRole('button', { name: 'Add content' }));
        await item('Get started');

        expect(screen.getByText(says)).toBeInTheDocument();
        expect(stored(mock)).toStrictEqual(page('start'));
        expect(mock.listWrites()).toBe(0);
    });

    it('says when writing it failed, and writes it with the next change', async () => {
        const mock = open({ value: page('boat') });

        mock.list.setValue.mockImplementationOnce(async (next) => {
            // What the SDK does: the value is taken, then the server refuses it
            await mock.list.setValue(next, 'en-US');

            throw new Error('refused');
        });
        picks(mock, 'start');
        await mock.user.click(screen.getByRole('button', { name: 'Add content' }));

        expect(await screen.findByText('«layoutEntries» is out of date')).toBeInTheDocument();
        expect(stored(mock)).toStrictEqual(page('boat', 'start'));

        const before = mock.list.setValue.mock.calls.length;

        // The same entries in the same order: only the failure makes this a write
        await mock.user.click(screen.getByTestId('grid'));
        await mock.user.click(screen.getByRole('button', { name: 'Grid settings' }));
        await mock.user.click(screen.getByRole('button', { name: 'Add column' }));

        await waitFor(() => expect(screen.queryByText('«layoutEntries» is out of date')).not.toBeInTheDocument());
        expect(mock.list.setValue.mock.calls.length).toBe(before + 1);
        expect(mock.listValue()).toStrictEqual(links('boat', 'start'));
    });

    it('stays as it is when the layout itself cannot be written', async () => {
        const mock = open({ value: page('start') }, ({ sdk }) => {
            sdk.field.removeValue = () => Promise.reject(new Error('refused'));
        });

        await mock.user.click(await item('Get started'));
        await mock.user.click(screen.getByRole('button', { name: 'Remove' }));
        await settle();

        expect(mock.listWrites()).toBe(0);
    });
});
