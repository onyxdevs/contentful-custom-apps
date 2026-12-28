import { Badge, EntityStatusBadge, EntryCard, IconButton, Menu, MenuItem } from '@contentful/f36-components';
import { DotsThreeIcon } from '@contentful/f36-icons';
import type { ReactElement } from 'react';

import { entryName } from '../entries';
import styles from '../LayoutEditor.module.css';
import type { IEntryTileProps } from './EntryTile.types';

/**
 * One entry on the canvas: a picture fills its place, anything else is Contentful's own
 * entry card. An id the source does not know is shown as a card too, and kept. What can be
 * done with the entry is in the card's own actions menu, as on Contentful's reference cards.
 */
export function EntryTile({ id, entry, onEdit, onRemove }: IEntryTileProps): ReactElement {
    const actions = [
        onEdit && (
            <MenuItem key="edit" onClick={onEdit}>
                Edit
            </MenuItem>
        ),
        onRemove && (
            <MenuItem key="remove" onClick={onRemove}>
                Remove
            </MenuItem>
        ),
    ].filter(Boolean);

    if (entry === 'loading') {
        return <EntryCard as="div" size="auto" className={styles.card} isLoading />;
    }

    if (entry?.kind === 'picture') {
        return (
            <span className={styles.picture} style={{ background: entry.background }}>
                <Badge as="span" variant="secondary" textTransform="none" className={styles.pictureLabel}>
                    {entry.title}
                </Badge>
                {entry.status !== 'published' && (
                    <EntityStatusBadge as="span" entityStatus={entry.status} className={styles.pictureStatus} />
                )}
                {actions.length > 0 && (
                    <Menu>
                        <Menu.Trigger>
                            <IconButton
                                className={styles.pictureActions}
                                size="small"
                                variant="secondary"
                                aria-label="Actions"
                                icon={<DotsThreeIcon />}
                            />
                        </Menu.Trigger>
                        <Menu.List>{actions}</Menu.List>
                    </Menu>
                )}
            </span>
        );
    }

    return (
        <EntryCard
            as="div"
            size="auto"
            className={styles.card}
            contentType={entry?.contentType}
            title={entryName(entry)}
            description={entry ? entry.description : id}
            status={entry?.status}
            thumbnailElement={entry?.thumbnail ? <img alt="" src={entry.thumbnail} /> : undefined}
            actions={actions.length > 0 ? actions : undefined}
        />
    );
}
