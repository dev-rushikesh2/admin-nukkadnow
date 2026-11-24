import { Routes } from '@angular/router';
import { OrdersListPageComponent } from './pages/orders-list.page';
import { OrdersDetailsPageComponent } from './pages/orders-details.page';
import { OrderIssuesListPageComponent } from './pages/order-issues-list.page';
import { CancellationsListPageComponent } from './pages/cancellations-list.page';

export const ordersRoutes: Routes = [
  {
    path: '',
    component: OrdersListPageComponent
  },
  {
    path: 'issues',
    component: OrderIssuesListPageComponent
  },
  {
    path: 'cancellations',
    component: CancellationsListPageComponent
  },
  {
    path: ':id',
    component: OrdersDetailsPageComponent
  }
];
