import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import {
    ActivatedRoute,
    type NavigationExtras,
    Router,
    convertToParamMap,
    provideRouter,
} from '@angular/router';
import { BehaviorSubject, Subject, of, throwError } from 'rxjs';
import type {
    LeaderboardCategoryOption,
    LeaderboardRequest,
    LeaderboardResponse,
} from '../../shared/interfaces/Leaderboard';
import { Leaderboard as LeaderboardService } from '../../shared/services/leaderboard';
import { Leaderboards } from './leaderboards';

const categories: LeaderboardCategoryOption[] = [
    {
        gameId: 'game-b',
        gameName: 'Game Beta',
        layoutId: 'layout-b',
        trackName: 'Track Beta',
        layoutName: 'Sprint',
        carClass: 'Touring',
        conditions: 'dry',
    },
    {
        gameId: 'game-a',
        gameName: 'Game Alpha',
        layoutId: 'layout-a',
        trackName: 'Track Alpha',
        layoutName: 'GP',
        carClass: 'GT3',
        conditions: 'wet',
    },
    {
        gameId: 'game-a',
        gameName: 'Game Alpha',
        layoutId: 'layout-a',
        trackName: 'Track Alpha',
        layoutName: 'GP',
        carClass: 'GT3',
        conditions: 'dry',
    },
];

const rankingResponse: LeaderboardResponse = {
    entries: [
        {
            rank: 1,
            username: 'Driver One',
            carName: 'Car One',
            lapTime: 92345,
            sessionId: 'session-a',
            sessionEndedAt: '2026-10-20T12:30:00.000Z',
        },
    ],
    total: 51,
};

describe('Leaderboards', () => {
    let component: Leaderboards;
    let fixture: ComponentFixture<Leaderboards>;
    let leaderboardService: jasmine.SpyObj<LeaderboardService>;
    let router: Router;
    let routeParams: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
    let currentParams: Record<string, string>;

    beforeEach(async () => {
        leaderboardService = jasmine.createSpyObj<LeaderboardService>('Leaderboard', [
            'getOptions',
            'getLeaderboard',
        ]);
        leaderboardService.getOptions.and.returnValue(of({ categories }));
        leaderboardService.getLeaderboard.and.returnValue(of(rankingResponse));
        currentParams = {};
        routeParams = new BehaviorSubject(convertToParamMap(currentParams));

        await TestBed.configureTestingModule({
            imports: [Leaderboards],
            providers: [
                provideRouter([]),
                { provide: LeaderboardService, useValue: leaderboardService },
                { provide: ActivatedRoute, useValue: { queryParamMap: routeParams } },
            ],
        }).compileComponents();

        router = TestBed.inject(Router);
        spyOn(router, 'navigate').and.callFake(
            (_commands: unknown[], extras?: NavigationExtras): Promise<boolean> => {
                const nextParams =
                    extras?.queryParamsHandling === 'merge' ? { ...currentParams } : {};

                for (const [key, value] of Object.entries(extras?.queryParams ?? {})) {
                    if (value === null || value === undefined) {
                        delete nextParams[key];
                    } else {
                        nextParams[key] = String(value);
                    }
                }

                currentParams = nextParams;
                routeParams.next(convertToParamMap(currentParams));
                return Promise.resolve(true);
            },
        );
    });

    function setRouteParams(params: Record<string, string>): void {
        currentParams = params;
        routeParams.next(convertToParamMap(currentParams));
    }

    function createComponent(): void {
        fixture = TestBed.createComponent(Leaderboards);
        component = fixture.componentInstance;
        fixture.detectChanges();
        tick();
        fixture.detectChanges();
    }

    it('loads sorted cascading choices without requesting an incomplete leaderboard', fakeAsync(() => {
        createComponent();

        expect(component).toBeTruthy();
        expect(leaderboardService.getOptions).toHaveBeenCalledOnceWith();
        expect(component['gameOptions']()).toEqual([
            { id: 'game-a', name: 'Game Alpha' },
            { id: 'game-b', name: 'Game Beta' },
        ]);
        expect(component['layoutOptions']()).toEqual([]);
        expect(leaderboardService.getLeaderboard).not.toHaveBeenCalled();

        const host = fixture.nativeElement as HTMLElement;
        expect(host.textContent).toContain('Select a leaderboard');
        expect(host.querySelectorAll('app-selector')).toHaveSize(4);
        expect(host.querySelectorAll('.selector-header[aria-disabled="true"]')).toHaveSize(3);
    }));

    it('uses inert defaults for incomplete selections and ignores incomplete pagination', fakeAsync(() => {
        createComponent();
        (router.navigate as jasmine.Spy).calls.reset();

        expect(component['pageNumber']()).toBe(1);
        expect(component['selectedCategoryLabel']()).toBe('');
        expect(component['resultRangeLabel']()).toBe('');

        component['updatePage']({ pageIndex: 2 } as never);
        component['updateSelectedGame']('unknown-game');

        expect(router.navigate).not.toHaveBeenCalled();
    }));

    it('restores a complete URL selection and renders the requested ranking page', fakeAsync(() => {
        setRouteParams({
            game: 'game-a',
            layout: 'layout-a',
            class: 'GT3',
            conditions: 'dry',
            page: '2',
        });

        createComponent();

        expect(leaderboardService.getLeaderboard).toHaveBeenCalledOnceWith({
            gameId: 'game-a',
            layoutId: 'layout-a',
            carClass: 'GT3',
            conditions: 'dry',
            offset: 50,
            limit: 50,
        });
        expect(component['layoutOptions']()).toEqual([
            { id: 'layout-a', name: 'Track Alpha - GP' },
        ]);
        expect(component['conditionOptions']()).toEqual(['dry', 'wet']);

        const host = fixture.nativeElement as HTMLElement;
        expect(host.textContent).toContain('Driver One');
        expect(host.textContent).toContain('Car One');
        expect(host.textContent).toContain('1:32.345');
        expect(host.textContent).toContain('51-51 of 51 drivers');
        expect(host.querySelector('a[href="/session/session-a"]')).not.toBeNull();
    }));

    it('clears downstream filters when the game changes', fakeAsync(() => {
        setRouteParams({
            game: 'game-a',
            layout: 'layout-a',
            class: 'GT3',
            conditions: 'dry',
            page: '1',
        });
        createComponent();
        (router.navigate as jasmine.Spy).calls.reset();

        component['updateSelectedGame']('game-b');
        tick();

        expect(router.navigate).toHaveBeenCalledOnceWith([], {
            relativeTo: TestBed.inject(ActivatedRoute),
            queryParams: {
                game: 'game-b',
                layout: null,
                class: null,
                conditions: null,
                page: null,
            },
            queryParamsHandling: 'merge',
        });
        expect(component['selectedGameId']()).toBe('game-b');
        expect(component['selectedLayoutId']()).toBeNull();
        expect(component['isSelectionComplete']()).toBeFalse();
    }));

    it('normalizes invalid downstream URL parameters without requesting rankings', fakeAsync(() => {
        setRouteParams({
            game: 'game-a',
            layout: 'layout-b',
            class: 'Touring',
            conditions: 'dry',
            page: '4',
        });

        createComponent();

        expect(leaderboardService.getLeaderboard).not.toHaveBeenCalled();
        expect(router.navigate).toHaveBeenCalledWith([], {
            relativeTo: TestBed.inject(ActivatedRoute),
            queryParams: {
                game: 'game-a',
                layout: null,
                class: null,
                conditions: null,
                page: null,
            },
            queryParamsHandling: 'merge',
            replaceUrl: true,
        });
    }));

    it('requests the next fixed-size server page and updates URL state', fakeAsync(() => {
        setRouteParams({
            game: 'game-a',
            layout: 'layout-a',
            class: 'GT3',
            conditions: 'dry',
            page: '1',
        });
        createComponent();
        leaderboardService.getLeaderboard.calls.reset();
        (router.navigate as jasmine.Spy).calls.reset();

        component['updatePage']({ pageIndex: 1 } as never);
        tick();
        fixture.detectChanges();

        expect(router.navigate).toHaveBeenCalledOnceWith([], {
            relativeTo: TestBed.inject(ActivatedRoute),
            queryParams: { page: 2 },
            queryParamsHandling: 'merge',
        });
        expect(leaderboardService.getLeaderboard).toHaveBeenCalledOnceWith(
            jasmine.objectContaining({ offset: 50, limit: 50 }),
        );
    }));

    it('normalizes an invalid page number to the first page', fakeAsync(() => {
        setRouteParams({
            game: 'game-a',
            layout: 'layout-a',
            class: 'GT3',
            conditions: 'dry',
            page: 'not-a-page',
        });

        createComponent();

        expect(component['pageNumber']()).toBe(1);
        expect(leaderboardService.getLeaderboard).toHaveBeenCalledWith(
            jasmine.objectContaining({ offset: 0 }),
        );
    }));

    it('validates selector updates and leaves unchanged selections alone', fakeAsync(() => {
        setRouteParams({
            game: 'game-a',
            layout: 'layout-a',
            class: 'GT3',
            conditions: 'dry',
            page: '1',
        });
        createComponent();
        const componentWithNavigation = component as unknown as {
            navigateWithFilters(queryParams: Record<string, string | number | null>): void;
        };
        const navigateWithFilters = spyOn(componentWithNavigation, 'navigateWithFilters');

        component['updateSelectedGame']('game-a');
        component['updateSelectedLayout']('layout-a');
        component['updateSelectedCarClass']('GT3');
        component['updateSelectedConditions']('dry');
        expect(navigateWithFilters).not.toHaveBeenCalled();

        component['updateSelectedGame']('unknown-game');
        component['updateSelectedLayout']('unknown-layout');
        component['updateSelectedCarClass']('unknown-class');
        component['updateSelectedConditions']('unknown-conditions');

        expect(navigateWithFilters.calls.allArgs()).toEqual([
            [
                {
                    game: null,
                    layout: null,
                    class: null,
                    conditions: null,
                    page: null,
                },
            ],
            [{ layout: null, class: null, conditions: null, page: null }],
            [{ class: null, conditions: null, page: null }],
            [{ conditions: null, page: null }],
        ]);
    }));

    it('compares nullable leaderboard requests across every request field', fakeAsync(() => {
        createComponent();
        const request: LeaderboardRequest = {
            gameId: 'game-a',
            layoutId: 'layout-a',
            carClass: 'GT3',
            conditions: 'dry',
            offset: 0,
            limit: 50,
        };

        expect(component['queriesMatch'](null, null)).toBeTrue();
        expect(component['queriesMatch'](null, request)).toBeFalse();
        expect(component['queriesMatch'](request, { ...request })).toBeTrue();
        expect(component['queriesMatch'](request, { ...request, limit: 25 })).toBeFalse();
    }));

    it('shows option, ranking and empty-result states', fakeAsync(() => {
        leaderboardService.getOptions.and.returnValue(throwError(() => new Error('failed')));
        createComponent();

        expect((fixture.nativeElement as HTMLElement).textContent).toContain(
            'Leaderboard categories could not be loaded',
        );

        fixture.destroy();
        leaderboardService.getOptions.and.returnValue(of({ categories }));
        leaderboardService.getLeaderboard.and.returnValue(throwError(() => new Error('failed')));
        setRouteParams({
            game: 'game-a',
            layout: 'layout-a',
            class: 'GT3',
            conditions: 'dry',
            page: '1',
        });
        createComponent();

        expect((fixture.nativeElement as HTMLElement).textContent).toContain(
            'Leaderboard could not be loaded',
        );

        fixture.destroy();
        leaderboardService.getLeaderboard.and.returnValue(of({ entries: [], total: 0 }));
        createComponent();

        expect((fixture.nativeElement as HTMLElement).textContent).toContain('No ranked laps');
    }));

    it('cancels a superseded ranking request', fakeAsync(() => {
        const dryRequest = new Subject<LeaderboardResponse>();
        const wetRequest = new Subject<LeaderboardResponse>();
        leaderboardService.getLeaderboard.and.callFake((query) =>
            query.conditions === 'dry' ? dryRequest : wetRequest,
        );
        setRouteParams({
            game: 'game-a',
            layout: 'layout-a',
            class: 'GT3',
            conditions: 'dry',
            page: '1',
        });
        createComponent();

        expect(dryRequest.observed).toBeTrue();

        setRouteParams({
            game: 'game-a',
            layout: 'layout-a',
            class: 'GT3',
            conditions: 'wet',
            page: '1',
        });
        fixture.detectChanges();
        tick();

        expect(dryRequest.observed).toBeFalse();
        expect(wetRequest.observed).toBeTrue();

        wetRequest.next({ entries: [], total: 0 });
        wetRequest.complete();
        tick();
        fixture.detectChanges();

        expect((fixture.nativeElement as HTMLElement).textContent).toContain('No ranked laps');
    }));
});
