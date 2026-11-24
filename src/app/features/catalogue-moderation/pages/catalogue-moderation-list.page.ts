import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';

export interface ProductItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  parentCategory?: string;
  merchant: string;
  priceRupees: number;
  mrpRupees: number;
  discountPct: number;
  stock: number;
  status: 'Active' | 'Low Stock' | 'Out of Stock' | 'Draft';
  rating: number;
  reviewsCount: number;
  image: string;
  brand: string;
  productType: string;
  hsn: string;
  totalSales: number;
  totalRevenue: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryTreeNode {
  id: string;
  name: string;
  count: number;
  subcategories?: { name: string; count: number }[];
}

export interface ProductMetrics {
  totalProducts: number;
  totalProductsDelta: string;
  activeProducts: number;
  activeProductsPct: string;
  outOfStock: number;
  outOfStockPct: string;
  draftInactive: number;
  draftInactivePct: string;
  totalCategories: number;
  activeOffers: number;
  activeOffersDelta: string;
  avgProductRating: string;
  totalGmv: string;
  totalGmvDelta: string;
}

@Component({
  selector: 'admin-catalogue-moderation-list-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './catalogue-moderation-list.page.html',
  styleUrls: ['./catalogue-moderation-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogueModerationListPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);

  readonly loading = signal<boolean>(false);
  readonly products = signal<ProductItem[]>([]);
  readonly categories = signal<CategoryTreeNode[]>([]);
  readonly selectedProduct = signal<ProductItem | null>(null);
  readonly selectedRows = signal<Set<string>>(new Set<string>());

  readonly activeTab = signal<string>('ALL');
  readonly selectedCategoryFilter = signal<string>('ALL');
  readonly activeDrawerTab = signal<'OVERVIEW' | 'PRICING_STOCK' | 'VARIANTS' | 'SEO' | 'ACTIVITY'>('OVERVIEW');

  // Filters
  searchQuery = '';
  categorySearchQuery = '';
  selectedMerchant = 'ALL';
  selectedStatus = 'ALL';

  // Metrics
  readonly metrics = signal<ProductMetrics>({
    totalProducts: 48276,
    totalProductsDelta: '▲ +18.4%',
    activeProducts: 42860,
    activeProductsPct: '88.8%',
    outOfStock: 2940,
    outOfStockPct: '6.1%',
    draftInactive: 3210,
    draftInactivePct: '6.6%',
    totalCategories: 342,
    activeOffers: 1286,
    activeOffersDelta: '▲ +12.7%',
    avgProductRating: '4.6 / 5',
    totalGmv: '₹1,26,74,320',
    totalGmvDelta: '▲ +22.5%',
  });

  // Modals
  readonly isEditModalOpen = signal<boolean>(false);
  readonly isUpdateStockModalOpen = signal<boolean>(false);
  readonly isPriceModalOpen = signal<boolean>(false);
  editStockValue = 100;
  editPriceValue = 330;

  readonly filteredCategories = computed(() => {
    let list = this.categories();
    if (this.categorySearchQuery.trim()) {
      const q = this.categorySearchQuery.toLowerCase().trim();
      list = list.filter(c => c.name.toLowerCase().includes(q));
    }
    return list;
  });

  readonly filteredProducts = computed(() => {
    let list = this.products();
    const tab = this.activeTab();
    if (tab === 'ACTIVE') {
      list = list.filter(p => p.status === 'Active');
    } else if (tab === 'OUT_OF_STOCK') {
      list = list.filter(p => p.status === 'Out of Stock');
    } else if (tab === 'LOW_STOCK') {
      list = list.filter(p => p.status === 'Low Stock');
    } else if (tab === 'DRAFT') {
      list = list.filter(p => p.status === 'Draft');
    }

    const cat = this.selectedCategoryFilter();
    if (cat !== 'ALL') {
      list = list.filter(p => p.category.toLowerCase().includes(cat.toLowerCase()) || p.parentCategory?.toLowerCase().includes(cat.toLowerCase()));
    }
    if (this.selectedMerchant !== 'ALL') {
      list = list.filter(p => p.merchant.toLowerCase() === this.selectedMerchant.toLowerCase());
    }
    if (this.selectedStatus !== 'ALL') {
      list = list.filter(p => p.status.toLowerCase() === this.selectedStatus.toLowerCase());
    }
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      list = list.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.merchant.toLowerCase().includes(q)
      );
    }
    return list;
  });

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading.set(true);
    this.apiClient.get<any>(AdminEndpoints.CATALOGUE_MODERATION).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res?.data?.items) {
          this.products.set(res.data.items);
          if (res.data.categoryTree) {
            this.categories.set(res.data.categoryTree);
          }
          if (res.data.metrics) {
            this.metrics.set(res.data.metrics);
          }
          if (res.data.items.length > 0 && !this.selectedProduct()) {
            this.selectedProduct.set(res.data.items[0]);
          }
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  selectProduct(prod: ProductItem): void {
    this.selectedProduct.set(prod);
  }

  closeDrawer(): void {
    this.selectedProduct.set(null);
  }

  setTab(tab: string): void {
    this.activeTab.set(tab);
  }

  filterByCategory(catName: string): void {
    if (catName === 'All Categories') {
      this.selectedCategoryFilter.set('ALL');
    } else {
      this.selectedCategoryFilter.set(catName);
    }
  }

  toggleSelectAll(): void {
    const current = this.selectedRows();
    const items = this.filteredProducts();
    if (current.size === items.length) {
      this.selectedRows.set(new Set());
    } else {
      this.selectedRows.set(new Set(items.map(p => p.id)));
    }
  }

  isAllSelected(): boolean {
    const items = this.filteredProducts();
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

  copySku(sku: string): void {
    navigator.clipboard?.writeText(sku);
  }

  openUpdateStockModal(): void {
    if (this.selectedProduct()) {
      this.editStockValue = this.selectedProduct()!.stock;
    }
    this.isUpdateStockModalOpen.set(true);
  }

  confirmUpdateStock(): void {
    const cur = this.selectedProduct();
    if (cur) {
      cur.stock = this.editStockValue;
      cur.status = cur.stock > 50 ? 'Active' : cur.stock > 0 ? 'Low Stock' : 'Out of Stock';
      this.selectedProduct.set({ ...cur });
    }
    this.isUpdateStockModalOpen.set(false);
  }

  openPriceModal(): void {
    if (this.selectedProduct()) {
      this.editPriceValue = this.selectedProduct()!.priceRupees;
    }
    this.isPriceModalOpen.set(true);
  }

  confirmPriceUpdate(): void {
    const cur = this.selectedProduct();
    if (cur) {
      cur.priceRupees = this.editPriceValue;
      this.selectedProduct.set({ ...cur });
    }
    this.isPriceModalOpen.set(false);
  }

  toggleDeactivate(): void {
    const cur = this.selectedProduct();
    if (cur) {
      cur.status = cur.status === 'Active' ? 'Draft' : 'Active';
      this.selectedProduct.set({ ...cur });
    }
  }
}
