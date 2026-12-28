import { Box, Button, ButtonGroup, Flex, Menu, Text, ToggleButton } from '@contentful/f36-components';
import {
    ArrowsOutIcon,
    DesktopIcon,
    DeviceMobileCameraIcon,
    DeviceTabletIcon,
    GearSixIcon,
    PlusIcon,
} from '@contentful/f36-icons';
import type { ReactElement } from 'react';

import type { IToolbarProps } from './Toolbar.types';

/** The three screens the editor writes. The sizes between them inherit. */
export const SCREENS = [
    { breakpoint: 'xs', label: 'Phone', icon: <DeviceMobileCameraIcon /> },
    { breakpoint: 'md', label: 'Tablet', icon: <DeviceTabletIcon /> },
    { breakpoint: 'xl', label: 'Desktop', icon: <DesktopIcon /> },
] as const;

export function Toolbar(props: IToolbarProps): ReactElement {
    const { breakpoint, onBreakpoint, entries, group, isDisabled, onAddEntry, onChooseEntries, onAddGroup } = props;
    const { onFullScreen, isGridOpen, onGrid } = props;
    const addContent = (onClick?: () => void): ReactElement => (
        <Button size="small" startIcon={<PlusIcon />} isDisabled={isDisabled} onClick={onClick}>
            {group ? `Add to group ${group}` : 'Add content'}
        </Button>
    );

    return (
        <Flex flexWrap="wrap" gap="spacingXs" justifyContent="space-between">
            <Flex gap="spacingXs">
                <Box role="group" aria-label="Screen size">
                    <ButtonGroup>
                        {SCREENS.map(({ breakpoint: screen, label, icon }) => (
                            <ToggleButton
                                key={screen}
                                size="small"
                                icon={icon}
                                isActive={screen === breakpoint}
                                onToggle={() => onBreakpoint(screen)}
                            >
                                {label}
                            </ToggleButton>
                        ))}
                    </ButtonGroup>
                </Box>
                {/* Beside the screens, since the settings are one screen's. Not off when read-only: they can be read */}
                <ToggleButton
                    size="small"
                    icon={<GearSixIcon />}
                    aria-label="Grid settings"
                    isActive={isGridOpen}
                    onToggle={onGrid}
                >
                    Grid
                </ToggleButton>
            </Flex>

            <Flex flexWrap="wrap" gap="spacingXs">
                {entries.list ? (
                    <Menu>
                        <Menu.Trigger>{addContent()}</Menu.Trigger>
                        <Menu.List>
                            {entries.list.map((entry) => (
                                <Menu.Item key={entry.id} onClick={() => onAddEntry(entry.id)}>
                                    {entry.title}{' '}
                                    <Text as="span" fontSize="fontSizeS" fontColor="gray500" marginLeft="spacingXs">
                                        {entry.contentType}
                                    </Text>
                                </Menu.Item>
                            ))}
                        </Menu.List>
                    </Menu>
                ) : (
                    addContent(onChooseEntries)
                )}
                <Button size="small" startIcon={<PlusIcon />} isDisabled={isDisabled} onClick={onAddGroup}>
                    Group
                </Button>
                {onFullScreen && (
                    <Button size="small" startIcon={<ArrowsOutIcon />} onClick={onFullScreen}>
                        Full screen
                    </Button>
                )}
            </Flex>
        </Flex>
    );
}
