import { Routes } from '@angular/router';

import { CataloguePageComponent } from './pages/catalogue-page/catalogue-page.component';

export const CATALOGUE_ROUTES: Routes = [
  { path: '', component: CataloguePageComponent, title: 'Games' },
];
