import { Routes } from '@angular/router';
import { MerchantsListPageComponent } from './pages/merchants-list.page';
import { MerchantsDetailsPageComponent } from './pages/merchants-details.page';
import { MerchantRequestsPageComponent } from './pages/merchant-requests.page';

export const merchantsRoutes: Routes = [
  {
    path: '',
    component: MerchantsListPageComponent
  },
  {
    path: 'requests',
    component: MerchantRequestsPageComponent
  },
  {
    path: ':id',
    component: MerchantsDetailsPageComponent
  }
];
