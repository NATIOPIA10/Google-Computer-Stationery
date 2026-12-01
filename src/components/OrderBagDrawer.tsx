import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import {
  CheckCircle2,
  Database,
  Lock,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  db,
  handleFirestoreError,
  OperationType,
  TELEGRAM_HANDLE,
  TELEGRAM_URL,
} from '../firebase';
import {
  FIELD_LIMITS,
  type CartItem,
  type Customer,
  type CustomerSegment,
  type PaymentMethod,
  type Product,
} from '../types';
import { formatETB } from '../utils/currency';
import { ProductVisual } from './ProductVisual';

interface OrderBagDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: Product[];
  isFirestoreSeeded: boolean;
  pricingTier: 'retail' | 'wholesale';
  user: User | null;
  isAdmin?: boolean;
  syncingCatalog?: boolean;
  seedError?: string | null;
  onSyncCatalog?: () => Promise<void>;
  customerProfile: Customer | null;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onSignIn: () => void;
  onOrderComplete: () => void;
}

interface ReceiptSummary {
  orderNumber: string;
  totalAmount: number;
  itemCount: number;
  paymentMethod: PaymentMethod;
  deliveryAddress: string;
}

export function OrderBagDrawer({
  open,
  onClose,
  cart,
  products,
  isFirestoreSeeded,
  pricingTier,
  user,
  isAdmin = false,
  syncingCatalog = false,
  seedError = null,
  onSyncCatalog,
  customerProfile,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onSignIn,
  onOrderComplete,
}: OrderBagDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [company, setCompany] = useState('');
  const [city, setCity] = useState('Addis Ababa');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [segment, setSegment] = useState<CustomerSegment>('Retail');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    'Telebirr / Bank Transfer'
  );
  const [paymentReference, setPaymentReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ReceiptSummary | null>(null);

  useEffect(() => {
    if (customerProfile) {
      setCustomerName(customerProfile.displayName || user?.displayName || '');
      setCustomerPhone(customerProfile.phone || '');
      setCompany(customerProfile.company || '');
      setCity(customerProfile.city || 'Addis Ababa');
      setSegment(customerProfile.segment || 'Retail');
    } else if (user) {
      setCustomerName(user.displayName || '');
    }
  }, [customerProfile, user]);

  useEffect(() => {
    if (pricingTier === 'wholesale') {
      setSegment('Wholesale');
    }
  }, [pricingTier]);

  const cartLines = cart
    .map((ci) => {
      const product = products.find((p) => p.id === ci.productId);
      if (!product) return null;
      const unitPrice =
        pricingTier === 'wholesale' ? product.wholesalePrice : product.price;
      return {
        product,
        quantity: ci.quantity,
        unitPrice,
        lineTotal: unitPrice * ci.quantity,
      };
    })
    .filter((line): line is NonNullable<typeof line> => line !== null);

  const subtotal = cartLines.reduce((sum, l) => sum + l.lineTotal, 0);
  const itemCount = cartLines.reduce((sum, l) => sum + l.quantity, 0);
  const deliveryFee =
    subtotal === 0 || subtotal >= 50000 || pricingTier === 'wholesale' ? 0 : 500;
  const totalAmount = subtotal + deliveryFee;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!user) {
      onSignIn();
      return;
    }

    if (!isFirestoreSeeded) {
      if (isAdmin && onSyncCatalog) {
        await onSyncCatalog();
        setErrorMsg(
          'Live warehouse catalog sync was triggered. Please submit your order again.'
        );
        return;
      }
      setErrorMsg(
        'Warehouse catalog is not synchronized to Firestore yet. Ask the store admin to sign in once to initialize live inventory.'
      );
      return;
    }

    if (cartLines.length === 0) return;

    const cleanName = customerName.trim().slice(0, FIELD_LIMITS.CUSTOMER_NAME_MAX);
    const cleanPhone = customerPhone.trim().slice(0, FIELD_LIMITS.PHONE_MAX);
    const cleanAddress = deliveryAddress.trim().slice(0, FIELD_LIMITS.ADDRESS_MAX);
    const cleanCompany = company.trim().slice(0, FIELD_LIMITS.COMPANY_MAX);
    const cleanCity = city.trim().slice(0, FIELD_LIMITS.CITY_MAX);
    const cleanRef = paymentReference.trim().slice(0, FIELD_LIMITS.PAYMENT_REF_MAX);

    if (cleanName.length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (cleanPhone.length < 4) {
      setErrorMsg('Please enter a valid contact phone number.');
      return;
    }
    if (cleanAddress.length < 3) {
      setErrorMsg('Please enter a complete delivery address.');
      return;
    }

    setSubmitting(true);
    const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const orderNumber = `GCS-${String(Date.now()).slice(-6)}`;

    try {
      await runTransaction(db, async (tx) => {
        // 1. All reads MUST happen before writes in a Firestore transaction
        const customerRef = doc(db, 'customers', user.uid);
        const customerSnap = await tx.get(customerRef);

        const productSnaps = await Promise.all(
          cartLines.map((line) => tx.get(doc(db, 'products', line.product.id)))
        );

        const verifiedStocks: {
          line: (typeof cartLines)[number];
          currentStock: number;
          currentSold: number;
        }[] = [];

        for (let i = 0; i < cartLines.length; i++) {
          const snap = productSnaps[i];
          const line = cartLines[i];
          if (!snap.exists()) {
            throw new Error(`Product ${line.product.sku} is not yet synced in live warehouse.`);
          }
          const data = snap.data();
          const currentStock = Number(data.stockCount ?? 0);
          const currentSold = Number(data.totalSold ?? 0);
          if (currentStock < line.quantity) {
            throw new Error(
              `Insufficient live stock for ${line.product.name} (${currentStock} left).`
            );
          }
          verifiedStocks.push({ line, currentStock, currentSold });
        }

        // 2. Write Order Header
        const itemSummary = cartLines
          .map((l) => `${l.quantity}x ${l.product.name}`)
          .join(', ')
          .slice(0, 300);

        const orderRef = doc(db, 'orders', orderId);
        tx.set(orderRef, {
          orderNumber,
          customerId: user.uid,
          customerName: cleanName,
          customerEmail: (user.email || 'customer@local').slice(0, FIELD_LIMITS.EMAIL_MAX),
          customerPhone: cleanPhone,
          deliveryAddress: cleanAddress,
          paymentMethod,
          paymentReference: cleanRef || 'Pending Verification',
          orderType: pricingTier === 'wholesale' ? 'Wholesale' : 'Retail',
          primaryCategory: cartLines[0].product.category,
          itemSummary,
          itemCount,
          subtotal,
          deliveryFee,
          totalAmount,
          status: 'Confirmed',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // 3. Write Order Line Items + Decrement Product Stock + Write Immutable Inventory Logs
        for (const { line, currentStock, currentSold } of verifiedStocks) {
          const itemId = `itm_${line.product.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)}_${Math.random().toString(36).slice(2, 6)}`;
          tx.set(doc(db, 'orders', orderId, 'items', itemId), {
            orderId,
            customerId: user.uid,
            productId: line.product.id,
            sku: line.product.sku,
            productName: line.product.name,
            category: line.product.category,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            lineTotal: line.lineTotal,
          });

          const newStock = currentStock - line.quantity;
          tx.update(doc(db, 'products', line.product.id), {
            stockCount: newStock,
            totalSold: currentSold + line.quantity,
            updatedAt: serverTimestamp(),
          });

          const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
          tx.set(doc(db, 'inventoryLogs', logId), {
            productId: line.product.id,
            productName: line.product.name,
            sku: line.product.sku,
            changeType: 'Order Deduction',
            delta: -line.quantity,
            previousStock: currentStock,
            newStock,
            actorUid: user.uid,
            actorName: cleanName,
            note: `Online Order ${orderNumber}`,
            createdAt: serverTimestamp(),
          });
        }

        // 4. Update Customer Profile & Cumulative Metrics
        if (customerSnap.exists()) {
          const existingCust = customerSnap.data();
          tx.update(customerRef, {
            totalOrders: Number(existingCust.totalOrders ?? 0) + 1,
            totalSpent: Number(existingCust.totalSpent ?? 0) + totalAmount,
            lastOrderAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          // Safe fallback if profile didn't exist yet (matches create rule)
          tx.set(customerRef, {
            uid: user.uid,
            displayName: cleanName,
            email: (user.email || 'customer@local').slice(0, FIELD_LIMITS.EMAIL_MAX),
            phone: cleanPhone,
            company: cleanCompany,
            city: cleanCity,
            segment,
            totalOrders: 0,
            totalSpent: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });

      setReceipt({
        orderNumber,
        totalAmount,
        itemCount,
        paymentMethod,
        deliveryAddress: cleanAddress,
      });
      onClearCart();
      onOrderComplete();
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message.includes('Insufficient live stock') ||
          error.message.includes('not yet synced'))
      ) {
        setErrorMsg(error.message);
      } else {
        handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Order Bag and Checkout"
          className="fixed inset-0 z-50 flex justify-end bg-stone-950/55 dark:bg-black/75 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg h-full bg-white dark:bg-slate-900 border-l border-stone-200 dark:border-slate-800 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-stone-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#0E6648] dark:text-emerald-400" />
                <h2 className="font-display text-lg font-bold text-stone-900 dark:text-white">
                  {receipt ? 'Order Confirmed' : `Order Bag (${itemCount})`}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close Order Bag"
                onClick={() => {
                  setReceipt(null);
                  onClose();
                }}
                className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {receipt ? (
                <div className="space-y-6 py-4">
                  <div className="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center space-y-3">
                    <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
                    <p className="text-xs font-mono text-emerald-700 dark:text-emerald-300">
                      Order #{receipt.orderNumber} Confirmed — Preparing Shipment
                    </p>
                    <h3 className="font-display text-2xl font-bold text-stone-900 dark:text-white">
                      Thank You for Your Order
                    </h3>
                    <p className="text-sm text-stone-600 dark:text-slate-300">
                      Live warehouse inventory has been reserved and deducted for{' '}
                      <span className="font-mono font-semibold">{receipt.itemCount}</span> items.
                    </p>
                  </div>

                  <div className="border border-stone-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-stone-500 dark:text-slate-400">Order Reference</span>
                      <span className="font-mono font-semibold text-stone-900 dark:text-white">
                        {receipt.orderNumber}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500 dark:text-slate-400">Payment Method</span>
                      <span className="font-medium text-stone-900 dark:text-white">
                        {receipt.paymentMethod}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500 dark:text-slate-400">Delivery To</span>
                      <span className="font-medium text-right text-stone-900 dark:text-white max-w-[220px]">
                        {receipt.deliveryAddress}
                      </span>
                    </div>
                    <div className="pt-3 border-t border-stone-200 dark:border-slate-800 flex justify-between font-bold text-base">
                      <span className="text-stone-900 dark:text-white">Total Amount</span>
                      <span className="font-mono tabular-nums text-[#0E6648] dark:text-emerald-400">
                        {formatETB(receipt.totalAmount)}
                      </span>
                    </div>
                  </div>

                  <a
                    href={TELEGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0E6648] hover:bg-[#0A533A] text-white text-sm font-semibold transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    <span>Message {TELEGRAM_HANDLE}</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      setReceipt(null);
                      onClose();
                    }}
                    className="w-full min-h-[44px] px-4 py-2 rounded-lg border border-stone-200 dark:border-slate-700 text-sm font-medium text-stone-700 dark:text-slate-200"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : cartLines.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <ShoppingBag className="w-10 h-10 text-stone-300 dark:text-slate-700 mx-auto" />
                  <p className="font-display text-lg font-semibold text-stone-900 dark:text-white">
                    Your order bag is empty
                  </p>
                  <p className="text-sm text-stone-500 dark:text-slate-400">
                    Add computers, printers, paper cartons, or executive stationery from the catalog.
                  </p>
                </div>
              ) : (
                <>
                  {/* Line Items */}
                  <div className="space-y-3">
                    {cartLines.map(({ product, quantity, unitPrice, lineTotal }) => (
                      <div
                        key={product.id}
                        className="flex gap-3.5 p-3 rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-800/40"
                      >
                        <ProductVisual
                          imageUrl={product.imageUrl}
                          title={product.name}
                          className="w-20 h-20 rounded-lg shrink-0"
                          zoomOnHover={false}
                        />
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-display text-sm font-semibold text-stone-900 dark:text-white truncate">
                                {product.name}
                              </p>
                              <p className="text-xs font-medium tabular-nums text-stone-500 dark:text-slate-400">
                                {formatETB(unitPrice)} · {product.stockCount} in stock
                              </p>
                            </div>
                            <button
                              type="button"
                              aria-label={`Remove ${product.name}`}
                              onClick={() => onRemoveItem(product.id)}
                              className="p-1 text-stone-400 hover:text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between pt-2">
                            <div className="inline-flex items-center border border-stone-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() => onUpdateQty(product.id, -1)}
                                className="w-8 h-8 flex items-center justify-center text-stone-700 dark:text-slate-200"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-8 text-center text-xs tabular-nums font-semibold">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                disabled={quantity >= product.stockCount}
                                onClick={() => onUpdateQty(product.id, 1)}
                                className="w-8 h-8 flex items-center justify-center text-stone-700 dark:text-slate-200 disabled:opacity-40"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <span className="font-display tabular-nums text-sm font-bold text-stone-900 dark:text-white">
                              {formatETB(lineTotal)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Subtotal Summary */}
                  <div className="border-t border-b border-stone-200 dark:border-slate-800 py-4 space-y-2 text-sm">
                    <div className="flex justify-between text-stone-600 dark:text-slate-300">
                      <span>Subtotal ({pricingTier} tier)</span>
                      <span className="tabular-nums font-medium">{formatETB(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-stone-600 dark:text-slate-300">
                      <span>Courier Delivery (Free over ETB 50,000)</span>
                      <span className="tabular-nums font-medium">
                        {deliveryFee === 0 ? 'Free' : formatETB(deliveryFee)}
                      </span>
                    </div>
                    <div className="flex justify-between font-bold text-base text-stone-900 dark:text-white pt-1">
                      <span>Total Due</span>
                      <span className="font-display tabular-nums">
                        {formatETB(totalAmount)}
                      </span>
                    </div>
                  </div>

                  {/* Secure Checkout Form */}
                  {!user ? (
                    <div className="p-5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800/60 space-y-3 text-center">
                      <Lock className="w-6 h-6 text-[#0E6648] dark:text-emerald-400 mx-auto" />
                      <p className="font-display font-semibold text-stone-900 dark:text-white">
                        Sign In to Complete Secure Order
                      </p>
                      <p className="text-xs text-stone-500 dark:text-slate-400">
                        Verified Google sign-in secures your order receipt, live stock deduction,
                        and real-time shipment tracking.
                      </p>
                      <button
                        type="button"
                        onClick={onSignIn}
                        className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0E6648] hover:bg-[#0A533A] text-white text-sm font-semibold transition-colors"
                      >
                        Sign In with Google
                      </button>
                    </div>
                  ) : (
                    <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-sm font-semibold text-stone-900 dark:text-white">
                          Delivery &amp; Payment Verification
                        </h3>
                        <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                          Verified Session
                        </span>
                      </div>

                      {!isFirestoreSeeded && (
                        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-2.5">
                          <div className="flex items-start gap-2">
                            <Database className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
                            <div className="space-y-1">
                              <p className="font-semibold">
                                {syncingCatalog
                                  ? 'Synchronizing live warehouse catalog...'
                                  : 'Live warehouse inventory needs initialization'}
                              </p>
                              <p className="text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
                                {seedError
                                  ? `Sync error: ${seedError}`
                                  : isAdmin
                                    ? 'Click below to initialize all catalog SKUs in Firestore before completing checkout.'
                                    : 'The store admin must sign in once to initialize live inventory in Firestore.'}
                              </p>
                            </div>
                          </div>
                          {isAdmin && onSyncCatalog && (
                            <button
                              type="button"
                              disabled={syncingCatalog}
                              onClick={() => {
                                setErrorMsg(null);
                                void onSyncCatalog();
                              }}
                              className="w-full min-h-[36px] px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 disabled:opacity-50 text-white font-semibold transition-colors"
                            >
                              {syncingCatalog
                                ? 'Synchronizing Catalog...'
                                : 'Initialize Live Inventory Now'}
                            </button>
                          )}
                        </div>
                      )}

                      {errorMsg && (
                        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
                          {errorMsg}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-stone-600 dark:text-slate-300 mb-1">
                            Full Name
                          </label>
                          <input
                            required
                            maxLength={FIELD_LIMITS.CUSTOMER_NAME_MAX}
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            className="w-full min-h-[40px] px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-stone-600 dark:text-slate-300 mb-1">
                            Phone Number
                          </label>
                          <input
                            required
                            maxLength={FIELD_LIMITS.PHONE_MAX}
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                            placeholder="+251 9..."
                            className="w-full min-h-[40px] px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-stone-600 dark:text-slate-300 mb-1">
                            Company / Organization
                          </label>
                          <input
                            maxLength={FIELD_LIMITS.COMPANY_MAX}
                            value={company}
                            onChange={(e) => setCompany(e.target.value)}
                            placeholder="Optional"
                            className="w-full min-h-[40px] px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-stone-600 dark:text-slate-300 mb-1">
                            Customer Segment
                          </label>
                          <select
                            value={segment}
                            onChange={(e) =>
                              setSegment(e.target.value as CustomerSegment)
                            }
                            className="w-full min-h-[40px] px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-900 dark:text-white"
                          >
                            <option value="Retail">Retail</option>
                            <option value="Corporate">Corporate</option>
                            <option value="Wholesale">Wholesale</option>
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs text-stone-600 dark:text-slate-300 mb-1">
                            Delivery Address
                          </label>
                          <input
                            required
                            maxLength={FIELD_LIMITS.ADDRESS_MAX}
                            value={deliveryAddress}
                            onChange={(e) => setDeliveryAddress(e.target.value)}
                            placeholder="Bole / Piazza / Office Building & Floor"
                            className="w-full min-h-[40px] px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-stone-600 dark:text-slate-300 mb-1">
                            Payment Method
                          </label>
                          <select
                            value={paymentMethod}
                            onChange={(e) =>
                              setPaymentMethod(e.target.value as PaymentMethod)
                            }
                            className="w-full min-h-[40px] px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-900 dark:text-white"
                          >
                            <option value="Telebirr / Bank Transfer">
                              Telebirr / Bank Transfer
                            </option>
                            <option value="Cash on Delivery">Cash on Delivery</option>
                            <option value="Corporate Invoice">Corporate Invoice</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs text-stone-600 dark:text-slate-300 mb-1">
                            Payment Reference / PO #
                          </label>
                          <input
                            maxLength={FIELD_LIMITS.PAYMENT_REF_MAX}
                            value={paymentReference}
                            onChange={(e) => setPaymentReference(e.target.value)}
                            placeholder="Txn ID or PO number"
                            className="w-full min-h-[40px] px-3 py-2 text-sm font-mono rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-900 dark:text-white"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0E6648] hover:bg-[#0A533A] disabled:opacity-50 text-white text-sm font-semibold transition-colors"
                      >
                        <Lock className="w-4 h-4" />
                        <span>
                          {submitting
                            ? 'Processing Atomic Order...'
                            : `Place Secure Order · ${formatETB(totalAmount)}`}
                        </span>
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
