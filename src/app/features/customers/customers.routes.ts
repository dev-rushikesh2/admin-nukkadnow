import { Routes } from '@angular/router';
import { CustomersListPageComponent } from './pages/customers-list.page';
import { CustomerDetailsPageComponent } from './pages/customer-details.page';
import { CustomerSegmentsPageComponent } from './pages/customer-segments.page';
import { CustomerVerificationPageComponent } from './pages/customer-verification.page';
import { CustomerLoyaltyPageComponent } from './pages/customer-loyalty.page';
import { SupportTicketsListPageComponent } from '../support-tickets/pages/support-tickets-list.page';

export const customersRoutes: Routes = [
  {
    path: '',
    component: CustomersListPageComponent,
  },
  {
    path: 'segments',
    component: CustomerSegmentsPageComponent,
  },
  {
    path: 'verification',
    component: CustomerVerificationPageComponent,
  },
  {
    path: 'loyalty',
    component: CustomerLoyaltyPageComponent,
  },
  {
    path: 'requests',
    component: SupportTicketsListPageComponent,
  },
  {
    path: ':id',
    component: CustomerDetailsPageComponent,
  },
];
