import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { SessionWithLaps } from '../interfaces/Session';
import { environment } from '../../../environments/environment';
import { Session } from './session';

describe('Session', () => {
    let service: Session;
    let http: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting()],
        });
        service = TestBed.inject(Session);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    it('gets every session belonging to the current user', () => {
        const response: SessionWithLaps[] = [];
        let result: SessionWithLaps[] | undefined;

        service.getOwnSessions().subscribe((value) => (result = value));

        const request = http.expectOne(`${environment.apiBaseUrl}/sessions/me`);
        expect(request.request.method).toBe('GET');
        expect(request.request.withCredentials).toBeTrue();

        request.flush(response);
        expect(result).toEqual(response);
    });
});
