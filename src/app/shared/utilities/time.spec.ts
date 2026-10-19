import { formatDuration, formatTimestamp, getTimestamp } from './time';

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

    it('formats millisecond durations as zero-padded hours, minutes and seconds', () => {
        expect(formatDuration(754000)).toBe('00:12:34');
        expect(formatDuration(0)).toBe('00:00:00');
        expect(formatDuration(100 * 60 * 60 * 1000 + 5000)).toBe('100:00:05');
    });

    it('floors sub-second duration values', () => {
        expect(formatDuration(1999)).toBe('00:00:01');
    });

    it('returns a readable fallback for invalid durations', () => {
        expect(formatDuration(-1)).toBe('Unknown');
        expect(formatDuration(Number.NaN)).toBe('Unknown');
        expect(formatDuration(Number.POSITIVE_INFINITY)).toBe('Unknown');
    });
});
