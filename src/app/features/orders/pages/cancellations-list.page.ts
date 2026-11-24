import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';

export interface CancellationItem {
  id: string;
  orderId: string;
  customerName: string;
  customerPhone: string;
  merchantName: string;
  merchantLocality: string;
  reason: string;
  refundType: string;
  status: 'In Progress' | 'Approved' | 'Completed' | 'Rejected';
  requestedAt: string;
  city: string;
  productName?: string;
  productQty?: number;
  requestType?: string;
  cancellationPolicy?: string;
  refundEligibility?: string;
  approvalStatus?: string;
  orderValue?: string;
  discount?: string;
  totalPaid?: string;
  refundAmount?: string;
}

export interface CancellationMetrics {
  totalCancellations: number;
  totalCancellationsDelta: string;
  completed: number;
  completedPct: string;
  inProgress: number;
  inProgressPct: string;
  awaitingApproval: number;
  awaitingApprovalPct: string;
  rejected: number;
  rejectedPct: string;
  refundsInitiated: string;
  refundsInitiatedDelta: string;
  avgProcessingTime: string;
  avgProcessingDelta: string;
}

@Component({
  selector: 'admin-cancellations-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cancellations-list.page.html',
  styleUrls: ['./cancellations-list.page.scss']
})
export class CancellationsListPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);

  readonly loading = signal<boolean>(false);
  readonly cancellations = signal<CancellationItem[]>([]);
  readonly selectedCancellation = signal<CancellationItem | null>(null);
  readonly selectedRows = signal<Set<string>>(new Set<string>());

  readonly activeTab = signal<string>('ALL');
  readonly activeDrawerTab = signal<'OVERVIEW' | 'REFUND_PAYMENT' | 'TIMELINE' | 'CONVERSATION' | 'ACTIVITY'>('OVERVIEW');

  // Filters
  searchQuery = '';
  selectedReason = 'ALL';
  selectedStatus = 'ALL';
  selectedRefund = 'ALL';
  selectedCity = 'ALL';

  // Metrics
  readonly metrics = signal<CancellationMetrics>({
    totalCancellations: 1020,
    totalCancellationsDelta: '▲ +11.6%',
    completed: 760,
    completedPct: '74.5%',
    inProgress: 120,
    inProgressPct: '11.8%',
    awaitingApproval: 70,
    awaitingApprovalPct: '6.9%',
    rejected: 50,
    rejectedPct: '4.9%',
    refundsInitiated: '₹3,24,680',
    refundsInitiatedDelta: '▲ +16.2%',
    avgProcessingTime: '2h 48m',
    avgProcessingDelta: '▼ -28%',
  });

  // Modals
  readonly isApproveModalOpen = signal<boolean>(false);
  readonly isRejectModalOpen = signal<boolean>(false);
  readonly isRefundModalOpen = signal<boolean>(false);
  rejectReason = '';
  approvalRemarks = '';

  readonly filteredCancellations = computed(() => {
    let list = this.cancellations();
    const tab = this.activeTab();
    if (tab === 'REQUESTED') {
      list = list.filter(c => c.status === 'In Progress');
    } else if (tab === 'IN_PROGRESS') {
      list = list.filter(c => c.status === 'In Progress');
    } else if (tab === 'APPROVED') {
      list = list.filter(c => c.status === 'Approved' || c.status === 'Completed');
    } else if (tab === 'REJECTED') {
      list = list.filter(c => c.status === 'Rejected');
    }

    if (this.selectedReason !== 'ALL') {
      list = list.filter(c => c.reason.toLowerCase().includes(this.selectedReason.toLowerCase()));
    }
    if (this.selectedStatus !== 'ALL') {
      list = list.filter(c => c.status.toLowerCase() === this.selectedStatus.toLowerCase());
    }
    if (this.selectedCity !== 'ALL') {
      list = list.filter(c => c.city.toLowerCase() === this.selectedCity.toLowerCase());
    }
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      list = list.filter(c =>
        c.id.toLowerCase().includes(q) ||
        c.orderId.toLowerCase().includes(q) ||
        c.customerName.toLowerCase().includes(q) ||
        c.merchantName.toLowerCase().includes(q)
      );
    }
    return list;
  });

  ngOnInit(): void {
    this.loadCancellations();
  }

  loadCancellations(): void {
    this.loading.set(true);
    this.apiClient.get<any>(AdminEndpoints.ORDERS_CANCELLATIONS).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res?.data?.items) {
          this.cancellations.set(res.data.items);
          if (res.data.metrics) {
            this.metrics.set(res.data.metrics);
          }
          if (res.data.items.length > 0 && !this.selectedCancellation()) {
            this.selectedCancellation.set(res.data.items[0]);
          }
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  selectCancellation(item: CancellationItem): void {
    this.selectedCancellation.set(item);
  }

  closeDrawer(): void {
    this.selectedCancellation.set(null);
  }

  setTab(tab: string): void {
    this.activeTab.set(tab);
  }

  toggleSelectAll(): void {
    const current = this.selectedRows();
    const items = this.filteredCancellations();
    if (current.size === items.length) {
      this.selectedRows.set(new Set());
    } else {
      this.selectedRows.set(new Set(items.map(i => i.id)));
    }
  }

  isAllSelected(): boolean {
    const items = this.filteredCancellations();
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

  copyId(id: string): void {
    navigator.clipboard?.writeText(id);
  }

  openApproveModal(): void {
    this.isApproveModalOpen.set(true);
  }

  confirmApprove(): void {
    const cur = this.selectedCancellation();
    if (cur) {
      cur.status = 'Approved';
      cur.approvalStatus = 'Approved';
      this.selectedCancellation.set({ ...cur });
    }
    this.isApproveModalOpen.set(false);
  }

  openRejectModal(): void {
    this.isRejectModalOpen.set(true);
  }

  confirmReject(): void {
    const cur = this.selectedCancellation();
    if (cur) {
      cur.status = 'Rejected';
      cur.approvalStatus = 'Rejected';
      this.selectedCancellation.set({ ...cur });
    }
    this.isRejectModalOpen.set(false);
  }

  openRefundModal(): void {
    this.isRefundModalOpen.set(true);
  }

  confirmRefund(): void {
    const cur = this.selectedCancellation();
    if (cur) {
      cur.status = 'Completed';
      cur.approvalStatus = 'Completed';
      this.selectedCancellation.set({ ...cur });
    }
    this.isRefundModalOpen.set(false);
  }
}
