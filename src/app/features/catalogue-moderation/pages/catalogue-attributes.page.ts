import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';

export interface AttributeItem {
  id: string;
  name: string;
  code: string;
  type: string;
  values: string[];
  usedIn: string;
  usage: number;
  status: 'Active' | 'Draft' | 'Deprecated';
  group: string;
  required: string;
  allowMultiple: string;
  displayOrder: number;
  variantCombinations?: string;
  isFilterable?: boolean;
  isVariantDriver?: boolean;
}

export interface AttributeMetrics {
  totalAttributes: number;
  totalAttributesDelta: string;
  attributeGroups: number;
  filterableFacets: number;
  mandatorySpecs: number;
  variantDrivers: number;
  assignedCategories: number;
}

@Component({
  selector: 'admin-catalogue-attributes-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './catalogue-attributes.page.html',
  styleUrls: ['./catalogue-attributes.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogueAttributesPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);

  readonly loading = signal<boolean>(false);
  readonly attributes = signal<AttributeItem[]>([]);
  readonly selectedAttribute = signal<AttributeItem | null>(null);
  readonly selectedRows = signal<Set<string>>(new Set<string>());

  readonly activeTab = signal<string>('ALL');
  readonly selectedGroupFilter = signal<string>('ALL');

  // Search & filters
  searchQuery = '';
  selectedInputType = 'ALL';
  selectedStatus = 'ALL';

  // Quick option form in drawer
  newOptionValue = '';

  readonly metrics = signal<AttributeMetrics>({
    totalAttributes: 186,
    totalAttributesDelta: '▲ +14 this month',
    attributeGroups: 28,
    filterableFacets: 64,
    mandatorySpecs: 32,
    variantDrivers: 18,
    assignedCategories: 312,
  });

  readonly groups = signal<{ name: string; count: number }[]>([
    { name: 'All Groups', count: 186 },
    { name: 'Weight & Packaging', count: 34 },
    { name: 'Dimensions & Size', count: 28 },
    { name: 'Color & Appearance', count: 18 },
    { name: 'Material & Build', count: 24 },
    { name: 'Product Specifications', count: 42 },
    { name: 'Nutrition & Ingredients', count: 22 },
    { name: 'Storage & Shelf Life', count: 18 },
  ]);

  readonly filteredAttributes = computed(() => {
    let list = this.attributes();
    const tab = this.activeTab();
    if (tab === 'FILTERABLE') {
      list = list.filter(a => a.isFilterable || a.usage > 40);
    } else if (tab === 'MANDATORY') {
      list = list.filter(a => a.required === 'Yes');
    } else if (tab === 'VARIANT_KEYS') {
      list = list.filter(a => a.isVariantDriver || (a.variantCombinations && a.variantCombinations !== ''));
    } else if (tab === 'DRAFTS') {
      list = list.filter(a => a.status === 'Draft');
    }

    const group = this.selectedGroupFilter();
    if (group !== 'ALL' && group !== 'All Groups') {
      list = list.filter(a => a.group.toLowerCase() === group.toLowerCase());
    }

    if (this.selectedInputType !== 'ALL') {
      list = list.filter(a => a.type.toLowerCase() === this.selectedInputType.toLowerCase());
    }

    if (this.selectedStatus !== 'ALL') {
      list = list.filter(a => a.status.toLowerCase() === this.selectedStatus.toLowerCase());
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      list = list.filter(a =>
        a.name.toLowerCase().includes(q) ||
        a.code.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q) ||
        a.type.toLowerCase().includes(q)
      );
    }

    return list;
  });

  ngOnInit(): void {
    this.loadAttributes();
  }

  loadAttributes(): void {
    this.loading.set(true);
    this.apiClient.get<any>(AdminEndpoints.CATALOG_ATTRIBUTES).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res?.data?.items) {
          const items: AttributeItem[] = res.data.items.map((i: any) => ({
            ...i,
            isFilterable: i.usage > 40,
            isVariantDriver: Boolean(i.variantCombinations),
          }));
          this.attributes.set(items);
          if (res.data.metrics) {
            this.metrics.set(res.data.metrics);
          }
          if (items.length > 0 && !this.selectedAttribute()) {
            this.selectedAttribute.set(items[0]);
          }
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  selectAttribute(attr: AttributeItem): void {
    this.selectedAttribute.set(attr);
  }

  closeDrawer(): void {
    this.selectedAttribute.set(null);
  }

  setTab(tab: string): void {
    this.activeTab.set(tab);
  }

  filterByGroup(groupName: string): void {
    if (groupName === 'All Groups') {
      this.selectedGroupFilter.set('ALL');
    } else {
      this.selectedGroupFilter.set(groupName);
    }
  }

  toggleSelectAll(): void {
    const current = this.selectedRows();
    const items = this.filteredAttributes();
    if (current.size === items.length) {
      this.selectedRows.set(new Set());
    } else {
      this.selectedRows.set(new Set(items.map(a => a.id)));
    }
  }

  isAllSelected(): boolean {
    const items = this.filteredAttributes();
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

  copyCode(code: string): void {
    navigator.clipboard?.writeText(code);
  }

  addOptionValue(): void {
    if (!this.newOptionValue.trim()) return;
    const cur = this.selectedAttribute();
    if (cur) {
      const updatedValues = [...cur.values, this.newOptionValue.trim()];
      cur.values = updatedValues;
      this.selectedAttribute.set({ ...cur });
      this.newOptionValue = '';
    }
  }

  removeOptionValue(val: string): void {
    const cur = this.selectedAttribute();
    if (cur) {
      cur.values = cur.values.filter(v => v !== val);
      this.selectedAttribute.set({ ...cur });
    }
  }

  toggleStatus(): void {
    const cur = this.selectedAttribute();
    if (cur) {
      cur.status = cur.status === 'Active' ? 'Draft' : 'Active';
      this.selectedAttribute.set({ ...cur });
    }
  }
}
