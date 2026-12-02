export type UserRole = 'customer' | 'dealer';

export type OrderStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'paid' | 'pending' | 'failed' | 'refunded';

export type ServiceStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'assigned'
  | 'completed';

export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  category: string;
  price: number;
  originalPrice: number;
  wholesalePrice: number;
  minBulkQty: number;
  stock: number;
  inStock: boolean;
  rating: number;
  reviewCount: number;
  featured: boolean;
  imageUrl: string;
  description: string;
  specifications: Record<string, string>;
  accent?: string;
  bodyTone?: string;
  badge?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CustomerAddress {
  id: string;
  label: string;
  fullAddress: string;
  city: string;
  state: string;
  pincode: string;
  lat?: number;
  lng?: number;
  isDefault?: boolean;
}

export interface CustomerProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer';
  addresses: CustomerAddress[];
  fcmToken?: string;
  referralCode?: string;
}

export interface DealerProfile {
  uid: string;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  gstNumber?: string;
  role: 'dealer';
  status: 'active' | 'pending' | 'suspended';
  discountTier: string;
  address: string;
  city: string;
  fcmToken?: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  imageUrl: string;
  category: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Order {
  id: string;
  orderId: string;
  userId: string;
  userRole: UserRole;
  customerDetails: {
    name: string;
    email: string;
    phone: string;
    address: string;
    city?: string;
    pincode?: string;
    lat?: number;
    lng?: number;
    businessName?: string;
  };
  items: OrderItem[];
  totalQuantity: number;
  subtotal: number;
  taxAmount: number;
  shippingFee: number;
  totalAmount: number;
  paymentMethod: 'razorpay' | 'cod' | 'dealer_invoice';
  paymentStatus: PaymentStatus;
  paymentDetails?: {
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
    mode?: 'razorpay_test' | 'test_fallback';
    failureReason?: string;
  };
  orderStatus: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServiceRequest {
  id: string;
  requestId: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  productName: string;
  serviceType: string;
  preferredDate: string;
  preferredSlot: string;
  address: string;
  lat?: number;
  lng?: number;
  notes: string;
  status: ServiceStatus;
  technicianName?: string;
  createdAt?: unknown;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'order_update' | 'service_update' | 'promo' | 'system';
  relatedId?: string;
  read: boolean;
  createdAt?: unknown;
}

export type RootStackParamList = {
  Onboarding: undefined;
  Auth: undefined;
  CustomerTabs: undefined;
  DealerTabs: undefined;
  ProductDetail: { product: Product };
  Checkout: undefined;
  OrderConfirmation: {
    orderId: string;
    amount: number;
    paymentStatus: PaymentStatus;
    paymentId?: string;
    mode?: string;
  };
  Notifications: undefined;
};
