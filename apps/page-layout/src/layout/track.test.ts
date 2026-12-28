import { isTrack, parseTrack, trackLabel, trackParts } from './track';

describe('tracks', () => {
    it.each([
        ['2', 2],
        ['0.5', 0.5],
        [' auto ', 'auto'],
        ['min-content', 'min-content'],
        ['300px', '300px'],
        ['20rem', '20rem'],
        ['minmax(200px,1fr)', 'minmax(200px, 1fr)'],
        ['minmax( auto , 30% )', 'minmax(auto, 30%)'],
    ])('reads «%s» as a size', (text, track) => {
        expect(parseTrack(text)).toStrictEqual(track);
        expect(isTrack(track)).toBe(true);
    });

    it.each([
        '',
        '0',
        '-1',
        '1fr 2fr',
        '2fr',
        'minmax(1fr, 200px)',
        'minmax(200px)',
        'calc(100% - 2px)',
        'auto; color: red',
    ])('does not read «%s» as one', (text) => {
        expect(parseTrack(text)).toBeUndefined();
    });

    it('stores a range written one way only', () => {
        expect(isTrack('minmax(200px, 1fr)')).toBe(true);
        expect(isTrack('minmax(200px,1fr)')).toBe(false);
        expect(isTrack(0)).toBe(false);
        expect(isTrack('2')).toBe(false);
    });

    it('takes a size apart for the controls, and names it for the canvas', () => {
        expect(trackParts(3)).toStrictEqual({ kind: 'share', share: '3' });
        expect(trackParts('max-content')).toStrictEqual({ kind: 'content', keyword: 'max-content' });
        expect(trackParts('300px')).toStrictEqual({ kind: 'fixed', length: '300px' });
        expect(trackParts('minmax(200px, 1fr)')).toStrictEqual({ kind: 'range', smallest: '200px', largest: '1fr' });
        expect([3, 'auto', '300px'].map(trackLabel)).toStrictEqual(['3fr', 'auto', '300px']);
    });
});
