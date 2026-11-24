import { Routes } from '@angular/router';
import { PlansPricingListPageComponent } from './pages/plans-pricing-list.page';
import { PlansPricingDetailsPageComponent } from './pages/plans-pricing-details.page';
import { CommissionsListPageComponent } from './pages/commissions-list.page';

export const plansPricingRoutes: Routes = [
  {
    path: '',
    component: PlansPricingListPageComponent
  },
  {
    path: 'commissions',
    component: CommissionsListPageComponent
  },
  {
    path: ':id',
    component: PlansPricingDetailsPageComponent
  }
];
