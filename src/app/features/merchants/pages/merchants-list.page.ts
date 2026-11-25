import { Component, OnInit, signal, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';
import { AdminSessionService } from '../../../core/auth/session.service';
import { PageHeaderComponent } from '@nukkadnow/admin-ui';

export interface MerchantOverviewMetrics {
  totalMerchants: number;
  active: number;
  activePct: string;
  pendingVerification: number;
  pendingPct: string;
  rejectedInactive: number;
  rejectedPct: string;
  merchantGrowth: string;
}

export interface MerchantDirectoryItem {
  id: string;
  name: string;
  title: string;
  legalEntityName: string;
  phone: string;
  email: string;
  ownerName: string;
  category: string;
  mode: string;
  status: string;
  verification: string;
  locality: string;
  city: string;
  address: string;
  fssaiNumber?: string;
  gstin?: string;
  outletsCount: number;
  activeProductsCount: number;
  orders30d: number;
  sales30d: number;
  salesFormatted: string;
  rating: number;
  serviceTypes: string[];
  joinedOn: string;
  joinedAt: string;
  createdAt: string;
  lastActiveAt: string;
}

@Component({
  selector: 'admin-merchants-list-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageHeaderComponent],
  templateUrl: './merchants-list.page.html',
  styleUrls: ['./merchants-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MerchantsListPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);
  private readonly router = inject(Router);
  readonly sessionService = inject(AdminSessionService);
  readonly Math = Math;
  readonly toastMessage = signal<string | null>(null);

  // Loading & Error States
  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);

  // Metrics -- zero until API responds.
  readonly metrics = signal<MerchantOverviewMetrics>({
    totalMerchants: 0,
    active: 0,
    activePct: '—',
    pendingVerification: 0,
    pendingPct: '—',
    rejectedInactive: 0,
    rejectedPct: '—',
    merchantGrowth: '',
  });

  readonly statusCounts = signal({
    all: 0,
    active: 0,
    pending: 0,
    rejected: 0,
    suspended: 0,
  });

  // Directory Data
  readonly merchants = signal<MerchantDirectoryItem[]>([]);
  readonly selectedMerchant = signal<MerchantDirectoryItem | null>(null);

  // Filters
  readonly activeStatusTab = signal<string>('ALL');
  readonly searchQuery = signal<string>('');
  readonly selectedCity = signal<string>('ALL');
  readonly selectedCategory = signal<string>('ALL');
  readonly selectedStatusFilter = signal<string>('ALL');

  // Drawer Tab
  readonly activeDrawerTab = signal<'OVERVIEW' | 'DOCUMENTS' | 'ACTIVITY'>('OVERVIEW');

  // Table Selection & Pagination
  readonly selectedMerchantIds = signal<Set<string>>(new Set());
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(10);

  // Modals
  readonly isAddMerchantModalOpen = signal<boolean>(false);
  readonly isSuspendModalOpen = signal<boolean>(false);

  // New Merchant Form
  newMerchantName = '';
  newOwnerName = '';
  newPhone = '';
  newEmail = '';
  newCategory = 'Grocery';
  newCity = 'Pune';
  newLocality = 'Baner';

  // Filtered List
  readonly filteredMerchants = computed(() => {
    let list = this.merchants();

    const q = this.searchQuery().toLowerCase().trim();
    if (q) {
      list = list.filter(m =>
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.phone.includes(q) ||
        m.ownerName.toLowerCase().includes(q)
      );
    }

    const tab = this.activeStatusTab();
    if (tab !== 'ALL') {
      list = list.filter(m => m.status.toUpperCase() === tab);
    }

    const c = this.selectedCity();
    if (c !== 'ALL') {
      list = list.filter(m => m.city.toLowerCase() === c.toLowerCase());
    }

    const cat = this.selectedCategory();
    if (cat !== 'ALL') {
      list = list.filter(m => m.category.toLowerCase().includes(cat.toLowerCase()));
    }

    const st = this.selectedStatusFilter();
    if (st !== 'ALL') {
      list = list.filter(m => m.status.toUpperCase() === st);
    }

    return list;
  });

  // Paginated List
  readonly paginatedMerchants = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredMerchants().slice(start, start + this.pageSize());
  });

  readonly totalPages = computed(() => {
    return Math.max(1, Math.ceil(this.filteredMerchants().length / this.pageSize()));
  });

  ngOnInit(): void {
    this.fetchOverview();
    this.fetchMerchants();
  }

  fetchOverview(): void {
    this.apiClient.get<any>(AdminEndpoints.MERCHANTS_OVERVIEW).subscribe({
      next: (res) => {
        if (res.data?.metrics) this.metrics.set(res.data.metrics);
        if (res.data?.counts) this.statusCounts.set(res.data.counts);
      }
    });
  }

  fetchMerchants(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    const params: any = {};
    if (this.selectedCity() !== 'ALL') params.city = this.selectedCity();
    if (this.searchQuery()) params.search = this.searchQuery();
    if (this.activeStatusTab() !== 'ALL') params.status = this.activeStatusTab();

    this.apiClient.get<any>(AdminEndpoints.MERCHANTS, params).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        const items = res.data?.items || (Array.isArray(res.data) ? res.data : []);
        this.merchants.set(items);
        if (!this.selectedMerchant() && items.length > 0) {
          this.selectedMerchant.set(items[0]);
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.message || 'Failed to load merchant directory.');
      }
    });
  }

  setStatusTab(tab: string): void {
    this.activeStatusTab.set(tab);
    this.currentPage.set(1);
    this.fetchMerchants();
  }

  selectMerchant(merchant: MerchantDirectoryItem): void {
    this.selectedMerchant.set(merchant);
  }

  toggleSelectAll(): void {
    const current = this.selectedMerchantIds();
    const paginated = this.paginatedMerchants();
    const all = paginated.every(m => current.has(m.id));
    const next = new Set(current);
    if (all) {
      paginated.forEach(m => next.delete(m.id));
    } else {
      paginated.forEach(m => next.add(m.id));
    }
    this.selectedMerchantIds.set(next);
  }

  toggleSelectMerchant(id: string): void {
    const next = new Set(this.selectedMerchantIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.selectedMerchantIds.set(next);
  }

  isMerchantSelected(id: string): boolean {
    return this.selectedMerchantIds().has(id);
  }

  isAllSelected(): boolean {
    const paginated = this.paginatedMerchants();
    return paginated.length > 0 && paginated.every(m => this.selectedMerchantIds().has(m.id));
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  toggleMerchantSuspend(merchant: MerchantDirectoryItem): void {
    const isPending = merchant.status === 'PENDING' || merchant.status === 'PENDING_REVIEW';
    const action = merchant.status === 'ACTIVE' ? 'suspend' : isPending ? 'approve' : 'activate';
    const endpoint =
      action === 'suspend'
        ? AdminEndpoints.MERCHANT_SUSPEND(merchant.id)
        : action === 'approve'
          ? AdminEndpoints.MERCHANT_KYC_VERIFY(merchant.id)
          : AdminEndpoints.MERCHANT_ACTIVATE(merchant.id);
    const body = action === 'approve' ? { status: 'APPROVED', notes: 'Approved & Activated by Admin' } : {};

    this.apiClient.post<any>(endpoint, body, {
      reasonCode: action === 'suspend' ? 'OPERATIONAL_SUSPENSION' : action === 'approve' ? 'COMPLIANCE_CLEARANCE' : 'REINSTATEMENT',
      justification: `Merchant ${merchant.name} ${action}d by Admin`
    }).subscribe({
      next: () => {
        const newStatus = action === 'suspend' ? 'SUSPENDED' : 'ACTIVE';
        this.merchants.update(list => list.map(m => m.id === merchant.id ? { ...m, status: newStatus, verification: action === 'approve' ? 'VERIFIED' : m.verification } : m));
        if (this.selectedMerchant()?.id === merchant.id) {
          this.selectedMerchant.update(m => m ? { ...m, status: newStatus } : null);
        }
        this.showToast(`Merchant ${merchant.name} ${action === 'suspend' ? 'suspended' : 'activated'}.`);
      },
      error: (err) => {
        this.showToast('Action failed: ' + (err?.message || 'Server error'));
      }
    });
  }

  exportCsv(): void {
    const data = this.filteredMerchants();
    if (data.length === 0) return;

    const headers = ['Merchant ID', 'Store Name', 'Category', 'City', 'Locality', 'Status', 'Verification', 'Orders (30d)', 'Sales (30d)', 'Joined On'];
    const rows = data.map(m => [
      m.id,
      `"${m.name.replace(/"/g, '""')}"`,
      m.category,
      m.city,
      m.locality,
      m.status,
      m.verification,
      m.orders30d,
      m.sales30d,
      m.joinedOn
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `nukkadnow-merchants-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  protected showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3500);
  }
}
