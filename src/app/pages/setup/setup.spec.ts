import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import type { Car, Game, Track } from '../../shared/interfaces/CommonData';
import type { PublicSetup } from '../../shared/interfaces/Setup';
import { Common } from '../../shared/services/common';
import { Setup as SetupService } from '../../shared/services/setup';
import { User } from '../../shared/services/user';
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
                { provide: User, useValue: { currentUser: signal(null) } },
                {
                    provide: ActivatedRoute,
                    useValue: { paramMap: of(convertToParamMap({ id: 'setup-a' })) },
                },
                { provide: Router, useValue: jasmine.createSpyObj<Router>('Router', ['navigate']) },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(Setup);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('loads the setup and its favorite setup IDs', () => {
        expect(component).toBeTruthy();
        expect(setupService.getOwnFavoriteSetups).toHaveBeenCalledOnceWith();
        expect(component['favoriteSetups']()).toEqual(['favorite-a']);
        expect(component['setup']()?.id).toBe('setup-a');
    });

    it('favorites the loaded setup', () => {
        component.updateFavoriteSetups('setup-a');

        expect(setupService.favoriteSetup).toHaveBeenCalledOnceWith('setup-a');
        expect(setupService.unfavoriteSetup).not.toHaveBeenCalled();
        expect(component['favoriteSetups']()).toEqual(['favorite-a', 'setup-a']);
    });

    it('unfavorites the loaded setup and removes duplicate IDs', () => {
        component['favoriteSetups'].set(['favorite-a', 'setup-a', 'setup-a']);

        component.updateFavoriteSetups('setup-a');

        expect(setupService.unfavoriteSetup).toHaveBeenCalledOnceWith('setup-a');
        expect(setupService.favoriteSetup).not.toHaveBeenCalled();
        expect(component['favoriteSetups']()).toEqual(['favorite-a']);
    });

    it('ignores favorite requests for a different setup', () => {
        component.updateFavoriteSetups('setup-b');

        expect(setupService.favoriteSetup).not.toHaveBeenCalled();
        expect(setupService.unfavoriteSetup).not.toHaveBeenCalled();
    });
});
