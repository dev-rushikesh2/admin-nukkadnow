import {
  Component,
  OnInit,
  inject,
  signal,
  computed,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';

@Component({
  selector: 'admin-master-catalog-manager-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="master-admin-page">
      <header class="page-hdr">
        <div>
          <h1 class="page-title">📦 Platform Master Catalog & Starter Packs</h1>
          <p class="page-sub">
            Curate canonical everyday products per store type (Sabji Mandi, Kirana, Dairy, Snacks) so new merchants onboard in minutes.
          </p>
        </div>

        <div class="hdr-actions">
          <button type="button" class="admin-btn btn-secondary" (click)="seedDefaultPacks()">
            🔄 Restore Built-In Packs
          </button>
          <button type="button" class="admin-btn btn-secondary" (click)="showCsvModal.set(true)">
            📥 Bulk CSV Import
          </button>
          <button type="button" class="admin-btn btn-primary" (click)="showAddModal.set(true)">
            + Add Master Product
          </button>
        </div>
      </header>

      @if (bannerMessage()) {
        <div class="info-banner">{{ bannerMessage() }}</div>
      }

      <!-- Store Pack KPI Filter Pills -->
      <section class="packs-grid">
        <button
          type="button"
          class="pack-card"
          [class.active]="selectedStoreType() === 'ALL'"
          (click)="selectedStoreType.set('ALL')">
          <span class="p-emoji">📦</span>
          <div>
            <strong>All Templates</strong>
            <div class="p-count">{{ templates().length }} products</div>
          </div>
        </button>

        @for (p of packs(); track p.code) {
          <button
            type="button"
            class="pack-card"
            [class.active]="selectedStoreType() === p.code"
            (click)="selectedStoreType.set(p.code)">
            <span class="p-emoji">{{ p.emoji }}</span>
            <div>
              <strong>{{ p.label }}</strong>
              <div class="p-count">{{ p.count }} products</div>
            </div>
          </button>
        }
      </section>

      <!-- Search Bar -->
      <div class="search-bar-row">
        <input
          type="text"
          class="admin-input"
          placeholder="Filter by product name, code, alias (e.g. aloo, kanda), category, or barcode..."
          [ngModel]="searchQuery()"
          (ngModelChange)="searchQuery.set($event)" />
      </div>

      <!-- Table -->
      <div class="table-card">
        @if (loading()) {
          <div class="state-msg">Loading Master Catalog templates...</div>
        } @else {
          <table class="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Code & Category</th>
                <th>Store Starter Packs</th>
                <th>Variants & Suggested Rates</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (item of filteredTemplates(); track item.id) {
                <tr>
                  <td>
                    <div class="prod-cell">
                      @if (item.imageUrl) {
                        <img [src]="item.imageUrl" [alt]="item.name" style="width:38px;height:38px;border-radius:8px;object-fit:cover;flex-shrink:0;border:1px solid #e2e8f0;" />
                      } @else {
                        <span class="prod-emoji">{{ item.emoji || '📦' }}</span>
                      }
                      <div>
                        <strong>{{ item.name }}</strong>
                        <div class="aliases-line">
                          Aliases: {{ (item.searchAliases || []).join(', ') || '—' }}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <code class="code-tag">{{ item.code }}</code>
                    <div class="sub-cat">{{ item.category }} · GST {{ item.gstPercent }}%</div>
                  </td>
                  <td>
                    <div class="store-tags">
                      @for (st of item.storeTypes; track st) {
                        <span class="store-pill">{{ st }}</span>
                      }
                    </div>
                  </td>
                  <td>
                    <div class="variants-list">
                      @for (v of item.variants; track v.id) {
                        <div class="var-chip">
                          <strong>{{ v.name }}</strong>: ₹{{ v.suggestedPricePaise / 100 }}
                          @if (v.mrpPaise) { <span class="mrp-sm">(MRP ₹{{ v.mrpPaise / 100 }})</span> }
                        </div>
                      }
                    </div>
                  </td>
                  <td>
                    <span class="status-pill" [class.active]="item.isActive">
                      {{ item.isActive ? 'ACTIVE' : 'HIDDEN' }}
                    </span>
                  </td>
                  <td>
                    <div class="row-actions">
                      <button type="button" class="btn-sm" (click)="toggleActive(item)">
                        {{ item.isActive ? 'Hide' : 'Enable' }}
                      </button>
                      <button type="button" class="btn-sm danger" (click)="deleteTemplate(item)">
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="state-msg">No master catalog templates match this filter.</td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>

      <!-- Add Master Product Modal -->
      @if (showAddModal()) {
        <div class="modal-backdrop" (click)="showAddModal.set(false)">
          <div class="modal-box" (click)="$event.stopPropagation()">
            <header class="modal-hdr">
              <h3>Add Master Catalog Product</h3>
              <button type="button" class="close-btn" (click)="showAddModal.set(false)">×</button>
            </header>

            <div class="modal-body">
              <div class="form-grid">
                <div class="fg">
                  <label>Template Code *</label>
                  <input type="text" class="admin-input" [(ngModel)]="form.code" placeholder="MC-KIRANA-BESAN-500" />
                </div>
                <div class="fg">
                  <label>Product Name *</label>
                  <input type="text" class="admin-input" [(ngModel)]="form.name" placeholder="Chana Besan Fine" />
                </div>
                <div class="fg">
                  <label>Category *</label>
                  <input type="text" class="admin-input" [(ngModel)]="form.category" placeholder="Grocery & Daily Needs" />
                </div>
                <div class="fg">
                  <label>Emoji</label>
                  <input type="text" class="admin-input" [(ngModel)]="form.emoji" placeholder="🌾" />
                </div>
                <div class="fg full">
                  <label>Product Image URL</label>
                  <input type="url" class="admin-input" [(ngModel)]="form.imageUrl" placeholder="https://images.unsplash.com/..." />
                </div>
                <div class="fg">
                  <label>Variant / Pack Size *</label>
                  <input type="text" class="admin-input" [(ngModel)]="form.variantName" placeholder="500g" />
                </div>
                <div class="fg">
                  <label>Suggested Selling Price (₹) *</label>
                  <input type="number" class="admin-input" [(ngModel)]="form.priceRupees" />
                </div>
                <div class="fg">
                  <label>MRP (₹)</label>
                  <input type="number" class="admin-input" [(ngModel)]="form.mrpRupees" />
                </div>
                <div class="fg">
                  <label>Default Opening Stock</label>
                  <input type="number" class="admin-input" [(ngModel)]="form.defaultStock" />
                </div>
                <div class="fg full">
                  <label>Store Starter Packs (comma separated: GENERAL_STORE, SABJI_MANDI, DAIRY_BAKERY, SNACKS_HOME_CHEF)</label>
                  <input type="text" class="admin-input" [(ngModel)]="form.storeTypesCsv" />
                </div>
                <div class="fg full">
                  <label>Search Aliases (Hindi/Marathi/local keywords, comma separated)</label>
                  <input type="text" class="admin-input" [(ngModel)]="form.aliasesCsv" placeholder="besan, gram flour, chana" />
                </div>
              </div>
            </div>

            <footer class="modal-ftr">
              <button type="button" class="admin-btn btn-secondary" (click)="showAddModal.set(false)">Cancel</button>
              <button type="button" class="admin-btn btn-primary" (click)="saveNewTemplate()">Save Template</button>
            </footer>
          </div>
        </div>
      }

      <!-- Bulk CSV Import Modal -->
      @if (showCsvModal()) {
        <div class="modal-backdrop" (click)="showCsvModal.set(false)">
          <div class="modal-box" (click)="$event.stopPropagation()">
            <header class="modal-hdr">
              <h3>Bulk Import Master Catalog CSV</h3>
              <button type="button" class="close-btn" (click)="showCsvModal.set(false)">×</button>
            </header>

            <div class="modal-body">
              <p class="csv-hint">
                Format per line: <code>code,name,category,storeTypes(| separated),variantName,priceRupees,mrpRupees,defaultStock,aliases(| separated),emoji</code>
              </p>
              <textarea
                rows="8"
                class="admin-input font-mono"
                [(ngModel)]="csvText"
                placeholder="MC-KIRANA-SABUDANA,Motidana Sabudana,Grocery & Daily Needs,GENERAL_STORE,500g,65,75,30,sabudana|sago,⚪"></textarea>
            </div>

            <footer class="modal-ftr">
              <button type="button" class="admin-btn btn-secondary" (click)="showCsvModal.set(false)">Cancel</button>
              <button type="button" class="admin-btn btn-primary" (click)="submitCsvImport()">Import Rows</button>
            </footer>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .master-admin-page { display: flex; flex-direction: column; gap: 18px; }
    .page-hdr { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 12px; }
    .page-title { margin: 0; font-size: 1.35rem; font-weight: 800; color: var(--admin-text-primary); }
    .page-sub { margin: 4px 0 0; font-size: 0.85rem; color: var(--admin-text-muted); }
    .hdr-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .info-banner { padding: 10px 14px; border-radius: 8px; background: #ECFDF5; color: #065F46; border: 1px solid #A7F3D0; font-weight: 600; font-size: 0.85rem; }
    .packs-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; }
    .pack-card {
      display: flex; align-items: center; gap: 10px; padding: 12px; border-radius: 10px;
      border: 1.5px solid var(--admin-border-subtle); background: var(--admin-bg-surface);
      cursor: pointer; text-align: left;
      &.active { border-color: var(--admin-primary); background: rgba(109, 40, 217, 0.06); }
    }
    .p-emoji { font-size: 1.5rem; }
    .p-count { font-size: 0.75rem; color: var(--admin-text-muted); }
    .table-card { background: var(--admin-bg-surface); border: 1px solid var(--admin-border-subtle); border-radius: 10px; overflow-x: auto; }
    .data-table { width: 100%; border-collapse: collapse; font-size: 0.82rem; th, td { padding: 10px 12px; text-align: left; border-bottom: 1px solid var(--admin-border-subtle); } th { font-weight: 700; color: var(--admin-text-muted); font-size: 0.75rem; text-transform: uppercase; } }
    .prod-cell { display: flex; align-items: flex-start; gap: 10px; }
    .prod-emoji { font-size: 1.35rem; }
    .aliases-line, .sub-cat { font-size: 0.74rem; color: var(--admin-text-muted); margin-top: 2px; }
    .code-tag { font-size: 0.72rem; background: var(--admin-bg-subtle); padding: 2px 6px; border-radius: 4px; }
    .store-tags { display: flex; flex-wrap: wrap; gap: 4px; }
    .store-pill { padding: 2px 6px; background: #EDE9FE; color: #5B21B6; border-radius: 4px; font-size: 0.7rem; font-weight: 700; }
    .var-chip { font-size: 0.78rem; margin-bottom: 2px; }
    .mrp-sm { color: var(--admin-text-muted); font-size: 0.72rem; }
    .status-pill { padding: 2px 8px; border-radius: 999px; font-size: 0.7rem; font-weight: 700; background: #F1F5F9; color: #475569; &.active { background: #D1FAE5; color: #065F46; } }
    .row-actions { display: flex; gap: 6px; }
    .btn-sm { padding: 4px 8px; border-radius: 6px; border: 1px solid var(--admin-border-subtle); background: transparent; cursor: pointer; font-size: 0.75rem; font-weight: 600; &.danger { color: #DC2626; border-color: #FECACA; } }
    .state-msg { padding: 28px; text-align: center; color: var(--admin-text-muted); }
    .modal-backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5); z-index: 90; display: flex; align-items: center; justify-content: center; padding: 16px; }
    .modal-box { background: var(--admin-bg-surface); border-radius: 12px; width: 100%; max-width: 640px; max-height: 90vh; overflow-y: auto; border: 1px solid var(--admin-border-subtle); }
    .modal-hdr, .modal-ftr { padding: 14px 18px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--admin-border-subtle); h3 { margin: 0; font-size: 1rem; } }
    .modal-ftr { border-bottom: none; border-top: 1px solid var(--admin-border-subtle); justify-content: flex-end; gap: 8px; }
    .close-btn { border: none; background: none; font-size: 1.4rem; cursor: pointer; color: var(--admin-text-muted); }
    .modal-body { padding: 16px 18px; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .fg { display: flex; flex-direction: column; gap: 4px; label { font-size: 0.75rem; font-weight: 600; } &.full { grid-column: 1 / -1; } }
    .csv-hint { font-size: 0.78rem; color: var(--admin-text-muted); margin-top: 0; }
  `],
})
export class MasterCatalogManagerPageComponent implements OnInit {
  private readonly api = inject(AdminApiClient);

  readonly loading = signal<boolean>(true);
  readonly templates = signal<any[]>([]);
  readonly packs = signal<any[]>([]);
  readonly selectedStoreType = signal<string>('ALL');
  readonly searchQuery = signal<string>('');
  readonly bannerMessage = signal<string | null>(null);

  readonly showAddModal = signal<boolean>(false);
  readonly showCsvModal = signal<boolean>(false);

  form = {
    code: '',
    name: '',
    category: 'Grocery & Daily Needs',
    emoji: '📦',
    imageUrl: '',
    variantName: '500g',
    priceRupees: 50,
    mrpRupees: 60,
    defaultStock: 25,
    storeTypesCsv: 'GENERAL_STORE',
    aliasesCsv: '',
  };

  csvText = 'MC-KIRANA-SABUDANA,Motidana Sabudana,Grocery & Daily Needs,GENERAL_STORE,500g,65,75,30,sabudana|sago,⚪';

  readonly filteredTemplates = computed(() => {
    const st = this.selectedStoreType();
    const q = this.searchQuery().trim().toLowerCase();
    return this.templates().filter((t) => {
      if (st !== 'ALL' && !(t.storeTypes || []).includes(st)) return false;
      if (!q) return true;
      return (
        (t.name || '').toLowerCase().includes(q) ||
        (t.code || '').toLowerCase().includes(q) ||
        (t.category || '').toLowerCase().includes(q) ||
        (t.searchAliases || []).some((a: string) => a.toLowerCase().includes(q))
      );
    });
  });

  ngOnInit(): void {
    this.loadMasterCatalog();
  }

  loadMasterCatalog(): void {
    this.loading.set(true);
    this.api.get<any>(AdminEndpoints.CATALOG_MASTER).subscribe({
      next: (res) => {
        const data = res?.data ?? res;
        this.packs.set(data?.packs ?? []);
        this.templates.set(data?.items ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  seedDefaultPacks(): void {
    this.api.post<any>(AdminEndpoints.CATALOG_MASTER_SEED_PACKS, {}).subscribe({
      next: (res) => {
        const data = res?.data ?? res;
        this.flash(`Starter packs verified: seeded ${data?.seededCount ?? 0} missing items (${data?.totalBuiltIn ?? 0} total built-in).`);
        this.loadMasterCatalog();
      },
    });
  }

  saveNewTemplate(): void {
    if (!this.form.code.trim() || !this.form.name.trim()) return;
    const payload = {
      code: this.form.code.trim(),
      name: this.form.name.trim(),
      category: this.form.category.trim(),
      emoji: this.form.emoji || '📦',
      ...(this.form.imageUrl.trim() ? { imageUrl: this.form.imageUrl.trim() } : {}),
      storeTypes: this.form.storeTypesCsv.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean),
      searchAliases: this.form.aliasesCsv.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
      variants: [
        {
          name: this.form.variantName || 'Standard',
          suggestedPricePaise: Math.round((Number(this.form.priceRupees) || 10) * 100),
          mrpPaise: this.form.mrpRupees ? Math.round(Number(this.form.mrpRupees) * 100) : undefined,
          defaultStock: Math.round(Number(this.form.defaultStock) || 25),
        },
      ],
    };

    this.api.post<any>(AdminEndpoints.CATALOG_MASTER, payload).subscribe({
      next: () => {
        this.showAddModal.set(false);
        this.flash(`Master template "${payload.name}" saved!`);
        this.loadMasterCatalog();
      },
    });
  }

  submitCsvImport(): void {
    const lines = this.csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const items = lines.map((line) => {
      const [code, name, category, storeTypes, variantName, priceRs, mrpRs, stock, aliases, emoji] =
        line.split(',').map((c) => (c || '').trim());
      return {
        code,
        name,
        category: category || 'Grocery & Daily Needs',
        storeTypes: (storeTypes || 'GENERAL_STORE').split('|').map((s) => s.trim().toUpperCase()).filter(Boolean),
        searchAliases: (aliases || '').split('|').map((s) => s.trim().toLowerCase()).filter(Boolean),
        emoji: emoji || '📦',
        variants: [
          {
            name: variantName || 'Standard',
            suggestedPricePaise: Math.round((Number(priceRs) || 10) * 100),
            mrpPaise: mrpRs ? Math.round(Number(mrpRs) * 100) : undefined,
            defaultStock: Math.round(Number(stock) || 25),
          },
        ],
      };
    }).filter((x) => x.code && x.name);

    if (items.length === 0) return;

    this.api.post<any>(AdminEndpoints.CATALOG_MASTER_BULK_IMPORT, { items }).subscribe({
      next: (res) => {
        const data = res?.data ?? res;
        this.showCsvModal.set(false);
        this.flash(`Imported ${data?.importedCount ?? items.length} Master Catalog templates.`);
        this.loadMasterCatalog();
      },
    });
  }

  toggleActive(item: any): void {
    this.api.patch<any>(AdminEndpoints.CATALOG_MASTER_BY_ID(item.id), { isActive: !item.isActive }).subscribe({
      next: () => {
        this.flash(`Updated "${item.name}" visibility.`);
        this.loadMasterCatalog();
      },
    });
  }

  deleteTemplate(item: any): void {
    this.api.delete<any>(AdminEndpoints.CATALOG_MASTER_BY_ID(item.id)).subscribe({
      next: () => {
        this.flash(`Deleted master template "${item.name}".`);
        this.loadMasterCatalog();
      },
    });
  }

  private flash(msg: string): void {
    this.bannerMessage.set(msg);
    setTimeout(() => this.bannerMessage.set(null), 4000);
  }
}
