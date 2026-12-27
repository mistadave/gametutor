import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'games', pathMatch: 'full' },
  { path: 'games', loadChildren: () => import('./catalogue').then((m) => m.CATALOGUE_ROUTES) },
  {
    path: '**',
    title: 'Page not found',
    loadComponent: () => import('./not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
