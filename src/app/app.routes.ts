import { Routes } from '@angular/router';
import { authenticationGuard, landingRedirect } from './shared/guards/authentication';

export const routes: Routes = [
    {
        path: 'about',
        loadComponent: () => import('./pages/about/about').then((m) => m.About),
    },
    {
        path: 'account',
        canMatch: [authenticationGuard('authenticated')],
        loadComponent: () => import('./pages/account/account').then((m) => m.Account),
    },
    {
        path: 'dashboard',
        canMatch: [authenticationGuard('authenticated')],
        loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.Dashboard),
    },
    {
        path: 'download',
        loadComponent: () => import('./pages/download/download').then((m) => m.Download),
    },
    {
        path: 'home',
        loadComponent: () => import('./pages/home/home').then((m) => m.Home),
    },
    {
        path: 'leaderboards',
        loadComponent: () =>
            import('./pages/leaderboards/leaderboards').then((m) => m.Leaderboards),
    },
    {
        path: 'login',
        canMatch: [authenticationGuard('guest')],
        loadComponent: () => import('./pages/login/login').then((m) => m.Login),
    },
    {
        path: 'my-sessions',
        canMatch: [authenticationGuard('authenticated')],
        loadComponent: () => import('./pages/my-sessions/my-sessions').then((m) => m.MySessions),
    },
    {
        path: 'my-setups',
        canMatch: [authenticationGuard('authenticated')],
        loadComponent: () => import('./pages/my-setups/my-setups').then((m) => m.MySetups),
    },
    {
        path: 'player',
        loadComponent: () => import('./pages/player/player').then((m) => m.Player),
    },
    {
        path: 'releases',
        loadComponent: () => import('./pages/releases/releases').then((m) => m.Releases),
    },
    {
        path: 'session/:id',
        loadComponent: () => import('./pages/session/session').then((m) => m.Session),
    },
    {
        path: 'setup/:id',
        loadComponent: () => import('./pages/setup/setup').then((m) => m.Setup),
    },
    {
        path: 'setup',
        redirectTo: '/setups',
        pathMatch: 'full',
    },
    {
        path: 'setup-comparison',
        loadComponent: () =>
            import('./pages/setup-comparison/setup-comparison').then((m) => m.SetupComparison),
    },
    {
        path: 'setups',
        loadComponent: () => import('./pages/setups/setups').then((m) => m.Setups),
    },
    {
        path: 'signup',
        canMatch: [authenticationGuard('guest')],
        loadComponent: () => import('./pages/signup/signup').then((m) => m.Signup),
    },
    {
        path: 'supported-content',
        loadComponent: () =>
            import('./pages/supported-content/supported-content').then((m) => m.SupportedContent),
    },
    {
        path: '',
        redirectTo: landingRedirect,
        pathMatch: 'full',
    },
    {
        path: '**',
        redirectTo: '/home',
    },
];
