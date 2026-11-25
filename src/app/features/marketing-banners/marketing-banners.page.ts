import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';
import { PageHeaderComponent } from '@nukkadnow/admin-ui';

export interface MarketingBanner {
  id: string;
  title: string;
  highlightText?: string | null;
  subtitle: string;
  badgeText?: string | null;
  ctaLabel: string;
  actionType: 'DISCOVERY' | 'CATEGORY' | 'MERCHANT' | 'PRODUCT' | 'URL' | string;
  actionTarget?: string | null;
  visualIcons: string;
  imageUrl?: string | null;
  bgGradient: string;
  textColor: string;
  highlightColor: string;
  cityCode: string;
  displayOrder: number;
  isActive: boolean;
  clickCount: number;
  impressionCount: number;
  createdAt?: string;
}

interface ThemePreset {
  name: string;
  bgGradient: string;
  highlightColor: string;
}

@Component({
  selector: 'admin-marketing-banners-page',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="marketing-page">
      <admin-page-header
        title="Marketing &amp; Hero Banners"
        subtitle="Manage home screen promotional carousel slides, CTAs, city targeting, and live click performance"
        breadcrumb="Console / Marketing &amp; Banners">
        <div actions>
          <button type="button" class="admin-btn btn-secondary btn-sm" (click)="loadBanners()">↻ Refresh</button>
          <button type="button" class="admin-btn btn-primary btn-sm" (click)="openCreateModal()">+ New Campaign Banner</button>
        </div>
      </admin-page-header>

      <!-- KPI Summary Row -->
      <div class="kpi-strip">
        <div class="kpi-box purple">
          <span class="kpi-val">{{ summary().total }}</span>
          <span class="kpi-lbl">Total Campaigns</span>
        </div>
        <div class="kpi-box green">
          <span class="kpi-val">{{ summary().active }}</span>
          <span class="kpi-lbl">Live on Home Carousel</span>
        </div>
        <div class="kpi-box amber">
          <span class="kpi-val">{{ summary().paused }}</span>
          <span class="kpi-lbl">Paused Slides</span>
        </div>
        <div class="kpi-box blue">
          <span class="kpi-val">{{ summary().totalClicks }}</span>
          <span class="kpi-lbl">Total Customer Clicks</span>
        </div>
      </div>

      @if (feedbackMsg()) {
        <div class="feedback-toast">{{ feedbackMsg() }}</div>
      }

      <!-- Filter Strip -->
      <div class="filter-bar">
        <div class="tabs-row">
          <button type="button" class="tab-pill" [class.active]="statusFilter() === 'ALL'" (click)="statusFilter.set('ALL')">
            All ({{ banners().length }})
          </button>
          <button type="button" class="tab-pill" [class.active]="statusFilter() === 'ACTIVE'" (click)="statusFilter.set('ACTIVE')">
            Active
          </button>
          <button type="button" class="tab-pill" [class.active]="statusFilter() === 'PAUSED'" (click)="statusFilter.set('PAUSED')">
            Paused
          </button>
        </div>
        <select class="city-filter" [ngModel]="cityFilter()" (ngModelChange)="cityFilter.set($event)">
          <option value="ALL">All Cities</option>
          <option value="IN-MH-AKL">Akola (IN-MH-AKL)</option>
          <option value="IN-MH-NGP">Nagpur (IN-MH-NGP)</option>
          <option value="IN-MH-PUN">Pune (IN-MH-PUN)</option>
          <option value="IN-MH-AMR">Amravati (IN-MH-AMR)</option>
        </select>
      </div>

      <!-- Campaigns Grid -->
      @if (loading()) {
        <div class="empty-state">Loading marketing banners...</div>
      } @else if (filteredBanners().length === 0) {
        <div class="empty-state">
          No marketing banners match the current filter. Click <strong>+ New Campaign Banner</strong> to launch one.
        </div>
      } @else {
        <div class="campaigns-list">
          @for (b of filteredBanners(); track b.id; let idx = $index) {
            <div class="campaign-card" [class.is-paused]="!b.isActive">
              <!-- Mini Hero Card Preview -->
              <div class="mini-preview" [style.background]="b.bgGradient" [style.color]="b.textColor || '#fff'">
                <div class="mini-left">
                  @if (b.badgeText) {
                    <span class="mini-badge">{{ b.badgeText }}</span>
                  }
                  <div class="mini-headline">
                    {{ b.title }}
                    @if (b.highlightText) {
                      <span [style.color]="b.highlightColor || '#fbbf24'"> {{ b.highlightText }}</span>
                    }
                  </div>
                  <div class="mini-sub">{{ b.subtitle }}</div>
                  <span class="mini-cta">{{ b.ctaLabel }} →</span>
                </div>
                <div class="mini-art">
                  @if (b.imageUrl) {
                    <img [src]="b.imageUrl" [alt]="b.title" class="mini-img" />
                  } @else {
                    <span>{{ b.visualIcons }}</span>
                  }
                </div>
              </div>

              <!-- Meta & Controls -->
              <div class="campaign-meta-col">
                <div class="meta-top-row">
                  <span class="order-chip">Slide #{{ b.displayOrder }}</span>
                  <span class="status-chip" [class.live]="b.isActive" [class.paused]="!b.isActive">
                    {{ b.isActive ? '● Active in App' : 'Paused' }}
                  </span>
                  <span class="scope-chip">📍 {{ b.cityCode === 'ALL' ? 'All Cities' : b.cityCode }}</span>
                </div>

                <div class="target-info">
                  <strong>Destination:</strong> {{ b.actionType }} → <code>{{ b.actionTarget || '/discovery' }}</code>
                </div>

                <div class="metrics-inline">
                  <span>👆 <strong>{{ b.clickCount }}</strong> clicks</span>
                  <span>👁️ <strong>{{ b.impressionCount }}</strong> views</span>
                </div>

                <div class="actions-bar">
                  <button type="button" class="act-btn" (click)="moveOrder(b, -1)" title="Move earlier in carousel">↑ Up</button>
                  <button type="button" class="act-btn" (click)="moveOrder(b, 1)" title="Move later in carousel">↓ Down</button>
                  <button type="button" class="act-btn primary" (click)="openEditModal(b)">Edit</button>
                  <button type="button" class="act-btn" [class.warn]="b.isActive" [class.success]="!b.isActive" (click)="toggleActive(b)">
                    {{ b.isActive ? 'Pause' : 'Activate' }}
                  </button>
                  <button type="button" class="act-btn danger" (click)="deleteBanner(b)">Delete</button>
                </div>
              </div>
            </div>
          }
        </div>
      }

      <!-- Create / Edit Campaign Modal with Live Phone Preview -->
      @if (modalOpen()) {
        <div class="modal-overlay" (click)="closeModal()">
          <div class="modal-dialog" (click)="$event.stopPropagation()">
            <div class="modal-head">
              <div>
                <h3>{{ editingId() ? 'Edit Marketing Banner' : 'Create Marketing Banner' }}</h3>
                <p>Changes go live immediately on the Customer App home screen carousel</p>
              </div>
              <button type="button" class="close-x" (click)="closeModal()">✕</button>
            </div>

            <div class="modal-grid">
              <!-- Form Column -->
              <form class="form-col" (ngSubmit)="saveBanner()">
                <div class="form-row-2">
                  <label class="field">
                    <span>Headline *</span>
                    <input type="text" [(ngModel)]="form.title" name="title" placeholder="e.g. Monsoon Mega" required />
                  </label>
                  <label class="field">
                    <span>Highlight Word (Gold)</span>
                    <input type="text" [(ngModel)]="form.highlightText" name="highlightText" placeholder="e.g. Savings" />
                  </label>
                </div>

                <label class="field">
                  <span>Subtitle *</span>
                  <input type="text" [(ngModel)]="form.subtitle" name="subtitle" placeholder="Short promotional copy..." required />
                </label>

                <div class="form-row-2">
                  <label class="field">
                    <span>Top Pill Badge</span>
                    <input type="text" [(ngModel)]="form.badgeText" name="badgeText" placeholder="e.g. LIMITED OFFER" />
                  </label>
                  <label class="field">
                    <span>CTA Button Label</span>
                    <input type="text" [(ngModel)]="form.ctaLabel" name="ctaLabel" placeholder="Explore Shops" />
                  </label>
                </div>

                <div class="form-row-2">
                  <label class="field">
                    <span>Click Destination</span>
                    <select [(ngModel)]="form.actionType" name="actionType" (ngModelChange)="onActionTypeChange($event)">
                      <option value="DISCOVERY">Nearby Shops (/discovery)</option>
                      <option value="CATEGORY">Categories (/categories)</option>
                      <option value="MERCHANT">Specific Store (/merchant/:id)</option>
                      <option value="PRODUCT">Specific Product (/product/:id)</option>
                      <option value="URL">Custom App Route (/...)</option>
                    </select>
                  </label>

                  <label class="field">
                    <span>Target Route / ID</span>
                    @if (form.actionType === 'MERCHANT' && outletOptions().length > 0) {
                      <select [(ngModel)]="form.actionTarget" name="actionTarget">
                        @for (o of outletOptions(); track o.id) {
                          <option [value]="'/merchant/' + o.id">{{ o.name }} ({{ o.city }})</option>
                        }
                      </select>
                    } @else {
                      <input type="text" [(ngModel)]="form.actionTarget" name="actionTarget" placeholder="/discovery" />
                    }
                  </label>
                </div>

                <div class="form-row-2">
                  <label class="field">
                    <span>Emoji Artwork Strip</span>
                    <input type="text" [(ngModel)]="form.visualIcons" name="visualIcons" placeholder="🧺 🍅 🥬 🥖 🥛" />
                  </label>
                  <label class="field">
                    <span>Custom Image URL (Optional)</span>
                    <input type="text" [(ngModel)]="form.imageUrl" name="imageUrl" placeholder="https://..." />
                  </label>
                </div>

                <div class="presets-row">
                  <span class="preset-lbl">Banner Theme:</span>
                  @for (p of themePresets; track p.name) {
                    <button
                      type="button"
                      class="preset-swatch"
                      [style.background]="p.bgGradient"
                      [class.selected]="form.bgGradient === p.bgGradient"
                      (click)="applyTheme(p)"
                      [title]="p.name">
                      {{ p.name }}
                    </button>
                  }
                </div>

                <div class="form-row-3">
                  <label class="field">
                    <span>Target City</span>
                    <select [(ngModel)]="form.cityCode" name="cityCode">
                      <option value="ALL">All Cities</option>
                      <option value="IN-MH-AKL">Akola</option>
                      <option value="IN-MH-NGP">Nagpur</option>
                      <option value="IN-MH-PUN">Pune</option>
                      <option value="IN-MH-AMR">Amravati</option>
                    </select>
                  </label>
                  <label class="field">
                    <span>Slide Order</span>
                    <input type="number" [(ngModel)]="form.displayOrder" name="displayOrder" min="1" />
                  </label>
                  <label class="toggle-field">
                    <input type="checkbox" [(ngModel)]="form.isActive" name="isActive" />
                    <span>Publish Live Now</span>
                  </label>
                </div>

                <div class="modal-footer">
                  <button type="button" class="admin-btn btn-secondary btn-sm" (click)="closeModal()">Cancel</button>
                  <button type="submit" class="admin-btn btn-primary btn-sm" [disabled]="saving() || !form.title || !form.subtitle">
                    {{ saving() ? 'Saving...' : (editingId() ? 'Save Changes' : 'Publish Campaign') }}
                  </button>
                </div>
              </form>

              <!-- Live Customer Preview Column -->
              <div class="preview-col">
                <span class="preview-heading">Customer Home Preview</span>
                <div class="phone-frame">
                  <div class="preview-hero-card" [style.background]="form.bgGradient" [style.color]="form.textColor || '#fff'">
                    <div class="prev-text-side">
                      @if (form.badgeText) {
                        <span class="prev-badge">{{ form.badgeText }}</span>
                      }
                      <h4 class="prev-headline">
                        {{ form.title || 'Shop Local Support' }}
                        @if (form.highlightText) {
                          <span [style.color]="form.highlightColor || '#fbbf24'"> {{ form.highlightText }}</span>
                        }
                      </h4>
                      <p class="prev-sub">{{ form.subtitle || 'Promotional subtitle appears here...' }}</p>
                      <span class="prev-cta">{{ form.ctaLabel || 'Explore Shops' }} →</span>
                    </div>
                    <div class="prev-art-side">
                      @if (form.imageUrl) {
                        <img [src]="form.imageUrl" alt="Banner artwork" class="prev-img" />
                      } @else {
                        <span class="prev-emojis">{{ form.visualIcons || '🧺 🍅 🥬' }}</span>
                      }
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .marketing-page { display: flex; flex-direction: column; gap: 16px; padding-bottom: 32px; }
    .kpi-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; }
    .kpi-box {
      background: var(--admin-bg-surface, #fff); border: 1px solid var(--admin-border-subtle, #e2e8f0);
      border-radius: 12px; padding: 14px 16px; display: flex; flex-direction: column; gap: 4px;
      border-left: 4px solid #6366f1;
      &.green { border-left-color: #10b981; }
      &.amber { border-left-color: #f59e0b; }
      &.blue { border-left-color: #3b82f6; }
    }
    .kpi-val { font-size: 1.5rem; font-weight: 800; color: var(--admin-text-primary, #0f172a); }
    .kpi-lbl { font-size: 0.78rem; color: var(--admin-text-muted, #64748b); font-weight: 600; }

    .feedback-toast {
      background: #dcfce7; border: 1px solid #86efac; color: #166534;
      padding: 10px 14px; border-radius: 10px; font-weight: 600; font-size: 0.85rem;
    }

    .filter-bar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
    .tabs-row { display: flex; gap: 8px; }
    .tab-pill {
      border: 1px solid var(--admin-border-default, #cbd5e1); background: var(--admin-bg-surface, #fff);
      color: var(--admin-text-secondary, #475569); border-radius: 9999px; padding: 6px 14px;
      font-size: 0.8rem; font-weight: 600; cursor: pointer;
      &.active { background: #ea580c; border-color: #ea580c; color: #fff; }
    }
    .city-filter {
      padding: 7px 12px; border-radius: 8px; border: 1px solid var(--admin-border-default, #cbd5e1);
      background: var(--admin-bg-surface, #fff); color: var(--admin-text-primary, #0f172a); font-size: 0.82rem;
    }

    .empty-state {
      padding: 36px; text-align: center; background: var(--admin-bg-surface, #fff);
      border: 1px dashed var(--admin-border-default, #cbd5e1); border-radius: 12px; color: var(--admin-text-muted, #64748b);
    }

    .campaigns-list { display: flex; flex-direction: column; gap: 12px; }
    .campaign-card {
      display: grid; grid-template-columns: minmax(290px, 380px) 1fr; gap: 16px;
      background: var(--admin-bg-surface, #fff); border: 1px solid var(--admin-border-subtle, #e2e8f0);
      border-radius: 14px; padding: 14px; align-items: center;
      &.is-paused { opacity: 0.78; }
      @media (max-width: 820px) { grid-template-columns: 1fr; }
    }

    .mini-preview {
      border-radius: 14px; padding: 14px 16px; display: flex; justify-content: space-between;
      align-items: center; gap: 10px; min-height: 118px;
    }
    .mini-left { display: flex; flex-direction: column; gap: 5px; flex: 1; }
    .mini-badge {
      align-self: flex-start; font-size: 0.62rem; font-weight: 800; letter-spacing: 0.04em;
      background: rgba(255, 255, 255, 0.2); padding: 2px 7px; border-radius: 9999px;
    }
    .mini-headline { font-size: 1rem; font-weight: 800; line-height: 1.2; }
    .mini-sub { font-size: 0.72rem; opacity: 0.9; line-height: 1.3; }
    .mini-cta {
      align-self: flex-start; margin-top: 2px; background: rgba(255, 255, 255, 0.18);
      border: 1px solid rgba(255, 255, 255, 0.35); padding: 3px 10px; border-radius: 9999px;
      font-size: 0.68rem; font-weight: 700;
    }
    .mini-art { font-size: 1.75rem; max-width: 90px; text-align: right; }
    .mini-img { width: 64px; height: 64px; object-fit: cover; border-radius: 10px; }

    .campaign-meta-col { display: flex; flex-direction: column; gap: 10px; }
    .meta-top-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .order-chip, .scope-chip {
      font-size: 0.72rem; font-weight: 700; padding: 3px 9px; border-radius: 9999px;
      background: #f1f5f9; color: #334155;
    }
    .status-chip {
      font-size: 0.72rem; font-weight: 700; padding: 3px 10px; border-radius: 9999px;
      &.live { background: #dcfce7; color: #166534; }
      &.paused { background: #fef3c7; color: #92400e; }
    }
    .target-info { font-size: 0.8rem; color: var(--admin-text-secondary, #475569); code { font-size: 0.76rem; } }
    .metrics-inline { display: flex; gap: 16px; font-size: 0.8rem; color: var(--admin-text-muted, #64748b); }
    .actions-bar { display: flex; flex-wrap: wrap; gap: 8px; }
    .act-btn {
      border: 1px solid var(--admin-border-default, #cbd5e1); background: var(--admin-bg-surface, #fff);
      color: var(--admin-text-primary, #0f172a); padding: 5px 11px; border-radius: 8px;
      font-size: 0.76rem; font-weight: 600; cursor: pointer;
      &.primary { background: #4f46e5; border-color: #4f46e5; color: #fff; }
      &.warn { background: #fef3c7; border-color: #fcd34d; color: #92400e; }
      &.success { background: #dcfce7; border-color: #86efac; color: #166534; }
      &.danger { background: #fee2e2; border-color: #fecaca; color: #991b1b; }
    }

    .modal-overlay {
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65); z-index: 1000;
      display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .modal-dialog {
      width: 100%; max-width: 860px; max-height: 92vh; overflow-y: auto;
      background: var(--admin-bg-surface, #fff); border-radius: 16px; padding: 20px;
      display: flex; flex-direction: column; gap: 16px; box-shadow: 0 25px 50px rgba(0, 0, 0, 0.25);
    }
    .modal-head {
      display: flex; justify-content: space-between; align-items: flex-start;
      h3 { margin: 0; font-size: 1.15rem; font-weight: 800; }
      p { margin: 3px 0 0; font-size: 0.8rem; color: var(--admin-text-muted, #64748b); }
    }
    .close-x {
      width: 30px; height: 30px; border-radius: 50%; border: 1px solid #cbd5e1;
      background: #f8fafc; cursor: pointer; font-weight: 700;
    }
    .modal-grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 18px; @media (max-width: 780px) { grid-template-columns: 1fr; } }
    .form-col { display: flex; flex-direction: column; gap: 10px; }
    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .form-row-3 { display: grid; grid-template-columns: 1fr 0.7fr auto; gap: 10px; align-items: end; }
    .field {
      display: flex; flex-direction: column; gap: 4px;
      span { font-size: 0.75rem; font-weight: 700; color: var(--admin-text-secondary, #475569); }
      input, select {
        padding: 7px 10px; border-radius: 8px; border: 1px solid var(--admin-border-default, #cbd5e1);
        font-size: 0.82rem; background: var(--admin-bg-surface, #fff); color: var(--admin-text-primary, #0f172a);
      }
    }
    .toggle-field { display: flex; align-items: center; gap: 6px; font-size: 0.8rem; font-weight: 700; padding-bottom: 8px; }
    .presets-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .preset-lbl { font-size: 0.75rem; font-weight: 700; color: #475569; }
    .preset-swatch {
      color: #fff; border: 2px solid transparent; border-radius: 9999px;
      padding: 4px 10px; font-size: 0.7rem; font-weight: 700; cursor: pointer;
      &.selected { border-color: #0f172a; transform: scale(1.04); }
    }
    .modal-footer { display: flex; justify-content: flex-end; gap: 10px; margin-top: 6px; }

    .preview-col { display: flex; flex-direction: column; gap: 8px; }
    .preview-heading { font-size: 0.76rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.04em; }
    .phone-frame {
      background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 14px;
    }
    .preview-hero-card {
      border-radius: 18px; padding: 16px; display: flex; justify-content: space-between;
      align-items: center; gap: 10px; min-height: 150px; box-shadow: 0 10px 24px rgba(46, 16, 101, 0.25);
    }
    .prev-text-side { display: flex; flex-direction: column; gap: 6px; flex: 1; }
    .prev-badge {
      align-self: flex-start; font-size: 0.65rem; font-weight: 800; background: rgba(255, 255, 255, 0.2);
      padding: 2px 8px; border-radius: 9999px;
    }
    .prev-headline { margin: 0; font-size: 1.15rem; font-weight: 800; line-height: 1.2; }
    .prev-sub { margin: 0; font-size: 0.75rem; opacity: 0.92; line-height: 1.35; }
    .prev-cta {
      align-self: flex-start; margin-top: 4px; background: rgba(255, 255, 255, 0.22);
      border: 1px solid rgba(255, 255, 255, 0.4); border-radius: 9999px; padding: 4px 12px;
      font-size: 0.72rem; font-weight: 700;
    }
    .prev-art-side { text-align: right; max-width: 110px; }
    .prev-emojis { font-size: 2rem; }
    .prev-img { width: 84px; height: 84px; object-fit: cover; border-radius: 12px; }
  `],
})
export class MarketingBannersPageComponent implements OnInit {
  private readonly api = inject(AdminApiClient);

  readonly loading = signal<boolean>(false);
  readonly saving = signal<boolean>(false);
  readonly banners = signal<MarketingBanner[]>([]);
  readonly summary = signal({ total: 0, active: 0, paused: 0, totalClicks: 0 });
  readonly statusFilter = signal<'ALL' | 'ACTIVE' | 'PAUSED'>('ALL');
  readonly cityFilter = signal<string>('ALL');
  readonly feedbackMsg = signal<string>('');
  readonly outletOptions = signal<Array<{ id: string; name: string; city: string }>>([]);

  readonly modalOpen = signal<boolean>(false);
  readonly editingId = signal<string | null>(null);

  readonly themePresets: ThemePreset[] = [
    { name: 'Nukkad Purple', bgGradient: 'linear-gradient(135deg, #4c1d95 0%, #2e1065 100%)', highlightColor: '#fbbf24' },
    { name: 'Fresh Emerald', bgGradient: 'linear-gradient(135deg, #065f46 0%, #047857 100%)', highlightColor: '#fde047' },
    { name: 'Sunset Orange', bgGradient: 'linear-gradient(135deg, #c2410c 0%, #7c2d12 100%)', highlightColor: '#fef08a' },
    { name: 'Royal Indigo', bgGradient: 'linear-gradient(135deg, #1e3a8a 0%, #312e81 100%)', highlightColor: '#38bdf8' },
    { name: 'Festive Rose', bgGradient: 'linear-gradient(135deg, #9d174d 0%, #500724 100%)', highlightColor: '#fde047' },
  ];

  form = this.blankForm();

  readonly filteredBanners = computed(() => {
    const sf = this.statusFilter();
    const cf = this.cityFilter();
    return this.banners().filter((b) => {
      if (sf === 'ACTIVE' && !b.isActive) return false;
      if (sf === 'PAUSED' && b.isActive) return false;
      if (cf !== 'ALL' && b.cityCode !== cf && b.cityCode !== 'ALL') return false;
      return true;
    });
  });

  ngOnInit(): void {
    this.loadBanners();
    this.loadOutlets();
  }

  private blankForm() {
    return {
      title: '',
      highlightText: '',
      subtitle: '',
      badgeText: 'FEATURED',
      ctaLabel: 'Explore Shops',
      actionType: 'DISCOVERY',
      actionTarget: '/discovery',
      visualIcons: '🧺 🍅 🥬 🥖 🥛',
      imageUrl: '',
      bgGradient: 'linear-gradient(135deg, #4c1d95 0%, #2e1065 100%)',
      textColor: '#ffffff',
      highlightColor: '#fbbf24',
      cityCode: 'ALL',
      displayOrder: 1,
      isActive: true,
    };
  }

  loadBanners(): void {
    this.loading.set(true);
    this.api.get<any>(AdminEndpoints.MARKETING_BANNERS).subscribe({
      next: (res) => {
        const payload = res?.data || res;
        this.banners.set(Array.isArray(payload?.items) ? payload.items : []);
        if (payload?.summary) this.summary.set(payload.summary);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  loadOutlets(): void {
    this.api.get<any>(AdminEndpoints.OUTLETS).subscribe({
      next: (res) => {
        const raw: any = res;
        const list = raw?.data?.items || raw?.data || raw?.items || [];
        if (Array.isArray(list)) {
          this.outletOptions.set(list.map((o: any) => ({ id: o.id, name: o.name, city: o.city || '' })));
        }
      },
      error: () => {},
    });
  }

  openCreateModal(): void {
    this.editingId.set(null);
    this.form = { ...this.blankForm(), displayOrder: this.banners().length + 1 };
    this.modalOpen.set(true);
  }

  openEditModal(b: MarketingBanner): void {
    this.editingId.set(b.id);
    this.form = {
      title: b.title,
      highlightText: b.highlightText || '',
      subtitle: b.subtitle,
      badgeText: b.badgeText || '',
      ctaLabel: b.ctaLabel || 'Explore Shops',
      actionType: b.actionType || 'DISCOVERY',
      actionTarget: b.actionTarget || '/discovery',
      visualIcons: b.visualIcons || '🧺 🍅 🥬',
      imageUrl: b.imageUrl || '',
      bgGradient: b.bgGradient,
      textColor: b.textColor || '#ffffff',
      highlightColor: b.highlightColor || '#fbbf24',
      cityCode: b.cityCode || 'ALL',
      displayOrder: b.displayOrder ?? 1,
      isActive: b.isActive,
    };
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
  }

  onActionTypeChange(type: string): void {
    if (type === 'DISCOVERY') this.form.actionTarget = '/discovery';
    else if (type === 'CATEGORY') this.form.actionTarget = '/categories';
    else if (type === 'MERCHANT' && this.outletOptions().length > 0) {
      this.form.actionTarget = `/merchant/${this.outletOptions()[0].id}`;
    } else if (type === 'PRODUCT') this.form.actionTarget = '/product/';
  }

  applyTheme(preset: ThemePreset): void {
    this.form.bgGradient = preset.bgGradient;
    this.form.highlightColor = preset.highlightColor;
  }

  saveBanner(): void {
    if (!this.form.title || !this.form.subtitle) return;
    this.saving.set(true);
    const id = this.editingId();
    const req$ = id
      ? this.api.put<any>(AdminEndpoints.MARKETING_BANNER_BY_ID(id), this.form)
      : this.api.post<any>(AdminEndpoints.MARKETING_BANNERS, this.form);

    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeModal();
        this.flash(id ? 'Campaign banner updated and synced live!' : 'New campaign banner published live!');
        this.loadBanners();
      },
      error: () => this.saving.set(false),
    });
  }

  toggleActive(b: MarketingBanner): void {
    this.api.put<any>(AdminEndpoints.MARKETING_BANNER_BY_ID(b.id), { isActive: !b.isActive }).subscribe({
      next: () => {
        this.flash(b.isActive ? `Paused "${b.title}" banner.` : `Activated "${b.title}" banner on Customer Home.`);
        this.loadBanners();
      },
      error: () => {},
    });
  }

  moveOrder(b: MarketingBanner, delta: number): void {
    const nextOrder = Math.max(1, (b.displayOrder || 1) + delta);
    this.api.put<any>(AdminEndpoints.MARKETING_BANNER_BY_ID(b.id), { displayOrder: nextOrder }).subscribe({
      next: () => this.loadBanners(),
      error: () => {},
    });
  }

  deleteBanner(b: MarketingBanner): void {
    this.api.delete<any>(AdminEndpoints.MARKETING_BANNER_BY_ID(b.id)).subscribe({
      next: () => {
        this.flash(`Deleted "${b.title}" campaign banner.`);
        this.loadBanners();
      },
      error: () => {},
    });
  }

  private flash(msg: string): void {
    this.feedbackMsg.set(msg);
    setTimeout(() => this.feedbackMsg.set(''), 4000);
  }
}
