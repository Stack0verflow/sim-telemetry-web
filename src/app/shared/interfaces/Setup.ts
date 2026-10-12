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
    gameAbbreviation: string;
    trackName: string;
    trackCountry: string;
    carName: string;
    conditionsName: string;
    conditionsIcon: string;
    createdAtLabel: string;
    lastUpdatedAtLabel: string;
}

export interface SetupVisibilityRequest {
    isPublic: boolean;
}

export interface SetupVisibilityResponse {
    id: string;
    isPublic: boolean;
    lastUpdatedAt: string;
}

export interface SetupFavoriteResponse {
    id: string;
    isFavorite: boolean;
    createdAt: string;
}

export interface SetupDeleteResponse {
    results: {
        id: string;
        status: 'deleted';
    }[];
}
