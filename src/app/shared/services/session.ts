import { Service } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
    SessionDeleteResponse,
    SessionVisibilityResponse,
    SessionWithLaps,
} from '../interfaces/Session';

@Service()
export class Session {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = environment.apiBaseUrl;

    getAllPublicSessions(): Observable<SessionWithLaps[]> {
        return this.http.get<SessionWithLaps[]>(`${this.baseUrl}/sessions/public`);
    }

    getAllSessionsByUser(userId: string): Observable<SessionWithLaps[]> {
        return this.http.get<SessionWithLaps[]>(`${this.baseUrl}/sessions/user/${userId}`);
    }

    getSessionById(sessionId: string): Observable<SessionWithLaps> {
        return this.http.get<SessionWithLaps>(`${this.baseUrl}/sessions/${sessionId}`, {
            withCredentials: true,
        });
    }

    getOwnSessions(): Observable<SessionWithLaps[]> {
        return this.http.get<SessionWithLaps[]>(`${this.baseUrl}/sessions/me`, {
            withCredentials: true,
        });
    }

    updateSessionVisibility(
        sessionId: string,
        isCurrentlyPublic: boolean,
    ): Observable<SessionVisibilityResponse> {
        return this.http.patch<SessionVisibilityResponse>(
            `${this.baseUrl}/sessions/${sessionId}/visibility`,
            { isPublic: !isCurrentlyPublic },
            { withCredentials: true },
        );
    }

    deleteSession(sessionId: string): Observable<SessionDeleteResponse> {
        return this.http.delete<SessionDeleteResponse>(`${this.baseUrl}/sessions/${sessionId}`, {
            withCredentials: true,
        });
    }
}
