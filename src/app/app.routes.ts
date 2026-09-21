import { Routes } from '@angular/router';

export const routes: Routes = [
    {
        path: 'about',
        loadComponent: () => import('./pages/about/about').then((m) => m.About),
    },
    {
        path: 'account',
        loadComponent: () => import('./pages/account/account').then((m) => m.Account),
    },
    {
        path: 'dashboard',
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
        loadComponent: () => import('./pages/login/login').then((m) => m.Login),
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
        path: 'sessions',
        loadComponent: () => import('./pages/sessions/sessions').then((m) => m.Sessions),
    },
    {
        path: 'setups',
        loadComponent: () => import('./pages/setups/setups').then((m) => m.Setups),
    },
    {
        path: 'signup',
        loadComponent: () => import('./pages/signup/signup').then((m) => m.Signup),
    },
    {
        path: 'supported-content',
        loadComponent: () =>
            import('./pages/supported-content/supported-content').then((m) => m.SupportedContent),
    },
    {
        path: '',
        redirectTo: '/home',
        pathMatch: 'full',
    },
    {
        path: '**',
        redirectTo: '/home',
    },
];
