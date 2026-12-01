export type ProductCategory =
  | 'Computers'
  | 'Printers & Paper'
  | 'Peripherals'
  | 'Executive Stationery'
  | 'Office Supplies';

export type OrderStatus =
  | 'Confirmed'
  | 'Packing'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod =
  | 'Telebirr / Bank Transfer'
  | 'Cash on Delivery'
  | 'Corporate Invoice';

export type CustomerSegment = 'Retail' | 'Corporate' | 'Wholesale';

export type PortalMode = 'user' | 'admin';

export type UserTab = 'storefront' | 'galleries' | 'orders';

export type AdminTab = 'inventory' | 'analytics' | 'galleries';

export type WorkspaceTab = UserTab | AdminTab;

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: ProductCategory;
  price: number;
  wholesalePrice: number;
  stockCount: number;
  reorderThreshold: number;
  unit: string;
  description: string;
  specs: string;
  imageUrl: string;
  featured: boolean;
  totalSold: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Customer {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  company: string;
  city: string;
  segment: CustomerSegment;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  paymentMethod: PaymentMethod;
  paymentReference: string;
  orderType: 'Retail' | 'Wholesale';
  primaryCategory: string;
  itemSummary: string;
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderItem {
  id: string;
  orderId: string;
  customerId: string;
  productId: string;
  sku: string;
  productName: string;
  category: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface InventoryLog {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  changeType: 'Restock' | 'Order Deduction' | 'Adjustment' | 'Initial Stock';
  delta: number;
  previousStock: number;
  newStock: number;
  actorUid: string;
  actorName: string;
  note: string;
  createdAt?: unknown;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export type GalleryCollection =
  | 'Workstations & Display'
  | 'Printing & Archival Paper'
  | 'Executive Stationery'
  | 'Import Warehouse & Peripherals';

export interface GalleryFrame {
  id: string;
  title: string;
  collection: GalleryCollection;
  caption: string;
  technicalNote: string;
  imageUrl: string;
  fallbackIcon: 'laptop' | 'printer' | 'pen' | 'keyboard' | 'warehouse' | 'monitor';
  aspectRatio: '16:9' | '4:3';
  linkedProductId?: string;
  origin: string;
  isCustom?: boolean;
  createdBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

// Synchronized verbatim with firebase-blueprint.json
export const FIELD_LIMITS = {
  SKU_MAX: 40,
  SKU_PATTERN: /^[A-Z0-9-]+$/,
  NAME_MAX: 140,
  BRAND_MAX: 80,
  UNIT_MAX: 40,
  DESCRIPTION_MAX: 600,
  SPECS_MAX: 300,
  IMAGE_URL_MAX: 300000,
  GALLERY_NOTE_MAX: 240,
  GALLERY_ORIGIN_MAX: 120,
  CUSTOMER_NAME_MAX: 100,
  EMAIL_MAX: 150,
  PHONE_MAX: 40,
  COMPANY_MAX: 120,
  CITY_MAX: 80,
  ADDRESS_MAX: 240,
  PAYMENT_REF_MAX: 80,
  LOG_NOTE_MAX: 200,
} as const;
