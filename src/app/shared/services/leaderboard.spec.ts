import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import type {
    LeaderboardOptionsResponse,
    LeaderboardRequest,
    LeaderboardResponse,
} from '../interfaces/Leaderboard';
import { Leaderboard } from './leaderboard';

describe('Leaderboard', () => {
    let service: Leaderboard;
    let http: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting()],
        });
        service = TestBed.inject(Leaderboard);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    it('gets the available leaderboard categories', () => {
        const response: LeaderboardOptionsResponse = { categories: [] };
        let result: LeaderboardOptionsResponse | undefined;

        service.getOptions().subscribe((value) => (result = value));

        const request = http.expectOne(`${environment.apiBaseUrl}/leaderboards/options`);
        expect(request.request.method).toBe('GET');

        request.flush(response);

        expect(result).toEqual(response);
    });

    it('gets a leaderboard with every required filter and pagination parameter', () => {
        const query: LeaderboardRequest = {
            gameId: 'game-a',
            layoutId: 'layout-a',
            carClass: 'GT3',
            conditions: 'dry',
            offset: 50,
            limit: 50,
        };
        const response: LeaderboardResponse = { entries: [], total: 0 };
        let result: LeaderboardResponse | undefined;

        service.getLeaderboard(query).subscribe((value) => (result = value));

        const request = http.expectOne(
            (candidate) => candidate.url === `${environment.apiBaseUrl}/leaderboards`,
        );
        expect(request.request.method).toBe('GET');
        expect(request.request.params.get('gameId')).toBe('game-a');
        expect(request.request.params.get('layoutId')).toBe('layout-a');
        expect(request.request.params.get('carClass')).toBe('GT3');
        expect(request.request.params.get('conditions')).toBe('dry');
        expect(request.request.params.get('offset')).toBe('50');
        expect(request.request.params.get('limit')).toBe('50');

        request.flush(response);

        expect(result).toEqual(response);
    });
});
