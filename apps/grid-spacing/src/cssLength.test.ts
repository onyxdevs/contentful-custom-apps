import { SUPPORTED_UNITS, isCssSpacing } from './cssLength';

describe('isCssSpacing', () => {
    it.each(SUPPORTED_UNITS)('accepts the unit %s', (unit) => {
        expect(isCssSpacing(`10${unit}`)).toBe(true);
    });

    it.each(['0', '0.0', '-0', 'auto', '16px', '-16px', '+4px', '1.5rem', '.5em', '10.px', '100%', '2Q', '0px'])(
        'accepts %j',
        (text) => {
            expect(isCssSpacing(text)).toBe(true);
        },
    );

    it.each([
        '',
        '10',
        'px',
        '10 px',
        '10px ',
        '10pxcm',
        '10px px',
        '1e3px',
        '0x10px',
        'Infinitypx',
        '--5px',
        '1.2.3px',
        '10PX',
        '10q',
        'Auto',
        'inherit',
        'calc(1px + 2px)',
        '10px;color:red',
        '.px',
    ])('rejects %j', (text) => {
        expect(isCssSpacing(text)).toBe(false);
    });
});
