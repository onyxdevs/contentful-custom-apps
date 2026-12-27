import { DesktopIcon, DeviceMobileCameraIcon, DeviceTabletIcon, LaptopIcon } from '@contentful/f36-icons';
import tokens from '@contentful/f36-tokens';
import type { ReactElement } from 'react';

import { BREAKPOINT_MIN_WIDTHS, type TBreakpoint } from '@custom-apps/types';

interface IBreakpointInfo {
    /** Short text shown under the icon, e.g. "≥768px". */
    title: string;
    /** Spoken name, used in the accessible labels of the inputs. */
    name: string;
    Icon: typeof DesktopIcon;
    /** Landscape variants reuse the portrait icon, rotated. */
    isLandscape?: boolean;
}

const minWidth = (breakpoint: TBreakpoint): string => `≥${BREAKPOINT_MIN_WIDTHS[breakpoint]}px`;

export const BREAKPOINT_INFO: Readonly<Record<TBreakpoint, IBreakpointInfo>> = {
    xs: { title: 'Default', name: 'all screens', Icon: DeviceMobileCameraIcon },
    sm: { title: minWidth('sm'), name: 'landscape phones and up', Icon: DeviceMobileCameraIcon, isLandscape: true },
    md: { title: minWidth('md'), name: 'tablets and up', Icon: DeviceTabletIcon },
    lg: { title: minWidth('lg'), name: 'landscape tablets and up', Icon: DeviceTabletIcon, isLandscape: true },
    xl: { title: minWidth('xl'), name: 'laptops and up', Icon: LaptopIcon },
    xxl: { title: minWidth('xxl'), name: 'desktops and up', Icon: DesktopIcon },
};

/** Label of the empty choice: the smallest breakpoint has nothing to inherit from. */
export const inheritLabel = (breakpoint: TBreakpoint): string => (breakpoint === 'xs' ? 'Default' : 'Inherit');

export function BreakpointIcon({ breakpoint }: { breakpoint: TBreakpoint }): ReactElement {
    const { Icon, isLandscape } = BREAKPOINT_INFO[breakpoint];

    // Green and part-filled, as the device icons were in the original 2022 apps.
    return (
        <Icon
            aria-hidden
            color={tokens.green500}
            isActive
            style={isLandscape ? { transform: 'rotate(90deg)' } : undefined}
        />
    );
}
