/** CSS lengths as the layout stores them: a number with a unit, or a plain `0`. */
const LENGTH = /^(?:0|(?:\d+\.?\d*|\.\d+)(?:px|rem|em|%|vw|vh|ch))$/;

export const isLength = (value: unknown): value is string => typeof value === 'string' && LENGTH.test(value);

/** The least width of a repeated column: a length above 0, or the columns would never end. */
export const isLeastWidth = (value: unknown): value is string => isLength(value) && Number.parseFloat(value) > 0;
