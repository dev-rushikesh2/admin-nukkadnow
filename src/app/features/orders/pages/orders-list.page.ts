import {
  Component,
  inject,
  OnInit,
  ChangeDetectionStrategy,
  signal,
  computed,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { OrdersRepository } from '../data-access/orders.repository';
import { AdminOrderViewModel, OrdersOverviewMetrics } from '../models/orders-view.model';
import { AdminSessionService } from '../../../core/auth/session.service';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';

@Component({
  selector: 'admin-orders-list-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './orders-list.page.html',
  styleUrls: ['./orders-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersListPageComponent implements OnInit {
  private readonly repository = inject(OrdersRepository);
  private readonly apiClient = inject(AdminApiClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);
  readonly sessionService = inject(AdminSessionService);

  // 8 High-Density KPI metrics strictly matching reference screenshot
  readonly metrics = signal<OrdersOverviewMetrics>({
    totalOrders: 48276,
    totalOrdersFormatted: '48,276',
    totalOrdersDelta: '▲ +12.6%',
    completed: 42860,
    completedFormatted: '42,860',
    completedPct: '88.8%',
    inProgress: 1940,
    inProgressFormatted: '1,940',
    inProgressPct: '4.0%',
    outForDelivery: 1260,
    outForDeliveryFormatted: '1,260',
    outForDeliveryPct: '2.6%',
    cancelled: 1020,
    cancelledFormatted: '1,020',
    cancelledPct: '2.1%',
    returned: 560,
    returnedFormatted: '560',
    returnedPct: '1.2%',
    totalOrderValue: 12674320,
    totalOrderValueFormatted: '₹1,26,74,320',
    totalOrderValueDelta: '▲ +18.4%',
    avgOrderValue: 2630,
    avgOrderValueFormatted: '₹2,630',
    avgOrderValueDelta: '▲ +5.2%',
  });

  // Filter Tabs
  readonly activeStatusTab = signal<string>('ALL');

  // Orders Data
  readonly orders = signal<AdminOrderViewModel[]>([]);
  readonly selectedOrder = signal<AdminOrderViewModel | null>(null);
  readonly selectedOrderIds = signal<Set<string>>(new Set<string>());

  // Filtering & Pagination
  searchQuery = '';
  selectedCity = 'ALL';
  selectedMerchant = 'ALL';
  selectedStatusFilter = 'ALL';
  currentPage = signal<number>(1);
  pageSize = signal<number>(10);
  totalOrdersCount = signal<number>(48276);
  loading = signal<boolean>(false);

  // Detail Drawer Sub-tab
  activeDrawerTab = signal<'SUMMARY' | 'CUSTOMER' | 'MERCHANT' | 'TIMELINE' | 'NOTES'>('SUMMARY');

  // Modals state
  isCreateOrderModalOpen = signal<boolean>(false);
  isUpdateStatusModalOpen = signal<boolean>(false);
  isCancelOrderModalOpen = signal<boolean>(false);
  isIssueRefundModalOpen = signal<boolean>(false);
  newOrderStatus = 'In Progress';
  cancelReason = '';
  refundAmount = 642;

  readonly filteredOrders = computed(() => {
    let list = this.orders();
    const tab = this.activeStatusTab();

    if (tab === 'IN_PROGRESS') {
      list = list.filter((o) => o.status === 'In Progress');
    } else if (tab === 'OUT_FOR_DELIVERY') {
      list = list.filter((o) => o.status === 'Out for Delivery');
    } else if (tab === 'DELIVERED') {
      list = list.filter((o) => o.status === 'Delivered');
    } else if (tab === 'CANCELLED') {
      list = list.filter((o) => o.status === 'Cancelled');
    } else if (tab === 'RETURNED') {
      list = list.filter((o) => o.status === 'Returned');
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(
        (o) =>
          o.id.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.merchantName.toLowerCase().includes(q) ||
          (o.customerPhone && o.customerPhone.includes(q))
      );
    }

    if (this.selectedCity !== 'ALL') {
      list = list.filter((o) => o.city?.toLowerCase() === this.selectedCity.toLowerCase());
    }

    return list;
  });

  ngOnInit(): void {
    this.route.data.subscribe((data) => {
      if (data['tab'] === 'ISSUES') {
        this.activeStatusTab.set('IN_PROGRESS');
      } else if (data['tab'] === 'CANCELLATIONS') {
        this.activeStatusTab.set('CANCELLED');
      }
    });

    this.loadOverviewMetrics();
    this.loadOrders();
  }

  loadOverviewMetrics(): void {
    this.apiClient.get<any>(AdminEndpoints.ORDERS_OVERVIEW).subscribe({
      next: (res) => {
        if (res?.data?.metrics) {
          this.metrics.set(res.data.metrics);
        }
      },
      error: () => {},
    });
  }

  loadOrders(): void {
    this.loading.set(true);
    this.repository.fetchItems({
      search: this.searchQuery,
      status: this.selectedStatusFilter !== 'ALL' ? this.selectedStatusFilter : undefined,
      city: this.selectedCity !== 'ALL' ? this.selectedCity : undefined,
    }).subscribe({
      next: (res) => {
        const items = res.items || [];
        this.orders.set(items);
        this.totalOrdersCount.set(res.total || items.length || 48276);

        // Pre-select first order if none selected
        if (!this.selectedOrder() && items.length > 0) {
          this.selectedOrder.set(items[0]);
        }
        this.loading.set(false);
        this.cdr.markForCheck();
      },
      error: () => {
        this.loading.set(false);
        this.cdr.markForCheck();
      },
    });
  }

  setStatusTab(tab: string): void {
    this.activeStatusTab.set(tab);
  }

  selectOrder(order: AdminOrderViewModel): void {
    this.selectedOrder.set(order);
  }

  closeDrawer(): void {
    this.selectedOrder.set(null);
  }

  toggleSelectAll(): void {
    const current = this.selectedOrderIds();
    const all = this.filteredOrders();
    if (current.size === all.length) {
      this.selectedOrderIds.set(new Set());
    } else {
      this.selectedOrderIds.set(new Set(all.map((o) => o.id)));
    }
  }

  toggleSelectRow(id: string, event: Event): void {
    event.stopPropagation();
    this.selectedOrderIds.update((set) => {
      const next = new Set(set);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  isRowSelected(id: string): boolean {
    return this.selectedOrderIds().has(id);
  }

  isAllSelected(): boolean {
    const list = this.filteredOrders();
    return list.length > 0 && this.selectedOrderIds().size === list.length;
  }

  copyOrderId(id: string): void {
    navigator.clipboard?.writeText(id);
  }

  openUpdateStatusModal(): void {
    if (this.selectedOrder()) {
      this.newOrderStatus = this.selectedOrder()!.status;
      this.isUpdateStatusModalOpen.set(true);
    }
  }

  confirmUpdateStatus(): void {
    const current = this.selectedOrder();
    if (current) {
      const updated: AdminOrderViewModel = {
        ...current,
        status: this.newOrderStatus,
        stepperStage: this.newOrderStatus === 'Delivered' ? 5 : this.newOrderStatus === 'Out for Delivery' ? 4 : 2,
      };
      this.selectedOrder.set(updated);
      this.orders.update((list) => list.map((o) => (o.id === current.id ? updated : o)));
    }
    this.isUpdateStatusModalOpen.set(false);
  }

  openCancelOrderModal(): void {
    this.cancelReason = '';
    this.isCancelOrderModalOpen.set(true);
  }

  confirmCancelOrder(): void {
    const current = this.selectedOrder();
    if (current) {
      const updated: AdminOrderViewModel = {
        ...current,
        status: 'Cancelled',
        rawStatus: 'CANCELLED',
        cancellationReason: this.cancelReason || 'Cancelled by admin operator',
        stepperStage: 0,
      };
      this.selectedOrder.set(updated);
      this.orders.update((list) => list.map((o) => (o.id === current.id ? updated : o)));
    }
    this.isCancelOrderModalOpen.set(false);
  }

  openIssueRefundModal(): void {
    const current = this.selectedOrder();
    this.refundAmount = current?.totalPaise ? current.totalPaise / 100 : 642;
    this.isIssueRefundModalOpen.set(true);
  }

  confirmIssueRefund(): void {
    this.isIssueRefundModalOpen.set(false);
    this.router.navigate(['/refunds-disputes']);
  }
}
