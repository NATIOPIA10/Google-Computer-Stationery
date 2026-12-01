import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  PackageCheck,
  Send,
  ShoppingBag,
} from 'lucide-react';
import {
  db,
  formatTimestamp,
  handleFirestoreError,
  OperationType,
  TELEGRAM_HANDLE,
  TELEGRAM_URL,
} from '../firebase';
import type { Order, OrderStatus } from '../types';
import { formatETB } from '../utils/currency';

interface UserOrdersViewProps {
  orders: Order[];
  user: User | null;
  onSignIn: () => void;
  onBrowseStorefront: () => void;
}

const ORDER_STATUSES: ('All' | OrderStatus)[] = [
  'All',
  'Confirmed',
  'Packing',
  'Dispatched',
  'Delivered',
  'Cancelled',
];

export function UserOrdersView({
  orders,
  user,
  onSignIn,
  onBrowseStorefront,
}: UserOrdersViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const myOrders = useMemo(() => {
    if (!user) return [];
    return orders.filter((o) => o.customerId === user.uid);
  }, [orders, user]);

  const metrics = useMemo(() => {
    const active = myOrders.filter((o) => o.status !== 'Cancelled');
    const inTransit = myOrders.filter(
      (o) =>
        o.status === 'Confirmed' ||
        o.status === 'Packing' ||
        o.status === 'Dispatched'
    ).length;
    const totalSpent = active.reduce((s, o) => s + o.totalAmount, 0);
    return {
      totalCount: myOrders.length,
      inTransit,
      totalSpent,
    };
  }, [myOrders]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'All') return myOrders;
    return myOrders.filter((o) => o.status === statusFilter);
  }, [myOrders, statusFilter]);

  const handleCancelOrder = async (order: Order) => {
    if (!user || order.customerId !== user.uid || order.status !== 'Confirmed') {
      return;
    }
    setUpdatingOrderId(order.id);
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  return (
    <div className="space-y-8 py-6 sm:py-10 pb-16">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-mono text-stone-500 dark:text-slate-400">
            Customer Account · Live Order Tracking &amp; Receipts
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-stone-900 dark:text-white [text-wrap:balance]">
            My Orders &amp; Delivery Status
          </h1>
          <p className="mt-2 text-sm text-stone-600 dark:text-slate-300 max-w-2xl">
            Track your active hardware and stationery shipments in real time or
            manage confirmed orders before dispatch.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onBrowseStorefront}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-800 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4 text-[#0E6648] dark:text-emerald-400" />
            <span>Continue Shopping</span>
          </button>

          <a
            href={TELEGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-full bg-[#0E6648] hover:bg-[#0A533A] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>{TELEGRAM_HANDLE}</span>
          </a>
        </div>
      </div>

      {!user ? (
        <div className="bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-8 sm:p-12 text-center max-w-xl mx-auto space-y-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[#0E6648] dark:text-emerald-400 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-bold text-stone-900 dark:text-white">
            Sign In to View Your Orders
          </h2>
          <p className="text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
            Sign in with your Google account to view your personal order receipts,
            real-time packing and dispatch updates, and delivery history.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full bg-[#0E6648] hover:bg-[#0A533A] text-white text-sm font-semibold transition-colors"
            >
              <span>Sign In with Google</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Personal KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-stone-500 dark:text-slate-400">My Total Orders</p>
              <p className="mt-1.5 font-display tabular-nums text-2xl font-bold text-stone-900 dark:text-white">
                {metrics.totalCount}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-stone-500 dark:text-slate-400">Active / In Progress</p>
              <p className="mt-1.5 font-display tabular-nums text-2xl font-bold text-[#0E6648] dark:text-emerald-400">
                {metrics.inTransit}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-stone-500 dark:text-slate-400">Total Order Value</p>
              <p className="mt-1.5 font-display tabular-nums text-2xl font-bold text-stone-900 dark:text-white">
                {formatETB(metrics.totalSpent)}
              </p>
            </div>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {ORDER_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  statusFilter === status
                    ? 'bg-stone-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 text-stone-600 dark:text-slate-300'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
              <PackageCheck className="w-8 h-8 text-stone-300 dark:text-slate-700 mx-auto" />
              <p className="font-display text-lg font-semibold text-stone-900 dark:text-white">
                No orders found
              </p>
              <p className="text-sm text-stone-500 dark:text-slate-400">
                Browse the catalog and add items to your Order Bag to place your first order.
              </p>
              <button
                type="button"
                onClick={onBrowseStorefront}
                className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-full bg-[#0E6648] hover:bg-[#0A533A] text-white text-sm font-semibold transition-colors"
              >
                <span>Browse Catalog</span>
              </button>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-800/60 text-xs text-stone-500 dark:text-slate-400">
                      <th className="py-3.5 px-4">Order #</th>
                      <th className="py-3.5 px-4">Items</th>
                      <th className="py-3.5 px-4">Delivery Address</th>
                      <th className="py-3.5 px-4">Payment</th>
                      <th className="py-3.5 px-4 text-right">Total</th>
                      <th className="py-3.5 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                    {filteredOrders.map((order) => (
                      <tr key={order.id}>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="font-mono font-semibold text-stone-900 dark:text-white block">
                            {order.orderNumber}
                          </span>
                          <span className="text-[11px] font-mono text-stone-500 dark:text-slate-400">
                            {formatTimestamp(order.createdAt)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-stone-700 dark:text-slate-200 max-w-[260px]">
                          {order.itemSummary}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-stone-500 dark:text-slate-400 max-w-[220px] truncate">
                          {order.deliveryAddress}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-stone-600 dark:text-slate-300 whitespace-nowrap">
                          {order.paymentMethod}
                        </td>
                        <td className="py-3.5 px-4 text-right font-display tabular-nums font-bold text-stone-900 dark:text-white whitespace-nowrap">
                          {formatETB(order.totalAmount)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                                order.status === 'Delivered'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : order.status === 'Cancelled'
                                    ? 'text-red-600 dark:text-red-400'
                                    : 'text-[#0E6648] dark:text-emerald-400'
                              }`}
                            >
                              {order.status === 'Delivered' ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : (
                                <Clock className="w-3.5 h-3.5" />
                              )}
                              <span>{order.status}</span>
                            </span>

                            {order.status === 'Confirmed' && (
                              <button
                                type="button"
                                disabled={updatingOrderId === order.id}
                                onClick={() => handleCancelOrder(order)}
                                className="text-xs text-red-600 dark:text-red-400 hover:underline disabled:opacity-50"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
