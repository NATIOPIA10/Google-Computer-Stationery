import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpDown,
  ArrowUpRight,
  Banknote,
  Check,
  CheckCircle2,
  Database,
  Edit3,
  History,
  Keyboard,
  Laptop,
  Package,
  PackagePlus,
  PenTool,
  Plus,
  Printer,
  Search,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  HERO_IMAGE,
  LAPTOP_IMAGE,
  PERIPHERALS_IMAGE,
  PRINTER_IMAGE,
  SEED_PRODUCTS,
  STATIONERY_IMAGE,
  WAREHOUSE_IMAGE,
} from '../data/catalog';
import { db, formatTimestamp, handleFirestoreError, OperationType } from '../firebase';
import {
  FIELD_LIMITS,
  type InventoryLog,
  type Product,
  type ProductCategory,
} from '../types';
import { formatETB } from '../utils/currency';
import { compressImageFile } from '../utils/imageCompress';

interface InventoryViewProps {
  products: Product[];
  isFirestoreSeeded: boolean;
  inventoryLogs: InventoryLog[];
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => void;
  onSyncCatalog?: () => Promise<void>;
  syncingCatalog?: boolean;
  seedError?: string | null;
  externalSearchQuery?: string;
  onExternalSearchChange?: (q: string) => void;
  openAddTrigger?: number;
  lowStockTrigger?: number;
  ledgerTrigger?: number;
}

const CATEGORIES: ProductCategory[] = [
  'Computers',
  'Printers & Paper',
  'Peripherals',
  'Executive Stationery',
  'Office Supplies',
];

const PRESET_IMAGES = [
  { label: 'Workstation Laptop Photo', url: LAPTOP_IMAGE },
  { label: 'Showroom 4K Monitor Photo', url: HERO_IMAGE },
  { label: 'Enterprise Laser Printer & Paper', url: PRINTER_IMAGE },
  { label: 'Executive Stationery Suite', url: STATIONERY_IMAGE },
  { label: 'Mechanical Keyboard & USB-C Hub', url: PERIPHERALS_IMAGE },
  { label: 'Wholesale Warehouse Aisles', url: WAREHOUSE_IMAGE },
  { label: 'Technical Specification Plate (No Photo)', url: '' },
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

export function InventoryView({
  products,
  isFirestoreSeeded,
  inventoryLogs,
  user,
  isAdmin,
  onSignIn,
  onSyncCatalog,
  syncingCatalog = false,
  seedError = null,
  externalSearchQuery,
  onExternalSearchChange,
  openAddTrigger = 0,
  lowStockTrigger = 0,
  ledgerTrigger = 0,
}: InventoryViewProps) {
  const [localSearch, setLocalSearch] = useState('');
  const searchQuery = externalSearchQuery !== undefined ? externalSearchQuery : localSearch;
  const setSearchQuery = onExternalSearchChange || setLocalSearch;

  const [categoryFilter, setCategoryFilter] = useState<'All' | ProductCategory>('All');
  const [statusSegment, setStatusSegment] = useState<'all' | 'low' | 'out'>('all');
  const [sortBy, setSortBy] = useState<'stockAsc' | 'stockDesc' | 'soldDesc'>('stockAsc');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Analytics widget interactive states
  const [showStockSeries, setShowStockSeries] = useState(true);
  const [showSoldSeries, setShowSoldSeries] = useState(true);
  const [chartSortMode, setChartSortMode] = useState<'topValue' | 'topStock' | 'topSold'>('topValue');
  const [activeChartIndex, setActiveChartIndex] = useState<number>(2);

  // Quick Stock Adjustment Card state
  const [quickProductId, setQuickProductId] = useState<string>('');
  const [quickQty, setQuickQty] = useState<string>('10');
  const [quickMode, setQuickMode] = useState<'restock' | 'deduct'>('restock');

  // Modal state for Add / Edit SKU
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form state
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Computers');
  const [price, setPrice] = useState('12000');
  const [wholesalePrice, setWholesalePrice] = useState('10000');
  const [stockCount, setStockCount] = useState('20');
  const [reorderThreshold, setReorderThreshold] = useState('5');
  const [unit, setUnit] = useState('Unit');
  const [specs, setSpecs] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(LAPTOP_IMAGE);
  const [featured, setFeatured] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!quickProductId && products.length > 0) {
      setQuickProductId(products[0].id);
    }
  }, [products, quickProductId]);

  useEffect(() => {
    if (openAddTrigger > 0 && isAdmin) {
      openAddModal();
    }
  }, [openAddTrigger]);

  useEffect(() => {
    if (lowStockTrigger > 0) {
      setStatusSegment('low');
      document.getElementById('live-inventory-table')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [lowStockTrigger]);

  useEffect(() => {
    if (ledgerTrigger > 0) {
      document.getElementById('movement-ledger')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [ledgerTrigger]);

  const metrics = useMemo(() => {
    const totalUnits = products.reduce((s, p) => s + p.stockCount, 0);
    const totalSold = products.reduce((s, p) => s + p.totalSold, 0);
    const lowStockCount = products.filter(
      (p) => p.stockCount <= p.reorderThreshold
    ).length;
    const outOfStockCount = products.filter((p) => p.stockCount <= 0).length;
    const totalValuation = products.reduce(
      (s, p) => s + p.stockCount * p.wholesalePrice,
      0
    );
    const retailValuation = products.reduce(
      (s, p) => s + p.stockCount * p.price,
      0
    );
    return {
      totalSkus: products.length,
      totalUnits,
      totalSold,
      lowStockCount,
      outOfStockCount,
      totalValuation,
      retailValuation,
    };
  }, [products]);

  // 4 Category Groups matching the 4 Donut Arcs & 4 Gradient Cards
  const categoryStats = useMemo(() => {
    const groups: {
      id: ProductCategory;
      label: string;
      shortLabel: string;
      color: string;
      gradient: string;
      matches: (cat: ProductCategory) => boolean;
    }[] = [
      {
        id: 'Computers',
        label: 'Computers & Systems',
        shortLabel: 'Computers',
        color: '#F59E0B',
        gradient: 'from-[#78BC27] via-[#68AA1D] to-[#569412]',
        matches: (c) => c === 'Computers',
      },
      {
        id: 'Peripherals',
        label: 'SSDs & Peripherals',
        shortLabel: 'SSDs & Gear',
        color: '#1D5BF5',
        gradient: 'from-[#2A84EE] via-[#1E6EDB] to-[#1458BA]',
        matches: (c) => c === 'Peripherals',
      },
      {
        id: 'Printers & Paper',
        label: 'Printers & Paper',
        shortLabel: 'Printers',
        color: '#10B981',
        gradient: 'from-[#7145EC] via-[#5F34D9] to-[#4A22BD]',
        matches: (c) => c === 'Printers & Paper',
      },
      {
        id: 'Executive Stationery',
        label: 'Stationery & Office',
        shortLabel: 'Stationery',
        color: '#F43F5E',
        gradient: 'from-[#F87D35] via-[#EE6822] to-[#DE5011]',
        matches: (c) => c === 'Executive Stationery' || c === 'Office Supplies',
      },
    ];

    const totalVal = Math.max(1, metrics.totalValuation);
    return groups.map((g) => {
      const items = products.filter((p) => g.matches(p.category));
      const units = items.reduce((s, p) => s + p.stockCount, 0);
      const val = items.reduce((s, p) => s + p.stockCount * p.wholesalePrice, 0);
      const pct = Math.round((val / totalVal) * 100);
      return {
        ...g,
        skuCount: items.length,
        units,
        value: val,
        percent: pct,
      };
    });
  }, [products, metrics.totalValuation]);

  // Chart data (8 SKUs)
  const chartProducts = useMemo(() => {
    const sorted = [...products].sort((a, b) => {
      if (chartSortMode === 'topStock') return b.stockCount - a.stockCount;
      if (chartSortMode === 'topSold') return b.totalSold - a.totalSold;
      return b.stockCount * b.wholesalePrice - a.stockCount * a.wholesalePrice;
    });
    return sorted.slice(0, 8);
  }, [products, chartSortMode]);

  const chartGeometry = useMemo(() => {
    const width = 620;
    const height = 195;
    const padX = 28;
    const padY = 22;
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;

    const maxVal = Math.max(
      10,
      ...chartProducts.map((p) => Math.max(p.stockCount, p.totalSold))
    );

    const stockPts = chartProducts.map((p, idx) => {
      const x =
        chartProducts.length > 1
          ? padX + (idx / (chartProducts.length - 1)) * usableW
          : width / 2;
      const y = padY + usableH - (p.stockCount / maxVal) * usableH;
      return { x, y, product: p };
    });

    const soldPts = chartProducts.map((p, idx) => {
      const x =
        chartProducts.length > 1
          ? padX + (idx / (chartProducts.length - 1)) * usableW
          : width / 2;
      const y = padY + usableH - (p.totalSold / maxVal) * usableH;
      return { x, y, product: p };
    });

    return {
      width,
      height,
      maxVal,
      stockPts,
      soldPts,
      stockPath: getSmoothSvgPath(stockPts),
      soldPath: getSmoothSvgPath(soldPts),
    };
  }, [chartProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchCat = categoryFilter === 'All' || p.category === categoryFilter;
      const matchStatus =
        statusSegment === 'all'
          ? true
          : statusSegment === 'low'
            ? p.stockCount <= p.reorderThreshold
            : p.stockCount <= 0;
      const matchQ =
        !q ||
        p.sku.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q);
      return matchCat && matchStatus && matchQ;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'stockAsc') return a.stockCount - b.stockCount;
      if (sortBy === 'stockDesc') return b.stockCount - a.stockCount;
      return b.totalSold - a.totalSold;
    });
  }, [products, searchQuery, categoryFilter, statusSegment, sortBy]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleSeedCatalog = async () => {
    if (!user || !isAdmin) return;
    if (onSyncCatalog) {
      await onSyncCatalog();
      return;
    }
    setSeeding(true);
    try {
      const productsBatch = writeBatch(db);
      for (const item of SEED_PRODUCTS) {
        productsBatch.set(doc(db, 'products', item.id), {
          sku: item.sku,
          name: item.name,
          brand: item.brand,
          category: item.category,
          price: item.price,
          wholesalePrice: item.wholesalePrice,
          stockCount: item.stockCount,
          reorderThreshold: item.reorderThreshold,
          unit: item.unit,
          description: item.description,
          specs: item.specs,
          imageUrl: item.imageUrl,
          featured: item.featured,
          totalSold: item.totalSold,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await productsBatch.commit();

      const logsBatch = writeBatch(db);
      for (const item of SEED_PRODUCTS) {
        logsBatch.set(doc(collection(db, 'inventoryLogs')), {
          productId: item.id,
          productName: item.name,
          sku: item.sku,
          changeType: 'Initial Stock',
          delta: item.stockCount,
          previousStock: 0,
          newStock: item.stockCount,
          actorUid: user.uid,
          actorName: user.displayName || user.email || 'Admin',
          note: 'Initial warehouse catalog synchronization',
          createdAt: serverTimestamp(),
        });
      }
      await logsBatch.commit();
      showToast('Live warehouse catalog synchronized to Firestore.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'products');
    } finally {
      setSeeding(false);
    }
  };

  const handleAdjustStock = async (product: Product, delta: number, customNote?: string) => {
    if (!user || !isAdmin || !isFirestoreSeeded) return;
    const nextStock = Math.max(0, product.stockCount + delta);
    const actualDelta = nextStock - product.stockCount;
    if (actualDelta === 0) return;

    setBusyId(product.id);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'products', product.id), {
        stockCount: nextStock,
        updatedAt: serverTimestamp(),
      });
      const logRef = doc(collection(db, 'inventoryLogs'));
      batch.set(logRef, {
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        changeType: actualDelta > 0 ? 'Restock' : 'Adjustment',
        delta: actualDelta,
        previousStock: product.stockCount,
        newStock: nextStock,
        actorUid: user.uid,
        actorName: user.displayName || user.email || 'Admin',
        note:
          customNote ||
          (actualDelta > 0
            ? `Warehouse restock (+${actualDelta} ${product.unit})`
            : `Manual stock adjustment (${actualDelta})`),
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      showToast(`${product.sku} updated to ${nextStock} units.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `products/${product.id}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = products.find((p) => p.id === quickProductId);
    const amount = Math.floor(Number(quickQty));
    if (!target || Number.isNaN(amount) || amount <= 0) return;
    const delta = quickMode === 'restock' ? amount : -amount;
    await handleAdjustStock(
      target,
      delta,
      `Quick console ${quickMode === 'restock' ? 'restock' : 'deduction'} (${delta > 0 ? '+' : ''}${delta})`
    );
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setSku('');
    setName('');
    setBrand('');
    setCategory('Computers');
    setPrice('12000');
    setWholesalePrice('10000');
    setStockCount('25');
    setReorderThreshold('5');
    setUnit('Unit');
    setSpecs('');
    setDescription('');
    setImageUrl(LAPTOP_IMAGE);
    setFeatured(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setSku(product.sku);
    setName(product.name);
    setBrand(product.brand);
    setCategory(product.category);
    setPrice(String(product.price));
    setWholesalePrice(String(product.wholesalePrice));
    setStockCount(String(product.stockCount));
    setReorderThreshold(String(product.reorderThreshold));
    setUnit(product.unit);
    setSpecs(product.specs);
    setDescription(product.description);
    setImageUrl(product.imageUrl);
    setFeatured(product.featured);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;

    const cleanSku = sku.trim().toUpperCase();
    const cleanName = name.trim();
    const cleanBrand = brand.trim();
    const cleanUnit = unit.trim();
    const cleanSpecs = specs.trim();
    const cleanDesc = description.trim();
    const numPrice = Number(price);
    const numWholesale = Number(wholesalePrice);
    const intStock = Math.floor(Number(stockCount));
    const intThreshold = Math.floor(Number(reorderThreshold));

    if (!FIELD_LIMITS.SKU_PATTERN.test(cleanSku) || cleanSku.length < 2 || cleanSku.length > FIELD_LIMITS.SKU_MAX) {
      setFormError('SKU must be 2-40 uppercase letters, numbers, or hyphens (e.g. GCS-LT-1500).');
      return;
    }
    if (cleanName.length < 2 || cleanName.length > FIELD_LIMITS.NAME_MAX) {
      setFormError(`Product name must be 2-${FIELD_LIMITS.NAME_MAX} characters.`);
      return;
    }
    if (cleanBrand.length < 1 || cleanBrand.length > FIELD_LIMITS.BRAND_MAX) {
      setFormError(`Brand must be 1-${FIELD_LIMITS.BRAND_MAX} characters.`);
      return;
    }
    if (Number.isNaN(numPrice) || numPrice <= 0 || Number.isNaN(numWholesale) || numWholesale <= 0) {
      setFormError('Retail and wholesale prices must be greater than zero.');
      return;
    }
    if (Number.isNaN(intStock) || intStock < 0 || Number.isNaN(intThreshold) || intThreshold < 0) {
      setFormError('Stock count and reorder threshold must be zero or greater.');
      return;
    }
    if (cleanDesc.length < 2 || cleanDesc.length > FIELD_LIMITS.DESCRIPTION_MAX) {
      setFormError(`Description must be 2-${FIELD_LIMITS.DESCRIPTION_MAX} characters.`);
      return;
    }

    setBusyId(editingProduct?.id || 'new');
    try {
      const batch = writeBatch(db);
      if (editingProduct) {
        const ref = doc(db, 'products', editingProduct.id);
        batch.update(ref, {
          sku: cleanSku,
          name: cleanName,
          brand: cleanBrand,
          category,
          price: numPrice,
          wholesalePrice: numWholesale,
          stockCount: intStock,
          reorderThreshold: intThreshold,
          unit: cleanUnit.slice(0, FIELD_LIMITS.UNIT_MAX),
          specs: cleanSpecs.slice(0, FIELD_LIMITS.SPECS_MAX),
          description: cleanDesc,
          imageUrl: imageUrl.slice(0, FIELD_LIMITS.IMAGE_URL_MAX),
          featured,
          updatedAt: serverTimestamp(),
        });

        if (intStock !== editingProduct.stockCount) {
          const delta = intStock - editingProduct.stockCount;
          batch.set(doc(collection(db, 'inventoryLogs')), {
            productId: editingProduct.id,
            productName: cleanName,
            sku: cleanSku,
            changeType: delta > 0 ? 'Restock' : 'Adjustment',
            delta,
            previousStock: editingProduct.stockCount,
            newStock: intStock,
            actorUid: user.uid,
            actorName: user.displayName || user.email || 'Admin',
            note: 'Updated via SKU editor',
            createdAt: serverTimestamp(),
          });
        }
        await batch.commit();
        showToast(`Updated ${cleanSku}.`);
      } else {
        const newId = `sku-${cleanSku.toLowerCase().replace(/[^a-z0-9-]/g, '')}-${Date.now().toString().slice(-4)}`;
        const ref = doc(db, 'products', newId);
        batch.set(ref, {
          sku: cleanSku,
          name: cleanName,
          brand: cleanBrand,
          category,
          price: numPrice,
          wholesalePrice: numWholesale,
          stockCount: intStock,
          reorderThreshold: intThreshold,
          unit: cleanUnit.slice(0, FIELD_LIMITS.UNIT_MAX),
          specs: cleanSpecs.slice(0, FIELD_LIMITS.SPECS_MAX),
          description: cleanDesc,
          imageUrl: imageUrl.slice(0, FIELD_LIMITS.IMAGE_URL_MAX),
          featured,
          totalSold: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(collection(db, 'inventoryLogs')), {
          productId: newId,
          productName: cleanName,
          sku: cleanSku,
          changeType: 'Initial Stock',
          delta: intStock,
          previousStock: 0,
          newStock: intStock,
          actorUid: user.uid,
          actorName: user.displayName || user.email || 'Admin',
          note: 'New SKU registered in inventory system',
          createdAt: serverTimestamp(),
        });
        await batch.commit();
        showToast(`Added ${cleanSku} to warehouse inventory.`);
      }
      setModalOpen(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'products');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!user || !isAdmin) return;
    setBusyId(product.id);
    try {
      await deleteDoc(doc(db, 'products', product.id));
      setConfirmDeleteId(null);
      showToast(`Removed ${product.sku} from catalog.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `products/${product.id}`);
    } finally {
      setBusyId(null);
    }
  };

  const getCategoryIcon = (cat: ProductCategory) => {
    if (cat === 'Printers & Paper') return Printer;
    if (cat === 'Peripherals') return Keyboard;
    if (cat === 'Executive Stationery') return PenTool;
    return Laptop;
  };

  const quickProduct = products.find((p) => p.id === quickProductId) || products[0];
  const quickSelectedQty = Math.max(0, Math.floor(Number(quickQty) || 0));
  const safeChartIdx = Math.min(activeChartIndex, Math.max(0, chartProducts.length - 1));
  const highlightedChartPt = chartGeometry.stockPts[safeChartIdx];

  return (
    <div className="space-y-6 pb-10">
      {/* Page Title & Action Row matching Boltz Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Inventory Dashboard
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Live warehouse stock valuation, SKU demand velocity, and atomic restock logs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            aria-label="Filter dashboard by category"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as 'All' | ProductCategory)
            }
            className="min-h-[40px] px-3.5 py-2 text-xs sm:text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 shadow-2xs"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {isAdmin && !isFirestoreSeeded && (
            <button
              type="button"
              disabled={seeding || syncingCatalog}
              onClick={handleSeedCatalog}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl border border-[#1D5BF5] text-[#1D5BF5] dark:text-blue-400 bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Database className="w-4 h-4" />
              <span>{seeding || syncingCatalog ? 'Syncing...' : 'Sync Seed Catalog'}</span>
            </button>
          )}

          {isAdmin ? (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#1D5BF5] hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shadow-xs"
            >
              <PackagePlus className="w-4 h-4" />
              <span>Add New SKU</span>
            </button>
          ) : !user ? (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#1D5BF5] hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <span>Sign In as Admin</span>
            </button>
          ) : null}
        </div>
      </div>

      {seedError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-sm font-medium flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="truncate">Catalog sync warning: {seedError}</span>
          </div>
          {isAdmin && (
            <button
              type="button"
              disabled={seeding || syncingCatalog}
              onClick={handleSeedCatalog}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {seeding || syncingCatalog ? 'Retrying...' : 'Retry Sync'}
            </button>
          )}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-sm font-medium flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Row 1: 4 Horizontal KPI Cards with Circular Branded Icon Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display tabular-nums text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-none">
              {metrics.totalUnits.toLocaleString('en-US')}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {metrics.totalSkus} SKUs
              </span>{' '}
              In warehouse
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0">
            <Banknote className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display tabular-nums text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-none">
              {formatETB(metrics.totalValuation, { compact: true })}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              Retail {formatETB(metrics.retailValuation, { compact: true })}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-[#1D5BF5] text-white flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display tabular-nums text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-none">
              {metrics.totalSold.toLocaleString('en-US')}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span className="font-semibold text-[#1D5BF5] dark:text-blue-400">
                Units sold
              </span>{' '}
              Cumulative velocity
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
          <div
            className={`w-12 h-12 rounded-full text-white flex items-center justify-center shrink-0 ${
              metrics.lowStockCount > 0 ? 'bg-rose-500' : 'bg-emerald-600'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display tabular-nums text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-none">
              {metrics.lowStockCount}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span
                className={`font-semibold ${
                  metrics.lowStockCount > 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                Low-stock alerts
              </span>{' '}
              · {metrics.outOfStockCount} empty
            </p>
          </div>
        </div>
      </div>

      {/* Row 2: Concentric Radial Statistic Card (5 cols) + Dual-Spline Market/Inventory Overview (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Concentric Semi-Circle Stock Distribution */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Stock Distribution
              </h2>
              <p className="text-xs text-slate-400 dark:text-slate-400">
                Wholesale capital share by category
              </p>
            </div>
            {categoryFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setCategoryFilter('All')}
                className="text-xs font-medium text-[#1D5BF5] dark:text-blue-400 hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          {/* Concentric Semi-Circle Gauge */}
          <div className="my-4 flex items-center justify-center">
            <svg
              viewBox="0 0 240 132"
              className="w-full max-w-[260px] overflow-visible"
              aria-label="Category stock distribution radial gauge"
            >
              {categoryStats.map((cat, idx) => {
                const radius = 98 - idx * 20;
                const circumference = Math.PI * radius;
                const dash = Math.max(0.08, cat.percent / 100) * circumference;
                return (
                  <g key={cat.id}>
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
                      stroke={cat.color}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={`${dash} ${circumference}`}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* 4 Legend Rows */}
          <div className="space-y-2.5">
            {categoryStats.map((cat) => {
              const isSelected = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    setCategoryFilter(isSelected ? 'All' : cat.id)
                  }
                  className={`w-full flex items-center justify-between text-xs sm:text-sm py-1.5 px-2 rounded-lg transition-colors ${
                    isSelected
                      ? 'bg-blue-50/70 dark:bg-blue-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <span className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="font-medium">
                      {cat.shortLabel} ({cat.percent}%)
                    </span>
                  </span>
                  <span className="font-display tabular-nums font-bold text-slate-900 dark:text-white">
                    {formatETB(cat.value, { compact: true })}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Dual-Spline Inventory & Sales Overview */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Inventory &amp; Sales Overview
              </h2>
              <p className="text-xs text-slate-400 dark:text-slate-400">
                Stock units vs. cumulative sales across top SKUs
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowStockSeries((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <span
                  className={`w-4 h-4 rounded-full flex items-center justify-center border ${
                    showStockSeries
                      ? 'bg-[#1D5BF5] border-[#1D5BF5] text-white'
                      : 'border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {showStockSeries && <Check className="w-2.5 h-2.5" />}
                </span>
                <span>Stock</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSoldSeries((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <span
                  className={`w-4 h-4 rounded-full flex items-center justify-center border ${
                    showSoldSeries
                      ? 'bg-orange-500 border-orange-500 text-white'
                      : 'border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {showSoldSeries && <Check className="w-2.5 h-2.5" />}
                </span>
                <span>Sold</span>
              </button>

              <select
                aria-label="Sort chart SKUs"
                value={chartSortMode}
                onChange={(e) =>
                  setChartSortMode(
                    e.target.value as 'topValue' | 'topStock' | 'topSold'
                  )
                }
                className="min-h-[34px] px-3 py-1 text-xs font-medium rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <option value="topValue">Top Value SKUs</option>
                <option value="topStock">Highest Stock</option>
                <option value="topSold">Most Sold</option>
              </select>
            </div>
          </div>

          {/* Interactive Smooth SVG Spline Graph */}
          <div className="relative mt-5">
            {highlightedChartPt && (
              <div className="mb-2 sm:mb-0 sm:absolute sm:right-4 sm:top-1 z-10 inline-flex flex-col px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md text-xs">
                <span className="font-display font-bold text-slate-900 dark:text-white tabular-nums">
                  {highlightedChartPt.product.stockCount} in stock ·{' '}
                  {highlightedChartPt.product.totalSold} sold
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                  {highlightedChartPt.product.name}
                </span>
              </div>
            )}

            <svg
              viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
              className="w-full h-52 overflow-visible"
              aria-label="Inventory and sales line chart"
            >
              {/* Horizontal Grid Lines */}
              {[0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = 22 + (1 - ratio) * (chartGeometry.height - 44);
                const val = Math.round(chartGeometry.maxVal * ratio);
                return (
                  <g key={ratio}>
                    <line
                      x1="28"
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
                      className="fill-slate-400 text-[10px] font-mono"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Orange Sold Spline */}
              {showSoldSeries && chartGeometry.soldPath && (
                <path
                  d={chartGeometry.soldPath}
                  fill="none"
                  stroke="#F97316"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              )}

              {/* Cobalt Blue Stock Spline */}
              {showStockSeries && chartGeometry.stockPath && (
                <path
                  d={chartGeometry.stockPath}
                  fill="none"
                  stroke="#1D5BF5"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              )}

              {/* Interactive Hover/Click Nodes */}
              {chartGeometry.stockPts.map((pt, idx) => {
                const active = idx === safeChartIdx;
                return (
                  <g key={pt.product.id}>
                    {showStockSeries && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={active ? 6 : 3.5}
                        fill={active ? '#1D5BF5' : '#FFFFFF'}
                        stroke="#1D5BF5"
                        strokeWidth="2.5"
                        className="cursor-pointer transition-all"
                        onClick={() => setActiveChartIndex(idx)}
                      />
                    )}
                    {showSoldSeries && chartGeometry.soldPts[idx] && (
                      <circle
                        cx={chartGeometry.soldPts[idx].x}
                        cy={chartGeometry.soldPts[idx].y}
                        r={active ? 5.5 : 3}
                        fill={active ? '#F97316' : '#FFFFFF'}
                        stroke="#F97316"
                        strokeWidth="2.2"
                        className="cursor-pointer transition-all"
                        onClick={() => setActiveChartIndex(idx)}
                      />
                    )}
                  </g>
                );
              })}
            </svg>

            {/* X-Axis SKU Labels */}
            <div className="mt-1 flex items-center justify-between px-4 text-[11px] font-mono text-slate-400 dark:text-slate-400">
              {chartProducts.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActiveChartIndex(idx)}
                  className={`truncate max-w-[68px] transition-colors ${
                    idx === safeChartIdx
                      ? 'font-bold text-slate-900 dark:text-white'
                      : 'hover:text-slate-600 dark:hover:text-slate-200'
                  }`}
                >
                  {p.sku.replace('GCS-', '')}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: 4 Vibrant Gradient Category Cards matching the 4 Portfolio Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {categoryStats.map((cat) => {
          const isSelected = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() =>
                setCategoryFilter(isSelected ? 'All' : cat.id)
              }
              className={`relative overflow-hidden text-left rounded-2xl p-5 text-white bg-gradient-to-br ${cat.gradient} shadow-sm hover:shadow-md transition-all ${
                isSelected ? 'ring-2 ring-offset-2 ring-[#1D5BF5] dark:ring-offset-slate-950' : ''
              }`}
            >
              {/* Subtle Geometric Waves matching Boltz Cards */}
              <div
                aria-hidden="true"
                className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/15 pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute right-6 -bottom-10 w-28 h-28 rounded-full bg-black/10 pointer-events-none"
              />

              <div className="relative flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-white/80 font-medium">{cat.label}</p>
                  <p className="mt-1 font-display tabular-nums text-xl sm:text-2xl font-bold text-white">
                    {formatETB(cat.value, { compact: true })}
                  </p>
                </div>
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/20 text-xs font-display tabular-nums font-bold">
                  {cat.percent}%
                </span>
              </div>

              <div className="relative mt-6 pt-3 border-t border-white/15 flex items-center justify-between text-xs">
                <div>
                  <span className="block text-[10px] text-white/75 uppercase tracking-wider">
                    Catalog SKUs
                  </span>
                  <span className="tabular-nums font-semibold">
                    {cat.skuCount} Items
                  </span>
                </div>
                <div className="text-right">
                  <span className="block text-[10px] text-white/75 uppercase tracking-wider">
                    Live Stock
                  </span>
                  <span className="tabular-nums font-semibold">
                    {cat.units} Units
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Row 4: Bottom Split — Live SKU Table (8 cols) + Quick Adjust & Recent Movements (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Live SKU Inventory Table */}
        <section
          id="live-inventory-table"
          className="xl:col-span-8 bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs"
        >
          <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Live Warehouse Inventory
              </h2>
              <p className="text-xs text-slate-400 dark:text-slate-400">
                Showing {filteredProducts.length} of {products.length} SKUs
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center p-1 rounded-full bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setStatusSegment('all')}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                    statusSegment === 'all'
                      ? 'bg-[#1D5BF5] text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setStatusSegment('low')}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                    statusSegment === 'low'
                      ? 'bg-[#1D5BF5] text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Low ({metrics.lowStockCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusSegment('out')}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                    statusSegment === 'out'
                      ? 'bg-[#1D5BF5] text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Out ({metrics.outOfStockCount})
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSortBy((prev) =>
                    prev === 'stockAsc'
                      ? 'stockDesc'
                      : prev === 'stockDesc'
                        ? 'soldDesc'
                        : 'stockAsc'
                  )
                }
                className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-full border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                <span>
                  {sortBy === 'stockAsc'
                    ? 'Stock Low→High'
                    : sortBy === 'stockDesc'
                      ? 'Stock High→Low'
                      : 'Most Sold'}
                </span>
              </button>
            </div>
          </div>

          {/* Search inside table on small viewports */}
          <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 flex items-center gap-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter table by SKU, model, or brand..."
              className="w-full bg-transparent text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-medium text-slate-400 dark:text-slate-400">
                  <th className="py-3 px-5">Product &amp; SKU</th>
                  <th className="py-3 px-3 text-right">Retail / Wholesale</th>
                  <th className="py-3 px-3 text-right">Stock</th>
                  <th className="py-3 px-3">Status</th>
                  {isAdmin && <th className="py-3 px-5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredProducts.map((product) => {
                  const isOut = product.stockCount <= 0;
                  const isLow =
                    product.stockCount > 0 &&
                    product.stockCount <= product.reorderThreshold;
                  const CatIcon = getCategoryIcon(product.category);

                  return (
                    <tr
                      key={product.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-slate-800 text-[#1D5BF5] dark:text-blue-400 flex items-center justify-center shrink-0">
                            <CatIcon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 dark:text-white truncate max-w-[230px]">
                              {product.name}
                            </p>
                            <p className="text-xs font-mono text-slate-400 dark:text-slate-400">
                              {product.sku} · {product.brand}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <p className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          {formatETB(product.price)}
                        </p>
                        <p className="font-mono tabular-nums text-[11px] text-slate-400">
                          W: {formatETB(product.wholesalePrice)}
                        </p>
                      </td>

                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                          {product.stockCount}
                        </span>
                        <span className="block text-[11px] font-mono tabular-nums text-slate-400">
                          {product.totalSold} sold
                        </span>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {isOut ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Out of Stock
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Reorder (&le;{product.reorderThreshold})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Nominal
                          </span>
                        )}
                      </td>

                      {isAdmin && (
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === product.id || !isFirestoreSeeded}
                              onClick={() => handleAdjustStock(product, 10)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-[#1D5BF5] hover:text-white text-xs font-mono font-semibold transition-colors disabled:opacity-40"
                            >
                              +10
                            </button>
                            <button
                              type="button"
                              disabled={
                                busyId === product.id ||
                                !isFirestoreSeeded ||
                                product.stockCount === 0
                              }
                              onClick={() => handleAdjustStock(product, -1)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-mono font-semibold transition-colors disabled:opacity-40"
                            >
                              -1
                            </button>
                            <button
                              type="button"
                              aria-label={`Edit ${product.name}`}
                              disabled={!isFirestoreSeeded}
                              onClick={() => openEditModal(product)}
                              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            {confirmDeleteId === product.id ? (
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(product)}
                                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                aria-label={`Delete ${product.name}`}
                                disabled={!isFirestoreSeeded}
                                onClick={() => setConfirmDeleteId(product.id)}
                                className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {filteredProducts.map((product) => {
              const isOut = product.stockCount <= 0;
              const isLow =
                product.stockCount > 0 &&
                product.stockCount <= product.reorderThreshold;

              return (
                <div key={product.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-mono text-slate-400">
                        {product.sku} · {product.category}
                      </p>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {product.name}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        isOut
                          ? 'text-rose-600'
                          : isLow
                            ? 'text-amber-600'
                            : 'text-emerald-600'
                      }`}
                    >
                      {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'Nominal'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                      {formatETB(product.price)}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      Stock: {product.stockCount} · Sold: {product.totalSold}
                    </span>
                  </div>

                  {isAdmin && isFirestoreSeeded && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleAdjustStock(product, 10)}
                        className="flex-1 min-h-[38px] rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono font-semibold"
                      >
                        +10 Restock
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(product)}
                        className="flex-1 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
                      >
                        Edit SKU
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Column (4 cols): Quick Stock Adjustment + Recent Stock Movements */}
        <div className="xl:col-span-4 space-y-5">
          {/* Quick Stock Adjustment Card matching Sell/Buy Order Widget */}
          <form
            onSubmit={handleQuickAdjustSubmit}
            className="bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Quick Stock Adjust
              </h2>
              <div className="inline-flex rounded-full p-0.5 bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setQuickMode('restock')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                    quickMode === 'restock'
                      ? 'bg-[#1D5BF5] text-white'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Restock +
                </button>
                <button
                  type="button"
                  onClick={() => setQuickMode('deduct')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                    quickMode === 'deduct'
                      ? 'bg-orange-500 text-white'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Deduct -
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Select Product SKU
              </label>
              <select
                value={quickProductId}
                onChange={(e) => setQuickProductId(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-xs sm:text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} · {p.name} ({p.stockCount})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Quantity
                </label>
                <input
                  type="number"
                  min="1"
                  max="5000"
                  value={quickQty}
                  onChange={(e) => setQuickQty(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <span className="block text-[11px] font-medium text-slate-400 mb-1">
                  Est. Value Impact
                </span>
                <div className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 flex items-center justify-end font-mono tabular-nums text-xs font-bold text-slate-900 dark:text-white">
                  {quickProduct
                    ? formatETB(quickProduct.wholesalePrice * quickSelectedQty, {
                        compact: true,
                      })
                    : 'ETB 0'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {[5, 10, 25, 50].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQuickQty(String(preset))}
                  className="flex-1 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={!isAdmin || !isFirestoreSeeded || busyId !== null || !quickProduct}
              className="w-full min-h-[42px] rounded-xl bg-[#1D5BF5] hover:bg-blue-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              {quickMode === 'restock'
                ? `Add +${quickSelectedQty} Units to Stock`
                : `Deduct -${quickSelectedQty} Units`}
            </button>
          </form>

          {/* Recent Stock Movements Ledger matching Activity List */}
          <section
            id="movement-ledger"
            className="bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#1D5BF5] dark:text-blue-400" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Movement Ledger
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {inventoryLogs.length} logs
              </span>
            </div>

            {inventoryLogs.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No stock movements recorded yet. Restock an SKU to log movements.
              </p>
            ) : (
              <div className="space-y-3">
                {inventoryLogs.slice(0, 7).map((log) => {
                  const isInflow = log.delta >= 0;
                  return (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800 last:border-0"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                            isInflow
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {isInflow ? (
                            <ArrowDownLeft className="w-4 h-4" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {log.productName}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {log.changeType} · {formatTimestamp(log.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`font-mono tabular-nums text-xs font-bold block ${
                            isInflow
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {log.delta > 0 ? `+${log.delta}` : log.delta}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                          Bal: {log.newStock}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Add / Edit SKU Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingProduct ? 'Edit Product SKU' : 'Add Product SKU'}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-black/75 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveProduct}
              className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {editingProduct ? `Edit ${editingProduct.sku}` : 'Register New Inventory SKU'}
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {formError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    SKU Code (Uppercase)
                  </label>
                  <input
                    required
                    maxLength={FIELD_LIMITS.SKU_MAX}
                    value={sku}
                    onChange={(e) => setSku(e.target.value.toUpperCase())}
                    placeholder="GCS-LT-1500"
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Product Title
                  </label>
                  <input
                    required
                    maxLength={FIELD_LIMITS.NAME_MAX}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enterprise Laser Printer M507"
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Brand / Manufacturer
                  </label>
                  <input
                    required
                    maxLength={FIELD_LIMITS.BRAND_MAX}
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="HP Enterprise"
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Selling Unit
                  </label>
                  <input
                    required
                    maxLength={FIELD_LIMITS.UNIT_MAX}
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="Unit / Box of 5 Reams"
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Retail Price (ETB)
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Wholesale Price (ETB)
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={wholesalePrice}
                    onChange={(e) => setWholesalePrice(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Current Stock Units
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={stockCount}
                    onChange={(e) => setStockCount(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Reorder Threshold
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={reorderThreshold}
                    onChange={(e) => setReorderThreshold(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                      Product Picture
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D5BF5] dark:text-blue-400 cursor-pointer hover:underline">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const compressed = await compressImageFile(file);
                            setImageUrl(compressed);
                            setFormError(null);
                          } catch (err) {
                            setFormError(
                              err instanceof Error ? err.message : 'Failed to process image.'
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                  <select
                    value={PRESET_IMAGES.some((p) => p.url === imageUrl) ? imageUrl : '__custom__'}
                    onChange={(e) => {
                      if (e.target.value !== '__custom__') {
                        setImageUrl(e.target.value);
                      }
                    }}
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    {!PRESET_IMAGES.some((p) => p.url === imageUrl) && (
                      <option value="__custom__">Custom Uploaded Photo</option>
                    )}
                    {PRESET_IMAGES.map((img) => (
                      <option key={img.label} value={img.url}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Technical Specifications
                  </label>
                  <input
                    maxLength={FIELD_LIMITS.SPECS_MAX}
                    value={specs}
                    onChange={(e) => setSpecs(e.target.value)}
                    placeholder="40 ppm · Auto Duplex · Gigabit Ethernet"
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Description
                  </label>
                  <textarea
                    required
                    rows={3}
                    maxLength={FIELD_LIMITS.DESCRIPTION_MAX}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-[#1D5BF5]"
                  />
                  <span>Feature on Storefront</span>
                </label>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busyId !== null}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-5 py-2 rounded-xl bg-[#1D5BF5] hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{editingProduct ? 'Save Changes' : 'Create SKU'}</span>
                  </button>
                </div>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
