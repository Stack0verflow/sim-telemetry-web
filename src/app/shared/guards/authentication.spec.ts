import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';
import type { User as UserModel } from '../interfaces/User';
import { User } from '../services/user';
import { authenticationGuard, landingRedirect } from './authentication';

const user: UserModel = {
    id: 'user-1',
    username: 'driver',
    email: 'driver@example.com',
    createdAt: '2026-10-03T10:00:00.000Z',
    updatedAt: '2026-10-03T10:00:00.000Z',
};

describe('authentication routing', () => {
    let router: Router;
    let userService: jasmine.SpyObj<User>;

    beforeEach(() => {
        userService = jasmine.createSpyObj<User>('User', ['me']);

        TestBed.configureTestingModule({
            providers: [provideRouter([]), { provide: User, useValue: userService }],
        });

        router = TestBed.inject(Router);
    });

    async function runLandingRedirect(): Promise<UrlTree> {
        const result = TestBed.runInInjectionContext(() =>
            landingRedirect({} as Parameters<typeof landingRedirect>[0]),
        ) as Observable<UrlTree>;

        return firstValueFrom(result);
    }

    async function runAuthenticationGuard(
        requiredState: 'authenticated' | 'guest',
    ): Promise<boolean | UrlTree> {
        const guard = authenticationGuard(requiredState);
        const result = TestBed.runInInjectionContext(() =>
            guard({} as Parameters<typeof guard>[0], [], {} as Parameters<typeof guard>[2]),
        ) as Observable<boolean | UrlTree>;

        return firstValueFrom(result);
    }

    it('redirects the root route to Home for a guest', async () => {
        userService.me.and.returnValue(of(null));

        const result = await runLandingRedirect();

        expect(router.serializeUrl(result)).toBe('/home');
    });

    it('redirects the root route to Dashboard for an authenticated user', async () => {
        userService.me.and.returnValue(of(user));

        const result = await runLandingRedirect();

        expect(router.serializeUrl(result)).toBe('/dashboard');
    });

    it('allows authenticated users through authenticated routes', async () => {
        userService.me.and.returnValue(of(user));

        expect(await runAuthenticationGuard('authenticated')).toBeTrue();
    });

    it('redirects guests from authenticated routes to Login', async () => {
        userService.me.and.returnValue(of(null));

        const result = (await runAuthenticationGuard('authenticated')) as UrlTree;

        expect(router.serializeUrl(result)).toBe('/login');
    });

    it('redirects authenticated users from guest routes to Dashboard', async () => {
        userService.me.and.returnValue(of(user));

        const result = (await runAuthenticationGuard('guest')) as UrlTree;

        expect(router.serializeUrl(result)).toBe('/dashboard');
    });
});
