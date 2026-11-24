import { Routes } from '@angular/router';
import { LocalitiesListPageComponent } from './pages/localities-list.page';
import { LocalitiesDetailsPageComponent } from './pages/localities-details.page';
import { ServiceableAreasPageComponent } from './pages/serviceable-areas.page';
import { CityCoveragePageComponent } from './pages/city-coverage.page';
import { AreaMappingPageComponent } from './pages/area-mapping.page';
import { BulkImportPageComponent } from './pages/bulk-import.page';

export const localitiesRoutes: Routes = [
  {
    path: '',
    component: LocalitiesListPageComponent
  },
  {
    path: 'serviceable-areas',
    component: ServiceableAreasPageComponent
  },
  {
    path: 'city-coverage',
    component: CityCoveragePageComponent
  },
  {
    path: 'pune-coverage',
    redirectTo: 'city-coverage',
    pathMatch: 'full'
  },
  {
    path: 'mapping',
    component: AreaMappingPageComponent
  },
  {
    path: 'import',
    component: BulkImportPageComponent
  },
  {
    path: ':id',
    component: LocalitiesDetailsPageComponent
  }
];
