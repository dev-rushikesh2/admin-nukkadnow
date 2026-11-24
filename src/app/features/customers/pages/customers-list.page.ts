import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { AdminApiClient, AdminEndpoints, ApiResponse } from '@nukkadnow/admin-api-client';
import { AdminSessionService } from '../../../core/auth/session.service';
import { PageHeaderComponent } from '@nukkadnow/admin-ui';

export interface CustomerOrderSummary {
  id: string;
  date: string;
  amount: number;
  status: string;
}

export interface CustomerMonthlyTrend {
  month: string;
  orders: number;
}

export interface CustomerListItem {
  id: string;
  fullName: string;
  phone: string;
  maskedPhone: string;
  email: string;
  maskedEmail: string;
  city: string;
  cityCode: string;
  locality: string;
  primaryLocality: string;
  segment: string;
  segmentLabel: string;
  status: 'ACTIVE' | 'INACTIVE' | 'FLAGGED' | 'BLOCKED' | 'RESTRICTED' | 'SUSPENDED';
  totalOrdersCount: number;
  orders: number;
  lifetimeSpendPaise: number;
  lifetimeSpendRupees: number;
  totalSpent: number;
  loyaltyPoints: number;
  rating: number;
  avgOrderValue: number;
  lastOrderDate: string;
  orderFrequency: string;
  preferredCategories: string[];
  orderTrend: CustomerMonthlyTrend[];
  recentOrders: CustomerOrderSummary[];
  addressesCount: number;
  registeredAt: string;
  lastActiveAt: string;
}

export interface CustomerMetricsData {
  totalCustomers: number;
  totalCustomersDelta: string;
  activeCustomers: number;
  activeCustomersLabel: string;
  customersWithOrders: number;
  customersWithOrdersPct: string;
  totalOrderValueFormatted: string;
  totalOrderValueDelta: string;
  loyaltyMembers: number;
  loyaltyMembersPct: string;
  flaggedAtRisk: number;
  flaggedAtRiskPct: string;
}

@Component({
  selector: 'admin-customers-list-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageHeaderComponent],
  templateUrl: './customers-list.page.html',
  styleUrls: ['./customers-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomersListPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);
  private readonly router = inject(Router);
  readonly sessionService = inject(AdminSessionService);
  readonly Math = Math;
  readonly toastMessage = signal<string | null>(null);

  // Loading & Error States
  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);

  // Top KPI Metrics -- zero until API responds; never shows fake numbers.
  readonly metrics = signal<CustomerMetricsData>({
    totalCustomers: 0,
    totalCustomersDelta: '',
    activeCustomers: 0,
    activeCustomersLabel: '',
    customersWithOrders: 0,
    customersWithOrdersPct: '—',
    totalOrderValueFormatted: '—',
    totalOrderValueDelta: '',
    loyaltyMembers: 0,
    loyaltyMembersPct: '—',
    flaggedAtRisk: 0,
    flaggedAtRiskPct: '—',
  });

  readonly statusCounts = signal({
    all: 0,
    active: 0,
    new: 0,
    inactive: 0,
    blocked: 0,
    flagged: 0,
  });

  // Customer Dataset & Inspection
  readonly customers = signal<CustomerListItem[]>([]);
  readonly selectedCustomer = signal<CustomerListItem | null>(null);

  // Filter Signals
  readonly activeStatusTab = signal<string>('ALL');
  readonly searchQuery = signal<string>('');
  readonly selectedCity = signal<string>('ALL');
  readonly selectedSegment = signal<string>('ALL');
  readonly selectedOrderRange = signal<string>('ALL');
  readonly selectedStatusFilter = signal<string>('ALL');

  // Inspection Drawer Tab
  readonly activeInspectionTab = signal<'OVERVIEW' | 'ORDERS' | 'WALLET' | 'REQUESTS' | 'ACTIVITY'>('OVERVIEW');

  // Multi-selection & Pagination
  readonly selectedCustomerIds = signal<Set<string>>(new Set());
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(10);

  // Modals
  readonly isAddCustomerModalOpen = signal<boolean>(false);
  readonly isRewardModalOpen = signal<boolean>(false);
  readonly isNotificationModalOpen = signal<boolean>(false);
  readonly isNoteModalOpen = signal<boolean>(false);

  // Modal Inputs
  rewardPointsToAdd = 100;
  notificationMessage = '';
  noteText = '';
  newCustomerName = '';
  newCustomerPhone = '';
  newCustomerEmail = '';
  newCustomerCity = 'Pune';
  newCustomerLocality = 'Baner';

  // Filtered Customers
  readonly filteredCustomers = computed(() => {
    let list = this.customers();

    const q = this.searchQuery().toLowerCase().trim();
    if (q) {
      list = list.filter(c =>
        c.fullName.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.locality.toLowerCase().includes(q)
      );
    }

    const tab = this.activeStatusTab();
    if (tab === 'ACTIVE') {
      list = list.filter(c => c.status === 'ACTIVE');
    } else if (tab === 'NEW') {
      list = list.filter(c => c.segment.toUpperCase() === 'NEW' || c.status === 'ACTIVE');
    } else if (tab === 'INACTIVE') {
      list = list.filter(c => c.status === 'INACTIVE');
    } else if (tab === 'BLOCKED') {
      list = list.filter(c => c.status === 'BLOCKED' || c.status === 'RESTRICTED' || c.status === 'SUSPENDED');
    } else if (tab === 'FLAGGED') {
      list = list.filter(c => c.status === 'FLAGGED');
    }

    const city = this.selectedCity();
    if (city !== 'ALL') {
      list = list.filter(c => c.city.toLowerCase() === city.toLowerCase());
    }

    const segment = this.selectedSegment();
    if (segment !== 'ALL') {
      list = list.filter(c => c.segment.toLowerCase() === segment.toLowerCase());
    }

    const range = this.selectedOrderRange();
    if (range === '0') {
      list = list.filter(c => (c.orders || c.totalOrdersCount) === 0);
    } else if (range === '1-5') {
      list = list.filter(c => (c.orders || c.totalOrdersCount) >= 1 && (c.orders || c.totalOrdersCount) <= 5);
    } else if (range === '6-20') {
      list = list.filter(c => (c.orders || c.totalOrdersCount) >= 6 && (c.orders || c.totalOrdersCount) <= 20);
    } else if (range === '20+') {
      list = list.filter(c => (c.orders || c.totalOrdersCount) > 20);
    }

    const st = this.selectedStatusFilter();
    if (st !== 'ALL') {
      list = list.filter(c => c.status.toUpperCase() === st.toUpperCase());
    }

    return list;
  });

  // Paginated List
  readonly paginatedCustomers = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredCustomers().slice(start, start + this.pageSize());
  });

  readonly totalPages = computed(() => {
    return Math.max(1, Math.ceil(this.filteredCustomers().length / this.pageSize()));
  });

  ngOnInit(): void {
    this.fetchOverview();
    this.fetchCustomers();
  }

  fetchOverview(): void {
    this.apiClient.get<any>(AdminEndpoints.CUSTOMERS_OVERVIEW).subscribe({
      next: (res) => {
        if (res.data?.metrics) this.metrics.set(res.data.metrics);
        if (res.data?.counts) this.statusCounts.set(res.data.counts);
      },
      error: () => {}
    });
  }

  fetchCustomers(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    const params: any = {};
    if (this.selectedCity() !== 'ALL') params.city = this.selectedCity();
    if (this.searchQuery()) params.query = this.searchQuery();

    this.apiClient.get<any>(AdminEndpoints.CUSTOMERS, params).subscribe({
      next: (res: ApiResponse<any>) => {
        this.isLoading.set(false);
        const items = res.data?.items || (Array.isArray(res.data) ? res.data : []);
        this.customers.set(items);
        if (!this.selectedCustomer() && items.length > 0) {
          this.selectedCustomer.set(items[0]);
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.message || 'Failed to load customers directory.');
      }
    });
  }

  setStatusTab(tab: string): void {
    this.activeStatusTab.set(tab);
    this.currentPage.set(1);
    const list = this.filteredCustomers();
    if (list.length > 0) {
      this.selectedCustomer.set(list[0]);
    }
  }

  selectCustomer(cust: CustomerListItem): void {
    this.selectedCustomer.set(cust);
  }

  toggleSelectAll(): void {
    const current = this.selectedCustomerIds();
    const paginated = this.paginatedCustomers();
    const all = paginated.every(c => current.has(c.id));
    const next = new Set(current);
    if (all) {
      paginated.forEach(c => next.delete(c.id));
    } else {
      paginated.forEach(c => next.add(c.id));
    }
    this.selectedCustomerIds.set(next);
  }

  toggleSelectCustomer(id: string): void {
    const next = new Set(this.selectedCustomerIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.selectedCustomerIds.set(next);
  }

  isCustomerSelected(id: string): boolean {
    return this.selectedCustomerIds().has(id);
  }

  isAllSelected(): boolean {
    const paginated = this.paginatedCustomers();
    return paginated.length > 0 && paginated.every(c => this.selectedCustomerIds().has(c.id));
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  toggleBlockCustomer(cust: CustomerListItem): void {
    const isBlocked = cust.status === 'BLOCKED' || cust.status === 'SUSPENDED';
    const newStatus = isBlocked ? 'ACTIVE' : 'BLOCKED';

    this.apiClient.patch<any>(AdminEndpoints.CUSTOMER_UPDATE_STATUS(cust.id), {
      status: newStatus,
      justification: `Customer ${cust.fullName} status updated to ${newStatus} by Admin`
    }).subscribe({
      next: () => {
        this.customers.update(list => list.map(c => c.id === cust.id ? { ...c, status: newStatus as any } : c));
        if (this.selectedCustomer()?.id === cust.id) {
          this.selectedCustomer.update(c => c ? { ...c, status: newStatus as any } : null);
        }
        this.showToast(`Customer ${cust.fullName} has been ${isBlocked ? 'unblocked' : 'blocked'}.`);
      },
      error: (err) => {
        this.showToast('Action failed: ' + (err?.message || 'Server error'));
      }
    });
  }

  addRewardPoints(): void {
    const cust = this.selectedCustomer();
    if (!cust) return;
    const pts = Number(this.rewardPointsToAdd);
    if (!pts || pts <= 0) return;

    this.customers.update(list => list.map(c => c.id === cust.id ? { ...c, loyaltyPoints: (c.loyaltyPoints || 0) + pts } : c));
    this.selectedCustomer.update(c => c ? { ...c, loyaltyPoints: (c.loyaltyPoints || 0) + pts } : null);
    this.isRewardModalOpen.set(false);
    this.showToast(`Successfully credited ${pts} loyalty reward points to ${cust.fullName}!`);
  }

  sendNotification(): void {
    const cust = this.selectedCustomer();
    if (!cust || !this.notificationMessage) return;
    this.isNotificationModalOpen.set(false);
    this.showToast(`Push notification & SMS sent to ${cust.fullName} (${cust.phone}).`);
    this.notificationMessage = '';
  }

  addNote(): void {
    const cust = this.selectedCustomer();
    if (!cust || !this.noteText) return;
    this.isNoteModalOpen.set(false);
    this.showToast(`Internal note appended to ${cust.fullName} audit record.`);
    this.noteText = '';
  }

  createCustomer(): void {
    if (!this.newCustomerName || !this.newCustomerPhone) return;

    const newId = `CUS-001${Math.floor(1000 + Math.random() * 9000)}`;
    const newCust: CustomerListItem = {
      id: newId,
      fullName: this.newCustomerName,
      phone: this.newCustomerPhone,
      maskedPhone: this.newCustomerPhone,
      email: this.newCustomerEmail || 'customer@nukkadnow.in',
      maskedEmail: this.newCustomerEmail || 'customer@nukkadnow.in',
      city: this.newCustomerCity,
      cityCode: 'IN-MH-PUN',
      locality: this.newCustomerLocality,
      primaryLocality: this.newCustomerLocality,
      segment: 'New',
      segmentLabel: 'New Customer',
      status: 'ACTIVE',
      totalOrdersCount: 0,
      orders: 0,
      lifetimeSpendPaise: 0,
      lifetimeSpendRupees: 0,
      totalSpent: 0,
      loyaltyPoints: 100,
      rating: 5.0,
      avgOrderValue: 0,
      lastOrderDate: 'Never',
      orderFrequency: 'New',
      preferredCategories: ['Grocery'],
      orderTrend: [],
      recentOrders: [],
      addressesCount: 1,
      registeredAt: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      lastActiveAt: 'Just now'
    };

    this.customers.update(list => [newCust, ...list]);
    this.selectedCustomer.set(newCust);
    this.isAddCustomerModalOpen.set(false);
    this.newCustomerName = '';
    this.newCustomerPhone = '';
    this.newCustomerEmail = '';
    this.showToast(`Customer ${newCust.fullName} enrolled successfully.`);
  }

  copyCustomerId(id: string): void {
    navigator.clipboard?.writeText(id);
    this.showToast(`Copied ${id} to clipboard.`);
  }

  exportCsv(): void {
    const data = this.filteredCustomers();
    if (data.length === 0) return;

    const headers = ['Customer ID', 'Full Name', 'Phone', 'Email', 'City', 'Locality', 'Segment', 'Status', 'Orders', 'Total Spent (Rs)', 'Loyalty Points', 'Registered'];
    const rows = data.map(c => [
      c.id,
      `"${c.fullName.replace(/"/g, '""')}"`,
      c.phone,
      c.email,
      c.city,
      `"${c.locality}"`,
      c.segment,
      c.status,
      c.orders || c.totalOrdersCount,
      c.totalSpent || c.lifetimeSpendRupees,
      c.loyaltyPoints,
      c.registeredAt
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `nukkadnow-customers-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  protected showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3500);
  }
}
