import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';
import { AdminSessionService } from '../../../core/auth/session.service';

export interface CommissionRuleItem {
  id: string;
  name: string;
  appliesTo: string;
  categoryScope: string;
  commissionRate: number;
  commissionRateFormatted: string;
  priority: number;
  status: 'ACTIVE' | 'INACTIVE';
  validPeriod: string;
  createdOn: string;
  updatedOn: string;
}

export interface CommissionsOverviewMetrics {
  platformCommissionPeriodPaise: number;
  platformCommissionPeriodFormatted: string;
  platformCommissionDelta: string;
  grossSalesPeriodPaise: number;
  grossSalesPeriodFormatted: string;
  grossSalesDelta: string;
  defaultCommissionRate: string;
  defaultCommissionRateSub: string;
  activeSubscriptionPlans: number;
  activeSubscriptionPlansSub: string;
  merchantsOnPlans: number;
  merchantsOnPlansDelta: string;
  planRenewals30Days: number;
  planRenewals30DaysSub: string;
  collectionRate: string;
  collectionRateSub: string;
}

export interface CategoryTakeRate {
  category: string;
  gmvPct: number;
  commissionRate: string;
}

@Component({
  selector: 'admin-commissions-list-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './commissions-list.page.html',
  styleUrls: ['./commissions-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommissionsListPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);
  readonly sessionService = inject(AdminSessionService);

  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly rules = signal<CommissionRuleItem[]>([]);
  readonly selectedRule = signal<CommissionRuleItem | null>(null);
  readonly selectedRows = signal<Set<string>>(new Set<string>());

  readonly activeSubTab = signal<'RULES' | 'PLANS' | 'ASSIGNMENTS' | 'OVERRIDES'>('RULES');

  // Filters
  searchQuery = '';
  selectedCategory = 'ALL';
  selectedCity = 'ALL';
  selectedStatus = 'ALL';

  // Modals
  readonly isAddRuleModalOpen = signal<boolean>(false);
  readonly isSimulatorModalOpen = signal<boolean>(false);

  newRule = {
    name: '',
    appliesTo: 'Category Based',
    categoryScope: 'Grocery, Daily Needs',
    commissionRate: 12.0,
    priority: 85,
    validPeriod: 'Always',
  };

  readonly metrics = signal<CommissionsOverviewMetrics>({
    platformCommissionPeriodPaise: 186840000,
    platformCommissionPeriodFormatted: '₹18.68 L',
    platformCommissionDelta: '▲ +13.4%',
    grossSalesPeriodPaise: 1245640000,
    grossSalesPeriodFormatted: '₹1.24 Cr',
    grossSalesDelta: '▲ +12.8%',
    defaultCommissionRate: '15.0%',
    defaultCommissionRateSub: 'Platform Rate',
    activeSubscriptionPlans: 12,
    activeSubscriptionPlansSub: 'Subscription',
    merchantsOnPlans: 2948,
    merchantsOnPlansDelta: '▲ +14.3%',
    planRenewals30Days: 1245,
    planRenewals30DaysSub: 'Next 30 days',
    collectionRate: '93.3%',
    collectionRateSub: 'Rate',
  });

  readonly categoriesDistribution = signal<CategoryTakeRate[]>([
    { category: 'Fruits & Vegetables', gmvPct: 18.7, commissionRate: '10.0%' },
    { category: 'Grocery & Daily Needs', gmvPct: 13.7, commissionRate: '12.0%' },
    { category: 'Pharmacy & Wellness', gmvPct: 12.9, commissionRate: '10.0%' },
    { category: 'Home & Living', gmvPct: 10.2, commissionRate: '15.0%' },
    { category: 'Apparel & Fashion', gmvPct: 8.1, commissionRate: '15.0%' },
  ]);

  readonly filteredRules = computed(() => {
    let list = this.rules();

    if (this.selectedCategory !== 'ALL') {
      list = list.filter(
        (r) =>
          r.categoryScope.toLowerCase().includes(this.selectedCategory.toLowerCase()) ||
          r.categoryScope === 'All Categories'
      );
    }

    if (this.selectedStatus !== 'ALL') {
      list = list.filter((r) => r.status.toLowerCase() === this.selectedStatus.toLowerCase());
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.appliesTo.toLowerCase().includes(q) ||
          r.categoryScope.toLowerCase().includes(q)
      );
    }

    return list;
  });

  ngOnInit(): void {
    this.loadCommissions();
  }

  loadCommissions(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.apiClient.get<any>(AdminEndpoints.COMMISSIONS).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        const data = res?.data;
        if (data?.items) {
          this.rules.set(data.items);
          if (data.items.length > 0 && !this.selectedRule()) {
            this.selectedRule.set(data.items[1] || data.items[0]);
          }
        }
        if (data?.metrics) {
          this.metrics.set(data.metrics);
        }
        if (data?.categoriesDistribution) {
          this.categoriesDistribution.set(data.categoriesDistribution);
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.message || 'Failed to sync commission configuration');
      },
    });
  }

  setSubTab(tab: 'RULES' | 'PLANS' | 'ASSIGNMENTS' | 'OVERRIDES'): void {
    this.activeSubTab.set(tab);
  }

  selectRule(rule: CommissionRuleItem): void {
    this.selectedRule.set(rule);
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
    const all = this.filteredRules();
    if (current.size === all.length) {
      this.selectedRows.set(new Set());
    } else {
      this.selectedRows.set(new Set(all.map((r) => r.id)));
    }
  }

  openAddRuleModal(): void {
    this.newRule = {
      name: '',
      appliesTo: 'Category Based',
      categoryScope: 'Grocery, Daily Needs',
      commissionRate: 12.0,
      priority: 85,
      validPeriod: 'Always',
    };
    this.isAddRuleModalOpen.set(true);
  }

  submitNewRule(): void {
    if (!this.newRule.name) return;

    this.apiClient.post(`${AdminEndpoints.COMMISSIONS}/rules`, this.newRule).subscribe({
      next: () => {
        this.isAddRuleModalOpen.set(false);
        this.loadCommissions();
      },
      error: () => {},
    });
  }
}
