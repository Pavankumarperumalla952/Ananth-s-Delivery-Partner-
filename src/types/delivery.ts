export type OrderStatus =
  | 'new'
  | 'assigned'
  | 'picked_up'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type TimeSlot = 'morning' | 'afternoon' | 'evening';

export type PaymentStatus = 'Paid' | 'Cash on Delivery';

export interface OrderItem {
  name: string;
  quantity: number;
}

export interface DeliveryOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  initials: string;
  phone: string;
  pickupLocation: string;
  dropAddress: string;
  distanceKm: number;
  etaMin: number;
  placedAt: string;
  deliveredAt?: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  codAmount?: number;
  specialInstructions?: string;
  items: OrderItem[];
  slot: TimeSlot;
  mapPin: { x: number; y: number };
}

export interface PartnerNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  orderId?: string;
  kind: 'assignment' | 'route' | 'summary';
}

export interface PartnerProfile {
  id: string;
  name: string;
  initials: string;
  zone: string;
  hub: string;
  vehicle: string;
  phone: string;
  onDuty: boolean;
}

export type AppSection =
  | 'dashboard'
  | 'orders'
  | 'route_map'
  | 'history'
  | 'notifications'
  | 'profile';

export type OrderFilterTab =
  | 'all'
  | 'new'
  | 'assigned'
  | 'out_for_delivery'
  | 'delivered';
