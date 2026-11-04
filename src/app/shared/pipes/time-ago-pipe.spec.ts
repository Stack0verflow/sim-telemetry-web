import { TimeAgoPipe } from './time-ago-pipe';

describe('TimeAgoPipe', () => {
    const now = new Date(2026, 10, 4, 17, 13, 10);
    let pipe: TimeAgoPipe;

    beforeEach(() => {
        pipe = new TimeAgoPipe();
        spyOn(Date, 'now').and.returnValue(now.getTime());
    });

    it('returns an empty string for missing or invalid dates', () => {
        expect(pipe.transform(null)).toBe('');
        expect(pipe.transform(undefined)).toBe('');
        expect(pipe.transform('')).toBe('');
        expect(pipe.transform('not a date')).toBe('');
        expect(pipe.transform('2026. 02. 31. 12:00:00')).toBe('');
        expect(pipe.transform(new Date(Number.NaN))).toBe('');
    });

    it('supports dotted local date strings', () => {
        expect(pipe.transform('2026. 11. 02. 20:13:10')).toBe('1d 21h ago');
    });

    it('returns hours and minutes for dates less than one day ago', () => {
        expect(pipe.transform(now.getTime() - (5 * 60 + 7) * 60000)).toBe('5h 7m ago');
        expect(pipe.transform(now.getTime() - 18 * 60000)).toBe('0h 18m ago');
    });

    it('returns days and hours for dates less than 30 days ago', () => {
        expect(pipe.transform(now.getTime() - (12 * 24 + 8) * 3600000)).toBe('12d 8h ago');
    });

    it('returns months for dates at least 30 days but less than one year ago', () => {
        expect(pipe.transform(now.getTime() - 30 * 24 * 3600000)).toBe('1mo ago');
        expect(pipe.transform(now.getTime() - 330 * 24 * 3600000)).toBe('11mo ago');
    });

    it('returns years for dates at least one year ago', () => {
        expect(pipe.transform(now.getTime() - 365 * 24 * 3600000)).toBe('1y ago');
        expect(pipe.transform(now.getTime() - 800 * 24 * 3600000)).toBe('2y ago');
    });

    it('accepts Date objects and ISO date strings', () => {
        const timestamp = now.getTime() - (3 * 24 + 2) * 3600000;

        expect(pipe.transform(new Date(timestamp))).toBe('3d 2h ago');
        expect(pipe.transform(new Date(timestamp).toISOString())).toBe('3d 2h ago');
    });

    it('clamps future dates to the current time', () => {
        expect(pipe.transform(now.getTime() + 60000)).toBe('0h 0m ago');
    });
});
