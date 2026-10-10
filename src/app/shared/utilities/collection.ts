interface NamedItem {
    id: string;
    name: string;
}

export const sortByName = (first: string, second: string): number =>
    first.localeCompare(second, undefined, { sensitivity: 'base' });

export const getNamesById = <T extends NamedItem>(items: readonly T[]): Map<string, string> =>
    new Map(items.map(({ id, name }) => [id, name]));
