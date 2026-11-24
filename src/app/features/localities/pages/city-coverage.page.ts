import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';
import { AdminSessionService } from '../../../core/auth/session.service';
import { PageHeaderComponent } from '@nukkadnow/admin-ui';
import { ServiceableCity, CoverageLocality } from './serviceable-areas.page';

export interface CityCoverageSummaryMetrics {
  totalCities: number;
  liveCities: number;
  plannedCities: number;
  totalLocalities: number;
  serviceableLocalities: number;
  activeMerchants: number;
  merchantsTrend: string;
  totalOrders30d: number;
  ordersTrend: string;
  totalCustomers: number;
  customersTrend: string;
  avgCoveragePct: number;
}

@Component({
  selector: 'app-city-coverage-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageHeaderComponent],
  templateUrl: './city-coverage.page.html',
  styleUrls: ['./city-coverage.page.scss'],
})
export class CityCoveragePageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);
  readonly sessionService = inject(AdminSessionService);
  readonly toastMessage = signal<string | null>(null);

  // State Signals
  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);

  readonly summaryMetrics = signal<CityCoverageSummaryMetrics>({
    totalCities: 5,
    liveCities: 3,
    plannedCities: 2,
    totalLocalities: 1842,
    serviceableLocalities: 1328,
    activeMerchants: 3426,
    merchantsTrend: '+14.2% (30 days)',
    totalOrders30d: 24860,
    ordersTrend: '+11.8%',
    totalCustomers: 92440,
    customersTrend: '+13.5%',
    avgCoveragePct: 72,
  });

  readonly cities = signal<ServiceableCity[]>([]);
  readonly selectedCity = signal<ServiceableCity | null>(null);
  readonly localities = signal<CoverageLocality[]>([]);

  // Filter & Search Signals
  readonly citySearchQuery = signal<string>('');
  readonly localitySearchQuery = signal<string>('');
  readonly coverageFilter = signal<string>('ALL');
  readonly serviceTypeFilter = signal<string>('ALL');
  readonly statusFilter = signal<string>('ALL');
  readonly activeSubTab = signal<'OVERVIEW' | 'LOCALITIES' | 'MAP' | 'RULES' | 'MERCHANTS' | 'PERFORMANCE'>('OVERVIEW');

  // Pagination & selection
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(5);
  readonly selectedLocalityIds = signal<Set<string>>(new Set());

  // Modals
  readonly isAddCityModalOpen = signal<boolean>(false);
  readonly isAddLocalityModalOpen = signal<boolean>(false);
  readonly isEditCityModalOpen = signal<boolean>(false);

  // Add City Form
  newCityName = '';
  newCityDistrict = '';
  newCityState = 'Maharashtra';
  newCityManager = '';

  // Add Locality Form
  newLocName = '';
  newLocPincode = '';
  newLocPickup = true;
  newLocDelivery = true;

  // Filtered Cities
  readonly filteredCities = computed(() => {
    const q = this.citySearchQuery().toLowerCase().trim();
    if (!q) return this.cities();
    return this.cities().filter(c => c.name.toLowerCase().includes(q) || c.district.toLowerCase().includes(q));
  });

  // Filtered Localities
  readonly filteredLocalities = computed(() => {
    let list = this.localities();
    const q = this.localitySearchQuery().toLowerCase().trim();
    if (q) {
      list = list.filter(l => l.name.toLowerCase().includes(q) || l.pincode.includes(q));
    }
    const cov = this.coverageFilter();
    if (cov !== 'ALL') {
      list = list.filter(l => cov === 'SERVICEABLE' ? l.status === 'ACTIVE' : l.status !== 'ACTIVE');
    }
    const sv = this.serviceTypeFilter();
    if (sv !== 'ALL') {
      list = list.filter(l => l.serviceTypes.includes(sv));
    }
    const st = this.statusFilter();
    if (st !== 'ALL') {
      list = list.filter(l => l.status.toUpperCase() === st);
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
    this.fetchCityCoverageData();
  }

  fetchCityCoverageData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    const cityId = this.selectedCity()?.id || 'pune';

    this.apiClient.get<any>(AdminEndpoints.GEO_SERVICEABLE_AREAS, { cityId }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.data) {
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
        this.errorMessage.set(err?.message || 'Failed to load city coverage telemetry.');
      },
    });
  }

  selectCity(city: ServiceableCity): void {
    this.selectedCity.set(city);
    this.currentPage.set(1);
    this.selectedLocalityIds.set(new Set());
    this.fetchCityCoverageData();
  }

  toggleCityLiveStatus(city: ServiceableCity): void {
    const newStatus = !city.isLive;
    this.apiClient.patch<ServiceableCity>(
      AdminEndpoints.GEO_SERVICEABLE_CITY_STATUS(city.id),
      { isLive: newStatus },
      { reasonCode: 'MUNICIPAL_STATUS_TOGGLE', justification: `Changed status for ${city.name} to ${newStatus}` }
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
      this.showToast('Please fill in locality name and pincode.');
      return;
    }

    const city = this.selectedCity();
    const serviceTypes: string[] = [];
    if (this.newLocPickup) serviceTypes.push('PICKUP');
    if (this.newLocDelivery) serviceTypes.push('DELIVERY');

    const payload = {
      name: this.newLocName,
      cityId: city?.id || 'pune',
      cityName: city?.name || 'Pune City',
      pincode: this.newLocPincode,
      boundaryAreaKm2: 4.5,
      serviceTypes,
      status: 'ACTIVE',
    };

    this.apiClient.post<CoverageLocality>(
      AdminEndpoints.GEO_SERVICEABLE_LOCALITIES,
      payload,
      { reasonCode: 'LOCALITY_PROVISIONED', justification: `Added ${this.newLocName} to ${city?.name}` }
    ).subscribe({
      next: (res) => {
        if (res.data) {
          this.localities.update(list => [res.data, ...list]);
          this.isAddLocalityModalOpen.set(false);
          this.newLocName = '';
          this.newLocPincode = '';
        }
      },
      error: (err) => {
        this.showToast('Failed to add locality: ' + (err?.message || 'Server error'));
      }
    });
  }

  protected showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3500);
  }
}
