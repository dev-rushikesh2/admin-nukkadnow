import { Component, inject, OnInit, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';
import { AdminSessionService } from '../../../core/auth/session.service';
import { PageHeaderComponent } from '@nukkadnow/admin-ui';
import {
  resolveMerchantDocumentUrl,
  hasRealDocumentFile,
  isPdfDocument,
} from '../utils/document-preview.util';

export interface VerificationChecklistItem {
  id: string;
  title: string;
  verified: boolean;
}

export interface VerificationDocument {
  id: string;
  type: string;
  title: string;
  status: 'VERIFIED' | 'PENDING' | 'REJECTED';
  verified: boolean;
  previewUrl: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: string;
  docNumber?: string;
  notes?: string;
}

export interface MerchantVerificationItem {
  id: string;
  merchantId: string;
  businessName: string;
  legalEntityName: string;
  ownerName: string;
  phone: string;
  email: string;
  category: string;
  businessType: string;
  city: string;
  cityCode: string;
  locality: string;
  address: string;
  pincode: string;
  submittedAt: string;
  submittedAtFormatted: string;
  slaExpiresAt: string;
  status: 'PENDING_REVIEW' | 'IN_PROGRESS' | 'INFO_REQUESTED' | 'REJECTED' | 'VERIFIED' | 'SUBMITTED';
  mode: string;
  since?: string;
  gstin?: string;
  fssai?: string;
  coverageStatus: string;
  serviceTypes: string[];
  checklist: VerificationChecklistItem[];
  documents: VerificationDocument[];
  internalRemarks?: string;
  rejectionReason?: string;
  bankPennyDrop?: {
    accountNumberMasked: string;
    ifscCode: string;
    bankName: string;
    beneficiaryNameMatch: string;
    registeredBusinessName: string;
    isMatch: boolean;
    verifiedAt: string;
  };
}

export interface VerificationMetrics {
  pendingVerification: number;
  inProgress: number;
  verifiedActive: number;
  verifiedActivePct: string;
  rejected: number;
  rejectedPct: string;
  infoRequested: number;
  avgVerificationTime: string;
}

@Component({
  selector: 'admin-merchant-verification-list-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageHeaderComponent],
  templateUrl: './merchant-verification-list.page.html',
  styleUrls: ['./merchant-verification-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MerchantVerificationListPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly sanitizer = inject(DomSanitizer);
  readonly sessionService = inject(AdminSessionService);
  readonly Math = Math;

  // Loading & Error States
  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly isActionSubmitting = signal<boolean>(false);

  // Top KPI Metrics -- zero until API responds.
  readonly metrics = signal<VerificationMetrics>({
    pendingVerification: 0,
    inProgress: 0,
    verifiedActive: 0,
    verifiedActivePct: '—',
    rejected: 0,
    rejectedPct: '—',
    infoRequested: 0,
    avgVerificationTime: '—',
  });

  readonly statusCounts = signal({
    pending: 0,
    inProgress: 0,
    infoRequested: 0,
    rejected: 0,
  });

  // Verification Queue
  readonly queue = signal<MerchantVerificationItem[]>([]);
  readonly selectedItem = signal<MerchantVerificationItem | null>(null);
  readonly toastMessage = signal<string | null>(null);

  // Queue Filters
  readonly activeQueueTab = signal<'PENDING' | 'IN_PROGRESS' | 'INFO_REQUESTED' | 'REJECTED'>('PENDING');
  readonly searchQuery = signal<string>('');
  readonly selectedCity = signal<string>('ALL');

  // Inspection Workspace Tab
  readonly activeWorkspaceTab = signal<'VERIFICATION' | 'BUSINESS' | 'DOCUMENTS' | 'COVERAGE' | 'ACTIVITY'>('VERIFICATION');

  // Pagination
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(6);

  // Remarks
  remarksInput = '';

  // Modals
  readonly isRejectModalOpen = signal<boolean>(false);
  readonly isRulesModalOpen = signal<boolean>(false);
  readonly zoomedDocument = signal<VerificationDocument | null>(null);
  readonly failedDocIds = signal<Record<string, boolean>>({});
  rejectReasonCode = 'DOCUMENT_DEFICIENCY';
  rejectJustification = '';

  // Filtered Queue
  readonly filteredQueue = computed(() => {
    let list = this.queue();

    const q = this.searchQuery().toLowerCase().trim();
    if (q) {
      list = list.filter(item =>
        (item.businessName || '').toLowerCase().includes(q) ||
        (item.id || '').toLowerCase().includes(q) ||
        (item.phone || '').includes(q) ||
        (item.locality || '').toLowerCase().includes(q) ||
        (item.ownerName || '').toLowerCase().includes(q)
      );
    }

    const tab = this.activeQueueTab();
    if (tab === 'PENDING') {
      list = list.filter(item => item.status === 'PENDING_REVIEW' || item.status === 'SUBMITTED');
    } else if (tab === 'IN_PROGRESS') {
      list = list.filter(item => item.status === 'IN_PROGRESS');
    } else if (tab === 'INFO_REQUESTED') {
      list = list.filter(item => item.status === 'INFO_REQUESTED');
    } else if (tab === 'REJECTED') {
      list = list.filter(item => item.status === 'REJECTED');
    }

    const city = this.selectedCity();
    if (city !== 'ALL') {
      list = list.filter(item => (item.city || '').toLowerCase() === city.toLowerCase());
    }

    return list;
  });

  // Paginated Queue
  readonly paginatedQueue = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredQueue().slice(start, start + this.pageSize());
  });

  readonly totalPages = computed(() => {
    return Math.max(1, Math.ceil(this.filteredQueue().length / this.pageSize()));
  });

  readonly checklistProgress = computed(() => {
    const item = this.selectedItem();
    if (!item?.checklist || item.checklist.length === 0) return { completed: 0, total: 6, pct: 0 };
    const completed = item.checklist.filter(c => c.verified).length;
    const total = item.checklist.length;
    const pct = Math.round((completed / total) * 100);
    return { completed, total, pct };
  });

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['merchantId'] || params['appId']) {
        const targetId = params['appId'] || params['merchantId'];
        this.fetchQueue(targetId);
      } else {
        this.fetchQueue();
      }
    });
    this.fetchOverviewMetrics();
  }

  fetchOverviewMetrics(): void {
    this.apiClient.get<any>(AdminEndpoints.MERCHANT_VERIFICATION_OVERVIEW).subscribe({
      next: (res) => {
        if (res.data?.metrics) this.metrics.set(res.data.metrics);
        if (res.data?.counts) this.statusCounts.set(res.data.counts);
      },
      error: () => {}
    });
  }

  fetchQueue(preselectId?: string): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    const params: any = {};
    if (this.selectedCity() !== 'ALL') params.city = this.selectedCity();
    if (this.searchQuery()) params.search = this.searchQuery();

    this.apiClient.get<any>(AdminEndpoints.MERCHANT_VERIFICATION, params).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        const rawItems = res.data?.items || (Array.isArray(res.data) ? res.data : []);
        const items = rawItems.map((r: any) => this.normalizeItem(r));
        this.queue.set(items);

        if (preselectId) {
          const match = items.find((i: MerchantVerificationItem) => i.id === preselectId || i.merchantId === preselectId);
          if (match) {
            this.selectedItem.set(match);
            return;
          }
        }

        if (!this.selectedItem() && items.length > 0) {
          this.selectedItem.set(items[0]);
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.message || 'Failed to load merchant verification queue.');
      }
    });
  }

  private normalizeItem(r: any): MerchantVerificationItem {
    return {
      id: r.id || 'APP-000000',
      merchantId: r.merchantId || r.id,
      businessName: r.businessName || 'Unnamed Store',
      legalEntityName: r.legalEntityName || r.businessName || 'Enterprise',
      ownerName: r.ownerName || 'Owner',
      phone: r.phone || '+91 98000 00000',
      email: r.email || 'info@nukkadnow.in',
      category: r.category || 'Retail',
      businessType: r.businessType || 'Proprietorship',
      city: r.city || 'Pune',
      cityCode: r.cityCode || 'IN-MH-PUN',
      locality: r.locality || 'Baner',
      address: r.address || `${r.locality || 'Baner'}, ${r.city || 'Pune'}`,
      pincode: r.pincode || '411045',
      submittedAt: r.submittedAt || new Date().toISOString(),
      submittedAtFormatted: r.submittedAtFormatted || '15 Nov 2026, 10:24 AM',
      slaExpiresAt: r.slaExpiresAt || new Date().toISOString(),
      status: r.status || 'PENDING_REVIEW',
      mode: r.mode || 'RETAIL',
      since: r.since || '12 Jan 2026',
      gstin: r.gstin || '27ABCDE1234F1Z5',
      fssai: r.fssai || '21523000000000',
      coverageStatus: r.coverageStatus || 'Within Coverage',
      serviceTypes: r.serviceTypes || ['Pickup', 'Delivery'],
      checklist: Array.isArray(r.checklist) && r.checklist.length > 0 ? r.checklist : [
        { id: 'chk-1', title: 'Business Details Verified', verified: true },
        { id: 'chk-2', title: 'Owner Identity Verified', verified: true },
        { id: 'chk-3', title: 'Business Address Verified', verified: false },
        { id: 'chk-4', title: 'Business Documents Verified', verified: true },
        { id: 'chk-5', title: 'Serviceability & Coverage', verified: false },
        { id: 'chk-6', title: 'Final Review & Approval', verified: false },
      ],
      documents: Array.isArray(r.documents) && r.documents.length > 0 ? r.documents : [
        { id: 'doc-1', type: 'PAN_CARD', title: 'PAN Card', status: 'VERIFIED', verified: true, previewUrl: '/assets/mock/pan-card.png', docNumber: 'ABCDE1234F' },
        { id: 'doc-2', type: 'AADHAAR_CARD', title: 'Aadhaar Card', status: 'VERIFIED', verified: true, previewUrl: '/assets/mock/aadhaar.png', docNumber: 'XXXX-XXXX-9821' },
        { id: 'doc-3', type: 'SHOP_PHOTO', title: 'Shop Photo', status: 'VERIFIED', verified: true, previewUrl: '/assets/mock/storefront.png', docNumber: 'GPS-Verified' },
        { id: 'doc-4', type: 'SHOP_INTERIOR', title: 'Shop Interior', status: 'VERIFIED', verified: true, previewUrl: '/assets/mock/interior.png', docNumber: 'INSP-001' },
        { id: 'doc-5', type: 'BUSINESS_PROOF', title: 'Business Proof', status: 'PENDING', verified: false, previewUrl: '/assets/mock/rent-agreement.png', docNumber: 'BP-2026' },
        { id: 'doc-6', type: 'GST_CERTIFICATE', title: 'GST Certificate', status: 'PENDING', verified: false, previewUrl: '/assets/mock/gst-cert.png', docNumber: '27ABCDE1234F1Z5' },
      ],
      internalRemarks: r.internalRemarks || '',
      rejectionReason: r.rejectionReason,
      bankPennyDrop: r.bankPennyDrop || {
        accountNumberMasked: '*******4482',
        ifscCode: 'HDFC0001234',
        bankName: 'HDFC Bank',
        beneficiaryNameMatch: r.ownerName?.toUpperCase() || 'OWNER',
        registeredBusinessName: r.businessName || 'Business',
        isMatch: true,
        verifiedAt: new Date().toISOString()
      }
    };
  }

  setQueueTab(tab: 'PENDING' | 'IN_PROGRESS' | 'INFO_REQUESTED' | 'REJECTED'): void {
    this.activeQueueTab.set(tab);
    this.currentPage.set(1);
    const list = this.filteredQueue();
    if (list.length > 0) {
      this.selectedItem.set(list[0]);
    }
  }

  selectItem(item: MerchantVerificationItem): void {
    this.selectedItem.set(item);
    this.remarksInput = item.internalRemarks || '';
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  navigateApplicant(direction: 'PREV' | 'NEXT'): void {
    const list = this.filteredQueue();
    if (list.length === 0) return;
    const current = this.selectedItem();
    const idx = current ? list.findIndex(i => i.id === current.id) : 0;
    if (direction === 'PREV' && idx > 0) {
      this.selectedItem.set(list[idx - 1]);
    } else if (direction === 'NEXT' && idx < list.length - 1) {
      this.selectedItem.set(list[idx + 1]);
    }
  }

  toggleChecklist(chk: VerificationChecklistItem): void {
    const item = this.selectedItem();
    if (!item) return;

    const newVerified = !chk.verified;
    this.apiClient.patch<any>(AdminEndpoints.MERCHANT_VERIFICATION_CHECKLIST(item.id), {
      checklistId: chk.id,
      verified: newVerified
    }).subscribe({
      next: () => {
        this.queue.update(list => list.map(q => {
          if (q.id === item.id) {
            const updatedChk = q.checklist.map(c => c.id === chk.id ? { ...c, verified: newVerified } : c);
            return { ...q, checklist: updatedChk };
          }
          return q;
        }));
        this.selectedItem.update(cur => {
          if (!cur) return null;
          return {
            ...cur,
            checklist: cur.checklist.map(c => c.id === chk.id ? { ...c, verified: newVerified } : c)
          };
        });
      },
      error: (err) => {
        this.showToast('Checklist update failed: ' + (err?.message || 'Server error'));
      }
    });
  }

  approveAndActivate(): void {
    const item = this.selectedItem();
    if (!item) return;

    this.isActionSubmitting.set(true);
    this.apiClient.patch<any>(AdminEndpoints.MERCHANT_VERIFICATION_APPROVE(item.id), {
      notes: this.remarksInput || 'Approved & Verified by Admin'
    }).subscribe({
      next: () => {
        this.isActionSubmitting.set(false);
        this.queue.update(list => list.map(q => q.id === item.id ? { ...q, status: 'VERIFIED' } : q));
        this.selectedItem.update(cur => cur ? { ...cur, status: 'VERIFIED' } : null);
        this.fetchOverviewMetrics();
        this.showToast(`Merchant "${item.businessName}" approved and activated.`);
      },
      error: (err) => {
        this.isActionSubmitting.set(false);
        this.showToast('Approval failed: ' + (err?.message || 'Server error'));
      }
    });
  }

  openRejectModal(): void {
    this.rejectReasonCode = 'DOCUMENT_DEFICIENCY';
    this.rejectJustification = '';
    this.isRejectModalOpen.set(true);
  }

  submitRejection(): void {
    const item = this.selectedItem();
    if (!item) return;

    this.isActionSubmitting.set(true);
    this.apiClient.patch<any>(AdminEndpoints.MERCHANT_VERIFICATION_REJECT(item.id), {
      reasonCode: this.rejectReasonCode,
      justification: this.rejectJustification || 'Application rejected due to compliance deficiency.'
    }).subscribe({
      next: () => {
        this.isActionSubmitting.set(false);
        this.isRejectModalOpen.set(false);
        this.queue.update(list => list.map(q => q.id === item.id ? { ...q, status: 'REJECTED' } : q));
        this.selectedItem.update(cur => cur ? { ...cur, status: 'REJECTED' } : null);
        this.fetchOverviewMetrics();
        this.showToast(`Merchant "${item.businessName}" application rejected.`);
      },
      error: (err) => {
        this.isActionSubmitting.set(false);
        this.showToast('Rejection failed: ' + (err?.message || 'Server error'));
      }
    });
  }

  requestMoreInfo(): void {
    const item = this.selectedItem();
    if (!item) return;

    // In production: use an info-request modal, not prompt()
    const remarks = this.remarksInput || 'Please upload a clearer copy of your FSSAI license.';

    this.isActionSubmitting.set(true);
    this.apiClient.patch<any>(AdminEndpoints.MERCHANT_VERIFICATION_REQUEST_INFO(item.id), {
      remarks
    }).subscribe({
      next: () => {
        this.isActionSubmitting.set(false);
        this.queue.update(list => list.map(q => q.id === item.id ? { ...q, status: 'INFO_REQUESTED', internalRemarks: remarks } : q));
        this.selectedItem.update(cur => cur ? { ...cur, status: 'INFO_REQUESTED', internalRemarks: remarks } : null);
        this.remarksInput = remarks;
        this.fetchOverviewMetrics();
        this.showToast(`Info request sent to ${item.businessName}.`);
      },
      error: (err) => {
        this.isActionSubmitting.set(false);
        this.showToast('Action failed: ' + (err?.message || 'Server error'));
      }
    });
  }

  saveRemarks(): void {
    const item = this.selectedItem();
    if (!item || !this.remarksInput) return;
    this.apiClient.patch<any>(AdminEndpoints.MERCHANT_VERIFICATION_REQUEST_INFO(item.id), {
      remarks: this.remarksInput
    }).subscribe({
      next: () => {
        this.queue.update(list => list.map(q => q.id === item.id ? { ...q, internalRemarks: this.remarksInput } : q));
        this.showToast('Verification remarks saved.');
      }
    });
  }

  zoomDocument(doc: VerificationDocument): void {
    this.zoomedDocument.set(doc);
  }

  closeZoomModal(): void {
    this.zoomedDocument.set(null);
  }

  hasRealPreview(doc?: VerificationDocument | null): boolean {
    if (!doc) return false;
    if (doc.id && this.failedDocIds()[doc.id]) return false;
    return hasRealDocumentFile(doc);
  }

  resolveDocUrl(doc?: VerificationDocument | null): string {
    return resolveMerchantDocumentUrl(doc);
  }

  isPdfDoc(doc?: VerificationDocument | null): boolean {
    return isPdfDocument(doc);
  }

  getSafePdfUrl(doc?: VerificationDocument | null): SafeResourceUrl | null {
    const url = resolveMerchantDocumentUrl(doc);
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  }

  markDocPreviewFailed(doc?: VerificationDocument | null): void {
    if (!doc?.id) return;
    this.failedDocIds.update(map => ({ ...map, [doc.id]: true }));
  }

  exportQueue(): void {
    const data = this.filteredQueue();
    if (data.length === 0) return;

    const headers = ['Application ID', 'Store Name', 'Owner', 'Phone', 'Category', 'City', 'Locality', 'Status', 'Submitted At'];
    const rows = data.map(m => [
      m.id,
      `"${m.businessName.replace(/"/g, '""')}"`,
      `"${m.ownerName.replace(/"/g, '""')}"`,
      m.phone,
      m.category,
      m.city,
      m.locality,
      m.status,
      m.submittedAtFormatted
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `merchant-verification-queue-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  protected showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3500);
  }
}
