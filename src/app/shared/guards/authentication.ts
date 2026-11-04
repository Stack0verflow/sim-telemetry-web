import { inject } from '@angular/core';
import { CanMatchFn, RedirectFunction, Router } from '@angular/router';
import { map } from 'rxjs/operators';
import { User } from '../services/user';

type RequiredAuthenticationState = 'authenticated' | 'guest';

export const authenticationGuard = (requiredState: RequiredAuthenticationState): CanMatchFn => {
    return () => {
        const userService = inject(User);
        const router = inject(Router);
        const requiresAuthentication = requiredState === 'authenticated';

        return userService.me().pipe(
            map((user) => {
                if (Boolean(user) === requiresAuthentication) {
                    return true;
                }

                return router.createUrlTree([requiresAuthentication ? '/login' : '/dashboard']);
            }),
        );
    };
};

export const landingRedirect: RedirectFunction = () => {
    const userService = inject(User);
    const router = inject(Router);

    return userService
        .me()
        .pipe(map((user) => router.createUrlTree([user ? '/dashboard' : '/home'])));
};
