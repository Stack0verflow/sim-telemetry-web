import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { LoginRequest, SignupRequest, User as UserModel } from '../interfaces/User';
import { User } from './user';

describe('User', () => {
    let service: User;
    let httpController: HttpTestingController;

    const authUrl = environment.apiAuthUrl;
    const user: UserModel = {
        id: 'user-1',
        username: 'driver',
        email: 'driver@example.com',
        createdAt: '2026-10-03T10:00:00.000Z',
        updatedAt: '2026-10-03T10:00:00.000Z',
    };
    const loginRequest: LoginRequest = {
        username: 'driver',
        password: 'Strong1!',
    };
    const signupRequest: SignupRequest = {
        ...loginRequest,
        email: 'driver@example.com',
        passwordConfirmation: 'Strong1!',
    };

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting()],
        });

        service = TestBed.inject(User);
        httpController = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpController.verify();
    });

    /**
     * Helper function to log in the user before tests that require authentication.
     */
    function logIn(): void {
        service.login(loginRequest).subscribe();
        httpController.expectOne(`${authUrl}/login`).flush({ user });
    }

    it('should start unauthenticated without a current user', () => {
        expect(service.currentUser()).toBeNull();
        expect(service.isAuthenticated()).toBeFalse();
    });

    it('should sign up and store the returned user', () => {
        let result: UserModel | undefined;

        service.signup(signupRequest).subscribe((response) => {
            result = response;
        });

        const request = httpController.expectOne(`${authUrl}/signup`);
        expect(request.request.method).toBe('POST');
        expect(request.request.body).toEqual(signupRequest);
        expect(request.request.withCredentials).toBeTrue();

        request.flush({ user });

        expect(result).toEqual(user);
        expect(service.currentUser()).toEqual(user);
        expect(service.isAuthenticated()).toBeTrue();
    });

    it('should log in and store the returned user', () => {
        let result: UserModel | undefined;

        service.login(loginRequest).subscribe((response) => {
            result = response;
        });

        const request = httpController.expectOne(`${authUrl}/login`);
        expect(request.request.method).toBe('POST');
        expect(request.request.body).toEqual(loginRequest);
        expect(request.request.withCredentials).toBeTrue();

        request.flush({ user });

        expect(result).toEqual(user);
        expect(service.currentUser()).toEqual(user);
        expect(service.isAuthenticated()).toBeTrue();
    });

    it('should load and store the current user', () => {
        let result: UserModel | null | undefined;

        service.me().subscribe((response) => {
            result = response;
        });

        const request = httpController.expectOne(`${authUrl}/me`);
        expect(request.request.method).toBe('GET');
        expect(request.request.withCredentials).toBeTrue();

        request.flush({ user });

        expect(result).toEqual(user);
        expect(service.currentUser()).toEqual(user);
        expect(service.isAuthenticated()).toBeTrue();
    });

    it('should return null and clear the current user when me receives a 401', () => {
        logIn();
        let result: UserModel | null | undefined;

        service.me().subscribe((response) => {
            result = response;
        });

        httpController.expectOne(`${authUrl}/me`).flush(null, {
            status: 401,
            statusText: 'Unauthorized',
        });

        expect(result).toBeNull();
        expect(service.currentUser()).toBeNull();
        expect(service.isAuthenticated()).toBeFalse();
    });

    it('should rethrow non-401 errors from me and preserve the current user', () => {
        logIn();
        let resultError: HttpErrorResponse | undefined;

        service.me().subscribe({
            error: (error: HttpErrorResponse) => {
                resultError = error;
            },
        });

        httpController.expectOne(`${authUrl}/me`).flush(null, {
            status: 500,
            statusText: 'Server Error',
        });

        expect(resultError?.status).toBe(500);
        expect(service.currentUser()).toEqual(user);
        expect(service.isAuthenticated()).toBeTrue();
    });

    it('should log out and clear the current user', () => {
        logIn();
        let completed = false;

        service.logout().subscribe({
            complete: () => {
                completed = true;
            },
        });

        const request = httpController.expectOne(`${authUrl}/logout`);
        expect(request.request.method).toBe('POST');
        expect(request.request.body).toBeNull();
        expect(request.request.withCredentials).toBeTrue();

        request.flush(null);

        expect(completed).toBeTrue();
        expect(service.currentUser()).toBeNull();
        expect(service.isAuthenticated()).toBeFalse();
    });

    it('should preserve the current user when logout fails', () => {
        logIn();
        let resultError: HttpErrorResponse | undefined;

        service.logout().subscribe({
            error: (error: HttpErrorResponse) => {
                resultError = error;
            },
        });

        httpController.expectOne(`${authUrl}/logout`).flush(null, {
            status: 500,
            statusText: 'Server Error',
        });

        expect(resultError?.status).toBe(500);
        expect(service.currentUser()).toEqual(user);
        expect(service.isAuthenticated()).toBeTrue();
    });
});
