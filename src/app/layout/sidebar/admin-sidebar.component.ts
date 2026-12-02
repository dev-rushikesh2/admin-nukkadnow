import { Component, Input, inject, ChangeDetectionStrategy, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';
import { AdminPermissionService } from '../../core/permissions/permission.service';
import { AdminPermission, AdminPermissions } from '@nukkadnow/admin-access-control';

export interface NavSubItem {
  label: string;
  route: string;
  permission?: AdminPermission;
  badge?: string;
  badgeColor?: 'warning' | 'danger' | 'info';
}

export interface NavItem {
  id: string;
  label: string;
  route: string;
  iconType: string;
  permission?: AdminPermission;
  hasChevron?: boolean;
  subItems?: NavSubItem[];
  badge?: string;
  badgeColor?: 'warning' | 'danger' | 'info';
}

@Component({
  selector: 'admin-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="admin-sidebar" [class.collapsed]="collapsed">
      <!-- Brand & Security Header -->
      <div class="sidebar-header">
        <a routerLink="/overview" class="brand-link" title="NukkadNow Admin Control Plane">
          <div class="brand-icon-box">
            <!-- Storefront Awning Icon -->
            <svg class="brand-store-svg" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M4 12H28L26 6H6L4 12Z" fill="#EA580C"/>
              <path d="M6 6H11L9.5 12H4L6 6Z" fill="#F97316"/>
              <path d="M15 6H17L16.5 12H15.5L15 6Z" fill="#FB923C"/>
              <path d="M21 6H26L28 12H22.5L21 6Z" fill="#F97316"/>
              <path d="M6 12V25C6 25.5523 6.44772 26 7 26H25C25.5523 26 26 25.5523 26 25V12" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
              <path d="M12 26V18H20V26" stroke="#EA580C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          @if (!collapsed) {
            <div class="brand-text">
              <span class="brand-title">NukkadNow</span>
              <span class="brand-subtitle">Admin Control Plane</span>
            </div>
          }
        </a>
      </div>

      <!-- Navigation List in Strict Design Screenshot Order -->
      <nav class="sidebar-nav">
        <ul class="nav-list">
          @for (item of navItems(); track item.id) {
            @if (!item.permission || permService.hasPermission(item.permission)) {
              <li class="nav-group-item" [class.open]="isGroupExpanded(item.id)">
                <!-- Parent Row Link / Button -->
                <div
                  class="nav-link-row"
                  [class.active]="isItemActive(item)"
                  (click)="onParentItemClick(item)"
                  [title]="collapsed ? item.label : ''">
                  
                  <span class="nav-icon">
                    <ng-container [ngSwitch]="item.iconType">
                      <!-- Overview -->
                      <svg *ngSwitchCase="'overview'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="3" width="7" height="9" rx="1"></rect>
                        <rect x="14" y="3" width="7" height="5" rx="1"></rect>
                        <rect x="14" y="12" width="7" height="9" rx="1"></rect>
                        <rect x="3" y="16" width="7" height="5" rx="1"></rect>
                      </svg>
                      <!-- Admin & Staff -->
                      <svg *ngSwitchCase="'staff'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                        <circle cx="9" cy="7" r="4"></circle>
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                      </svg>
                      <!-- Geography & Locations -->
                      <svg *ngSwitchCase="'geography'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                        <circle cx="12" cy="10" r="3"></circle>
                      </svg>
                      <!-- Merchants -->
                      <svg *ngSwitchCase="'merchants'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M3 21h18"></path>
                        <path d="M5 21V10.85a3 3 0 0 0-.8-2.1L3.3 7.7a1 1 0 0 1-.3-.7V4a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v3a1 1 0 0 1-.3.7l-.9.95a3 3 0 0 0-.8 2.2V21"></path>
                        <path d="M9 10a3 3 0 0 0 6 0"></path>
                      </svg>
                      <!-- Customers -->
                      <svg *ngSwitchCase="'customers'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                        <circle cx="12" cy="7" r="4"></circle>
                      </svg>
                      <!-- Orders -->
                      <svg *ngSwitchCase="'orders'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="9" cy="21" r="1"></circle>
                        <circle cx="20" cy="21" r="1"></circle>
                        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                      </svg>
                      <!-- Products & Categories -->
                      <svg *ngSwitchCase="'products'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="3" width="7" height="7"></rect>
                        <rect x="14" y="3" width="7" height="7"></rect>
                        <rect x="14" y="14" width="7" height="7"></rect>
                        <rect x="3" y="14" width="7" height="7"></rect>
                      </svg>
                      <!-- Inventory Insights -->
                      <svg *ngSwitchCase="'inventory'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
                        <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
                        <line x1="8" y1="11" x2="16" y2="11"></line>
                        <line x1="8" y1="16" x2="13" y2="16"></line>
                      </svg>
                      <!-- Finance & Payments -->
                      <svg *ngSwitchCase="'finance'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
                        <line x1="1" y1="10" x2="23" y2="10"></line>
                      </svg>
                      <!-- Subscriptions & Plans -->
                      <svg *ngSwitchCase="'subscriptions'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="23 4 23 10 17 10"></polyline>
                        <polyline points="1 20 1 14 7 14"></polyline>
                        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                      </svg>
                      <!-- Support & Disputes -->
                      <svg *ngSwitchCase="'support'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M3 18v-6a9 9 0 0 1 18 0v6"></path>
                        <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path>
                      </svg>
                      <!-- Analytics & Reports -->
                      <svg *ngSwitchCase="'analytics'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="20" x2="18" y2="10"></line>
                        <line x1="12" y1="20" x2="12" y2="4"></line>
                        <line x1="6" y1="20" x2="6" y2="14"></line>
                      </svg>
                      <!-- Platform Settings -->
                      <svg *ngSwitchCase="'settings'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="3"></circle>
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                      </svg>
                      <!-- Audit & Security -->
                      <svg *ngSwitchCase="'audit'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                        <polyline points="9 12 11 14 15 10"></polyline>
                      </svg>
                      <!-- Marketing & Banners -->
                      <svg *ngSwitchCase="'marketing'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="m3 11 18-5v12L3 14v-3z"></path>
                        <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"></path>
                      </svg>
                      <!-- Home Layout & Categories -->
                      <svg *ngSwitchCase="'home-layout'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="3" width="7" height="7" rx="1"></rect>
                        <rect x="14" y="3" width="7" height="7" rx="1"></rect>
                        <rect x="3" y="14" width="18" height="7" rx="1"></rect>
                      </svg>
                      <!-- Default Fallback -->
                      <svg *ngSwitchDefault viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                      </svg>
                    </ng-container>
                  </span>

                  @if (!collapsed) {
                    <span class="nav-label">{{ item.label }}</span>

                    @if (item.badge) {
                      <span class="nav-badge" [ngClass]="item.badgeColor || 'info'">{{ item.badge }}</span>
                    }

                    @if (item.hasChevron) {
                      <span class="chevron-icon" [class.rotated]="isGroupExpanded(item.id)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                          <polyline points="9 18 15 12 9 6"></polyline>
                        </svg>
                      </span>
                    }
                  }
                </div>

                <!-- Nested Submenu strictly matching design screens -->
                @if (!collapsed && item.subItems && isGroupExpanded(item.id)) {
                  <ul class="nav-sub-list">
                    @for (subItem of item.subItems; track subItem.route) {
                      @if (!subItem.permission || permService.hasPermission(subItem.permission)) {
                        <li class="nav-sub-item">
                          <a
                            [routerLink]="subItem.route"
                            class="nav-sub-link"
                            [class.active]="isSubItemActive(subItem)">
                            <span class="sub-indicator">
                              @if (isSubItemActive(subItem)) {
                                <span class="active-dot">●</span>
                              } @else {
                                <span class="inactive-plus">+</span>
                              }
                            </span>
                            <span class="sub-label">{{ subItem.label }}</span>
                            @if (subItem.badge) {
                              <span class="sub-badge" [ngClass]="subItem.badgeColor || 'info'">{{ subItem.badge }}</span>
                            }
                          </a>
                        </li>
                      }
                    }
                  </ul>
                }
              </li>
            }
          }
        </ul>
      </nav>

      <!-- Sidebar Footer matching screenshot widget -->
      <div class="sidebar-footer">
        @if (!collapsed) {
          <!-- Market Coverage Widget -->
          <div class="market-coverage-card" routerLink="/localities/city-coverage" title="View Market Coverage">
            <div class="coverage-icon-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 21h18"></path>
                <path d="M5 21V10.85a3 3 0 0 0-.8-2.1L3.3 7.7a1 1 0 0 1-.3-.7V4a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v3a1 1 0 0 1-.3.7l-.9.95a3 3 0 0 0-.8 2.2V21"></path>
                <path d="M9 10a3 3 0 0 0 6 0"></path>
              </svg>
            </div>
            <div class="coverage-text">
              <span class="coverage-title">Market Coverage</span>
              <span class="coverage-status">
                <span class="status-dot">●</span> 5 Cities Active
              </span>
            </div>
            <span class="coverage-chevron">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </span>
          </div>

          <!-- Version & Environment Badge -->
          <div class="version-row">
            <span class="version-text">v1.0.0</span>
            <span class="production-badge">Production</span>
          </div>
        }
      </div>
    </aside>
  `,
  styles: [`
    :host {
      display: block;
      height: 100vh;
      flex-shrink: 0;
    }

    .admin-sidebar {
      width: 256px;
      height: 100vh;
      background-color: #0b0f19;
      border-right: 1px solid #1e293b;
      display: flex;
      flex-direction: column;
      transition: width 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      overflow: hidden;
      user-select: none;
      color: #94a3b8;

      &.collapsed {
        width: 70px;
      }
    }

    /* Brand Header */
    .sidebar-header {
      height: 64px;
      display: flex;
      align-items: center;
      padding: 0 16px;
      border-bottom: 1px solid #1e293b;
      background-color: #0b0f19;
      flex-shrink: 0;
    }

    .brand-link {
      display: flex;
      align-items: center;
      gap: 12px;
      text-decoration: none;
      color: inherit;
      width: 100%;
    }

    .brand-icon-box {
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .brand-store-svg {
      width: 32px;
      height: 32px;
      filter: drop-shadow(0 2px 4px rgba(234, 88, 12, 0.45));
    }

    .brand-text {
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .brand-title {
      font-size: 1.15rem;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.02em;
      line-height: 1.2;
    }

    .brand-subtitle {
      font-size: 0.65rem;
      font-weight: 600;
      color: #94a3b8;
      letter-spacing: 0.02em;
      white-space: nowrap;
    }

    /* Navigation Tree */
    .sidebar-nav {
      flex: 1;
      overflow-y: auto;
      overflow-x: hidden;
      padding: 12px 10px;

      &::-webkit-scrollbar {
        width: 4px;
      }
      &::-webkit-scrollbar-thumb {
        background-color: #1e293b;
        border-radius: 4px;
      }
    }

    .nav-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .nav-group-item {
      display: flex;
      flex-direction: column;
    }

    /* Parent Row Link */
    .nav-link-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      color: #94a3b8;
      border-radius: 8px;
      font-size: 0.825rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.15s ease;
      position: relative;

      &:hover {
        background-color: #161f30;
        color: #f8fafc;
      }

      &.active {
        background-color: #ea580c;
        color: #ffffff;
        font-weight: 600;
        box-shadow: 0 2px 6px rgba(234, 88, 12, 0.35);

        .nav-icon svg {
          stroke: #ffffff;
        }

        .chevron-icon svg {
          stroke: #ffffff;
        }
      }
    }

    .nav-icon {
      width: 18px;
      height: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      svg {
        width: 18px;
        height: 18px;
        stroke: #94a3b8;
        transition: stroke 0.15s ease;
      }
    }

    .nav-label {
      flex: 1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      letter-spacing: -0.01em;
    }

    .chevron-icon {
      width: 14px;
      height: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      margin-left: auto;

      svg {
        width: 14px;
        height: 14px;
        stroke: #64748b;
      }

      &.rotated {
        transform: rotate(90deg);
      }
    }

    .nav-badge {
      font-size: 0.65rem;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 9999px;
      white-space: nowrap;

      &.warning {
        background-color: rgba(245, 158, 11, 0.2);
        color: #fbbf24;
        border: 1px solid rgba(245, 158, 11, 0.4);
      }
      &.danger {
        background-color: rgba(239, 68, 68, 0.2);
        color: #f87171;
        border: 1px solid rgba(239, 68, 68, 0.4);
      }
      &.info {
        background-color: rgba(56, 189, 248, 0.2);
        color: #38bdf8;
        border: 1px solid rgba(56, 189, 248, 0.4);
      }
    }

    /* Submenu List */
    .nav-sub-list {
      list-style: none;
      padding: 4px 0 6px 0;
      margin: 2px 0 4px 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
      background-color: rgba(11, 15, 25, 0.5);
      border-radius: 6px;
    }

    .nav-sub-item {
      padding: 0;
    }

    .nav-sub-link {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 7px 12px 7px 32px;
      color: #94a3b8;
      text-decoration: none;
      font-size: 0.775rem;
      font-weight: 500;
      border-radius: 6px;
      transition: all 0.15s ease;

      &:hover {
        color: #ffffff;
        background-color: #161f30;
      }

      &.active {
        color: #ffffff;
        font-weight: 600;
        background-color: rgba(234, 88, 12, 0.12);

        .active-dot {
          color: #ea580c;
        }
      }
    }

    .sub-indicator {
      width: 14px;
      font-size: 0.8rem;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .active-dot {
      color: #ea580c;
      font-size: 0.7rem;
    }

    .inactive-plus {
      color: #64748b;
      font-size: 0.85rem;
      font-weight: 600;
    }

    .sub-label {
      flex: 1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sub-badge {
      font-size: 0.65rem;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: 9999px;

      &.warning {
        background-color: rgba(245, 158, 11, 0.2);
        color: #fbbf24;
      }
      &.danger {
        background-color: rgba(239, 68, 68, 0.2);
        color: #f87171;
      }
      &.info {
        background-color: rgba(56, 189, 248, 0.2);
        color: #38bdf8;
      }
    }

    /* Sidebar Footer matching reference screenshot */
    .sidebar-footer {
      padding: 10px 12px 14px 12px;
      border-top: 1px solid #1e293b;
      background-color: #0b0f19;
      display: flex;
      flex-direction: column;
      gap: 10px;
      flex-shrink: 0;
    }

    .market-coverage-card {
      background-color: #111827;
      border: 1px solid #1e293b;
      border-radius: 8px;
      padding: 9px 12px;
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      transition: all 0.15s ease;

      &:hover {
        border-color: #ea580c;
        background-color: #161f30;
      }
    }

    .coverage-icon-badge {
      width: 28px;
      height: 28px;
      border-radius: 6px;
      background-color: #1e293b;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      svg {
        width: 16px;
        height: 16px;
        stroke: #94a3b8;
      }
    }

    .coverage-text {
      display: flex;
      flex-direction: column;
      overflow: hidden;
      flex: 1;
    }

    .coverage-title {
      font-size: 0.75rem;
      font-weight: 600;
      color: #e2e8f0;
      line-height: 1.2;
    }

    .coverage-status {
      font-size: 0.675rem;
      font-weight: 500;
      color: #94a3b8;
      display: flex;
      align-items: center;
      gap: 4px;
      line-height: 1.2;

      .status-dot {
        color: #10b981;
        font-size: 0.65rem;
      }
    }

    .coverage-chevron {
      width: 14px;
      height: 14px;
      display: flex;
      align-items: center;
      justify-content: center;

      svg {
        width: 14px;
        height: 14px;
        stroke: #64748b;
      }
    }

    .version-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 4px;
    }

    .version-text {
      font-size: 0.7rem;
      font-weight: 500;
      color: #64748b;
    }

    .production-badge {
      background-color: rgba(16, 185, 129, 0.15);
      color: #10b981;
      padding: 2px 8px;
      border-radius: 9999px;
      font-size: 0.65rem;
      font-weight: 700;
      border: 1px solid rgba(16, 185, 129, 0.3);
    }
  `],
})
export class AdminSidebarComponent implements OnInit {
  readonly permService = inject(AdminPermissionService);
  private readonly apiClient = inject(AdminApiClient);
  private readonly router = inject(Router);

  @Input() collapsed = false;

  readonly currentUrl = signal<string>('');
  readonly expandedGroupIds = signal<Set<string>>(new Set<string>());
  readonly pendingKycCount = signal<number>(0);
  readonly pendingRefundsCount = signal<number>(0);

  ngOnInit(): void {
    this.currentUrl.set(this.router.url);
    this.autoExpandActiveGroup(this.router.url);
    this.refreshBadges();

    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        this.currentUrl.set(event.urlAfterRedirects || event.url);
        this.autoExpandActiveGroup(event.urlAfterRedirects || event.url);
        this.refreshBadges();
      });
  }

  refreshBadges(): void {
    this.apiClient.get<any>(AdminEndpoints.OVERVIEW).subscribe({
      next: (res) => {
        if (res?.data?.metrics) {
          this.pendingKycCount.set(res.data.metrics.kycVerificationQueue || 0);
          this.pendingRefundsCount.set(res.data.metrics.pendingRefunds || 0);
        }
      },
      error: () => {},
    });
  }

  autoExpandActiveGroup(url: string): void {
    const items = this.navItems();
    for (const item of items) {
      if (item.subItems && this.isItemActive(item, url)) {
        this.expandedGroupIds.update((set) => {
          const next = new Set(set);
          next.add(item.id);
          return next;
        });
        break;
      }
    }
  }

  isGroupExpanded(groupId: string): boolean {
    return this.expandedGroupIds().has(groupId);
  }

  toggleGroup(groupId: string): void {
    this.expandedGroupIds.update((set) => {
      const next = new Set(set);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  }

  onParentItemClick(item: NavItem): void {
    if (item.subItems && item.subItems.length > 0) {
      // Toggle expansion
      this.toggleGroup(item.id);

      // If opening and not currently inside this item's section, navigate to first child
      if (!this.isItemActive(item) && !this.expandedGroupIds().has(item.id)) {
        this.router.navigateByUrl(item.subItems[0].route);
      }
    } else {
      this.router.navigateByUrl(item.route);
    }
  }

  isItemActive(item: NavItem, customUrl?: string): boolean {
    const url = customUrl || this.currentUrl();
    if (!url) return false;

    // Check direct route match
    if (item.route === '/overview') {
      return url === '/overview' || url === '/';
    }

    if (item.subItems && item.subItems.length > 0) {
      return item.subItems.some((sub) => this.isSubItemActive(sub, url));
    }

    return url === item.route || url.startsWith(item.route + '/');
  }

  isSubItemActive(subItem: NavSubItem, customUrl?: string): boolean {
    const url = customUrl || this.currentUrl();
    if (!url) return false;

    // Exact matches or clean prefixes
    if (subItem.route === '/platform-users') {
      return url === '/platform-users' || url.startsWith('/platform-users?');
    }
    if (subItem.route === '/merchants') {
      return url === '/merchants' || url.startsWith('/merchants?');
    }
    if (subItem.route === '/customers') {
      return url === '/customers' || url.startsWith('/customers?');
    }
    if (subItem.route === '/orders') {
      return url === '/orders' || url.startsWith('/orders?');
    }
    if (subItem.route === '/catalogue-moderation') {
      return url === '/catalogue-moderation' || url.startsWith('/catalogue-moderation?');
    }
    if (subItem.route === '/payments') {
      return url === '/payments' || url.startsWith('/payments?');
    }
    if (subItem.route === '/subscriptions') {
      return url === '/subscriptions' || url.startsWith('/subscriptions?');
    }
    if (subItem.route === '/support-tickets') {
      return url === '/support-tickets' || url.startsWith('/support-tickets?');
    }
    if (subItem.route === '/localities') {
      return url === '/localities' || url.startsWith('/localities?');
    }

    return url === subItem.route || url.startsWith(subItem.route + '/') || url.startsWith(subItem.route + '?');
  }

  // 14 authoritative menu items in EXACT ORDER from the 35 UI design screenshots
  readonly navItems = computed<NavItem[]>(() => {
    const kycCount = this.pendingKycCount();
    const refundsCount = this.pendingRefundsCount();

    return [
      // 1. Overview
      {
        id: 'overview',
        label: 'Overview',
        route: '/overview',
        iconType: 'overview',
        hasChevron: false,
      },

      // 2. Admin & Staff
      {
        id: 'staff',
        label: 'Admin & Staff',
        route: '/platform-users',
        iconType: 'staff',
        hasChevron: true,
        permission: AdminPermissions.PLATFORM_USERS_READ,
        subItems: [
          { label: 'All Users', route: '/platform-users', permission: AdminPermissions.PLATFORM_USERS_READ },
          { label: 'Create User', route: '/platform-users/create', permission: AdminPermissions.PLATFORM_USERS_MANAGE },
          { label: 'Roles & Permissions', route: '/roles-permissions', permission: AdminPermissions.PLATFORM_ROLES_MANAGE },
          { label: 'Access Logs', route: '/audit-logs', permission: AdminPermissions.AUDIT_LOGS_READ },
        ],
      },

      // 3. Geography & Locations
      {
        id: 'geography',
        label: 'Geography & Locations',
        route: '/localities',
        iconType: 'geography',
        hasChevron: true,
        permission: AdminPermissions.LOCALITIES_READ,
        subItems: [
          { label: 'Locations (Hierarchy)', route: '/localities', permission: AdminPermissions.LOCALITIES_READ },
          { label: 'Serviceable Areas', route: '/localities/serviceable-areas', permission: AdminPermissions.LOCALITIES_READ },
          { label: 'City Coverage', route: '/localities/city-coverage', permission: AdminPermissions.LOCALITIES_READ },
          { label: 'Area Mapping (Map)', route: '/localities/mapping', permission: AdminPermissions.LOCALITIES_READ },
          { label: 'Import / Bulk Upload', route: '/localities/import', permission: AdminPermissions.LOCALITIES_MANAGE },
        ],
      },

      // 4. Merchants
      {
        id: 'merchants',
        label: 'Merchants',
        route: '/merchants',
        iconType: 'merchants',
        hasChevron: true,
        permission: AdminPermissions.MERCHANTS_READ,
        subItems: [
          { label: 'All Merchants', route: '/merchants', permission: AdminPermissions.MERCHANTS_READ },
          {
            label: 'Onboarding & Verification',
            route: '/merchant-verification',
            permission: AdminPermissions.KYC_READ,
            badge: kycCount > 0 ? `${kycCount} Pending` : undefined,
            badgeColor: 'warning',
          },
          { label: 'Merchant Requests', route: '/merchants/requests', permission: AdminPermissions.MERCHANTS_READ },
          { label: 'Payouts & Settlements', route: '/payments/payouts', permission: AdminPermissions.PAYMENTS_READ },
          { label: 'Commissions & Plans', route: '/plans-pricing/commissions', permission: AdminPermissions.PRICING_MANAGE },
        ],
      },

      // 5. Customers
      {
        id: 'customers',
        label: 'Customers',
        route: '/customers',
        iconType: 'customers',
        hasChevron: true,
        permission: AdminPermissions.SUPPORT_READ,
        subItems: [
          { label: 'All Customers', route: '/customers', permission: AdminPermissions.SUPPORT_READ },
          { label: 'Customer Segments', route: '/customers/segments', permission: AdminPermissions.SUPPORT_READ },
          { label: 'KYC & Verification', route: '/customers/verification', permission: AdminPermissions.SUPPORT_READ },
          { label: 'Loyalty & Rewards', route: '/customers/loyalty', permission: AdminPermissions.SUPPORT_READ },
          { label: 'Customer Requests', route: '/customers/requests', permission: AdminPermissions.SUPPORT_READ },
        ],
      },

      // 6. Orders
      {
        id: 'orders',
        label: 'Orders',
        route: '/orders',
        iconType: 'orders',
        hasChevron: true,
        permission: AdminPermissions.ORDERS_READ,
        subItems: [
          { label: 'All Orders', route: '/orders', permission: AdminPermissions.ORDERS_READ },
          { label: 'Order Issues', route: '/orders/issues', permission: AdminPermissions.ORDERS_READ },
          {
            label: 'Returns & Refunds',
            route: '/refunds-disputes',
            permission: AdminPermissions.REFUNDS_READ,
            badge: refundsCount > 0 ? `${refundsCount} Action` : undefined,
            badgeColor: 'danger',
          },
          { label: 'Cancellations', route: '/orders/cancellations', permission: AdminPermissions.ORDERS_READ },
        ],
      },

      // 7. Products & Categories
      {
        id: 'products',
        label: 'Products & Categories',
        route: '/catalogue-moderation',
        iconType: 'products',
        hasChevron: true,
        permission: AdminPermissions.CATALOG_READ,
        subItems: [
          { label: 'All Products', route: '/catalogue-moderation', permission: AdminPermissions.CATALOG_READ },
          { label: 'Master Catalog Packs', route: '/catalog/master', permission: AdminPermissions.CATALOG_MODERATE },
          { label: 'Categories', route: '/categories', permission: AdminPermissions.CATEGORIES_MANAGE },
          { label: 'Attributes', route: '/catalog/attributes', permission: AdminPermissions.CATALOG_READ },
          { label: 'Variants', route: '/catalog/variants', permission: AdminPermissions.CATALOG_READ },
          { label: 'Bulk Import / Export', route: '/catalog/import', permission: AdminPermissions.CATALOG_MODERATE },
        ],
      },

      // 8. Inventory Insights
      {
        id: 'inventory',
        label: 'Inventory Insights',
        route: '/inventory-monitoring',
        iconType: 'inventory',
        hasChevron: true,
        permission: AdminPermissions.CATALOG_READ,
      },

      // 9. Finance & Payments
      {
        id: 'finance',
        label: 'Finance & Payments',
        route: '/payments',
        iconType: 'finance',
        hasChevron: true,
        permission: AdminPermissions.PAYMENTS_READ,
        subItems: [
          { label: 'All Transactions', route: '/payments', permission: AdminPermissions.PAYMENTS_READ },
          { label: 'Payments', route: '/payments/transactions', permission: AdminPermissions.PAYMENTS_READ },
          { label: 'Payouts', route: '/payments/payouts', permission: AdminPermissions.PAYMENTS_READ },
          { label: 'Refunds', route: '/refunds-disputes', permission: AdminPermissions.REFUNDS_READ },
          { label: 'Commissions', route: '/plans-pricing/commissions', permission: AdminPermissions.PRICING_MANAGE },
        ],
      },

      // 10. Subscriptions & Plans
      {
        id: 'subscriptions',
        label: 'Subscriptions & Plans',
        route: '/subscriptions',
        iconType: 'subscriptions',
        hasChevron: true,
        permission: AdminPermissions.SUBSCRIPTIONS_READ,
        subItems: [
          { label: 'All Subscriptions', route: '/subscriptions', permission: AdminPermissions.SUBSCRIPTIONS_READ },
          { label: 'Plans & Pricing', route: '/plans-pricing', permission: AdminPermissions.PRICING_MANAGE },
        ],
      },

      // 11. Support & Disputes
      {
        id: 'support',
        label: 'Support & Disputes',
        route: '/support-tickets',
        iconType: 'support',
        hasChevron: true,
        permission: AdminPermissions.SUPPORT_READ,
        subItems: [
          { label: 'All Tickets', route: '/support-tickets', permission: AdminPermissions.SUPPORT_READ },
          { label: 'Customer Support', route: '/customers/requests', permission: AdminPermissions.SUPPORT_READ },
          { label: 'Reviews & Ratings', route: '/reviews-moderation', permission: AdminPermissions.REVIEWS_READ },
          { label: 'Broadcasts & Alerts', route: '/notifications', permission: AdminPermissions.NOTIFICATIONS_SEND_BROADCAST },
        ],
      },

      // 11b. Marketing & Hero Banners
      {
        id: 'marketing',
        label: 'Marketing & Banners',
        route: '/marketing-banners',
        iconType: 'marketing',
        hasChevron: false,
        permission: AdminPermissions.NOTIFICATIONS_SEND_BROADCAST,
      },

      // 11c. Home Sections & Categories
      {
        id: 'home-layout',
        label: 'Home Sections & Tiles',
        route: '/home-sections',
        iconType: 'home-layout',
        hasChevron: false,
        permission: AdminPermissions.CATEGORIES_MANAGE,
      },

      // 12. Analytics & Reports
      {
        id: 'analytics',
        label: 'Analytics & Reports',
        route: '/analytics',
        iconType: 'analytics',
        hasChevron: true,
        permission: AdminPermissions.ANALYTICS_READ,
      },

      // 13. Platform Settings
      {
        id: 'settings',
        label: 'Platform Settings',
        route: '/settings',
        iconType: 'settings',
        hasChevron: true,
        permission: AdminPermissions.SETTINGS_MANAGE,
      },

      // 14. Audit & Security
      {
        id: 'audit',
        label: 'Audit & Security',
        route: '/audit-logs',
        iconType: 'audit',
        hasChevron: true,
        permission: AdminPermissions.AUDIT_LOGS_READ,
      },
    ];
  });
}
