import { BreakpointObserver, type BreakpointState } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject, Subject, of, throwError } from 'rxjs';
import type { Car, Game, Track, TrackLayout } from '../../shared/interfaces/CommonData';
import type { SessionLap, SessionWithLaps } from '../../shared/interfaces/Session';
import { Common } from '../../shared/services/common';
import { Session as SessionService } from '../../shared/services/session';
import {
    ALL_FILTER_VALUE,
    MOBILE_FILTER_BREAKPOINT,
    NOT_SPECIFIED_VALUE,
} from '../../shared/utilities/filter';
import { MySessions } from './my-sessions';

const games: Game[] = [
    { id: 'game-a', name: 'Game Alpha', abbreviation: 'GA' },
    { id: 'game-b', name: 'Game Beta', abbreviation: 'GB' },
];

const tracks: Track[] = [
    {
        id: 'track-a',
        name: 'Track Alpha',
        abbreviation: 'TA',
        country: 'United States',
        isClockwise: true,
    },
];

const trackLayouts: TrackLayout[] = [
    { id: 'layout-gp', trackId: 'track-a', name: 'GP', length: 5000, turns: 12 },
    { id: 'layout-sprint', trackId: 'track-a', name: 'Sprint', length: 3200, turns: 8 },
];

const cars: Car[] = [
    { id: 'car-a', name: 'Car Alpha', class: 'GT3' },
    { id: 'car-b', name: 'Car Beta', class: 'GT4' },
];

/**
 * Creates a new `SessionLap` object with the given id and lap number.
 */
const makeLap = (id: string, lapNumber: number): SessionLap => ({
    id,
    lapNumber,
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
});

/**
 * Creates a new `SessionWithLaps` object with default values and optional overrides.
 */
const makeSession = (overrides: Partial<SessionWithLaps> = {}): SessionWithLaps => ({
    id: 'session-a',
    userId: 'user-a',
    username: 'driver-a',
    gameId: 'game-a',
    layoutId: 'layout-gp',
    carId: 'car-a',
    status: 'completed',
    length: 754000,
    sessionType: 'race',
    isOnline: true,
    startedAt: '2026-10-01T09:30:00.000Z',
    endedAt: '2026-10-01T10:00:00.000Z',
    conditions: 'dry',
    averageTemperature: 25,
    analysisStatus: 'completed',
    analysisGeneratedAt: null,
    referenceLapId: null,
    analysisMetrics: [],
    analysisFeedback: [],
    metadataHash: 'hash-a',
    isPublic: true,
    laps: [makeLap('lap-a', 1), makeLap('lap-b', 2)],
    ...overrides,
});

const ownSessions: SessionWithLaps[] = [
    makeSession(),
    makeSession({
        id: 'session-b',
        gameId: 'game-b',
        layoutId: 'layout-sprint',
        carId: 'car-b',
        length: 3600000,
        sessionType: 'practice',
        isOnline: false,
        conditions: 'wet',
        endedAt: '2026-10-03T10:00:00.000Z',
        isPublic: false,
        laps: [makeLap('lap-c', 1)],
    }),
    makeSession({
        id: 'session-c',
        gameId: 'missing-game',
        layoutId: 'missing-layout',
        carId: 'missing-car',
        length: -1,
        sessionType: '',
        isOnline: false,
        conditions: '',
        endedAt: 'not-a-date',
        laps: [],
    }),
];

describe('MySessions', () => {
    let component: MySessions;
    let fixture: ComponentFixture<MySessions>;
    let sessionService: jasmine.SpyObj<SessionService>;
    let commonService: jasmine.SpyObj<Common>;
    let breakpointObserver: jasmine.SpyObj<BreakpointObserver>;
    let breakpointState: BehaviorSubject<BreakpointState>;

    beforeEach(async () => {
        sessionService = jasmine.createSpyObj<SessionService>('Session', ['getOwnSessions']);
        commonService = jasmine.createSpyObj<Common>('Common', [
            'getAllGames',
            'getAllTracks',
            'getAllTrackLayouts',
            'getAllCars',
        ]);
        breakpointObserver = jasmine.createSpyObj<BreakpointObserver>('BreakpointObserver', [
            'observe',
            'isMatched',
        ]);
        breakpointState = new BehaviorSubject<BreakpointState>({
            matches: false,
            breakpoints: { [MOBILE_FILTER_BREAKPOINT]: false },
        });

        sessionService.getOwnSessions.and.returnValue(of(ownSessions));
        commonService.getAllGames.and.returnValue(of(games));
        commonService.getAllTracks.and.returnValue(of(tracks));
        commonService.getAllTrackLayouts.and.returnValue(of(trackLayouts));
        commonService.getAllCars.and.returnValue(of(cars));
        breakpointObserver.observe.and.returnValue(breakpointState.asObservable());
        breakpointObserver.isMatched.and.returnValue(false);

        await TestBed.configureTestingModule({
            imports: [MySessions],
            providers: [
                { provide: SessionService, useValue: sessionService },
                { provide: Common, useValue: commonService },
                { provide: BreakpointObserver, useValue: breakpointObserver },
            ],
        }).compileComponents();
    });

    function createComponent(): void {
        fixture = TestBed.createComponent(MySessions);
        component = fixture.componentInstance;
        fixture.detectChanges();
    }

    function setMobileViewport(isMobile: boolean): void {
        breakpointObserver.isMatched.and.returnValue(isMobile);
        breakpointState.next({
            matches: isMobile,
            breakpoints: { [MOBILE_FILTER_BREAKPOINT]: isMobile },
        });
    }

    it('loads, enriches and renders owned sessions in newest-ended order', () => {
        createComponent();

        expect(sessionService.getOwnSessions).toHaveBeenCalledOnceWith();
        expect(commonService.getAllGames).toHaveBeenCalledOnceWith();
        expect(commonService.getAllTracks).toHaveBeenCalledOnceWith();
        expect(commonService.getAllTrackLayouts).toHaveBeenCalledOnceWith();
        expect(commonService.getAllCars).toHaveBeenCalledOnceWith();

        const sessions = component['ownSessions']();
        expect(sessions.map(({ id }) => id)).toEqual(['session-b', 'session-a', 'session-c']);
        expect(sessions[0]).toEqual(
            jasmine.objectContaining({
                gameName: 'Game Beta',
                trackName: 'Track Alpha',
                trackDisplayName: 'Track Alpha (Sprint)',
                carName: 'Car Beta',
                lengthLabel: '01:00:00',
                lapCount: 1,
                sessionModeLabel: 'Offline Practice',
                conditionsName: 'wet',
            }),
        );
        expect(sessions[1]).toEqual(
            jasmine.objectContaining({
                trackDisplayName: 'Track Alpha',
                lengthLabel: '00:12:34',
                lapCount: 2,
                sessionModeLabel: 'Online Race',
            }),
        );
        expect(sessions[2]).toEqual(
            jasmine.objectContaining({
                gameName: 'Unknown game',
                trackName: 'Unknown track',
                trackDisplayName: 'Unknown track',
                layoutName: 'Unknown layout',
                carName: 'Unknown car',
                lengthLabel: 'Unknown',
                lapCount: 0,
                sessionModeLabel: `Offline ${NOT_SPECIFIED_VALUE}`,
                conditionsName: NOT_SPECIFIED_VALUE,
                endedAtLabel: 'Unknown',
            }),
        );

        const host = fixture.nativeElement as HTMLElement;
        const headings = Array.from(host.querySelectorAll('.track-name'), (element) =>
            element.textContent?.trim(),
        );

        expect(headings).toEqual(['Track Alpha (Sprint)', 'Track Alpha', 'Unknown track']);
        expect(host.textContent).toContain('Private');
        expect(host.textContent).toContain('Public');
        expect(host.textContent).toContain('Offline Practice');
        expect(host.textContent).not.toContain('driver-a');
    });

    it('links every session card to its details page', () => {
        createComponent();

        const host = fixture.nativeElement as HTMLElement;
        const links = Array.from(
            host.querySelectorAll<HTMLAnchorElement>('.session-link'),
            (link) => link.getAttribute('href'),
        );

        expect(links).toEqual(['/session/session-b', '/session/session-a', '/session/session-c']);
    });

    it('derives unique sorted filter options using base track names', () => {
        createComponent();

        expect(component['gameNames']()).toEqual(['Game Alpha', 'Game Beta', 'Unknown game']);
        expect(component['trackNames']()).toEqual(['Track Alpha', 'Unknown track']);
        expect(component['carNames']()).toEqual(['Car Alpha', 'Car Beta', 'Unknown car']);
        expect(component['conditionNames']()).toEqual(['dry', NOT_SPECIFIED_VALUE, 'wet']);
    });

    it('combines filters, filters layouts by their base track and restores all results', () => {
        createComponent();

        component['updateSelectedTrack']('Track Alpha');
        expect(component['filteredSessions']().map(({ id }) => id)).toEqual([
            'session-b',
            'session-a',
        ]);

        component['updateSelectedGame']('Game Alpha');
        component['updateSelectedCar']('Car Alpha');
        component['updateSelectedConditions']('dry');

        expect(component['filteredSessions']().map(({ id }) => id)).toEqual(['session-a']);

        component['updateSelectedGame'](ALL_FILTER_VALUE);
        component['updateSelectedTrack'](ALL_FILTER_VALUE);
        component['updateSelectedCar'](ALL_FILTER_VALUE);
        component['updateSelectedConditions'](ALL_FILTER_VALUE);

        expect(component['filteredSessions']().length).toBe(ownSessions.length);
    });

    it('shows the no-match state when filters exclude every session', () => {
        createComponent();

        component['updateSelectedGame']('Game Alpha');
        component['updateSelectedCar']('Car Beta');
        fixture.detectChanges();

        const host = fixture.nativeElement as HTMLElement;
        expect(host.textContent).toContain('No matching sessions');
        expect(host.textContent).toContain(`0 of ${ownSessions.length} sessions`);
    });

    it('shows loading, empty and error states', () => {
        const pendingSessions = new Subject<SessionWithLaps[]>();
        sessionService.getOwnSessions.and.returnValue(pendingSessions);
        createComponent();

        expect((fixture.nativeElement as HTMLElement).textContent).toContain(
            'Loading your sessions',
        );

        pendingSessions.next([]);
        pendingSessions.complete();
        fixture.detectChanges();

        expect((fixture.nativeElement as HTMLElement).textContent).toContain(
            'No sessions available',
        );

        fixture.destroy();
        sessionService.getOwnSessions.and.returnValue(
            throwError(() => new Error('Unable to load sessions')),
        );
        createComponent();

        expect(
            (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]'),
        ).not.toBeNull();
        expect((fixture.nativeElement as HTMLElement).textContent).toContain(
            'Sessions could not be loaded',
        );
    });

    it('opens the filter menu only on mobile and closes it while restoring focus', async () => {
        setMobileViewport(true);
        createComponent();

        const host = fixture.nativeElement as HTMLElement;
        const trigger = host.querySelector<HTMLButtonElement>('.mobile-filter-trigger');
        const panel = host.querySelector<HTMLElement>('.filter-panel');
        const closeButton = host.querySelector<HTMLButtonElement>('.filter-panel-close');

        expect(trigger).not.toBeNull();
        expect(panel).not.toBeNull();
        expect(closeButton).not.toBeNull();

        trigger!.style.display = 'inline-flex';
        trigger!.focus();
        trigger!.click();

        fixture.detectChanges();
        await fixture.whenStable();

        expect(component['isFilterMenuOpen']()).toBeTrue();
        expect(trigger!.getAttribute('aria-expanded')).toBe('true');
        expect(panel!.classList).toContain('is-open');
        expect(panel!.getAttribute('role')).toBe('dialog');
        expect(panel!.getAttribute('aria-modal')).toBe('true');

        closeButton!.click();
        fixture.detectChanges();

        await new Promise<void>((resolve) => setTimeout(resolve));

        expect(component['isFilterMenuOpen']()).toBeFalse();
        expect(document.activeElement).toBe(trigger);
    });

    it('closes the filter menu through the backdrop and Escape without clearing filters', () => {
        setMobileViewport(true);
        createComponent();

        const host = fixture.nativeElement as HTMLElement;
        const backdrop = host.querySelector<HTMLElement>('.filter-backdrop');

        component['updateSelectedGame']('Game Alpha');
        component['openFilterMenu']();

        fixture.detectChanges();
        backdrop!.click();

        expect(component['isFilterMenuOpen']()).toBeFalse();
        expect(component['filteredSessions']().map(({ id }) => id)).toEqual(['session-a']);

        component['openFilterMenu']();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

        expect(component['isFilterMenuOpen']()).toBeFalse();
        expect(component['filteredSessions']().map(({ id }) => id)).toEqual(['session-a']);
    });

    it('resets an open drawer when changing to desktop without clearing filters', () => {
        setMobileViewport(true);
        createComponent();

        component['updateSelectedConditions']('wet');
        component['openFilterMenu']();

        setMobileViewport(false);
        fixture.detectChanges();

        expect(component['isMobileViewport']()).toBeFalse();
        expect(component['isFilterMenuOpen']()).toBeFalse();
        expect(component['filteredSessions']().map(({ id }) => id)).toEqual(['session-b']);

        component['openFilterMenu']();
        expect(component['isFilterMenuOpen']()).toBeFalse();
    });
});
