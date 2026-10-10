export interface SetupValueWithoutId {
    category: string;
    key: string;
    value: number;
    additionalValue: string | null;
    unit: string | null;
}

export interface SetupValue extends SetupValueWithoutId {
    setupId: string;
}

export interface Setup {
    id: string;
    name: string;
    userId: string;
    gameId: string;
    trackId: string;
    carId: string | null;
    conditions: string;
    sourcePath: string | null;
    valuesHash: string;
    createdAt: string;
    lastUpdatedAt: string;
    isPublic: boolean;
    values: SetupValueWithoutId[];
}

export interface PublicSetup extends Setup {
    username: string;
}

export interface SetupListItem extends PublicSetup {
    gameName: string;
    trackName: string;
    carName: string;
    conditionsName: string;
    createdAtLabel: string;
    lastUpdatedAtLabel: string;
}
