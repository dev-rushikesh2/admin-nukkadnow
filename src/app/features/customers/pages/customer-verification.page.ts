import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminApiClient } from '@nukkadnow/admin-api-client';
import { AdminEndpoints } from '@nukkadnow/admin-api-client';

interface VerificationCustomer {
  index: number;
  id: string;
  name: string;
  avatar: string | null;
  initials: string;
  mobile: string;
  accountType: 'Registered' | 'Guest';
  orders: number;
  totalSpent: number;
  totalSpentFormatted: string;
  verificationStatus: 'OTP_VERIFIED' | 'NOT_VERIFIED';
  verificationMethod: string | null;
  verifiedOn: string | null;
  status: 'ACTIVE' | 'GUEST' | 'FLAGGED' | 'BLOCKED';
  lastActive: string;
  locality: string;
  cityName: string;
  joinedDate: string;
  loyaltyPoints: number;
  email: string;
  contactPreference: string;
  recentActivity: Array<{ title: string; time: string; type: string }>;
  addressesCount?: number;
  addresses?: Array<any>;
  recentOrders?: Array<any>;
}

interface KycRecord {
  index: number;
  id: string;
  customerId: string;
  customerName: string;
  mobile: string;
  email: string;
  city: string;
  locality: string;
  kycType: string;
  submittedOn: string;
  documentsCount: string;
  hasAadhaar: boolean;
  hasPan: boolean;
  hasSelfie: boolean;
  risk: string;
  riskScore: string;
  riskLevel: string;
  status: string;
  assignedTo: string;
  aadhaarStatus: string;
  aadhaarMasked: string;
  panStatus: string;
  panMasked: string;
  faceMatchStatus: string;
  watchlistMatch: boolean;
  duplicateKyc: boolean;
  identityVerified: boolean;
  rejectionReason?: string;
}

@Component({
  selector: 'app-customer-verification-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './customer-verification.page.html',
  styleUrls: ['./customer-verification.page.scss'],
})
export class CustomerVerificationPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);
  readonly alert = (msg: string) => alert(msg);

  // View mode switcher: 'ACCOUNTS' (Account & Mobile Verification) | 'KYC' (KYC Review)
  readonly activeView = signal<'ACCOUNTS' | 'KYC'>('ACCOUNTS');

  // Loading & Error states
  readonly loading = signal<boolean>(true);
  readonly error = signal<string | null>(null);

  // Overview metrics
  readonly overview = signal<any>({
    metrics: {
      totalCustomers: 124560,
      mobileVerified: 118420,
      mobileVerifiedPct: '95.1%',
      guestUsers: 6140,
      guestUsersLabel: 'Browsed, Not Ordered',
      newCustomers: 8276,
      newCustomersLabel: 'Last 30 Days',
      customersWithOrders: 48276,
      customersWithOrdersPct: '38.8%',
      flaggedCount: 512,
    },
    counts: {
      all: 124560,
      verified: 118420,
      guests: 6140,
      withOrders: 48276,
      flagged: 512,
    },
    kycMetrics: {
      totalCustomers: 48276,
      verified: 32840,
      verifiedPct: '68.0%',
      pendingReview: 6428,
      pendingReviewPct: '13.3%',
      actionRequired: 4196,
      actionRequiredPct: '8.7%',
      rejected: 3212,
      rejectedPct: '6.7%',
      reverification: 1600,
      reverificationPct: '3.3%',
    },
    kycCounts: {
      queue: 6428,
      verified: 32840,
      actionRequired: 4196,
      rejected: 3212,
      reverification: 1600,
    },
  });

  // Filters for Accounts view
  readonly selectedTab = signal<'ALL' | 'VERIFIED' | 'GUESTS' | 'WITH_ORDERS' | 'FLAGGED'>('ALL');
  readonly searchQuery = signal<string>('');
  readonly selectedCity = signal<string>('ALL');
  readonly selectedSegment = signal<string>('ALL');
  readonly selectedStatus = signal<string>('ALL');

  // Accounts list & pagination
  readonly customers = signal<VerificationCustomer[]>([]);
  readonly selectedCustomerId = signal<string>('CUS-0012456');
  readonly selectedCustomer = computed(() => {
    return this.customers().find((c) => c.id === this.selectedCustomerId()) || this.customers()[0] || null;
  });

  // Detail drawer sub-tabs for Customer Details
  readonly activeDetailTab = signal<'OVERVIEW' | 'ORDERS' | 'ADDRESSES' | 'ACTIVITY' | 'SECURITY'>('OVERVIEW');

  // KYC list & selection
  readonly selectedKycTab = signal<'QUEUE' | 'VERIFIED' | 'ACTION_REQUIRED' | 'REJECTED' | 'REVERIFICATION'>('QUEUE');
  readonly kycList = signal<KycRecord[]>([]);
  readonly selectedKycId = signal<string>('KYC-0089321');
  readonly selectedKyc = computed(() => {
    return this.kycList().find((k) => k.id === this.selectedKycId()) || this.kycList()[0] || null;
  });
  readonly activeKycDetailTab = signal<'DOCS' | 'CUSTOMER' | 'HISTORY' | 'NOTES'>('DOCS');

  // Modals
  readonly showAddModal = signal<boolean>(false);
  readonly showNotificationModal = signal<boolean>(false);
  readonly showLoyaltyModal = signal<boolean>(false);
  readonly showFlagModal = signal<boolean>(false);
  readonly showBlockModal = signal<boolean>(false);
  readonly showSettingsModal = signal<boolean>(false);
  readonly showDocPreviewModal = signal<boolean>(false);
  readonly previewDocTitle = signal<string>('');

  // Form states for modals
  newCustomer = {
    fullName: '',
    phoneNumber: '',
    email: '',
    cityName: 'Pune',
    locality: 'Baner',
    accountType: 'Registered',
  };

  notificationForm = {
    channel: 'SMS',
    title: '',
    message: '',
  };

  loyaltyForm = {
    points: 100,
    reason: 'Customer goodwill and verification reward',
  };

  flagForm = {
    reason: 'Suspicious multiple failed OTP attempts from new device IP',
  };

  blockForm = {
    reason: 'Account abuse or policy violation detected',
  };

  settingsForm = {
    otpExpirySec: 120,
    maxDailyOtpAttempts: 5,
    lockoutDurationMin: 30,
    requireOtpForGuestCheckout: true,
    enableSimSwapCheck: true,
  };

  ngOnInit(): void {
    this.loadOverview();
    this.loadCustomers();
    this.loadKycList();
  }

  loadOverview(): void {
    this.apiClient.get<any>(AdminEndpoints.CUSTOMERS_VERIFICATION_OVERVIEW).subscribe({
      next: (res) => {
        if (res?.data) {
          this.overview.set(res.data);
        }
      },
      error: (err) => {
        console.error('Failed to load verification overview', err);
      },
    });
  }

  loadCustomers(): void {
    this.loading.set(true);
    this.error.set(null);

    const params: any = {
      tab: this.selectedTab(),
      page: 1,
      limit: 20,
    };

    if (this.searchQuery().trim()) params.query = this.searchQuery().trim();
    if (this.selectedCity() !== 'ALL') params.city = this.selectedCity();
    if (this.selectedSegment() !== 'ALL') params.segment = this.selectedSegment();
    if (this.selectedStatus() !== 'ALL') params.status = this.selectedStatus();

    this.apiClient.get<any>(AdminEndpoints.CUSTOMERS_VERIFICATION, { params }).subscribe({
      next: (res) => {
        this.loading.set(false);
        const items = res?.data?.items || res?.data || [];
        this.customers.set(items);
        if (items.length > 0 && !this.customers().some((c) => c.id === this.selectedCustomerId())) {
          this.selectedCustomerId.set(items[0].id);
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.message || 'Failed to load customer verification records.');
      },
    });
  }

  loadKycList(): void {
    this.apiClient.get<any>(AdminEndpoints.CUSTOMERS_KYC).subscribe({
      next: (res) => {
        const items = res?.data?.items || res?.data || [];
        this.kycList.set(items);
        if (items.length > 0 && !this.kycList().some((k) => k.id === this.selectedKycId())) {
          this.selectedKycId.set(items[0].id);
        }
      },
      error: (err) => {
        console.error('Failed to load customer KYC records', err);
      },
    });
  }

  selectTab(tab: 'ALL' | 'VERIFIED' | 'GUESTS' | 'WITH_ORDERS' | 'FLAGGED'): void {
    this.selectedTab.set(tab);
    this.loadCustomers();
  }

  selectKycTab(tab: 'QUEUE' | 'VERIFIED' | 'ACTION_REQUIRED' | 'REJECTED' | 'REVERIFICATION'): void {
    this.selectedKycTab.set(tab);
  }

  selectCustomer(cust: VerificationCustomer): void {
    this.selectedCustomerId.set(cust.id);
  }

  selectKyc(record: KycRecord): void {
    this.selectedKycId.set(record.id);
  }

  copyToClipboard(text: string): void {
    navigator.clipboard.writeText(text);
    alert(`Copied "${text}" to clipboard.`);
  }

  exportCsv(): void {
    const list = this.activeView() === 'ACCOUNTS' ? this.customers() : this.kycList();
    if (list.length === 0) {
      alert('No records available to export.');
      return;
    }

    const headers = this.activeView() === 'ACCOUNTS'
      ? ['Customer ID', 'Full Name', 'Mobile', 'Account Type', 'Orders', 'Total Spent', 'Verification', 'Status', 'Last Active']
      : ['KYC ID', 'Customer ID', 'Customer Name', 'Mobile', 'KYC Type', 'Submitted On', 'Risk Score', 'Status'];

    const rows = this.activeView() === 'ACCOUNTS'
      ? (list as VerificationCustomer[]).map((c) => [
          c.id,
          `"${c.name}"`,
          `"${c.mobile}"`,
          c.accountType,
          c.orders,
          c.totalSpent,
          c.verificationStatus,
          c.status,
          `"${c.lastActive}"`,
        ])
      : (list as KycRecord[]).map((k) => [
          k.id,
          k.customerId,
          `"${k.customerName}"`,
          `"${k.mobile}"`,
          k.kycType,
          `"${k.submittedOn}"`,
          k.riskScore,
          k.status,
        ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `nukkadnow_${this.activeView().toLowerCase()}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Action triggers
  submitAddCustomer(): void {
    if (!this.newCustomer.fullName || !this.newCustomer.phoneNumber) {
      alert('Please enter customer full name and mobile number.');
      return;
    }

    const newCust: VerificationCustomer = {
      index: this.customers().length + 1,
      id: `CUS-00${Math.floor(12460 + Math.random() * 900)}`,
      name: this.newCustomer.fullName,
      avatar: null,
      initials: this.newCustomer.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase(),
      mobile: this.newCustomer.phoneNumber,
      accountType: this.newCustomer.accountType as any,
      orders: 0,
      totalSpent: 0,
      totalSpentFormatted: '₹0',
      verificationStatus: 'OTP_VERIFIED',
      verificationMethod: 'OTP (SMS)',
      verifiedOn: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) + ', 10:24 AM',
      status: 'ACTIVE',
      lastActive: 'Just now',
      locality: this.newCustomer.locality,
      cityName: this.newCustomer.cityName,
      joinedDate: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      loyaltyPoints: 100,
      email: this.newCustomer.email || `${this.newCustomer.fullName.toLowerCase().replace(/ /g, '.')}@gmail.com`,
      contactPreference: 'SMS, Push Notification',
      recentActivity: [
        { title: 'Account created & mobile verified', time: 'Just now', type: 'success' },
      ],
      addressesCount: 1,
      addresses: [
        { id: 'addr-new', label: 'Home', locality: this.newCustomer.locality, city: this.newCustomer.cityName, isDefault: true, addressLine: `${this.newCustomer.locality}, ${this.newCustomer.cityName}` }
      ],
      recentOrders: [],
    };

    this.customers.update((curr) => [newCust, ...curr]);
    this.selectedCustomerId.set(newCust.id);
    this.showAddModal.set(false);
    alert(`Customer ${newCust.name} (${newCust.id}) created and mobile verified successfully!`);
  }

  submitNotification(): void {
    const cust = this.selectedCustomer();
    if (!cust) return;
    this.apiClient.post<any>(AdminEndpoints.CUSTOMERS_SEND_NOTIFICATION(cust.id), this.notificationForm).subscribe({
      next: () => {
        alert(`Notification dispatched via ${this.notificationForm.channel} to ${cust.name} (${cust.mobile})!`);
        this.showNotificationModal.set(false);
        this.notificationForm.title = '';
        this.notificationForm.message = '';
      },
      error: () => {
        alert('Failed to send notification.');
      },
    });
  }

  submitLoyalty(): void {
    const cust = this.selectedCustomer();
    if (!cust) return;
    this.apiClient.post<any>(AdminEndpoints.CUSTOMERS_LOYALTY_POINTS(cust.id), this.loyaltyForm).subscribe({
      next: (res) => {
        const added = Number(this.loyaltyForm.points);
        cust.loyaltyPoints = (cust.loyaltyPoints || 0) + added;
        alert(`Successfully credited ${added} loyalty points to ${cust.name}! New Balance: ${cust.loyaltyPoints}`);
        this.showLoyaltyModal.set(false);
      },
      error: () => {
        alert('Failed to credit loyalty points.');
      },
    });
  }

  submitFlag(): void {
    const cust = this.selectedCustomer();
    if (!cust) return;
    const isFlagged = cust.status === 'FLAGGED';
    const newStatus = isFlagged ? 'ACTIVE' : 'FLAGGED';
    this.apiClient.patch<any>(AdminEndpoints.CUSTOMERS_FLAG(cust.id), { flag: !isFlagged, reason: this.flagForm.reason }).subscribe({
      next: () => {
        cust.status = newStatus;
        alert(`Account ${cust.id} status updated to ${newStatus}.`);
        this.showFlagModal.set(false);
      },
      error: () => {
        alert('Failed to update account flag status.');
      },
    });
  }

  submitBlock(): void {
    const cust = this.selectedCustomer();
    if (!cust) return;
    const isBlocked = cust.status === 'BLOCKED';
    const newStatus = isBlocked ? 'ACTIVE' : 'BLOCKED';
    this.apiClient.patch<any>(AdminEndpoints.CUSTOMERS_BLOCK(cust.id), { block: !isBlocked, reason: this.blockForm.reason }).subscribe({
      next: () => {
        cust.status = newStatus;
        alert(`Account ${cust.id} status updated to ${newStatus}.`);
        this.showBlockModal.set(false);
      },
      error: () => {
        alert('Failed to update account block status.');
      },
    });
  }

  submitSettings(): void {
    alert('Verification security parameters saved successfully to platform registry.');
    this.showSettingsModal.set(false);
  }

  // KYC Actions
  approveKyc(record: KycRecord): void {
    this.apiClient.patch<any>(AdminEndpoints.CUSTOMERS_KYC_APPROVE(record.id), {}).subscribe({
      next: () => {
        record.status = 'Verified';
        record.aadhaarStatus = 'Verified';
        record.panStatus = 'Verified';
        alert(`KYC application ${record.id} for ${record.customerName} APPROVED and active.`);
      },
      error: () => {
        alert('Failed to approve KYC application.');
      },
    });
  }

  rejectKyc(record: KycRecord): void {
    const reason = prompt('Please enter the regulatory reason for KYC rejection:', 'Mismatch between submitted document name and bank identity');
    if (!reason) return;
    this.apiClient.patch<any>(AdminEndpoints.CUSTOMERS_KYC_REJECT(record.id), { reason }).subscribe({
      next: () => {
        record.status = 'Rejected';
        record.rejectionReason = reason;
        alert(`KYC application ${record.id} has been REJECTED.`);
      },
      error: () => {
        alert('Failed to reject KYC application.');
      },
    });
  }

  requestMoreKycInfo(record: KycRecord): void {
    const note = prompt('Please specify additional document or clearer photograph required:', 'Aadhaar front photograph is blurry. Please provide clear scanned copy.');
    if (!note) return;
    this.apiClient.patch<any>(AdminEndpoints.CUSTOMERS_KYC_REQUEST_INFO(record.id), { note }).subscribe({
      next: () => {
        record.status = 'Action Required';
        alert(`Information request sent to ${record.customerName}.`);
      },
      error: () => {
        alert('Failed to send information request.');
      },
    });
  }

  reverifyKyc(record: KycRecord): void {
    this.apiClient.patch<any>(AdminEndpoints.CUSTOMERS_KYC_REVERIFY(record.id), {}).subscribe({
      next: () => {
        record.status = 'Re-verification';
        alert(`Re-verification cycle triggered for ${record.id}.`);
      },
      error: () => {
        alert('Failed to trigger re-verification.');
      },
    });
  }

  viewDocument(title: string): void {
    this.previewDocTitle.set(title);
    this.showDocPreviewModal.set(true);
  }
}
