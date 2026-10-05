export interface TrackLayoutCard {
    name: string;
    country: string;
}

export interface TrackLayoutCardWithMap extends TrackLayoutCard {
    imagePath?: string;
}

export interface CarClassGroup {
    cars: string[];
    name: string;
}
