import { Routes } from '@angular/router';
import { ScaffoldStatus } from './features/scaffold-status/scaffold-status';

export const routes: Routes = [
  {
    path: '',
    component: ScaffoldStatus,
    title: 'Kloudspot — Crowd Management System',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
