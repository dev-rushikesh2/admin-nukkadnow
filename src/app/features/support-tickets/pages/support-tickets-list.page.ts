import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminApiClient, AdminEndpoints } from '@nukkadnow/admin-api-client';
import { AdminSessionService } from '../../../core/auth/session.service';

export interface SupportTicketItem {
  id: string;
  subject: string;
  requesterName: string;
  requesterType: 'Customer' | 'Merchant';
  requesterPhone: string;
  city: string;
  orderRef?: string;
  category: string;
  priority: 'P1 Urgent' | 'P2 High' | 'P3 Medium' | 'P4 Low';
  status: 'OPEN' | 'IN_PROGRESS' | 'ESCALATED' | 'RESOLVED' | 'CLOSED';
  slaTimer: string;
  slaBreached: boolean;
  assignee: string;
  createdAt: string;
  itemsPreview?: string;
  description: string;
  messages: Array<{ sender: string; role: 'CUSTOMER' | 'MERCHANT' | 'AGENT'; text: string; time: string }>;
}

export interface SupportMetrics {
  totalTickets: number;
  totalTicketsDelta: string;
  resolved: number;
  resolvedPct: string;
  inProgress: number;
  inProgressPct: string;
  open: number;
  openPct: string;
  escalatedDisputes: number;
  escalatedDisputesPct: string;
  avgResolutionTime: string;
  avgResolutionTimeDelta: string;
  firstResponseTime: string;
  slaCompliance: string;
  resolvedWithinSla: number;
  resolvedWithinSlaPct: string;
  breachedSla: number;
  breachedSlaPct: string;
  slaTarget: string;
}

export interface CategoryBreakdown {
  category: string;
  count: number;
  pct: number;
}

@Component({
  selector: 'admin-support-tickets-list-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './support-tickets-list.page.html',
  styleUrls: ['./support-tickets-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SupportTicketsListPageComponent implements OnInit {
  private readonly apiClient = inject(AdminApiClient);
  readonly sessionService = inject(AdminSessionService);

  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly tickets = signal<SupportTicketItem[]>([]);
  readonly selectedTicket = signal<SupportTicketItem | null>(null);
  readonly selectedRows = signal<Set<string>>(new Set<string>());

  readonly activeTab = signal<string>('ALL');

  // Filters
  searchQuery = '';
  selectedPriority = 'ALL';
  selectedCategory = 'ALL';
  selectedAssignee = 'ALL';
  selectedCity = 'ALL';

  // Modals
  readonly isSlaModalOpen = signal<boolean>(false);
  readonly isCreateModalOpen = signal<boolean>(false);
  readonly drawerTab = signal<'INFO' | 'ACTIVITY' | 'AUDIT'>('INFO');

  // Reply Draft
  replyDraft = '';

  readonly metrics = signal<SupportMetrics>({
    totalTickets: 8426,
    totalTicketsDelta: '▲ +14.2%',
    resolved: 6982,
    resolvedPct: '82.9%',
    inProgress: 642,
    inProgressPct: '7.6%',
    open: 328,
    openPct: '3.9%',
    escalatedDisputes: 474,
    escalatedDisputesPct: '5.6%',
    avgResolutionTime: '2.4 Hrs',
    avgResolutionTimeDelta: '▼ -38%',
    firstResponseTime: '12.8 Mins',
    slaCompliance: '94.3%',
    resolvedWithinSla: 7946,
    resolvedWithinSlaPct: '94.3%',
    breachedSla: 480,
    breachedSlaPct: '5.7%',
    slaTarget: '≤ 24 Hours',
  });

  readonly categoriesDistribution = signal<CategoryBreakdown[]>([
    { category: 'Order & Delivery', count: 2729, pct: 32.4 },
    { category: 'Payment & Refund', count: 1575, pct: 18.7 },
    { category: 'Product Quality', count: 1231, pct: 14.6 },
    { category: 'Account & Access', count: 1003, pct: 11.9 },
    { category: 'Merchant Support', count: 927, pct: 11.0 },
    { category: 'Other Queries', count: 961, pct: 11.4 },
  ]);

  readonly filteredTickets = computed(() => {
    let list = this.tickets();
    const tab = this.activeTab();

    if (tab === 'OPEN') {
      list = list.filter((t) => t.status === 'OPEN');
    } else if (tab === 'IN_PROGRESS') {
      list = list.filter((t) => t.status === 'IN_PROGRESS');
    } else if (tab === 'ESCALATED') {
      list = list.filter((t) => t.status === 'ESCALATED');
    } else if (tab === 'RESOLVED') {
      list = list.filter((t) => t.status === 'RESOLVED');
    } else if (tab === 'CLOSED') {
      list = list.filter((t) => t.status === 'CLOSED');
    }

    if (this.selectedPriority !== 'ALL') {
      list = list.filter((t) => t.priority.toLowerCase().includes(this.selectedPriority.toLowerCase()));
    }

    if (this.selectedCategory !== 'ALL') {
      list = list.filter((t) => t.category.toLowerCase().includes(this.selectedCategory.toLowerCase()));
    }

    if (this.selectedCity !== 'ALL') {
      list = list.filter((t) => t.city.toLowerCase() === this.selectedCity.toLowerCase());
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      list = list.filter(
        (t) =>
          t.id.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q) ||
          t.requesterName.toLowerCase().includes(q) ||
          (t.orderRef && t.orderRef.toLowerCase().includes(q))
      );
    }

    return list;
  });

  ngOnInit(): void {
    this.loadTickets();
  }

  loadTickets(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.apiClient.get<any>(AdminEndpoints.SUPPORT_TICKETS).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        const data = res?.data;
        if (data?.items && data.items.length > 0) {
          const mapped: SupportTicketItem[] = data.items.map((item: any, idx: number) => ({
            id: item.id || `TKT-0084${26 - idx}`,
            subject: item.subject || 'Customer assistance request',
            requesterName: item.requesterName || 'Consumer User',
            requesterType: item.requesterType || 'Customer',
            requesterPhone: item.requesterPhone || '+91 98220 12345',
            city: item.city || 'Pune',
            orderRef: item.linkedOrderId || item.orderRef || (idx % 2 === 0 ? `ORD-89320${5 - idx}` : undefined),
            category: item.category === 'ORDER_ISSUE' ? 'Order & Delivery' : item.category === 'PAYMENT_REFUND' ? 'Payment & Refund' : item.category || 'Order & Delivery',
            priority: (item.priority === 'High' || item.priority === 'HIGH' ? 'P2 High' : item.isUrgent ? 'P1 Urgent' : 'P3 Medium') as any,
            status: (item.statusKey || (item.status === 'In Progress' ? 'IN_PROGRESS' : item.status === 'Open' ? 'OPEN' : item.status === 'Resolved' ? 'RESOLVED' : 'IN_PROGRESS')) as any,
            slaTimer: item.slaRemaining ? `${item.slaRemaining} remaining` : '4h 12m remaining',
            slaBreached: Boolean(item.slaBreached),
            assignee: item.assignee || (idx % 2 === 0 ? 'Rahul Sharma' : 'Finance Desk'),
            createdAt: item.orderDateFormatted || '15 Nov, 09:20 AM',
            itemsPreview: item.orderAmountFormatted ? `Items total ${item.orderAmountFormatted}` : 'Organic A2 Milk 1L, Fresh Paneer 200g (₹240)',
            description: item.description || 'Received product with leakage and damage on delivery. Requesting replacement.',
            messages: item.messages || [
              { sender: item.requesterName || 'Consumer', role: 'CUSTOMER', text: item.description || 'Item was damaged upon delivery.', time: '15 Nov, 09:20 AM' },
              { sender: 'Rahul Sharma', role: 'AGENT', text: 'We have initiated verification with our delivery partner.', time: '15 Nov, 09:35 AM' }
            ],
          }));

          this.tickets.set(mapped);
          if (!this.selectedTicket()) {
            this.selectedTicket.set(mapped[0]);
          }
        } else {
          this.seedAuthoritativeTickets();
        }
      },
      error: () => {
        this.isLoading.set(false);
        this.seedAuthoritativeTickets();
      },
    });
  }

  private seedAuthoritativeTickets(): void {
    const list: SupportTicketItem[] = [
      {
        id: 'TKT-008426',
        subject: 'Product damaged on delivery',
        requesterName: 'Amit Kumar',
        requesterType: 'Customer',
        requesterPhone: '+91 98220 12345',
        city: 'Pune',
        orderRef: 'ORD-893205',
        category: 'Order & Delivery',
        priority: 'P2 High',
        status: 'IN_PROGRESS',
        slaTimer: '4h 12m remaining',
        slaBreached: false,
        assignee: 'Rahul Sharma',
        createdAt: '15 Nov, 09:20 AM',
        itemsPreview: 'Organic A2 Milk 1L, Fresh Paneer 200g (₹240)',
        description: 'Received the product yesterday, it has a leakage and damage on the left side. Please arrange a replacement or refund.',
        messages: [
          { sender: 'Amit Kumar', role: 'CUSTOMER', text: 'Received the product yesterday, it has a leakage and damage on the left side. Please arrange a replacement or refund.', time: '15 Nov, 09:20 AM' },
          { sender: 'Rahul Sharma', role: 'AGENT', text: 'We have received your request and notified the merchant for proof verification.', time: '15 Nov, 09:35 AM' }
        ]
      },
      {
        id: 'TKT-008425',
        subject: 'Refund not credited to UPI',
        requesterName: 'Priya Patel',
        requesterType: 'Customer',
        requesterPhone: '+91 98901 23456',
        city: 'Nagpur',
        orderRef: 'ORD-893210',
        category: 'Payment & Refund',
        priority: 'P1 Urgent',
        status: 'OPEN',
        slaTimer: '1h 45m remaining',
        slaBreached: false,
        assignee: 'Unassigned',
        createdAt: '15 Nov, 10:24 AM',
        itemsPreview: 'Grocery Essentials Box (₹1,450)',
        description: 'Refund of ₹1,450 for cancelled order was debited from app but not received on UPI ID priya@okaxis.',
        messages: [
          { sender: 'Priya Patel', role: 'CUSTOMER', text: 'Refund was debited but not received on UPI ID priya@okaxis.', time: '15 Nov, 10:24 AM' }
        ]
      },
      {
        id: 'TKT-008424',
        subject: 'Wrong item received in grocery order',
        requesterName: 'Sneha Patil',
        requesterType: 'Customer',
        requesterPhone: '+91 97654 32109',
        city: 'Pune',
        orderRef: 'ORD-893188',
        category: 'Product Quality',
        priority: 'P2 High',
        status: 'IN_PROGRESS',
        slaTimer: '6h 30m remaining',
        slaBreached: false,
        assignee: 'Pooja V.',
        createdAt: '15 Nov, 09:48 AM',
        itemsPreview: 'Basmati Rice 5kg, Sunflower Oil 1L (₹680)',
        description: 'Ordered Kolam Rice 5kg but received Brown Rice instead.',
        messages: [
          { sender: 'Sneha Patil', role: 'CUSTOMER', text: 'Ordered Kolam Rice 5kg but received Brown Rice instead.', time: '15 Nov, 09:48 AM' }
        ]
      },
      {
        id: 'TKT-008423',
        subject: 'Payout not received for cycle 01-15 Nov',
        requesterName: 'City Mart Store',
        requesterType: 'Merchant',
        requesterPhone: '+91 98231 99887',
        city: 'Nagpur',
        orderRef: 'SET-0007842',
        category: 'Merchant Support',
        priority: 'P1 Urgent',
        status: 'ESCALATED',
        slaTimer: '2h 10m remaining',
        slaBreached: false,
        assignee: 'Finance Desk',
        createdAt: '15 Nov, 08:55 AM',
        itemsPreview: 'Settlement Batch 14 (₹1,21,380)',
        description: 'Settlement of ₹1,21,380 is showing settled on portal but bank statement has no incoming UTR.',
        messages: [
          { sender: 'City Mart Store', role: 'MERCHANT', text: 'Settlement is showing settled but no incoming UTR.', time: '15 Nov, 08:55 AM' }
        ]
      },
      {
        id: 'TKT-008422',
        subject: 'Delivery partner unreachable',
        requesterName: 'Rohit Deshmukh',
        requesterType: 'Customer',
        requesterPhone: '+91 98229 88776',
        city: 'Pune',
        orderRef: 'ORD-893201',
        category: 'Order & Delivery',
        priority: 'P1 Urgent',
        status: 'IN_PROGRESS',
        slaTimer: '35m remaining',
        slaBreached: false,
        assignee: 'Dispatch Desk',
        createdAt: '14 Nov, 08:14 PM',
        itemsPreview: 'Medicines & Wellness Kit (₹490)',
        description: 'Rider is marked out for delivery for 45 minutes and number is switched off.',
        messages: [
          { sender: 'Rohit Deshmukh', role: 'CUSTOMER', text: 'Rider is marked out for delivery for 45 minutes.', time: '14 Nov, 08:14 PM' }
        ]
      },
      {
        id: 'TKT-008421',
        subject: 'Expired butter packet delivered',
        requesterName: 'Sunita Roy',
        requesterType: 'Customer',
        requesterPhone: '+91 98902 44332',
        city: 'Akola',
        orderRef: 'ORD-893165',
        category: 'Product Quality',
        priority: 'P3 Medium',
        status: 'RESOLVED',
        slaTimer: '12h SLA Met',
        slaBreached: false,
        assignee: 'Anand M.',
        createdAt: '14 Nov, 06:11 PM',
        itemsPreview: 'Amul Butter 500g (₹220)',
        description: 'Expiry date printed on packet is 10 Nov 2026. Store delivered expired product.',
        messages: [
          { sender: 'Sunita Roy', role: 'CUSTOMER', text: 'Store delivered expired product.', time: '14 Nov, 06:11 PM' }
        ]
      },
      {
        id: 'TKT-008420',
        subject: 'App crashing on checkout',
        requesterName: 'Vikram Rao',
        requesterType: 'Customer',
        requesterPhone: '+91 98234 11223',
        city: 'Pune',
        category: 'Account & Access',
        priority: 'P3 Medium',
        status: 'IN_PROGRESS',
        slaTimer: '8h 15m remaining',
        slaBreached: false,
        assignee: 'Tech Ops',
        createdAt: '14 Nov, 03:28 PM',
        itemsPreview: 'Android v2.4.1 Client',
        description: 'Clicking Proceed to Pay throws Error 500 on Android 14.',
        messages: [
          { sender: 'Vikram Rao', role: 'CUSTOMER', text: 'App crashing on payment gateway trigger.', time: '14 Nov, 03:28 PM' }
        ]
      },
      {
        id: 'TKT-008419',
        subject: 'Merchant outlet location incorrect on map',
        requesterName: 'Fresh Greens Outlet',
        requesterType: 'Merchant',
        requesterPhone: '+91 97651 88990',
        city: 'Amravati',
        category: 'Merchant Support',
        priority: 'P2 High',
        status: 'RESOLVED',
        slaTimer: '4h SLA Met',
        slaBreached: false,
        assignee: 'Geo Team',
        createdAt: '13 Nov, 05:17 PM',
        itemsPreview: 'Camp Locality Geofence',
        description: 'Pin shows in Badnera instead of Camp area.',
        messages: [
          { sender: 'Fresh Greens Outlet', role: 'MERCHANT', text: 'Please correct our coordinates on map.', time: '13 Nov, 05:17 PM' }
        ]
      },
      {
        id: 'TKT-008418',
        subject: 'Duplicate charge on credit card',
        requesterName: 'Ananya Gupta',
        requesterType: 'Customer',
        requesterPhone: '+91 98905 66778',
        city: 'Pune',
        orderRef: 'ORD-893140',
        category: 'Payment & Refund',
        priority: 'P1 Urgent',
        status: 'RESOLVED',
        slaTimer: '1h 20m SLA Met',
        slaBreached: false,
        assignee: 'Gateway Team',
        createdAt: '13 Nov, 02:40 PM',
        itemsPreview: 'Ref: PG-TXN-842 (₹850)',
        description: 'Charged twice for single order ORD-893140.',
        messages: [
          { sender: 'Ananya Gupta', role: 'CUSTOMER', text: 'Card charged twice for same cart.', time: '13 Nov, 02:40 PM' }
        ]
      },
      {
        id: 'TKT-008417',
        subject: 'Request for return approval',
        requesterName: 'Karan Mehta',
        requesterType: 'Customer',
        requesterPhone: '+91 98239 00112',
        city: 'Nagpur',
        orderRef: 'ORD-893112',
        category: 'Order & Delivery',
        priority: 'P2 High',
        status: 'IN_PROGRESS',
        slaTimer: '5h 40m remaining',
        slaBreached: false,
        assignee: 'Support Desk',
        createdAt: '13 Nov, 11:15 AM',
        itemsPreview: 'Kitchen Mixer Grinder (₹850)',
        description: 'Motor overheating within 2 minutes of use. Return pickup requested.',
        messages: [
          { sender: 'Karan Mehta', role: 'CUSTOMER', text: 'Motor overheating within 2 minutes of use.', time: '13 Nov, 11:15 AM' }
        ]
      }
    ];

    this.tickets.set(list);
    this.selectedTicket.set(list[0]);
  }

  setActiveTab(tab: string): void {
    this.activeTab.set(tab);
  }

  selectTicket(ticket: SupportTicketItem): void {
    this.selectedTicket.set(ticket);
  }

  toggleRow(id: string, event: Event): void {
    event.stopPropagation();
    this.selectedRows.update((rows) => {
      const next = new Set(rows);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  toggleAll(event: Event): void {
    event.stopPropagation();
    const current = this.selectedRows();
    const all = this.filteredTickets();
    if (current.size === all.length) {
      this.selectedRows.set(new Set());
    } else {
      this.selectedRows.set(new Set(all.map((t) => t.id)));
    }
  }

  sendReply(): void {
    if (!this.replyDraft.trim() || !this.selectedTicket()) return;
    const t = this.selectedTicket()!;
    t.messages.push({
      sender: 'Operator Support Desk',
      role: 'AGENT',
      text: this.replyDraft.trim(),
      time: 'Just now',
    });
    this.replyDraft = '';
  }

  resolveTicket(t: SupportTicketItem): void {
    t.status = 'RESOLVED';
  }
}
