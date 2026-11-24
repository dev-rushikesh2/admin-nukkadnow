import { Component, inject, OnInit, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';
import { AdminSessionService } from '../../../core/auth/session.service';
import { PageHeaderComponent } from '@nukkadnow/admin-ui';

export interface RequestDocument {
  name: string;
  size: string;
  type: string;
  verified: boolean;
}

export interface RequestHistoryEntry {
  event: string;
  timestamp: string;
}

export interface MerchantRequestItem {
  id: string;
  merchantId: string;
  merchantName: string;
  ownerName: string;
  category: string;
  city: string;
  locality: string;
  requestType: string;
  requestTypeLabel: string;
  details: string;
  status: 'IN_PROGRESS' | 'INFO_REQUIRED' | 'RESOLVED' | 'REJECTED';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  raisedOn: string;
  raisedOnFormatted: string;
  documents: RequestDocument[];
  resolution?: string;
  remarks?: string;
  history: RequestHistoryEntry[];
}

export interface MerchantRequestsOverview {
  totalRequests: number;
  resolved: number;
  resolvedPct: string;
  inProgress: number;
  inProgressPct: string;
  infoRequired: number;
  infoRequiredPct: string;
  rejected: number;
  rejectedPct: string;
  avgResolutionTime: string;
}

@Component({
  selector: 'admin-merchant-requests-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageHeaderComponent],
  templateUrl: './merchant-requests.page.html',
  styleUrls: ['./merchant-requests.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MerchantRequestsPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly sessionService = inject(AdminSessionService);
  readonly Math = Math;

  // Loading & Error States
  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly isSubmitting = signal<boolean>(false);

  // Top KPI Metrics -- zero until API responds.
  readonly metrics = signal<MerchantRequestsOverview>({
    totalRequests: 0,
    resolved: 0,
    resolvedPct: '—',
    inProgress: 0,
    inProgressPct: '—',
    infoRequired: 0,
    infoRequiredPct: '—',
    rejected: 0,
    rejectedPct: '—',
    avgResolutionTime: '—',
  });

  readonly statusCounts = signal({
    all: 0,
    inProgress: 0,
    infoRequired: 0,
    resolved: 0,
    rejected: 0,
  });

  // Requests Data
  readonly requests = signal<MerchantRequestItem[]>([]);
  readonly selectedRequest = signal<MerchantRequestItem | null>(null);
  readonly toastMessage = signal<string | null>(null);

  // Filters
  readonly activeStatusTab = signal<string>('ALL');
  readonly searchQuery = signal<string>('');
  readonly selectedTypeFilter = signal<string>('ALL');
  readonly selectedCity = signal<string>('ALL');
  readonly selectedStatusFilter = signal<string>('ALL');

  // Multi-select & Pagination
  readonly selectedRequestIds = signal<Set<string>>(new Set());
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(10);

  // Right Panel Tab
  readonly activeDetailTab = signal<'OVERVIEW' | 'CONVERSATION' | 'HISTORY' | 'ATTACHMENTS'>('OVERVIEW');

  // Action Form Inputs
  selectedResolution = 'Approved & Updated';
  internalRemarksInput = '';

  // Modals
  readonly isCreateModalOpen = signal<boolean>(false);
  readonly isTypesModalOpen = signal<boolean>(false);
  readonly zoomedAttachment = signal<RequestDocument | null>(null);

  // New Request Form
  newMerchantName = 'Shree Ganesh Mart';
  newMerchantId = 'MER-001982';
  newRequestType = 'DOCUMENT_UPDATE';
  newPriority: 'HIGH' | 'MEDIUM' | 'LOW' = 'MEDIUM';
  newDetails = '';

  // Filtered List
  readonly filteredRequests = computed(() => {
    let list = this.requests();

    const q = this.searchQuery().toLowerCase().trim();
    if (q) {
      list = list.filter(r =>
        r.id.toLowerCase().includes(q) ||
        r.merchantName.toLowerCase().includes(q) ||
        r.merchantId.toLowerCase().includes(q) ||
        r.details.toLowerCase().includes(q) ||
        r.ownerName.toLowerCase().includes(q)
      );
    }

    const tab = this.activeStatusTab();
    if (tab !== 'ALL') {
      list = list.filter(r => r.status === tab);
    }

    const t = this.selectedTypeFilter();
    if (t !== 'ALL') {
      list = list.filter(r => r.requestType === t || r.requestTypeLabel.toLowerCase() === t.toLowerCase());
    }

    const c = this.selectedCity();
    if (c !== 'ALL') {
      list = list.filter(r => r.city.toLowerCase() === c.toLowerCase());
    }

    const s = this.selectedStatusFilter();
    if (s !== 'ALL') {
      list = list.filter(r => r.status === s);
    }

    return list;
  });

  // Paginated List
  readonly paginatedRequests = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredRequests().slice(start, start + this.pageSize());
  });

  readonly totalPages = computed(() => {
    return Math.max(1, Math.ceil(this.filteredRequests().length / this.pageSize()));
  });

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const merchantId = params['merchantId'];
      this.fetchOverview();
      this.fetchRequests(merchantId);
    });
  }

  fetchOverview(): void {
    this.apiClient.get<any>(AdminEndpoints.MERCHANT_REQUESTS_OVERVIEW).subscribe({
      next: (res) => {
        if (res.data?.metrics) this.metrics.set(res.data.metrics);
        if (res.data?.counts) this.statusCounts.set(res.data.counts);
      },
      error: () => {}
    });
  }

  fetchRequests(preselectMerchantId?: string): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    const params: any = {};
    if (this.selectedCity() !== 'ALL') params.city = this.selectedCity();
    if (this.searchQuery()) params.search = this.searchQuery();

    this.apiClient.get<any>(AdminEndpoints.MERCHANT_REQUESTS, params).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        const items = res.data?.items || (Array.isArray(res.data) ? res.data : []);
        this.requests.set(items);

        if (preselectMerchantId) {
          const match = items.find((i: MerchantRequestItem) => i.merchantId === preselectMerchantId);
          if (match) {
            this.selectedRequest.set(match);
            this.internalRemarksInput = match.remarks || '';
            return;
          }
        }

        if (!this.selectedRequest() && items.length > 0) {
          this.selectedRequest.set(items[0]);
          this.internalRemarksInput = items[0].remarks || '';
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.message || 'Failed to load merchant requests.');
      }
    });
  }

  setStatusTab(tab: string): void {
    this.activeStatusTab.set(tab);
    this.currentPage.set(1);
    const list = this.filteredRequests();
    if (list.length > 0) {
      this.selectRequest(list[0]);
    }
  }

  selectRequest(req: MerchantRequestItem): void {
    this.selectedRequest.set(req);
    this.internalRemarksInput = req.remarks || '';
    this.selectedResolution = req.resolution || 'Approved & Updated';
  }

  toggleSelectAll(): void {
    const current = this.selectedRequestIds();
    const paginated = this.paginatedRequests();
    const all = paginated.every(r => current.has(r.id));
    const next = new Set(current);
    if (all) {
      paginated.forEach(r => next.delete(r.id));
    } else {
      paginated.forEach(r => next.add(r.id));
    }
    this.selectedRequestIds.set(next);
  }

  toggleSelectRequest(id: string): void {
    const next = new Set(this.selectedRequestIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.selectedRequestIds.set(next);
  }

  isRequestSelected(id: string): boolean {
    return this.selectedRequestIds().has(id);
  }

  isAllSelected(): boolean {
    const paginated = this.paginatedRequests();
    return paginated.length > 0 && paginated.every(r => this.selectedRequestIds().has(r.id));
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  approveAndResolve(): void {
    const item = this.selectedRequest();
    if (!item) return;

    this.isSubmitting.set(true);
    this.apiClient.patch<any>(AdminEndpoints.MERCHANT_REQUEST_RESOLVE(item.id), {
      resolution: this.selectedResolution,
      remarks: this.internalRemarksInput
    }).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        const updated = res.data || { ...item, status: 'RESOLVED', resolution: this.selectedResolution, remarks: this.internalRemarksInput };
        this.requests.update(list => list.map(r => r.id === item.id ? updated : r));
        this.selectedRequest.set(updated);
        this.fetchOverview();
        this.showToast(`Request ${item.id} resolved successfully.`);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.showToast('Resolution failed: ' + (err?.message || 'Server error'));
      }
    });
  }

  rejectRequest(): void {
    const item = this.selectedRequest();
    if (!item) return;

    // In production: use a rejection-reason modal, not prompt()
    const reason = this.internalRemarksInput || 'Request cannot be processed due to compliance limits.';

    this.isSubmitting.set(true);
    this.apiClient.patch<any>(AdminEndpoints.MERCHANT_REQUEST_REJECT(item.id), {
      justification: reason
    }).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        const updated = res.data || { ...item, status: 'REJECTED', resolution: 'Rejected', remarks: reason };
        this.requests.update(list => list.map(r => r.id === item.id ? updated : r));
        this.selectedRequest.set(updated);
        this.fetchOverview();
        this.showToast(`Request ${item.id} rejected.`);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.showToast('Rejection failed: ' + (err?.message || 'Server error'));
      }
    });
  }

  requestMoreInfo(): void {
    const item = this.selectedRequest();
    if (!item) return;

    // In production: use an info-request modal, not prompt()
    const query = this.internalRemarksInput || 'Please provide updated municipal certificate.';

    this.isSubmitting.set(true);
    this.apiClient.patch<any>(AdminEndpoints.MERCHANT_REQUEST_INFO(item.id), {
      remarks: query
    }).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        const updated = res.data || { ...item, status: 'INFO_REQUIRED', remarks: query };
        this.requests.update(list => list.map(r => r.id === item.id ? updated : r));
        this.selectedRequest.set(updated);
        this.internalRemarksInput = query;
        this.fetchOverview();
        this.showToast(`Info request sent for ${item.id}.`);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.showToast('Action failed: ' + (err?.message || 'Server error'));
      }
    });
  }

  createRequest(): void {
    if (!this.newDetails) return;

    this.isSubmitting.set(true);
    const labelMap: Record<string, string> = {
      DOCUMENT_UPDATE: 'Document Update',
      COVERAGE_UPDATE: 'Coverage Update',
      PROFILE_UPDATE: 'Profile Update',
      RE_VERIFICATION: 'Re-verification',
      SERVICE_CHANGE: 'Service Change',
      PAYOUT_ISSUE: 'Payout Issue',
      COMMISSION_PLAN: 'Commission & Plan',
      BUSINESS_DETAIL_UPDATE: 'Business Detail Update',
      ACCOUNT_REACTIVATION: 'Account Reactivation',
      OTHER: 'Other',
    };

    this.apiClient.post<any>(AdminEndpoints.MERCHANT_REQUESTS, {
      merchantId: this.newMerchantId,
      merchantName: this.newMerchantName,
      requestType: this.newRequestType,
      requestTypeLabel: labelMap[this.newRequestType] || 'Other',
      priority: this.newPriority,
      details: this.newDetails,
      city: 'Pune',
      locality: 'Baner',
    }).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        this.isCreateModalOpen.set(false);
        this.newDetails = '';
        if (res.data) {
          this.requests.update(list => [res.data, ...list]);
          this.selectedRequest.set(res.data);
        }
        this.fetchOverview();
        this.showToast('New merchant request registered.');
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.showToast('Create failed: ' + (err?.message || 'Server error'));
      }
    });
  }

  copyRequestId(id: string): void {
    navigator.clipboard?.writeText(id);
    this.showToast(`Copied ${id} to clipboard.`);
  }

  exportCsv(): void {
    const data = this.filteredRequests();
    if (data.length === 0) return;

    const headers = ['Request ID', 'Merchant ID', 'Store Name', 'Request Type', 'Details', 'Status', 'Priority', 'Raised On'];
    const rows = data.map(r => [
      r.id,
      r.merchantId,
      `"${r.merchantName.replace(/"/g, '""')}"`,
      r.requestTypeLabel,
      `"${r.details.replace(/"/g, '""')}"`,
      r.status,
      r.priority,
      r.raisedOnFormatted
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `merchant-requests-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  protected showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3500);
  }
}
