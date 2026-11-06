import { getFilterOptions } from './filter';

describe('filter utilities', () => {
    it('selects, deduplicates and alphabetizes filter values', () => {
        const items = [
            { label: 'zulu' },
            { label: 'Alpha' },
            { label: 'zulu' },
            { label: 'bravo' },
        ];

        expect(getFilterOptions(items, ({ label }) => label)).toEqual(['Alpha', 'bravo', 'zulu']);
        expect(items.map(({ label }) => label)).toEqual(['zulu', 'Alpha', 'zulu', 'bravo']);
    });

    it('returns no options for an empty collection', () => {
        expect(getFilterOptions([], (value) => String(value))).toEqual([]);
    });
});
