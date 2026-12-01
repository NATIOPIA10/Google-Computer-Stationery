import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import {
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  PackageCheck,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { db, formatTimestamp, handleFirestoreError, OperationType } from '../firebase';
import type { Customer, Order, OrderStatus, Product } from '../types';
import { formatETB } from '../utils/currency';

interface AnalyticsViewProps {
  products: Product[];
  orders: Order[];
  customers: Customer[];
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => void;
  externalSearchQuery?: string;
}

const ORDER_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Packing',
  'Dispatched',
  'Delivered',
  'Cancelled',
];

function getSmoothSvgPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${midX} ${p0.y.toFixed(1)}, ${midX} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export function AnalyticsView({
  products,
  orders,
  customers,
  user,
  isAdmin,
  onSignIn,
  externalSearchQuery = '',
}: AnalyticsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [showRevenueLine, setShowRevenueLine] = useState(true);
  const [showVolumeLine, setShowVolumeLine] = useState(true);
  const [activePointIdx, setActivePointIdx] = useState(0);

  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== 'Cancelled'),
    [orders]
  );

  const kpis = useMemo(() => {
    const grossRevenue = activeOrders.reduce((s, o) => s + o.totalAmount, 0);
    const orderCount = orders.length;
    const avgOrder = activeOrders.length > 0 ? grossRevenue / activeOrders.length : 0;
    const unitsOrdered = activeOrders.reduce((s, o) => s + o.itemCount, 0);
    const deliveredCount = orders.filter((o) => o.status === 'Delivered').length;
    return {
      grossRevenue,
      orderCount,
      avgOrder,
      unitsOrdered,
      deliveredCount,
      customerCount: customers.length,
    };
  }, [activeOrders, orders, customers.length]);

  // Top 4 Category Demand Share for Concentric Gauge
  const categoryBreakdown = useMemo(() => {
    const colors = ['#F59E0B', '#1D5BF5', '#10B981', '#F43F5E'];
    const map = new Map<string, { revenue: number; units: number }>();

    if (activeOrders.length > 0) {
      for (const ord of activeOrders) {
        const current = map.get(ord.primaryCategory) || { revenue: 0, units: 0 };
        current.revenue += ord.totalAmount;
        current.units += ord.itemCount;
        map.set(ord.primaryCategory, current);
      }
    } else {
      for (const p of products) {
        const current = map.get(p.category) || { revenue: 0, units: 0 };
        current.revenue += p.totalSold * p.price;
        current.units += p.totalSold;
        map.set(p.category, current);
      }
    }

    const sorted = Array.from(map.entries())
      .map(([category, vals]) => ({ category, ...vals }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 4);

    const totalRev = Math.max(
      1,
      sorted.reduce((s, r) => s + r.revenue, 0)
    );
    return sorted.map((r, idx) => ({
      ...r,
      color: colors[idx % colors.length],
      percent: Math.round((r.revenue / totalRev) * 100),
    }));
  }, [activeOrders, products]);

  // 4 Gradient Cards matching InventoryView's 4 Portfolio Cards
  const segmentCards = useMemo(() => {
    const config: {
      segment: 'Retail' | 'Corporate' | 'Wholesale';
      label: string;
      gradient: string;
    }[] = [
      {
        segment: 'Retail',
        label: 'Retail Orders',
        gradient: 'from-[#78BC27] via-[#68AA1D] to-[#569412]',
      },
      {
        segment: 'Corporate',
        label: 'Corporate Accounts',
        gradient: 'from-[#2A84EE] via-[#1E6EDB] to-[#1458BA]',
      },
      {
        segment: 'Wholesale',
        label: 'Wholesale Bulk',
        gradient: 'from-[#7145EC] via-[#5F34D9] to-[#4A22BD]',
      },
    ];

    const segCards = config.map((cfg) => {
      const matchedCusts = customers.filter((c) => c.segment === cfg.segment);
      const spend = matchedCusts.reduce((s, c) => s + c.totalSpent, 0);
      const count = matchedCusts.reduce((s, c) => s + c.totalOrders, 0);
      return {
        id: cfg.segment,
        label: cfg.label,
        value: formatETB(spend, { compact: true }),
        leftMeta: `${matchedCusts.length} Accounts`,
        rightMeta: `${count} Orders`,
        gradient: cfg.gradient,
      };
    });

    const deliveredTotal = orders
      .filter((o) => o.status === 'Delivered')
      .reduce((s, o) => s + o.totalAmount, 0);

    return [
      ...segCards,
      {
        id: 'Delivered',
        label: 'Delivered Revenue',
        value: formatETB(deliveredTotal, { compact: true }),
        leftMeta: `${kpis.deliveredCount} Completed`,
        rightMeta: `${kpis.unitsOrdered} Units`,
        gradient: 'from-[#F87D35] via-[#EE6822] to-[#DE5011]',
      },
    ];
  }, [customers, orders, kpis.deliveredCount, kpis.unitsOrdered]);

  // Dual-Spline Chart Data (Chronological orders or top SKU velocity)
  const chartPoints = useMemo(() => {
    const ordered = [...activeOrders].reverse().slice(-8);
    if (ordered.length === 0) {
      return products.slice(0, 8).map((p) => ({
        label: p.sku.replace('GCS-', ''),
        title: p.name,
        revenue: p.totalSold * p.price,
        units: p.totalSold,
      }));
    }
    return ordered.map((o) => ({
      label: o.orderNumber.replace('GCS-', '#'),
      title: `${o.customerName} (${o.itemCount} items)`,
      revenue: o.totalAmount,
      units: o.itemCount,
    }));
  }, [activeOrders, products]);

  const chartGeometry = useMemo(() => {
    const width = 620;
    const height = 195;
    const padX = 28;
    const padY = 22;
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;

    const maxRev = Math.max(1, ...chartPoints.map((b) => b.revenue));
    const maxUnits = Math.max(1, ...chartPoints.map((b) => b.units));

    const revPts = chartPoints.map((b, idx) => ({
      x:
        chartPoints.length > 1
          ? padX + (idx / (chartPoints.length - 1)) * usableW
          : width / 2,
      y: padY + usableH - (b.revenue / maxRev) * usableH,
      item: b,
    }));

    const unitPts = chartPoints.map((b, idx) => ({
      x:
        chartPoints.length > 1
          ? padX + (idx / (chartPoints.length - 1)) * usableW
          : width / 2,
      y: padY + usableH - (b.units / maxUnits) * usableH,
      item: b,
    }));

    return {
      width,
      height,
      maxRev,
      revPts,
      unitPts,
      revPath: getSmoothSvgPath(revPts),
      unitPath: getSmoothSvgPath(unitPts),
    };
  }, [chartPoints]);

  const filteredOrders = useMemo(() => {
    const q = externalSearchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = statusFilter === 'All' || o.status === statusFilter;
      const matchQ =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.itemSummary.toLowerCase().includes(q) ||
        o.deliveryAddress.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [orders, statusFilter, externalSearchQuery]);

  const handleStatusUpdate = async (order: Order, nextStatus: OrderStatus) => {
    if (!user) return;
    setUpdatingOrderId(order.id);
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'OrderNumber',
      'Customer',
      'Email',
      'OrderType',
      'Category',
      'Items',
      'TotalAmountETB',
      'PaymentMethod',
      'Status',
    ];
    const rows = orders.map((o) => [
      o.orderNumber,
      `"${o.customerName.replace(/"/g, '""')}"`,
      o.customerEmail,
      o.orderType,
      o.primaryCategory,
      o.itemCount,
      o.totalAmount.toFixed(2),
      `"${o.paymentMethod}"`,
      o.status,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `google-computer-stationery-orders-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const safeIdx = Math.min(activePointIdx, Math.max(0, chartPoints.length - 1));
  const highlightedPt = chartGeometry.revPts[safeIdx];

  return (
    <div className="space-y-6 pb-10">
      {/* Page Title & Action Row matching InventoryView */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Orders &amp; Analytics
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Live ETB revenue, category demand share, customer accounts, and fulfillment status
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {orders.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#1D5BF5] hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>Download CSV</span>
            </button>
          )}
          {!user && (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#1D5BF5] hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Lock className="w-4 h-4" />
              <span>Sign In for Live Order Data</span>
            </button>
          )}
        </div>
      </div>

      {/* Row 1: 4 Horizontal KPI Cards with Circular Icon Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
            <Banknote className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display tabular-nums text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-none">
              {formatETB(
                user
                  ? kpis.grossRevenue
                  : products.reduce((s, p) => s + p.totalSold * p.price, 0),
                { compact: true }
              )}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                Gross revenue
              </span>{' '}
              Active orders
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-[#1D5BF5] text-white flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display tabular-nums text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-none">
              {user
                ? kpis.orderCount
                : products.reduce((s, p) => s + p.totalSold, 0).toLocaleString('en-US')}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span className="font-semibold text-[#1D5BF5] dark:text-blue-400">
                {kpis.deliveredCount} delivered
              </span>{' '}
              · {kpis.unitsOrdered} units
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display tabular-nums text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-none">
              {formatETB(kpis.avgOrder, { compact: true })}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              Average order value
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-violet-600 text-white flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display tabular-nums text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-none">
              {isAdmin ? kpis.customerCount : products.length}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              {isAdmin ? 'Registered accounts' : 'Active catalog SKUs'}
            </p>
          </div>
        </div>
      </div>

      {/* Row 2: Concentric Radial Category Share (5 cols) + Dual-Spline Revenue Overview (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between shadow-2xs">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Category Demand Share
            </h2>
            <p className="text-xs text-slate-400 dark:text-slate-400">
              Revenue &amp; unit volume by product line
            </p>
          </div>

          <div className="my-4 flex items-center justify-center">
            <svg
              viewBox="0 0 240 132"
              className="w-full max-w-[260px] overflow-visible"
              aria-label="Category demand share gauge"
            >
              {categoryBreakdown.map((row, idx) => {
                const radius = 98 - idx * 20;
                const circumference = Math.PI * radius;
                const dash = Math.max(0.08, row.percent / 100) * circumference;
                return (
                  <g key={row.category}>
                    <path
                      d={`M ${120 - radius} 120 A ${radius} ${radius} 0 0 1 ${120 + radius} 120`}
                      fill="none"
                      stroke="currentColor"
                      className="text-slate-100 dark:text-slate-800"
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                    <path
                      d={`M ${120 - radius} 120 A ${radius} ${radius} 0 0 1 ${120 + radius} 120`}
                      fill="none"
                      stroke={row.color}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={`${dash} ${circumference}`}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="space-y-2.5">
            {categoryBreakdown.map((row) => (
              <div
                key={row.category}
                className="flex items-center justify-between text-xs sm:text-sm py-1 px-2"
              >
                <span className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: row.color }}
                  />
                  <span className="font-medium truncate max-w-[160px]">
                    {row.category} ({row.percent}%)
                  </span>
                </span>
                <span className="font-display tabular-nums font-bold text-slate-900 dark:text-white">
                  {formatETB(row.revenue, { compact: true })}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Dual-Spline Order Revenue Trajectory */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {activeOrders.length > 0
                  ? 'Order Revenue Overview'
                  : 'SKU Sales Velocity'}
              </h2>
              <p className="text-xs text-slate-400 dark:text-slate-400">
                {activeOrders.length > 0
                  ? 'Live verified transactions in chronological sequence'
                  : 'Baseline catalog performance prior to live order intake'}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowRevenueLine((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <span
                  className={`w-4 h-4 rounded-full flex items-center justify-center border ${
                    showRevenueLine
                      ? 'bg-[#1D5BF5] border-[#1D5BF5] text-white'
                      : 'border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {showRevenueLine && <Check className="w-2.5 h-2.5" />}
                </span>
                <span>Revenue</span>
              </button>

              <button
                type="button"
                onClick={() => setShowVolumeLine((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <span
                  className={`w-4 h-4 rounded-full flex items-center justify-center border ${
                    showVolumeLine
                      ? 'bg-orange-500 border-orange-500 text-white'
                      : 'border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {showVolumeLine && <Check className="w-2.5 h-2.5" />}
                </span>
                <span>Units</span>
              </button>
            </div>
          </div>

          <div className="relative mt-5">
            {highlightedPt && (
              <div className="mb-2 sm:mb-0 sm:absolute sm:right-4 sm:top-1 z-10 inline-flex flex-col px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md text-xs">
                <span className="font-display font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatETB(highlightedPt.item.revenue, { compact: true })}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                  {highlightedPt.item.title}
                </span>
              </div>
            )}

            <svg
              viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
              className="w-full h-52 overflow-visible"
              aria-label="Order revenue trajectory chart"
            >
              {[0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = 22 + (1 - ratio) * (chartGeometry.height - 44);
                const val = formatETB(chartGeometry.maxRev * ratio, { compact: true });
                return (
                  <g key={ratio}>
                    <line
                      x1="46"
                      y1={y}
                      x2={chartGeometry.width - 12}
                      y2={y}
                      stroke="currentColor"
                      className="text-slate-100 dark:text-slate-800"
                      strokeDasharray="4 4"
                    />
                    <text
                      x="0"
                      y={y + 4}
                      className="fill-slate-400 text-[9px] font-mono"
                    >
                      {val.replace('ETB ', '')}
                    </text>
                  </g>
                );
              })}

              {showVolumeLine && chartGeometry.unitPath && (
                <path
                  d={chartGeometry.unitPath}
                  fill="none"
                  stroke="#F97316"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              )}

              {showRevenueLine && chartGeometry.revPath && (
                <path
                  d={chartGeometry.revPath}
                  fill="none"
                  stroke="#1D5BF5"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              )}

              {chartGeometry.revPts.map((pt, idx) => {
                const active = idx === safeIdx;
                return (
                  <g key={`${pt.item.label}-${idx}`}>
                    {showRevenueLine && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={active ? 6 : 3.5}
                        fill={active ? '#1D5BF5' : '#FFFFFF'}
                        stroke="#1D5BF5"
                        strokeWidth="2.5"
                        className="cursor-pointer transition-all"
                        onClick={() => setActivePointIdx(idx)}
                      />
                    )}
                    {showVolumeLine && chartGeometry.unitPts[idx] && (
                      <circle
                        cx={chartGeometry.unitPts[idx].x}
                        cy={chartGeometry.unitPts[idx].y}
                        r={active ? 5.5 : 3}
                        fill={active ? '#F97316' : '#FFFFFF'}
                        stroke="#F97316"
                        strokeWidth="2.2"
                        className="cursor-pointer transition-all"
                        onClick={() => setActivePointIdx(idx)}
                      />
                    )}
                  </g>
                );
              })}
            </svg>

            <div className="mt-1 flex items-center justify-between px-4 text-[11px] font-mono text-slate-400">
              {chartPoints.map((pt, idx) => (
                <button
                  key={`${pt.label}-${idx}`}
                  type="button"
                  onClick={() => setActivePointIdx(idx)}
                  className={`truncate max-w-[68px] transition-colors ${
                    idx === safeIdx
                      ? 'font-bold text-slate-900 dark:text-white'
                      : 'hover:text-slate-600 dark:hover:text-slate-200'
                  }`}
                >
                  {pt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: 4 Vibrant Gradient Segment Cards matching InventoryView */}
      {isAdmin && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {segmentCards.map((card) => (
            <div
              key={card.id}
              className={`relative overflow-hidden rounded-2xl p-5 text-white bg-gradient-to-br ${card.gradient} shadow-sm`}
            >
              <div
                aria-hidden="true"
                className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/15 pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute right-6 -bottom-10 w-28 h-28 rounded-full bg-black/10 pointer-events-none"
              />
              <div className="relative">
                <p className="text-xs text-white/80 font-medium">{card.label}</p>
                <p className="mt-1 font-display tabular-nums text-xl sm:text-2xl font-bold text-white">
                  {card.value}
                </p>
              </div>
              <div className="relative mt-6 pt-3 border-t border-white/15 flex items-center justify-between text-xs">
                <span className="tabular-nums font-semibold">
                  {card.leftMeta}
                </span>
                <span className="tabular-nums font-semibold">
                  {card.rightMeta}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Row 4: Bottom Split — Order Fulfillment Queue (8 cols) + Top Customers (4 cols) */}
      {user && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <section className="xl:col-span-8 bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
            <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {isAdmin ? 'Live Order Fulfillment Queue' : 'Your Order History'}
                </h2>
                <p className="text-xs text-slate-400 dark:text-slate-400">
                  {filteredOrders.length} orders matching filter
                </p>
              </div>

              <div className="inline-flex items-center p-1 rounded-full bg-slate-100 dark:bg-slate-800 overflow-x-auto max-w-full">
                {(['All', ...ORDER_STATUSES] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                      statusFilter === status
                        ? 'bg-[#1D5BF5] text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <PackageCheck className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No orders in this status yet.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-medium text-slate-400">
                      <th className="py-3 px-5">Order #</th>
                      <th className="py-3 px-3">Customer &amp; Items</th>
                      <th className="py-3 px-3">Payment</th>
                      <th className="py-3 px-3 text-right">Total</th>
                      <th className="py-3 px-5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredOrders.map((order) => (
                      <tr
                        key={order.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                                order.status === 'Delivered'
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600'
                                  : order.status === 'Cancelled'
                                    ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600'
                                    : 'bg-blue-50 dark:bg-blue-950/60 text-[#1D5BF5]'
                              }`}
                            >
                              {order.status === 'Delivered' ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : (
                                <Clock className="w-4 h-4" />
                              )}
                            </div>
                            <div>
                              <span className="font-mono font-semibold text-slate-900 dark:text-white block">
                                {order.orderNumber}
                              </span>
                              <span className="text-[11px] font-mono text-slate-400">
                                {formatTimestamp(order.createdAt)}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {order.customerName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[240px]">
                            {order.itemSummary}
                          </p>
                        </td>
                        <td className="py-3.5 px-3 text-xs text-slate-500 dark:text-slate-300 whitespace-nowrap">
                          {order.paymentMethod}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white whitespace-nowrap">
                          {formatETB(order.totalAmount)}
                        </td>
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          {isAdmin ? (
                            <select
                              aria-label={`Update status for ${order.orderNumber}`}
                              disabled={updatingOrderId === order.id}
                              value={order.status}
                              onChange={(e) =>
                                handleStatusUpdate(order, e.target.value as OrderStatus)
                              }
                              className="min-h-[36px] px-2.5 py-1 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                            >
                              {ORDER_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span
                              className={`text-xs font-semibold ${
                                order.status === 'Delivered'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : order.status === 'Cancelled'
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-[#1D5BF5] dark:text-blue-400'
                              }`}
                            >
                              {order.status}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Right Column: Registered Customer Accounts */}
          {isAdmin && (
            <section className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#1D5BF5] dark:text-blue-400" />
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Top Customer Accounts
                  </h2>
                </div>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {customers.length} total
                </span>
              </div>

              {customers.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  No customer profiles registered yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {customers.slice(0, 7).map((cust) => {
                    const initials = cust.displayName
                      .split(' ')
                      .slice(0, 2)
                      .map((p) => p[0]?.toUpperCase() || '')
                      .join('');
                    return (
                      <div
                        key={cust.uid}
                        className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800 last:border-0"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-slate-800 text-[#1D5BF5] dark:text-blue-400 flex items-center justify-center text-xs font-bold shrink-0">
                            {initials || 'CU'}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {cust.displayName}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {cust.segment} · {cust.city || 'Addis Ababa'}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="font-mono tabular-nums text-xs font-bold text-slate-900 dark:text-white block">
                            {formatETB(cust.totalSpent, { compact: true })}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                            {cust.totalOrders} orders
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
