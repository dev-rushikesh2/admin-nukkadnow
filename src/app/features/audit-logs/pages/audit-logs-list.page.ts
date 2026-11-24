import { Component, OnInit, signal, computed, inject, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PageHeaderComponent } from '@nukkadnow/admin-ui';
import { DataTableComponent, TableColumn } from '@nukkadnow/admin-data-table';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';

export interface AuditTrailRow {
  id: string;
  action: string;
  targetEntity: string;
  targetId: string;
  operatorId: string;
  operatorName: string;
  reasonCode: string;
  justification: string;
  correlationId?: string;
  timestamp: string;
  metadata?: Record<string, any>;
  previousHash?: string;
  recordHash?: string;
}

@Component({
  selector: 'admin-audit-logs-list-page',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, DataTableComponent],
  templateUrl: './audit-logs-list.page.html',
  styleUrls: ['./audit-logs-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuditLogsListPageComponent implements OnInit {
  private readonly api = inject(AdminApiClient);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly router = inject(Router);

  readonly rawLogs = signal<AuditTrailRow[]>([]);
  readonly loading = signal<boolean>(false);
  readonly hasError = signal<boolean>(false);
  readonly errorMessage = signal<string>('');

  // Filters
  readonly searchQuery = signal<string>('');
  readonly selectedCategoryTab = signal<'ALL' | 'MUTATING' | 'SECURITY' | 'HIGH_RISK'>('ALL');
  readonly selectedEntityFilter = signal<string>('ALL');
  readonly selectedTimeWindow = signal<string>('30D');

  // Selected Log for Slide-over Drawer
  readonly inspectingLog = signal<AuditTrailRow | null>(null);

  // Derived Metrics
  readonly totalCount = computed(() => this.rawLogs().length);
  readonly mutatingCount = computed(() => 
    this.rawLogs().filter(l => 
      l.action.includes('CREATE') || 
      l.action.includes('UPDATE') || 
      l.action.includes('SUSPEND') || 
      l.action.includes('APPROVE') || 
      l.action.includes('REJECT') || 
      l.action.includes('CANCEL')
    ).length
  );
  readonly securityCount = computed(() => 
    this.rawLogs().filter(l => 
      l.action.includes('AUTH') || 
      l.action.includes('MFA') || 
      l.action.includes('STEP_UP') || 
      l.action.includes('LOGIN')
    ).length
  );
  readonly highRiskCount = computed(() => 
    this.rawLogs().filter(l => 
      l.action.includes('PII') || 
      l.action.includes('SUSPEND') || 
      l.action.includes('FORCE_CANCEL') || 
      l.action.includes('FLAG')
    ).length
  );

  // Filtered Logs
  readonly filteredLogs = computed(() => {
    let list = this.rawLogs();
    const tab = this.selectedCategoryTab();
    const entity = this.selectedEntityFilter();
    const q = this.searchQuery().toLowerCase().trim();

    if (tab === 'MUTATING') {
      list = list.filter(l => 
        l.action.includes('CREATE') || 
        l.action.includes('UPDATE') || 
        l.action.includes('SUSPEND') || 
        l.action.includes('APPROVE') || 
        l.action.includes('REJECT') || 
        l.action.includes('CANCEL')
      );
    } else if (tab === 'SECURITY') {
      list = list.filter(l => 
        l.action.includes('AUTH') || 
        l.action.includes('MFA') || 
        l.action.includes('STEP_UP') || 
        l.action.includes('LOGIN')
      );
    } else if (tab === 'HIGH_RISK') {
      list = list.filter(l => 
        l.action.includes('PII') || 
        l.action.includes('SUSPEND') || 
        l.action.includes('FORCE_CANCEL') || 
        l.action.includes('FLAG')
      );
    }

    if (entity !== 'ALL') {
      list = list.filter(l => l.targetEntity?.toLowerCase() === entity.toLowerCase());
    }

    if (q) {
      list = list.filter(l => 
        l.id.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.operatorName.toLowerCase().includes(q) ||
        l.targetEntity?.toLowerCase().includes(q) ||
        l.targetId?.toLowerCase().includes(q) ||
        l.reasonCode?.toLowerCase().includes(q) ||
        l.justification?.toLowerCase().includes(q)
      );
    }

    return list;
  });

  readonly tableColumns: TableColumn<AuditTrailRow>[] = [
    { key: 'id', header: 'Event Ref', width: '130px', sortable: true },
    { key: 'timestamp', header: 'Timestamp', width: '160px', sortable: true },
    { key: 'action', header: 'Security Action', width: '220px', sortable: true },
    { key: 'targetEntity', header: 'Entity', width: '140px' },
    { key: 'targetId', header: 'Target ID', width: '140px', sortable: true },
    { key: 'operatorName', header: 'Actor / Operator', width: '180px' },
    { key: 'reasonCode', header: 'Audit Reason Code', width: '180px' },
    { key: 'justification', header: 'Context & Justification' },
  ];

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    this.loading.set(true);
    this.hasError.set(false);
    this.errorMessage.set('');

    this.api.getPaginated<AuditTrailRow>(AdminEndpoints.AUDIT_LOGS, {
      search: this.searchQuery() || undefined,
    }).subscribe({
      next: (res) => {
        const items = res.data?.items || [];
        this.rawLogs.set(items);
        this.loading.set(false);
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.loading.set(false);
        this.hasError.set(true);
        this.errorMessage.set(err?.message || 'Failed to retrieve immutable audit ledger.');
        this.cdr.markForCheck();
      },
    });
  }

  setCategoryTab(tab: 'ALL' | 'MUTATING' | 'SECURITY' | 'HIGH_RISK'): void {
    this.selectedCategoryTab.set(tab);
  }

  setEntityFilter(entity: string): void {
    this.selectedEntityFilter.set(entity);
  }

  setTimeWindow(window: string): void {
    this.selectedTimeWindow.set(window);
  }

  inspectRow(row: AuditTrailRow): void {
    this.inspectingLog.set(row);
  }

  closeDrawer(): void {
    this.inspectingLog.set(null);
  }

  navigateToDetails(id: string): void {
    this.router.navigate(['/audit-logs', id]);
  }

  getInitials(name: string): string {
    if (!name) return 'OP';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  getActionBadgeClass(action: string): string {
    if (action.includes('SUSPEND') || action.includes('REJECT') || action.includes('CANCEL')) {
      return 'badge-danger';
    }
    if (action.includes('APPROVE') || action.includes('ACTIVATE') || action.includes('VERIFIED')) {
      return 'badge-success';
    }
    if (action.includes('PII') || action.includes('STEP_UP')) {
      return 'badge-warning';
    }
    return 'badge-info';
  }

  exportRecords(): void {
    const logs = this.filteredLogs();
    if (!logs.length) return;

    const headers = ['EventID', 'Timestamp', 'Action', 'TargetEntity', 'TargetID', 'OperatorName', 'OperatorID', 'ReasonCode', 'Justification'];
    const rows = logs.map(l => [
      l.id,
      l.timestamp,
      l.action,
      l.targetEntity,
      l.targetId,
      `"${l.operatorName.replace(/"/g, '""')}"`,
      l.operatorId,
      l.reasonCode,
      `"${l.justification.replace(/"/g, '""')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `nukkadnow-audit-ledger-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
