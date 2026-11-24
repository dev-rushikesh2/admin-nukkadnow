import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';

export interface OrderIssueItem {
  id: string;
  orderId: string;
  customerName: string;
  customerPhone: string;
  issueType: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'In Progress' | 'Open' | 'Awaiting Customer' | 'Escalated' | 'Resolved' | 'Returned';
  createdAt: string;
  sla: string;
  slaStatus: 'warning' | 'normal' | 'danger' | 'resolved';
  city: string;
  locality?: string;
  merchantName?: string;
  productName?: string;
  productSku?: string;
  description?: string;
  requestedResolution?: string;
  preferredAction?: string;
  orderValue?: string;
  itemsCount?: number;
  paymentType?: string;
  fulfilmentType?: string;
  timeline?: { title: string; time: string; done: boolean }[];
}

export interface IssueMetrics {
  totalIssues: number;
  totalIssuesDelta: string;
  resolved: number;
  resolvedPct: string;
  inProgress: number;
  inProgressPct: string;
  awaitingCustomer: number;
  awaitingCustomerPct: string;
  escalated: number;
  escalatedPct: string;
  resolutionRating: string;
  avgResolutionTime: string;
  avgResolutionDelta: string;
}

@Component({
  selector: 'admin-order-issues-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order-issues-list.page.html',
  styleUrls: ['./order-issues-list.page.scss']
})
export class OrderIssuesListPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);

  readonly loading = signal<boolean>(false);
  readonly issues = signal<OrderIssueItem[]>([]);
  readonly selectedIssue = signal<OrderIssueItem | null>(null);
  readonly selectedRows = signal<Set<string>>(new Set<string>());

  readonly activeCategoryTab = signal<string>('ALL');
  readonly activeDrawerTab = signal<'OVERVIEW' | 'CONVERSATION' | 'RESOLUTION' | 'ACTIVITY' | 'ORDER_INFO'>('OVERVIEW');

  // Filters
  searchQuery = '';
  selectedType = 'ALL';
  selectedPriority = 'ALL';
  selectedStatus = 'ALL';
  selectedCity = 'ALL';

  // Metrics
  readonly metrics = signal<IssueMetrics>({
    totalIssues: 1940,
    totalIssuesDelta: '▲ +8.6%',
    resolved: 1430,
    resolvedPct: '73.7%',
    inProgress: 320,
    inProgressPct: '16.5%',
    awaitingCustomer: 90,
    awaitingCustomerPct: '4.6%',
    escalated: 40,
    escalatedPct: '2.1%',
    resolutionRating: '4.6 / 5',
    avgResolutionTime: '7h 24m',
    avgResolutionDelta: '▼ -22%',
  });

  // Modals
  readonly isResolveModalOpen = signal<boolean>(false);
  readonly isEscalateModalOpen = signal<boolean>(false);
  readonly isUpdateStatusModalOpen = signal<boolean>(false);
  newStatusValue = 'In Progress';
  escalateReason = '';
  resolutionNotes = '';

  readonly filteredIssues = computed(() => {
    let list = this.issues();
    const cat = this.activeCategoryTab();
    if (cat !== 'ALL') {
      list = list.filter(i => i.issueType.toLowerCase().includes(cat.toLowerCase()));
    }
    if (this.selectedType !== 'ALL') {
      list = list.filter(i => i.issueType.toLowerCase() === this.selectedType.toLowerCase());
    }
    if (this.selectedPriority !== 'ALL') {
      list = list.filter(i => i.priority.toLowerCase() === this.selectedPriority.toLowerCase());
    }
    if (this.selectedStatus !== 'ALL') {
      list = list.filter(i => i.status.toLowerCase() === this.selectedStatus.toLowerCase());
    }
    if (this.selectedCity !== 'ALL') {
      list = list.filter(i => i.city.toLowerCase() === this.selectedCity.toLowerCase());
    }
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      list = list.filter(i =>
        i.id.toLowerCase().includes(q) ||
        i.orderId.toLowerCase().includes(q) ||
        i.customerName.toLowerCase().includes(q) ||
        (i.merchantName && i.merchantName.toLowerCase().includes(q))
      );
    }
    return list;
  });

  ngOnInit(): void {
    this.loadIssues();
  }

  loadIssues(): void {
    this.loading.set(true);
    this.apiClient.get<any>(AdminEndpoints.ORDERS_ISSUES).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res?.data?.items) {
          this.issues.set(res.data.items);
          if (res.data.metrics) {
            this.metrics.set(res.data.metrics);
          }
          if (res.data.items.length > 0 && !this.selectedIssue()) {
            this.selectedIssue.set(res.data.items[0]);
          }
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  selectIssue(issue: OrderIssueItem): void {
    this.selectedIssue.set(issue);
  }

  closeDrawer(): void {
    this.selectedIssue.set(null);
  }

  setCategoryTab(tab: string): void {
    this.activeCategoryTab.set(tab);
  }

  toggleSelectAll(): void {
    const current = this.selectedRows();
    const items = this.filteredIssues();
    if (current.size === items.length) {
      this.selectedRows.set(new Set());
    } else {
      this.selectedRows.set(new Set(items.map(i => i.id)));
    }
  }

  isAllSelected(): boolean {
    const items = this.filteredIssues();
    return items.length > 0 && this.selectedRows().size === items.length;
  }

  toggleSelectRow(id: string, event: Event): void {
    event.stopPropagation();
    this.selectedRows.update(set => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  isRowSelected(id: string): boolean {
    return this.selectedRows().has(id);
  }

  copyIssueId(id: string): void {
    navigator.clipboard?.writeText(id);
  }

  openResolveModal(): void {
    this.isResolveModalOpen.set(true);
  }

  confirmResolve(): void {
    const cur = this.selectedIssue();
    if (cur) {
      cur.status = 'Resolved';
      cur.slaStatus = 'resolved';
      cur.sla = 'Resolved';
      this.selectedIssue.set({ ...cur });
    }
    this.isResolveModalOpen.set(false);
  }

  openEscalateModal(): void {
    this.isEscalateModalOpen.set(true);
  }

  confirmEscalate(): void {
    const cur = this.selectedIssue();
    if (cur) {
      cur.status = 'Escalated';
      cur.priority = 'High';
      cur.slaStatus = 'danger';
      this.selectedIssue.set({ ...cur });
    }
    this.isEscalateModalOpen.set(false);
  }

  openUpdateStatusModal(): void {
    if (this.selectedIssue()) {
      this.newStatusValue = this.selectedIssue()!.status;
    }
    this.isUpdateStatusModalOpen.set(true);
  }

  confirmUpdateStatus(): void {
    const cur = this.selectedIssue();
    if (cur) {
      cur.status = this.newStatusValue as any;
      this.selectedIssue.set({ ...cur });
    }
    this.isUpdateStatusModalOpen.set(false);
  }
}
