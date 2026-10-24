export interface LeaderboardCategoryOption {
    gameId: string;
    gameName: string;
    layoutId: string;
    trackName: string;
    layoutName: string;
    carClass: string;
    conditions: string;
}

export interface LeaderboardOptionsResponse {
    categories: LeaderboardCategoryOption[];
}

export interface LeaderboardRequest {
    gameId: string;
    layoutId: string;
    carClass: string;
    conditions: string;
    offset: number;
    limit: number;
}

export interface LeaderboardEntry {
    rank: number;
    username: string;
    carName: string;
    lapTime: number;
    sessionId: string;
    sessionEndedAt: string;
}

export interface LeaderboardResponse {
    entries: LeaderboardEntry[];
    total: number;
}
