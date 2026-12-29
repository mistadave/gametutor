import { Routes } from '@angular/router';

import { CataloguePageComponent } from './pages/catalogue-page/catalogue-page.component';
import { GamePageComponent } from './pages/game-page/game-page.component';

export const CATALOGUE_ROUTES: Routes = [
  { path: '', component: CataloguePageComponent, title: 'Games' },
  { path: ':slug', component: GamePageComponent },
];

export { genreLabels } from './model/genres';
export { platformInfos } from './model/platforms';
export { GameStore } from './data/game.store';
