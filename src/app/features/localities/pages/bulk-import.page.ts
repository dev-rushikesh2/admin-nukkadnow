import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';
import { AdminSessionService } from '../../../core/auth/session.service';
import { PageHeaderComponent } from '@nukkadnow/admin-ui';

export interface ImportMetrics {
  totalLocations: number;
  successfullyImported: number;
  updated: number;
  failedRejected: number;
  importBatches: number;
  lastImportDate: string;
}

export interface PreviewRow {
  index: number;
  state: string;
  district: string;
  city: string;
  locality: string;
  pincode: string;
  serviceable: boolean;
  pickup: boolean;
  delivery: boolean;
  status: string;
}

export interface ImportBatch {
  id: string;
  filename: string;
  fileSizeFormatted: string;
  totalRecords: number;
  validRecords: number;
  warningRecords: number;
  errorRecords: number;
  status: string;
  uploadedBy: string;
  importType: string;
  targetCity: string;
  timestamp: string;
}

@Component({
  selector: 'app-bulk-import-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageHeaderComponent],
  templateUrl: './bulk-import.page.html',
  styleUrls: ['./bulk-import.page.scss'],
})
export class BulkImportPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);
  readonly sessionService = inject(AdminSessionService);
  readonly toastMessage = signal<string | null>(null);

  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly isImporting = signal<boolean>(false);
  readonly importSuccessMessage = signal<string | null>(null);

  readonly metrics = signal<ImportMetrics>({
    totalLocations: 0,
    successfullyImported: 0,
    updated: 0,
    failedRejected: 0,
    importBatches: 0,
    lastImportDate: '—',
  });

  // Current Active Wizard Step (1: Upload, 2: Map Columns, 3: Validate, 4: Import)
  readonly activeStep = signal<number>(1);

  // Selected File State
  readonly selectedFilename = signal<string>('');
  readonly selectedFileSize = signal<string>('');
  readonly isFileSelected = signal<boolean>(false);

  // Import Configurations
  importType = 'LOCATIONS';
  parentScope = 'Maharashtra';
  updateMode: 'CREATE_UPDATE' | 'CREATE_ONLY' | 'UPDATE_ONLY' = 'CREATE_UPDATE';
  markAsServiceable = true;
  enablePickup = true;
  enableDelivery = true;

  // Validation Preview Results
  readonly validRecordsCount = signal<number>(5248);
  readonly warningRecordsCount = signal<number>(100);
  readonly errorRecordsCount = signal<number>(72);
  readonly previewRows = signal<PreviewRow[]>([]);

  // Batch History Modal
  readonly isHistoryModalOpen = signal<boolean>(false);
  readonly batchHistory = signal<ImportBatch[]>([]);

  // Table selection & pagination
  readonly selectedRowIndices = signal<Set<number>>(new Set());
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(5);

  ngOnInit(): void {
    this.fetchImportOverview();
  }

  fetchImportOverview(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.apiClient.get<any>(AdminEndpoints.GEO_IMPORT_BATCHES).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.data) {
          if (res.data.metrics) this.metrics.set(res.data.metrics);
          if (res.data.batches) this.batchHistory.set(res.data.batches);
        }
        this.loadDefaultPreview();
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.message || 'Failed to load import telemetry.');
        this.loadDefaultPreview();
      },
    });
  }

  loadDefaultPreview(): void {
    this.apiClient.post<any>(AdminEndpoints.GEO_IMPORT_PREVIEW, {
      filename: this.selectedFilename(),
      importType: this.importType,
      targetCity: 'Pune City'
    }).subscribe({
      next: (res) => {
        if (res.data?.previewRows) {
          this.previewRows.set(res.data.previewRows);
        }
      }
    });
  }

  onFileDropped(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer && event.dataTransfer.files.length > 0) {
      const file = event.dataTransfer.files[0];
      this.handleFileChosen(file.name, `${(file.size / (1024 * 1024)).toFixed(1)} MB`);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      this.handleFileChosen(file.name, `${(file.size / (1024 * 1024)).toFixed(1)} MB`);
    }
  }

  private handleFileChosen(name: string, size: string): void {
    this.selectedFilename.set(name);
    this.selectedFileSize.set(`${size} • Pending validation`);
    this.isFileSelected.set(true);
    this.activeStep.set(3); // Advance to preview
    this.loadDefaultPreview();
  }

  clearSelectedFile(): void {
    this.selectedFilename.set('');
    this.selectedFileSize.set('');
    this.isFileSelected.set(false);
    this.previewRows.set([]);
    this.activeStep.set(1);
  }

  commitImportNow(): void {
    this.isImporting.set(true);
    this.importSuccessMessage.set(null);

    const payload = {
      filename: this.selectedFilename(),
      importType: this.importType,
      targetCity: 'Pune City',
      totalRecords: 5420,
      validRecords: this.validRecordsCount(),
      warningRecords: this.warningRecordsCount(),
      errorRecords: this.errorRecordsCount(),
      updateMode: this.updateMode,
    };

    this.apiClient.post<any>(
      AdminEndpoints.GEO_IMPORT_COMMIT,
      payload,
      { reasonCode: 'BULK_LOCATION_IMPORT', justification: `Committed verified batch ${this.selectedFilename()}` }
    ).subscribe({
      next: (res) => {
        this.isImporting.set(false);
        this.activeStep.set(4);
        this.importSuccessMessage.set(`Successfully committed ${payload.validRecords} verified location records to production database!`);
        if (res.data?.batch) {
          this.batchHistory.update(list => [res.data.batch, ...list]);
        }
      },
      error: (err) => {
        this.isImporting.set(false);
        this.showToast('Import commit failed: ' + (err?.message || 'Server error'));
      }
    });
  }

  downloadTemplate(format: 'excel' | 'csv' | 'geojson'): void {
    let content = '';
    let filename = '';
    let mime = 'text/plain';

    if (format === 'csv') {
      content = 'State,District,City,Locality,Pincode,Serviceable,Pickup,Delivery\nMaharashtra,Pune,Pune,Baner,411045,YES,YES,YES\nMaharashtra,Pune,Pune,Wakad,411057,YES,YES,YES\n';
      filename = 'nukkadnow_locations_template.csv';
      mime = 'text/csv';
    } else if (format === 'geojson') {
      content = JSON.stringify({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { name: 'Sample Zone', pincode: '411001', deliveryRadiusKm: 5 },
            geometry: { type: 'Polygon', coordinates: [[[73.85, 18.52], [73.86, 18.52], [73.86, 18.53], [73.85, 18.53], [73.85, 18.52]]] }
          }
        ]
      }, null, 2);
      filename = 'nukkadnow_boundary_template.geojson';
      mime = 'application/geo+json';
    } else {
      content = 'State,District,City,Locality,Pincode,Serviceable,Pickup,Delivery\nMaharashtra,Pune,Pune,Sample Area,411001,YES,YES,YES\n';
      filename = 'nukkadnow_locations_template.xlsx';
      mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    }

    const blob = new Blob([content], { type: mime });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  toggleSelectAll(): void {
    const current = this.selectedRowIndices();
    const rows = this.previewRows();
    const all = rows.length > 0 && rows.every(r => current.has(r.index));
    const next = new Set(current);
    if (all) {
      rows.forEach(r => next.delete(r.index));
    } else {
      rows.forEach(r => next.add(r.index));
    }
    this.selectedRowIndices.set(next);
  }

  toggleSelectRow(idx: number): void {
    const next = new Set(this.selectedRowIndices());
    if (next.has(idx)) next.delete(idx);
    else next.add(idx);
    this.selectedRowIndices.set(next);
  }

  isRowSelected(idx: number): boolean {
    return this.selectedRowIndices().has(idx);
  }

  isAllSelected(): boolean {
    const rows = this.previewRows();
    return rows.length > 0 && rows.every(r => this.selectedRowIndices().has(r.index));
  }

  protected showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3500);
  }
}
