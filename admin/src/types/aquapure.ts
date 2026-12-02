export const CATEGORIES = [
  'RO Purifiers',
  'UV Purifiers',
  'UF Purifiers',
  'Water Dispensers',
  'Filters',
  'Pumps',
  'Spare Parts',
] as const;

export type ProductCategory = (typeof CATEGORIES)[number];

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
  category: ProductCategory;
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
  createdAt?: unknown;
  updatedAt?: unknown;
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

export interface CustomerDetails {
  name: string;
  email: string;
  phone: string;
  address: string;
  city?: string;
  pincode?: string;
  lat?: number;
  lng?: number;
  businessName?: string;
}

export interface Order {
  id: string;
  orderId: string;
  userId: string;
  userRole: 'customer' | 'dealer';
  customerDetails: CustomerDetails;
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
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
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

export interface Customer {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer';
  addresses: CustomerAddress[];
  fcmToken?: string;
  referralCode?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Dealer {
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
  updatedAt?: unknown;
}
