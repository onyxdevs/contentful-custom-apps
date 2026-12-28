/** A share of the space left, the size of the content, one length, or between two sizes. */
export type TTrackKind = 'share' | 'content' | 'fixed' | 'range';

export type TTrackParts =
    | { kind: 'share'; share: string }
    | { kind: 'content'; keyword: string }
    | { kind: 'fixed'; length: string }
    | { kind: 'range'; smallest: string; largest: string };
