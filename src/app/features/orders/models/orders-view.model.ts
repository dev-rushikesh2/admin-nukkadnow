export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'IN_PREPARATION'
  | 'READY_FOR_PICKUP'
  | 'HANDED_OVER'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'FORCE_CANCELLED'
  | 'CANCELLED'
  | 'RETURNED';

export interface OrderItemViewModel {
  productId?: string;
  name: string;
  quantity: number;
  price?: number;
  unitPricePaise?: number;
  totalPaise: number;
  image?: string;
  variantTitle?: string;
  cookingInstructions?: string;
}

export interface OrderTimelineEvent {
  status: string;
  title: string;
  timestamp: string;
  actor: string;
  notes?: string;
}

export interface AdminOrderViewModel {
  id: string;
  name?: string;
  title?: string;
  createdAt?: string;
  merchantId: string;
  merchantName: string;
  merchantLocality?: string;
  outletId?: string;
  locality: string;
  city?: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  pickupToken?: string;
  pickupSlot?: string;
  orderValue?: string;
  subtotalPaise: number;
  taxPaise: number;
  deliveryFeePaise?: number;
  discountPaise?: number;
  platformFeePaise?: number;
  totalPaise: number;
  paymentType?: 'Prepaid' | 'COD' | string;
  paymentMethod?: string;
  paymentRef?: string;
  paymentStatus?: string;
  txnId?: string;
  fulfilmentType?: 'Delivery' | 'Pickup' | string;
  fulfilmentSlot?: string;
  status: string;
  rawStatus?: string;
  placedAt: string;
  stepperStage?: number;
  stepperTimestamps?: {
    placed?: string;
    confirmed?: string;
    packed?: string;
    out?: string;
    delivered?: string;
  };
  items: OrderItemViewModel[];
  timeline?: OrderTimelineEvent[];
  cancellationReason?: string;
}

export interface OrdersOverviewMetrics {
  totalOrders: number;
  totalOrdersFormatted: string;
  totalOrdersDelta: string;
  completed: number;
  completedFormatted: string;
  completedPct: string;
  inProgress: number;
  inProgressFormatted: string;
  inProgressPct: string;
  outForDelivery: number;
  outForDeliveryFormatted: string;
  outForDeliveryPct: string;
  cancelled: number;
  cancelledFormatted: string;
  cancelledPct: string;
  returned: number;
  returnedFormatted: string;
  returnedPct: string;
  totalOrderValue: number;
  totalOrderValueFormatted: string;
  totalOrderValueDelta: string;
  avgOrderValue: number;
  avgOrderValueFormatted: string;
  avgOrderValueDelta: string;
}

export interface OrderFilterCriteria {
  search?: string;
  status?: string;
  locality?: string;
  city?: string;
  page?: number;
  limit?: number;
}

export type AdminOrderFilterCriteria = OrderFilterCriteria;
