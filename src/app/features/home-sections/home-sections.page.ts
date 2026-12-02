import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';
import { PageHeaderComponent } from '@nukkadnow/admin-ui';

export interface HomeSectionTileAdmin {
  id: string;
  sectionId: string;
  label: string;
  query: string;
  bgColor: string;
  visualType: 'daily' | 'category' | 'image' | string;
  visualKey?: string | null;
  imageUrl?: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface HomeSectionAdmin {
  id: string;
  key: string;
  layoutType: 'ICON_GRID' | 'GHARGHUTI_GRID' | 'PHOTO_GRID' | 'CTA_BANNER' | string;
  title: string;
  subtitle?: string | null;
  viewAllLabel?: string | null;
  viewAllRoute?: string | null;
  viewAllQuery?: string | null;
  ctaQuery?: string | null;
  accentColor: string;
  badgeIcon?: string | null;
  displayOrder: number;
  isActive: boolean;
  items: HomeSectionTileAdmin[];
}

export interface MarketplaceCategoryAdmin {
  id: string;
  name: string;
  code: string;
  emoji: string;
  imageUrl?: string | null;
  bgColor: string;
  description?: string | null;
  commissionPct: number;
  gstSlabPct: number;
  showOnHome: boolean;
  displayOrder: number;
  status: 'ACTIVE' | 'DRAFT' | 'ARCHIVED' | string;
}

const DAILY_VISUAL_KEYS = [
  'tea', 'breakfast', 'lunch', 'dinner', 'snacks', 'fresh',
  'home_essentials', 'baby', 'stationery', 'mens', 'womens',
  'senior', 'health', 'pooja',
];

const CATEGORY_VISUAL_KEYS = [
  'Grocery basket', 'Dairy & milk', 'Vegetables & Fruits',
  'Bakery & Snacks', 'Personal Care',
];

const PASTEL_SWATCHES = [
  '#FFF7ED', '#FDF2F8', '#ECFDF5', '#F5F3FF', '#FFF1F2',
  '#FEFCE8', '#EFF6FF', '#F7FEE7', '#FFFFFF',
];

@Component({
  selector: 'admin-home-sections-page',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="home-admin-page">
      <admin-page-header
        title="Customer Home Sections &amp; Categories"
        subtitle="Control what customers see on the Home Screen: Daily Needs, Gharghuti Businesses, Local Services &amp; Quick Category filters"
        breadcrumb="Console / Home Sections &amp; Tiles">
        <div actions>
          <button type="button" class="admin-btn btn-secondary btn-sm" (click)="refreshAll()">↻ Refresh</button>
          <button type="button" class="admin-btn btn-secondary btn-sm" (click)="seedDefaults()" [disabled]="seeding()">
            {{ seeding() ? 'Restoring...' : '✦ Restore Defaults' }}
          </button>
          @if (activeTab() === 'SECTIONS') {
            <button type="button" class="admin-btn btn-primary btn-sm" (click)="openCreateSectionModal()">+ New Home Section</button>
          } @else {
            <button type="button" class="admin-btn btn-primary btn-sm" (click)="openCreateCategoryModal()">+ New Category</button>
          }
        </div>
      </admin-page-header>

      <!-- KPI Strip -->
      <div class="kpi-strip">
        <div class="kpi-box purple">
          <span class="kpi-val">{{ sections().length }}</span>
          <span class="kpi-lbl">Home Sections</span>
        </div>
        <div class="kpi-box green">
          <span class="kpi-val">{{ activeSectionsCount() }}</span>
          <span class="kpi-lbl">Live Sections on Home</span>
        </div>
        <div class="kpi-box amber">
          <span class="kpi-val">{{ activeTilesCount() }} / {{ totalTilesCount() }}</span>
          <span class="kpi-lbl">Active Discovery Tiles</span>
        </div>
        <div class="kpi-box blue">
          <span class="kpi-val">{{ activeCategoriesCount() }} / {{ categories().length }}</span>
          <span class="kpi-lbl">Active Categories</span>
        </div>
      </div>

      @if (feedbackMsg()) {
        <div class="feedback-toast">{{ feedbackMsg() }}</div>
      }

      <!-- Mode Switcher Tabs -->
      <div class="mode-tabs">
        <button
          type="button"
          class="mode-tab"
          [class.active]="activeTab() === 'SECTIONS'"
          (click)="activeTab.set('SECTIONS')">
          🧩 Home Sections &amp; Tiles ({{ sections().length }})
        </button>
        <button
          type="button"
          class="mode-tab"
          [class.active]="activeTab() === 'CATEGORIES'"
          (click)="activeTab.set('CATEGORIES')">
          🏷️ Quick Categories Strip ({{ categories().length }})
        </button>
      </div>

      <!-- TAB 1: HOME SECTIONS & TILES -->
      @if (activeTab() === 'SECTIONS') {
        @if (loadingSections()) {
          <div class="empty-state">Loading Customer Home sections...</div>
        } @else if (sections().length === 0) {
          <div class="empty-state">
            <p>No Home sections found yet.</p>
            <button type="button" class="admin-btn btn-primary btn-sm" (click)="seedDefaults()">Restore Default Sections</button>
          </div>
        } @else {
          <div class="sections-stack">
            @for (sec of sections(); track sec.id) {
              <div class="section-panel" [class.paused-panel]="!sec.isActive">
                <div class="section-head">
                  <div class="sec-title-block">
                    <div class="sec-badges-row">
                      <span class="order-chip">#{{ sec.displayOrder }}</span>
                      <span class="layout-chip">{{ sec.layoutType }}</span>
                      <span class="status-chip" [class.live]="sec.isActive" [class.paused]="!sec.isActive">
                        {{ sec.isActive ? '● Active in App' : 'Paused' }}
                      </span>
                      <span class="count-chip">{{ (sec.items || []).length }} tiles</span>
                    </div>
                    <h3 class="sec-title">{{ sec.title }}</h3>
                    @if (sec.subtitle) {
                      <p class="sec-subtitle">{{ sec.subtitle }}</p>
                    }
                    @if (sec.layoutType === 'CTA_BANNER' && sec.ctaQuery) {
                      <p class="sec-meta">Tap Search Query: <code>{{ sec.ctaQuery }}</code></p>
                    }
                  </div>

                  <div class="sec-actions">
                    <button type="button" class="act-btn" (click)="moveSectionOrder(sec, -1)" title="Move section up">↑</button>
                    <button type="button" class="act-btn" (click)="moveSectionOrder(sec, 1)" title="Move section down">↓</button>
                    @if (sec.layoutType !== 'CTA_BANNER') {
                      <button type="button" class="act-btn primary" (click)="openCreateTileModal(sec)">+ Add Tile</button>
                    }
                    <button type="button" class="act-btn" (click)="openEditSectionModal(sec)">Edit Section</button>
                    <button
                      type="button"
                      class="act-btn"
                      [class.warn]="sec.isActive"
                      [class.success]="!sec.isActive"
                      (click)="toggleSectionActive(sec)">
                      {{ sec.isActive ? 'Pause' : 'Activate' }}
                    </button>
                    <button type="button" class="act-btn danger" (click)="deleteSection(sec)">Delete</button>
                  </div>
                </div>

                @if (sec.layoutType !== 'CTA_BANNER') {
                  <div class="tiles-grid">
                    @for (tile of sec.items || []; track tile.id) {
                      <div class="tile-card" [class.tile-paused]="!tile.isActive">
                        <div class="tile-top">
                          <div class="tile-thumb" [style.background]="tile.bgColor || '#F5F3FF'">
                            @if (tile.imageUrl) {
                              <img [src]="tile.imageUrl" [alt]="tile.label" />
                            } @else {
                              <span class="thumb-key">{{ tile.visualKey || tile.label.slice(0, 2) }}</span>
                            }
                          </div>
                          <div class="tile-info">
                            <div class="tile-name-row">
                              <span class="tile-order">#{{ tile.displayOrder }}</span>
                              <span class="tile-status-dot" [class.on]="tile.isActive" [title]="tile.isActive ? 'Active' : 'Paused'"></span>
                            </div>
                            <strong class="tile-label">{{ tile.label }}</strong>
                            <span class="tile-query">Search: <code>{{ tile.query }}</code></span>
                          </div>
                        </div>
                        <div class="tile-actions">
                          <button type="button" class="mini-btn" (click)="moveTileOrder(sec, tile, -1)" title="Move earlier">↑</button>
                          <button type="button" class="mini-btn" (click)="moveTileOrder(sec, tile, 1)" title="Move later">↓</button>
                          <button type="button" class="mini-btn" (click)="openEditTileModal(sec, tile)">Edit</button>
                          <button type="button" class="mini-btn" (click)="toggleTileActive(tile)">
                            {{ tile.isActive ? 'Hide' : 'Show' }}
                          </button>
                          <button type="button" class="mini-btn danger" (click)="deleteTile(sec, tile)">✕</button>
                        </div>
                      </div>
                    } @empty {
                      <div class="tiles-empty">
                        No tiles in this section yet. Click <strong>+ Add Tile</strong> above to add items.
                      </div>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }
      }

      <!-- TAB 2: QUICK CATEGORIES STRIP -->
      @if (activeTab() === 'CATEGORIES') {
        @if (loadingCategories()) {
          <div class="empty-state">Loading marketplace categories...</div>
        } @else {
          <div class="categories-grid">
            @for (cat of categories(); track cat.id) {
              <div class="cat-admin-card" [class.cat-paused]="cat.status !== 'ACTIVE'">
                <div class="cat-card-head">
                  <div class="cat-emoji-box" [style.background]="cat.bgColor || '#F3E8FF'">
                    @if (cat.imageUrl) {
                      <img [src]="cat.imageUrl" [alt]="cat.name" />
                    } @else {
                      <span>{{ cat.emoji }}</span>
                    }
                  </div>
                  <div class="cat-head-meta">
                    <div class="cat-badges">
                      <span class="order-chip">#{{ cat.displayOrder }}</span>
                      <span class="status-chip" [class.live]="cat.status === 'ACTIVE'" [class.paused]="cat.status !== 'ACTIVE'">
                        {{ cat.status }}
                      </span>
                      @if (cat.showOnHome) {
                        <span class="home-chip">On Home</span>
                      }
                    </div>
                    <h4 class="cat-title">{{ cat.name }}</h4>
                    <code class="cat-code">{{ cat.code }}</code>
                  </div>
                </div>

                @if (cat.description) {
                  <p class="cat-desc">{{ cat.description }}</p>
                }

                <div class="cat-rates">
                  <span>Commission: <strong>{{ cat.commissionPct }}%</strong></span>
                  <span>GST: <strong>{{ cat.gstSlabPct }}%</strong></span>
                </div>

                <div class="actions-bar">
                  <button type="button" class="act-btn" (click)="moveCategoryOrder(cat, -1)">↑</button>
                  <button type="button" class="act-btn" (click)="moveCategoryOrder(cat, 1)">↓</button>
                  <button type="button" class="act-btn primary" (click)="openEditCategoryModal(cat)">Edit</button>
                  <button type="button" class="act-btn" (click)="toggleCategoryHome(cat)">
                    {{ cat.showOnHome ? 'Hide Home' : 'Show Home' }}
                  </button>
                  <button
                    type="button"
                    class="act-btn"
                    [class.warn]="cat.status === 'ACTIVE'"
                    [class.success]="cat.status !== 'ACTIVE'"
                    (click)="toggleCategoryStatus(cat)">
                    {{ cat.status === 'ACTIVE' ? 'Pause' : 'Activate' }}
                  </button>
                  <button type="button" class="act-btn danger" (click)="deleteCategory(cat)">Delete</button>
                </div>
              </div>
            }
          </div>
        }
      }

      <!-- SECTION MODAL -->
      @if (sectionModalOpen()) {
        <div class="modal-overlay" (click)="closeSectionModal()">
          <div class="modal-dialog" (click)="$event.stopPropagation()">
            <div class="modal-head">
              <div>
                <h3>{{ editingSectionId() ? 'Edit Home Section' : 'Create Home Section' }}</h3>
                <p>Configure layout type, heading, and ordering on Customer Home</p>
              </div>
              <button type="button" class="close-x" (click)="closeSectionModal()">✕</button>
            </div>
            <form class="modal-form" (ngSubmit)="saveSection()">
              <div class="form-row-2">
                <label class="field">
                  <span>Section Title *</span>
                  <input type="text" [(ngModel)]="secForm.title" name="secTitle" required placeholder="e.g. What do you need today?" />
                </label>
                <label class="field">
                  <span>Layout Style *</span>
                  <select [(ngModel)]="secForm.layoutType" name="secLayout">
                    <option value="ICON_GRID">Daily Needs 3-Col Pastel Icons</option>
                    <option value="GHARGHUTI_GRID">Gharghuti Horizontal Thumbnail Cards</option>
                    <option value="PHOTO_GRID">More Local Services 3-Col Photo Grid</option>
                    <option value="CTA_BANNER">Full-Width CTA Banner Strip</option>
                  </select>
                </label>
              </div>
              <label class="field">
                <span>Subtitle (Optional)</span>
                <input type="text" [(ngModel)]="secForm.subtitle" name="secSubtitle" placeholder="e.g. Find nearby shops for your daily needs" />
              </label>
              <div class="form-row-3">
                <label class="field">
                  <span>View All Label</span>
                  <input type="text" [(ngModel)]="secForm.viewAllLabel" name="viewAllLabel" placeholder="View All" />
                </label>
                <label class="field">
                  <span>View All Route</span>
                  <input type="text" [(ngModel)]="secForm.viewAllRoute" name="viewAllRoute" placeholder="/discovery or /categories" />
                </label>
                <label class="field">
                  <span>View All / CTA Query</span>
                  <input type="text" [(ngModel)]="secForm.viewAllQuery" name="viewAllQuery" placeholder="optional search term" />
                </label>
              </div>
              @if (secForm.layoutType === 'CTA_BANNER') {
                <label class="field">
                  <span>Banner Tap Search Query</span>
                  <input type="text" [(ngModel)]="secForm.ctaQuery" name="ctaQuery" placeholder="plumber electrician carpenter service" />
                </label>
              }
              <div class="form-row-3">
                <label class="field">
                  <span>Display Order</span>
                  <input type="number" [(ngModel)]="secForm.displayOrder" name="secOrder" min="1" />
                </label>
                <label class="field">
                  <span>Accent Color</span>
                  <input type="text" [(ngModel)]="secForm.accentColor" name="secAccent" placeholder="#6D28D9" />
                </label>
                <label class="toggle-field">
                  <input type="checkbox" [(ngModel)]="secForm.isActive" name="secActive" />
                  <span>Active on Customer Home</span>
                </label>
              </div>
              <div class="modal-footer">
                <button type="button" class="admin-btn btn-secondary btn-sm" (click)="closeSectionModal()">Cancel</button>
                <button type="submit" class="admin-btn btn-primary btn-sm" [disabled]="saving() || !secForm.title">
                  {{ saving() ? 'Saving...' : 'Save Section' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- TILE MODAL -->
      @if (tileModalOpen()) {
        <div class="modal-overlay" (click)="closeTileModal()">
          <div class="modal-dialog" (click)="$event.stopPropagation()">
            <div class="modal-head">
              <div>
                <h3>{{ editingTileId() ? 'Edit Section Tile' : 'Add Tile to "' + tileSectionTitle() + '"' }}</h3>
                <p>Configure tile label, search query when tapped, and visual icon or photo</p>
              </div>
              <button type="button" class="close-x" (click)="closeTileModal()">✕</button>
            </div>
            <form class="modal-form" (ngSubmit)="saveTile()">
              <div class="form-row-2">
                <label class="field">
                  <span>Tile Label *</span>
                  <input type="text" [(ngModel)]="tileForm.label" name="tileLabel" required placeholder="e.g. Tea Time" />
                </label>
                <label class="field">
                  <span>Discovery Search Query *</span>
                  <input type="text" [(ngModel)]="tileForm.query" name="tileQuery" required placeholder="e.g. tea snacks" />
                </label>
              </div>
              <div class="form-row-2">
                <label class="field">
                  <span>Visual Type</span>
                  <select [(ngModel)]="tileForm.visualType" name="tileVisualType">
                    <option value="image">Custom Image URL (Photo)</option>
                    <option value="daily">Built-in Daily Need Icon</option>
                    <option value="category">Built-in Category Illustration</option>
                  </select>
                </label>
                <label class="field">
                  <span>Display Order</span>
                  <input type="number" [(ngModel)]="tileForm.displayOrder" name="tileOrder" min="1" />
                </label>
              </div>

              @if (tileForm.visualType === 'image') {
                <label class="field">
                  <span>Image URL (HTTPS photo)</span>
                  <input type="text" [(ngModel)]="tileForm.imageUrl" name="tileImage" placeholder="https://images.unsplash.com/..." />
                </label>
                @if (tileForm.imageUrl) {
                  <div class="img-preview-box">
                    <img [src]="tileForm.imageUrl" alt="Tile preview" />
                  </div>
                }
              } @else if (tileForm.visualType === 'daily') {
                <label class="field">
                  <span>Built-in Daily Icon Key</span>
                  <select [(ngModel)]="tileForm.visualKey" name="tileDailyKey">
                    @for (k of dailyVisualKeys; track k) {
                      <option [value]="k">{{ k }}</option>
                    }
                  </select>
                </label>
              } @else {
                <label class="field">
                  <span>Built-in Category Visual Key</span>
                  <select [(ngModel)]="tileForm.visualKey" name="tileCatKey">
                    @for (k of categoryVisualKeys; track k) {
                      <option [value]="k">{{ k }}</option>
                    }
                  </select>
                </label>
              }

              <div class="swatch-row">
                <span class="swatch-lbl">Card Background:</span>
                @for (sw of pastelSwatches; track sw) {
                  <button
                    type="button"
                    class="swatch-dot"
                    [style.background]="sw"
                    [class.selected]="tileForm.bgColor === sw"
                    (click)="tileForm.bgColor = sw"
                    [title]="sw"></button>
                }
                <input type="text" [(ngModel)]="tileForm.bgColor" name="tileBgColor" class="hex-input" />
              </div>

              <label class="toggle-field">
                <input type="checkbox" [(ngModel)]="tileForm.isActive" name="tileActive" />
                <span>Show tile in Customer App</span>
              </label>

              <div class="modal-footer">
                <button type="button" class="admin-btn btn-secondary btn-sm" (click)="closeTileModal()">Cancel</button>
                <button type="submit" class="admin-btn btn-primary btn-sm" [disabled]="saving() || !tileForm.label || !tileForm.query">
                  {{ saving() ? 'Saving...' : 'Save Tile' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- CATEGORY MODAL -->
      @if (catModalOpen()) {
        <div class="modal-overlay" (click)="closeCategoryModal()">
          <div class="modal-dialog" (click)="$event.stopPropagation()">
            <div class="modal-head">
              <div>
                <h3>{{ editingCategoryId() ? 'Edit Category' : 'Add Marketplace Category' }}</h3>
                <p>Categories appear in Customer Home Quick Filters, Explore Categories &amp; Admin Taxonomy</p>
              </div>
              <button type="button" class="close-x" (click)="closeCategoryModal()">✕</button>
            </div>
            <form class="modal-form" (ngSubmit)="saveCategory()">
              <div class="form-row-3">
                <label class="field">
                  <span>Emoji Icon</span>
                  <input type="text" [(ngModel)]="catForm.emoji" name="catEmoji" maxlength="4" />
                </label>
                <label class="field" style="grid-column: span 2;">
                  <span>Category Name *</span>
                  <input type="text" [(ngModel)]="catForm.name" name="catName" required placeholder="e.g. Organic Produce" />
                </label>
              </div>
              <div class="form-row-2">
                <label class="field">
                  <span>Taxonomy Code</span>
                  <input type="text" [(ngModel)]="catForm.code" name="catCode" placeholder="Auto-generated if empty" />
                </label>
                <label class="field">
                  <span>Custom Image URL (Optional)</span>
                  <input type="text" [(ngModel)]="catForm.imageUrl" name="catImage" placeholder="https://..." />
                </label>
              </div>
              <label class="field">
                <span>Short Description</span>
                <input type="text" [(ngModel)]="catForm.description" name="catDesc" placeholder="Short subtitle for Explore Categories page" />
              </label>
              <div class="form-row-3">
                <label class="field">
                  <span>Commission (%)</span>
                  <input type="number" step="0.5" [(ngModel)]="catForm.commissionPct" name="catComm" />
                </label>
                <label class="field">
                  <span>GST Slab (%)</span>
                  <select [(ngModel)]="catForm.gstSlabPct" name="catGst">
                    <option [ngValue]="0">0%</option>
                    <option [ngValue]="5">5%</option>
                    <option [ngValue]="12">12%</option>
                    <option [ngValue]="18">18%</option>
                  </select>
                </label>
                <label class="field">
                  <span>Order</span>
                  <input type="number" [(ngModel)]="catForm.displayOrder" name="catOrder" min="1" />
                </label>
              </div>
              <div class="swatch-row">
                <span class="swatch-lbl">Card Tint:</span>
                @for (sw of pastelSwatches; track sw) {
                  <button
                    type="button"
                    class="swatch-dot"
                    [style.background]="sw"
                    [class.selected]="catForm.bgColor === sw"
                    (click)="catForm.bgColor = sw"></button>
                }
                <input type="text" [(ngModel)]="catForm.bgColor" name="catBgColor" class="hex-input" />
              </div>
              <div class="form-row-2">
                <label class="toggle-field">
                  <input type="checkbox" [(ngModel)]="catForm.showOnHome" name="catHome" />
                  <span>Show in Home Quick Filters</span>
                </label>
                <label class="field">
                  <span>Status</span>
                  <select [(ngModel)]="catForm.status" name="catStatus">
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </label>
              </div>
              <div class="modal-footer">
                <button type="button" class="admin-btn btn-secondary btn-sm" (click)="closeCategoryModal()">Cancel</button>
                <button type="submit" class="admin-btn btn-primary btn-sm" [disabled]="saving() || !catForm.name">
                  {{ saving() ? 'Saving...' : 'Save Category' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .home-admin-page { display: flex; flex-direction: column; gap: 16px; padding-bottom: 40px; }
    .kpi-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; }
    .kpi-box {
      background: var(--admin-bg-surface, #fff); border: 1px solid var(--admin-border-subtle, #e2e8f0);
      border-radius: 12px; padding: 14px 16px; display: flex; flex-direction: column; gap: 4px;
      border-left: 4px solid #6366f1;
      &.green { border-left-color: #10b981; }
      &.amber { border-left-color: #f59e0b; }
      &.blue { border-left-color: #3b82f6; }
    }
    .kpi-val { font-size: 1.45rem; font-weight: 800; color: var(--admin-text-primary, #0f172a); }
    .kpi-lbl { font-size: 0.78rem; color: var(--admin-text-muted, #64748b); font-weight: 600; }

    .feedback-toast {
      background: #dcfce7; border: 1px solid #86efac; color: #166534;
      padding: 10px 14px; border-radius: 10px; font-weight: 600; font-size: 0.85rem;
    }

    .mode-tabs { display: flex; gap: 10px; flex-wrap: wrap; }
    .mode-tab {
      border: 1px solid #cbd5e1; background: #fff; color: #334155; border-radius: 10px;
      padding: 9px 16px; font-size: 0.86rem; font-weight: 700; cursor: pointer;
      &.active { background: #4f46e5; border-color: #4f46e5; color: #fff; box-shadow: 0 2px 6px rgba(79,70,229,0.25); }
    }

    .empty-state {
      background: #fff; border: 1px dashed #cbd5e1; border-radius: 14px;
      padding: 36px; text-align: center; color: #64748b; display: flex; flex-direction: column; gap: 12px; align-items: center;
    }

    .sections-stack { display: flex; flex-direction: column; gap: 18px; }
    .section-panel {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 18px;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04); display: flex; flex-direction: column; gap: 14px;
      &.paused-panel { opacity: 0.72; background: #f8fafc; }
    }
    .section-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; }
    .sec-title-block { display: flex; flex-direction: column; gap: 4px; }
    .sec-badges-row { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
    .order-chip { background: #eef2ff; color: #4338ca; padding: 2px 8px; border-radius: 6px; font-weight: 800; font-size: 0.72rem; }
    .layout-chip { background: #f3e8ff; color: #6b21a8; padding: 2px 8px; border-radius: 6px; font-weight: 700; font-size: 0.7rem; }
    .status-chip {
      padding: 2px 8px; border-radius: 9999px; font-size: 0.7rem; font-weight: 700;
      &.live { background: #dcfce7; color: #166534; }
      &.paused { background: #fef3c7; color: #92400e; }
    }
    .count-chip { background: #f1f5f9; color: #475569; padding: 2px 8px; border-radius: 6px; font-size: 0.7rem; font-weight: 700; }
    .home-chip { background: #dbeafe; color: #1d4ed8; padding: 2px 8px; border-radius: 6px; font-size: 0.7rem; font-weight: 700; }
    .sec-title { margin: 2px 0 0; font-size: 1.08rem; font-weight: 800; color: #0f172a; }
    .sec-subtitle { margin: 0; font-size: 0.82rem; color: #64748b; }
    .sec-meta { margin: 0; font-size: 0.78rem; color: #475569; }
    .sec-actions, .actions-bar { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }

    .act-btn {
      border: 1px solid #cbd5e1; background: #fff; color: #334155; border-radius: 8px;
      padding: 6px 10px; font-size: 0.76rem; font-weight: 700; cursor: pointer;
      &:hover { background: #f8fafc; }
      &.primary { background: #4f46e5; border-color: #4f46e5; color: #fff; }
      &.warn { color: #b45309; border-color: #fcd34d; background: #fffbeb; }
      &.success { color: #15803d; border-color: #86efac; background: #f0fdf4; }
      &.danger { color: #dc2626; border-color: #fecaca; background: #fef2f2; }
    }

    .tiles-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(235px, 1fr)); gap: 10px; }
    .tile-card {
      border: 1px solid #e2e8f0; border-radius: 12px; padding: 10px; background: #fff;
      display: flex; flex-direction: column; justify-content: space-between; gap: 8px;
      &.tile-paused { opacity: 0.55; background: #f8fafc; }
    }
    .tile-top { display: flex; gap: 10px; align-items: center; }
    .tile-thumb {
      width: 48px; height: 48px; border-radius: 10px; flex-shrink: 0; border: 1px solid #e2e8f0;
      display: flex; align-items: center; justify-content: center; overflow: hidden;
      img { width: 100%; height: 100%; object-fit: cover; }
      .thumb-key { font-size: 0.68rem; font-weight: 800; color: #5b21b6; text-align: center; padding: 2px; word-break: break-all; }
    }
    .tile-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .tile-name-row { display: flex; justify-content: space-between; align-items: center; }
    .tile-order { font-size: 0.68rem; font-weight: 800; color: #64748b; }
    .tile-status-dot { width: 8px; height: 8px; border-radius: 999px; background: #f59e0b; &.on { background: #10b981; } }
    .tile-label { font-size: 0.84rem; font-weight: 700; color: #0f172a; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tile-query { font-size: 0.7rem; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tile-actions { display: flex; gap: 4px; justify-content: flex-end; border-top: 1px solid #f1f5f9; padding-top: 6px; }
    .mini-btn {
      border: 1px solid #cbd5e1; background: #fff; border-radius: 6px; padding: 3px 7px; font-size: 0.7rem; font-weight: 700; cursor: pointer;
      &.danger { color: #dc2626; border-color: #fecaca; }
    }
    .tiles-empty { grid-column: 1 / -1; text-align: center; padding: 18px; color: #64748b; font-size: 0.84rem; }

    .categories-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 14px; }
    .cat-admin-card {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px;
      display: flex; flex-direction: column; gap: 10px;
      &.cat-paused { opacity: 0.65; background: #f8fafc; }
    }
    .cat-card-head { display: flex; gap: 12px; align-items: center; }
    .cat-emoji-box {
      width: 52px; height: 52px; border-radius: 12px; display: flex; align-items: center; justify-content: center;
      font-size: 1.6rem; overflow: hidden; flex-shrink: 0; border: 1px solid #e2e8f0;
      img { width: 100%; height: 100%; object-fit: cover; }
    }
    .cat-head-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
    .cat-badges { display: flex; gap: 5px; flex-wrap: wrap; }
    .cat-title { margin: 0; font-size: 0.96rem; font-weight: 800; color: #0f172a; }
    .cat-code { font-size: 0.72rem; color: #64748b; }
    .cat-desc { margin: 0; font-size: 0.78rem; color: #475569; line-height: 1.35; }
    .cat-rates { display: flex; gap: 14px; font-size: 0.78rem; color: #334155; background: #f8fafc; padding: 6px 10px; border-radius: 8px; }

    .modal-overlay {
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55); display: flex; align-items: center;
      justify-content: center; z-index: 1000; padding: 16px;
    }
    .modal-dialog {
      background: #fff; border-radius: 16px; width: 100%; max-width: 680px; max-height: 92vh; overflow-y: auto;
      padding: 20px; box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25); display: flex; flex-direction: column; gap: 14px;
    }
    .modal-head {
      display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;
      h3 { margin: 0; font-size: 1.08rem; font-weight: 800; }
      p { margin: 2px 0 0; font-size: 0.78rem; color: #64748b; }
    }
    .close-x { border: none; background: #f1f5f9; width: 30px; height: 30px; border-radius: 999px; cursor: pointer; font-weight: 700; }
    .modal-form { display: flex; flex-direction: column; gap: 12px; }
    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .form-row-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; }
    .field {
      display: flex; flex-direction: column; gap: 4px;
      span { font-size: 0.76rem; font-weight: 700; color: #334155; }
      input, select { border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 10px; font-size: 0.85rem; }
    }
    .toggle-field { display: flex; align-items: center; gap: 8px; font-size: 0.84rem; font-weight: 700; color: #0f172a; padding-top: 10px; }
    .swatch-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .swatch-lbl { font-size: 0.76rem; font-weight: 700; color: #334155; margin-right: 4px; }
    .swatch-dot {
      width: 24px; height: 24px; border-radius: 999px; border: 2px solid #cbd5e1; cursor: pointer;
      &.selected { border-color: #4f46e5; transform: scale(1.1); }
    }
    .hex-input { width: 92px; border: 1px solid #cbd5e1; border-radius: 8px; padding: 4px 8px; font-size: 0.78rem; }
    .img-preview-box {
      width: 110px; height: 80px; border-radius: 10px; overflow: hidden; border: 1px solid #cbd5e1;
      img { width: 100%; height: 100%; object-fit: cover; }
    }
    .modal-footer { display: flex; justify-content: flex-end; gap: 8px; border-top: 1px solid #e2e8f0; padding-top: 12px; }
  `],
})
export class HomeSectionsPageComponent implements OnInit {
  private readonly api = inject(AdminApiClient);

  readonly activeTab = signal<'SECTIONS' | 'CATEGORIES'>('SECTIONS');
  readonly sections = signal<HomeSectionAdmin[]>([]);
  readonly categories = signal<MarketplaceCategoryAdmin[]>([]);
  readonly loadingSections = signal<boolean>(true);
  readonly loadingCategories = signal<boolean>(true);
  readonly saving = signal<boolean>(false);
  readonly seeding = signal<boolean>(false);
  readonly feedbackMsg = signal<string | null>(null);

  readonly activeSectionsCount = computed(() => this.sections().filter((s) => s.isActive).length);
  readonly totalTilesCount = computed(() => this.sections().reduce((sum, s) => sum + (s.items?.length || 0), 0));
  readonly activeTilesCount = computed(() =>
    this.sections().reduce((sum, s) => sum + (s.items?.filter((i) => i.isActive).length || 0), 0)
  );
  readonly activeCategoriesCount = computed(() => this.categories().filter((c) => c.status === 'ACTIVE').length);

  readonly dailyVisualKeys = DAILY_VISUAL_KEYS;
  readonly categoryVisualKeys = CATEGORY_VISUAL_KEYS;
  readonly pastelSwatches = PASTEL_SWATCHES;

  // Section modal state
  readonly sectionModalOpen = signal<boolean>(false);
  readonly editingSectionId = signal<string | null>(null);
  secForm: any = {};

  // Tile modal state
  readonly tileModalOpen = signal<boolean>(false);
  readonly editingTileId = signal<string | null>(null);
  readonly tileSectionId = signal<string>('');
  readonly tileSectionTitle = signal<string>('');
  tileForm: any = {};

  // Category modal state
  readonly catModalOpen = signal<boolean>(false);
  readonly editingCategoryId = signal<string | null>(null);
  catForm: any = {};

  ngOnInit(): void {
    this.refreshAll();
  }

  refreshAll(): void {
    this.loadSections();
    this.loadCategories();
  }

  private flash(msg: string): void {
    this.feedbackMsg.set(msg);
    setTimeout(() => this.feedbackMsg.set(null), 3500);
  }

  loadSections(): void {
    this.loadingSections.set(true);
    this.api.get<any>(AdminEndpoints.HOME_SECTIONS).subscribe({
      next: (res) => {
        const items = res?.data?.items || (Array.isArray(res?.data) ? res.data : []);
        this.sections.set(items);
        this.loadingSections.set(false);
      },
      error: () => this.loadingSections.set(false),
    });
  }

  loadCategories(): void {
    this.loadingCategories.set(true);
    this.api.get<any>(AdminEndpoints.MARKETPLACE_CATEGORIES, { limit: 100 }).subscribe({
      next: (res) => {
        const items = res?.data?.items || (Array.isArray(res?.data) ? res.data : []);
        this.categories.set(items);
        this.loadingCategories.set(false);
      },
      error: () => this.loadingCategories.set(false),
    });
  }

  seedDefaults(): void {
    this.seeding.set(true);
    this.api.post<any>(AdminEndpoints.HOME_SECTIONS_SEED_DEFAULTS, {}).subscribe({
      next: (res) => {
        this.seeding.set(false);
        const s = res?.data?.addedSections ?? 0;
        const t = res?.data?.addedTiles ?? 0;
        this.flash(`Defaults synced (${s} sections, ${t} tiles added).`);
        this.loadSections();
      },
      error: () => this.seeding.set(false),
    });
  }

  // --- Section CRUD ---
  openCreateSectionModal(): void {
    this.editingSectionId.set(null);
    this.secForm = {
      title: '',
      subtitle: '',
      layoutType: 'PHOTO_GRID',
      viewAllLabel: 'View All',
      viewAllRoute: '/categories',
      viewAllQuery: '',
      ctaQuery: '',
      accentColor: '#6D28D9',
      displayOrder: this.sections().length + 1,
      isActive: true,
    };
    this.sectionModalOpen.set(true);
  }

  openEditSectionModal(sec: HomeSectionAdmin): void {
    this.editingSectionId.set(sec.id);
    this.secForm = {
      title: sec.title,
      subtitle: sec.subtitle || '',
      layoutType: sec.layoutType,
      viewAllLabel: sec.viewAllLabel || '',
      viewAllRoute: sec.viewAllRoute || '',
      viewAllQuery: sec.viewAllQuery || '',
      ctaQuery: sec.ctaQuery || '',
      accentColor: sec.accentColor || '#6D28D9',
      displayOrder: sec.displayOrder,
      isActive: sec.isActive,
    };
    this.sectionModalOpen.set(true);
  }

  closeSectionModal(): void {
    this.sectionModalOpen.set(false);
  }

  saveSection(): void {
    if (!this.secForm.title) return;
    this.saving.set(true);
    const id = this.editingSectionId();
    const obs = id
      ? this.api.put<any>(AdminEndpoints.HOME_SECTION_BY_ID(id), this.secForm)
      : this.api.post<any>(AdminEndpoints.HOME_SECTIONS, this.secForm);

    obs.subscribe({
      next: () => {
        this.saving.set(false);
        this.sectionModalOpen.set(false);
        this.flash(id ? 'Section updated on Customer Home.' : 'New Home section created.');
        this.loadSections();
      },
      error: () => this.saving.set(false),
    });
  }

  toggleSectionActive(sec: HomeSectionAdmin): void {
    this.api.put<any>(AdminEndpoints.HOME_SECTION_BY_ID(sec.id), { isActive: !sec.isActive }).subscribe({
      next: () => {
        this.flash(`Section "${sec.title}" ${sec.isActive ? 'paused' : 'activated'}.`);
        this.loadSections();
      },
    });
  }

  moveSectionOrder(sec: HomeSectionAdmin, delta: number): void {
    const nextOrder = Math.max(1, (sec.displayOrder || 1) + delta);
    this.api.put<any>(AdminEndpoints.HOME_SECTION_BY_ID(sec.id), { displayOrder: nextOrder }).subscribe({
      next: () => this.loadSections(),
    });
  }

  deleteSection(sec: HomeSectionAdmin): void {
    if (!confirm(`Delete Home section "${sec.title}" and all its tiles?`)) return;
    this.api.delete<any>(AdminEndpoints.HOME_SECTION_BY_ID(sec.id)).subscribe({
      next: () => {
        this.flash(`Section "${sec.title}" deleted.`);
        this.loadSections();
      },
    });
  }

  // --- Tile CRUD ---
  openCreateTileModal(sec: HomeSectionAdmin): void {
    this.editingTileId.set(null);
    this.tileSectionId.set(sec.id);
    this.tileSectionTitle.set(sec.title);
    const defaultVisual = sec.layoutType === 'ICON_GRID' ? 'daily' : 'image';
    this.tileForm = {
      label: '',
      query: '',
      bgColor: sec.layoutType === 'PHOTO_GRID' ? '#FFFFFF' : '#F5F3FF',
      visualType: defaultVisual,
      visualKey: defaultVisual === 'daily' ? 'tea' : '',
      imageUrl: '',
      displayOrder: (sec.items?.length || 0) + 1,
      isActive: true,
    };
    this.tileModalOpen.set(true);
  }

  openEditTileModal(sec: HomeSectionAdmin, tile: HomeSectionTileAdmin): void {
    this.editingTileId.set(tile.id);
    this.tileSectionId.set(sec.id);
    this.tileSectionTitle.set(sec.title);
    this.tileForm = {
      label: tile.label,
      query: tile.query,
      bgColor: tile.bgColor || '#F5F3FF',
      visualType: tile.visualType || 'image',
      visualKey: tile.visualKey || '',
      imageUrl: tile.imageUrl || '',
      displayOrder: tile.displayOrder,
      isActive: tile.isActive,
    };
    this.tileModalOpen.set(true);
  }

  closeTileModal(): void {
    this.tileModalOpen.set(false);
  }

  saveTile(): void {
    if (!this.tileForm.label || !this.tileForm.query) return;
    this.saving.set(true);
    const tileId = this.editingTileId();
    const obs = tileId
      ? this.api.put<any>(AdminEndpoints.HOME_SECTION_ITEM_BY_ID(tileId), this.tileForm)
      : this.api.post<any>(AdminEndpoints.HOME_SECTION_ITEMS(this.tileSectionId()), this.tileForm);

    obs.subscribe({
      next: () => {
        this.saving.set(false);
        this.tileModalOpen.set(false);
        this.flash(tileId ? 'Tile updated.' : 'Tile added to section.');
        this.loadSections();
      },
      error: () => this.saving.set(false),
    });
  }

  toggleTileActive(tile: HomeSectionTileAdmin): void {
    this.api.put<any>(AdminEndpoints.HOME_SECTION_ITEM_BY_ID(tile.id), { isActive: !tile.isActive }).subscribe({
      next: () => {
        this.flash(`Tile "${tile.label}" ${tile.isActive ? 'hidden' : 'shown'}.`);
        this.loadSections();
      },
    });
  }

  moveTileOrder(_sec: HomeSectionAdmin, tile: HomeSectionTileAdmin, delta: number): void {
    const nextOrder = Math.max(1, (tile.displayOrder || 1) + delta);
    this.api.put<any>(AdminEndpoints.HOME_SECTION_ITEM_BY_ID(tile.id), { displayOrder: nextOrder }).subscribe({
      next: () => this.loadSections(),
    });
  }

  deleteTile(_sec: HomeSectionAdmin, tile: HomeSectionTileAdmin): void {
    if (!confirm(`Delete tile "${tile.label}"?`)) return;
    this.api.delete<any>(AdminEndpoints.HOME_SECTION_ITEM_BY_ID(tile.id)).subscribe({
      next: () => {
        this.flash(`Tile "${tile.label}" deleted.`);
        this.loadSections();
      },
    });
  }

  // --- Category CRUD ---
  openCreateCategoryModal(): void {
    this.editingCategoryId.set(null);
    this.catForm = {
      name: '',
      code: '',
      emoji: '📦',
      imageUrl: '',
      bgColor: '#F3E8FF',
      description: '',
      commissionPct: 5,
      gstSlabPct: 5,
      showOnHome: true,
      displayOrder: this.categories().length + 1,
      status: 'ACTIVE',
    };
    this.catModalOpen.set(true);
  }

  openEditCategoryModal(cat: MarketplaceCategoryAdmin): void {
    this.editingCategoryId.set(cat.id);
    this.catForm = { ...cat };
    this.catModalOpen.set(true);
  }

  closeCategoryModal(): void {
    this.catModalOpen.set(false);
  }

  saveCategory(): void {
    if (!this.catForm.name) return;
    this.saving.set(true);
    const id = this.editingCategoryId();
    const obs = id
      ? this.api.put<any>(AdminEndpoints.MARKETPLACE_CATEGORY_BY_ID(id), this.catForm)
      : this.api.post<any>(AdminEndpoints.MARKETPLACE_CATEGORIES, this.catForm);

    obs.subscribe({
      next: () => {
        this.saving.set(false);
        this.catModalOpen.set(false);
        this.flash(id ? 'Category updated.' : 'Category created.');
        this.loadCategories();
      },
      error: () => this.saving.set(false),
    });
  }

  toggleCategoryHome(cat: MarketplaceCategoryAdmin): void {
    this.api.put<any>(AdminEndpoints.MARKETPLACE_CATEGORY_BY_ID(cat.id), { showOnHome: !cat.showOnHome }).subscribe({
      next: () => {
        this.flash(`"${cat.name}" ${cat.showOnHome ? 'removed from' : 'added to'} Home quick filters.`);
        this.loadCategories();
      },
    });
  }

  toggleCategoryStatus(cat: MarketplaceCategoryAdmin): void {
    const nextStatus = cat.status === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE';
    this.api.patch<any>(`${AdminEndpoints.MARKETPLACE_CATEGORY_BY_ID(cat.id)}/status`, { status: nextStatus }).subscribe({
      next: () => {
        this.flash(`"${cat.name}" set to ${nextStatus}.`);
        this.loadCategories();
      },
    });
  }

  moveCategoryOrder(cat: MarketplaceCategoryAdmin, delta: number): void {
    const nextOrder = Math.max(1, (cat.displayOrder || 1) + delta);
    this.api.put<any>(AdminEndpoints.MARKETPLACE_CATEGORY_BY_ID(cat.id), { displayOrder: nextOrder }).subscribe({
      next: () => this.loadCategories(),
    });
  }

  deleteCategory(cat: MarketplaceCategoryAdmin): void {
    if (!confirm(`Delete category "${cat.name}"?`)) return;
    this.api.delete<any>(AdminEndpoints.MARKETPLACE_CATEGORY_BY_ID(cat.id)).subscribe({
      next: () => {
        this.flash(`Category "${cat.name}" deleted.`);
        this.loadCategories();
      },
    });
  }
}
