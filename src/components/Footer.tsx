import { Send, ShieldCheck, ShoppingBag } from 'lucide-react';
import { TELEGRAM_HANDLE, TELEGRAM_URL } from '../firebase';
import type { PortalMode, ProductCategory, UserTab } from '../types';

interface FooterProps {
  portalMode: PortalMode;
  onSelectUserTab: (tab: UserTab) => void;
  onSelectCategory?: (category: 'All' | ProductCategory) => void;
  onOpenAdmin: () => void;
}

export function Footer({
  portalMode,
  onSelectUserTab,
  onSelectCategory,
  onOpenAdmin,
}: FooterProps) {
  const handleCategoryJump = (category: ProductCategory) => {
    onSelectUserTab('storefront');
    onSelectCategory?.(category);
  };

  return (
    <footer className="bg-[#072B20] dark:bg-[#041B14] text-emerald-50 border-t border-emerald-900/60 transition-colors duration-200">
      <div className="w-full px-4 sm:px-6 lg:px-10 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
        {/* Col 1: Brand & Importer Overview */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-emerald-800/80 border border-emerald-600/40 text-emerald-200">
              <ShoppingBag className="w-4 h-4" />
            </span>
            <p className="font-display text-lg font-bold text-white">
              Google Computer &amp; Stationery
            </p>
          </div>
          <p className="text-sm text-emerald-100/75 leading-relaxed max-w-sm">
            Direct importer of enterprise laptops, custom gaming desktops, SSDs,
            printers, and archival office stationery with real-time ETB ordering.
          </p>
          <p className="text-xs font-mono text-emerald-200/70">
            Addis Ababa · Retail &amp; Wholesale Procurement
          </p>
        </div>

        {/* Col 2: Quick Links */}
        <div className="lg:col-span-2 space-y-3">
          <h3 className="font-display text-sm font-semibold text-white">Quick Links</h3>
          <ul className="space-y-2 text-sm text-emerald-100/80">
            <li>
              <button
                type="button"
                onClick={() => onSelectUserTab('storefront')}
                className="hover:text-white transition-colors"
              >
                Storefront
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onSelectUserTab('galleries')}
                className="hover:text-white transition-colors"
              >
                Galleries
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onSelectUserTab('orders')}
                className="hover:text-white transition-colors"
              >
                My Orders
              </button>
            </li>
            {portalMode === 'user' && (
              <li>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-white transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin Portal</span>
                </button>
              </li>
            )}
          </ul>
        </div>

        {/* Col 3: Categories */}
        <div className="lg:col-span-3 space-y-3">
          <h3 className="font-display text-sm font-semibold text-white">Categories</h3>
          <ul className="space-y-2 text-sm text-emerald-100/80">
            <li>
              <button
                type="button"
                onClick={() => handleCategoryJump('Computers')}
                className="hover:text-white transition-colors"
              >
                Computers &amp; Laptops
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => handleCategoryJump('Peripherals')}
                className="hover:text-white transition-colors"
              >
                SSDs &amp; Peripherals
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => handleCategoryJump('Printers & Paper')}
                className="hover:text-white transition-colors"
              >
                Printers &amp; Archival Paper
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => handleCategoryJump('Executive Stationery')}
                className="hover:text-white transition-colors"
              >
                Executive Stationery
              </button>
            </li>
          </ul>
        </div>

        {/* Col 4: Direct Telegram Channel */}
        <div className="lg:col-span-3 space-y-3">
          <h3 className="font-display text-sm font-semibold text-white">
            Direct Importer Updates
          </h3>
          <p className="text-sm text-emerald-100/75 leading-relaxed">
            Receive live container arrival manifests, wholesale ETB quotes, and new stock photos on Telegram.
          </p>
          <a
            href={TELEGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>{TELEGRAM_HANDLE}</span>
          </a>
        </div>
      </div>

      <div className="border-t border-emerald-800/60 px-4 sm:px-6 lg:px-10 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-emerald-200/70">
        <p>&copy; {new Date().getFullYear()} Google Computer &amp; Stationery Importer. All rights reserved.</p>
        <p>Verified Inventory · Real-Time ETB Checkout</p>
      </div>
    </footer>
  );
}
