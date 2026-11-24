import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';
import { AdminSessionService } from '../../../core/auth/session.service';
import { PageHeaderComponent } from '@nukkadnow/admin-ui';

export interface ServiceableMetrics {
  serviceableCities: number;
  serviceableLocalities: number;
  totalLocalities: number;
  merchantsCovered: number;
  merchantsTrend: string;
  ordersLast30Days: number;
  ordersTrend: string;
  customersInCoverage: number;
  customersTrend: string;
}

export interface ServiceableCity {
  id: string;
  name: string;
  state: string;
  district: string;
  status: string;
  isLive: boolean;
  localitiesCount: number;
  totalLocalities: number;
  merchantsCount: number;
  orders30d: number;
  customersCount: number;
  coveragePercent: number;
  pickupEnabled: number;
  deliveryEnabled: number;
  notServiceable: number;
  launchDate: string;
  cityOperationsManager: string;
  cityAreaKm2: number;
  serviceableAreaKm2: number;
}

export interface CoverageLocality {
  id: string;
  name: string;
  cityId: string;
  cityName: string;
  status: string;
  serviceTypes: string[];
  merchantsCount: number;
  orders30d: number;
  customersCount: number;
  boundaryAreaKm2: number;
  lastUpdated: string;
  pincode: string;
  lat?: number;
  lng?: number;
}

@Component({
  selector: 'app-serviceable-areas-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageHeaderComponent],
  templateUrl: './serviceable-areas.page.html',
  styleUrls: ['./serviceable-areas.page.scss'],
})
export class ServiceableAreasPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);
  readonly sessionService = inject(AdminSessionService);

  // State Signals
  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly toastMessage = signal<string | null>(null);

  readonly metrics = signal<ServiceableMetrics>({
    serviceableCities: 0,
    serviceableLocalities: 0,
    totalLocalities: 0,
    merchantsCovered: 0,
    merchantsTrend: '',
    ordersLast30Days: 0,
    ordersTrend: '',
    customersInCoverage: 0,
    customersTrend: '',
  });

  readonly cities = signal<ServiceableCity[]>([]);
  readonly selectedCity = signal<ServiceableCity | null>(null);
  readonly localities = signal<CoverageLocality[]>([]);

  // Filter & Search Signals
  readonly citySearchQuery = signal<string>('');
  readonly localitySearchQuery = signal<string>('');
  readonly statusFilter = signal<string>('ALL');
  readonly serviceTypeFilter = signal<string>('ALL');
  readonly activeSubTab = signal<'LOCALITY' | 'MAP' | 'RULES' | 'MERCHANTS' | 'PERFORMANCE'>('LOCALITY');

  // Table selection & pagination
  readonly selectedLocalityIds = signal<Set<string>>(new Set());
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(10);

  // Modals
  readonly isAddLocalityModalOpen = signal<boolean>(false);
  readonly isRulesModalOpen = signal<boolean>(false);
  readonly isBulkModalOpen = signal<boolean>(false);
  readonly isMapExpanded = signal<boolean>(false);

  // Form State for Add Locality
  newLocalityName = '';
  newLocalityPincode = '';
  newLocalityRadius = 5;
  newLocalityPickup = true;
  newLocalityDelivery = true;

  // Filtered Cities list based on search
  readonly filteredCities = computed(() => {
    const q = this.citySearchQuery().toLowerCase().trim();
    if (!q) return this.cities();
    return this.cities().filter(c => c.name.toLowerCase().includes(q) || c.district.toLowerCase().includes(q));
  });

  // Filtered Localities list based on search, status, and service type
  readonly filteredLocalities = computed(() => {
    let list = this.localities();
    const q = this.localitySearchQuery().toLowerCase().trim();
    if (q) {
      list = list.filter(l => l.name.toLowerCase().includes(q) || l.pincode.includes(q));
    }
    const st = this.statusFilter();
    if (st !== 'ALL') {
      list = list.filter(l => l.status.toUpperCase() === st);
    }
    const sv = this.serviceTypeFilter();
    if (sv !== 'ALL') {
      list = list.filter(l => l.serviceTypes.includes(sv));
    }
    return list;
  });

  // Paginated Localities
  readonly paginatedLocalities = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredLocalities().slice(start, start + this.pageSize());
  });

  readonly totalPages = computed(() => {
    return Math.max(1, Math.ceil(this.filteredLocalities().length / this.pageSize()));
  });

  ngOnInit(): void {
    this.fetchServiceableAreasData();
  }

  fetchServiceableAreasData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    const cityId = this.selectedCity()?.id || 'pune';

    this.apiClient.get<any>(AdminEndpoints.GEO_SERVICEABLE_AREAS, { cityId }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.data) {
          if (res.data.metrics) this.metrics.set(res.data.metrics);
          if (res.data.cities) {
            this.cities.set(res.data.cities);
            if (!this.selectedCity() && res.data.cities.length > 0) {
              const pune = res.data.cities.find((c: ServiceableCity) => c.id === 'pune') || res.data.cities[0];
              this.selectedCity.set(pune);
            }
          }
          if (res.data.localities) {
            this.localities.set(res.data.localities);
          }
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.message || 'Failed to load serviceable areas data from server.');
      },
    });
  }

  selectCity(city: ServiceableCity): void {
    this.selectedCity.set(city);
    this.currentPage.set(1);
    this.selectedLocalityIds.set(new Set());
    this.fetchServiceableAreasData();
  }

  toggleCityLiveStatus(city: ServiceableCity, event: Event): void {
    event.stopPropagation();
    const newStatus = !city.isLive;
    this.apiClient.patch<ServiceableCity>(
      AdminEndpoints.GEO_SERVICEABLE_CITY_STATUS(city.id),
      { isLive: newStatus },
      { reasonCode: 'MUNICIPAL_STATUS_TOGGLE', justification: `Toggled live status for ${city.name} to ${newStatus}` }
    ).subscribe({
      next: (res) => {
        if (res.data) {
          this.cities.update(list => list.map(c => c.id === city.id ? { ...c, isLive: newStatus, status: newStatus ? 'SERVICEABLE' : 'PLANNED' } : c));
          if (this.selectedCity()?.id === city.id) {
            this.selectedCity.update(c => c ? { ...c, isLive: newStatus, status: newStatus ? 'SERVICEABLE' : 'PLANNED' } : null);
          }
        }
      },
      error: (err) => {
        this.showToast('Failed to update city status: ' + (err?.message || 'Server error'));
      }
    });
  }

  toggleLocalityServiceType(loc: CoverageLocality, type: 'PICKUP' | 'DELIVERY', event: Event): void {
    event.stopPropagation();
    let newTypes = [...loc.serviceTypes];
    if (newTypes.includes(type)) {
      newTypes = newTypes.filter(t => t !== type);
    } else {
      newTypes.push(type);
    }

    this.apiClient.patch<CoverageLocality>(
      AdminEndpoints.GEO_SERVICEABLE_LOCALITY_STATUS(loc.id),
      { serviceTypes: newTypes },
      { reasonCode: 'SERVICE_TYPE_TOGGLE', justification: `Updated service types for ${loc.name}` }
    ).subscribe({
      next: (res) => {
        if (res.data) {
          this.localities.update(list => list.map(l => l.id === loc.id ? { ...l, serviceTypes: newTypes } : l));
        }
      },
      error: (err) => {
        this.showToast('Failed to update locality service types: ' + (err?.message || 'Server error'));
      }
    });
  }

  toggleLocalityStatus(loc: CoverageLocality): void {
    const newStatus = loc.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    this.apiClient.patch<CoverageLocality>(
      AdminEndpoints.GEO_SERVICEABLE_LOCALITY_STATUS(loc.id),
      { status: newStatus },
      { reasonCode: 'LOCALITY_STATUS_TOGGLE', justification: `Changed status for ${loc.name} to ${newStatus}` }
    ).subscribe({
      next: (res) => {
        if (res.data) {
          this.localities.update(list => list.map(l => l.id === loc.id ? { ...l, status: newStatus } : l));
        }
      },
      error: (err) => {
        this.showToast('Failed to update locality status: ' + (err?.message || 'Server error'));
      }
    });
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
    if (!this.newLocalityName || !this.newLocalityPincode) {
      this.showToast('Please fill in Locality Name and Pincode.');
      return;
    }

    const city = this.selectedCity();
    const serviceTypes: string[] = [];
    if (this.newLocalityPickup) serviceTypes.push('PICKUP');
    if (this.newLocalityDelivery) serviceTypes.push('DELIVERY');

    const payload = {
      name: this.newLocalityName,
      cityId: city?.id || 'pune',
      cityName: city?.name || 'Pune City',
      pincode: this.newLocalityPincode,
      boundaryAreaKm2: this.newLocalityRadius,
      serviceTypes,
      status: 'ACTIVE',
    };

    this.apiClient.post<CoverageLocality>(
      AdminEndpoints.GEO_SERVICEABLE_LOCALITIES,
      payload,
      { reasonCode: 'SERVICEABLE_AREA_PROVISIONED', justification: `Added ${this.newLocalityName} to ${city?.name}` }
    ).subscribe({
      next: (res) => {
        if (res.data) {
          this.localities.update(list => [res.data, ...list]);
          this.isAddLocalityModalOpen.set(false);
          this.newLocalityName = '';
          this.newLocalityPincode = '';
        }
      },
      error: (err) => {
        this.showToast('Failed to add locality: ' + (err?.message || 'Server error'));
      }
    });
  }

  applyBulkUpdate(action: 'ENABLE_BOTH' | 'DISABLE_ALL' | 'SET_ACTIVE'): void {
    const ids = Array.from(this.selectedLocalityIds());
    if (ids.length === 0) {
      this.showToast('Please select at least one locality first.');
      return;
    }

    ids.forEach(id => {
      let updatePayload: any = {};
      if (action === 'ENABLE_BOTH') updatePayload = { serviceTypes: ['PICKUP', 'DELIVERY'] };
      if (action === 'DISABLE_ALL') updatePayload = { serviceTypes: [] };
      if (action === 'SET_ACTIVE') updatePayload = { status: 'ACTIVE' };

      this.apiClient.patch<CoverageLocality>(
        AdminEndpoints.GEO_SERVICEABLE_LOCALITY_STATUS(id),
        updatePayload,
        { reasonCode: 'BULK_COVERAGE_UPDATE', justification: `Bulk updated ${ids.length} localities` }
      ).subscribe();
    });

    this.localities.update(list => list.map(l => {
      if (!ids.includes(l.id)) return l;
      if (action === 'ENABLE_BOTH') return { ...l, serviceTypes: ['PICKUP', 'DELIVERY'] };
      if (action === 'DISABLE_ALL') return { ...l, serviceTypes: [] };
      if (action === 'SET_ACTIVE') return { ...l, status: 'ACTIVE' };
      return l;
    }));

    this.isBulkModalOpen.set(false);
    this.selectedLocalityIds.set(new Set());
  }

  protected showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3500);
  }
}
