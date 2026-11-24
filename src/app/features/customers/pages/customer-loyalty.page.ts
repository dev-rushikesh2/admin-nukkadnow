import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminApiClient } from '@nukkadnow/admin-api-client';
import { AdminEndpoints } from '@nukkadnow/admin-api-client';

interface LoyaltyProgram {
  index: number;
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  type: string;
  members: number;
  earningRule: string;
  redemption: string;
  status: string;
  validFrom: string;
  validTill: string;
  minRedemption: string;
  maxRedemption: string;
  description: string;
}

interface EarningRule {
  id: string;
  icon: string;
  title: string;
  description: string;
  status: string;
}

interface RewardCatalogItem {
  id: string;
  icon: string;
  name: string;
  points: number;
  discountValue: string;
  type: string;
}

interface CustomerTier {
  tier: string;
  icon: string;
  range: string;
  perk: string;
  highlight: boolean;
}

interface RewardRedemption {
  index: number;
  id: string;
  customerId: string;
  customerName: string;
  initials: string;
  orderId: string;
  rewardRedeemed: string;
  pointsUsed: number;
  discountValue: string;
  orderValue: string;
  dateTime: string;
  status: string;
}

@Component({
  selector: 'app-customer-loyalty-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './customer-loyalty.page.html',
  styleUrls: ['./customer-loyalty.page.scss'],
})
export class CustomerLoyaltyPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);
  readonly alert = (msg: string) => alert(msg);

  // Loading & Error states
  readonly loading = signal<boolean>(true);
  readonly error = signal<string | null>(null);

  // Overview metrics
  readonly overview = signal<any>({
    metrics: {
      loyaltyMembers: 118420,
      loyaltyMembersDelta: '+14.2%',
      pointsIssued: 1560,
      pointsIssuedDelta: '+28.6%',
      rewardsRedeemed: 1240,
      rewardsRedeemedDelta: '+22.8%',
      rewardValueFormatted: '₹4,86,320',
      repeatPurchaseRatePct: 82.4,
      repeatPurchaseRateDelta: '+6.8 pp',
      loyaltyRoi: '5.8x',
    },
    counts: {
      programs: 4,
      rewards: 12,
      activeRules: 5,
    },
  });

  // Navigation tab
  readonly activeTab = signal<'PROGRAMS' | 'REWARDS' | 'RULES' | 'REDEMPTION' | 'CAMPAIGNS' | 'LEDGER' | 'EXPIRY' | 'REPORTS'>('PROGRAMS');

  // Programs filter & state
  readonly activeProgramsOnly = signal<boolean>(false);
  readonly searchQuery = signal<string>('');
  readonly programs = signal<LoyaltyProgram[]>([]);
  readonly selectedProgramId = signal<string>('prog-1');
  readonly selectedProgram = computed(() => {
    return this.programs().find((p) => p.id === this.selectedProgramId()) || this.programs()[0] || null;
  });

  // Detail inspection sub-tab
  readonly activeDetailTab = signal<'OVERVIEW' | 'RULES' | 'REWARDS' | 'MEMBERS' | 'SETTINGS'>('OVERVIEW');

  // Middle cards data
  readonly earningRules = signal<EarningRule[]>([]);
  readonly rewardCatalog = signal<RewardCatalogItem[]>([]);
  readonly customerTiers = signal<CustomerTier[]>([]);

  // Redemptions table data
  readonly redemptions = signal<RewardRedemption[]>([]);

  // Modals
  readonly showCreateModal = signal<boolean>(false);
  readonly showSettingsModal = signal<boolean>(false);
  readonly showRedeemModal = signal<boolean>(false);
  readonly showTierModal = signal<boolean>(false);

  // Forms
  newProgram = {
    name: '',
    subtitle: '',
    type: 'Standard',
    earningRule: '₹1 = 1 Point',
    redemption: '100 Points = ₹10',
    minRedemption: '100 Points',
    maxRedemption: '5,000 Points / Order',
    validTill: 'No Expiry',
    description: '',
  };

  settingsForm = {
    pointsExpiryDays: 365,
    burnRate: 10,
    earnRate: 1,
    minPointsToRedeem: 100,
    maxPointsPerOrder: 5000,
    autoEnrollOnVerification: true,
  };

  redeemForm = {
    customerId: 'CUS-0012456',
    customerName: 'Rohit Sharma',
    rewardName: '₹25 Off',
    points: 200,
    orderValue: '₹1,240',
  };

  ngOnInit(): void {
    this.loadOverview();
    this.loadPrograms();
    this.loadMiddleSections();
    this.loadRedemptions();
  }

  loadOverview(): void {
    this.apiClient.get<any>(AdminEndpoints.CUSTOMERS_LOYALTY_OVERVIEW).subscribe({
      next: (res) => {
        if (res?.data) {
          this.overview.set(res.data);
        }
      },
      error: (err) => console.error('Failed to load loyalty overview', err),
    });
  }

  loadPrograms(): void {
    this.loading.set(true);
    const params: any = {};
    if (this.activeProgramsOnly()) params.activeOnly = 'true';
    if (this.searchQuery().trim()) params.query = this.searchQuery().trim();

    this.apiClient.get<any>(AdminEndpoints.CUSTOMERS_LOYALTY_PROGRAMS, { params }).subscribe({
      next: (res) => {
        this.loading.set(false);
        const items = res?.data || [];
        this.programs.set(items);
        if (items.length > 0 && !this.programs().some((p) => p.id === this.selectedProgramId())) {
          this.selectedProgramId.set(items[0].id);
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.message || 'Failed to load loyalty programs.');
      },
    });
  }

  loadMiddleSections(): void {
    this.apiClient.get<any>(AdminEndpoints.CUSTOMERS_LOYALTY_RULES).subscribe({
      next: (res) => this.earningRules.set(res?.data || []),
    });
    this.apiClient.get<any>(AdminEndpoints.CUSTOMERS_LOYALTY_CATALOG).subscribe({
      next: (res) => this.rewardCatalog.set(res?.data || []),
    });
    this.apiClient.get<any>(AdminEndpoints.CUSTOMERS_LOYALTY_TIERS).subscribe({
      next: (res) => this.customerTiers.set(res?.data || []),
    });
  }

  loadRedemptions(): void {
    this.apiClient.get<any>(AdminEndpoints.CUSTOMERS_LOYALTY_REDEMPTIONS).subscribe({
      next: (res) => this.redemptions.set(res?.data || []),
    });
  }

  selectProgram(p: LoyaltyProgram): void {
    this.selectedProgramId.set(p.id);
  }

  toggleActiveFilter(): void {
    this.activeProgramsOnly.update((v) => !v);
    this.loadPrograms();
  }

  toggleProgramStatus(prog: LoyaltyProgram): void {
    prog.status = prog.status === 'Active' ? 'Inactive' : 'Active';
    alert(`Program "${prog.name}" status changed to ${prog.status}.`);
  }

  submitCreateProgram(): void {
    if (!this.newProgram.name) {
      alert('Please enter program name.');
      return;
    }

    const created: LoyaltyProgram = {
      index: this.programs().length + 1,
      id: `prog-${Date.now()}`,
      name: this.newProgram.name,
      subtitle: this.newProgram.subtitle || 'Special customer loyalty program',
      icon: '🎁',
      type: this.newProgram.type,
      members: 0,
      earningRule: this.newProgram.earningRule,
      redemption: this.newProgram.redemption,
      status: 'Active',
      validFrom: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      validTill: this.newProgram.validTill,
      minRedemption: this.newProgram.minRedemption,
      maxRedemption: this.newProgram.maxRedemption,
      description: this.newProgram.description || 'Custom loyalty program for targeted members.',
    };

    this.programs.update((curr) => [...curr, created]);
    this.selectedProgramId.set(created.id);
    this.showCreateModal.set(false);
    alert(`Loyalty program "${created.name}" created successfully!`);
  }

  submitSettings(): void {
    alert('Loyalty point parameters & expiration rules updated successfully.');
    this.showSettingsModal.set(false);
  }

  submitRedeem(): void {
    const item: RewardRedemption = {
      index: this.redemptions().length + 1,
      id: `red-${Date.now()}`,
      customerId: this.redeemForm.customerId,
      customerName: this.redeemForm.customerName,
      initials: this.redeemForm.customerName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase(),
      orderId: `ORD-${Math.floor(880000 + Math.random() * 20000)}`,
      rewardRedeemed: this.redeemForm.rewardName,
      pointsUsed: Number(this.redeemForm.points),
      discountValue: this.redeemForm.rewardName,
      orderValue: this.redeemForm.orderValue,
      dateTime: 'Just now',
      status: 'Applied',
    };

    this.redemptions.update((curr) => [item, ...curr]);
    this.showRedeemModal.set(false);
    alert(`Voucher "${item.rewardRedeemed}" redeemed successfully for ${item.customerName}!`);
  }

  openRedeemModal(reward: RewardCatalogItem): void {
    this.redeemForm.rewardName = reward.name;
    this.redeemForm.points = reward.points;
    this.showRedeemModal.set(true);
  }

  exportCsv(): void {
    const list = this.programs();
    if (list.length === 0) return;

    const headers = ['Program Name', 'Type', 'Members', 'Earning Rule', 'Redemption', 'Status', 'Valid Till'];
    const rows = list.map((p) => [
      `"${p.name}"`,
      p.type,
      p.members,
      `"${p.earningRule}"`,
      `"${p.redemption}"`,
      p.status,
      `"${p.validTill}"`,
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nukkadnow_loyalty_programs_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
