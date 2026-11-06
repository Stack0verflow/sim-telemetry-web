import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import type { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type {
    LeaderboardOptionsResponse,
    LeaderboardRequest,
    LeaderboardResponse,
} from '../interfaces/Leaderboard';

@Service()
export class Leaderboard {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = environment.apiBaseUrl;

    /**
     * Gets the available leaderboard options.
     *
     * @returns An observable containing the leaderboard options.
     */
    getOptions(): Observable<LeaderboardOptionsResponse> {
        return this.http.get<LeaderboardOptionsResponse>(`${this.baseUrl}/leaderboards/options`);
    }

    /**
     * Gets the leaderboard based on the provided request.
     *
     * @param request The leaderboard request containing filters and pagination parameters.
     * @returns An observable containing the leaderboard response.
     */
    getLeaderboard(request: LeaderboardRequest): Observable<LeaderboardResponse> {
        const params = new HttpParams()
            .set('gameId', request.gameId)
            .set('layoutId', request.layoutId)
            .set('carClass', request.carClass)
            .set('conditions', request.conditions)
            .set('offset', request.offset)
            .set('limit', request.limit);

        return this.http.get<LeaderboardResponse>(`${this.baseUrl}/leaderboards`, { params });
    }
}
