export interface Game {
    id: string;
    name: string;
    abbreviation: string;
}

export interface Track {
    id: string;
    name: string;
    abbreviation: string;
    country: string;
    isClockwise: boolean;
}

export interface TrackLayout {
    id: string;
    trackId: string;
    name: string;
    length: number;
    turns: number;
}

export interface Car {
    id: string;
    name: string;
    class: string;
}
