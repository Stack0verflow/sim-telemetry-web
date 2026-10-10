import { formatTimestamp, getTimestamp } from './time';

describe('time utilities', () => {
    it('parses valid timestamps and assigns invalid values a negative infinity timestamp', () => {
        expect(getTimestamp('2026-10-10T12:34:56.000Z')).toBe(
            Date.parse('2026-10-10T12:34:56.000Z'),
        );
        expect(getTimestamp('not-a-date')).toBe(Number.NEGATIVE_INFINITY);
    });

    it('formats valid timestamps in the current locale', () => {
        const value = '2026-10-10T12:34:56.000Z';
        const expected = new Intl.DateTimeFormat(undefined, {
            dateStyle: 'short',
            timeStyle: 'medium',
        }).format(Date.parse(value));

        expect(formatTimestamp(value)).toBe(expected);
    });

    it('returns a readable fallback for invalid timestamps', () => {
        expect(formatTimestamp('not-a-date')).toBe('Unknown');
    });
});
