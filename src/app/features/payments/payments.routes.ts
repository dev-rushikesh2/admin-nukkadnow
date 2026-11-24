import { Routes } from '@angular/router';
import { PaymentsListPageComponent } from './pages/payments-list.page';
import { PaymentsDetailsPageComponent } from './pages/payments-details.page';
import { PayoutsListPageComponent } from './pages/payouts-list.page';

export const paymentsRoutes: Routes = [
  {
    path: '',
    component: PaymentsListPageComponent
  },
  {
    path: 'transactions',
    component: PaymentsListPageComponent,
    data: { tab: 'TRANSACTIONS' }
  },
  {
    path: 'payouts',
    component: PayoutsListPageComponent
  },
  {
    path: ':id',
    component: PaymentsDetailsPageComponent
  }
];
