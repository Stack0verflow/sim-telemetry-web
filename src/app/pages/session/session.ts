import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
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
import { SessionCard } from '../../shared/elements/session-card/session-card';
import type { Car, Game, Track, TrackLayout } from '../../shared/interfaces/CommonData';
import type { SessionDetails } from '../../shared/interfaces/Session';
import { Common } from '../../shared/services/common';
import { Session as SessionService } from '../../shared/services/session';
import { User } from '../../shared/services/user';
import {
    capitalizeFirstCharacter,
    gameAbbreviationsTransformedById,
    getConditionsIcon,
    getNamesById,
    trackCountriesTransformedById,
} from '../../shared/utilities/collection';
import { NOT_SPECIFIED_VALUE } from '../../shared/utilities/filter';
import { formatDuration, formatTimestamp } from '../../shared/utilities/time';

type SessionPageState =
    | { status: 'loading' }
    | { status: 'loaded'; session: SessionDetails }
    | { status: 'not-found' }
    | { status: 'error' };

@Component({
    imports: [Card, MatIconModule, SessionCard],
    selector: 'app-session',
    styleUrl: './session.scss',
    templateUrl: './session.html',
})
export class Session {
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly sessionService = inject(SessionService);
    private readonly commonService = inject(Common);
    private readonly userService = inject(User);

    protected readonly user = this.userService.currentUser;

    private readonly stateSource: Observable<SessionPageState> = this.route.paramMap.pipe(
        map((params) => params.get('id')),
        distinctUntilChanged(),
        switchMap((sessionId): Observable<SessionPageState> => {
            if (!sessionId) {
                return of({ status: 'not-found' });
            }

            return forkJoin({
                session: this.sessionService.getSessionById(sessionId),
                games: this.commonService.getAllGames().pipe(catchError(() => of([] as Game[]))),
                tracks: this.commonService.getAllTracks().pipe(catchError(() => of([] as Track[]))),
                trackLayouts: this.commonService
                    .getAllTrackLayouts()
                    .pipe(catchError(() => of([] as TrackLayout[]))),
                cars: this.commonService.getAllCars().pipe(catchError(() => of([] as Car[]))),
            }).pipe(
                map(({ session, games, tracks, trackLayouts, cars }): SessionPageState => {
                    const gamesById = getNamesById(games);
                    const gameAbbreviations = gameAbbreviationsTransformedById(games);
                    const tracksById = getNamesById(tracks);
                    const trackCountries = trackCountriesTransformedById(tracks);
                    const trackLayoutsById = new Map(
                        trackLayouts.map((trackLayout) => [trackLayout.id, trackLayout]),
                    );
                    const carsById = getNamesById(cars);
                    const trackLayout = trackLayoutsById.get(session.layoutId);
                    const trackName = trackLayout
                        ? (tracksById.get(trackLayout.trackId) ?? 'Unknown track')
                        : 'Unknown track';
                    const layoutName = trackLayout?.name ?? 'Unknown layout';
                    const conditionsName = session.conditions || NOT_SPECIFIED_VALUE;

                    return {
                        status: 'loaded',
                        session: {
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
                            conditionsName,
                            conditionsIcon: getConditionsIcon(session.conditions),
                            endedAtLabel: formatTimestamp(session.endedAt),
                            startedAtLabel: formatTimestamp(session.startedAt),
                            analysisGeneratedAtLabel: session.analysisGeneratedAt
                                ? formatTimestamp(session.analysisGeneratedAt)
                                : null,
                            averageTemperatureLabel: Number.isFinite(session.averageTemperature)
                                ? `${Math.round(session.averageTemperature * 10) / 10} °C`
                                : 'Unknown',
                        },
                    };
                }),
                catchError((error: unknown): Observable<SessionPageState> => {
                    if (error instanceof HttpErrorResponse && error.status === 404) {
                        return of({ status: 'not-found' });
                    }

                    return of({ status: 'error' });
                }),
                startWith({ status: 'loading' } as SessionPageState),
            );
        }),
    );

    private readonly sourcePageState = toSignal(this.stateSource, {
        initialValue: { status: 'loading' } as SessionPageState,
    });

    protected readonly pageState = linkedSignal(() => this.sourcePageState());

    protected readonly session = computed(() => {
        const state = this.pageState();
        return state.status === 'loaded' ? state.session : null;
    });

    protected readonly isOwnSession = computed(() => {
        const session = this.session();
        const user = this.user();
        return session !== null && user !== null && session.userId === user.id;
    });

    protected toggleSessionVisibility(): void {
        const session = this.session();
        if (session === null) {
            return;
        }

        const sessionId = session.id;
        this.sessionService.updateSessionVisibility(sessionId, session.isPublic).subscribe({
            next: (response) => {
                this.pageState.update((state) => {
                    if (
                        state.status !== 'loaded' ||
                        state.session.id !== sessionId ||
                        response.id !== sessionId
                    ) {
                        return state;
                    }

                    return {
                        ...state,
                        session: {
                            ...state.session,
                            isPublic: response.isPublic,
                        },
                    };
                });
                this.commonService.openSnackBar('Session visibility updated', 'success');
            },
            error: () => {
                this.commonService.openSnackBar('Failed to update session visibility', 'error');
            },
        });
    }

    protected deleteSession(): void {
        const session = this.session();
        if (session === null) {
            return;
        }

        this.sessionService.deleteSession(session.id).subscribe({
            next: (response) => {
                const deleted = response.results.some(
                    (result) => result.id === session.id && result.status === 'deleted',
                );

                if (!deleted) {
                    this.commonService.openSnackBar('Failed to delete session', 'error');
                    return;
                }

                this.commonService.openSnackBar('Session deleted successfully', 'success');
                void this.router.navigate(['/my-sessions']);
            },
            error: () => {
                this.commonService.openSnackBar('Failed to delete session', 'error');
            },
        });
    }
}
