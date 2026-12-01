import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { GalleryFrame, Product } from '../types';
import { formatETB } from '../utils/currency';
import { ProductVisual } from './ProductVisual';

interface ProductDetailModalProps {
  product: Product | null;
  galleryFrames: GalleryFrame[];
  pricingTier: 'retail' | 'wholesale';
  inCartQty: number;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  galleryFrames,
  pricingTier,
  inCartQty,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);

  const productImages = useMemo(() => {
    if (!product) return [];
    const linked = galleryFrames
      .filter((g) => g.linkedProductId === product.id && g.imageUrl)
      .map((g) => g.imageUrl);
    const merged = [product.imageUrl, ...linked].filter(Boolean);
    return Array.from(new Set(merged));
  }, [product, galleryFrames]);

  useEffect(() => {
    setQuantity(1);
    setSelectedImageIdx(0);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const remainingAvailable = Math.max(0, product.stockCount - inCartQty);
  const unitPrice = pricingTier === 'wholesale' ? product.wholesalePrice : product.price;
  const isOutOfStock = product.stockCount <= 0;
  const isLowStock = product.stockCount > 0 && product.stockCount <= product.reorderThreshold;

  const iconType =
    product.category === 'Printers & Paper'
      ? 'printer'
      : product.category === 'Executive Stationery'
        ? 'pen'
        : product.category === 'Peripherals'
          ? 'keyboard'
          : 'laptop';

  const activeImageUrl = productImages[selectedImageIdx] ?? product.imageUrl;

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pdp-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-stone-950/60 dark:bg-black/75 backdrop-blur-xs"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 12 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl shadow-2xl grid grid-cols-1 lg:grid-cols-12"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="absolute top-4 right-4 z-10 inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white/90 dark:bg-slate-800/90 border border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Left: Product Photography + Multi-Angle Thumbnails */}
          <div className="lg:col-span-6 bg-stone-100 dark:bg-slate-800 flex flex-col">
            <div className="flex-1 min-h-[260px] lg:min-h-[380px]">
              <ProductVisual
                imageUrl={activeImageUrl}
                title={product.name}
                subtitle={`${product.brand} · ${product.sku}`}
                specs={product.specs}
                iconType={iconType}
                className="w-full h-full min-h-[260px] lg:min-h-[380px]"
                zoomOnHover={false}
              />
            </div>

            {productImages.length > 1 && (
              <div className="p-3 bg-white dark:bg-slate-900 border-t border-stone-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto">
                {productImages.map((imgUrl, idx) => (
                  <button
                    key={imgUrl}
                    type="button"
                    aria-label={`View angle ${idx + 1}`}
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition-all shrink-0 ${
                      selectedImageIdx === idx
                        ? 'border-[#0E6648] dark:border-emerald-400'
                        : 'border-stone-200 dark:border-slate-700 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.name} angle ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-slate-400 font-medium">
                <span>{product.category}</span>
                <span aria-hidden="true">·</span>
                <span>{product.brand}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{product.sku}</span>
              </div>

              <h2
                id="pdp-title"
                className="mt-2 font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white leading-tight [text-wrap:balance]"
              >
                {product.name}
              </h2>

              {/* Price & Wholesale Comparison */}
              <div className="mt-5 pb-5 border-b border-stone-200 dark:border-slate-800 flex items-baseline justify-between gap-4">
                <div>
                  <span className="font-display text-3xl font-bold tabular-nums text-stone-900 dark:text-white">
                    {formatETB(unitPrice)}
                  </span>
                  <span className="ml-2 text-xs text-stone-500 dark:text-slate-400">
                    / {product.unit}
                  </span>
                </div>
                <div className="text-right text-xs text-stone-500 dark:text-slate-400 font-medium tabular-nums">
                  {pricingTier === 'retail' ? (
                    <span>Wholesale: {formatETB(product.wholesalePrice)}</span>
                  ) : (
                    <span>Retail: {formatETB(product.price)}</span>
                  )}
                </div>
              </div>

              {/* Real-Time Stock Tracking Status */}
              <div className="mt-4 flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  {isOutOfStock ? (
                    <>
                      <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                      <span className="font-medium text-red-600 dark:text-red-400">
                        Out of Stock
                      </span>
                    </>
                  ) : isLowStock ? (
                    <>
                      <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span className="font-medium text-amber-700 dark:text-amber-400">
                        Low Stock — {product.stockCount} remaining
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="font-medium text-emerald-700 dark:text-emerald-400">
                        In Stock — {product.stockCount} available
                      </span>
                    </>
                  )}
                </div>
                <span className="text-xs font-medium tabular-nums text-stone-500 dark:text-slate-400">
                  {product.totalSold} sold
                </span>
              </div>

              <p className="mt-4 text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                {product.description}
              </p>

              <div className="mt-5 pt-4 border-t border-stone-200 dark:border-slate-800">
                <h3 className="text-xs font-medium text-stone-500 dark:text-slate-400 mb-1.5">
                  Technical Specifications
                </h3>
                <p className="text-xs text-stone-700 dark:text-slate-200 leading-relaxed">
                  {product.specs}
                </p>
              </div>
            </div>

            {/* Purchase Controls */}
            <div className="pt-4 border-t border-stone-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="inline-flex items-center border border-stone-200 dark:border-slate-700 rounded-lg bg-stone-50 dark:bg-slate-800/60">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1 || remainingAvailable === 0}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-11 h-11 flex items-center justify-center text-stone-700 dark:text-slate-200 disabled:opacity-40"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-12 text-center tabular-nums text-sm font-semibold text-stone-900 dark:text-white">
                    {remainingAvailable === 0 ? 0 : quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={quantity >= remainingAvailable}
                    onClick={() =>
                      setQuantity((q) => Math.min(remainingAvailable, q + 1))
                    }
                    className="w-11 h-11 flex items-center justify-center text-stone-700 dark:text-slate-200 disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-right">
                  <span className="block text-xs text-stone-500 dark:text-slate-400">
                    Line Subtotal
                  </span>
                  <span className="font-display tabular-nums text-lg font-bold text-stone-900 dark:text-white">
                    {formatETB(unitPrice * (remainingAvailable === 0 ? 0 : quantity))}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={remainingAvailable <= 0}
                onClick={() => {
                  onAddToCart(product, quantity);
                  onClose();
                }}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0E6648] hover:bg-[#0A533A] disabled:bg-stone-300 dark:disabled:bg-slate-800 disabled:text-stone-500 text-white text-sm font-semibold transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>
                  {isOutOfStock
                    ? 'Currently Out of Stock'
                    : remainingAvailable <= 0
                      ? 'Maximum Available Stock in Bag'
                      : 'Add to Order Bag'}
                </span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
