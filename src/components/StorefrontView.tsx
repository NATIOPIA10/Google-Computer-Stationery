import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Headphones,
  Images,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  AENEON_SSD_GRID,
  ENVY_X360_DISPLAY,
  HERO_IMAGE,
  LAPTOP_IMAGE,
  PRINTER_IMAGE,
  STATIONERY_IMAGE,
  WAREHOUSE_IMAGE,
} from '../data/catalog';
import { TELEGRAM_HANDLE, TELEGRAM_URL } from '../firebase';
import type { GalleryFrame, Product, ProductCategory, UserTab } from '../types';
import { formatETB } from '../utils/currency';
import { ProductVisual } from './ProductVisual';

interface StorefrontViewProps {
  products: Product[];
  galleryFrames: GalleryFrame[];
  loadingProducts: boolean;
  pricingTier: 'retail' | 'wholesale';
  onChangePricingTier: (tier: 'retail' | 'wholesale') => void;
  cartQuantities: Record<string, number>;
  onAddToCart: (product: Product, qty?: number) => void;
  onInspectProduct: (product: Product) => void;
  onNavigateTab: (tab: UserTab) => void;
  onOpenGalleryFrame: (frame: GalleryFrame) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: 'All' | ProductCategory;
  onSelectCategory: (cat: 'All' | ProductCategory) => void;
}

const CATEGORY_TILES: {
  id: 'All' | ProductCategory;
  label: string;
  imageUrl: string;
}[] = [
  { id: 'All', label: 'All Arrivals', imageUrl: HERO_IMAGE },
  { id: 'Computers', label: 'Computers', imageUrl: ENVY_X360_DISPLAY },
  { id: 'Printers & Paper', label: 'Printers & Paper', imageUrl: PRINTER_IMAGE },
  { id: 'Peripherals', label: 'SSDs & Peripherals', imageUrl: AENEON_SSD_GRID },
  { id: 'Executive Stationery', label: 'Stationery', imageUrl: STATIONERY_IMAGE },
  { id: 'Office Supplies', label: 'Office Supplies', imageUrl: WAREHOUSE_IMAGE },
];

export function StorefrontView({
  products,
  galleryFrames,
  loadingProducts,
  pricingTier,
  onChangePricingTier,
  cartQuantities,
  onAddToCart,
  onInspectProduct,
  onNavigateTab,
  onOpenGalleryFrame,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
}: StorefrontViewProps) {
  const [heroIndex, setHeroIndex] = useState(0);

  const heroProducts = useMemo(() => {
    const withImages = products.filter((p) => Boolean(p.imageUrl));
    return withImages.length > 0 ? withImages.slice(0, 4) : products.slice(0, 4);
  }, [products]);

  const activeHeroProduct = heroProducts[heroIndex % Math.max(1, heroProducts.length)];

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesCat =
        selectedCategory === 'All' || item.category === selectedCategory;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.specs.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [products, searchQuery, selectedCategory]);

  const previewGalleries = galleryFrames.slice(0, 4);

  const getIconType = (category: ProductCategory) => {
    if (category === 'Printers & Paper') return 'printer';
    if (category === 'Executive Stationery') return 'pen';
    if (category === 'Peripherals') return 'keyboard';
    return 'laptop';
  };

  return (
    <div className="space-y-14 sm:space-y-16 pb-16">
      {/* Section 1: Rounded Sage-Mint Hero Showcase */}
      <section className="pt-5 sm:pt-7">
        <div className="relative rounded-3xl overflow-hidden border border-emerald-950/10 dark:border-slate-800 bg-gradient-to-br from-[#EEF6F1] via-[#F5FAF7] to-[#DFECE4] dark:from-emerald-950/50 dark:via-slate-900 dark:to-slate-900 px-6 py-8 sm:px-12 sm:py-12 lg:px-14 lg:py-14">
          {/* Carousel Arrows matching mockup */}
          {heroProducts.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous featured item"
                onClick={() =>
                  setHeroIndex((i) => (i - 1 + heroProducts.length) % heroProducts.length)
                }
                className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/90 dark:bg-slate-800/90 border border-emerald-950/10 dark:border-slate-700 text-stone-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 shadow-xs absolute left-3 lg:left-4 top-1/2 -translate-y-1/2 z-10 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next featured item"
                onClick={() => setHeroIndex((i) => (i + 1) % heroProducts.length)}
                className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/90 dark:bg-slate-800/90 border border-emerald-950/10 dark:border-slate-700 text-stone-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 shadow-xs absolute right-3 lg:right-4 top-1/2 -translate-y-1/2 z-10 transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Copy & CTA */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                  New Arrivals · Google Computer &amp; Stationery Importer
                </p>

                <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-stone-900 dark:text-white leading-[1.08] [text-wrap:balance]">
                  Technology &amp; Stationery{' '}
                  <span className="text-[#0E6648] dark:text-emerald-400">
                    within reach
                  </span>
                </h1>

                <p className="text-sm sm:text-base text-stone-600 dark:text-slate-300 leading-relaxed max-w-lg">
                  Explore imported laptops, custom gaming rigs, SATA SSDs, enterprise
                  printers, and executive stationery with live warehouse stock and
                  transparent ETB pricing.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#live-catalog"
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-full bg-[#0E6648] hover:bg-[#0A533A] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 shadow-xs"
                >
                  <span>Discover Collection</span>
                  <ChevronRight className="w-4 h-4" />
                </a>

                <a
                  href={TELEGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-3 rounded-full border border-emerald-900/15 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-stone-800 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  <Send className="w-4 h-4 text-[#0E6648] dark:text-emerald-400" />
                  <span>{TELEGRAM_HANDLE}</span>
                </a>
              </div>

              {/* 3 Trust Features along bottom-left of Hero matching mockup */}
              <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-emerald-950/10 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white/90 dark:bg-slate-800 border border-emerald-950/10 dark:border-slate-700 flex items-center justify-center text-[#0E6648] dark:text-emerald-400 shrink-0">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div className="text-xs leading-tight">
                    <p className="font-semibold text-stone-900 dark:text-white">
                      Fast Dispatch
                    </p>
                    <p className="text-stone-500 dark:text-slate-400">24/48h Delivery</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white/90 dark:bg-slate-800 border border-emerald-950/10 dark:border-slate-700 flex items-center justify-center text-[#0E6648] dark:text-emerald-400 shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="text-xs leading-tight">
                    <p className="font-semibold text-stone-900 dark:text-white">
                      Verified Stock
                    </p>
                    <p className="text-stone-500 dark:text-slate-400">100% Real-Time</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white/90 dark:bg-slate-800 border border-emerald-950/10 dark:border-slate-700 flex items-center justify-center text-[#0E6648] dark:text-emerald-400 shrink-0">
                    <Headphones className="w-4 h-4" />
                  </div>
                  <div className="text-xs leading-tight">
                    <p className="font-semibold text-stone-900 dark:text-white">
                      Direct Support
                    </p>
                    <p className="text-stone-500 dark:text-slate-400">Retail &amp; Bulk</p>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Right Showcase Stage */}
            <motion.div
              key={activeHeroProduct?.id || 'hero-default'}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <button
                type="button"
                onClick={() => activeHeroProduct && onInspectProduct(activeHeroProduct)}
                className="group relative w-full text-left rounded-2xl overflow-hidden border border-emerald-950/10 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#F4F7F5] dark:bg-slate-800">
                  <img
                    src={activeHeroProduct?.imageUrl || LAPTOP_IMAGE}
                    alt={activeHeroProduct?.name || 'Showroom hardware showcase'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                </div>
                {activeHeroProduct && (
                  <div className="p-4 sm:p-5 flex items-center justify-between gap-4 bg-white dark:bg-slate-900 border-t border-stone-100 dark:border-slate-800">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-stone-500 dark:text-slate-400 truncate">
                        {activeHeroProduct.brand} · {activeHeroProduct.stockCount} in stock
                      </p>
                      <p className="mt-0.5 font-display text-sm sm:text-base font-semibold text-stone-900 dark:text-white truncate">
                        {activeHeroProduct.name}
                      </p>
                    </div>
                    <span className="font-display tabular-nums text-sm sm:text-base font-bold text-[#0E6648] dark:text-emerald-400 shrink-0">
                      {formatETB(
                        pricingTier === 'wholesale'
                          ? activeHeroProduct.wholesalePrice
                          : activeHeroProduct.price
                      )}
                    </span>
                  </div>
                )}
              </button>
            </motion.div>
          </div>

          {/* Bottom Carousel Dots */}
          {heroProducts.length > 1 && (
            <div className="mt-6 flex items-center justify-center gap-2">
              {heroProducts.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  aria-label={`Show hero product ${idx + 1}`}
                  onClick={() => setHeroIndex(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === heroIndex % heroProducts.length
                      ? 'w-6 bg-[#0E6648] dark:bg-emerald-400'
                      : 'w-2 bg-emerald-950/20 dark:bg-slate-700 hover:bg-emerald-950/40'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 2: Browse by Category (6 Clean Square Image Tiles) */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0E6648] dark:text-emerald-400">
              <span className="w-5 h-0.5 bg-[#0E6648] dark:bg-emerald-400 inline-block" />
              <span>OUR CATEGORIES</span>
            </div>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white">
              Browse by Category
            </h2>
          </div>

          <a
            href="#live-catalog"
            onClick={() => onSelectCategory('All')}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0E6648] dark:text-emerald-400 hover:underline whitespace-nowrap"
          >
            <span>View all categories</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {CATEGORY_TILES.map((tile) => {
            const active = selectedCategory === tile.id;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => {
                  onSelectCategory(tile.id);
                  document
                    .getElementById('live-catalog')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="group text-center space-y-2.5 focus-visible:outline-2 focus-visible:outline-emerald-700 rounded-2xl"
              >
                <div
                  className={`aspect-[4/3] w-full rounded-2xl overflow-hidden border transition-all bg-[#F3F6F4] dark:bg-slate-900 ${
                    active
                      ? 'border-[#0E6648] dark:border-emerald-400 ring-2 ring-[#0E6648]/20 dark:ring-emerald-400/20 shadow-sm'
                      : 'border-stone-200/80 dark:border-slate-800 group-hover:border-emerald-700/40'
                  }`}
                >
                  <img
                    src={tile.imageUrl}
                    alt={tile.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                  />
                </div>
                <span
                  className={`block text-xs sm:text-sm font-medium transition-colors ${
                    active
                      ? 'text-[#0E6648] dark:text-emerald-400 font-semibold'
                      : 'text-stone-700 dark:text-slate-300 group-hover:text-stone-900 dark:group-hover:text-white'
                  }`}
                >
                  {tile.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Featured & Best-Selling Catalog Grid */}
      <section id="live-catalog" className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0E6648] dark:text-emerald-400">
              <span className="w-5 h-0.5 bg-[#0E6648] dark:bg-emerald-400 inline-block" />
              <span>
                FEATURED PRODUCTS ·{' '}
                {pricingTier === 'wholesale' ? 'WHOLESALE ETB' : 'RETAIL ETB'}
              </span>
            </div>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white">
              Best Sellers &amp; Live Stock
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-stone-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search SKU, model, or brand..."
                aria-label="Search products"
                className="w-full min-h-[42px] pl-10 pr-4 py-2 text-sm rounded-full border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100 placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            {selectedCategory !== 'All' && (
              <button
                type="button"
                onClick={() => onSelectCategory('All')}
                className="min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-full border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                Reset ({selectedCategory})
              </button>
            )}
          </div>
        </div>

        {/* 4-Column Product Grid matching mockup */}
        {loadingProducts ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-[390px] rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
            <p className="font-display text-lg font-semibold text-stone-900 dark:text-white">
              No matching products found
            </p>
            <p className="text-sm text-stone-500 dark:text-slate-400">
              Try clearing your search filter or choosing another category.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onSelectCategory('All');
              }}
              className="inline-flex items-center px-5 py-2.5 rounded-full bg-[#0E6648] text-white text-xs font-semibold"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredProducts.map((product) => {
              const unitPrice =
                pricingTier === 'wholesale' ? product.wholesalePrice : product.price;
              const inBag = cartQuantities[product.id] || 0;
              const remaining = Math.max(0, product.stockCount - inBag);
              const isOut = product.stockCount <= 0;
              const isLow =
                product.stockCount > 0 &&
                product.stockCount <= product.reorderThreshold;

              return (
                <motion.article
                  key={product.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="group flex flex-col justify-between bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 rounded-2xl overflow-hidden hover:shadow-md dark:hover:shadow-black/40 transition-all duration-200"
                >
                  {/* Top Neutral Mint Image Frame */}
                  <div className="relative p-3 pb-0">
                    <button
                      type="button"
                      onClick={() => onInspectProduct(product)}
                      className="block w-full text-left rounded-xl overflow-hidden bg-[#F4F7F5] dark:bg-slate-800/80 focus-visible:outline-2 focus-visible:outline-emerald-700"
                    >
                      <ProductVisual
                        imageUrl={product.imageUrl}
                        title={product.name}
                        subtitle={`${product.brand} · ${product.sku}`}
                        specs={product.specs}
                        iconType={getIconType(product.category)}
                        className="aspect-[4/3] w-full"
                      />
                    </button>

                    <button
                      type="button"
                      aria-label={`Inspect ${product.name}`}
                      onClick={() => onInspectProduct(product)}
                      className="absolute top-5 right-5 inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/90 dark:bg-slate-900/90 border border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300 hover:text-[#0E6648] dark:hover:text-emerald-400 shadow-xs transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Card Content */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
                        <span className="text-stone-500 dark:text-slate-400 truncate">
                          {product.brand} · <span className="font-mono">{product.sku}</span>
                        </span>
                        {isOut ? (
                          <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 shrink-0 tabular-nums">
                            <AlertCircle className="w-3 h-3" />
                            Sold Out
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 shrink-0 tabular-nums">
                            <AlertCircle className="w-3 h-3" />
                            Low ({product.stockCount})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#0E6648] dark:text-emerald-400 shrink-0 tabular-nums">
                            <CheckCircle2 className="w-3 h-3" />
                            {product.stockCount} left
                          </span>
                        )}
                      </div>

                      <h3 className="mt-1.5 font-display text-base font-semibold text-stone-900 dark:text-white leading-snug line-clamp-2">
                        <button
                          type="button"
                          onClick={() => onInspectProduct(product)}
                          className="text-left hover:text-[#0E6648] dark:hover:text-emerald-400 transition-colors"
                        >
                          {product.name}
                        </button>
                      </h3>

                      <p className="mt-1 text-xs text-stone-500 dark:text-slate-400 line-clamp-1">
                        {product.specs}
                      </p>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-stone-100 dark:border-slate-800">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display tabular-nums text-base sm:text-lg font-bold text-stone-900 dark:text-white">
                          {formatETB(unitPrice)}
                        </span>
                        <span className="text-[11px] text-stone-500 dark:text-slate-400 truncate">
                          / {product.unit}
                        </span>
                      </div>

                      {/* Full-Width Emerald CTA Button matching mockup */}
                      <button
                        type="button"
                        disabled={remaining <= 0}
                        onClick={() => onAddToCart(product, 1)}
                        className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#0E6648] hover:bg-[#0A533A] disabled:bg-stone-200 dark:disabled:bg-slate-800 disabled:text-stone-400 dark:disabled:text-slate-500 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>
                          {isOut
                            ? 'Sold Out'
                            : remaining <= 0
                              ? 'Max in Bag'
                              : inBag > 0
                                ? `Add Another (${inBag} in Bag)`
                                : 'Add to Order Bag'}
                        </span>
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 4: Wide Mint Wholesale & Bulk Banner (Matching mockup middle promo card) */}
      <section className="rounded-3xl overflow-hidden border border-emerald-950/10 dark:border-slate-800 bg-gradient-to-r from-[#E3F1EA] via-[#EFF7F2] to-[#DCEBE3] dark:from-emerald-950/50 dark:via-slate-900 dark:to-slate-900">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6">
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0E6648] dark:text-emerald-400">
              Corporate &amp; Wholesale Procurement
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white leading-tight [text-wrap:balance]">
              Wholesale Pricing &amp; Free Delivery Over ETB 50,000
            </h2>
            <p className="text-sm text-stone-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Equip your office, gaming studio, or retail store directly from our import
              warehouse. Switch to Wholesale Tier for volume ETB rates or message us on
              Telegram for official proforma invoices.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  onChangePricingTier(
                    pricingTier === 'wholesale' ? 'retail' : 'wholesale'
                  )
                }
                className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-full bg-[#0E6648] hover:bg-[#0A533A] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <span>
                  {pricingTier === 'wholesale'
                    ? 'Switch to Retail Pricing'
                    : 'View Wholesale ETB Rates'}
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('orders')}
                className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-full border border-emerald-900/15 dark:border-slate-700 bg-white/80 dark:bg-slate-900 text-stone-800 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
              >
                <span>Track My Orders</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 h-56 sm:h-72 lg:h-full">
            <img
              src={HERO_IMAGE}
              alt="Showroom workstations and executive stationery"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Section 5: Curated Showroom Gallery Preview */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0E6648] dark:text-emerald-400">
              <span className="w-5 h-0.5 bg-[#0E6648] dark:bg-emerald-400 inline-block" />
              <span>SHOWROOM PHOTOGRAPHY</span>
            </div>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white">
              Showroom &amp; Import Galleries
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('galleries')}
            className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-full border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-800 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Images className="w-4 h-4 text-[#0E6648] dark:text-emerald-400" />
            <span>Open All {galleryFrames.length} Galleries</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {previewGalleries.map((frame) => (
            <button
              key={frame.id}
              type="button"
              onClick={() => onOpenGalleryFrame(frame)}
              className="group text-left bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 rounded-2xl overflow-hidden hover:shadow-md transition-all"
            >
              <ProductVisual
                imageUrl={frame.imageUrl}
                title={frame.title}
                subtitle={frame.collection}
                specs={frame.technicalNote}
                iconType={frame.fallbackIcon}
                className="aspect-[4/3] w-full"
              />
              <div className="p-4">
                <p className="text-xs font-medium text-stone-500 dark:text-slate-400 truncate">
                  {frame.collection}
                </p>
                <p className="mt-1 font-display text-sm font-semibold text-stone-900 dark:text-white line-clamp-1">
                  {frame.title}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section 6: 4-Column Trust & Service Strip right above Footer matching mockup */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[#0E6648] dark:text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-stone-900 dark:text-white">
              100% Authentic Imports
            </p>
            <p className="text-xs text-stone-500 dark:text-slate-400">
              Verified serials &amp; warranty
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[#0E6648] dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-stone-900 dark:text-white">
              Same-Day Dispatch
            </p>
            <p className="text-xs text-stone-500 dark:text-slate-400">
              Free over ETB 50,000
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[#0E6648] dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-stone-900 dark:text-white">
              Secure ETB Checkout
            </p>
            <p className="text-xs text-stone-500 dark:text-slate-400">
              Telebirr, Bank &amp; COD
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[#0E6648] dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Send className="w-5 h-5" />
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-stone-900 dark:text-white">
              Telegram Sales Desk
            </p>
            <p className="text-xs text-stone-500 dark:text-slate-400">
              {TELEGRAM_HANDLE}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
