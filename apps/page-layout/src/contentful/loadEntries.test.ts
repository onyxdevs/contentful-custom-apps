import { entryLoader } from './loadEntries';
import { createMockContentfulSdk, entry } from './testing/mockContentfulSdk';

describe('entryLoader', () => {
    it('asks for many entries a hundred at a time', async () => {
        const { cma, content, sdk } = createMockContentfulSdk();
        const ids = Array.from({ length: 230 }, (_, n) => `b${n}`);

        content.entries.push(...ids.map((id) => entry(id, 'button', { label: id })));

        const found = await entryLoader(sdk.cma, ['en-US', 'en-US'])(ids);
        const asked = cma.entry.getMany.mock.calls.map(([{ query }]) => String(query['sys.id[in]']).split(','));

        expect(asked.map((chunk) => chunk.length)).toStrictEqual([100, 100, 30]);
        expect(asked.flat()).toStrictEqual(ids);
        expect(found.size).toBe(230);
    });
});
