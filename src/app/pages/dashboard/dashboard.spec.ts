import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import type {
    DashboardData,
    DashboardLeaderboardQueryParams,
    DashboardSessionListItem,
} from '../../shared/interfaces/Dashboard';
import type { PublicSetup, SetupListItem } from '../../shared/interfaces/Setup';
import type { User as UserModel } from '../../shared/interfaces/User';
import { Dashboard as DashboardService } from '../../shared/services/dashboard';
import { User } from '../../shared/services/user';
import { Dashboard } from './dashboard';

const user: UserModel = {
    id: 'user-1',
    username: 'driver',
    email: 'driver@example.com',
    createdAt: '2026-10-03T10:00:00.000Z',
    updatedAt: '2026-10-03T10:00:00.000Z',
};

/** Creates a `DashboardData` instance with default values and optional overrides. */
const makeDashboardData = (overrides: Partial<DashboardData> = {}): DashboardData => ({
    allTimeStats: { sessionCount: 0, drivingTime: 0, lapCount: 0 },
    last30DaysStats: { sessionCount: 0, drivingTime: 0, lapCount: 0 },
    mostDriven: { game: null, track: null, car: null },
    latestSession: null,
    recentSessions: [],
    recentSetups: [],
    comparisonSetups: [],
    latestSessionLeaderboard: null,
    ...overrides,
});

const latestSession = {
    id: 'session-a',
    gameName: 'Game Alpha',
    trackDisplayName: 'Track Alpha',
    carName: 'Car Alpha',
    bestLapTimeLabel: '1:30.000',
    lapCount: 12,
    endedAt: '2026-11-01T11:00:00.000Z',
    endedAtLabel: '11/1/26, 11:00:00 AM',
} as DashboardSessionListItem;

const recentSession = {
    ...latestSession,
    lengthLabel: '48m',
    conditionsName: 'Dry',
    conditionsIcon: 'sunny',
} as DashboardSessionListItem;

const recentSetup = {
    id: 'setup-a',
    name: 'Race setup',
    gameName: 'Game Alpha',
    trackName: 'Track Alpha',
    carName: 'Car Alpha',
    conditionsName: 'Dry',
    conditionsIcon: 'sunny',
    lastUpdatedAt: '2026-11-02T11:00:00.000Z',
    isPublic: false,
} as SetupListItem;

const leaderboardQueryParams: DashboardLeaderboardQueryParams = {
    game: 'game-a',
    layout: 'layout-a',
    class: 'GT3',
    conditions: 'dry',
    page: 1,
};

const leaderboardAction = {
    gameName: 'Game Alpha',
    trackDisplayName: 'Track Alpha',
    carClass: 'GT3',
    conditions: 'dry',
    category: null,
    queryParams: leaderboardQueryParams,
};

describe('Dashboard', () => {
    let component: Dashboard;
    let fixture: ComponentFixture<Dashboard>;
    let dashboardService: jasmine.SpyObj<DashboardService>;
    let router: jasmine.SpyObj<Router>;
    const currentUser = signal<UserModel | null>(user);

    beforeEach(async () => {
        currentUser.set(user);
        dashboardService = jasmine.createSpyObj<DashboardService>('Dashboard', [
            'getDashboardData',
        ]);
        router = jasmine.createSpyObj<Router>('Router', ['navigate']);
        router.navigate.and.resolveTo(true);
        dashboardService.getDashboardData.and.returnValue(of(makeDashboardData()));

        await TestBed.configureTestingModule({
            imports: [Dashboard],
            providers: [
                { provide: DashboardService, useValue: dashboardService },
                { provide: User, useValue: { currentUser: currentUser.asReadonly() } },
                { provide: Router, useValue: router },
            ],
        }).compileComponents();
    });

    function createComponent(): void {
        fixture = TestBed.createComponent(Dashboard);
        component = fixture.componentInstance;
        fixture.detectChanges();
    }

    it('loads dashboard data and exposes the authenticated username', () => {
        const data = makeDashboardData({
            allTimeStats: { sessionCount: 4, drivingTime: 7200000, lapCount: 25 },
        });
        dashboardService.getDashboardData.and.returnValue(of(data));

        createComponent();

        expect(dashboardService.getDashboardData).toHaveBeenCalledOnceWith();
        expect(component['pageState']()).toEqual({ status: 'loaded', data });
        expect(component['dashboardData']()).toBe(data);
        expect(component['username']()).toBe('driver');
    });

    it('shows the loading state while dashboard data is pending', () => {
        dashboardService.getDashboardData.and.returnValue(new Subject<DashboardData>());

        createComponent();

        expect(component['pageState']()).toEqual({ status: 'loading' });
        expect(component['dashboardData']()).toBeNull();
        expect((fixture.nativeElement as HTMLElement).textContent).toContain(
            'Loading your dashboard',
        );
    });

    it('shows the error state when dashboard data cannot be loaded', () => {
        dashboardService.getDashboardData.and.returnValue(
            throwError(() => new Error('Unable to load dashboard')),
        );

        createComponent();

        expect(component['pageState']()).toEqual({ status: 'error' });
        expect(component['dashboardData']()).toBeNull();
        expect(
            (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]'),
        ).not.toBeNull();
        expect((fixture.nativeElement as HTMLElement).textContent).toContain(
            'Dashboard could not be loaded',
        );
    });

    it('keeps an empty dashboard in the loaded state', () => {
        const data = makeDashboardData();
        dashboardService.getDashboardData.and.returnValue(of(data));

        createComponent();

        expect(component['pageState']()).toEqual({ status: 'loaded', data });
        expect(component['dashboardData']()?.latestSession).toBeNull();
        expect(component['dashboardData']()?.recentSessions).toEqual([]);
        expect(component['dashboardData']()?.recentSetups).toEqual([]);
    });

    it('renders the greeting and two onboarding actions for a new user', () => {
        createComponent();

        const host = fixture.nativeElement as HTMLElement;
        const cards = host.querySelectorAll('.next-action-card');

        expect(host.querySelector('.dashboard-header')?.textContent).toContain(
            'Welcome back, driver!',
        );
        expect(cards.length).toBe(2);
        expect(host.textContent).toContain('Record your first session');
        expect(host.textContent).toContain('Add setups to compare');
        expect(host.textContent).not.toContain('Latest-session leaderboard');
    });

    it('connects the onboarding buttons to their actions', () => {
        createComponent();

        const host = fixture.nativeElement as HTMLElement;
        host.querySelector<HTMLButtonElement>('.session-onboarding-action button')?.click();
        host.querySelector<HTMLButtonElement>('.comparison-action button')?.click();

        expect(router.navigate).toHaveBeenCalledWith(['/download']);
        expect(router.navigate).toHaveBeenCalledWith(['/setups']);
    });

    it('renders three populated action cards when a latest session exists', () => {
        dashboardService.getDashboardData.and.returnValue(
            of(
                makeDashboardData({
                    latestSession,
                    comparisonSetups: [
                        { id: 'setup-a', name: 'Race setup' } as PublicSetup,
                        { id: 'setup-b', name: 'Wet setup' } as PublicSetup,
                    ],
                    latestSessionLeaderboard: leaderboardAction,
                }),
            ),
        );
        createComponent();

        const host = fixture.nativeElement as HTMLElement;

        expect(host.querySelectorAll('.next-action-card').length).toBe(3);
        expect(host.querySelector('.latest-session-action')?.textContent).toContain('Track Alpha');
        expect(host.querySelector('.latest-session-action')?.textContent).toContain('1:30.000');
        expect(host.querySelector('.comparison-action')?.textContent).toContain(
            'Continue setup comparison',
        );
        expect(host.querySelector('.comparison-action')?.textContent).toContain('Race setup');
        expect(host.querySelector('.leaderboard-action')?.textContent).toContain(
            'View this leaderboard',
        );
    });

    it('renders the incomplete comparison state for one selected setup', () => {
        dashboardService.getDashboardData.and.returnValue(
            of(
                makeDashboardData({
                    comparisonSetups: [{ id: 'setup-a', name: 'Race setup' } as PublicSetup],
                }),
            ),
        );
        createComponent();

        const comparisonCard = (fixture.nativeElement as HTMLElement).querySelector(
            '.comparison-action',
        );

        expect(comparisonCard?.textContent).toContain('Choose another setup');
        expect(comparisonCard?.textContent).toContain('1 of 3 setups selected');
        expect(comparisonCard?.textContent).toContain('Race setup');
    });

    it('renders all-time, past-30-days and most-driven quick stats', () => {
        dashboardService.getDashboardData.and.returnValue(
            of(
                makeDashboardData({
                    allTimeStats: {
                        sessionCount: 42,
                        drivingTime: 3 * 3600000 + 42 * 60000,
                        lapCount: 518,
                    },
                    last30DaysStats: {
                        sessionCount: 23,
                        drivingTime: 2 * 3600000 + 11 * 60000,
                        lapCount: 271,
                    },
                    mostDriven: {
                        game: {
                            id: 'game-a',
                            name: 'Game Alpha',
                            sessionCount: 30,
                            drivingTime: 1000,
                        },
                        track: {
                            id: 'track-a',
                            name: 'Track Alpha',
                            sessionCount: 18,
                            drivingTime: 800,
                        },
                        car: {
                            id: 'car-a',
                            name: 'Car Alpha',
                            sessionCount: 22,
                            drivingTime: 900,
                        },
                    },
                }),
            ),
        );
        createComponent();

        const quickStats = (fixture.nativeElement as HTMLElement).querySelector('.quick-stats');

        expect(quickStats?.querySelectorAll('.stats-group-card').length).toBe(3);
        expect(quickStats?.querySelectorAll('.stat-tile').length).toBe(9);
        expect(quickStats?.textContent).toContain('42');
        expect(quickStats?.textContent).toContain('3h 42m');
        expect(quickStats?.textContent).toContain('518');
        expect(quickStats?.textContent).toContain('23');
        expect(quickStats?.textContent).toContain('2h 11m');
        expect(quickStats?.textContent).toContain('271');
        expect(quickStats?.textContent).toContain('Game Alpha');
        expect(quickStats?.textContent).toContain('Track Alpha');
        expect(quickStats?.textContent).toContain('Car Alpha');
    });

    it('renders quick-stat and recent-activity empty states for a new user', () => {
        createComponent();

        const host = fixture.nativeElement as HTMLElement;

        expect(host.querySelectorAll('.most-driven-grid .most-driven-name').length).toBe(3);
        expect(host.querySelectorAll('.recent-empty-state').length).toBe(2);
        expect(host.textContent).toContain('No sessions yet');
        expect(host.textContent).toContain('No setups yet');
    });

    it('renders recent sessions and setups as links to their detail pages', () => {
        dashboardService.getDashboardData.and.returnValue(
            of(
                makeDashboardData({
                    recentSessions: [
                        recentSession,
                        {
                            ...recentSession,
                            id: 'session-b',
                            trackDisplayName: 'Track Beta',
                        },
                    ],
                    recentSetups: [
                        recentSetup,
                        { ...recentSetup, id: 'setup-b', name: 'Wet setup' },
                    ],
                }),
            ),
        );
        createComponent();

        const host = fixture.nativeElement as HTMLElement;
        const sessionLinks = host.querySelectorAll<HTMLAnchorElement>('.recent-session-link');
        const setupLinks = host.querySelectorAll<HTMLAnchorElement>('.recent-setup-link');

        expect(sessionLinks.length).toBe(2);
        expect(sessionLinks[0].getAttribute('href')).toBe('/session/session-a');
        expect(sessionLinks[1].getAttribute('href')).toBe('/session/session-b');
        expect(setupLinks.length).toBe(2);
        expect(setupLinks[0].getAttribute('href')).toBe('/setup/setup-a');
        expect(setupLinks[1].getAttribute('href')).toBe('/setup/setup-b');
        expect(host.querySelector('.recent-session-list')?.textContent).toContain('1:30.000');
        expect(host.querySelector('.recent-setup-list')?.textContent).toContain('Wet setup');
    });

    it('connects the recent-activity view-all buttons to their pages', () => {
        createComponent();

        const host = fixture.nativeElement as HTMLElement;
        host.querySelector<HTMLButtonElement>('.view-all-sessions')?.click();
        host.querySelector<HTMLButtonElement>('.view-all-setups')?.click();

        expect(router.navigate).toHaveBeenCalledWith(['/my-sessions']);
        expect(router.navigate).toHaveBeenCalledWith(['/my-setups']);
    });

    it('navigates to the latest session when one exists', () => {
        dashboardService.getDashboardData.and.returnValue(
            of(
                makeDashboardData({
                    latestSession,
                }),
            ),
        );
        createComponent();

        component['viewLatestSession']();

        expect(router.navigate).toHaveBeenCalledOnceWith(['/session', 'session-a']);
    });

    it('does not navigate to a latest session when the dashboard is empty', () => {
        createComponent();

        component['viewLatestSession']();

        expect(router.navigate).not.toHaveBeenCalled();
    });

    it('navigates session onboarding to the download page', () => {
        createComponent();

        component['viewSessionOnboarding']();

        expect(router.navigate).toHaveBeenCalledOnceWith(['/download']);
    });

    it('navigates comparison onboarding and incomplete selections to setups', () => {
        dashboardService.getDashboardData.and.returnValue(
            of(
                makeDashboardData({
                    comparisonSetups: [{ id: 'setup-a' } as PublicSetup],
                }),
            ),
        );
        createComponent();

        component['continueComparison']();

        expect(router.navigate).toHaveBeenCalledOnceWith(['/setups']);
    });

    it('continues setup comparison when at least two setups are selected', () => {
        dashboardService.getDashboardData.and.returnValue(
            of(
                makeDashboardData({
                    comparisonSetups: [
                        { id: 'setup-a' } as PublicSetup,
                        { id: 'setup-b' } as PublicSetup,
                    ],
                }),
            ),
        );
        createComponent();

        component['continueComparison']();

        expect(router.navigate).toHaveBeenCalledOnceWith(['/setup-comparison']);
    });

    it('opens the latest-session leaderboard with matching query parameters', () => {
        dashboardService.getDashboardData.and.returnValue(
            of(
                makeDashboardData({
                    latestSession,
                    latestSessionLeaderboard: leaderboardAction,
                }),
            ),
        );
        createComponent();

        component['viewLatestSessionLeaderboard']();

        expect(router.navigate).toHaveBeenCalledOnceWith(['/leaderboards'], {
            queryParams: leaderboardQueryParams,
        });
    });

    it('falls back to the general leaderboard when no exact category is available', () => {
        dashboardService.getDashboardData.and.returnValue(
            of(
                makeDashboardData({
                    latestSession,
                    latestSessionLeaderboard: {
                        gameName: 'Game Alpha',
                        trackDisplayName: 'Track Alpha',
                        carClass: 'GT3',
                        conditions: 'dry',
                        category: null,
                        queryParams: null,
                    },
                }),
            ),
        );
        createComponent();

        component['viewLatestSessionLeaderboard']();

        expect(router.navigate).toHaveBeenCalledOnceWith(['/leaderboards']);
    });

    it('does not open a leaderboard when there are no sessions', () => {
        createComponent();

        component['viewLatestSessionLeaderboard']();

        expect(router.navigate).not.toHaveBeenCalled();
    });

    it('opens the general leaderboard when a session exists without leaderboard context', () => {
        dashboardService.getDashboardData.and.returnValue(
            of(makeDashboardData({ latestSession, latestSessionLeaderboard: null })),
        );
        createComponent();

        component['viewLatestSessionLeaderboard']();

        expect(router.navigate).toHaveBeenCalledOnceWith(['/leaderboards']);
    });

    it('formats dashboard durations compactly', () => {
        createComponent();

        expect(component['formatCompactDuration'](0)).toBe('0m');
        expect(component['formatCompactDuration'](30000)).toBe('<1m');
        expect(component['formatCompactDuration'](11 * 60000)).toBe('11m');
        expect(component['formatCompactDuration'](2 * 3600000)).toBe('2h');
        expect(component['formatCompactDuration'](2 * 3600000 + 11 * 60000)).toBe('2h 11m');
        expect(component['formatCompactDuration'](-1)).toBe('Unknown');
    });
});
