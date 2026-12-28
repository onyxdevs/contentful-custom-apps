import { Button, Flex, Note, Paragraph } from '@contentful/f36-components';
import { useEffect, useRef, useState, type ReactElement } from 'react';

import { useFieldValue } from '@custom-apps/shared';
import type { IGridPlace, ILayoutValue, TBreakpoint, TGridTrack, TLayoutItem } from '@custom-apps/types';

import { Canvas } from './components/Canvas';
import { GridStrip, ItemStrip } from './components/Strip';
import { SCREENS, Toolbar } from './components/Toolbar';
import { entryName, sampleEntries } from './entries';
import { groupNumber, layerText } from './layout/describe';
import {
    addEntry,
    addGroup,
    addTrack,
    alignItem,
    alignItems,
    orderItem,
    raise,
    removeItem,
    removeTrack,
    setFlow,
    setColumnsMode,
    setGridSetting,
    setLayer,
    setSpan,
    setPlace,
    setTrack,
} from './layout/edits';
import type { IItemPath, TAxis } from './layout/edits.types';
import { placeOf } from './layout/geometry';
import { isLayout } from './layout/isLayout';
import { fallbackSource, isGroup, layersOf, resolvePlace, resolveSelf, resolveTracks } from './layout/resolve';
import { equalShares, isRepeating, listedColumns } from './layout/track';
import styles from './LayoutEditor.module.css';
import type { ILayoutEditorProps } from './LayoutEditor.types';
import { useGridMeasure } from './useGridMeasure';

export function LayoutEditor({ entries = sampleEntries, onFullScreen }: ILayoutEditorProps): ReactElement {
    const { value: stored, setValue: store, isDisabled } = useFieldValue<unknown>();
    const [breakpoint, setBreakpoint] = useState<TBreakpoint>('xl');
    const [selected, setSelected] = useState<IItemPath>();
    const [isGridOpen, setGridOpen] = useState(false);
    const [grid, setGrid] = useState<HTMLDivElement | null>(null);
    const measure = useGridMeasure(grid);
    const written = useRef(stored);
    const latestAdd = useRef<(ids: readonly string[], into?: number) => void>(() => {});

    // A value this editor did not write (another tab, a loaded sample) holds other items
    useEffect(() => {
        if (stored !== written.current) {
            written.current = stored;
            setSelected(undefined);
        }
    }, [stored]);

    const isForeign = stored !== undefined && !isLayout(stored);
    const value = isForeign ? undefined : (stored as ILayoutValue | undefined);

    const save = (next: ILayoutValue | undefined): void => {
        // An edit that changes nothing hands the same value back: nothing is written for it
        if (next === stored) return;

        written.current = next;
        store(next);
    };

    /** Adds entries to the page, or to the group at `into`, and selects where they went. */
    const add = (ids: readonly string[], into?: number): void => {
        if (isForeign || isDisabled || ids.length === 0) return;

        const items = value?.items ?? [];
        const target = into !== undefined && items[into] && isGroup(items[into]) ? into : undefined;

        save(ids.reduce((next, id) => addEntry(next, id, target), value));
        setSelected({ index: target ?? items.length });
    };

    // A picker answers later: the entries go into the layout as it is by then
    latestAdd.current = add;

    if (isForeign) {
        return (
            <Note variant="warning" title="This field holds something else">
                <Paragraph marginBottom="spacingXs">
                    Its value is not a page layout. It stays as it is unless you start again, which empties the field.
                </Paragraph>
                <Button size="small" isDisabled={isDisabled} onClick={() => save(undefined)}>
                    Start again
                </Button>
            </Note>
        );
    }

    const items = value?.items ?? [];
    const tracks = resolveTracks(value?.grid, breakpoint);
    // Columns that are as many as fit have no lines to name: there the grid places every item
    const repeat = isRepeating(tracks.columns) ? tracks.columns : undefined;
    const list = listedColumns(tracks.columns);
    const placeAt = (item: TLayoutItem): IGridPlace | undefined =>
        repeat ? undefined : resolvePlace(item.at, breakpoint);
    const places = items.map((item, index) => {
        const area = measure?.areas[index];

        return placeAt(item) ?? (area && measure && placeOf(area, measure.columns, measure.rows));
    });

    // Tracks on screen: listed ones, ones CSS grid added, and ones a place asks for
    const columnCount = Math.max(
        1,
        list?.length ?? 0,
        (measure?.columns.length ?? 1) - 1,
        ...places.map((place) => (place?.column[1] ?? 1) - 1),
    );
    const rowCount = Math.max(
        tracks.rows?.length ?? 0,
        items.length > 0 ? (measure?.rows.length ?? 1) - 1 : 0,
        ...places.map((place) => (place?.row[1] ?? 1) - 1),
    );
    const bounds = { columns: columnCount, rows: rowCount };
    // Columns that are as many as fit and hold nothing are there with no width
    const filledColumns = (measure?.columns ?? []).filter(
        (line, index, lines) => index > 0 && line > lines[index - 1]!,
    ).length;
    const columns = list ?? equalShares(repeat ? 0 : columnCount);
    const rows = tracks.rows ?? [];

    /** Where items stand unless they say otherwise. */
    const stands = { justify: tracks.justifyItems ?? 'stretch', align: tracks.alignItems ?? 'stretch' } as const;
    const item = selected && items[selected.index];
    const child = item && selected.child !== undefined && isGroup(item) ? item.items[selected.child] : undefined;
    const selection: IItemPath | undefined = item && {
        index: selected.index,
        ...(child && { child: selected.child }),
    };
    const group = item && isGroup(item) ? groupNumber(items, selected.index) : undefined;

    /** An entry's title, or «group 2»: how the layer line points at another item. */
    const pointAt = (index: number): string => {
        const other = items[index]!;

        if (isGroup(other)) return `group ${groupNumber(items, index)}`;

        const entry = entries.find(other.entry);

        return typeof entry === 'object' ? entry.title : entryName(entry).toLowerCase();
    };

    const remove = (path: IItemPath): void => {
        save(removeItem(value, path));
        setSelected(path.child === undefined ? undefined : { index: path.index });
        grid?.closest<HTMLElement>('[role="region"]')?.focus({ preventScroll: true });
    };

    const renderItemStrip = (): ReactElement | undefined => {
        if (!item || !selection) return undefined;

        const { index } = selection;
        const entryId = child?.entry ?? (isGroup(item) ? undefined : item.entry);
        const entry = entryId === undefined ? undefined : entries.find(entryId);
        const known = typeof entry === 'object' ? entry : undefined;
        const edit = entries.edit;
        const siblings = child && isGroup(item) ? item.items.length : items.length;
        const position = selection.child ?? index;
        const source = fallbackSource(item.at, breakpoint);
        const fallback = source && (source === 'xs' || source === 'sm' ? 'phone' : 'tablet');
        const dropLabel =
            child || repeat || !item.at?.[breakpoint]
                ? undefined
                : fallback
                  ? `Use the ${fallback}'s place`
                  : 'Let the grid place it';

        const self = resolveSelf(item.self, breakpoint);
        const layers = layersOf(items, breakpoint);

        const order = (step: 1 | -1): void => {
            save(orderItem(value, selection, step));
            setSelected(
                selection.child === undefined ? { index: index + step } : { index, child: selection.child + step },
            );
        };

        return (
            <ItemStrip
                placeKey={`${index} ${breakpoint}`}
                name={entryId === undefined ? `Group ${group}` : entryName(entry)}
                kind={
                    child
                        ? `in group ${group}`
                        : entryId === undefined
                          ? 'group, not an entry'
                          : (known?.contentType ?? entryId)
                }
                place={child || repeat ? undefined : places[index]}
                stands={
                    child ? undefined : { justify: self.justify ?? stands.justify, align: self.align ?? stands.align }
                }
                span={child || placeAt(item) ? undefined : { columns: self.spanColumns ?? 1, rows: self.spanRows ?? 1 }}
                onSpan={(axis, count) => save(setSpan(value, index, breakpoint, axis, count))}
                layer={child ? undefined : layers[index]}
                onLayer={(layer) => save(setLayer(value, index, breakpoint, layer))}
                onRaise={(to) => save(raise(value, index, breakpoint, to))}
                canRaise={{
                    front: raise(value, index, breakpoint, 'front') !== value,
                    back: raise(value, index, breakpoint, 'back') !== value,
                }}
                hint={
                    repeat && !child
                        ? 'The screen says how many columns fit here, so the grid places this item. To place it yourself, set Columns to Custom in the grid settings.'
                        : undefined
                }
                onAlign={(key, align) => save(alignItem(value, index, breakpoint, key, align))}
                bounds={bounds}
                standing={
                    child
                        ? { label: 'Order', text: `${position + 1} of ${siblings}` }
                        : { label: 'Layer', text: layerText(places, layers, index, pointAt) }
                }
                canGoBack={position > 0}
                canGoForward={position < siblings - 1}
                dropLabel={dropLabel}
                onEdit={known && edit && (() => void edit(known.id))}
                isDisabled={isDisabled}
                onPlace={(place) => save(setPlace(value, index, breakpoint, place))}
                onDropPlace={() => save(setPlace(value, index, breakpoint, undefined))}
                onOrder={order}
                onRemove={() => remove(selection)}
            />
        );
    };

    const shares = (axis: TAxis): readonly TGridTrack[] => (axis === 'columns' ? columns : rows);
    /** Rows that are not listed yet start from the ones on screen. */
    const listed = (axis: TAxis): readonly TGridTrack[] =>
        axis === 'columns' || tracks.rows ? shares(axis) : equalShares(rowCount);

    return (
        <Flex className={styles.editor} flexDirection="column" gap="spacingS">
            <Toolbar
                breakpoint={breakpoint}
                onBreakpoint={setBreakpoint}
                entries={entries}
                group={group}
                isDisabled={isDisabled}
                onAddEntry={(id) => add([id], group ? selection!.index : undefined)}
                onChooseEntries={() => {
                    const into = group ? selection!.index : undefined;

                    void entries.choose?.().then((ids) => latestAdd.current(ids, into));
                }}
                onAddGroup={() => {
                    save(addGroup(value));
                    setSelected({ index: items.length });
                }}
                onFullScreen={onFullScreen}
                isGridOpen={isGridOpen}
                onGrid={() => setGridOpen((isOpen) => !isOpen)}
            />

            {isGridOpen && (
                <GridStrip
                    key={breakpoint}
                    screen={SCREENS.find((screen) => screen.breakpoint === breakpoint)?.label ?? breakpoint}
                    columns={columns}
                    rows={rows}
                    columnGap={tracks.columnGap}
                    rowGap={tracks.rowGap}
                    stands={stands}
                    repeat={repeat}
                    onRepeat={(next) => save(setGridSetting(value, breakpoint, 'columns', next))}
                    // Back to a list: the columns that hold something on screen now
                    onMode={(mode) => save(setColumnsMode(value, breakpoint, mode, filledColumns))}
                    flow={tracks.flow ?? 'row'}
                    onFlow={(flow) => save(setFlow(value, breakpoint, flow))}
                    onSetting={(key, setting) => save(setGridSetting(value, breakpoint, key, setting))}
                    onAlign={(key, align) => save(alignItems(value, breakpoint, key, align))}
                    // The only row listed by a smaller screen cannot be unlisted from here
                    canRemoveRow={rows.length > 1 || value?.grid?.[breakpoint]?.rows !== undefined}
                    isDisabled={isDisabled}
                    onTrack={(axis, index, share) =>
                        save(setTrack(value, breakpoint, axis, shares(axis), index, share))
                    }
                    onAdd={(axis) => save(addTrack(value, breakpoint, axis, listed(axis)))}
                    onRemove={(axis) => save(removeTrack(value, breakpoint, axis, shares(axis)))}
                />
            )}

            <Canvas
                breakpoint={breakpoint}
                tracks={tracks}
                sizes={{ columns, rows }}
                onTrack={(axis, index, track) => save(setTrack(value, breakpoint, axis, shares(axis), index, track))}
                items={items}
                places={places}
                bounds={bounds}
                measure={measure}
                grid={grid}
                gridRef={setGrid}
                entries={entries}
                selection={selection}
                isDisabled={isDisabled}
                onSelect={setSelected}
                onPlace={(index, place) => {
                    save(setPlace(value, index, breakpoint, place));
                    setSelected({ index });
                }}
                onRemove={remove}
            />

            {renderItemStrip()}
        </Flex>
    );
}
