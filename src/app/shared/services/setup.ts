import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { type Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { PublicSetup } from '../interfaces/Setup';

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
        return this.http.get<PublicSetup>(`${this.baseUrl}/setups/${setupId}`);
    }
}
