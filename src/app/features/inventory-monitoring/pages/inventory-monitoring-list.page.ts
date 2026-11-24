import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';

export interface InventoryItem {
  id: string;
  productName: string;
  variant: string;
  sku: string;
  merchant: string;
  stock: number;
  minStock: number;
  stockCover: string;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
  trend: number[];
  image: string;
}

export interface InventoryInsightsMetrics {
  totalSkus: number;
  totalSkusDelta: string;
  inventoryValuation: string;
  inventoryValuationDelta: string;
  healthyStockRatio: string;
  lowStockCritical: number;
  depletedOutOfStock: number;
  avgDaysOfSupply: string;
  shrinkagePct: string;
}

@Component({
  selector: 'admin-inventory-monitoring-list-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './inventory-monitoring-list.page.html',
  styleUrls: ['./inventory-monitoring-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoryMonitoringListPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);

  readonly loading = signal<boolean>(false);
  readonly items = signal<InventoryItem[]>([]);
  readonly selectedItem = signal<InventoryItem | null>(null);
  readonly selectedRows = signal<Set<string>>(new Set<string>());

  readonly activeTab = signal<string>('OVERVIEW');

  // Filters
  searchQuery = '';
  selectedCategory = 'ALL';
  selectedStatus = 'ALL';
  selectedMerchant = 'ALL';

  // Modal
  readonly isRestockModalOpen = signal<boolean>(false);
  restockQuantity = 50;

  readonly metrics = signal<InventoryInsightsMetrics>({
    totalSkus: 32840,
    totalSkusDelta: '▲ +8.4% YoY',
    inventoryValuation: '₹4.82 Cr',
    inventoryValuationDelta: '▲ +12.1%',
    healthyStockRatio: '94.2%',
    lowStockCritical: 142,
    depletedOutOfStock: 38,
    avgDaysOfSupply: '18.4 Days',
    shrinkagePct: '0.14%',
  });

  readonly filteredItems = computed(() => {
    let list = this.items();
    const tab = this.activeTab();
    if (tab === 'LOW_STOCK') {
      list = list.filter(i => i.status === 'Low Stock');
    } else if (tab === 'OUT_OF_STOCK') {
      list = list.filter(i => i.status === 'Out of Stock');
    }

    if (this.selectedStatus !== 'ALL') {
      list = list.filter(i => i.status.toLowerCase() === this.selectedStatus.toLowerCase());
    }

    if (this.selectedMerchant !== 'ALL') {
      list = list.filter(i => i.merchant.toLowerCase() === this.selectedMerchant.toLowerCase());
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      list = list.filter(i =>
        i.productName.toLowerCase().includes(q) ||
        i.sku.toLowerCase().includes(q) ||
        i.merchant.toLowerCase().includes(q) ||
        i.variant.toLowerCase().includes(q)
      );
    }

    return list;
  });

  ngOnInit(): void {
    this.loadInventoryData();
  }

  loadInventoryData(): void {
    this.loading.set(true);
    this.apiClient.get<any>(AdminEndpoints.INVENTORY_INSIGHTS).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res?.data?.items) {
          this.items.set(res.data.items);
          if (res.data.metrics) {
            this.metrics.set(res.data.metrics);
          }
          if (res.data.items.length > 0 && !this.selectedItem()) {
            this.selectedItem.set(res.data.items[0]);
          }
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  selectItem(item: InventoryItem): void {
    this.selectedItem.set(item);
  }

  closeDrawer(): void {
    this.selectedItem.set(null);
  }

  setTab(tab: string): void {
    this.activeTab.set(tab);
  }

  toggleSelectAll(): void {
    const current = this.selectedRows();
    const list = this.filteredItems();
    if (current.size === list.length) {
      this.selectedRows.set(new Set());
    } else {
      this.selectedRows.set(new Set(list.map(i => i.id)));
    }
  }

  isAllSelected(): boolean {
    const list = this.filteredItems();
    return list.length > 0 && this.selectedRows().size === list.length;
  }

  toggleSelectRow(id: string, event: Event): void {
    event.stopPropagation();
    this.selectedRows.update(set => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  isRowSelected(id: string): boolean {
    return this.selectedRows().has(id);
  }

  copySku(sku: string): void {
    navigator.clipboard?.writeText(sku);
  }

  openRestockModal(item?: InventoryItem): void {
    if (item) {
      this.selectedItem.set(item);
    }
    this.restockQuantity = 50;
    this.isRestockModalOpen.set(true);
  }

  confirmRestock(): void {
    const cur = this.selectedItem();
    if (cur) {
      cur.stock += this.restockQuantity;
      cur.status = cur.stock > cur.minStock ? 'In Stock' : 'Low Stock';
      this.selectedItem.set({ ...cur });
    }
    this.isRestockModalOpen.set(false);
  }
}
