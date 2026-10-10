import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { PublicSetup } from '../interfaces/Setup';
import { Setup } from './setup';

const setup: PublicSetup = {
    id: 'setup-a',
    name: 'Race setup',
    username: 'driver',
    userId: 'user-a',
    gameId: 'game-a',
    trackId: 'track-a',
    carId: 'car-a',
    conditions: 'dry',
    sourcePath: null,
    valuesHash: 'hash-a',
    createdAt: '2026-09-01T10:00:00.000Z',
    lastUpdatedAt: '2026-10-01T10:00:00.000Z',
    isPublic: true,
    values: [],
};

describe('Setup', () => {
    let service: Setup;
    let http: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting()],
        });
        service = TestBed.inject(Setup);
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
    function expectGet<T extends object>(source: Observable<T>, path: string, response: T): void {
        let result: T | undefined;
        source.subscribe((value) => (result = value));

        const request = http.expectOne(`${environment.apiBaseUrl}${path}`);
        expect(request.request.method).toBe('GET');

        request.flush(response);
        expect(result).toEqual(response);
    }

    it('gets every public setup', () => {
        expectGet(service.getAllPublicSetups(), '/setups/public', [setup]);
    });

    it('gets every setup belonging to a user', () => {
        expectGet(service.getAllSetupsByUser('user-a'), '/setups/user/user-a', [setup]);
    });

    it('gets a setup by id', () => {
        expectGet(service.getSetupById('setup-a'), '/setups/setup-a', setup);
    });
});
