import { formatDuration, formatLapTime, formatTimestamp, getTimestamp } from './time';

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

    it('formats lap and sector times with millisecond precision', () => {
        expect(formatLapTime(95312)).toBe('1:35.312');
        expect(formatLapTime(24830)).toBe('24.830');
        expect(formatLapTime(0)).toBe('0.000');
    });

    it('rounds lap times and carries the result into the next minute', () => {
        expect(formatLapTime(95312.4)).toBe('1:35.312');
        expect(formatLapTime(59999.6)).toBe('1:00.000');
    });

    it('returns a hyphen for invalid lap times', () => {
        expect(formatLapTime(-1)).toBe('-');
        expect(formatLapTime(Number.NaN)).toBe('-');
        expect(formatLapTime(Number.POSITIVE_INFINITY)).toBe('-');
    });
});
