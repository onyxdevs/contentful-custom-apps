import { Flex, Text } from '@contentful/f36-components';
import { useEffect, type CSSProperties, type KeyboardEvent, type ReactElement } from 'react';

import { entryName } from '../entries';
import { groupNumber, spokenPlace } from '../layout/describe';
import { movePlace, resizePlace } from '../layout/edits';
import type { IItemPath, TEdge } from '../layout/edits.types';
import { isGroup, placeIn, resolveSelf } from '../layout/resolve';
import { isLayered, toArea, toColumns, toTracks } from '../layout/toCss';
import { isRepeating } from '../layout/track';
import styles from '../LayoutEditor.module.css';
import type { ICanvasProps } from './Canvas.types';
import { EntryTile } from './EntryTile';
import { TrackSize } from './TrackSize';
import { NEW_ROW_HEIGHT, useDrag } from './useDrag';
import { useDropAnimation } from './useDropAnimation';

const EDGES: readonly TEdge[] = ['left', 'right', 'top', 'bottom'];

/** What an arrow key does: move by a line, or with Shift pull the end edge. */
const ARROWS: Readonly<Record<string, { columns: number; rows: number }>> = {
    ArrowLeft: { columns: -1, rows: 0 },
    ArrowRight: { columns: 1, rows: 0 },
    ArrowUp: { columns: 0, rows: -1 },
    ArrowDown: { columns: 0, rows: 1 },
};

/** What is left of an item whose edge is pulled all the way across it, in pixels. */
const SMALLEST = 24;

/** Over every layer an item can have, and over what the canvas draws itself (see `.sheet`). */
const HELD_LAYER = 102;

/** Room a row share gets, so that the shares can be seen. */
const ROW_HEIGHT_REM = 9.5;

export function Canvas(props: ICanvasProps): ReactElement {
    const { breakpoint, tracks, sizes, items, places, bounds, measure, grid, entries, selection, isDisabled } = props;
    const { onSelect, onPlace, onTrack, onRemove, gridRef } = props;
    const { preview, press, cancel } = useDrag({ grid, measure, bounds, onPlace });
    // Columns that are as many as fit have no lines to put an item on: nothing is moved or pulled there
    const isRepeat = isRepeating(tracks.columns);
    const canPlace = !isDisabled && !isRepeat;
    // As on the page: once one item has a layer, every other lies on layer 0
    const hasLayers = isLayered(items);

    // A drag must not land on a layout that changed under it
    useEffect(cancel, [items, breakpoint, isDisabled]);
    useDropAnimation(grid, preview);

    // Columns that are as many as fit and hold nothing have no width: their lines would pile up on one spot
    const columns = (measure?.columns ?? []).filter(
        (line, index, lines) => !isRepeat || index === 0 || line > lines[index - 1]!,
    );
    const rows = measure?.rows ?? [];
    const width = columns.at(-1) ?? 0;
    const height = rows.at(-1) ?? 0;

    const handleKey = (event: KeyboardEvent<HTMLElement>, path: IItemPath): void => {
        if (event.target !== event.currentTarget) return;

        const { index, child } = path;
        const arrow = ARROWS[event.key];
        const place = places[index];

        if (event.key === 'Escape') {
            event.preventDefault();
            onSelect(child === undefined ? undefined : { index });
        } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onSelect(path);
        } else if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault();

            if (!isDisabled) onRemove(path);
        } else if (arrow && child === undefined) {
            event.preventDefault();
            onSelect(path);

            if (!canPlace || !place) return;

            const next = event.shiftKey
                ? resizePlace(
                      place,
                      arrow.columns ? 'right' : 'bottom',
                      arrow.columns ? place.column[1] + arrow.columns : place.row[1] + arrow.rows,
                      bounds,
                  )
                : movePlace(place, arrow.columns, arrow.rows, bounds);

            if (JSON.stringify(next) !== JSON.stringify(place)) onPlace(index, next);
        }
    };

    const nameOf = (id: string): string => entryName(entries.find(id));

    /** What the actions menu of an entry's tile offers. */
    const actionsOf = (id: string, path: IItemPath): { onEdit?: () => void; onRemove?: () => void } => {
        const entry = entries.find(id);
        const edit = entries.edit;

        return {
            onEdit: typeof entry === 'object' && edit ? () => void edit(entry.id) : undefined,
            onRemove: isDisabled ? undefined : () => onRemove(path),
        };
    };

    /**
     * A pulled edge goes with the pointer too: a margin on that side stretches or shrinks the item in
     * its cell. It stops short of nothing, so the item cannot be turned inside out.
     */
    const stretch = (
        pull: NonNullable<typeof preview>['pull'],
        place: (typeof places)[number],
    ): CSSProperties | undefined => {
        if (!pull || !place) return undefined;

        const isColumn = pull.edge === 'left' || pull.edge === 'right';
        const lines = isColumn ? columns : rows;
        const [from, to] = isColumn ? place.column : place.row;
        const most = Math.max(0, (lines[to - 1] ?? 0) - (lines[from - 1] ?? 0) - SMALLEST);
        const isStart = pull.edge === 'left' || pull.edge === 'top';
        // On the side of the edge: a negative margin grows the item past its cell
        const margin = isStart ? Math.min(pull.by, most) : Math.min(-pull.by, most);
        const side = ({ left: 'marginLeft', right: 'marginRight', top: 'marginTop', bottom: 'marginBottom' } as const)[
            pull.edge
        ];

        return { [side]: margin };
    };

    // Room under the grid for the row a drag is about to make. Any other drag leaves the page as it is,
    // so that nothing below the canvas jumps while an item is only moved or resized inside the grid.
    const isNewRow = preview !== undefined && rows[preview.place.row[1] - 1] === undefined;

    const ghost = preview && {
        left: columns[preview.place.column[0] - 1] ?? 0,
        right: columns[preview.place.column[1] - 1] ?? width,
        top: rows[preview.place.row[0] - 1] ?? height,
        bottom: rows[preview.place.row[1] - 1] ?? height + NEW_ROW_HEIGHT,
    };

    return (
        <div
            className={`${styles.stage} ${styles[breakpoint] ?? ''}`}
            role="region"
            aria-label="Page canvas"
            tabIndex={-1}
            onPointerDown={(event) => {
                const target = event.target as Element;

                // A menu is drawn elsewhere in the page, and still React hands its events up to here
                if (event.currentTarget.contains(target) && !target.closest('[data-item]')) onSelect(undefined);
            }}
        >
            <div className={styles.frame} style={isNewRow ? { paddingBottom: NEW_ROW_HEIGHT } : undefined}>
                <div className={styles.sheet}>
                    <div
                        ref={gridRef}
                        className={styles.grid}
                        data-testid="grid"
                        style={{
                            // Half the page's gap on each side of a grid line, which so stays where two tracks meet
                            ...({ '--gap-column': tracks.columnGap, '--gap-row': tracks.rowGap } as CSSProperties),
                            gridTemplateColumns: tracks.columns && toColumns(tracks.columns),
                            gridTemplateRows: tracks.rows && toTracks(tracks.rows),
                            gridAutoFlow: tracks.flow,
                            minHeight: tracks.rows
                                ? `${tracks.rows.length * ROW_HEIGHT_REM}rem`
                                : items.length === 0
                                  ? '12rem'
                                  : undefined,
                        }}
                    >
                        {items.map((item, index) => {
                            const stored = placeIn(tracks, item, breakpoint);
                            const isSelected = selection?.index === index;
                            const isItself = isSelected && selection.child === undefined;
                            const group = isGroup(item) ? groupNumber(items, index) : undefined;
                            const name = isGroup(item) ? `Group ${group}` : nameOf(item.entry);
                            // A moved item goes with the pointer; where it will land is the dashed preview
                            const carried = preview?.index === index ? preview.offset : undefined;
                            const pulled = preview?.index === index ? stretch(preview.pull, places[index]) : undefined;
                            const self = resolveSelf(item.self, breakpoint);
                            const area = toArea(stored, self);
                            const style = {
                                gridColumn: area.column,
                                gridRow: area.row,
                                '--stand-across': self.justify ?? tracks.justifyItems,
                                '--stand-down': self.align ?? tracks.alignItems,
                                // What is held lies over everything while it is held
                                zIndex: carried || pulled ? HELD_LAYER : hasLayers ? (self.layer ?? 0) : undefined,
                            } as CSSProperties;

                            return (
                                <div key={index} className={styles.cell} style={style}>
                                    <div
                                        data-item={index}
                                        role="group"
                                        tabIndex={0}
                                        aria-label={`${name}${spokenPlace(places[index])}`}
                                        aria-current={isItself || undefined}
                                        className={`${styles.item} ${group ? styles.group : ''} ${isItself ? styles.selected : ''} ${canPlace ? styles.draggable : ''} ${carried ? styles.dragging : ''}`}
                                        style={
                                            carried
                                                ? { transform: `translate(${carried.x}px, ${carried.y}px)` }
                                                : pulled
                                        }
                                        onKeyDown={(event) => handleKey(event, { index })}
                                        onPointerDown={(event) => {
                                            const element = event.currentTarget;

                                            // The actions menu and its button take their own presses
                                            if (
                                                !element.contains(event.target as Node) ||
                                                (event.target as Element).closest('button')
                                            ) {
                                                return;
                                            }
                                            const inner = (event.target as Element).closest<HTMLElement>(
                                                '[data-child]',
                                            );

                                            // Stops text selection and the browser's own drag of the content
                                            event.preventDefault();
                                            element.focus({ preventScroll: true });
                                            press(event, {
                                                index,
                                                origin: canPlace ? places[index] : undefined,
                                                onDragStart: () => onSelect({ index }),
                                                onClick: () => {
                                                    // A first click selects the group, the next one an entry in it
                                                    if (inner && isSelected) {
                                                        inner.focus({ preventScroll: true });
                                                        onSelect({ index, child: Number(inner.dataset.child) });
                                                    } else {
                                                        onSelect({ index });
                                                    }
                                                },
                                            });
                                        }}
                                    >
                                        {isGroup(item) ? (
                                            <>
                                                {item.items.map(({ entry }, child) => (
                                                    <div
                                                        key={child}
                                                        data-child={child}
                                                        role="group"
                                                        tabIndex={isSelected ? 0 : -1}
                                                        aria-label={`${nameOf(entry)}, in group ${group}`}
                                                        aria-current={
                                                            (isSelected && selection.child === child) || undefined
                                                        }
                                                        className={`${styles.child} ${isSelected && selection.child === child ? styles.selected : ''}`}
                                                        onKeyDown={(event) => handleKey(event, { index, child })}
                                                    >
                                                        <EntryTile
                                                            id={entry}
                                                            entry={entries.find(entry)}
                                                            {...actionsOf(entry, { index, child })}
                                                        />
                                                    </div>
                                                ))}
                                                {item.items.length === 0 && (
                                                    <Flex
                                                        className={styles.emptyGroup}
                                                        flexGrow={1}
                                                        alignItems="center"
                                                        justifyContent="center"
                                                        paddingTop="spacingS"
                                                        paddingBottom="spacingS"
                                                        paddingLeft="spacing2Xs"
                                                        paddingRight="spacing2Xs"
                                                    >
                                                        <Text fontColor="gray500">Empty group</Text>
                                                    </Flex>
                                                )}
                                            </>
                                        ) : (
                                            <EntryTile
                                                id={item.entry}
                                                entry={entries.find(item.entry)}
                                                {...actionsOf(item.entry, { index })}
                                            />
                                        )}

                                        {isItself &&
                                            canPlace &&
                                            EDGES.map((edge) => (
                                                <span
                                                    key={edge}
                                                    aria-hidden
                                                    data-edge={edge}
                                                    className={`${styles.handle} ${styles[edge]}`}
                                                    onPointerDown={(event) => {
                                                        event.preventDefault();
                                                        event.stopPropagation();
                                                        press(event, { index, edge, origin: places[index] });
                                                    }}
                                                />
                                            ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div aria-hidden>
                        {columns.map((x, line) => (
                            <span key={`c${line}`}>
                                <span className={styles.columnLine} style={{ left: x, height }} />
                                <span className={styles.columnNumber} style={{ left: x }}>
                                    {line + 1}
                                </span>
                            </span>
                        ))}
                        {rows.map((y, line) => (
                            <span key={`r${line}`}>
                                <span className={styles.rowLine} style={{ top: y, width }} />
                                <span className={styles.rowNumber} style={{ top: y }}>
                                    {line + 1}
                                </span>
                            </span>
                        ))}
                    </div>

                    {(['columns', 'rows'] as const).map((axis) => {
                        const lines = axis === 'columns' ? columns : rows;

                        return sizes[axis].map((track, index) => {
                            const [from, to] = [lines[index], lines[index + 1]];

                            // A track the browser has not laid out has no edge to stand on
                            return from === undefined || to === undefined ? undefined : (
                                <TrackSize
                                    key={`${axis} ${index}`}
                                    axis={axis}
                                    index={index}
                                    track={track}
                                    middle={(from + to) / 2}
                                    isDisabled={isDisabled}
                                    onChange={(next) => onTrack(axis, index, next)}
                                />
                            );
                        });
                    })}

                    {ghost && (
                        <div
                            className={styles.ghost}
                            data-testid="drop-preview"
                            style={{
                                left: ghost.left,
                                top: ghost.top,
                                width: ghost.right - ghost.left,
                                height: ghost.bottom - ghost.top,
                            }}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}
