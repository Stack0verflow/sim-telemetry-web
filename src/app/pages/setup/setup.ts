import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import {
    Observable,
    catchError,
    distinctUntilChanged,
    forkJoin,
    map,
    of,
    startWith,
    switchMap,
} from 'rxjs';
import { Card } from '../../shared/elements/card/card';
import { SetupCard } from '../../shared/elements/setup-card/setup-card';
import type { Car, Game, Track } from '../../shared/interfaces/CommonData';
import type { PublicSetup, SetupListItem } from '../../shared/interfaces/Setup';
import { Common } from '../../shared/services/common';
import { User } from '../../shared/services/user';
import { Setup as SetupService } from '../../shared/services/setup';
import {
    gameAbbreviationsTransformedById,
    getConditionsIcon,
    getNamesById,
    trackCountriesTransformedById,
} from '../../shared/utilities/collection';
import { NOT_SPECIFIED_VALUE } from '../../shared/utilities/filter';
import { formatTimestamp } from '../../shared/utilities/time';

type SetupPageState =
    | { status: 'loading' }
    | { status: 'loaded'; setup: SetupListItem }
    | { status: 'not-found' }
    | { status: 'error' };

@Component({
    imports: [Card, SetupCard, MatIconModule],
    selector: 'app-setup',
    styleUrl: './setup.scss',
    templateUrl: './setup.html',
})
export class Setup {
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly setupService = inject(SetupService);
    private readonly commonService = inject(Common);
    private readonly userService = inject(User);

    protected readonly user = this.userService.currentUser;

    protected setupsToCompare = signal<PublicSetup[]>(this.commonService.getSetupsToCompare());

    private readonly favoriteSetupIdsSource = toSignal(
        this.setupService.getOwnFavoriteSetups().pipe(
            map((setups) => setups.map(({ id }) => id)),
            catchError(() => of([] as string[])),
        ),
        { initialValue: [] as string[] },
    );

    protected readonly favoriteSetups = linkedSignal(() => this.favoriteSetupIdsSource());

    private readonly stateSource: Observable<SetupPageState> = this.route.paramMap.pipe(
        map((params) => params.get('id')),
        distinctUntilChanged(),
        switchMap((setupId): Observable<SetupPageState> => {
            if (!setupId) {
                return of({ status: 'not-found' });
            }

            return forkJoin({
                setup: this.setupService.getSetupById(setupId),
                games: this.commonService.getAllGames().pipe(catchError(() => of([] as Game[]))),
                tracks: this.commonService.getAllTracks().pipe(catchError(() => of([] as Track[]))),
                cars: this.commonService.getAllCars().pipe(catchError(() => of([] as Car[]))),
            }).pipe(
                map(({ setup, games, tracks, cars }): SetupPageState => {
                    const gamesById = getNamesById(games);
                    const gameAbbreviations = gameAbbreviationsTransformedById(games);
                    const tracksById = getNamesById(tracks);
                    const carsById = getNamesById(cars);
                    const trackCountries = trackCountriesTransformedById(tracks);
                    const conditionsName = setup.conditions || NOT_SPECIFIED_VALUE;

                    return {
                        status: 'loaded',
                        setup: {
                            ...setup,
                            conditions: conditionsName,
                            gameName: gamesById.get(setup.gameId) ?? 'Unknown game',
                            gameAbbreviation: gameAbbreviations.get(setup.gameId) ?? '',
                            trackName: tracksById.get(setup.trackId) ?? 'Unknown track',
                            trackCountry: trackCountries.get(setup.trackId) ?? '',
                            carName: setup.carId
                                ? (carsById.get(setup.carId) ?? 'Unknown car')
                                : NOT_SPECIFIED_VALUE,
                            conditionsName,
                            conditionsIcon: getConditionsIcon(setup.conditions),
                            createdAtLabel: formatTimestamp(setup.createdAt),
                            lastUpdatedAtLabel: formatTimestamp(setup.lastUpdatedAt),
                        },
                    };
                }),
                catchError((error: unknown): Observable<SetupPageState> => {
                    if (error instanceof HttpErrorResponse && error.status === 404) {
                        return of({ status: 'not-found' });
                    }

                    return of({ status: 'error' });
                }),
                startWith({ status: 'loading' } as SetupPageState),
            );
        }),
    );

    private readonly sourcePageState = toSignal(this.stateSource, {
        initialValue: { status: 'loading' } as SetupPageState,
    });

    protected readonly pageState = linkedSignal(() => this.sourcePageState());

    protected readonly setup = computed(() => {
        const state = this.pageState();
        return state.status === 'loaded' ? state.setup : null;
    });

    protected readonly isSetupFavorite = computed(() => {
        const setup = this.setup();
        const favoriteSetups = this.favoriteSetups();

        return setup !== null && favoriteSetups.includes(setup.id);
    });

    protected readonly isOwnSetup = computed(() => {
        const setup = this.setup();
        const user = this.user();

        return setup !== null && user !== null && setup.userId === user.id;
    });

    toggleSetupVisibility(): void {
        const setup = this.setup();
        if (setup !== null) {
            const setupId: string = setup.id;
            const isCurrentlyPublic: boolean = setup.isPublic;

            this.setupService.updateSetupVisibility(setupId, isCurrentlyPublic).subscribe({
                next: (response) => {
                    this.pageState.update((state) => {
                        if (
                            state.status !== 'loaded' ||
                            state.setup.id !== setupId ||
                            response.id !== setupId
                        ) {
                            return state;
                        }

                        return {
                            ...state,
                            setup: {
                                ...state.setup,
                                isPublic: response.isPublic,
                                lastUpdatedAt: response.lastUpdatedAt,
                                lastUpdatedAtLabel: formatTimestamp(response.lastUpdatedAt),
                            },
                        };
                    });
                },
                error: () => {
                    this.commonService.openSnackBar('Failed to update setup visibility', 'error');
                },
            });
        }
    }

    updateFavoriteSetups(setupId: string): void {
        const setup = this.setup();
        if (!setup || setupId !== setup.id) {
            return;
        }

        const isSetupCurrentlyFavorite = this.favoriteSetups().includes(setupId);

        const request$ = isSetupCurrentlyFavorite
            ? this.setupService.unfavoriteSetup(setup.id)
            : this.setupService.favoriteSetup(setup.id);

        request$.subscribe({
            next: (response) => {
                this.favoriteSetups.update((ids) => {
                    const remainingIds = ids.filter((id) => id !== response.id);
                    return response.isFavorite ? [...remainingIds, response.id] : remainingIds;
                });
            },
            error: () => {
                this.commonService.openSnackBar('Failed to update favorite status', 'error');
            },
        });
    }

    updateSetupsToCompare(setups: PublicSetup[]): void {
        if (this.setupsToCompare().length <= 3) {
            this.setupsToCompare.set(setups);
            this.commonService.setSetupsToCompare(this.setupsToCompare());
        } else {
            this.commonService.openSnackBar('You can only select 3 setups to compare');
        }
    }

    deleteSetup(): void {
        const setup = this.setup();
        if (setup !== null) {
            const setupId: string = setup.id;

            this.setupService.deleteSetup(setupId).subscribe({
                next: (response) => {
                    const deleted = response.results.some(
                        (result) => result.id === setup.id && result.status === 'deleted',
                    );

                    if (deleted) {
                        this.commonService.openSnackBar('Setup deleted successfully', 'success');
                    }

                    void this.router.navigate(['/setups']);
                },
                error: () => {
                    this.commonService.openSnackBar('Failed to delete setup', 'error');
                },
            });
        }
    }
}
