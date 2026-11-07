import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import type { Car, Game, Track, TrackLayout } from '../interfaces/CommonData';
import type { DashboardData } from '../interfaces/Dashboard';
import type { LeaderboardCategoryOption } from '../interfaces/Leaderboard';
import type { SessionLap, SessionWithLaps } from '../interfaces/Session';
import type { PublicSetup } from '../interfaces/Setup';
import { Common } from './common';
import { Dashboard } from './dashboard';
import { Leaderboard } from './leaderboard';
import { Session } from './session';
import { Setup } from './setup';

const games: Game[] = [
    { id: 'game-a', name: 'Game Alpha', abbreviation: 'GA' },
    { id: 'game-b', name: 'Game Beta', abbreviation: 'GB' },
];

const tracks: Track[] = [
    {
        id: 'track-a',
        name: 'Track Alpha',
        abbreviation: 'TA',
        country: 'Hungary',
        isClockwise: true,
    },
    {
        id: 'track-b',
        name: 'Track Beta',
        abbreviation: 'TB',
        country: 'Belgium',
        isClockwise: false,
    },
];

const trackLayouts: TrackLayout[] = [
    { id: 'layout-a', trackId: 'track-a', name: 'GP', length: 5000, turns: 12 },
    { id: 'layout-b', trackId: 'track-b', name: 'Sprint', length: 3200, turns: 8 },
];

const cars: Car[] = [
    { id: 'car-a', name: 'Car Alpha', class: 'GT3' },
    { id: 'car-b', name: 'Car Beta', class: 'GT4' },
];

/** Creates a `SessionLap` instance with default values and optional overrides. */
const makeLap = (overrides: Partial<SessionLap> = {}): SessionLap => ({
    id: 'lap-a',
    lapNumber: 1,
    lapTime: 90000,
    sector1Time: 30000,
    sector2Time: 30000,
    sector3Time: 30000,
    isValid: true,
    setupId: null,
    trackConditions: 'dry',
    weather: 'clear',
    airTemperature: 22,
    trackTemperature: 31,
    gripLevel: 'optimum',
    rubberLevel: 1,
    windSpeed: 2,
    windDirection: 'N',
    ...overrides,
});

/** Creates a `SessionWithLaps` instance with default values and optional overrides. */
const makeSession = (overrides: Partial<SessionWithLaps> = {}): SessionWithLaps => ({
    id: 'session-latest',
    userId: 'user-a',
    username: 'driver-a',
    gameId: 'game-a',
    layoutId: 'layout-a',
    carId: 'car-a',
    status: 'completed',
    length: 3600000,
    sessionType: 'race',
    isOnline: true,
    startedAt: '2026-11-01T10:00:00.000Z',
    endedAt: '2026-11-01T11:00:00.000Z',
    conditions: 'dry',
    averageTemperature: 25,
    analysisStatus: 'completed',
    analysisGeneratedAt: null,
    referenceLapId: null,
    analysisMetrics: [],
    analysisFeedback: [],
    metadataHash: 'hash-a',
    isPublic: true,
    laps: [makeLap(), makeLap({ id: 'lap-invalid', lapNumber: 2, lapTime: 85000, isValid: false })],
    ...overrides,
});

const sessions: SessionWithLaps[] = [
    makeSession(),
    makeSession({
        id: 'session-recent',
        length: 7200000,
        endedAt: '2026-10-15T11:00:00.000Z',
        laps: [makeLap({ id: 'lap-recent' })],
    }),
    makeSession({
        id: 'session-historical',
        gameId: 'game-b',
        layoutId: 'layout-b',
        carId: 'car-b',
        length: 18000000,
        endedAt: '2026-09-01T11:00:00.000Z',
        conditions: 'wet',
        laps: [
            makeLap({ id: 'lap-historical-a' }),
            makeLap({ id: 'lap-historical-b', lapNumber: 2 }),
            makeLap({ id: 'lap-historical-c', lapNumber: 3 }),
        ],
    }),
];

/** Creates a `PublicSetup` instance with default values and optional overrides. */
const makeSetup = (overrides: Partial<PublicSetup> = {}): PublicSetup => ({
    id: 'setup-a',
    name: 'Setup Alpha',
    username: 'driver-a',
    userId: 'user-a',
    gameId: 'game-a',
    trackId: 'track-a',
    carId: 'car-a',
    conditions: 'dry',
    sourcePath: null,
    valuesHash: 'setup-hash-a',
    createdAt: '2026-09-01T10:00:00.000Z',
    lastUpdatedAt: '2026-10-30T10:00:00.000Z',
    isPublic: true,
    values: [],
    ...overrides,
});

const setups: PublicSetup[] = [
    makeSetup(),
    makeSetup({
        id: 'setup-b',
        name: 'Setup Beta',
        lastUpdatedAt: '2026-10-20T10:00:00.000Z',
    }),
    makeSetup({
        id: 'setup-c',
        name: 'Setup Gamma',
        lastUpdatedAt: '2026-10-10T10:00:00.000Z',
    }),
    makeSetup({
        id: 'setup-d',
        name: 'Setup Delta',
        lastUpdatedAt: '2026-09-10T10:00:00.000Z',
    }),
];

const leaderboardCategory: LeaderboardCategoryOption = {
    gameId: 'game-a',
    gameName: 'Game Alpha',
    layoutId: 'layout-a',
    trackName: 'Track Alpha',
    layoutName: 'GP',
    carClass: 'GT3',
    conditions: 'dry',
};

describe('Dashboard', () => {
    let service: Dashboard;
    let sessionService: jasmine.SpyObj<Session>;
    let setupService: jasmine.SpyObj<Setup>;
    let commonService: jasmine.SpyObj<Common>;
    let leaderboardService: jasmine.SpyObj<Leaderboard>;

    beforeEach(() => {
        sessionService = jasmine.createSpyObj<Session>('Session', ['getOwnSessions']);
        setupService = jasmine.createSpyObj<Setup>('Setup', ['getOwnSetups']);
        commonService = jasmine.createSpyObj<Common>('Common', [
            'getAllGames',
            'getAllTracks',
            'getAllTrackLayouts',
            'getAllCars',
            'getSetupsToCompare',
        ]);
        leaderboardService = jasmine.createSpyObj<Leaderboard>('Leaderboard', ['getOptions']);

        sessionService.getOwnSessions.and.returnValue(of(sessions));
        setupService.getOwnSetups.and.returnValue(of(setups));
        commonService.getAllGames.and.returnValue(of(games));
        commonService.getAllTracks.and.returnValue(of(tracks));
        commonService.getAllTrackLayouts.and.returnValue(of(trackLayouts));
        commonService.getAllCars.and.returnValue(of(cars));
        commonService.getSetupsToCompare.and.returnValue([setups[1]]);
        leaderboardService.getOptions.and.returnValue(of({ categories: [leaderboardCategory] }));

        TestBed.configureTestingModule({
            providers: [
                { provide: Session, useValue: sessionService },
                { provide: Setup, useValue: setupService },
                { provide: Common, useValue: commonService },
                { provide: Leaderboard, useValue: leaderboardService },
            ],
        });

        service = TestBed.inject(Dashboard);
    });

    it('loads and derives dashboard data from the existing services', () => {
        let result: DashboardData | undefined;

        service
            .getDashboardData(new Date('2026-11-01T12:00:00.000Z'))
            .subscribe((value) => (result = value));

        expect(result).toBeDefined();
        expect(result!.allTimeStats).toEqual({
            sessionCount: 3,
            drivingTime: 28800000,
            lapCount: 6,
        });
        expect(result!.last30DaysStats).toEqual({
            sessionCount: 2,
            drivingTime: 10800000,
            lapCount: 3,
        });
        expect(result!.mostDriven.game).toEqual({
            id: 'game-b',
            name: 'Game Beta',
            sessionCount: 1,
            drivingTime: 18000000,
        });
        expect(result!.mostDriven.track).toEqual(
            jasmine.objectContaining({ id: 'track-b', name: 'Track Beta' }),
        );
        expect(result!.mostDriven.car).toEqual(
            jasmine.objectContaining({ id: 'car-b', name: 'Car Beta' }),
        );
        expect(result!.latestSession).toEqual(
            jasmine.objectContaining({
                id: 'session-latest',
                gameName: 'Game Alpha',
                trackDisplayName: 'Track Alpha',
                carName: 'Car Alpha',
                bestLapTime: 90000,
                bestLapTimeLabel: '1:30.000',
            }),
        );
        expect(result!.recentSessions.map(({ id }) => id)).toEqual([
            'session-latest',
            'session-recent',
            'session-historical',
        ]);
        expect(result!.recentSetups.map(({ id }) => id)).toEqual(['setup-a', 'setup-b', 'setup-c']);
        expect(result!.comparisonSetups).toEqual([setups[1]]);
        expect(result!.latestSessionLeaderboard).toEqual({
            gameName: 'Game Alpha',
            trackDisplayName: 'Track Alpha',
            carClass: 'GT3',
            conditions: 'dry',
            category: leaderboardCategory,
            queryParams: {
                game: 'game-a',
                layout: 'layout-a',
                class: 'GT3',
                conditions: 'dry',
                page: 1,
            },
        });

        expect(sessionService.getOwnSessions).toHaveBeenCalledOnceWith();
        expect(setupService.getOwnSetups).toHaveBeenCalledOnceWith();
        expect(commonService.getAllGames).toHaveBeenCalledOnceWith();
        expect(commonService.getAllTracks).toHaveBeenCalledOnceWith();
        expect(commonService.getAllTrackLayouts).toHaveBeenCalledOnceWith();
        expect(commonService.getAllCars).toHaveBeenCalledOnceWith();
        expect(commonService.getSetupsToCompare).toHaveBeenCalledOnceWith();
        expect(leaderboardService.getOptions).toHaveBeenCalledOnceWith();
    });

    it('returns empty dashboard states and skips leaderboard options without sessions', () => {
        sessionService.getOwnSessions.and.returnValue(of([]));
        let result: DashboardData | undefined;

        service.getDashboardData().subscribe((value) => (result = value));

        expect(result!.allTimeStats).toEqual({
            sessionCount: 0,
            drivingTime: 0,
            lapCount: 0,
        });
        expect(result!.last30DaysStats).toEqual({
            sessionCount: 0,
            drivingTime: 0,
            lapCount: 0,
        });
        expect(result!.mostDriven).toEqual({ game: null, track: null, car: null });
        expect(result!.latestSession).toBeNull();
        expect(result!.recentSessions).toEqual([]);
        expect(result!.latestSessionLeaderboard).toBeNull();
        expect(leaderboardService.getOptions).not.toHaveBeenCalled();
    });

    it('keeps a general leaderboard action when no matching category exists', () => {
        leaderboardService.getOptions.and.returnValue(of({ categories: [] }));
        let result: DashboardData | undefined;

        service.getDashboardData().subscribe((value) => (result = value));

        expect(result!.latestSessionLeaderboard).toEqual(
            jasmine.objectContaining({
                gameName: 'Game Alpha',
                trackDisplayName: 'Track Alpha',
                carClass: 'GT3',
                category: null,
                queryParams: null,
            }),
        );
    });

    it('keeps the rest of the dashboard available when leaderboard options fail', () => {
        leaderboardService.getOptions.and.returnValue(
            throwError(() => new Error('Unable to load leaderboard options')),
        );
        let result: DashboardData | undefined;

        service.getDashboardData().subscribe((value) => (result = value));

        expect(result!.latestSession?.id).toBe('session-latest');
        expect(result!.recentSetups.length).toBe(3);
        expect(result!.latestSessionLeaderboard).toEqual(
            jasmine.objectContaining({
                gameName: 'Game Alpha',
                category: null,
                queryParams: null,
            }),
        );
    });

    it('uses safe display fallbacks for incomplete sessions, setups, and reference data', () => {
        const unknownLayout: TrackLayout = {
            id: 'layout-known',
            trackId: 'track-missing',
            name: 'Club',
            length: 1000,
            turns: 4,
        };
        sessionService.getOwnSessions.and.returnValue(
            of([
                makeSession({
                    id: 'session-incomplete',
                    gameId: 'game-missing',
                    layoutId: 'layout-known',
                    carId: 'car-missing',
                    length: Number.NaN,
                    isOnline: false,
                    conditions: '',
                    laps: [makeLap({ lapTime: Number.NaN })],
                }),
                makeSession({
                    id: 'session-without-layout',
                    gameId: 'game-missing',
                    layoutId: 'layout-missing',
                    carId: 'car-missing',
                    endedAt: '2026-10-01T11:00:00.000Z',
                }),
            ]),
        );
        setupService.getOwnSetups.and.returnValue(
            of([
                makeSetup({
                    gameId: 'game-missing',
                    trackId: 'track-missing',
                    carId: 'car-missing',
                    conditions: '',
                }),
                makeSetup({ id: 'setup-without-car', carId: null }),
            ]),
        );
        commonService.getAllGames.and.returnValue(of([]));
        commonService.getAllTracks.and.returnValue(of([]));
        commonService.getAllTrackLayouts.and.returnValue(of([unknownLayout]));
        commonService.getAllCars.and.returnValue(of([]));
        leaderboardService.getOptions.and.returnValue(of({ categories: [] }));
        let result: DashboardData | undefined;

        service.getDashboardData().subscribe((value) => (result = value));

        expect(result!.allTimeStats.drivingTime).toBe(3600000);
        expect(result!.recentSessions[0]).toEqual(
            jasmine.objectContaining({
                gameName: 'Unknown game',
                gameAbbreviation: '',
                trackName: 'Unknown track',
                trackCountry: '',
                carName: 'Unknown car',
                sessionModeLabel: 'Offline Race',
                conditionsName: 'Not specified',
                bestLapTime: null,
                bestLapTimeLabel: '-',
            }),
        );
        expect(result!.recentSessions[1]).toEqual(
            jasmine.objectContaining({
                trackName: 'Unknown track',
                layoutName: 'Unknown layout',
            }),
        );
        expect(result!.recentSetups[0]).toEqual(
            jasmine.objectContaining({
                gameName: 'Unknown game',
                gameAbbreviation: '',
                trackName: 'Unknown track',
                trackCountry: '',
                carName: 'Unknown car',
                conditionsName: 'Not specified',
            }),
        );
        expect(result!.recentSetups[1].carName).toBe('Not specified');
        expect(result!.mostDriven).toEqual({
            game: jasmine.objectContaining({ name: 'Unknown game' }),
            track: jasmine.objectContaining({ name: 'Unknown track' }),
            car: jasmine.objectContaining({ name: 'Unknown car' }),
        });
        expect(result!.latestSessionLeaderboard).toEqual(
            jasmine.objectContaining({ carClass: null, category: null, queryParams: null }),
        );
    });

    it('breaks equal driving-time ties deterministically', () => {
        const tiedSessions = [
            makeSession({
                id: 'session-zulu',
                gameId: 'zulu',
                length: 100,
                endedAt: '2026-01-01T00:00:00.000Z',
            }),
            makeSession({
                id: 'session-alpha',
                gameId: 'alpha',
                length: 100,
                endedAt: '2026-01-01T00:00:00.000Z',
            }),
        ];

        const result = service['findMostDriven'](tiedSessions, ({ gameId }) => ({
            id: gameId,
            name: gameId,
        }));

        expect(result?.id).toBe('alpha');
    });
});
