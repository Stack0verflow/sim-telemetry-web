import { Service, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Observable, of, throwError } from 'rxjs';
import { map, tap, catchError } from 'rxjs/operators';
import { HttpErrorResponse } from '@angular/common/http';
import {
    AuthResponse,
    ChangePasswordRequest,
    LoginRequest,
    SignupRequest,
    UpdateProfileRequest,
    User as UserModel,
} from '../interfaces/User';

@Service()
export class User {
    private readonly http = inject(HttpClient);
    private readonly authUrl = environment.apiAuthUrl;

    private readonly currentUserState = signal<UserModel | null>(null);
    readonly currentUser = this.currentUserState.asReadonly();
    readonly isAuthenticated = computed(() => this.currentUser() !== null);

    signup(request: SignupRequest): Observable<UserModel> {
        return this.http
            .post<AuthResponse>(`${this.authUrl}/signup`, request, {
                withCredentials: true,
            })
            .pipe(
                map((response) => response.user),
                tap((user) => this.currentUserState.set(user)),
            );
    }

    login(request: LoginRequest): Observable<UserModel> {
        return this.http
            .post<AuthResponse>(`${this.authUrl}/login`, request, {
                withCredentials: true,
            })
            .pipe(
                map((response) => response.user),
                tap((user) => this.currentUserState.set(user)),
            );
    }

    me(): Observable<UserModel | null> {
        return this.http
            .get<AuthResponse>(`${this.authUrl}/me`, {
                withCredentials: true,
            })
            .pipe(
                map((response) => response.user),
                tap((user) => this.currentUserState.set(user)),
                catchError((error: HttpErrorResponse) => {
                    if (error.status === 401) {
                        this.currentUserState.set(null);
                        return of(null);
                    }

                    return throwError(() => error);
                }),
            );
    }

    updateProfile(request: UpdateProfileRequest): Observable<UserModel> {
        return this.http
            .patch<AuthResponse>(`${this.authUrl}/change/profile`, request, {
                withCredentials: true,
            })
            .pipe(
                map((response) => response.user),
                tap((user) => this.currentUserState.set(user)),
            );
    }

    changePassword(request: ChangePasswordRequest): Observable<void> {
        return this.http.patch<void>(`${this.authUrl}/change/password`, request, {
            withCredentials: true,
        });
    }

    logout(): Observable<void> {
        return this.http
            .post<void>(`${this.authUrl}/logout`, null, {
                withCredentials: true,
            })
            .pipe(tap(() => this.currentUserState.set(null)));
    }
}
