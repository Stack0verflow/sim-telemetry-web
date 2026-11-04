import { routes } from './app.routes';
import { landingRedirect } from './shared/guards/authentication';

describe('application routes', () => {
    it('keeps Home public and protects Dashboard', () => {
        const homeRoute = routes.find(({ path }) => path === 'home');
        const dashboardRoute = routes.find(({ path }) => path === 'dashboard');

        expect(homeRoute?.canMatch).toBeUndefined();
        expect(dashboardRoute?.canMatch?.length).toBe(1);
    });

    it('uses the authentication-aware redirect for the root route', () => {
        const rootRoute = routes.find(({ path }) => path === '');

        expect(rootRoute?.redirectTo).toBe(landingRedirect);
        expect(rootRoute?.pathMatch).toBe('full');
    });
});
