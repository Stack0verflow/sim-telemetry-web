import { CdkTrapFocus } from '@angular/cdk/a11y';
import { BreakpointObserver } from '@angular/cdk/layout';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import {
    Component,
    ElementRef,
    HostListener,
    computed,
    inject,
    signal,
    viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, finalize, forkJoin, map, of, tap } from 'rxjs';
import { Card } from '../../shared/elements/card/card';
import { FilterCard } from '../../shared/elements/filter-card/filter-card';
import type { SetupListItem } from '../../shared/interfaces/Setup';
import { Common } from '../../shared/services/common';
import { Setup as SetupService } from '../../shared/services/setup';
import {
    gameAbbreviationsTransformedById,
    getConditionsIcon,
    getNamesById,
    trackCountriesTransformedById,
} from '../../shared/utilities/collection';
import {
    ALL_FILTER_VALUE,
    NOT_SPECIFIED_VALUE,
    getFilterOptions,
    MOBILE_FILTER_BREAKPOINT,
} from '../../shared/utilities/filter';
import { formatTimestamp, getTimestamp } from '../../shared/utilities/time';

@Component({
    imports: [Card, CdkTrapFocus, FilterCard, MatButtonModule, MatIconModule],
    selector: 'app-my-setups',
    styleUrl: './my-setups.scss',
    templateUrl: './my-setups.html',
})
export class MySetups {
    private readonly setupService = inject(SetupService);
    private readonly commonService = inject(Common);
    private readonly breakpointObserver = inject(BreakpointObserver);

    protected readonly isLoading = signal(true);
    protected readonly hasLoadError = signal(false);
    protected readonly isFilterMenuOpen = signal(false);

    private readonly filterToggle = viewChild('filterToggle', { read: ElementRef });

    protected readonly isMobileViewport = toSignal(
        this.breakpointObserver.observe(MOBILE_FILTER_BREAKPOINT).pipe(
            tap(({ matches }) => {
                if (!matches) {
                    this.isFilterMenuOpen.set(false);
                }
            }),
            map(({ matches }) => matches),
        ),
        { initialValue: this.breakpointObserver.isMatched(MOBILE_FILTER_BREAKPOINT) },
    );

    private readonly selectedGame = signal(ALL_FILTER_VALUE);
    private readonly selectedTrack = signal(ALL_FILTER_VALUE);
    private readonly selectedCar = signal(ALL_FILTER_VALUE);
    private readonly selectedConditions = signal(ALL_FILTER_VALUE);

    protected readonly ownSetups = toSignal(
        forkJoin({
            setups: this.setupService.getOwnSetups(),
            games: this.commonService.getAllGames(),
            tracks: this.commonService.getAllTracks(),
            cars: this.commonService.getAllCars(),
        }).pipe(
            map(({ setups, games, tracks, cars }) => {
                const gamesById = getNamesById(games);
                const gameAbbreviations = gameAbbreviationsTransformedById(games);
                const tracksById = getNamesById(tracks);
                const trackCountries = trackCountriesTransformedById(tracks);
                const carsById = getNamesById(cars);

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
            }),
            catchError(() => {
                this.hasLoadError.set(true);
                return of([] as SetupListItem[]);
            }),
            finalize(() => this.isLoading.set(false)),
        ),
        { initialValue: [] as SetupListItem[] },
    );

    protected readonly gameNames = computed(() =>
        getFilterOptions(this.ownSetups(), ({ gameName }) => gameName),
    );

    protected readonly trackNames = computed(() =>
        getFilterOptions(this.ownSetups(), ({ trackName }) => trackName),
    );

    protected readonly carNames = computed(() =>
        getFilterOptions(this.ownSetups(), ({ carName }) => carName),
    );

    protected readonly conditionNames = computed(() =>
        getFilterOptions(this.ownSetups(), ({ conditionsName }) => conditionsName),
    );

    protected readonly filteredSetups = computed(() => {
        const game = this.selectedGame();
        const track = this.selectedTrack();
        const car = this.selectedCar();
        const conditions = this.selectedConditions();

        return this.ownSetups().filter(
            (setup) =>
                (game === ALL_FILTER_VALUE || setup.gameName === game) &&
                (track === ALL_FILTER_VALUE || setup.trackName === track) &&
                (car === ALL_FILTER_VALUE || setup.carName === car) &&
                (conditions === ALL_FILTER_VALUE || setup.conditionsName === conditions),
        );
    });

    protected updateSelectedGame(game: string): void {
        this.selectedGame.set(game);
    }

    protected updateSelectedTrack(track: string): void {
        this.selectedTrack.set(track);
    }

    protected updateSelectedCar(car: string): void {
        this.selectedCar.set(car);
    }

    protected updateSelectedConditions(conditions: string): void {
        this.selectedConditions.set(conditions);
    }

    protected openFilterMenu(): void {
        if (this.isMobileViewport()) {
            this.isFilterMenuOpen.set(true);
        }
    }

    protected closeFilterMenu(): void {
        if (!this.isFilterMenuOpen()) {
            return;
        }

        this.isFilterMenuOpen.set(false);
        setTimeout(() => this.filterToggle()?.nativeElement?.focus({ preventScroll: true }));
    }

    @HostListener('document:keydown.escape')
    protected closeFilterMenuOnEscape(): void {
        this.closeFilterMenu();
    }
}
