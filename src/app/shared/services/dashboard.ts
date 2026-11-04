import { Service, inject } from '@angular/core';
import { catchError, forkJoin, map, of, switchMap, type Observable } from 'rxjs';
import type { Car, Game, Track, TrackLayout } from '../interfaces/CommonData';
import type {
    DashboardData,
    DashboardLeaderboardAction,
    DashboardMostDriven,
    DashboardMostDrivenItem,
    DashboardPeriodStats,
    DashboardSessionListItem,
} from '../interfaces/Dashboard';
import type { LeaderboardCategoryOption } from '../interfaces/Leaderboard';
import type { SessionWithLaps } from '../interfaces/Session';
import type { PublicSetup, SetupListItem } from '../interfaces/Setup';
import {
    capitalizeFirstCharacter,
    gameAbbreviationsTransformedById,
    getConditionsIcon,
    getNamesById,
    sortByName,
    trackCountriesTransformedById,
} from '../utilities/collection';
import { NOT_SPECIFIED_VALUE } from '../utilities/filter';
import { formatDuration, formatLapTime, formatTimestamp, getTimestamp } from '../utilities/time';
import { Common } from './common';
import { Leaderboard } from './leaderboard';
import { Session } from './session';
import { Setup } from './setup';

/** Maximum number of sessions to display in the recent sessions list on the Dashboard. */
const RECENT_SESSION_LIMIT = 5;
/** Maximum number of setups to display in the recent setups list on the Dashboard. */
const RECENT_SETUP_LIMIT = 3;
const THIRTY_DAYS_IN_MILLIS = 30 * 24 * 60 * 60 * 1000;

interface DashboardReferenceData {
    games: Game[];
    tracks: Track[];
    trackLayouts: TrackLayout[];
    cars: Car[];
}

interface MostDrivenAccumulator extends DashboardMostDrivenItem {
    lastDrivenAt: number;
}

interface MostDrivenCandidate {
    id: string;
    name: string;
}

@Service()
export class Dashboard {
    private readonly sessionService = inject(Session);
    private readonly setupService = inject(Setup);
    private readonly commonService = inject(Common);
    private readonly leaderboardService = inject(Leaderboard);

    /**
     * Loads and derives all data required by the authenticated Dashboard page.
     *
     * The service reuses the existing session, setup, common-data and leaderboard API endpoints.
     * The optional reference date makes the rolling 30-day calculation deterministic in tests
     * while defaulting to the current time for the application.
     */
    getDashboardData(referenceDate = new Date()): Observable<DashboardData> {
        const comparisonSetups = this.commonService.getSetupsToCompare();

        return forkJoin({
            sessions: this.sessionService.getOwnSessions(),
            setups: this.setupService.getOwnSetups(),
            games: this.commonService.getAllGames(),
            tracks: this.commonService.getAllTracks(),
            trackLayouts: this.commonService.getAllTrackLayouts(),
            cars: this.commonService.getAllCars(),
        }).pipe(
            map(({ sessions, setups, games, tracks, trackLayouts, cars }) => {
                const referenceData: DashboardReferenceData = {
                    games,
                    tracks,
                    trackLayouts,
                    cars,
                };
                const enrichedSessions = this.enrichSessions(sessions, referenceData);
                const latestSession = enrichedSessions[0] ?? null;
                const enrichedSetups = this.enrichSetups(setups, referenceData);
                const baseData: DashboardData = {
                    allTimeStats: this.calculateStats(sessions),
                    last30DaysStats: this.calculateStats(
                        this.getSessionsFromLast30Days(sessions, referenceDate),
                    ),
                    mostDriven: this.calculateMostDriven(sessions, referenceData),
                    latestSession,
                    recentSessions: enrichedSessions.slice(0, RECENT_SESSION_LIMIT),
                    recentSetups: enrichedSetups.slice(0, RECENT_SETUP_LIMIT),
                    comparisonSetups,
                    latestSessionLeaderboard: latestSession
                        ? this.createLeaderboardAction(latestSession, cars, [])
                        : null,
                };

                return { baseData, cars };
            }),
            switchMap(({ baseData, cars }) => {
                const latestSession = baseData.latestSession;
                if (latestSession === null) {
                    return of(baseData);
                }

                return this.leaderboardService.getOptions().pipe(
                    map(({ categories }) => ({
                        ...baseData,
                        latestSessionLeaderboard: this.createLeaderboardAction(
                            latestSession,
                            cars,
                            categories,
                        ),
                    })),
                    catchError(() => of(baseData)),
                );
            }),
        );
    }

    /**
     * Enriches the given sessions with additional display information such as game name, track name,
     * track layout name, car name and formatted labels for stats, conditions and timestamps.
     */
    private enrichSessions(
        sessions: SessionWithLaps[],
        referenceData: DashboardReferenceData,
    ): DashboardSessionListItem[] {
        const gamesById = getNamesById(referenceData.games);
        const gameAbbreviations = gameAbbreviationsTransformedById(referenceData.games);
        const tracksById = getNamesById(referenceData.tracks);
        const trackCountries = trackCountriesTransformedById(referenceData.tracks);
        const trackLayoutsById = new Map(
            referenceData.trackLayouts.map((trackLayout) => [trackLayout.id, trackLayout]),
        );
        const carsById = getNamesById(referenceData.cars);

        return sessions
            .map((session): DashboardSessionListItem => {
                const trackLayout = trackLayoutsById.get(session.layoutId);
                const trackName = trackLayout
                    ? (tracksById.get(trackLayout.trackId) ?? 'Unknown track')
                    : 'Unknown track';
                const layoutName = trackLayout?.name ?? 'Unknown layout';
                const bestLapTime = this.getBestValidLapTime(session);

                return {
                    ...session,
                    gameName: gamesById.get(session.gameId) ?? 'Unknown game',
                    gameAbbreviation: gameAbbreviations.get(session.gameId) ?? '',
                    trackName,
                    trackDisplayName:
                        trackLayout && layoutName !== 'GP'
                            ? `${trackName} (${layoutName})`
                            : trackName,
                    trackCountry: trackLayout
                        ? (trackCountries.get(trackLayout.trackId) ?? '')
                        : '',
                    layoutName,
                    carName: carsById.get(session.carId) ?? 'Unknown car',
                    lengthLabel: formatDuration(session.length),
                    lapCount: session.laps.length,
                    sessionModeLabel: `${session.isOnline ? 'Online' : 'Offline'} ${capitalizeFirstCharacter(session.sessionType)}`,
                    conditionsName: session.conditions || NOT_SPECIFIED_VALUE,
                    conditionsIcon: getConditionsIcon(session.conditions),
                    endedAtLabel: formatTimestamp(session.endedAt),
                    bestLapTime,
                    bestLapTimeLabel: bestLapTime === null ? '-' : formatLapTime(bestLapTime),
                };
            })
            .sort((first, second) => getTimestamp(second.endedAt) - getTimestamp(first.endedAt));
    }

    /**
     * Enriches the given setups with additional display information such as game name, track name,
     * car name and formatted labels for conditions and timestamps.
     */
    private enrichSetups(
        setups: PublicSetup[],
        referenceData: DashboardReferenceData,
    ): SetupListItem[] {
        const gamesById = getNamesById(referenceData.games);
        const gameAbbreviations = gameAbbreviationsTransformedById(referenceData.games);
        const tracksById = getNamesById(referenceData.tracks);
        const trackCountries = trackCountriesTransformedById(referenceData.tracks);
        const carsById = getNamesById(referenceData.cars);

        return setups
            .map((setup): SetupListItem => ({
                ...setup,
                gameName: gamesById.get(setup.gameId) ?? 'Unknown game',
                gameAbbreviation: gameAbbreviations.get(setup.gameId) ?? '',
                trackName: tracksById.get(setup.trackId) ?? 'Unknown track',
                trackCountry: trackCountries.get(setup.trackId) ?? '',
                carName: setup.carId
                    ? (carsById.get(setup.carId) ?? 'Unknown car')
                    : NOT_SPECIFIED_VALUE,
                conditionsName: setup.conditions || NOT_SPECIFIED_VALUE,
                conditionsIcon: getConditionsIcon(setup.conditions),
                createdAtLabel: formatTimestamp(setup.createdAt),
                lastUpdatedAtLabel: formatTimestamp(setup.lastUpdatedAt),
            }))
            .sort(
                (first, second) =>
                    getTimestamp(second.lastUpdatedAt) - getTimestamp(first.lastUpdatedAt),
            );
    }

    /**
     * Calculates statistics for the given sessions: session count, total driving time and lap count.
     */
    private calculateStats(sessions: SessionWithLaps[]): DashboardPeriodStats {
        return sessions.reduce<DashboardPeriodStats>(
            (stats, session) => ({
                sessionCount: stats.sessionCount + 1,
                drivingTime: stats.drivingTime + this.getValidDuration(session.length),
                lapCount: stats.lapCount + session.laps.length,
            }),
            { sessionCount: 0, drivingTime: 0, lapCount: 0 },
        );
    }

    /** Returns sessions from the last 30 days relative to the given reference date. */
    private getSessionsFromLast30Days(
        sessions: SessionWithLaps[],
        referenceDate: Date,
    ): SessionWithLaps[] {
        const end = referenceDate.getTime();
        const start = end - THIRTY_DAYS_IN_MILLIS;

        return sessions.filter((session) => {
            const endedAt = getTimestamp(session.endedAt);
            return endedAt >= start && endedAt <= end;
        });
    }

    /** Calculates the most used game, track and car from the given sessions. */
    private calculateMostDriven(
        sessions: SessionWithLaps[],
        referenceData: DashboardReferenceData,
    ): DashboardMostDriven {
        const gamesById = getNamesById(referenceData.games);
        const tracksById = getNamesById(referenceData.tracks);
        const trackLayoutsById = new Map(
            referenceData.trackLayouts.map((trackLayout) => [trackLayout.id, trackLayout]),
        );
        const carsById = getNamesById(referenceData.cars);

        return {
            game: this.findMostDriven(sessions, (session) => ({
                id: session.gameId,
                name: gamesById.get(session.gameId) ?? 'Unknown game',
            })),
            track: this.findMostDriven(sessions, (session) => {
                const trackLayout = trackLayoutsById.get(session.layoutId);
                return trackLayout
                    ? {
                          id: trackLayout.trackId,
                          name: tracksById.get(trackLayout.trackId) ?? 'Unknown track',
                      }
                    : { id: session.layoutId, name: 'Unknown track' };
            }),
            car: this.findMostDriven(sessions, (session) => ({
                id: session.carId,
                name: carsById.get(session.carId) ?? 'Unknown car',
            })),
        };
    }

    /** Returns the most used item (game, track or car) from the given sessions. */
    private findMostDriven(
        sessions: SessionWithLaps[],
        getCandidate: (session: SessionWithLaps) => MostDrivenCandidate,
    ): DashboardMostDrivenItem | null {
        const totals = new Map<string, MostDrivenAccumulator>();

        sessions.forEach((session) => {
            const candidate = getCandidate(session);
            const current = totals.get(candidate.id);
            const drivingTime = this.getValidDuration(session.length);
            const lastDrivenAt = getTimestamp(session.endedAt);

            totals.set(candidate.id, {
                id: candidate.id,
                name: candidate.name,
                drivingTime: (current?.drivingTime ?? 0) + drivingTime,
                sessionCount: (current?.sessionCount ?? 0) + 1,
                lastDrivenAt: Math.max(
                    current?.lastDrivenAt ?? Number.NEGATIVE_INFINITY,
                    lastDrivenAt,
                ),
            });
        });

        const mostDriven = [...totals.values()].sort(
            (first, second) =>
                second.drivingTime - first.drivingTime ||
                second.sessionCount - first.sessionCount ||
                second.lastDrivenAt - first.lastDrivenAt ||
                sortByName(first.name, second.name),
        )[0];

        if (!mostDriven) {
            return null;
        }

        return {
            id: mostDriven.id,
            name: mostDriven.name,
            sessionCount: mostDriven.sessionCount,
            drivingTime: mostDriven.drivingTime,
        };
    }

    /** Returns the best valid lap time from the given session, or null if none exist. */
    private getBestValidLapTime(session: SessionWithLaps): number | null {
        const validLapTimes = session.laps
            .filter(({ isValid, lapTime }) => isValid && Number.isFinite(lapTime) && lapTime >= 0)
            .map(({ lapTime }) => lapTime);

        return validLapTimes.length > 0 ? Math.min(...validLapTimes) : null;
    }

    /** Returns the valid duration if it is a finite positive number, otherwise returns 0. */
    private getValidDuration(duration: number): number {
        return Number.isFinite(duration) && duration > 0 ? duration : 0;
    }

    /** Creates a leaderboard action based on the latest session, available cars and leaderboard categories. */
    private createLeaderboardAction(
        latestSession: DashboardSessionListItem,
        cars: Car[],
        categories: LeaderboardCategoryOption[],
    ): DashboardLeaderboardAction {
        const carClass = cars.find(({ id }) => id === latestSession.carId)?.class ?? null;
        const category =
            carClass === null
                ? null
                : (categories.find(
                      (candidate) =>
                          candidate.gameId === latestSession.gameId &&
                          candidate.layoutId === latestSession.layoutId &&
                          candidate.carClass === carClass &&
                          candidate.conditions === latestSession.conditions,
                  ) ?? null);

        return {
            gameName: latestSession.gameName,
            trackDisplayName: latestSession.trackDisplayName,
            carClass,
            conditions: latestSession.conditionsName,
            category,
            queryParams: category
                ? {
                      game: category.gameId,
                      layout: category.layoutId,
                      class: category.carClass,
                      conditions: category.conditions,
                      page: 1,
                  }
                : null,
        };
    }
}
