import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';

import { FieldSdkProvider } from '@custom-apps/shared';
import { renderEditor } from '@custom-apps/shared/testing';
import type { ILayoutValue } from '@custom-apps/types';

import { LayoutEditor } from './LayoutEditor';
import { cardsOverPicture, hero, threeFeatures } from './samples';

type TUser = ReturnType<typeof renderEditor>['user'];

/** The grid's settings are behind their button in the toolbar. */
const openGrid = (user: ReturnType<typeof renderEditor>['user']): Promise<void> =>
    user.click(screen.getByRole('button', { name: 'Grid settings' }));

/** One of a few options that are all in sight, in the group of that name. */
const option = (group: string, name: string): HTMLElement =>
    within(screen.getByRole('group', { name: group })).getByRole('button', { name });

const card = (number: number): HTMLElement =>
    screen.getByRole('group', { name: new RegExp(`^Group ${number}, columns`) });

/** The cards sample with one item's places changed. */
const withAt = (index: number, at: object): ILayoutValue => ({
    ...cardsOverPicture,
    items: cardsOverPicture.items!.map((item, position) =>
        position === index ? { ...item, at: { ...item.at, ...at } } : item,
    ),
});

const press = async (user: TUser, element: HTMLElement, keys: string): Promise<void> => {
    act(() => element.focus());
    await user.keyboard(keys);
};

const addFromMenu = async (user: TUser, button: string, entry: RegExp): Promise<void> => {
    await user.click(screen.getByRole('button', { name: button }));
    await user.click(await screen.findByRole('menuitem', { name: entry }));
};

/** Every property a layout can hold beside its columns, rows and places. */
const everything: ILayoutValue = {
    grid: {
        xs: { columns: { repeat: 'auto-fill', min: '16rem' }, flow: 'row dense', justifyItems: 'center' },
        xl: { columns: [1, '300px'], rowGap: '1rem', alignItems: 'end' },
    },
    items: [
        { entry: 'image-back', self: { xs: { spanColumns: 2, spanRows: 2, layer: -1 }, xl: { justify: 'start' } } },
        {
            items: [{ entry: 'text-1' }],
            at: { xl: { column: [1, 2], row: [1, 2] } },
            self: { xl: { align: 'stretch' } },
        },
    ],
};

/** A picture with a place, on a desktop whose columns are as many as fit. */
const repeating: ILayoutValue = {
    grid: { xl: { columns: { repeat: 'auto-fit', min: '240px' } } },
    items: [{ entry: 'image-back', at: { xl: { column: [1, 2], row: [1, 2] } } }],
};

const backdrop = (): HTMLElement => screen.getByRole('group', { name: /^Backdrop/ });

/** jsdom lays nothing out: give every element a size, so that items have an area to be measured by. */
const giveAreas = (): void => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(200);
};

/** jsdom lays nothing out: give the grid the tracks a browser would compute. */
const layOut = (columns: string, rows: string): void => {
    const computed = window.getComputedStyle.bind(window);

    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
        const style = computed(element, pseudo);

        if (element.getAttribute('data-testid') === 'grid') {
            Object.defineProperty(style, 'gridTemplateColumns', { value: columns, configurable: true });
            Object.defineProperty(style, 'gridTemplateRows', { value: rows, configurable: true });
        }

        return style;
    });
};

const drag = (element: Element, from: [number, number], to: [number, number]): void => {
    fireEvent.pointerDown(element, { button: 0, clientX: from[0], clientY: from[1] });
    fireEvent.pointerMove(window, { clientX: to[0], clientY: to[1] });
};

afterEach(() => vi.restoreAllMocks());

describe('LayoutEditor', () => {
    it('keeps the grid’s settings behind their button, which opens and closes them and stores nothing', async () => {
        const { user, writeCount } = renderEditor(<LayoutEditor />, cardsOverPicture);
        const settings = (): HTMLElement | null => screen.queryByRole('region', { name: 'Page grid' });
        const toggle = screen.getByRole('button', { name: 'Grid settings' });

        expect(settings()).not.toBeInTheDocument();
        expect(toggle).toHaveAttribute('aria-pressed', 'false');

        await openGrid(user);
        expect(toggle).toHaveAttribute('aria-pressed', 'true');
        expect(settings()).toHaveTextContent('On desktop screens.');

        // They are one screen's, and stay open beside a selected item
        await user.click(screen.getByRole('button', { name: 'Phone' }));
        expect(settings()).toHaveTextContent('On phone screens.');
        await user.click(screen.getByRole('group', { name: /^Backdrop/ }));
        expect(settings()).toBeInTheDocument();
        expect(screen.getByRole('region', { name: 'Selected item' })).toBeInTheDocument();

        await openGrid(user);
        expect(settings()).not.toBeInTheDocument();
        expect(writeCount()).toBe(0);
    });

    it('offers full screen only where something can show it', async () => {
        const onFullScreen = vi.fn();
        const { user, writeCount, rerender, sdk } = renderEditor(<LayoutEditor />, cardsOverPicture);

        expect(screen.queryByRole('button', { name: 'Full screen' })).not.toBeInTheDocument();

        rerender(
            <FieldSdkProvider sdk={sdk}>
                <LayoutEditor onFullScreen={onFullScreen} />
            </FieldSdkProvider>,
        );
        await user.click(screen.getByRole('button', { name: 'Full screen' }));

        expect(onFullScreen).toHaveBeenCalledTimes(1);
        expect(writeCount()).toBe(0);
    });

    it.each([
        ['an empty field', undefined],
        ['the hero', hero],
        ['three features', threeFeatures],
        ['cards over a picture', cardsOverPicture],
        ['a layout that says everything a grid can', everything],
    ])('writes nothing when %s is opened and looked at', async (_, value) => {
        const { sdk, user, writeCount } = renderEditor(<LayoutEditor />, value);

        for (const name of ['Phone', 'Tablet', 'Desktop']) {
            await user.click(screen.getByRole('button', { name }));
        }

        const first = screen.queryAllByRole('group', { name: /columns|^Group|picture/ })[0];

        if (first) await user.click(first);

        expect(writeCount()).toBe(0);
        expect(sdk.field.getValue()).toEqual(value);
    });

    it('moves a selected item with the arrow keys, for the screen size on show', async () => {
        const { sdk, user } = renderEditor(<LayoutEditor />, cardsOverPicture);

        await press(user, card(2), '{ArrowRight}');
        await waitFor(() => expect(sdk.field.getValue()).toEqual(withAt(2, { xl: { column: [3, 4], row: [2, 4] } })));

        await press(user, card(2), '{ArrowDown}');
        await waitFor(() => expect(sdk.field.getValue()).toEqual(withAt(2, { xl: { column: [3, 4], row: [3, 5] } })));
    });

    it('resizes the end edge with Shift and an arrow', async () => {
        const { sdk, user } = renderEditor(<LayoutEditor />, cardsOverPicture);

        await user.click(screen.getByRole('button', { name: 'Tablet' }));
        await press(user, card(2), '{Shift>}{ArrowRight}{/Shift}');

        await waitFor(() => expect(sdk.field.getValue()).toEqual(withAt(2, { md: { column: [2, 4], row: [2, 4] } })));
    });

    it('takes a place typed in the strip, and keeps what is not one to itself', async () => {
        const { sdk, user, writeCount } = renderEditor(<LayoutEditor />, cardsOverPicture);

        await user.click(card(2));

        const start = screen.getByRole('spinbutton', { name: 'Column start line' });
        const end = screen.getByRole('spinbutton', { name: 'Column end line' });

        await user.clear(start);
        await user.type(start, '3');

        expect(writeCount()).toBe(0);
        expect(start).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByRole('alert')).toHaveTextContent('From 1 to 4, start before end.');

        await user.clear(end);
        await user.type(end, '4');

        await waitFor(() => expect(sdk.field.getValue()).toEqual(withAt(2, { xl: { column: [3, 4], row: [2, 4] } })));
        expect(writeCount()).toBe(1);
        // The stored place must not take the box away from whoever is typing in it
        expect(screen.getByRole('spinbutton', { name: 'Column end line' })).toBe(end);
        expect(end).toHaveFocus();
    });

    it('drags an item by whole lines and writes once, on release', async () => {
        layOut('100px 100px 100px', '200px 100px 100px');

        const { sdk, writeCount } = renderEditor(<LayoutEditor />, cardsOverPicture);

        drag(card(2), [150, 250], [180, 260]);
        fireEvent.pointerMove(window, { clientX: 250, clientY: 250 });

        expect(screen.getByTestId('drop-preview')).toHaveStyle({ left: '200px', top: '200px', width: '100px' });
        expect(screen.getByRole('region', { name: 'Selected item' })).toHaveTextContent('Group 2');
        expect(writeCount()).toBe(0);

        fireEvent.pointerUp(window);

        await waitFor(() => expect(sdk.field.getValue()).toEqual(withAt(2, { xl: { column: [3, 4], row: [2, 4] } })));
        expect(writeCount()).toBe(1);
        expect(screen.queryByTestId('drop-preview')).not.toBeInTheDocument();
    });

    it('pulls an edge to another line', async () => {
        layOut('100px 100px 100px', '200px 100px 100px');

        const { sdk, user } = renderEditor(<LayoutEditor />, cardsOverPicture);

        await user.click(card(2));

        const top = card(2).querySelector('[data-edge="top"]')!;

        drag(top, [150, 200], [150, 10]);
        // The edge goes with the pointer, the item stays where it is
        expect(card(2).style.transform).toBe('');
        expect(card(2)).toHaveStyle({ marginTop: '-190px' });
        fireEvent.pointerUp(window);

        await waitFor(() => expect(sdk.field.getValue()).toEqual(withAt(2, { xl: { column: [2, 3], row: [1, 4] } })));
    });

    it('carries a moved item with the pointer, and lets go of it on release', async () => {
        layOut('100px 100px 100px', '200px 100px 100px');

        const { sdk } = renderEditor(<LayoutEditor />, cardsOverPicture);

        drag(card(2), [150, 250], [180, 260]);
        expect(card(2)).toHaveStyle({ transform: 'translate(30px, 10px)' });

        fireEvent.pointerMove(window, { clientX: 250, clientY: 245 });
        expect(card(2)).toHaveStyle({ transform: 'translate(100px, -5px)' });
        expect(card(1).style.transform).toBe('');

        fireEvent.pointerUp(window);

        await waitFor(() => expect(sdk.field.getValue()).toEqual(withAt(2, { xl: { column: [3, 4], row: [2, 4] } })));
        expect(card(2).style.transform).toBe('');
    });

    it('makes room under the grid only for a drag that makes a new row', async () => {
        layOut('100px 100px 100px', '200px 100px 100px');

        const { sdk, user } = renderEditor(<LayoutEditor />, cardsOverPicture);
        const room = (): Element | null => document.querySelector('[style*="padding-bottom"]');

        // Moved and resized inside the grid: nothing below the canvas may jump
        drag(card(2), [150, 250], [250, 250]);
        expect(screen.getByTestId('drop-preview')).toBeInTheDocument();
        expect(room()).toBeNull();
        fireEvent.keyDown(window, { key: 'Escape' });

        await user.click(card(2));
        drag(card(2).querySelector('[data-edge="right"]')!, [200, 250], [290, 250]);
        expect(screen.getByTestId('drop-preview')).toBeInTheDocument();
        expect(room()).toBeNull();
        fireEvent.keyDown(window, { key: 'Escape' });

        // Carried below the last row
        drag(card(2), [150, 250], [150, 420]);
        expect(room()).toHaveStyle({ paddingBottom: '48px' });
        fireEvent.pointerUp(window);

        await waitFor(() => expect(sdk.field.getValue()).toEqual(withAt(2, { xl: { column: [2, 3], row: [3, 5] } })));
        expect(room()).toBeNull();
    });

    it('writes nothing when a drag is cancelled with Escape or ends where it began', () => {
        layOut('100px 100px 100px', '200px 100px 100px');

        const { writeCount } = renderEditor(<LayoutEditor />, cardsOverPicture);

        drag(card(2), [150, 250], [250, 250]);
        fireEvent.keyDown(window, { key: 'Escape' });
        fireEvent.pointerUp(window);

        drag(card(2), [150, 250], [160, 250]);
        fireEvent.pointerUp(window);

        expect(writeCount()).toBe(0);
        expect(screen.queryByTestId('drop-preview')).not.toBeInTheDocument();
    });

    it('has no «Edit» button for a sample entry', async () => {
        const { user } = renderEditor(<LayoutEditor />, { items: [{ entry: 'text-1' }] });

        await user.click(screen.getByRole('group', { name: /^Fast/ }));

        expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    });

    it('selects a group first and then the entry in it', async () => {
        const { user } = renderEditor(<LayoutEditor />, cardsOverPicture);
        const words = (): HTMLElement => screen.getByRole('group', { name: 'Clear, in group 2' });
        const strip = (): HTMLElement => screen.getByRole('region', { name: 'Selected item' });

        await user.click(words());
        expect(strip()).toHaveTextContent('Group 2group, not an entry');
        expect(strip()).toHaveTextContent('Layerabove Backdrop');

        await user.click(words());
        expect(strip()).toHaveTextContent('Clearin group 2');
        expect(strip()).toHaveTextContent('Order2 of 2');

        await user.keyboard('{Escape}');
        expect(strip()).toHaveTextContent('group, not an entry');

        await user.click(screen.getByTestId('grid'));
        expect(screen.queryByRole('region', { name: 'Selected item' })).not.toBeInTheDocument();
    });

    it('adds an entry to the page', async () => {
        const { sdk, user } = renderEditor(<LayoutEditor />);

        await addFromMenu(user, 'Add content', /^Fast/);

        await waitFor(() => expect(sdk.field.getValue()).toStrictEqual({ items: [{ entry: 'text-1' }] }));
    });

    it('adds a group, then entries into it', async () => {
        const { sdk, user } = renderEditor(<LayoutEditor />);

        await user.click(screen.getByRole('button', { name: 'Group' }));
        await waitFor(() => expect(sdk.field.getValue()).toStrictEqual({ items: [{ items: [] }] }));
        expect(screen.getByText('Empty group')).toBeInTheDocument();

        await addFromMenu(user, 'Add to group 1', /^Green picture/);
        await addFromMenu(user, 'Add to group 1', /^Yours/);

        await waitFor(() =>
            expect(sdk.field.getValue()).toStrictEqual({
                items: [{ items: [{ entry: 'image-3' }, { entry: 'text-3' }] }],
            }),
        );
    });

    it('brings an item forward and keeps it selected', async () => {
        const { sdk, user } = renderEditor(<LayoutEditor />, cardsOverPicture);
        const [picture, one, two, three] = cardsOverPicture.items!;

        await user.click(card(2));
        await user.click(screen.getByRole('button', { name: 'Move later' }));

        await waitFor(() =>
            expect(sdk.field.getValue()).toEqual({ ...cardsOverPicture, items: [picture, one, three, two] }),
        );
        expect(screen.getByRole('button', { name: 'Move later' })).toBeDisabled();
    });

    it('removes with the Delete key and empties the field with the last item', async () => {
        const { sdk, user } = renderEditor(<LayoutEditor />, { items: [{ entry: 'text-1' }, { entry: 'text-2' }] });

        await press(user, screen.getByRole('group', { name: /^Fast/ }), '{Delete}');
        await waitFor(() => expect(sdk.field.getValue()).toStrictEqual({ items: [{ entry: 'text-2' }] }));

        await user.click(screen.getByRole('group', { name: /^Clear/ }));
        await user.click(screen.getByRole('button', { name: 'Remove' }));

        await waitFor(() => expect(sdk.field.getValue()).toBeUndefined());
    });

    it('offers the smaller screen place again only where there is one', async () => {
        const start = withAt(2, { xs: { column: [1, 2], row: [1, 2] } });
        const { sdk, user } = renderEditor(<LayoutEditor />, start);

        await user.click(card(2));
        expect(screen.queryByRole('button', { name: /Use the/ })).not.toBeInTheDocument();

        await press(user, card(2), '{ArrowRight}');
        await user.click(await screen.findByRole('button', { name: "Use the tablet's place" }));
        await waitFor(() => expect(sdk.field.getValue()).toStrictEqual(start));

        await user.click(screen.getByRole('button', { name: 'Tablet' }));
        await user.click(screen.getByRole('button', { name: "Use the phone's place" }));

        await waitFor(() =>
            expect(sdk.field.getValue()).toEqual({
                ...cardsOverPicture,
                items: cardsOverPicture.items!.map((item, index) =>
                    index === 2 ? { ...item, at: { xs: { column: [1, 2], row: [1, 2] } } } : item,
                ),
            }),
        );
    });

    it('hands an item back to the grid when no smaller screen has a place for it', async () => {
        const placed: ILayoutValue = {
            items: [{ entry: 'text-1', at: { xs: { column: [1, 2], row: [2, 3] } } }, { entry: 'text-2' }],
        };
        const { sdk, user } = renderEditor(<LayoutEditor />, placed);
        const button = (): HTMLElement | null => screen.queryByRole('button', { name: 'Let the grid place it' });

        // Desktop only inherits the place, so there is nothing to drop here
        await user.click(screen.getByRole('group', { name: /^Fast/ }));
        expect(button()).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Phone' }));
        await user.click(button()!);

        await waitFor(() =>
            expect(sdk.field.getValue()).toStrictEqual({ items: [{ entry: 'text-1' }, { entry: 'text-2' }] }),
        );
        expect(button()).not.toBeInTheDocument();
    });

    it('says why a size is not one, and stores nothing', async () => {
        const { user, writeCount } = renderEditor(<LayoutEditor />, cardsOverPicture);

        await openGrid(user);

        const share = screen.getByRole('textbox', { name: 'Size of column 1' });

        await user.clear(share);
        await user.type(share, '0');

        expect(share).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByRole('alert')).toHaveTextContent(
            'A share like 2, or a size like auto, 300px or minmax(200px, 1fr).',
        );
        expect(writeCount()).toBe(0);

        await user.tab();

        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('edits the page grid when nothing is selected', async () => {
        const { sdk, user } = renderEditor(<LayoutEditor />);

        await openGrid(user);

        const value = (): unknown => sdk.field.getValue();

        await user.click(screen.getByRole('button', { name: 'Add column' }));
        await waitFor(() => expect(value()).toStrictEqual({ grid: { xl: { columns: [1, 1] } } }));

        await user.clear(screen.getByRole('textbox', { name: 'Size of column 1' }));
        await user.type(screen.getByRole('textbox', { name: 'Size of column 1' }), '3');
        await waitFor(() => expect(value()).toStrictEqual({ grid: { xl: { columns: [3, 1] } } }));

        await user.click(screen.getByRole('button', { name: 'Add row' }));
        await waitFor(() => expect(value()).toStrictEqual({ grid: { xl: { columns: [3, 1], rows: [1] } } }));

        await user.click(screen.getByRole('button', { name: 'Remove row' }));
        await user.click(screen.getByRole('button', { name: 'Remove column' }));
        await waitFor(() => expect(value()).toStrictEqual({ grid: { xl: { columns: [3] } } }));
    });

    it('takes a size in place of a share, and keeps a share a number', async () => {
        const { sdk, user } = renderEditor(<LayoutEditor />, { grid: { xl: { columns: [1, 1] } } });

        await openGrid(user);

        const size = (): HTMLElement => screen.getByRole('textbox', { name: 'Size of column 1' });

        await user.clear(size());
        await user.type(size(), '300px');
        await waitFor(() => expect(sdk.field.getValue()).toStrictEqual({ grid: { xl: { columns: ['300px', 1] } } }));

        await user.clear(size());
        await user.type(size(), 'minmax(200px,1fr)');
        await waitFor(() =>
            expect(sdk.field.getValue()).toStrictEqual({ grid: { xl: { columns: ['minmax(200px, 1fr)', 1] } } }),
        );
        expect(screen.getByTestId('grid')).toHaveStyle({ gridTemplateColumns: 'minmax(200px, 1fr) minmax(0, 1fr)' });

        await user.clear(size());
        await user.type(size(), '2');
        await waitFor(() => expect(sdk.field.getValue()).toStrictEqual({ grid: { xl: { columns: [2, 1] } } }));
    });

    it('changes a size from the edge of the canvas', async () => {
        layOut('100px 100px', '200px');

        const { sdk, user } = renderEditor(<LayoutEditor />, { grid: { md: { columns: [1, 1] } } });
        const value = (): unknown => sdk.field.getValue();

        await user.click(screen.getByRole('button', { name: 'Column 2 size: 1fr' }));
        await user.selectOptions(await screen.findByRole('combobox', { name: 'Column 2 is' }), 'A fixed size');
        // Inherited from the tablet, changed on the desktop: the desktop gets its own list
        await waitFor(() =>
            expect(value()).toStrictEqual({ grid: { md: { columns: [1, 1] }, xl: { columns: [1, '200px'] } } }),
        );

        const box = await screen.findByRole('textbox', { name: 'Size' });

        await user.clear(box);
        expect(box).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByRole('alert')).toHaveTextContent('A length, like 300px or 20rem.');

        // A bare number is a share, not a fixed size
        await user.type(box, '2');
        expect(value()).toStrictEqual({ grid: { md: { columns: [1, 1] }, xl: { columns: [1, '200px'] } } });

        await user.type(box, '0rem');
        await waitFor(() =>
            expect(value()).toStrictEqual({ grid: { md: { columns: [1, 1] }, xl: { columns: [1, '20rem'] } } }),
        );
        expect(screen.getByRole('button', { name: 'Column 2 size: 20rem' })).toBeInTheDocument();

        await user.selectOptions(screen.getByRole('combobox', { name: 'Column 2 is' }), 'As large as its content');
        await user.selectOptions(await screen.findByRole('combobox', { name: 'Which is' }), 'Its content on one line');
        await waitFor(() =>
            expect(value()).toStrictEqual({ grid: { md: { columns: [1, 1] }, xl: { columns: [1, 'max-content'] } } }),
        );

        await user.selectOptions(screen.getByRole('combobox', { name: 'Column 2 is' }), 'Between two sizes');
        await user.clear(await screen.findByRole('textbox', { name: 'At most' }));
        await user.type(screen.getByRole('textbox', { name: 'At most' }), '2fr');
        await waitFor(() =>
            expect(value()).toStrictEqual({
                grid: { md: { columns: [1, 1] }, xl: { columns: [1, 'minmax(200px, 2fr)'] } },
            }),
        );
    });

    it('offers no size for rows that are as tall as their content, and none to change when read-only', () => {
        layOut('100px 100px', '200px');

        renderEditor(
            <LayoutEditor />,
            { grid: { xl: { columns: [1, 1] } }, items: [{ entry: 'text-1' }] },
            { isDisabled: true },
        );

        expect(screen.queryByRole('button', { name: /^Row 1 size/ })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Column 1 size: 1fr' })).toBeDisabled();
    });

    it('says where items stand, for the page and for one item, and shows it on the canvas', async () => {
        const { sdk, user } = renderEditor(<LayoutEditor />, threeFeatures);

        await openGrid(user);

        const value = (): ILayoutValue => sdk.field.getValue() as ILayoutValue;
        const group = (number: number): HTMLElement =>
            screen.getByRole('group', { name: new RegExp(`^Group ${number}\\b`) });
        const cell = (number: number): HTMLElement => group(number).parentElement!;

        await user.click(option('Items stand down their place', 'At the top'));
        expect(option('Items stand down their place', 'At the top')).toHaveAttribute('aria-pressed', 'true');
        await waitFor(() => expect(value().grid).toStrictEqual({ ...threeFeatures.grid, xl: { alignItems: 'start' } }));
        expect(cell(2).style.getPropertyValue('--stand-down')).toBe('start');

        await user.click(group(2));

        const across = (name: string): HTMLElement => option('Stands across its place', name);

        // Without a word of its own it shows the page's
        expect(option('Stands down its place', 'At the top')).toHaveAttribute('aria-pressed', 'true');
        expect(option('Stands down its place', 'Fills the height')).toHaveAttribute('aria-pressed', 'false');
        await user.click(across('In the middle'));
        await waitFor(() =>
            expect(value().items![1]).toStrictEqual({
                ...threeFeatures.items![1],
                self: { xl: { justify: 'center' } },
            }),
        );
        expect(cell(2).style.getPropertyValue('--stand-across')).toBe('center');
        expect(cell(1).style.getPropertyValue('--stand-across')).toBe('');

        // Back to what it would do anyway: its own word goes
        await user.click(across('Fills the width'));
        await waitFor(() => expect(value().items).toStrictEqual(threeFeatures.items));
    });

    it('offers no standing to an entry inside a group', async () => {
        const { user } = renderEditor(<LayoutEditor />, threeFeatures);

        // A first click selects the group, the next one the entry in it
        await user.click(screen.getByRole('group', { name: 'Fast, in group 1' }));
        expect(screen.getByRole('group', { name: 'Stands across its place' })).toBeInTheDocument();
        await user.click(screen.getByRole('group', { name: 'Fast, in group 1' }));

        expect(screen.getByRole('region', { name: 'Selected item' })).toHaveTextContent('in group 1');
        expect(screen.queryByRole('spinbutton', { name: 'Columns it covers' })).not.toBeInTheDocument();
        expect(screen.queryByRole('spinbutton', { name: 'Layer' })).not.toBeInTheDocument();
        expect(screen.queryByRole('group', { name: 'Stands across its place' })).not.toBeInTheDocument();
    });

    describe('layers', () => {
        const item = (sdk: { field: { getValue: () => unknown } }, index: number): unknown =>
            (sdk.field.getValue() as ILayoutValue).items![index];
        const layer = (): HTMLElement => screen.getByRole('spinbutton', { name: 'Layer' });
        const strip = (): HTMLElement => screen.getByRole('region', { name: 'Selected item' });

        it('send an item to an end of the pile, and offer no end it is at already', async () => {
            const { sdk, user, writeCount } = renderEditor(<LayoutEditor />, cardsOverPicture);

            await user.click(backdrop());
            expect(layer()).toHaveValue(0);
            expect(strip()).toHaveTextContent('under group 1');
            expect(screen.getByRole('button', { name: 'Send to back' })).toBeDisabled();
            // No item has a layer: the canvas gives none either, as the page will
            expect(backdrop().parentElement!.style.zIndex).toBe('');

            await user.click(screen.getByRole('button', { name: 'Bring to front' }));
            await waitFor(() =>
                expect(item(sdk, 0)).toStrictEqual({ ...cardsOverPicture.items![0], self: { xl: { layer: 1 } } }),
            );
            expect(strip()).toHaveTextContent('above group 3');
            expect(backdrop().parentElement).toHaveStyle({ zIndex: '1' });
            // Once one item has a layer, every other lies on 0
            expect(card(1).parentElement).toHaveStyle({ zIndex: '0' });
            expect(screen.getByRole('button', { name: 'Bring to front' })).toBeDisabled();
            expect(writeCount()).toBe(1);

            await user.click(screen.getByRole('button', { name: 'Send to back' }));
            await waitFor(() => expect(item(sdk, 0)).toStrictEqual(cardsOverPicture.items![0]));
        });

        it('take a typed number within the limits, and say why another text is none', async () => {
            const { sdk, user, writeCount } = renderEditor(<LayoutEditor />, {
                items: [{ entry: 'image-back', self: { xl: { layer: 9 } } }],
            });

            await user.click(backdrop());
            await user.type(layer(), '9');
            await waitFor(() =>
                expect(item(sdk, 0)).toStrictEqual({ entry: 'image-back', self: { xl: { layer: 99 } } }),
            );

            // One digit too many, and emptied: flagged and not stored
            await user.type(layer(), '9');
            expect(layer()).toHaveAccessibleDescription('A whole number from -99 to 99.');
            await user.clear(layer());
            expect(screen.getByRole('alert')).toHaveTextContent('A whole number from -99 to 99.');
            expect(writeCount()).toBe(1);

            await user.tab();
            expect(screen.queryByRole('alert')).not.toBeInTheDocument();
            expect(layer()).toHaveValue(99);
        });

        it('lift an item over everything while it is held', () => {
            layOut('100px 100px 100px', '200px 100px 100px');
            renderEditor(<LayoutEditor />, cardsOverPicture);

            fireEvent.pointerDown(card(2), { button: 0, clientX: 150, clientY: 250 });
            fireEvent.pointerMove(window, { clientX: 180, clientY: 260 });
            expect(card(2).parentElement).toHaveStyle({ zIndex: '102' });

            fireEvent.pointerUp(window);
            expect(card(2).parentElement!.style.zIndex).toBe('');
        });
    });

    it('says how items without a place fill the grid, and shows it on the canvas', async () => {
        const { sdk, user } = renderEditor(<LayoutEditor />, threeFeatures);

        await openGrid(user);

        const grid = (): unknown => (sdk.field.getValue() as ILayoutValue).grid;
        const dense = (): HTMLElement => screen.getByRole('checkbox', { name: 'Fill gaps' });

        expect(dense()).not.toBeChecked();
        await user.click(dense());
        await waitFor(() => expect(grid()).toStrictEqual({ ...threeFeatures.grid, xl: { flow: 'row dense' } }));
        expect(screen.getByTestId('grid')).toHaveStyle({ gridAutoFlow: 'row dense' });

        await user.click(option('Items without a place fill', 'By columns'));
        await waitFor(() => expect(grid()).toStrictEqual({ ...threeFeatures.grid, xl: { flow: 'column dense' } }));

        // Back to what every screen does unless told: nothing is left to store
        await user.click(dense());
        await user.click(option('Items without a place fill', 'By rows'));
        await waitFor(() => expect(grid()).toStrictEqual(threeFeatures.grid));
    });

    it('lets an item the grid places cover more than one cell, and offers that to no item with a place', async () => {
        const { sdk, user, writeCount } = renderEditor(<LayoutEditor />, threeFeatures);
        const item = (index: number): unknown => (sdk.field.getValue() as ILayoutValue).items![index];
        const columns = (): HTMLElement => screen.getByRole('spinbutton', { name: 'Columns it covers' });
        const first = screen.getByRole('group', { name: /^Group 1\b/ });

        await user.click(first);
        expect(columns()).toHaveValue(1);
        expect(first.parentElement).toHaveStyle({ gridColumn: 'auto' });

        // Emptied on the way to another number: flagged and not stored
        await user.clear(columns());
        expect(columns()).toHaveAccessibleDescription('A whole number from 1 to 24.');
        expect(writeCount()).toBe(0);

        await user.type(columns(), '2');
        await waitFor(() =>
            expect(item(0)).toStrictEqual({ ...threeFeatures.items![0], self: { xl: { spanColumns: 2 } } }),
        );
        expect(first.parentElement).toHaveStyle({ gridColumn: 'span 2' });

        await user.type(screen.getByRole('spinbutton', { name: 'Rows it covers' }), '{Backspace}3');
        await waitFor(() =>
            expect(item(0)).toStrictEqual({
                ...threeFeatures.items![0],
                self: { xl: { spanColumns: 2, spanRows: 3 } },
            }),
        );
        expect(first.parentElement).toHaveStyle({ gridRow: 'span 3' });

        // More than a grid is ever wide: flagged, not stored, and given up on leaving the box
        const writes = writeCount();

        await user.type(columns(), '5');
        expect(columns()).toHaveAccessibleDescription('A whole number from 1 to 24.');
        expect(writeCount()).toBe(writes);
        await user.tab();
        expect(columns()).toHaveValue(2);
    });

    it('offers no cover to an item that has a place', async () => {
        const { user } = renderEditor(<LayoutEditor />, cardsOverPicture);

        await user.click(screen.getByRole('group', { name: /^Backdrop/ }));

        expect(screen.getByRole('spinbutton', { name: 'Layer' })).toBeInTheDocument();
        expect(screen.queryByRole('spinbutton', { name: 'Columns it covers' })).not.toBeInTheDocument();
    });

    describe('columns as many as fit', () => {
        const are = (name: 'Custom' | 'Auto-fit'): HTMLElement => option('Columns are', name);
        const least = (): HTMLElement => screen.getByRole('textbox', { name: 'Least width of a column' });
        const grid = (sdk: { field: { getValue: () => unknown } }): unknown =>
            (sdk.field.getValue() as ILayoutValue).grid;

        it('are stored for this screen, shown on the canvas, and take the column controls away', async () => {
            const { sdk, user } = renderEditor(<LayoutEditor />, cardsOverPicture);

            await openGrid(user);

            await user.click(are('Auto-fit'));
            await waitFor(() =>
                expect(grid(sdk)).toStrictEqual({
                    ...cardsOverPicture.grid,
                    xl: { columns: { repeat: 'auto-fit', min: '240px' } },
                }),
            );
            expect(screen.getByTestId('grid').style.gridTemplateColumns).toBe(
                'repeat(auto-fit, minmax(min(240px, 100%), 1fr))',
            );
            expect(screen.queryByRole('button', { name: 'Add column' })).not.toBeInTheDocument();
            expect(screen.queryByRole('button', { name: /^Column 1 size/ })).not.toBeInTheDocument();
            expect((sdk.field.getValue() as ILayoutValue).items).toStrictEqual(cardsOverPicture.items);
        });

        it('take a least width above nothing, and say why another text is not one', async () => {
            const { sdk, user, writeCount } = renderEditor(<LayoutEditor />, repeating);

            await openGrid(user);

            await user.clear(least());

            for (const text of ['0', 'px', '{Backspace}{Backspace}{Backspace}16']) {
                await user.type(least(), text);
                expect(least()).toHaveAccessibleDescription('A length above 0, like 240px or 16rem.');
            }

            expect(writeCount()).toBe(0);

            await user.type(least(), 'rem');
            await waitFor(() =>
                expect(grid(sdk)).toStrictEqual({ xl: { columns: { repeat: 'auto-fit', min: '16rem' } } }),
            );

            // Given up: the box shows what is stored again
            await user.type(least(), 'x');
            await user.tab();
            expect(least()).toHaveValue('16rem');
        });

        it('can keep the columns that hold nothing', async () => {
            const { sdk, user } = renderEditor(<LayoutEditor />, repeating);

            await openGrid(user);

            await user.click(screen.getByRole('checkbox', { name: 'Keep empty columns' }));
            await waitFor(() =>
                expect(grid(sdk)).toStrictEqual({ xl: { columns: { repeat: 'auto-fill', min: '240px' } } }),
            );
        });

        it('leave an item with a place nothing to place it by: the grid places it', async () => {
            layOut('100px 100px', '200px');
            giveAreas();

            const { user, writeCount } = renderEditor(<LayoutEditor />, repeating);

            // It is measured, so only the mode keeps its lines out of the strip
            expect(backdrop()).toHaveAccessibleName(/columns 1 to 2/);
            expect(backdrop().parentElement).toHaveStyle({ gridColumn: 'auto', gridRow: 'auto' });

            await user.click(backdrop());
            expect(screen.queryByRole('spinbutton', { name: 'Column start line' })).not.toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Let the grid place it' })).not.toBeInTheDocument();
            expect(backdrop().querySelector('[data-edge]')).toBeNull();
            expect(screen.getByRole('spinbutton', { name: 'Columns it covers' })).toHaveValue(1);
            expect(screen.getByRole('region', { name: 'Selected item' })).toHaveTextContent(
                'To place it yourself, set Columns to Custom in the grid settings.',
            );

            await user.keyboard('{ArrowRight}{Shift>}{ArrowRight}{/Shift}');
            fireEvent.pointerDown(backdrop(), { button: 0, clientX: 50, clientY: 50 });
            fireEvent.pointerMove(window, { clientX: 150, clientY: 50 });
            expect(screen.queryByTestId('drop-preview')).not.toBeInTheDocument();
            fireEvent.pointerUp(window);
            expect(writeCount()).toBe(0);
        });

        it('become a list of the columns that hold something, in equal shares', async () => {
            // Three columns of cards, and three that are there with no width
            layOut('100px 100px 100px 0px 0px 0px', '200px');

            const { sdk, user } = renderEditor(<LayoutEditor />, {
                grid: { xs: { columns: { repeat: 'auto-fit', min: '100px' } } },
                items: threeFeatures.items,
            });

            await openGrid(user);

            await user.click(are('Custom'));
            await waitFor(() =>
                expect(grid(sdk)).toStrictEqual({
                    xs: { columns: { repeat: 'auto-fit', min: '100px' } },
                    xl: { columns: [1, 1, 1] },
                }),
            );
        });

        it('give way to the list a smaller screen has, which comes back as it was', async () => {
            const { sdk, user } = renderEditor(<LayoutEditor />, cardsOverPicture);

            await openGrid(user);

            await user.click(are('Auto-fit'));
            await waitFor(() => expect(grid(sdk)).toHaveProperty('xl'));
            await user.click(are('Custom'));
            await waitFor(() => expect(grid(sdk)).toStrictEqual(cardsOverPicture.grid));
        });
    });

    describe('read-only', () => {
        it('disables every control of the grid’s settings, which can still be opened and read', async () => {
            const { user } = renderEditor(<LayoutEditor />, repeating, { isDisabled: true });

            await openGrid(user);

            const strip = within(screen.getByRole('region', { name: 'Page grid' }));
            const controls = ['button', 'textbox', 'checkbox'].flatMap((role) => strip.getAllByRole(role));

            expect(controls).toHaveLength(19);
            controls.forEach((control) => expect(control).toBeDisabled());
        });

        it('disables every control of an item’s strip', async () => {
            const { user } = renderEditor(<LayoutEditor />, threeFeatures, { isDisabled: true });

            await user.click(screen.getByRole('group', { name: /^Group 1\b/ }));

            const strip = within(screen.getByRole('region', { name: 'Selected item' }));
            const controls = ['button', 'spinbutton'].flatMap((role) => strip.getAllByRole(role));

            expect(controls).toHaveLength(16);
            controls.forEach((control) => expect(control).toBeDisabled());
        });
    });

    it('stores a gap for the screen size it is typed on, and shows it on larger ones', async () => {
        const { sdk, user } = renderEditor(<LayoutEditor />);

        await openGrid(user);

        const value = (): unknown => sdk.field.getValue();
        const gap = (between: string): HTMLElement => screen.getByRole('textbox', { name: `Gap between ${between}` });

        await user.click(screen.getByRole('button', { name: 'Tablet' }));
        await user.type(gap('columns'), '24px');
        await waitFor(() => expect(value()).toStrictEqual({ grid: { md: { columnGap: '24px' } } }));

        await user.click(screen.getByRole('button', { name: 'Desktop' }));
        expect(gap('columns')).toHaveValue('24px');
        expect(screen.getByTestId('grid').style.getPropertyValue('--gap-column')).toBe('24px');

        await user.type(gap('rows'), '1.5rem');
        await waitFor(() =>
            expect(value()).toStrictEqual({ grid: { md: { columnGap: '24px' }, xl: { rowGap: '1.5rem' } } }),
        );

        // Emptied: this screen has none of its own any more
        await user.clear(gap('rows'));
        await waitFor(() => expect(value()).toStrictEqual({ grid: { md: { columnGap: '24px' } } }));

        await user.click(screen.getByRole('button', { name: 'Tablet' }));
        await user.clear(gap('columns'));
        await waitFor(() => expect(value()).toBeUndefined());
    });

    it('says why a gap is not a length, and keeps the last one that was', async () => {
        const { sdk, user, writeCount } = renderEditor(<LayoutEditor />, { grid: { xl: { rowGap: '8px' } } });

        await openGrid(user);

        const gap = screen.getByRole('textbox', { name: 'Gap between rows' });

        // On the way from 8px to 8pt, which is no length the layout stores
        await user.type(gap, '{Backspace}t');

        expect(gap).toHaveValue('8pt');
        expect(gap).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByRole('alert')).toHaveTextContent('A length, like 16px or 1.5rem.');
        expect(sdk.field.getValue()).toStrictEqual({ grid: { xl: { rowGap: '8px' } } });
        expect(writeCount()).toBe(0);

        await user.tab();

        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        expect(gap).toHaveValue('8px');
    });

    it('lets nothing be changed when read-only', async () => {
        const { user, writeCount } = renderEditor(<LayoutEditor />, cardsOverPicture, { isDisabled: true });

        await openGrid(user);

        expect(screen.getByRole('button', { name: 'Add content' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Group' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Add column' })).toBeDisabled();
        expect(screen.getByRole('textbox', { name: 'Size of row 1' })).toBeDisabled();

        await press(user, card(2), '{ArrowRight}{Delete}');
        drag(card(2), [0, 0], [300, 300]);
        fireEvent.pointerUp(window);

        const strip = within(screen.getByRole('region', { name: 'Selected item' }));

        for (const control of [...strip.getAllByRole('button'), ...strip.getAllByRole('spinbutton')]) {
            expect(control).toBeDisabled();
        }

        expect(card(2).querySelector('[data-edge]')).toBeNull();
        expect(writeCount()).toBe(0);
    });

    it('keeps an entry it does not know', async () => {
        const value = { items: [{ entry: 'gone' }, { entry: 'text-1' }] };
        const { sdk, user } = renderEditor(<LayoutEditor />, value);

        expect(screen.getByText('Unknown entry')).toBeInTheDocument();

        await user.click(screen.getByRole('group', { name: /^Fast/ }));
        await user.click(screen.getByRole('button', { name: 'Move earlier' }));

        await waitFor(() => expect(sdk.field.getValue()).toEqual({ items: [{ entry: 'text-1' }, { entry: 'gone' }] }));
    });

    it('leaves a value that is not a layout alone until asked to start again', async () => {
        const foreign = { rows: [['a']], headerRow: true, headerColumn: false };
        const { sdk, user, writeCount } = renderEditor(<LayoutEditor />, foreign);

        expect(screen.queryByTestId('grid')).not.toBeInTheDocument();
        expect(writeCount()).toBe(0);
        expect(sdk.field.getValue()).toEqual(foreign);

        await user.click(screen.getByRole('button', { name: 'Start again' }));

        await waitFor(() => expect(sdk.field.getValue()).toBeUndefined());
        expect(screen.getByTestId('grid')).toBeInTheDocument();
    });

    it('forgets the selection when another value arrives', async () => {
        const { sdk, user } = renderEditor(<LayoutEditor />, cardsOverPicture);

        await user.click(card(2));
        act(() => sdk.emitExternalValue(hero));

        expect(screen.queryByRole('region', { name: 'Selected item' })).not.toBeInTheDocument();
    });
});
