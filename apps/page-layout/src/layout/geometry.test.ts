import { lineAt, placeOf, toLines, trackAt } from './geometry';

describe('geometry', () => {
    it('reads line offsets from computed tracks', () => {
        expect(toLines('200px 100px', 300)).toEqual([0, 200, 300]);
        expect(toLines('none', 300)).toEqual([0, 300]);
    });

    it('finds the nearest line and the track under a position', () => {
        const lines = [0, 100, 200];

        expect([lineAt(lines, 40), lineAt(lines, 60), lineAt(lines, 999)]).toEqual([1, 2, 3]);
        expect([trackAt(lines, -5), trackAt(lines, 150), trackAt(lines, 999)]).toEqual([0, 1, 1]);
    });

    it('reads a place back from an area, past rows of no height', () => {
        expect(placeOf({ left: 100, top: 50, width: 100, height: 50 }, [0, 100, 200], [0, 50, 50, 100])).toEqual({
            column: [2, 3],
            row: [3, 4],
        });
        expect(placeOf({ left: 0, top: 0, width: 0, height: 0 }, [0, 0], [0, 0])).toBeUndefined();
    });
});
