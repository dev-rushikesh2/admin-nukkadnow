import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';

export interface RefundRequestItem {
  id: string;
  orderId: string;
  customerName: string;
  customerPhone: string;
  reason: string;
  requestType: 'Return & Refund' | 'Refund Only';
  amountPaise: number;
  refundAmountFormatted: string;
  status: 'In Progress' | 'Pickup Scheduled' | 'Awaiting Pickup' | 'Resolved' | 'Completed' | 'Rejected';
  rawStatus?: string;
  requestedAt: string;
  city: string;
  locality?: string;
  merchantName: string;
  itemPhoto?: string;
  itemName?: string;
  itemQty?: number;
  dualSignRequired?: boolean;
  returnCondition?: string;
  returnMethod?: string;
  refundMethod?: string;
  timeline?: { title: string; time: string; status: 'completed' | 'current' | 'pending' }[];
}

export interface RefundMetrics {
  totalRequests: number;
  totalRequestsDelta: string;
  completed: number;
  completedPct: string;
  inProgress: number;
  inProgressPct: string;
  pickupScheduled: number;
  pickupScheduledPct: string;
  rejected: number;
  rejectedPct: string;
  totalRefunds: string;
  totalRefundsDelta: string;
  avgResolutionTime: string;
  avgResolutionDelta: string;
}

@Component({
  selector: 'admin-refunds-disputes-list-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './refunds-disputes-list.page.html',
  styleUrls: ['./refunds-disputes-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RefundsDisputesListPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);

  readonly loading = signal<boolean>(false);
  readonly items = signal<RefundRequestItem[]>([]);
  readonly selectedItem = signal<RefundRequestItem | null>(null);
  readonly selectedRows = signal<Set<string>>(new Set<string>());

  readonly activeTab = signal<string>('ALL');
  readonly activeDrawerTab = signal<'OVERVIEW' | 'LOGISTICS' | 'REFUND_DETAILS' | 'CONVERSATION' | 'ACTIVITY'>('OVERVIEW');

  // Filters
  searchQuery = '';
  selectedType = 'ALL';
  selectedStatus = 'ALL';
  selectedReason = 'ALL';
  selectedCity = 'ALL';

  // Metrics
  readonly metrics = signal<RefundMetrics>({
    totalRequests: 1260,
    totalRequestsDelta: '▲ +14.8%',
    completed: 920,
    completedPct: '73.0%',
    inProgress: 180,
    inProgressPct: '14.3%',
    pickupScheduled: 90,
    pickupScheduledPct: '7.1%',
    rejected: 40,
    rejectedPct: '3.2%',
    totalRefunds: '₹5,26,840',
    totalRefundsDelta: '▲ +18.6%',
    avgResolutionTime: '7h 36m',
    avgResolutionDelta: '▼ -25%',
  });

  // Modals
  readonly isApproveModalOpen = signal<boolean>(false);
  readonly isRejectModalOpen = signal<boolean>(false);
  readonly isRefundModalOpen = signal<boolean>(false);
  readonly isPickupModalOpen = signal<boolean>(false);
  rejectReason = '';
  pickupSlot = 'Today, 2:00 PM - 4:00 PM';

  readonly filteredItems = computed(() => {
    let list = this.items();
    const tab = this.activeTab();
    if (tab === 'RETURN_REQUESTS') {
      list = list.filter(i => i.requestType === 'Return & Refund');
    } else if (tab === 'REFUND_REQUESTS') {
      list = list.filter(i => i.requestType === 'Refund Only');
    } else if (tab === 'PICKUP_PENDING') {
      list = list.filter(i => i.status === 'Pickup Scheduled' || i.status === 'Awaiting Pickup');
    } else if (tab === 'REJECTED') {
      list = list.filter(i => i.status === 'Rejected');
    } else if (tab === 'COMPLETED') {
      list = list.filter(i => i.status === 'Completed' || i.status === 'Resolved');
    }

    if (this.selectedType !== 'ALL') {
      list = list.filter(i => i.requestType === this.selectedType);
    }
    if (this.selectedStatus !== 'ALL') {
      list = list.filter(i => i.status.toLowerCase() === this.selectedStatus.toLowerCase());
    }
    if (this.selectedReason !== 'ALL') {
      list = list.filter(i => i.reason.toLowerCase().includes(this.selectedReason.toLowerCase()));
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
        i.merchantName.toLowerCase().includes(q)
      );
    }
    return list;
  });

  ngOnInit(): void {
    this.loadRefunds();
  }

  loadRefunds(): void {
    this.loading.set(true);
    this.apiClient.get<any>(AdminEndpoints.REFUNDS).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res?.data?.items) {
          this.items.set(res.data.items);
          if (res.data.metrics) {
            this.metrics.set(res.data.metrics);
          }
          if (res.data.items.length > 0 && !this.selectedItem()) {
            this.selectedItem.set(res.data.items[0]);
          }
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  selectItem(item: RefundRequestItem): void {
    this.selectedItem.set(item);
  }

  closeDrawer(): void {
    this.selectedItem.set(null);
  }

  setTab(tab: string): void {
    this.activeTab.set(tab);
  }

  toggleSelectAll(): void {
    const current = this.selectedRows();
    const items = this.filteredItems();
    if (current.size === items.length) {
      this.selectedRows.set(new Set());
    } else {
      this.selectedRows.set(new Set(items.map(i => i.id)));
    }
  }

  isAllSelected(): boolean {
    const items = this.filteredItems();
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
    const cur = this.selectedItem();
    if (cur) {
      cur.status = 'Pickup Scheduled';
      this.selectedItem.set({ ...cur });
    }
    this.isApproveModalOpen.set(false);
  }

  openRejectModal(): void {
    this.isRejectModalOpen.set(true);
  }

  confirmReject(): void {
    const cur = this.selectedItem();
    if (cur) {
      cur.status = 'Rejected';
      this.selectedItem.set({ ...cur });
    }
    this.isRejectModalOpen.set(false);
  }

  openRefundModal(): void {
    this.isRefundModalOpen.set(true);
  }

  confirmRefund(): void {
    const cur = this.selectedItem();
    if (cur) {
      cur.status = 'Completed';
      this.selectedItem.set({ ...cur });
    }
    this.isRefundModalOpen.set(false);
  }

  openPickupModal(): void {
    this.isPickupModalOpen.set(true);
  }

  confirmPickup(): void {
    const cur = this.selectedItem();
    if (cur) {
      cur.status = 'Pickup Scheduled';
      this.selectedItem.set({ ...cur });
    }
    this.isPickupModalOpen.set(false);
  }
}
