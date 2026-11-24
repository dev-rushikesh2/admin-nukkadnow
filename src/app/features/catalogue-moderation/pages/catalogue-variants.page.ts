import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';

export interface VariantItem {
  id: string;
  productName: string;
  baseSku: string;
  variantAttributes: string;
  variantSku: string;
  barcode?: string;
  price: number;
  mrp: number;
  discountPct: number;
  stock: number;
  status: 'Active' | 'Low Stock' | 'Out of Stock' | 'Discrepancy';
  image: string;
  category?: string;
  merchant?: string;
}

export interface VariantMetrics {
  totalVariants: number;
  totalVariantsDelta: string;
  masterParents: number;
  avgVariants: string;
  inStock: number;
  outOfStock: number;
  discrepancies: number;
}

@Component({
  selector: 'admin-catalogue-variants-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './catalogue-variants.page.html',
  styleUrls: ['./catalogue-variants.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogueVariantsPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);

  readonly loading = signal<boolean>(false);
  readonly variants = signal<VariantItem[]>([]);
  readonly selectedVariant = signal<VariantItem | null>(null);
  readonly selectedRows = signal<Set<string>>(new Set<string>());

  readonly activeTab = signal<string>('ALL');

  // Filters
  searchQuery = '';
  selectedCategory = 'ALL';
  selectedOptionType = 'ALL';
  selectedStatus = 'ALL';

  // Quick modals
  readonly isStockModalOpen = signal<boolean>(false);
  editStockValue = 100;

  readonly metrics = signal<VariantMetrics>({
    totalVariants: 8420,
    totalVariantsDelta: '▲ +14.2% YoY',
    masterParents: 2840,
    avgVariants: '3.2',
    inStock: 7640,
    outOfStock: 480,
    discrepancies: 14,
  });

  readonly filteredVariants = computed(() => {
    let list = this.variants();
    const tab = this.activeTab();
    if (tab === 'IN_STOCK') {
      list = list.filter(v => v.stock > 10);
    } else if (tab === 'LOW_STOCK') {
      list = list.filter(v => v.status === 'Low Stock' || (v.stock > 0 && v.stock <= 10));
    } else if (tab === 'OUT_OF_STOCK') {
      list = list.filter(v => v.status === 'Out of Stock' || v.stock === 0);
    } else if (tab === 'DISCREPANCY') {
      list = list.filter(v => v.status === 'Discrepancy');
    }

    if (this.selectedStatus !== 'ALL') {
      list = list.filter(v => v.status.toLowerCase() === this.selectedStatus.toLowerCase());
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      list = list.filter(v =>
        v.productName.toLowerCase().includes(q) ||
        v.variantSku.toLowerCase().includes(q) ||
        v.baseSku.toLowerCase().includes(q) ||
        v.variantAttributes.toLowerCase().includes(q)
      );
    }

    return list;
  });

  ngOnInit(): void {
    this.loadVariants();
  }

  loadVariants(): void {
    this.loading.set(true);
    this.apiClient.get<any>(AdminEndpoints.CATALOG_VARIANTS).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res?.data?.items) {
          const items: VariantItem[] = res.data.items.map((i: any) => ({
            ...i,
            barcode: i.barcode || `8901030${Math.floor(100000 + Math.random() * 900000)}`,
            category: i.category || 'Grocery & Daily Needs',
            merchant: i.merchant || 'Green Basket Supermarket',
          }));
          this.variants.set(items);
          if (res.data.metrics) {
            this.metrics.set(res.data.metrics);
          }
          if (items.length > 0 && !this.selectedVariant()) {
            this.selectedVariant.set(items[0]);
          }
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  selectVariant(v: VariantItem): void {
    this.selectedVariant.set(v);
  }

  closeDrawer(): void {
    this.selectedVariant.set(null);
  }

  setTab(tab: string): void {
    this.activeTab.set(tab);
  }

  toggleSelectAll(): void {
    const current = this.selectedRows();
    const items = this.filteredVariants();
    if (current.size === items.length) {
      this.selectedRows.set(new Set());
    } else {
      this.selectedRows.set(new Set(items.map(v => v.id)));
    }
  }

  isAllSelected(): boolean {
    const items = this.filteredVariants();
    return items.length > 0 && this.selectedRows().size === items.length;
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

  copyText(val: string): void {
    navigator.clipboard?.writeText(val);
  }

  openStockModal(): void {
    if (this.selectedVariant()) {
      this.editStockValue = this.selectedVariant()!.stock;
    }
    this.isStockModalOpen.set(true);
  }

  confirmStockUpdate(): void {
    const cur = this.selectedVariant();
    if (cur) {
      cur.stock = this.editStockValue;
      cur.status = cur.stock > 10 ? 'Active' : cur.stock > 0 ? 'Low Stock' : 'Out of Stock';
      this.selectedVariant.set({ ...cur });
    }
    this.isStockModalOpen.set(false);
  }
}
