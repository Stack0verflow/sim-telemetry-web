import { Component, computed, effect, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatPaginatorModule, type PageEvent } from '@angular/material/paginator';
import { ActivatedRoute, Router, RouterLink, convertToParamMap } from '@angular/router';
import {
    type Observable,
    catchError,
    distinctUntilChanged,
    map,
    of,
    startWith,
    switchMap,
} from 'rxjs';
import { Card } from '../../shared/elements/card/card';
import { Selector } from '../../shared/elements/selector/selector';
import type {
    LeaderboardCategoryOption,
    LeaderboardRequest,
    LeaderboardResponse,
} from '../../shared/interfaces/Leaderboard';
import { Leaderboard as LeaderboardService } from '../../shared/services/leaderboard';
import { sortByName } from '../../shared/utilities/collection';
import { formatLapTime, formatTimestamp } from '../../shared/utilities/time';

/** The maximum number of leaderboard entries per page */
const PAGE_SIZE = 50;

interface SelectOption {
    id: string;
    name: string;
}

type OptionsState =
    | { status: 'loading' }
    | { status: 'error' }
    | { status: 'loaded'; categories: LeaderboardCategoryOption[] };

type RankingState =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'error' }
    | { status: 'loaded'; response: LeaderboardResponse };

@Component({
    imports: [Card, MatPaginatorModule, RouterLink, Selector],
    selector: 'app-leaderboards',
    styleUrl: './leaderboards.scss',
    templateUrl: './leaderboards.html',
})
export class Leaderboards {
    private readonly leaderboardService = inject(LeaderboardService);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);

    constructor() {
        effect(() => this.normalizeRoute());
    }

    private readonly optionsSource: Observable<OptionsState> = this.leaderboardService
        .getOptions()
        .pipe(
            map(({ categories }): OptionsState => ({
                status: 'loaded',
                categories,
            })),
            catchError(() => of({ status: 'error' } as OptionsState)),
            startWith({ status: 'loading' } as OptionsState),
        );

    protected readonly optionsState = toSignal(this.optionsSource, {
        initialValue: { status: 'loading' } as OptionsState,
    });

    private readonly routeParams = toSignal(this.route.queryParamMap, {
        initialValue: convertToParamMap({}),
    });

    protected readonly categories = computed(() => {
        const state = this.optionsState();
        return state.status === 'loaded' ? state.categories : [];
    });

    protected readonly gameOptions = computed(() =>
        this.uniqueOptions(
            this.categories().map(({ gameId, gameName }) => ({ id: gameId, name: gameName })),
        ),
    );

    protected readonly gameOptionNames = computed(() => this.gameOptions().map(({ name }) => name));

    protected readonly selectedGameId = computed(() => {
        const candidate = this.routeParams().get('game');
        return this.gameOptions().some(({ id }) => id === candidate) ? candidate : null;
    });

    protected readonly layoutOptions = computed(() => {
        const gameId = this.selectedGameId();
        if (gameId === null) {
            return [];
        }

        return this.uniqueOptions(
            this.categories()
                .filter((category) => category.gameId === gameId)
                .map(({ layoutId, trackName, layoutName }) => ({
                    id: layoutId,
                    name: `${trackName} - ${layoutName}`,
                })),
        );
    });

    protected readonly layoutOptionNames = computed(() =>
        this.layoutOptions().map(({ name }) => name),
    );

    protected readonly selectedLayoutId = computed(() => {
        const candidate = this.routeParams().get('layout');
        return this.layoutOptions().some(({ id }) => id === candidate) ? candidate : null;
    });

    protected readonly carClassOptions = computed(() => {
        const gameId = this.selectedGameId();
        const layoutId = this.selectedLayoutId();
        if (gameId === null || layoutId === null) {
            return [];
        }

        return this.uniqueValues(
            this.categories()
                .filter((category) => category.gameId === gameId && category.layoutId === layoutId)
                .map(({ carClass }) => carClass),
        );
    });

    protected readonly selectedCarClass = computed(() => {
        const candidate = this.routeParams().get('class');
        return candidate !== null && this.carClassOptions().includes(candidate) ? candidate : null;
    });

    protected readonly conditionOptions = computed(() => {
        const gameId = this.selectedGameId();
        const layoutId = this.selectedLayoutId();
        const carClass = this.selectedCarClass();
        if (gameId === null || layoutId === null || carClass === null) {
            return [];
        }

        return this.uniqueValues(
            this.categories()
                .filter(
                    (category) =>
                        category.gameId === gameId &&
                        category.layoutId === layoutId &&
                        category.carClass === carClass,
                )
                .map(({ conditions }) => conditions),
        );
    });

    protected readonly selectedConditions = computed(() => {
        const candidate = this.routeParams().get('conditions');
        return candidate !== null && this.conditionOptions().includes(candidate) ? candidate : null;
    });

    protected readonly isSelectionComplete = computed(
        () =>
            this.selectedGameId() !== null &&
            this.selectedLayoutId() !== null &&
            this.selectedCarClass() !== null &&
            this.selectedConditions() !== null,
    );

    protected readonly pageNumber = computed(() => {
        if (!this.isSelectionComplete()) {
            return 1;
        }

        const candidate = Number(this.routeParams().get('page'));
        return Number.isSafeInteger(candidate) && candidate > 0 ? candidate : 1;
    });

    protected readonly selectedGameName = computed(
        () => this.gameOptions().find(({ id }) => id === this.selectedGameId())?.name ?? null,
    );

    protected readonly selectedLayoutName = computed(
        () => this.layoutOptions().find(({ id }) => id === this.selectedLayoutId())?.name ?? null,
    );

    protected readonly selectedCategoryLabel = computed(() => {
        if (!this.isSelectionComplete()) {
            return '';
        }

        return [
            this.selectedGameName(),
            this.selectedLayoutName(),
            this.selectedCarClass(),
            this.selectedConditions(),
        ].join(' | ');
    });

    private readonly leaderboardRequest = computed<LeaderboardRequest | null>(() => {
        const gameId = this.selectedGameId();
        const layoutId = this.selectedLayoutId();
        const carClass = this.selectedCarClass();
        const conditions = this.selectedConditions();
        if (gameId === null || layoutId === null || carClass === null || conditions === null) {
            return null;
        }

        return {
            gameId,
            layoutId,
            carClass,
            conditions,
            offset: (this.pageNumber() - 1) * PAGE_SIZE,
            limit: PAGE_SIZE,
        };
    });

    private readonly rankingSource: Observable<RankingState> = toObservable(
        this.leaderboardRequest,
    ).pipe(
        distinctUntilChanged((first, second) => this.queriesMatch(first, second)),
        switchMap((request) => {
            if (request === null) {
                return of({ status: 'idle' } as RankingState);
            }

            return this.leaderboardService.getLeaderboard(request).pipe(
                map((response): RankingState => ({
                    status: 'loaded',
                    response,
                })),
                catchError(() => of({ status: 'error' } as RankingState)),
                startWith({ status: 'loading' } as RankingState),
            );
        }),
    );

    protected readonly rankingState = toSignal(this.rankingSource, {
        initialValue: { status: 'idle' } as RankingState,
    });

    protected readonly resultRangeLabel = computed(() => {
        const state = this.rankingState();
        if (state.status !== 'loaded' || state.response.entries.length === 0) {
            return '';
        }

        const first = (this.pageNumber() - 1) * PAGE_SIZE + 1;
        const last = Math.min(first + state.response.entries.length - 1, state.response.total);
        return `${first}-${last} of ${state.response.total} drivers`;
    });

    private normalizeRoute(): void {
        const state = this.optionsState();
        if (state.status !== 'loaded') {
            return;
        }

        const desired = {
            game: this.selectedGameId(),
            layout: this.selectedLayoutId(),
            class: this.selectedCarClass(),
            conditions: this.selectedConditions(),
            page: this.isSelectionComplete() ? this.pageNumber().toString() : null,
        };
        const params = this.routeParams();

        // check if the current route parameters match the desired query parameters
        const needsNormalization = Object.entries(desired).some(
            ([key, value]) => params.get(key) !== value,
        );

        if (needsNormalization) {
            void this.router.navigate([], {
                relativeTo: this.route,
                queryParams: desired,
                queryParamsHandling: 'merge',
                replaceUrl: true,
            });
        }
    }

    protected updateSelectedGame(value: string): void {
        const gameId = this.gameOptions().some(({ id }) => id === value) ? value : null;
        if (gameId === this.selectedGameId()) {
            return;
        }

        // reset all dependent filters when the game changes
        this.navigateWithFilters({
            game: gameId,
            layout: null,
            class: null,
            conditions: null,
            page: null,
        });
    }

    protected updateSelectedLayout(value: string): void {
        const layoutId = this.layoutOptions().some(({ id }) => id === value) ? value : null;
        if (layoutId === this.selectedLayoutId()) {
            return;
        }

        // reset all dependent filters when the layout changes
        this.navigateWithFilters({
            layout: layoutId,
            class: null,
            conditions: null,
            page: null,
        });
    }

    protected updateSelectedCarClass(value: string): void {
        const carClass = this.carClassOptions().includes(value) ? value : null;
        if (carClass === this.selectedCarClass()) {
            return;
        }

        // reset all dependent filters when the car class changes
        this.navigateWithFilters({
            class: carClass,
            conditions: null,
            page: null,
        });
    }

    protected updateSelectedConditions(value: string): void {
        const conditions = this.conditionOptions().includes(value) ? value : null;
        if (conditions === this.selectedConditions()) {
            return;
        }

        // reset all dependent filters when the conditions change
        this.navigateWithFilters({ conditions, page: conditions === null ? null : 1 });
    }

    protected updatePage(event: PageEvent): void {
        if (!this.isSelectionComplete()) {
            return;
        }

        this.navigateWithFilters({ page: event.pageIndex + 1 });
    }

    protected formatTime(value: number): string {
        return formatLapTime(value);
    }

    protected formatDate(value: string): string {
        return formatTimestamp(value);
    }

    /**
     * Navigates to the current route with the specified query parameters, merging them with existing ones.
     *
     * @param queryParams The query parameters to navigate with.
     */
    private navigateWithFilters(queryParams: Record<string, string | number | null>): void {
        void this.router.navigate([], {
            relativeTo: this.route,
            queryParams,
            queryParamsHandling: 'merge',
        });
    }

    /** Returns a list of unique options, sorted by name. */
    private uniqueOptions(options: SelectOption[]): SelectOption[] {
        return [...new Map(options.map((option) => [option.id, option])).values()].sort(
            (first, second) => sortByName(first.name, second.name),
        );
    }

    /** Returns a list of unique values, sorted by name. */
    private uniqueValues(values: string[]): string[] {
        return [...new Set(values)].sort(sortByName);
    }

    /** Checks if two leaderboard requests match by comparing their properties. */
    private queriesMatch(
        first: LeaderboardRequest | null,
        second: LeaderboardRequest | null,
    ): boolean {
        if (first === null || second === null) {
            return first === second;
        }

        return (
            first.gameId === second.gameId &&
            first.layoutId === second.layoutId &&
            first.carClass === second.carClass &&
            first.conditions === second.conditions &&
            first.offset === second.offset &&
            first.limit === second.limit
        );
    }
}
