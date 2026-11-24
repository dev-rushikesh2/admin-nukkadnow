import { Component, Output, EventEmitter, inject, ChangeDetectionStrategy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AdminSessionService } from '../../core/auth/session.service';
import { StepUpAuthService } from '../../core/auth/step-up-auth.service';
import { AdminThemeService } from '../../core/theme/theme.service';

@Component({
  selector: 'admin-topbar',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="admin-topbar">
      <!-- Left: Hamburger toggle + Universal Search -->
      <div class="topbar-left">
        <button type="button" class="sidebar-toggle-btn" (click)="toggleSidebar.emit()" title="Toggle Sidebar">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        </button>

        <button type="button" class="command-search-trigger" (click)="openCommandSearch.emit()">
          <span class="search-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </span>
          <span class="search-placeholder">Search merchants, orders, customers, applications...</span>
          <kbd class="search-shortcut">Ctrl + K</kbd>
        </button>
      </div>

      <!-- Right: Filters, Scope, Notifications, Operator Profile -->
      <div class="topbar-right">
        <!-- Date Range Filter Pill matching screenshots -->
        <div class="topbar-dropdown-pill date-filter-pill" title="Filter by date range">
          <span class="pill-icon">📅</span>
          <span class="pill-label">{{ selectedDateRange() }}</span>
          <span class="pill-chevron">⌄</span>
        </div>

        <!-- Geographic Territory Selector Pill matching screenshots -->
        <div class="topbar-dropdown-pill city-filter-pill" title="Filter territory scope">
          @if (sessionService.geoAssignment(); as geo) {
            <span class="pill-icon">📍</span>
            <span class="pill-label">{{ geo.cityName }}</span>
          } @else {
            <span class="pill-icon">📍</span>
            <span class="pill-label">All Cities</span>
          }
          <span class="pill-chevron">⌄</span>
        </div>

        @if (stepUpService.hasElevatedPrivilege()) {
          <div class="security-indicator elevated" title="Elevated privilege active">
            <span class="indicator-dot"></span>
            <span class="indicator-label">Step-Up MFA</span>
          </div>
        }

        <!-- Notification Bell with Alert Dot -->
        <button type="button" class="topbar-icon-btn notification-btn" title="Operational Alerts & Notifications">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
          </svg>
          <span class="notification-badge-dot"></span>
        </button>

        <!-- Light / Dark Mode Toggle -->
        <button
          type="button"
          class="topbar-icon-btn theme-toggle-btn"
          [attr.aria-label]="themeService.currentTheme() === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
          [title]="themeService.currentTheme() === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
          (click)="themeService.toggleTheme()">
          @if (themeService.currentTheme() === 'dark') {
            <span>☀️</span>
          } @else {
            <span>🌙</span>
          }
        </button>

        <!-- Operator Profile Chip strictly matching Screenshot -->
        <div class="operator-profile-chip" (click)="toggleProfileMenu()">
          <div class="avatar-circle">
            {{ operatorInitials() }}
          </div>
          <div class="operator-details">
            <div class="operator-name-row">
              <span class="operator-name">{{ sessionService.currentOperator()?.name || 'Root Admin' }}</span>
              @if (sessionService.isRootProtected()) {
                <span class="root-crown" title="Protected Root Account">👑</span>
              }
            </div>
            <div class="operator-subtitle-row">
              <span class="operator-role">{{ sessionService.currentRole() === 'SUPER_ADMIN' ? 'Platform Owner' : sessionService.currentRole() }}</span>
              <span class="profile-chevron">⌄</span>
            </div>
          </div>

          <!-- Dropdown Menu -->
          @if (isProfileMenuOpen()) {
            <div class="profile-dropdown-menu" (click)="$event.stopPropagation()">
              <div class="menu-header">
                <strong>{{ sessionService.currentOperator()?.name || 'Root Admin' }}</strong>
                <span class="menu-email">{{ sessionService.currentOperator()?.email || 'admin@nukkadnow.com' }}</span>
              </div>
              <div class="menu-divider"></div>
              <button class="menu-item" (click)="navigateToProfile()">
                <span>👤</span> Admin Profile & Security
              </button>
              <button class="menu-item" (click)="lockConsole()">
                <span>🔒</span> Lock Console
              </button>
              <div class="menu-divider"></div>
              <button class="menu-item logout-item" (click)="logout()">
                <span>⏻</span> Sign Out
              </button>
            </div>
          }
        </div>
      </div>
    </header>
  `,
  styles: [`
    .admin-topbar {
      height: 64px;
      background-color: #ffffff;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 20px;
      position: sticky;
      top: 0;
      z-index: 50;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
      transition: background-color 0.2s ease, border-color 0.2s ease;
    }

    .topbar-left, .topbar-right {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    /* Hamburger Toggle Button */
    .sidebar-toggle-btn {
      background: none;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      color: #334155;
      cursor: pointer;
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      transition: all 0.15s ease;

      svg {
        width: 18px;
        height: 18px;
        stroke: #475569;
      }

      &:hover {
        background-color: #f8fafc;
        border-color: #ea580c;
        svg { stroke: #ea580c; }
      }
    }

    /* Universal Search Input */
    .command-search-trigger {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 14px;
      background-color: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      color: #64748b;
      cursor: pointer;
      font-size: 0.8125rem;
      min-width: 340px;
      transition: all 0.15s ease;

      &:hover {
        border-color: #cbd5e1;
        background-color: #f1f5f9;
        color: #1e293b;
      }
    }

    .search-icon {
      width: 16px;
      height: 16px;
      display: flex;
      align-items: center;
      justify-content: center;

      svg {
        width: 15px;
        height: 15px;
        stroke: #94a3b8;
      }
    }

    .search-placeholder {
      flex: 1;
      text-align: left;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .search-shortcut {
      background-color: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      padding: 2px 7px;
      font-size: 0.7rem;
      font-family: inherit;
      color: #64748b;
      font-weight: 600;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
    }

    /* Topbar Dropdown Pills */
    .topbar-dropdown-pill {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 6px 12px;
      border-radius: 8px;
      font-size: 0.8125rem;
      font-weight: 600;
      background-color: #ffffff;
      color: #1e293b;
      border: 1px solid #e2e8f0;
      cursor: pointer;
      transition: all 0.15s ease;
      user-select: none;

      &:hover {
        border-color: #cbd5e1;
        background-color: #f8fafc;
      }
    }

    .pill-icon {
      font-size: 0.875rem;
    }

    .pill-label {
      font-size: 0.8125rem;
      font-weight: 600;
      color: #1e293b;
    }

    .pill-chevron {
      font-size: 0.75rem;
      color: #64748b;
      margin-left: 2px;
    }

    /* Icon Buttons */
    .topbar-icon-btn {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      background-color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      position: relative;
      transition: all 0.15s ease;
      color: #475569;

      svg {
        width: 18px;
        height: 18px;
        stroke: #475569;
      }

      &:hover {
        border-color: #ea580c;
        background-color: #f8fafc;
        svg { stroke: #ea580c; }
      }
    }

    .notification-badge-dot {
      position: absolute;
      top: 7px;
      right: 7px;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background-color: #ea580c;
      border: 2px solid #ffffff;
    }

    /* Security Indicator */
    .security-indicator {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 600;

      &.elevated {
        background-color: rgba(245, 158, 11, 0.15);
        color: #d97706;
        border: 1px solid rgba(245, 158, 11, 0.3);
        .indicator-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background-color: #f59e0b;
        }
      }
    }

    /* Operator Profile Chip strictly matching Screenshot */
    .operator-profile-chip {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 4px 8px 4px 4px;
      border-radius: 20px;
      cursor: pointer;
      position: relative;
      user-select: none;
      transition: background-color 0.15s ease;

      &:hover {
        background-color: #f1f5f9;
      }
    }

    .avatar-circle {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background-color: #0b0f19;
      color: #ffffff;
      font-weight: 700;
      font-size: 0.8125rem;
      display: flex;
      align-items: center;
      justify-content: center;
      letter-spacing: 0.05em;
      border: 1px solid #1e293b;
    }

    .operator-details {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
    }

    .operator-name-row {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .operator-name {
      font-size: 0.825rem;
      font-weight: 700;
      color: #0f172a;
    }

    .root-crown {
      font-size: 0.75rem;
    }

    .operator-subtitle-row {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .operator-role {
      font-size: 0.7rem;
      color: #64748b;
      font-weight: 500;
    }

    .profile-chevron {
      font-size: 0.7rem;
      color: #64748b;
    }

    /* Profile Dropdown Menu */
    .profile-dropdown-menu {
      position: absolute;
      top: calc(100% + 8px);
      right: 0;
      width: 220px;
      background-color: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
      padding: 8px 0;
      z-index: 100;
      animation: fadeIn 0.15s ease-out;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(-4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .menu-header {
      padding: 8px 14px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      strong { font-size: 0.85rem; color: #0f172a; }
      .menu-email { font-size: 0.75rem; color: #64748b; }
    }

    .menu-divider {
      height: 1px;
      background-color: #e2e8f0;
      margin: 6px 0;
    }

    .menu-item {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      padding: 8px 14px;
      border: none;
      background: none;
      font-size: 0.8125rem;
      color: #334155;
      cursor: pointer;
      text-align: left;
      transition: background-color 0.15s ease;

      &:hover {
        background-color: #f8fafc;
        color: #ea580c;
      }

      &.logout-item:hover {
        background-color: #fef2f2;
        color: #ef4444;
      }
    }
  `],
})
export class AdminTopbarComponent {
  readonly sessionService = inject(AdminSessionService);
  readonly stepUpService = inject(StepUpAuthService);
  readonly themeService = inject(AdminThemeService);
  private readonly router = inject(Router);

  @Output() toggleSidebar = new EventEmitter<void>();
  @Output() openCommandSearch = new EventEmitter<void>();

  readonly selectedDateRange = signal<string>('Last 30 Days');
  readonly isProfileMenuOpen = signal<boolean>(false);

  operatorInitials(): string {
    const name = this.sessionService.currentOperator()?.name || 'Root Admin';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  toggleProfileMenu(): void {
    this.isProfileMenuOpen.update((open) => !open);
  }

  navigateToProfile(): void {
    this.isProfileMenuOpen.set(false);
    this.router.navigate(['/profile']);
  }

  lockConsole(): void {
    this.isProfileMenuOpen.set(false);
    this.sessionService.lockConsole();
    this.router.navigate(['/auth/lock-screen']);
  }

  logout(): void {
    this.isProfileMenuOpen.set(false);
    this.sessionService.clearSession();
    this.router.navigate(['/auth/login']);
  }
}
