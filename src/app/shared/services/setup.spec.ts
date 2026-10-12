import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type {
    PublicSetup,
    SetupDeleteResponse,
    SetupFavoriteResponse,
    SetupVisibilityResponse,
} from '../interfaces/Setup';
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
     * @param withCredentials Whether the GET request should include credentials. Defaults to false.
     */
    function expectGet<T extends object>(
        source: Observable<T>,
        path: string,
        response: T,
        withCredentials = false,
    ): void {
        let result: T | undefined;
        source.subscribe((value) => (result = value));

        const request = http.expectOne(`${environment.apiBaseUrl}${path}`);
        expect(request.request.method).toBe('GET');
        expect(request.request.withCredentials).toBe(withCredentials);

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
        expectGet(service.getSetupById('setup-a'), '/setups/setup-a', setup, true);
    });

    it('gets every setup belonging to the current user', () => {
        expectGet(service.getOwnSetups(), '/setups/me', [setup], true);
    });

    it("gets the current user's favorite setups", () => {
        expectGet(service.getOwnFavoriteSetups(), '/setups/me/favorites', [setup], true);
    });

    it('toggles setup visibility', () => {
        const response: SetupVisibilityResponse = {
            id: 'setup-a',
            isPublic: false,
            lastUpdatedAt: '2026-10-12T10:00:00.000Z',
        };
        let result: SetupVisibilityResponse | undefined;

        service.updateSetupVisibility('setup-a', true).subscribe((value) => (result = value));

        const request = http.expectOne(`${environment.apiBaseUrl}/setups/setup-a/visibility`);
        expect(request.request.method).toBe('PATCH');
        expect(request.request.body).toEqual({ isPublic: false });
        expect(request.request.withCredentials).toBeTrue();

        request.flush(response);
        expect(result).toEqual(response);
    });

    it('favorites a setup', () => {
        const response: SetupFavoriteResponse = {
            id: 'setup-a',
            isFavorite: true,
            createdAt: '2026-10-12T10:00:00.000Z',
        };
        let result: SetupFavoriteResponse | undefined;

        service.favoriteSetup('setup-a').subscribe((value) => (result = value));

        const request = http.expectOne(`${environment.apiBaseUrl}/setups/setup-a/favorite`);
        expect(request.request.method).toBe('PUT');
        expect(request.request.body).toEqual({});
        expect(request.request.withCredentials).toBeTrue();

        request.flush(response);
        expect(result).toEqual(response);
    });

    it('unfavorites a setup', () => {
        const response: SetupFavoriteResponse = {
            id: 'setup-a',
            isFavorite: false,
            createdAt: '2026-10-12T10:00:00.000Z',
        };
        let result: SetupFavoriteResponse | undefined;

        service.unfavoriteSetup('setup-a').subscribe((value) => (result = value));

        const request = http.expectOne(`${environment.apiBaseUrl}/setups/setup-a/favorite`);
        expect(request.request.method).toBe('DELETE');
        expect(request.request.withCredentials).toBeTrue();

        request.flush(response);
        expect(result).toEqual(response);
    });

    it('deletes a setup', () => {
        const response: SetupDeleteResponse = {
            results: [{ id: 'setup-a', status: 'deleted' }],
        };
        let result: SetupDeleteResponse | undefined;

        service.deleteSetup('setup-a').subscribe((value) => (result = value));

        const request = http.expectOne(`${environment.apiBaseUrl}/setups/setup-a`);
        expect(request.request.method).toBe('DELETE');
        expect(request.request.withCredentials).toBeTrue();

        request.flush(response);
        expect(result).toEqual(response);
    });
});
