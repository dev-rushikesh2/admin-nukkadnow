import { Routes } from '@angular/router';
import { CatalogueModerationListPageComponent } from './pages/catalogue-moderation-list.page';
import { CatalogueAttributesPageComponent } from './pages/catalogue-attributes.page';
import { CatalogueVariantsPageComponent } from './pages/catalogue-variants.page';
import { CatalogueModerationDetailsPageComponent } from './pages/catalogue-moderation-details.page';
import { MasterCatalogManagerPageComponent } from './pages/master-catalog-manager.page';

export const catalogueModerationRoutes: Routes = [
  {
    path: '',
    component: CatalogueModerationListPageComponent,
  },
  {
    path: 'master',
    component: MasterCatalogManagerPageComponent,
  },
  {
    path: 'attributes',
    component: CatalogueAttributesPageComponent,
  },
  {
    path: 'variants',
    component: CatalogueVariantsPageComponent,
  },
  {
    path: 'import',
    component: CatalogueModerationListPageComponent,
    data: { tab: 'IMPORT' },
  },
  {
    path: ':id',
    component: CatalogueModerationDetailsPageComponent,
  },
];
