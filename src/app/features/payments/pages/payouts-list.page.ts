import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';
import { AdminSessionService } from '../../../core/auth/session.service';

export interface SettlementItem {
  id: string;
  merchantId: string;
  merchantName: string;
  category: string;
  city: string;
  locality: string;
  cyclePeriod: string;
  orderCount: number;
  totalSalesPaise: number;
  totalSalesFormatted: string;
  commissionPaise: number;
  commissionFormatted: string;
  commissionRate: string;
  deductionsPaise: number;
  deductionsFormatted: string;
  netPayablePaise: number;
  netPayableFormatted: string;
  payoutDate: string;
  utr: string;
  status: 'SETTLED' | 'PENDING' | 'ON_HOLD' | 'DISPUTED' | 'FAILED';
  bankName: string;
  bankMasked: string;
  accountNumberMasked: string;
  verifiedAccount: boolean;
  holdReason?: string;
}

export interface PayoutsOverviewMetrics {
  totalSalesPaise: number;
  totalSalesFormatted: string;
  totalSalesDelta: string;
  platformCommissionPaise: number;
  platformCommissionFormatted: string;
  platformCommissionRate: string;
  platformCommissionDelta: string;
  payablePaise: number;
  payableFormatted: string;
  payableDelta: string;
  settledPct: string;
  settledFormatted: string;
  pendingPct: string;
  pendingFormatted: string;
  disputedPct: string;
  disputedFormatted: string;
  totalSettlementsCount: number;
  settledCount: number;
  pendingCount: number;
  onHoldCount: number;
  disputeCount: number;
  failedCount: number;
}

@Component({
  selector: 'admin-payouts-list-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './payouts-list.page.html',
  styleUrls: ['./payouts-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PayoutsListPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);
  readonly sessionService = inject(AdminSessionService);

  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly settlements = signal<SettlementItem[]>([]);
  readonly selectedSettlement = signal<SettlementItem | null>(null);
  readonly selectedRows = signal<Set<string>>(new Set<string>());

  readonly activeTab = signal<string>('ALL');

  // Filter signals
  searchQuery = '';
  selectedCity = 'ALL';
  selectedCycle = 'ALL';
  selectedStatus = 'ALL';

  // Modals
  readonly isCreateModalOpen = signal<boolean>(false);
  readonly isRulesModalOpen = signal<boolean>(false);
  readonly drawerTab = signal<'ORDERS' | 'TRANSACTIONS'>('ORDERS');

  readonly metrics = signal<PayoutsOverviewMetrics>({
    totalSalesPaise: 1245640000,
    totalSalesFormatted: '₹1,24,56,400',
    totalSalesDelta: '▲ +12.8%',
    platformCommissionPaise: 186840000,
    platformCommissionFormatted: '₹18,68,400',
    platformCommissionRate: '15.0%',
    platformCommissionDelta: '▲ +13.4%',
    payablePaise: 1058760000,
    payableFormatted: '₹1,05,87,600',
    payableDelta: '▲ +12.1%',
    settledPct: '93.3%',
    settledFormatted: '₹98,75,400',
    pendingPct: '6.7%',
    pendingFormatted: '₹7,12,200',
    disputedPct: '2.3%',
    disputedFormatted: '₹2,45,600',
    totalSettlementsCount: 1245,
    settledCount: 1122,
    pendingCount: 84,
    onHoldCount: 28,
    disputeCount: 11,
    failedCount: 6,
  });

  readonly filteredSettlements = computed(() => {
    let list = this.settlements();
    const tab = this.activeTab();

    if (tab === 'SETTLED') {
      list = list.filter((s) => s.status === 'SETTLED');
    } else if (tab === 'PENDING') {
      list = list.filter((s) => s.status === 'PENDING');
    } else if (tab === 'ON_HOLD') {
      list = list.filter((s) => s.status === 'ON_HOLD');
    } else if (tab === 'DISPUTED') {
      list = list.filter((s) => s.status === 'DISPUTED');
    } else if (tab === 'FAILED') {
      list = list.filter((s) => s.status === 'FAILED');
    }

    if (this.selectedCity !== 'ALL') {
      list = list.filter((s) => s.city.toLowerCase() === this.selectedCity.toLowerCase());
    }

    if (this.selectedStatus !== 'ALL') {
      list = list.filter((s) => s.status.toLowerCase() === this.selectedStatus.toLowerCase());
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      list = list.filter(
        (s) =>
          s.id.toLowerCase().includes(q) ||
          s.merchantName.toLowerCase().includes(q) ||
          s.merchantId.toLowerCase().includes(q) ||
          s.utr.toLowerCase().includes(q)
      );
    }

    return list;
  });

  ngOnInit(): void {
    this.loadPayouts();
  }

  loadPayouts(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.apiClient.get<any>(AdminEndpoints.PAYOUTS).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        const data = res?.data;
        if (data?.items) {
          this.settlements.set(data.items);
          if (data.items.length > 0 && !this.selectedSettlement()) {
            this.selectedSettlement.set(data.items[0]);
          }
        }
        if (data?.metrics) {
          this.metrics.set(data.metrics);
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.message || 'Failed to sync merchant payouts ledger');
      },
    });
  }

  setActiveTab(tab: string): void {
    this.activeTab.set(tab);
  }

  selectSettlement(item: SettlementItem): void {
    this.selectedSettlement.set(item);
  }

  toggleRow(id: string, event: Event): void {
    event.stopPropagation();
    this.selectedRows.update((rows) => {
      const next = new Set(rows);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  toggleAll(event: Event): void {
    event.stopPropagation();
    const current = this.selectedRows();
    const all = this.filteredSettlements();
    if (current.size === all.length) {
      this.selectedRows.set(new Set());
    } else {
      this.selectedRows.set(new Set(all.map((s) => s.id)));
    }
  }

  holdPayout(item: SettlementItem, event?: Event): void {
    if (event) event.stopPropagation();
    this.apiClient.patch(`${AdminEndpoints.PAYOUTS}/${item.id}/hold`, { reason: 'Compliance audit hold' }).subscribe({
      next: () => this.loadPayouts(),
      error: () => {},
    });
  }

  releasePayout(item: SettlementItem, event?: Event): void {
    if (event) event.stopPropagation();
    this.apiClient.patch(`${AdminEndpoints.PAYOUTS}/${item.id}/release`, {}).subscribe({
      next: () => this.loadPayouts(),
      error: () => {},
    });
  }
}
