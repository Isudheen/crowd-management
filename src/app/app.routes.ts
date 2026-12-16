import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
    title: 'Login — Kloudspot Crowd Management',
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./shared/layout/app-shell/app-shell').then((m) => m.AppShell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard',
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
        title: 'Overview — Kloudspot Crowd Management',
      },
      {
        path: 'entries',
        loadComponent: () => import('./features/entries/entries').then((m) => m.Entries),
        title: 'Crowd Entries — Kloudspot Crowd Management',
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
