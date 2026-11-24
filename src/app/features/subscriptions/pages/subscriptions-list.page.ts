import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';

export interface SubscriptionItem {
  id: string;
  merchantId: string;
  merchantName: string;
  city: string;
  locality: string;
  planId: string;
  planName: string;
  mrrPaise: number;
  mrrFormatted: string;
  billingCycle: 'MONTHLY' | 'ANNUAL';
  status: 'ACTIVE' | 'EXPIRING_SOON' | 'GRACE_PERIOD' | 'CANCELLED';
  nextBillingDate: string;
  gracePeriodDays: number;
  autoDebit?: boolean;
  invoices?: { id: string; amount: string; date: string; status: string }[];
  createdAt: string;
}

export interface SubscriptionMetrics {
  activeSubscribers: number;
  activeSubscribersDelta: string;
  mrr: string;
  mrrDelta: string;
  arr: string;
  enterpriseTierCount: number;
  proTierCount: number;
  starterTierCount: number;
  nrrPct: string;
}

@Component({
  selector: 'admin-subscriptions-list-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './subscriptions-list.page.html',
  styleUrls: ['./subscriptions-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubscriptionsListPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);

  readonly loading = signal<boolean>(false);
  readonly subscriptions = signal<SubscriptionItem[]>([]);
  readonly selectedSubscription = signal<SubscriptionItem | null>(null);
  readonly selectedRows = signal<Set<string>>(new Set<string>());

  readonly activeTab = signal<string>('ALL');

  // Filters
  searchQuery = '';
  selectedPlan = 'ALL';
  selectedCycle = 'ALL';
  selectedStatus = 'ALL';

  // Modal
  readonly isGraceModalOpen = signal<boolean>(false);
  graceDays = 7;

  readonly metrics = signal<SubscriptionMetrics>({
    activeSubscribers: 286,
    activeSubscribersDelta: '▲ +18.4% YoY',
    mrr: '₹4,28,400',
    mrrDelta: '▲ +14.2% MoM',
    arr: '₹51.40 L',
    enterpriseTierCount: 42,
    proTierCount: 164,
    starterTierCount: 80,
    nrrPct: '108.4%',
  });

  readonly filteredSubscriptions = computed(() => {
    let list = this.subscriptions();
    const tab = this.activeTab();
    if (tab === 'ACTIVE') {
      list = list.filter(s => s.status === 'ACTIVE');
    } else if (tab === 'EXPIRING_SOON') {
      list = list.filter(s => s.status === 'EXPIRING_SOON');
    } else if (tab === 'GRACE_PERIOD') {
      list = list.filter(s => s.status === 'GRACE_PERIOD');
    } else if (tab === 'CANCELLED') {
      list = list.filter(s => s.status === 'CANCELLED');
    }

    if (this.selectedPlan !== 'ALL') {
      list = list.filter(s => s.planName.toLowerCase().includes(this.selectedPlan.toLowerCase()));
    }

    if (this.selectedCycle !== 'ALL') {
      list = list.filter(s => s.billingCycle.toLowerCase() === this.selectedCycle.toLowerCase());
    }

    if (this.selectedStatus !== 'ALL') {
      list = list.filter(s => s.status.toLowerCase() === this.selectedStatus.toLowerCase());
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      list = list.filter(s =>
        s.merchantName.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.planName.toLowerCase().includes(q)
      );
    }

    return list;
  });

  ngOnInit(): void {
    this.loadSubscriptions();
  }

  loadSubscriptions(): void {
    this.loading.set(true);
    this.apiClient.get<any>(AdminEndpoints.SUBSCRIPTIONS).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res?.data?.items) {
          const items: SubscriptionItem[] = res.data.items.map((i: any) => ({
            ...i,
            autoDebit: i.billingCycle === 'ANNUAL' || i.planId === 'plan-enterprise',
          }));
          this.subscriptions.set(items);
          if (res.data.metrics) {
            this.metrics.set(res.data.metrics);
          }
          if (items.length > 0 && !this.selectedSubscription()) {
            this.selectedSubscription.set(items[0]);
          }
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  selectSubscription(sub: SubscriptionItem): void {
    this.selectedSubscription.set(sub);
  }

  closeDrawer(): void {
    this.selectedSubscription.set(null);
  }

  setTab(tab: string): void {
    this.activeTab.set(tab);
  }

  toggleSelectAll(): void {
    const current = this.selectedRows();
    const list = this.filteredSubscriptions();
    if (current.size === list.length) {
      this.selectedRows.set(new Set());
    } else {
      this.selectedRows.set(new Set(list.map(s => s.id)));
    }
  }

  isAllSelected(): boolean {
    const list = this.filteredSubscriptions();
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

  openGraceModal(sub?: SubscriptionItem): void {
    if (sub) {
      this.selectedSubscription.set(sub);
    }
    this.graceDays = 7;
    this.isGraceModalOpen.set(true);
  }

  confirmExtendGrace(): void {
    const cur = this.selectedSubscription();
    if (cur) {
      cur.gracePeriodDays += this.graceDays;
      cur.status = 'ACTIVE';
      this.selectedSubscription.set({ ...cur });
    }
    this.isGraceModalOpen.set(false);
  }
}
