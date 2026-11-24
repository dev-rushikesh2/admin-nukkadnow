import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';

export interface PaymentTransactionItem {
  id: string;
  orderId: string;
  customerName: string;
  merchantName: string;
  city: string;
  locality: string;
  amountPaise: number;
  amountFormatted: string;
  commissionPaise: number;
  commissionFormatted: string;
  netEscrowPaise: number;
  netEscrowFormatted: string;
  paymentMethod: 'UPI' | 'DEBIT_CARD' | 'CREDIT_CARD' | 'NET_BANKING';
  gateway: string;
  gatewayRef: string;
  utr: string;
  status: 'CAPTURED' | 'FAILED' | 'REFUNDED' | 'AUTHORIZED';
  escrowStatus: 'RELEASED' | 'HELD_IN_ESCROW' | 'NONE' | 'REFUNDED';
  escrowReleaseDate: string | null;
  webhookDelivered: boolean;
  createdAt: string;
}

export interface FinanceMetrics {
  totalGmv: string;
  totalGmvDelta: string;
  commissions: string;
  commissionsTakeRate: string;
  completedPayouts: string;
  merchantsSettled: number;
  escrowBalance: string;
  failedDisputed: string;
  errorRate: string;
  pendingApprovals: string;
  pendingBatches: number;
  gatewaySuccessRate: string;
  taxRemitted: string;
}

@Component({
  selector: 'admin-payments-list-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './payments-list.page.html',
  styleUrls: ['./payments-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentsListPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);

  readonly loading = signal<boolean>(false);
  readonly payments = signal<PaymentTransactionItem[]>([]);
  readonly selectedPayment = signal<PaymentTransactionItem | null>(null);
  readonly selectedRows = signal<Set<string>>(new Set<string>());

  readonly activeTab = signal<string>('ALL');

  // Filters
  searchQuery = '';
  selectedGateway = 'ALL';
  selectedMethod = 'ALL';
  selectedStatus = 'ALL';
  selectedCity = 'ALL';

  readonly metrics = signal<FinanceMetrics>({
    totalGmv: '₹84,20,400',
    totalGmvDelta: '▲ +12.8%',
    commissions: '₹6,73,632',
    commissionsTakeRate: '8.0%',
    completedPayouts: '₹72,15,400',
    merchantsSettled: 342,
    escrowBalance: '₹4,28,600',
    failedDisputed: '₹32,450',
    errorRate: '0.38%',
    pendingApprovals: '₹1,85,000',
    pendingBatches: 14,
    gatewaySuccessRate: '99.2%',
    taxRemitted: '₹84,200',
  });

  readonly filteredPayments = computed(() => {
    let list = this.payments();
    const tab = this.activeTab();
    if (tab === 'CAPTURED') {
      list = list.filter(p => p.status === 'CAPTURED');
    } else if (tab === 'ESCROW') {
      list = list.filter(p => p.escrowStatus === 'HELD_IN_ESCROW');
    } else if (tab === 'FAILED') {
      list = list.filter(p => p.status === 'FAILED');
    } else if (tab === 'REFUNDED') {
      list = list.filter(p => p.status === 'REFUNDED');
    }

    if (this.selectedCity !== 'ALL') {
      list = list.filter(p => p.city.toLowerCase() === this.selectedCity.toLowerCase());
    }

    if (this.selectedGateway !== 'ALL') {
      list = list.filter(p => p.gateway.toLowerCase() === this.selectedGateway.toLowerCase());
    }

    if (this.selectedMethod !== 'ALL') {
      list = list.filter(p => p.paymentMethod.toLowerCase() === this.selectedMethod.toLowerCase());
    }

    if (this.selectedStatus !== 'ALL') {
      list = list.filter(p => p.status.toLowerCase() === this.selectedStatus.toLowerCase());
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      list = list.filter(p =>
        p.id.toLowerCase().includes(q) ||
        p.orderId.toLowerCase().includes(q) ||
        p.customerName.toLowerCase().includes(q) ||
        p.merchantName.toLowerCase().includes(q) ||
        p.utr.toLowerCase().includes(q) ||
        p.gatewayRef.toLowerCase().includes(q)
      );
    }

    return list;
  });

  ngOnInit(): void {
    this.loadPayments();
  }

  loadPayments(): void {
    this.loading.set(true);
    this.apiClient.get<any>(AdminEndpoints.PAYMENTS).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res?.data?.items) {
          this.payments.set(res.data.items);
          if (res.data.metrics) {
            this.metrics.set(res.data.metrics);
          }
          if (res.data.items.length > 0 && !this.selectedPayment()) {
            this.selectedPayment.set(res.data.items[0]);
          }
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  selectPayment(p: PaymentTransactionItem): void {
    this.selectedPayment.set(p);
  }

  closeDrawer(): void {
    this.selectedPayment.set(null);
  }

  setTab(tab: string): void {
    this.activeTab.set(tab);
  }

  toggleSelectAll(): void {
    const current = this.selectedRows();
    const list = this.filteredPayments();
    if (current.size === list.length) {
      this.selectedRows.set(new Set());
    } else {
      this.selectedRows.set(new Set(list.map(p => p.id)));
    }
  }

  isAllSelected(): boolean {
    const list = this.filteredPayments();
    return list.length > 0 && this.selectedRows().size === list.length;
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

  copyText(val: string): void {
    navigator.clipboard?.writeText(val);
  }
}
