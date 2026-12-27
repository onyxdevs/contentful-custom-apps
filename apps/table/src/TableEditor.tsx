import {
    Button,
    CopyButton,
    Flex,
    IconButton,
    ModalConfirm,
    Switch,
    Text,
    TextInput,
    Tooltip,
} from '@contentful/f36-components';
import { CopySimpleIcon, DownloadSimpleIcon, PlusIcon, XIcon } from '@contentful/f36-icons';
import { Fragment, useState, type ReactElement } from 'react';

import { EditorAccordion, useFieldValue } from '@custom-apps/shared';
import type { ITableValue } from '@custom-apps/types';

import { PasteModal } from './PasteModal';
import {
    addColumn,
    addRow,
    columnCount,
    columnHasContent,
    duplicateRow,
    removeColumn,
    removeRow,
    rowHasContent,
    setCell,
    toRectangle,
    toTableValue,
} from './tableData';
import styles from './TableEditor.module.css';

type TPendingRemoval = { kind: 'row' | 'column'; index: number };

export function TableEditor(): ReactElement {
    const { value, setValue, isDisabled } = useFieldValue<ITableValue>();
    const [pendingRemoval, setPendingRemoval] = useState<TPendingRemoval | undefined>();
    const [isPasteModalShown, setIsPasteModalShown] = useState(false);

    // Tolerates values saved by hand or by older versions: rows may be missing or uneven
    const rows = toRectangle(Array.isArray(value?.rows) ? value.rows : []);
    const columns = columnCount(rows);
    const headers = { headerRow: value?.headerRow ?? false, headerColumn: value?.headerColumn ?? false };
    const hasContent = rows.some((row) => row.some(Boolean));

    const saveRows = (nextRows: string[][]): void => setValue(toTableValue(nextRows, headers));

    const remove = ({ kind, index }: TPendingRemoval): void => {
        saveRows(kind === 'row' ? removeRow(rows, index) : removeColumn(rows, index));
        setPendingRemoval(undefined);
    };

    /** Removes at once when there is nothing to lose, otherwise asks first. */
    const requestRemoval = (removal: TPendingRemoval): void => {
        const wouldLoseText =
            removal.kind === 'row' ? rowHasContent(rows, removal.index) : columnHasContent(rows, removal.index);

        if (wouldLoseText) {
            setPendingRemoval(removal);
        } else {
            remove(removal);
        }
    };

    return (
        <EditorAccordion title="Table values">
            <Flex gap="spacingS" alignItems="center" flexWrap="wrap">
                <Button
                    variant="primary"
                    startIcon={<PlusIcon />}
                    isDisabled={isDisabled}
                    onClick={() => saveRows(addRow(rows))}
                >
                    Add row
                </Button>

                {rows.length > 0 && (
                    <Button
                        variant="primary"
                        startIcon={<PlusIcon />}
                        isDisabled={isDisabled}
                        onClick={() => saveRows(addColumn(rows))}
                    >
                        Add column
                    </Button>
                )}

                {rows.length > 0 && (
                    <CopyButton
                        value={JSON.stringify(rows)}
                        tooltipText="Copy the table to paste it into another table field"
                        tooltipProps={{ placement: 'bottom', usePortal: true }}
                        aria-label="Copy the table"
                    />
                )}

                <Tooltip
                    content="Paste a table copied from a spreadsheet or another table field"
                    placement="bottom"
                    usePortal
                >
                    <IconButton
                        variant="secondary"
                        aria-label="Paste a table"
                        icon={<DownloadSimpleIcon />}
                        isDisabled={isDisabled}
                        onClick={() => setIsPasteModalShown(true)}
                    />
                </Tooltip>
            </Flex>

            {rows.length > 0 && (
                <div className={styles.scroller}>
                    <div
                        className={styles.grid}
                        style={{ gridTemplateColumns: `auto auto repeat(${columns}, minmax(8rem, 1fr))` }}
                    >
                        {columns > 1 && (
                            <>
                                <span />
                                <span />
                                {Array.from({ length: columns }, (_, columnIndex) => (
                                    <span key={columnIndex} className={styles.columnAction}>
                                        <IconButton
                                            variant="secondary"
                                            size="small"
                                            aria-label={`Remove column ${columnIndex + 1}`}
                                            icon={<XIcon />}
                                            isDisabled={isDisabled}
                                            onClick={() => requestRemoval({ kind: 'column', index: columnIndex })}
                                        />
                                    </span>
                                ))}
                            </>
                        )}

                        {rows.map((row, rowIndex) => (
                            <Fragment key={rowIndex}>
                                <IconButton
                                    variant="secondary"
                                    size="small"
                                    aria-label={`Remove row ${rowIndex + 1}`}
                                    icon={<XIcon />}
                                    isDisabled={isDisabled}
                                    onClick={() => requestRemoval({ kind: 'row', index: rowIndex })}
                                />
                                <IconButton
                                    variant="secondary"
                                    size="small"
                                    aria-label={`Duplicate row ${rowIndex + 1}`}
                                    icon={<CopySimpleIcon />}
                                    isDisabled={isDisabled}
                                    onClick={() => saveRows(duplicateRow(rows, rowIndex))}
                                />
                                {row.map((cell, columnIndex) => (
                                    <TextInput
                                        key={columnIndex}
                                        aria-label={`Row ${rowIndex + 1}, column ${columnIndex + 1}`}
                                        isDisabled={isDisabled}
                                        value={cell}
                                        onChange={(event) =>
                                            saveRows(setCell(rows, rowIndex, columnIndex, event.target.value))
                                        }
                                    />
                                ))}
                            </Fragment>
                        ))}
                    </div>
                </div>
            )}

            {rows.length > 0 && (
                <Flex flexDirection="column" gap="spacingXs">
                    <Switch
                        isChecked={headers.headerRow}
                        isDisabled={isDisabled}
                        onChange={(event) =>
                            setValue(toTableValue(rows, { ...headers, headerRow: event.target.checked }))
                        }
                    >
                        First row is a header
                    </Switch>
                    <Switch
                        isChecked={headers.headerColumn}
                        isDisabled={isDisabled}
                        onChange={(event) =>
                            setValue(toTableValue(rows, { ...headers, headerColumn: event.target.checked }))
                        }
                    >
                        First column is a header
                    </Switch>
                </Flex>
            )}

            <ModalConfirm
                intent="negative"
                isShown={pendingRemoval !== undefined}
                title={pendingRemoval?.kind === 'column' ? 'Remove column' : 'Remove row'}
                confirmLabel="Remove"
                onCancel={() => setPendingRemoval(undefined)}
                onConfirm={() => pendingRemoval && remove(pendingRemoval)}
            >
                <Text>
                    This {pendingRemoval?.kind ?? 'row'} contains text. Removing it deletes that text from the table.
                </Text>
            </ModalConfirm>

            <PasteModal
                isShown={isPasteModalShown}
                willReplaceContent={hasContent}
                onClose={() => setIsPasteModalShown(false)}
                onPaste={saveRows}
            />
        </EditorAccordion>
    );
}
