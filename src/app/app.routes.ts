import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'games', pathMatch: 'full' },
  { path: 'games', loadChildren: () => import('./catalogue').then((m) => m.CATALOGUE_ROUTES) },
  { path: 'sign-in', title: 'Sign in', loadComponent: () => import('./account').then((m) => m.SignInPageComponent) },
  // No title here: the page sets it itself.
  { path: 'join', loadComponent: () => import('./account').then((m) => m.JoinPageComponent) },
  {
    path: 'new-password',
    title: 'Set a new password',
    loadComponent: () => import('./account').then((m) => m.NewPasswordPageComponent),
  },
  {
    path: 'account',
    loadComponent: () => import('./access-gate.component').then((m) => m.AccessGateComponent),
    data: { access: 'signedIn' },
    children: [{
      path: '',
      title: 'Your account',
      loadComponent: () => import('./account').then((m) => m.AccountPageComponent),
    }],
  },
  {
    path: 'my-links',
    loadComponent: () => import('./access-gate.component').then((m) => m.AccessGateComponent),
    data: { access: 'signedIn' },
    children: [{
      path: '',
      title: 'My links',
      loadComponent: () => import('./links').then((m) => m.MyLinksPageComponent),
    }],
  },
  {
    path: 'my-proposals',
    loadComponent: () => import('./access-gate.component').then((m) => m.AccessGateComponent),
    data: { access: 'signedIn' },
    children: [{
      path: '',
      title: 'My proposals',
      loadComponent: () => import('./proposals').then((m) => m.MyProposalsPageComponent),
    }],
  },
  {
    path: 'admin/members',
    loadComponent: () => import('./access-gate.component').then((m) => m.AccessGateComponent),
    data: { access: 'admin' },
    children: [{
      path: '',
      title: 'Members',
      loadComponent: () => import('./members').then((m) => m.MembersPageComponent),
    }],
  },
  {
    path: 'admin/game-proposals',
    loadComponent: () => import('./access-gate.component').then((m) => m.AccessGateComponent),
    data: { access: 'admin' },
    children: [{
      path: '',
      title: 'Game proposals',
      loadComponent: () => import('./proposals').then((m) => m.ReviewProposalsPageComponent),
    }],
  },
  {
    path: 'admin/queue',
    loadComponent: () => import('./access-gate.component').then((m) => m.AccessGateComponent),
    data: { access: 'admin' },
    children: [{
      path: '',
      title: 'Admin queue',
      loadComponent: () => import('./reports').then((m) => m.AdminQueuePageComponent),
    }],
  },
  {
    path: 'guidelines',
    title: 'User guidelines',
    loadComponent: () => import('./legal').then((m) => m.GuidelinesPageComponent),
  },
  {
    path: 'privacy',
    title: 'Privacy notice',
    loadComponent: () => import('./legal').then((m) => m.PrivacyPageComponent),
  },
  {
    path: '**',
    title: 'Page not found',
    loadComponent: () => import('./not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
