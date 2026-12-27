import { setResponsiveProperty } from './responsive';

interface IBox {
    width?: number;
    color?: string;
}

describe('setResponsiveProperty', () => {
    it('creates the breakpoint when setting the first property', () => {
        expect(setResponsiveProperty<IBox, 'width'>(undefined, 'md', 'width', 6)).toEqual({ md: { width: 6 } });
    });

    it('keeps the other properties and breakpoints untouched', () => {
        const value = { xs: { width: 12, color: 'red' }, lg: { width: 4 } };

        expect(setResponsiveProperty<IBox, 'width'>(value, 'xs', 'width', 6)).toEqual({
            xs: { width: 6, color: 'red' },
            lg: { width: 4 },
        });
    });

    it('removes the property, then the empty breakpoint, when set to undefined', () => {
        const value = { xs: { width: 12 }, lg: { width: 4, color: 'red' } };

        expect(setResponsiveProperty<IBox, 'width'>(value, 'lg', 'width', undefined)).toEqual({
            xs: { width: 12 },
            lg: { color: 'red' },
        });
        expect(setResponsiveProperty<IBox, 'width'>(value, 'xs', 'width', undefined)).toEqual({
            lg: { width: 4, color: 'red' },
        });
    });

    it('returns undefined when nothing is left, so the field can be emptied', () => {
        expect(setResponsiveProperty<IBox, 'width'>({ sm: { width: 1 } }, 'sm', 'width', undefined)).toBeUndefined();
    });

    it('keeps falsy values such as 0 and false', () => {
        expect(setResponsiveProperty<IBox, 'width'>(undefined, 'sm', 'width', 0)).toEqual({ sm: { width: 0 } });
    });

    it('orders breakpoints smallest first regardless of the order they were set in', () => {
        const value = setResponsiveProperty<IBox, 'width'>({ xl: { width: 3 } }, 'xs', 'width', 12);

        expect(Object.keys(value ?? {})).toEqual(['xs', 'xl']);
    });

    it('does not mutate its input', () => {
        const value = { xs: { width: 12 } };

        setResponsiveProperty<IBox, 'width'>(value, 'xs', 'width', 1);

        expect(value).toEqual({ xs: { width: 12 } });
    });
});
