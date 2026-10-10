import { getNamesById, sortByName } from './collection';

describe('collection utilities', () => {
    it('sorts names alphabetically without case sensitivity', () => {
        const names = ['zulu', 'Alpha', 'bravo'];

        expect(names.sort(sortByName)).toEqual(['Alpha', 'bravo', 'zulu']);
        expect(sortByName('alpha', 'Alpha')).toBe(0);
    });

    it('creates a name lookup by id and keeps the last duplicate', () => {
        const items = [
            { id: 'a', name: 'Alpha' },
            { id: 'b', name: 'Beta' },
            { id: 'a', name: 'Updated Alpha' },
        ];

        const namesById = getNamesById(items);

        expect([...namesById.entries()]).toEqual([
            ['a', 'Updated Alpha'],
            ['b', 'Beta'],
        ]);
        expect(items[0].name).toBe('Alpha');
    });
});
