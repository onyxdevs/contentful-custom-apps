import type { ReactElement } from 'react';

import { BREAKPOINTS } from '@custom-apps/types';

import { BREAKPOINT_INFO, BreakpointIcon } from './breakpoints';
import styles from './BreakpointTable.module.css';
import type { IBreakpointTableProps } from './BreakpointTable.types';

/** One row per breakpoint (smallest first), one column per editable property. */
export function BreakpointTable<TKey extends string>({
    caption,
    columns,
    renderCell,
}: IBreakpointTableProps<TKey>): ReactElement {
    return (
        <table className={styles.table} aria-label={caption}>
            <thead>
                <tr>
                    <th scope="col" className={styles.device}>
                        Device
                    </th>
                    {columns.map((column) => (
                        <th key={column.key} scope="col">
                            {column.header ?? column.label}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {BREAKPOINTS.map((breakpoint) => (
                    <tr key={breakpoint}>
                        <th scope="row" className={styles.device}>
                            <span className={styles.deviceLabel}>
                                <BreakpointIcon breakpoint={breakpoint} />
                                {BREAKPOINT_INFO[breakpoint].title}
                            </span>
                        </th>
                        {columns.map((column) => (
                            <td key={column.key}>
                                {renderCell(
                                    breakpoint,
                                    column.key,
                                    `${column.label}, ${BREAKPOINT_INFO[breakpoint].name}`,
                                )}
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
