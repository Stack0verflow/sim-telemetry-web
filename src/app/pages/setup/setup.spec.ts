import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, ParamMap, Router, convertToParamMap } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import type { Car, Game, Track } from '../../shared/interfaces/CommonData';
import type { PublicSetup } from '../../shared/interfaces/Setup';
import type { User as UserModel } from '../../shared/interfaces/User';
import { Common } from '../../shared/services/common';
import { Setup as SetupService } from '../../shared/services/setup';
import { User } from '../../shared/services/user';
import { NOT_SPECIFIED_VALUE } from '../../shared/utilities/filter';
import { Setup } from './setup';

const game: Game = { id: 'game-a', name: 'Game Alpha', abbreviation: 'GA' };
const track: Track = {
    id: 'track-a',
    name: 'Track Alpha',
    abbreviation: 'TA',
    country: 'United States',
    isClockwise: true,
};
const car: Car = { id: 'car-a', name: 'Car Alpha', class: 'GT3' };

/**
 * Creates a new `PublicSetup` object with optional overrides.
 *
 * @param overrides Partial properties to override in the default setup.
 * @returns A new `PublicSetup` object.
 */
const makeSetup = (overrides: Partial<PublicSetup> = {}): PublicSetup => ({
    id: 'setup-a',
    name: 'Race setup',
    username: 'Driver A',
    userId: 'user-a',
    gameId: game.id,
    trackId: track.id,
    carId: car.id,
    conditions: 'dry',
    sourcePath: null,
    valuesHash: 'hash-a',
    createdAt: '2026-09-01T10:00:00.000Z',
    lastUpdatedAt: '2026-10-01T10:00:00.000Z',
    isPublic: true,
    values: [],
    ...overrides,
});

describe('Setup', () => {
    let component: Setup;
    let fixture: ComponentFixture<Setup>;
    let setupService: jasmine.SpyObj<SetupService>;
    let commonService: jasmine.SpyObj<Common>;
    let router: jasmine.SpyObj<Router>;
    let routeParams: Subject<ParamMap>;
    let currentUser: ReturnType<typeof signal<UserModel | null>>;

    beforeEach(async () => {
        setupService = jasmine.createSpyObj<SetupService>('Setup', [
            'getOwnFavoriteSetups',
            'getSetupById',
            'favoriteSetup',
            'unfavoriteSetup',
            'updateSetupVisibility',
            'deleteSetup',
        ]);
        commonService = jasmine.createSpyObj<Common>('Common', [
            'getSetupsToCompare',
            'setSetupsToCompare',
            'getAllGames',
            'getAllTracks',
            'getAllCars',
            'openSnackBar',
        ]);
        router = jasmine.createSpyObj<Router>('Router', ['navigate']);
        routeParams = new Subject<ParamMap>();
        currentUser = signal<UserModel | null>(null);

        setupService.getOwnFavoriteSetups.and.returnValue(of([makeSetup({ id: 'favorite-a' })]));
        setupService.getSetupById.and.returnValue(of(makeSetup()));
        setupService.favoriteSetup.and.returnValue(
            of({ id: 'setup-a', isFavorite: true, createdAt: '2026-10-12T10:00:00.000Z' }),
        );
        setupService.unfavoriteSetup.and.returnValue(
            of({ id: 'setup-a', isFavorite: false, createdAt: '2026-10-12T10:00:00.000Z' }),
        );
        commonService.getSetupsToCompare.and.returnValue([]);
        commonService.getAllGames.and.returnValue(of([game]));
        commonService.getAllTracks.and.returnValue(of([track]));
        commonService.getAllCars.and.returnValue(of([car]));

        await TestBed.configureTestingModule({
            imports: [Setup],
            providers: [
                { provide: SetupService, useValue: setupService },
                { provide: Common, useValue: commonService },
                { provide: User, useValue: { currentUser } },
                { provide: ActivatedRoute, useValue: { paramMap: routeParams } },
                { provide: Router, useValue: router },
            ],
        }).compileComponents();
    });

    function createComponent(): void {
        fixture = TestBed.createComponent(Setup);
        component = fixture.componentInstance;
        fixture.detectChanges();
    }

    /**
     * Loads the setup with the specified ID by updating the route parameters and triggering change detection.
     *
     * @param setupId The ID of the setup to load. Defaults to 'setup-a'.
     */
    function loadSetup(setupId = 'setup-a'): void {
        routeParams.next(convertToParamMap({ id: setupId }));
        fixture.detectChanges();
    }

    it('loads and enriches the setup and its favorite setup IDs', () => {
        createComponent();
        loadSetup();

        expect(component).toBeTruthy();
        expect(setupService.getOwnFavoriteSetups).toHaveBeenCalledOnceWith();
        expect(component['favoriteSetups']()).toEqual(['favorite-a']);
        expect(component['setup']()).toEqual(
            jasmine.objectContaining({
                id: 'setup-a',
                gameName: 'Game Alpha',
                gameAbbreviation: 'ga',
                trackName: 'Track Alpha',
                trackCountry: 'united_states',
                carName: 'Car Alpha',
                conditionsName: 'dry',
                conditionsIcon: 'sunny',
            }),
        );
    });

    it('uses an empty favorite list when loading favorites fails', () => {
        setupService.getOwnFavoriteSetups.and.returnValue(
            throwError(() => new Error('favorites failed')),
        );
        createComponent();
        loadSetup();

        expect(component['favoriteSetups']()).toEqual([]);
    });

    it('keeps the loading state until all setup data completes', () => {
        const setupResponse = new Subject<PublicSetup>();
        setupService.getSetupById.and.returnValue(setupResponse);
        createComponent();
        loadSetup();

        expect(component['pageState']().status).toBe('loading');
    });

    it('shows not found when the route has no setup id', () => {
        createComponent();
        routeParams.next(convertToParamMap({}));
        fixture.detectChanges();

        expect(component['pageState']().status).toBe('not-found');
        expect(component['setup']()).toBeNull();
    });

    it('shows not found when the setup request returns 404', () => {
        setupService.getSetupById.and.returnValue(
            throwError(() => new HttpErrorResponse({ status: 404 })),
        );
        createComponent();
        loadSetup();

        expect(component['pageState']().status).toBe('not-found');
    });

    it('shows an error for a non-404 setup request failure', () => {
        setupService.getSetupById.and.returnValue(throwError(() => new Error('request failed')));
        createComponent();
        loadSetup();

        expect(component['pageState']().status).toBe('error');
    });

    it('loads with metadata fallbacks when common data requests fail', () => {
        setupService.getSetupById.and.returnValue(
            of(
                makeSetup({
                    gameId: 'unknown-game',
                    trackId: 'unknown-track',
                    carId: 'unknown-car',
                    conditions: '',
                }),
            ),
        );
        commonService.getAllGames.and.returnValue(throwError(() => new Error('games failed')));
        commonService.getAllTracks.and.returnValue(throwError(() => new Error('tracks failed')));
        commonService.getAllCars.and.returnValue(throwError(() => new Error('cars failed')));
        createComponent();
        loadSetup();

        expect(component['setup']()).toEqual(
            jasmine.objectContaining({
                gameName: 'Unknown game',
                gameAbbreviation: '',
                trackName: 'Unknown track',
                trackCountry: '',
                carName: 'Unknown car',
                conditionsName: NOT_SPECIFIED_VALUE,
                conditionsIcon: 'question_mark',
            }),
        );
    });

    it('uses the not-specified label when the setup has no car', () => {
        setupService.getSetupById.and.returnValue(of(makeSetup({ carId: null })));
        createComponent();
        loadSetup();

        expect(component['setup']()?.carName).toBe(NOT_SPECIFIED_VALUE);
    });

    it('identifies a favorite setup owned by the current user', () => {
        createComponent();
        loadSetup();
        component['favoriteSetups'].set(['setup-a']);
        currentUser.set({
            id: 'user-a',
            username: 'Driver A',
            email: 'driver@example.com',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
        });

        expect(component['isSetupFavorite']()).toBeTrue();
        expect(component['isOwnSetup']()).toBeTrue();
        fixture.detectChanges();
        expect(
            (fixture.nativeElement as HTMLElement)
                .querySelector('.setup-owner')
                ?.textContent?.replace(/\s+/g, ' ')
                .trim(),
        ).toBe('Driver A (You)');
    });

    it('toggles visibility and applies the returned state', () => {
        setupService.updateSetupVisibility.and.returnValue(
            of({
                id: 'setup-a',
                isPublic: false,
                lastUpdatedAt: '2026-10-12T12:00:00.000Z',
            }),
        );
        createComponent();
        loadSetup();

        component.toggleSetupVisibility();

        expect(setupService.updateSetupVisibility).toHaveBeenCalledOnceWith('setup-a', true);
        expect(component['setup']()?.isPublic).toBeFalse();
        expect(component['setup']()?.lastUpdatedAt).toBe('2026-10-12T12:00:00.000Z');
    });

    it('ignores a visibility response for a different setup', () => {
        setupService.updateSetupVisibility.and.returnValue(
            of({
                id: 'setup-b',
                isPublic: false,
                lastUpdatedAt: '2026-10-12T12:00:00.000Z',
            }),
        );
        createComponent();
        loadSetup();

        component.toggleSetupVisibility();

        expect(component['setup']()?.isPublic).toBeTrue();
    });

    it('reports a visibility update failure', () => {
        setupService.updateSetupVisibility.and.returnValue(
            throwError(() => new Error('visibility failed')),
        );
        createComponent();
        loadSetup();

        component.toggleSetupVisibility();

        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith(
            'Failed to update setup visibility',
            'error',
        );
    });

    it('does not update visibility when no setup is loaded', () => {
        createComponent();
        routeParams.next(convertToParamMap({}));

        component.toggleSetupVisibility();

        expect(setupService.updateSetupVisibility).not.toHaveBeenCalled();
    });

    it('favorites the loaded setup', () => {
        createComponent();
        loadSetup();

        component.updateFavoriteSetups('setup-a');

        expect(setupService.favoriteSetup).toHaveBeenCalledOnceWith('setup-a');
        expect(setupService.unfavoriteSetup).not.toHaveBeenCalled();
        expect(component['favoriteSetups']()).toEqual(['favorite-a', 'setup-a']);
    });

    it('unfavorites the loaded setup and removes duplicate IDs', () => {
        createComponent();
        loadSetup();
        component['favoriteSetups'].set(['favorite-a', 'setup-a', 'setup-a']);

        component.updateFavoriteSetups('setup-a');

        expect(setupService.unfavoriteSetup).toHaveBeenCalledOnceWith('setup-a');
        expect(setupService.favoriteSetup).not.toHaveBeenCalled();
        expect(component['favoriteSetups']()).toEqual(['favorite-a']);
    });

    it('ignores favorite requests for a different setup', () => {
        createComponent();
        loadSetup();

        component.updateFavoriteSetups('setup-b');

        expect(setupService.favoriteSetup).not.toHaveBeenCalled();
        expect(setupService.unfavoriteSetup).not.toHaveBeenCalled();
    });

    it('ignores favorite requests when no setup is loaded', () => {
        createComponent();
        routeParams.next(convertToParamMap({}));

        component.updateFavoriteSetups('setup-a');

        expect(setupService.favoriteSetup).not.toHaveBeenCalled();
        expect(setupService.unfavoriteSetup).not.toHaveBeenCalled();
    });

    it('reports a favorite update failure', () => {
        setupService.favoriteSetup.and.returnValue(
            throwError(() => new Error('favorite update failed')),
        );
        createComponent();
        loadSetup();

        component.updateFavoriteSetups('setup-a');

        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith(
            'Failed to update favorite status',
            'error',
        );
    });

    it('stores the selected setups to compare', () => {
        const selectedSetups = [makeSetup(), makeSetup({ id: 'setup-b' })];
        createComponent();
        loadSetup();

        component.updateSetupsToCompare(selectedSetups);

        expect(component['setupsToCompare']()).toEqual(selectedSetups);
        expect(commonService.setSetupsToCompare).toHaveBeenCalledOnceWith(selectedSetups);
    });

    it('reports when more than three setups are already selected for comparison', () => {
        createComponent();
        component['setupsToCompare'].set([
            makeSetup({ id: 'setup-a' }),
            makeSetup({ id: 'setup-b' }),
            makeSetup({ id: 'setup-c' }),
            makeSetup({ id: 'setup-d' }),
        ]);

        component.updateSetupsToCompare([]);

        expect(commonService.setSetupsToCompare).not.toHaveBeenCalled();
        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith(
            'You can only select 3 setups to compare',
        );
    });

    it('deletes the setup, confirms success, and navigates to setups', () => {
        setupService.deleteSetup.and.returnValue(
            of({ results: [{ id: 'setup-a', status: 'deleted' }] }),
        );
        createComponent();
        loadSetup();

        component.deleteSetup();

        expect(setupService.deleteSetup).toHaveBeenCalledOnceWith('setup-a');
        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith(
            'Setup deleted successfully',
            'success',
        );
        expect(router.navigate).toHaveBeenCalledOnceWith(['/setups']);
    });

    it('navigates after a delete response that does not include the setup', () => {
        setupService.deleteSetup.and.returnValue(of({ results: [] }));
        createComponent();
        loadSetup();

        component.deleteSetup();

        expect(commonService.openSnackBar).not.toHaveBeenCalled();
        expect(router.navigate).toHaveBeenCalledOnceWith(['/setups']);
    });

    it('reports a setup deletion failure', () => {
        setupService.deleteSetup.and.returnValue(throwError(() => new Error('delete failed')));
        createComponent();
        loadSetup();

        component.deleteSetup();

        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith(
            'Failed to delete setup',
            'error',
        );
        expect(router.navigate).not.toHaveBeenCalled();
    });

    it('does not delete when no setup is loaded', () => {
        createComponent();
        routeParams.next(convertToParamMap({}));

        component.deleteSetup();

        expect(setupService.deleteSetup).not.toHaveBeenCalled();
    });
});
