import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';
import { AdminSessionService } from '../../../core/auth/session.service';
import { PageHeaderComponent } from '@nukkadnow/admin-ui';
import { ServiceableCity, CoverageLocality } from './serviceable-areas.page';

export interface AreaMappingMetrics {
  cityName: string;
  status: string;
  isLive: boolean;
  totalLocalities: number;
  serviceableAreas: number;
  nonServiceableAreas: number;
  cityAreaKm2: number;
  serviceableAreaKm2: number;
  coveragePercent: number;
}

@Component({
  selector: 'app-area-mapping-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageHeaderComponent],
  templateUrl: './area-mapping.page.html',
  styleUrls: ['./area-mapping.page.scss'],
})
export class AreaMappingPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);
  readonly sessionService = inject(AdminSessionService);
  readonly toastMessage = signal<string | null>(null);

  // State Signals
  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);

  readonly metrics = signal<AreaMappingMetrics>({
    cityName: '—',
    status: 'SERVICEABLE',
    isLive: false,
    totalLocalities: 0,
    serviceableAreas: 0,
    nonServiceableAreas: 0,
    cityAreaKm2: 0,
    serviceableAreaKm2: 0,
    coveragePercent: 0,
  });

  readonly selectedCity = signal<ServiceableCity | null>(null);
  readonly localities = signal<CoverageLocality[]>([]);
  readonly selectedLocality = signal<CoverageLocality | null>(null);

  // Map Layer Toggles
  readonly layerCityBoundary = signal<boolean>(true);
  readonly layerLocalityBoundaries = signal<boolean>(true);
  readonly layerServiceableAreas = signal<boolean>(true);
  readonly layerNonServiceableAreas = signal<boolean>(true);
  readonly layerMerchantLocations = signal<boolean>(false);
  readonly layerOrderHeatmap = signal<boolean>(false);
  readonly layerCoverageRadius = signal<boolean>(false);

  // Active Map Left Tab
  readonly activeMapControlTab = signal<'LAYERS' | 'TOOLS'>('LAYERS');

  // Selected Area Right Drawer Tab
  readonly activeAreaDetailTab = signal<'DETAILS' | 'COVERAGE' | 'STATS'>('DETAILS');

  // Bottom Table Filter Tabs
  readonly activeTableFilterTab = signal<'ALL_MAPPED' | 'SERVICEABLE' | 'NON_SERVICEABLE' | 'ALL'>('ALL_MAPPED');
  readonly searchQuery = signal<string>('');

  // Selection & Pagination
  readonly selectedLocalityIds = signal<Set<string>>(new Set());
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(5);

  // Modals
  readonly isAddLocalityModalOpen = signal<boolean>(false);
  readonly isDrawModeActive = signal<boolean>(false);
  readonly isGeoJsonImportOpen = signal<boolean>(false);

  // Add locality form
  newLocName = '';
  newLocPincode = '';
  newLocAreaKm2 = 4.5;

  // Filtered Localities for the Table
  readonly filteredLocalities = computed(() => {
    let list = this.localities();
    const q = this.searchQuery().toLowerCase().trim();
    if (q) {
      list = list.filter(l => l.name.toLowerCase().includes(q) || l.pincode.includes(q));
    }
    const tab = this.activeTableFilterTab();
    if (tab === 'SERVICEABLE') {
      list = list.filter(l => l.status === 'ACTIVE');
    } else if (tab === 'NON_SERVICEABLE') {
      list = list.filter(l => l.status !== 'ACTIVE');
    }
    return list;
  });

  readonly paginatedLocalities = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredLocalities().slice(start, start + this.pageSize());
  });

  readonly totalPages = computed(() => {
    return Math.max(1, Math.ceil(this.filteredLocalities().length / this.pageSize()));
  });

  ngOnInit(): void {
    this.fetchAreaMappingData();
  }

  fetchAreaMappingData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    const cityId = 'pune';

    this.apiClient.get<any>(AdminEndpoints.GEO_AREA_MAPPING(cityId)).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.data) {
          if (res.data.metrics) this.metrics.set(res.data.metrics);
          if (res.data.city) this.selectedCity.set(res.data.city);
          if (res.data.localities) {
            this.localities.set(res.data.localities);
            // Default selected locality is Baner
            const baner = res.data.localities.find((l: CoverageLocality) => l.name.toLowerCase() === 'baner') || res.data.localities[0];
            this.selectedLocality.set(baner);
          }
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.message || 'Failed to load area mapping geometries.');
      },
    });
  }

  selectLocality(loc: CoverageLocality): void {
    this.selectedLocality.set(loc);
  }

  toggleSelectAll(): void {
    const current = this.selectedLocalityIds();
    const paginated = this.paginatedLocalities();
    const allSelected = paginated.every(l => current.has(l.id));

    const next = new Set(current);
    if (allSelected) {
      paginated.forEach(l => next.delete(l.id));
    } else {
      paginated.forEach(l => next.add(l.id));
    }
    this.selectedLocalityIds.set(next);
  }

  toggleSelectLocality(id: string): void {
    const next = new Set(this.selectedLocalityIds());
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    this.selectedLocalityIds.set(next);
  }

  isLocalitySelected(id: string): boolean {
    return this.selectedLocalityIds().has(id);
  }

  isAllSelected(): boolean {
    const paginated = this.paginatedLocalities();
    return paginated.length > 0 && paginated.every(l => this.selectedLocalityIds().has(l.id));
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  submitNewLocality(): void {
    if (!this.newLocName || !this.newLocPincode) {
      this.showToast('Please fill in Locality Name and Pincode.');
      return;
    }

    const payload = {
      name: this.newLocName,
      cityId: 'pune',
      cityName: 'Pune City',
      pincode: this.newLocPincode,
      boundaryAreaKm2: this.newLocAreaKm2,
      serviceTypes: ['PICKUP', 'DELIVERY'],
      status: 'ACTIVE',
    };

    this.apiClient.post<CoverageLocality>(
      AdminEndpoints.GEO_SERVICEABLE_LOCALITIES,
      payload,
      { reasonCode: 'MAPPING_ZONE_CREATED', justification: `Mapped new zone ${this.newLocName} on Pune GIS canvas` }
    ).subscribe({
      next: (res) => {
        if (res.data) {
          this.localities.update(list => [res.data, ...list]);
          this.selectedLocality.set(res.data);
          this.isAddLocalityModalOpen.set(false);
          this.newLocName = '';
          this.newLocPincode = '';
        }
      },
      error: (err) => {
        this.showToast('Failed to create zone: ' + (err?.message || 'Server error'));
      }
    });
  }

  exportGeoJson(): void {
    const data = {
      type: 'FeatureCollection',
      cityName: this.metrics().cityName,
      features: this.localities().map(l => ({
        type: 'Feature',
        properties: {
          id: l.id,
          name: l.name,
          status: l.status,
          serviceTypes: l.serviceTypes,
          merchantsCount: l.merchantsCount,
          orders30d: l.orders30d,
          boundaryAreaKm2: l.boundaryAreaKm2,
        },
        geometry: {
          type: 'Point',
          coordinates: [l.lng || 73.8567, l.lat || 18.5204]
        }
      }))
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/geo+json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nukkadnow_mapping_${this.metrics().cityName.toLowerCase().replace(/\s+/g, '_')}.geojson`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  protected showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3500);
  }
}
