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
import type { SessionListItem } from '../../shared/interfaces/Session';
import { Common } from '../../shared/services/common';
import { Session as SessionService } from '../../shared/services/session';
import {
    capitalizeFirstCharacter,
    gameAbbreviationsTransformedById,
    getConditionsIcon,
    getNamesById,
    trackCountriesTransformedById,
} from '../../shared/utilities/collection';
import {
    ALL_FILTER_VALUE,
    MOBILE_FILTER_BREAKPOINT,
    NOT_SPECIFIED_VALUE,
    getFilterOptions,
} from '../../shared/utilities/filter';
import { formatDuration, formatTimestamp, getTimestamp } from '../../shared/utilities/time';

@Component({
    imports: [Card, CdkTrapFocus, FilterCard, MatButtonModule, MatIconModule],
    selector: 'app-my-sessions',
    styleUrl: './my-sessions.scss',
    templateUrl: './my-sessions.html',
})
export class MySessions {
    private readonly sessionService = inject(SessionService);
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

    protected readonly ownSessions = toSignal(
        forkJoin({
            sessions: this.sessionService.getOwnSessions(),
            games: this.commonService.getAllGames(),
            tracks: this.commonService.getAllTracks(),
            trackLayouts: this.commonService.getAllTrackLayouts(),
            cars: this.commonService.getAllCars(),
        }).pipe(
            map(({ sessions, games, tracks, trackLayouts, cars }) => {
                const gamesById = getNamesById(games);
                const gameAbbreviations = gameAbbreviationsTransformedById(games);
                const tracksById = getNamesById(tracks);
                const trackCountries = trackCountriesTransformedById(tracks);
                const trackLayoutsById = new Map(
                    trackLayouts.map((trackLayout) => [trackLayout.id, trackLayout]),
                );
                const carsById = getNamesById(cars);

                return sessions
                    .map((session): SessionListItem => {
                        const trackLayout = trackLayoutsById.get(session.layoutId);
                        const trackName = trackLayout
                            ? (tracksById.get(trackLayout.trackId) ?? 'Unknown track')
                            : 'Unknown track';
                        const layoutName = trackLayout?.name ?? 'Unknown layout';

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
                        };
                    })
                    .sort(
                        (first, second) =>
                            getTimestamp(second.endedAt) - getTimestamp(first.endedAt),
                    );
            }),
            catchError(() => {
                this.hasLoadError.set(true);
                return of([] as SessionListItem[]);
            }),
            finalize(() => this.isLoading.set(false)),
        ),
        { initialValue: [] as SessionListItem[] },
    );

    protected readonly gameNames = computed(() =>
        getFilterOptions(this.ownSessions(), ({ gameName }) => gameName),
    );

    protected readonly trackNames = computed(() =>
        getFilterOptions(this.ownSessions(), ({ trackName }) => trackName),
    );

    protected readonly carNames = computed(() =>
        getFilterOptions(this.ownSessions(), ({ carName }) => carName),
    );

    protected readonly conditionNames = computed(() =>
        getFilterOptions(this.ownSessions(), ({ conditionsName }) => conditionsName),
    );

    protected readonly filteredSessions = computed(() => {
        const game = this.selectedGame();
        const track = this.selectedTrack();
        const car = this.selectedCar();
        const conditions = this.selectedConditions();

        return this.ownSessions().filter(
            (session) =>
                (game === ALL_FILTER_VALUE || session.gameName === game) &&
                (track === ALL_FILTER_VALUE || session.trackName === track) &&
                (car === ALL_FILTER_VALUE || session.carName === car) &&
                (conditions === ALL_FILTER_VALUE || session.conditionsName === conditions),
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
