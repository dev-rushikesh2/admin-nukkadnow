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
    gmvFormatted: '₹84,20,400',
    gmvDelta: '▲ +12.8%',
    revenueFormatted: '₹6,73,632',
    takeRate: '8.0%',
    totalOrders: 14820,
    ordersDelta: '▲ +14.5%',
    aovFormatted: '₹568.20',
    aovDelta: '▲ +4.2%',
    activeUsers: 9480,
    repeatUserPct: '73.8%',
    cacFormatted: '₹42.50',
    cacDelta: '▼ -18.2%',
    avgDeliveryTime: '24.6 mins',
    deliveryTimeDelta: '▼ -3.2 mins',
    cancellationRate: '1.8%',
  });

  readonly localities = signal<LocalityPerformance[]>([
    { locality: 'Kothrud', city: 'Pune', merchantsCount: 64, ordersCount: 4210, gmvPaise: 24500000, gmvFormatted: '₹24.50 L', aovFormatted: '₹582', growthPct: '▲ +14.2%', sharePercent: 29.1 },
    { locality: 'Baner', city: 'Pune', merchantsCount: 48, ordersCount: 3120, gmvPaise: 18200000, gmvFormatted: '₹18.20 L', aovFormatted: '₹583', growthPct: '▲ +11.8%', sharePercent: 21.6 },
    { locality: 'Sitabuldi', city: 'Nagpur', merchantsCount: 42, ordersCount: 2840, gmvPaise: 15400000, gmvFormatted: '₹15.40 L', aovFormatted: '₹542', growthPct: '▲ +9.6%', sharePercent: 18.3 },
    { locality: 'Dharampeth', city: 'Nagpur', merchantsCount: 36, ordersCount: 2210, gmvPaise: 12100000, gmvFormatted: '₹12.10 L', aovFormatted: '₹548', growthPct: '▲ +8.4%', sharePercent: 14.4 },
    { locality: 'Civil Lines', city: 'Akola', merchantsCount: 28, ordersCount: 1380, gmvPaise: 7800000, gmvFormatted: '₹7.80 L', aovFormatted: '₹565', growthPct: '▲ +13.5%', sharePercent: 9.3 },
    { locality: 'Rajkamal Chowk', city: 'Amravati', merchantsCount: 24, ordersCount: 1060, gmvPaise: 6200000, gmvFormatted: '₹6.20 L', aovFormatted: '₹585', growthPct: '▲ +10.2%', sharePercent: 7.3 },
  ]);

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
