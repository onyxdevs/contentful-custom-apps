import type { DesktopIcon } from '@contentful/f36-icons';

export interface IBreakpointInfo {
    /** Short text shown under the icon, e.g. "≥768px". */
    title: string;
    /** Spoken name, used in the accessible labels of the inputs. */
    name: string;
    Icon: typeof DesktopIcon;
    /** Landscape variants reuse the portrait icon, rotated. */
    isLandscape?: boolean;
}
