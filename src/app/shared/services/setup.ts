import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { type Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type {
    PublicSetup,
    SetupVisibilityResponse,
    SetupDeleteResponse,
    SetupFavoriteResponse,
} from '../interfaces/Setup';

@Service()
export class Setup {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = environment.apiBaseUrl;

    getAllPublicSetups(): Observable<PublicSetup[]> {
        return this.http.get<PublicSetup[]>(`${this.baseUrl}/setups/public`);
    }

    getAllSetupsByUser(userId: string): Observable<PublicSetup[]> {
        return this.http.get<PublicSetup[]>(`${this.baseUrl}/setups/user/${userId}`);
    }

    getSetupById(setupId: string): Observable<PublicSetup> {
        return this.http.get<PublicSetup>(`${this.baseUrl}/setups/${setupId}`, {
            withCredentials: true,
        });
    }

    getOwnSetups(): Observable<PublicSetup[]> {
        return this.http.get<PublicSetup[]>(`${this.baseUrl}/setups/me`, {
            withCredentials: true,
        });
    }

    getOwnFavoriteSetups(): Observable<PublicSetup[]> {
        return this.http.get<PublicSetup[]>(`${this.baseUrl}/setups/me/favorites`, {
            withCredentials: true,
        });
    }

    updateSetupVisibility(
        setupId: string,
        isCurrentlyPublic: boolean,
    ): Observable<SetupVisibilityResponse> {
        return this.http.patch<SetupVisibilityResponse>(
            `${this.baseUrl}/setups/${setupId}/visibility`,
            { isPublic: !isCurrentlyPublic },
            { withCredentials: true },
        );
    }

    favoriteSetup(setupId: string): Observable<SetupFavoriteResponse> {
        return this.http.put<SetupFavoriteResponse>(
            `${this.baseUrl}/setups/${setupId}/favorite`,
            {},
            { withCredentials: true },
        );
    }

    unfavoriteSetup(setupId: string): Observable<SetupFavoriteResponse> {
        return this.http.delete<SetupFavoriteResponse>(
            `${this.baseUrl}/setups/${setupId}/favorite`,
            { withCredentials: true },
        );
    }

    deleteSetup(setupId: string): Observable<SetupDeleteResponse> {
        return this.http.delete<SetupDeleteResponse>(`${this.baseUrl}/setups/${setupId}`, {
            withCredentials: true,
        });
    }
}
