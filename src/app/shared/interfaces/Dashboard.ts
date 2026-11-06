import type { LeaderboardCategoryOption } from './Leaderboard';
import type { SessionListItem } from './Session';
import type { PublicSetup, SetupListItem } from './Setup';

export interface DashboardPeriodStats {
    sessionCount: number;
    drivingTime: number;
    lapCount: number;
}

export interface DashboardMostDrivenItem {
    id: string;
    name: string;
    sessionCount: number;
    drivingTime: number;
}

export interface DashboardMostDriven {
    game: DashboardMostDrivenItem | null;
    track: DashboardMostDrivenItem | null;
    car: DashboardMostDrivenItem | null;
}

export interface DashboardSessionListItem extends SessionListItem {
    bestLapTime: number | null;
    bestLapTimeLabel: string;
}

export interface DashboardLeaderboardQueryParams {
    game: string;
    layout: string;
    class: string;
    conditions: string;
    page: number;
}

export interface DashboardLeaderboardAction {
    gameName: string;
    trackDisplayName: string;
    carClass: string | null;
    conditions: string;
    category: LeaderboardCategoryOption | null;
    queryParams: DashboardLeaderboardQueryParams | null;
}

export interface DashboardData {
    allTimeStats: DashboardPeriodStats;
    last30DaysStats: DashboardPeriodStats;
    mostDriven: DashboardMostDriven;
    latestSession: DashboardSessionListItem | null;
    recentSessions: DashboardSessionListItem[];
    recentSetups: SetupListItem[];
    comparisonSetups: PublicSetup[];
    latestSessionLeaderboard: DashboardLeaderboardAction | null;
}
