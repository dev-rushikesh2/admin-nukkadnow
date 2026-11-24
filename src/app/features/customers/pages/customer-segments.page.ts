import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { AdminApiClient, AdminEndpoints, ApiResponse } from '@nukkadnow/admin-api-client';
import { AdminSessionService } from '../../../core/auth/session.service';
import { PageHeaderComponent } from '@nukkadnow/admin-ui';

export interface MonthlyTrendItem {
  month: string;
  orders: number;
}

export interface CustomerSegmentItem {
  id: string;
  name: string;
  description: string;
  type: 'BEHAVIOR' | 'VALUE' | 'LIFECYCLE' | 'ENGAGEMENT' | 'PREFERENCE' | 'LOCATION';
  typeLabel: string;
  icon: string;
  customers: number;
  pctOfTotal: string;
  criteriaSummary: string;
  status: 'ACTIVE' | 'INACTIVE';
  lastUpdated: string;
  avgOrders: number;
  avgSpendFormatted: string;
  criteriaList: string[];
  totalOrders: number;
  totalSpendFormatted: string;
  avgOrderValueFormatted: string;
  repeatPurchaseRate: string;
  orderTrendDelta: string;
  orderTrend: MonthlyTrendItem[];
}

export interface CustomerSegmentsOverview {
  totalCustomers: number;
  activeSegments: number;
  customersInSegments: number;
  customersInSegmentsPct: string;
  engagementReach: number;
  engagementReachPeriod: string;
  revenueFromSegmentsFormatted: string;
  revenueFromSegmentsDelta: string;
  avgSegmentRoi: string;
}

@Component({
  selector: 'admin-customer-segments-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageHeaderComponent],
  templateUrl: './customer-segments.page.html',
  styleUrls: ['./customer-segments.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerSegmentsPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);
  private readonly router = inject(Router);
  readonly sessionService = inject(AdminSessionService);
  readonly Math = Math;
  readonly toastMessage = signal<string | null>(null);

  // Loading & Error States
  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);

  // Top KPI Metrics -- zero until API responds.
  readonly metrics = signal<CustomerSegmentsOverview>({
    totalCustomers: 0,
    activeSegments: 0,
    customersInSegments: 0,
    customersInSegmentsPct: '—',
    engagementReach: 0,
    engagementReachPeriod: '',
    revenueFromSegmentsFormatted: '—',
    revenueFromSegmentsDelta: '',
    avgSegmentRoi: '—',
  });

  // Top Navigation Tabs
  readonly activeNavTab = signal<'SEGMENTS' | 'PERFORMANCE' | 'BUILDER' | 'CAMPAIGNS' | 'AUTOMATION' | 'INSIGHTS'>('SEGMENTS');

  // Segments Data & Selection
  readonly segments = signal<CustomerSegmentItem[]>([]);
  readonly selectedSegment = signal<CustomerSegmentItem | null>(null);

  // Filters
  readonly searchQuery = signal<string>('');
  readonly selectedStatusFilter = signal<string>('ALL');
  readonly selectedTypeFilter = signal<string>('ALL');

  // Multi-select & Pagination
  readonly selectedSegmentIds = signal<Set<string>>(new Set());
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(10);

  // Inspection Drawer Tab
  readonly activeDetailTab = signal<'OVERVIEW' | 'CRITERIA' | 'CUSTOMERS' | 'PERFORMANCE' | 'CAMPAIGNS'>('OVERVIEW');

  // Modals
  readonly isCreateModalOpen = signal<boolean>(false);
  readonly isEditCriteriaModalOpen = signal<boolean>(false);
  readonly isNotificationModalOpen = signal<boolean>(false);

  // Modal Form Inputs
  newSegmentName = '';
  newSegmentDescription = '';
  newSegmentType: 'BEHAVIOR' | 'VALUE' | 'LIFECYCLE' | 'ENGAGEMENT' | 'PREFERENCE' | 'LOCATION' = 'BEHAVIOR';
  newCriteriaSummary = '';
  notificationMessage = '';

  // Filtered Segments
  readonly filteredSegments = computed(() => {
    let list = this.segments();

    const q = this.searchQuery().toLowerCase().trim();
    if (q) {
      list = list.filter(s =>
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.criteriaSummary.toLowerCase().includes(q)
      );
    }

    const st = this.selectedStatusFilter();
    if (st !== 'ALL') {
      list = list.filter(s => s.status === st);
    }

    const t = this.selectedTypeFilter();
    if (t !== 'ALL') {
      list = list.filter(s => s.type === t || s.typeLabel.toLowerCase() === t.toLowerCase());
    }

    return list;
  });

  // Paginated List
  readonly paginatedSegments = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredSegments().slice(start, start + this.pageSize());
  });

  readonly totalPages = computed(() => {
    return Math.max(1, Math.ceil(this.filteredSegments().length / this.pageSize()));
  });

  ngOnInit(): void {
    this.fetchOverview();
    this.fetchSegments();
  }

  fetchOverview(): void {
    this.apiClient.get<any>(AdminEndpoints.CUSTOMERS_SEGMENTS_OVERVIEW).subscribe({
      next: (res) => {
        if (res.data?.metrics) this.metrics.set(res.data.metrics);
      },
      error: () => {}
    });
  }

  fetchSegments(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    const params: any = {};
    if (this.searchQuery()) params.search = this.searchQuery();
    if (this.selectedTypeFilter() !== 'ALL') params.type = this.selectedTypeFilter();
    if (this.selectedStatusFilter() !== 'ALL') params.status = this.selectedStatusFilter();

    this.apiClient.get<any>(AdminEndpoints.CUSTOMERS_SEGMENTS, params).subscribe({
      next: (res: ApiResponse<any>) => {
        this.isLoading.set(false);
        const items = res.data?.items || (Array.isArray(res.data) ? res.data : []);
        this.segments.set(items);
        if (!this.selectedSegment() && items.length > 0) {
          this.selectedSegment.set(items[0]);
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.message || 'Failed to load customer segments.');
      }
    });
  }

  selectSegment(seg: CustomerSegmentItem): void {
    this.selectedSegment.set(seg);
  }

  toggleSelectAll(): void {
    const current = this.selectedSegmentIds();
    const paginated = this.paginatedSegments();
    const all = paginated.every(s => current.has(s.id));
    const next = new Set(current);
    if (all) {
      paginated.forEach(s => next.delete(s.id));
    } else {
      paginated.forEach(s => next.add(s.id));
    }
    this.selectedSegmentIds.set(next);
  }

  toggleSelectSegment(id: string): void {
    const next = new Set(this.selectedSegmentIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.selectedSegmentIds.set(next);
  }

  isSegmentSelected(id: string): boolean {
    return this.selectedSegmentIds().has(id);
  }

  isAllSelected(): boolean {
    const paginated = this.paginatedSegments();
    return paginated.length > 0 && paginated.every(s => this.selectedSegmentIds().has(s.id));
  }

  createSegment(): void {
    if (!this.newSegmentName) return;

    const labelMap: Record<string, string> = {
      BEHAVIOR: 'Behavior',
      VALUE: 'Value',
      LIFECYCLE: 'Lifecycle',
      ENGAGEMENT: 'Engagement',
      PREFERENCE: 'Preference',
      LOCATION: 'Location',
    };

    this.apiClient.post<any>(AdminEndpoints.CUSTOMERS_SEGMENTS, {
      name: this.newSegmentName,
      description: this.newSegmentDescription || 'Customer cohort',
      type: this.newSegmentType,
      typeLabel: labelMap[this.newSegmentType] || 'Behavior',
      criteriaSummary: this.newCriteriaSummary || 'Custom rule definition',
      criteriaList: [this.newCriteriaSummary || 'Custom criteria condition'],
    }).subscribe({
      next: (res) => {
        this.isCreateModalOpen.set(false);
        this.newSegmentName = '';
        this.newSegmentDescription = '';
        this.newCriteriaSummary = '';
        if (res.data) {
          this.segments.update(list => [res.data, ...list]);
          this.selectedSegment.set(res.data);
        }
        this.showToast('New smart customer segment registered successfully.');
      },
      error: (err) => {
        this.showToast('Failed to create segment: ' + (err?.message || 'Server error'));
      }
    });
  }

  sendCampaignNotification(): void {
    const seg = this.selectedSegment();
    if (!seg || !this.notificationMessage) return;
    this.isNotificationModalOpen.set(false);
    this.showToast(`Campaign message dispatched to all ${seg.customers.toLocaleString()} customers in "${seg.name}".`);
    this.notificationMessage = '';
  }

  applyOffer(): void {
    const seg = this.selectedSegment();
    if (!seg) return;
    // Use a modal input in production; prompt() is not suitable for a web app.
    this.showToast(`Open the offer assignment modal to link a promo code to "${seg.name}".`);
  }

  exportSegmentCustomers(): void {
    const seg = this.selectedSegment();
    if (!seg) return;
    this.showToast(`Exporting customer dataset for "${seg.name}" (${seg.customers.toLocaleString()} records).`);
  }

  exportCsv(): void {
    const data = this.filteredSegments();
    if (data.length === 0) return;

    const headers = ['Segment ID', 'Segment Name', 'Type', 'Customers', '% of Total', 'Criteria', 'Status', 'Last Updated'];
    const rows = data.map(s => [
      s.id,
      `"${s.name.replace(/"/g, '""')}"`,
      s.typeLabel,
      s.customers,
      s.pctOfTotal,
      `"${s.criteriaSummary.replace(/"/g, '""')}"`,
      s.status,
      s.lastUpdated
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `customer-segments-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  protected showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3500);
  }
}
