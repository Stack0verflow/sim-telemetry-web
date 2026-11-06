import type { Game, Track } from '../interfaces/CommonData';
import { NOT_SPECIFIED_VALUE } from './filter';

interface NamedItem {
    id: string;
    name: string;
}

export const sortByName = (first: string, second: string): number =>
    first.localeCompare(second, undefined, { sensitivity: 'base' });

export const getNamesById = <T extends NamedItem>(items: readonly T[]): Map<string, string> =>
    new Map(items.map(({ id, name }) => [id, name]));

export const gameAbbreviationsTransformedById = <T extends Game>(
    games: readonly T[],
): Map<string, string> =>
    new Map(
        games.map(({ id, abbreviation }) => [
            id,
            abbreviation.replaceAll(/\s+/g, '').toLowerCase(),
        ]),
    );

export const trackCountriesTransformedById = <T extends Track>(
    tracks: readonly T[],
): Map<string, string> =>
    new Map(tracks.map(({ id, country }) => [id, country.replaceAll(/\s+/g, '_').toLowerCase()]));

export const getConditionsIcon = (condition: string) => {
    return condition === 'dry' ? 'sunny' : condition === 'wet' ? 'thunderstorm' : 'question_mark';
};

export const capitalizeFirstCharacter = (value: string): string =>
    value ? value.charAt(0).toUpperCase() + value.slice(1) : NOT_SPECIFIED_VALUE;
