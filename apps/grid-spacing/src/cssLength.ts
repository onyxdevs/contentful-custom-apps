/** Units accepted after a number. Longer names come first so `rem` is not read as `em`. */
export const SUPPORTED_UNITS = [
    'vmin',
    'vmax',
    'rem',
    'dvh',
    'dvw',
    'svh',
    'svw',
    'lvh',
    'lvw',
    'px',
    'em',
    'ch',
    'ex',
    'vw',
    'vh',
    'cm',
    'mm',
    'in',
    'pt',
    'pc',
    'Q',
    '%',
] as const;

const LENGTH = new RegExp(`^[+-]?(\\d+\\.?\\d*|\\.\\d+)(${SUPPORTED_UNITS.join('|')})$`);
const ZERO = /^[+-]?0*\.?0+$|^[+-]?0+\.?$/;

/**
 * Whether `text` is a spacing value a stylesheet will accept: a number with a
 * supported unit (`16px`, `-1.5rem`, `5%`), a unitless zero, or `auto`.
 * Anything else (`10`, `10 px`, `1e3px`, `10pxcm`) is rejected.
 */
export const isCssSpacing = (text: string): boolean => text === 'auto' || ZERO.test(text) || LENGTH.test(text);
