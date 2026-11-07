import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, ParamMap, Router, convertToParamMap } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import type { Car, Game, Track, TrackLayout } from '../../shared/interfaces/CommonData';
import type { SessionLap, SessionWithLaps } from '../../shared/interfaces/Session';
import type { User as UserModel } from '../../shared/interfaces/User';
import { Common } from '../../shared/services/common';
import { Session as SessionService } from '../../shared/services/session';
import { User } from '../../shared/services/user';
import { NOT_SPECIFIED_VALUE } from '../../shared/utilities/filter';
import { Session } from './session';

const game: Game = { id: 'game-a', name: 'Game Alpha', abbreviation: 'GA' };
const track: Track = {
    id: 'track-a',
    name: 'Track Alpha',
    abbreviation: 'TA',
    country: 'United States',
    isClockwise: true,
};
const trackLayout: TrackLayout = {
    id: 'layout-a',
    trackId: track.id,
    name: 'Sprint',
    length: 3200,
    turns: 9,
};
const car: Car = { id: 'car-a', name: 'Car Alpha', class: 'GT3' };

/**
 * Creates a `SessionLap` object with default values and optional overrides.
 */
const makeLap = (overrides: Partial<SessionLap> = {}): SessionLap => ({
    id: 'lap-a',
    lapNumber: 1,
    lapTime: 95600,
    sector1Time: 24000,
    sector2Time: 42000,
    sector3Time: 29600,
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

/**
 * Creates a `SessionWithLaps` object with default values and optional overrides.
 */
const makeSession = (overrides: Partial<SessionWithLaps> = {}): SessionWithLaps => ({
    id: 'session-a',
    userId: 'user-a',
    username: 'Driver A',
    gameId: game.id,
    layoutId: trackLayout.id,
    carId: car.id,
    status: 'completed',
    length: 754000,
    sessionType: 'practice',
    isOnline: false,
    startedAt: '2026-10-01T09:30:00.000Z',
    endedAt: '2026-10-01T10:00:00.000Z',
    conditions: 'dry',
    averageTemperature: 25.64,
    analysisStatus: 'completed',
    analysisGeneratedAt: '2026-10-01T10:01:00.000Z',
    referenceLapId: 'lap-a',
    analysisMetrics: [],
    analysisFeedback: [],
    metadataHash: 'hash-a',
    isPublic: true,
    laps: [makeLap()],
    ...overrides,
});

describe('Session', () => {
    let component: Session;
    let fixture: ComponentFixture<Session>;
    let sessionService: jasmine.SpyObj<SessionService>;
    let commonService: jasmine.SpyObj<Common>;
    let router: jasmine.SpyObj<Router>;
    let routeParams: Subject<ParamMap>;
    let currentUser: ReturnType<typeof signal<UserModel | null>>;

    beforeEach(async () => {
        sessionService = jasmine.createSpyObj<SessionService>('Session', [
            'getSessionById',
            'updateSessionVisibility',
            'deleteSession',
        ]);
        commonService = jasmine.createSpyObj<Common>('Common', [
            'getAllGames',
            'getAllTracks',
            'getAllTrackLayouts',
            'getAllCars',
            'openSnackBar',
        ]);
        router = jasmine.createSpyObj<Router>('Router', ['navigate']);
        routeParams = new Subject<ParamMap>();
        currentUser = signal<UserModel | null>(null);

        sessionService.getSessionById.and.returnValue(of(makeSession()));
        commonService.getAllGames.and.returnValue(of([game]));
        commonService.getAllTracks.and.returnValue(of([track]));
        commonService.getAllTrackLayouts.and.returnValue(of([trackLayout]));
        commonService.getAllCars.and.returnValue(of([car]));

        await TestBed.configureTestingModule({
            imports: [Session],
            providers: [
                { provide: SessionService, useValue: sessionService },
                { provide: Common, useValue: commonService },
                { provide: User, useValue: { currentUser } },
                { provide: ActivatedRoute, useValue: { paramMap: routeParams } },
                { provide: Router, useValue: router },
            ],
        }).compileComponents();
    });

    function createComponent(): void {
        fixture = TestBed.createComponent(Session);
        component = fixture.componentInstance;
        fixture.detectChanges();
    }

    /**
     * Loads the session with the given session ID into the component.
     */
    function loadSession(sessionId = 'session-a'): void {
        routeParams.next(convertToParamMap({ id: sessionId }));
        fixture.detectChanges();
    }

    it('loads, enriches and renders the requested session', () => {
        createComponent();
        loadSession();

        expect(component).toBeTruthy();
        expect(sessionService.getSessionById).toHaveBeenCalledOnceWith('session-a');
        expect(commonService.getAllGames).toHaveBeenCalledOnceWith();
        expect(commonService.getAllTracks).toHaveBeenCalledOnceWith();
        expect(commonService.getAllTrackLayouts).toHaveBeenCalledOnceWith();
        expect(commonService.getAllCars).toHaveBeenCalledOnceWith();
        expect(component['session']()).toEqual(
            jasmine.objectContaining({
                gameName: 'Game Alpha',
                gameAbbreviation: 'ga',
                trackName: 'Track Alpha',
                trackDisplayName: 'Track Alpha (Sprint)',
                trackCountry: 'united_states',
                layoutName: 'Sprint',
                carName: 'Car Alpha',
                lengthLabel: '00:12:34',
                lapCount: 1,
                sessionModeLabel: 'Offline Practice',
                conditionsName: 'dry',
                conditionsIcon: 'sunny',
                averageTemperatureLabel: '25.6 °C',
            }),
        );

        const host = fixture.nativeElement as HTMLElement;
        expect(host.textContent).toContain('Track Alpha (Sprint)');
        expect(host.textContent).toContain('Session analysis');
        expect(host.textContent).toContain('Car Alpha');
    });

    it('keeps the loading state until the session request completes', () => {
        sessionService.getSessionById.and.returnValue(new Subject<SessionWithLaps>());

        createComponent();
        loadSession();

        expect(component['pageState']().status).toBe('loading');
        expect((fixture.nativeElement as HTMLElement).textContent).toContain('Loading session');
    });

    it('shows not found when the route has no session id', () => {
        createComponent();
        routeParams.next(convertToParamMap({}));
        fixture.detectChanges();

        expect(component['pageState']().status).toBe('not-found');
        expect(component['session']()).toBeNull();
        expect(sessionService.getSessionById).not.toHaveBeenCalled();
    });

    it('shows not found when the session request returns 404', () => {
        sessionService.getSessionById.and.returnValue(
            throwError(() => new HttpErrorResponse({ status: 404 })),
        );

        createComponent();
        loadSession();

        expect(component['pageState']().status).toBe('not-found');
        expect((fixture.nativeElement as HTMLElement).textContent).toContain('Session not found');
    });

    it('shows an error for a non-404 session request failure', () => {
        sessionService.getSessionById.and.returnValue(
            throwError(() => new Error('request failed')),
        );
        createComponent();
        loadSession();

        expect(component['pageState']().status).toBe('error');
        expect((fixture.nativeElement as HTMLElement).textContent).toContain(
            'Session could not be loaded',
        );
    });

    it('uses metadata fallbacks when common data requests fail', () => {
        sessionService.getSessionById.and.returnValue(
            of(
                makeSession({
                    gameId: 'missing-game',
                    layoutId: 'missing-layout',
                    carId: 'missing-car',
                    conditions: '',
                    averageTemperature: Number.NaN,
                }),
            ),
        );
        commonService.getAllGames.and.returnValue(throwError(() => new Error('games failed')));
        commonService.getAllTracks.and.returnValue(throwError(() => new Error('tracks failed')));
        commonService.getAllTrackLayouts.and.returnValue(
            throwError(() => new Error('layouts failed')),
        );
        commonService.getAllCars.and.returnValue(throwError(() => new Error('cars failed')));

        createComponent();
        loadSession();

        expect(component['session']()).toEqual(
            jasmine.objectContaining({
                gameName: 'Unknown game',
                gameAbbreviation: '',
                trackName: 'Unknown track',
                trackDisplayName: 'Unknown track',
                trackCountry: '',
                layoutName: 'Unknown layout',
                carName: 'Unknown car',
                conditionsName: NOT_SPECIFIED_VALUE,
                conditionsIcon: 'question_mark',
                averageTemperatureLabel: 'Unknown',
            }),
        );
    });

    it('uses track fallbacks with a known layout and formats optional session metadata', () => {
        sessionService.getSessionById.and.returnValue(
            of(makeSession({ isOnline: true, analysisGeneratedAt: null })),
        );
        commonService.getAllTracks.and.returnValue(of([]));

        createComponent();
        loadSession();

        expect(component['session']()).toEqual(
            jasmine.objectContaining({
                trackName: 'Unknown track',
                trackDisplayName: 'Unknown track (Sprint)',
                trackCountry: '',
                sessionModeLabel: 'Online Practice',
                analysisGeneratedAtLabel: null,
            }),
        );
    });

    it('reacts to route changes and loads the new session', () => {
        sessionService.getSessionById.and.callFake((sessionId) =>
            of(makeSession({ id: sessionId })),
        );

        createComponent();
        loadSession('session-a');
        loadSession('session-b');

        expect(sessionService.getSessionById).toHaveBeenCalledWith('session-a');
        expect(sessionService.getSessionById).toHaveBeenCalledWith('session-b');
        expect(component['session']()?.id).toBe('session-b');
    });

    it('identifies an owned session and renders owner actions', () => {
        createComponent();
        loadSession();

        currentUser.set({
            id: 'user-a',
            username: 'Driver A',
            email: 'driver@example.com',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
        });
        fixture.detectChanges();

        expect(component['isOwnSession']()).toBeTrue();

        const host = fixture.nativeElement as HTMLElement;
        expect(host.textContent?.replace(/\s+/g, ' ')).toContain('Driver A (You)');
        expect(host.querySelector('.session-actions')).not.toBeNull();
    });

    it('toggles visibility and applies the returned state', () => {
        sessionService.updateSessionVisibility.and.returnValue(
            of({ id: 'session-a', isPublic: false }),
        );

        createComponent();
        loadSession();

        component['toggleSessionVisibility']();

        expect(sessionService.updateSessionVisibility).toHaveBeenCalledOnceWith('session-a', true);
        expect(component['session']()?.isPublic).toBeFalse();
        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith(
            'Session visibility updated',
            'success',
        );
    });

    it('ignores a visibility response for a different session', () => {
        sessionService.updateSessionVisibility.and.returnValue(
            of({ id: 'different-session', isPublic: false }),
        );
        createComponent();
        loadSession();

        component['toggleSessionVisibility']();

        expect(component['session']()?.isPublic).toBeTrue();
    });

    it('reports a visibility update failure', () => {
        sessionService.updateSessionVisibility.and.returnValue(
            throwError(() => new Error('visibility failed')),
        );

        createComponent();
        loadSession();

        component['toggleSessionVisibility']();

        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith(
            'Failed to update session visibility',
            'error',
        );
    });

    it('does not update visibility when no session is loaded', () => {
        createComponent();
        routeParams.next(convertToParamMap({}));

        component['toggleSessionVisibility']();

        expect(sessionService.updateSessionVisibility).not.toHaveBeenCalled();
    });

    it('deletes the session and navigates back to My Sessions', () => {
        sessionService.deleteSession.and.returnValue(
            of({ results: [{ id: 'session-a', status: 'deleted' }] }),
        );

        createComponent();
        loadSession();

        component['deleteSession']();

        expect(sessionService.deleteSession).toHaveBeenCalledOnceWith('session-a');
        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith(
            'Session deleted successfully',
            'success',
        );
        expect(router.navigate).toHaveBeenCalledOnceWith(['/my-sessions']);
    });

    it('reports an incomplete or failed delete without navigating', () => {
        sessionService.deleteSession.and.returnValue(of({ results: [] }));

        createComponent();
        loadSession();

        component['deleteSession']();

        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith(
            'Failed to delete session',
            'error',
        );
        expect(router.navigate).not.toHaveBeenCalled();

        commonService.openSnackBar.calls.reset();
        sessionService.deleteSession.and.returnValue(throwError(() => new Error('delete failed')));
        component['deleteSession']();

        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith(
            'Failed to delete session',
            'error',
        );
        expect(router.navigate).not.toHaveBeenCalled();
    });

    it('does not delete when no session is loaded', () => {
        createComponent();
        routeParams.next(convertToParamMap({}));

        component['deleteSession']();

        expect(sessionService.deleteSession).not.toHaveBeenCalled();
    });
});
