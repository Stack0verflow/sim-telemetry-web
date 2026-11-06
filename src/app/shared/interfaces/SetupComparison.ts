import { PublicSetup } from './Setup';
import type { Car, Game, Track } from './CommonData';

export const MAX_SETUPS_TO_COMPARE = 3;

export interface SetupComparisonData {
    games: Game[];
    tracks: Track[];
    cars: Car[];
    setups: SetupComparisonItem[];
}

export interface SetupComparisonItem extends PublicSetup {
    readonly game_id: string;
    readonly track_id: string;
    readonly car_id: string | null;
}

export const EMPTY_COMPARISON_DATA: SetupComparisonData = {
    games: [],
    tracks: [],
    cars: [],
    setups: [],
};

export const toSetupComparisonItem = (setup: PublicSetup): SetupComparisonItem =>
    Object.defineProperties(
        { ...setup },
        {
            game_id: { value: setup.gameId },
            track_id: { value: setup.trackId },
            car_id: { value: setup.carId },
        },
    ) as SetupComparisonItem;
