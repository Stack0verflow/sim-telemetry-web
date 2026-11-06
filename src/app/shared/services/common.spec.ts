import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import type { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { Car, Game, Track, TrackLayout } from '../interfaces/CommonData';
import type { PublicSetup } from '../interfaces/Setup';
import type { TrackLayoutCard } from '../interfaces/SupportedContent';
import { Common } from './common';

describe('Common', () => {
    let service: Common;
    let snackBar: jasmine.SpyObj<MatSnackBar>;
    let http: HttpTestingController;

    beforeEach(() => {
        snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);

        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: MatSnackBar, useValue: snackBar },
            ],
        });

        service = TestBed.inject(Common);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    /**
     * Helper function to test GET requests.
     * Subscribes to the observable, expects a GET request to the specified path, and flushes the mock response.
     *
     * @param source The observable source to subscribe to.
     * @param path The expected API path for the GET request.
     * @param response The mock response to return for the GET request.
     */
    function expectGet<T extends object>(
        source: Observable<T[]>,
        path: string,
        response: T[],
    ): void {
        let result: T[] | undefined;
        source.subscribe((value) => (result = value));

        const request = http.expectOne(`${environment.apiBaseUrl}${path}`);
        expect(request.request.method).toBe('GET');

        request.flush(response);
        expect(result).toEqual(response);
    }

    it('should open an info snack bar with the default options', () => {
        service.openSnackBar('Saved successfully');

        expect(snackBar.open).toHaveBeenCalledOnceWith('Saved successfully', 'Close', {
            duration: 3000,
            verticalPosition: 'top',
            horizontalPosition: 'right',
            panelClass: 'snackbar-info',
        });
    });

    it('should open a snack bar with custom options', () => {
        service.openSnackBar('Unable to save', 'error', 'Retry', 5000);

        expect(snackBar.open).toHaveBeenCalledOnceWith('Unable to save', 'Retry', {
            duration: 5000,
            verticalPosition: 'top',
            horizontalPosition: 'right',
            panelClass: 'snackbar-error',
        });
    });

    it('should get all games', () => {
        const games: Game[] = [{ id: 'game-1', name: 'Game One', abbreviation: 'G1' }];

        expectGet(service.getAllGames(), '/games', games);
    });

    it('should get all tracks', () => {
        const tracks: Track[] = [
            {
                id: 'track-1',
                name: 'Track One',
                abbreviation: 'T1',
                country: 'Hungary',
                isClockwise: true,
            },
        ];

        expectGet(service.getAllTracks(), '/tracks', tracks);
    });

    it('should get all track layouts', () => {
        const trackLayouts: TrackLayout[] = [
            {
                id: 'layout-1',
                name: 'Grand Prix',
                trackId: 'track-1',
                length: 5000,
                turns: 12,
            },
        ];

        expectGet(service.getAllTrackLayouts(), '/track-layouts', trackLayouts);
    });

    it('should get all track layout cards', () => {
        const trackLayoutCards: TrackLayoutCard[] = [
            {
                name: 'Grand Prix',
                country: 'Hungary',
            },
        ];

        expectGet(service.getAllTrackLayoutCards(), '/track-layout-cards', trackLayoutCards);
    });

    it('should get all cars', () => {
        const cars: Car[] = [{ id: 'car-1', name: 'Car One', class: 'GT3' }];

        expectGet(service.getAllCars(), '/cars', cars);
    });

    it('should return the setups stored for comparison', () => {
        const setups = [{ id: 'setup-1', name: 'Race setup' }] as PublicSetup[];
        spyOn(localStorage, 'getItem').and.returnValue(JSON.stringify(setups));

        expect(service.getSetupsToCompare()).toEqual(setups);
        expect(localStorage.getItem).toHaveBeenCalledOnceWith('setupsToCompare');
    });

    it('should return an empty comparison list when no value is stored', () => {
        spyOn(localStorage, 'getItem').and.returnValue(null);

        expect(service.getSetupsToCompare()).toEqual([]);
    });

    it('should return an empty comparison list when the stored value is null', () => {
        spyOn(localStorage, 'getItem').and.returnValue('null');

        expect(service.getSetupsToCompare()).toEqual([]);
    });

    it('should store setups selected for comparison', () => {
        const setups = [{ id: 'setup-1', name: 'Race setup' }] as PublicSetup[];
        spyOn(localStorage, 'setItem');

        service.setSetupsToCompare(setups);

        expect(localStorage.setItem).toHaveBeenCalledOnceWith(
            'setupsToCompare',
            JSON.stringify(setups),
        );
    });
});
