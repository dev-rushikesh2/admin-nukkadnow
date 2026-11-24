import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';

export interface LocalityPerformance {
  locality: string;
  city: string;
  merchantsCount: number;
  ordersCount: number;
  gmvPaise: number;
  gmvFormatted: string;
  aovFormatted: string;
  growthPct: string;
  sharePercent: number;
}

export interface AnalyticsMetrics {
  gmvFormatted: string;
  gmvDelta: string;
  revenueFormatted: string;
  takeRate: string;
  totalOrders: number;
  ordersDelta: string;
  aovFormatted: string;
  aovDelta: string;
  activeUsers: number;
  repeatUserPct: string;
  cacFormatted: string;
  cacDelta: string;
  avgDeliveryTime: string;
  deliveryTimeDelta: string;
  cancellationRate: string;
}

@Component({
  selector: 'admin-analytics-list-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './analytics-list.page.html',
  styleUrls: ['./analytics-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnalyticsListPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);

  readonly loading = signal<boolean>(false);
  readonly selectedRange = signal<string>('30D');
  readonly selectedCity = signal<string>('ALL');
  readonly activeSubTab = signal<string>('OVERVIEW');

  readonly metrics = signal<AnalyticsMetrics>({
    gmvFormatted: '—',
    gmvDelta: '',
    revenueFormatted: '—',
    takeRate: '—',
    totalOrders: 0,
    ordersDelta: '',
    aovFormatted: '—',
    aovDelta: '',
    activeUsers: 0,
    repeatUserPct: '—',
    cacFormatted: '—',
    cacDelta: '',
    avgDeliveryTime: '—',
    deliveryTimeDelta: '',
    cancellationRate: '—',
  });

  readonly localities = signal<LocalityPerformance[]>([]);

  ngOnInit(): void {
    this.loadAnalytics();
  }

  loadAnalytics(): void {
    this.loading.set(true);
    this.apiClient.get<any>(`${AdminEndpoints.ANALYTICS}?range=${this.selectedRange()}&city=${this.selectedCity()}`).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res?.data) {
          if (res.data.todayGmvPaise) {
            const gmv = (res.data.todayGmvPaise / 100).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
            const rev = (res.data.commissionEarnedPaise / 100).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
            this.metrics.update(m => ({
              ...m,
              gmvFormatted: gmv,
              revenueFormatted: rev,
              totalOrders: res.data.totalOrders || m.totalOrders,
            }));
          }
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  setRange(range: string): void {
    this.selectedRange.set(range);
    this.loadAnalytics();
  }

  setCity(city: string): void {
    this.selectedCity.set(city);
    this.loadAnalytics();
  }

  setSubTab(tab: string): void {
    this.activeSubTab.set(tab);
  }

  exportReport(): void {
    const csvContent = 'data:text/csv;charset=utf-8,Locality,City,Merchants,Orders,GMV,AOV,Growth\n' +
      this.localities().map(l => `${l.locality},${l.city},${l.merchantsCount},${l.ordersCount},${l.gmvFormatted},${l.aovFormatted},${l.growthPct}`).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `nukkadnow-analytics-${this.selectedRange()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
