import { useState } from 'react';
import {
  ArrowLeftRight,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { PortalMode, WorkspaceTab } from '../types';

interface HeaderProps {
  portalMode: PortalMode;
  onSwitchPortal: (mode: PortalMode) => void;
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  cartCount: number;
  onOpenCart: () => void;
  isAdmin: boolean;
  isSignedIn: boolean;
  onSignIn: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

const USER_NAV_ITEMS: { id: WorkspaceTab; label: string }[] = [
  { id: 'storefront', label: 'Storefront' },
  { id: 'galleries', label: 'Galleries' },
  { id: 'orders', label: 'My Orders' },
];

const ADMIN_NAV_ITEMS: { id: WorkspaceTab; label: string }[] = [
  { id: 'inventory', label: 'Inventory' },
  { id: 'analytics', label: 'Orders & Analytics' },
  { id: 'galleries', label: 'Gallery Manager' },
];

export function Header({
  portalMode,
  onSwitchPortal,
  activeTab,
  onSelectTab,
  cartCount,
  onOpenCart,
  isAdmin,
  isSignedIn,
  onSignIn,
  searchQuery,
  onSearchChange,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = portalMode === 'admin' ? ADMIN_NAV_ITEMS : USER_NAV_ITEMS;

  const handleNavClick = (tab: WorkspaceTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-emerald-950/10 dark:border-slate-800 transition-colors duration-200">
      <div className="w-full px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark with Emerald Bag Mark */}
        <button
          type="button"
          onClick={() =>
            handleNavClick(portalMode === 'admin' ? 'inventory' : 'storefront')
          }
          className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-emerald-700 rounded shrink-0"
        >
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/80 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 shrink-0">
            <ShoppingBag className="w-4 h-4" />
          </span>
          <span className="font-display text-base sm:text-lg font-bold tracking-tight text-stone-900 dark:text-slate-100 whitespace-nowrap">
            Google Computer<span className="hidden sm:inline"> &amp; Stationery</span>
          </span>
          {portalMode === 'admin' && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[11px] font-mono font-semibold text-emerald-800 dark:text-emerald-300 whitespace-nowrap">
              <ShieldCheck className="w-3 h-3" />
              ADMIN
            </span>
          )}
        </button>

        {/* Zone 2: Clean Typography Nav Links */}
        <nav
          aria-label={portalMode === 'admin' ? 'Admin Navigation' : 'Customer Navigation'}
          className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-emerald-700 rounded ${
                  isActive
                    ? 'text-emerald-800 dark:text-emerald-400 font-semibold'
                    : 'text-stone-600 dark:text-slate-300 hover:text-emerald-800 dark:hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId={`headerActiveIndicator-${portalMode}`}
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-emerald-700 dark:bg-emerald-400 rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Search Bar (Customer Side) + Primary Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          {portalMode === 'user' && (
            <div className="hidden xl:block relative w-64">
              <Search className="w-4 h-4 text-stone-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (activeTab !== 'storefront') {
                    onSelectTab('storefront');
                  }
                }}
                placeholder="Search a product..."
                aria-label="Search storefront products"
                className="w-full h-10 pl-9 pr-4 text-sm rounded-full border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-900 text-stone-900 dark:text-slate-100 placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          )}

          {portalMode === 'user' ? (
            <>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onSwitchPortal('admin')}
                  className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin Console</span>
                </button>
              )}

              {!isSignedIn && (
                <button
                  type="button"
                  onClick={onSignIn}
                  aria-label="Sign in to account"
                  className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full border border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                >
                  <UserIcon className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={onOpenCart}
                className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-sm font-semibold rounded-full bg-[#0E6648] hover:bg-[#0A533A] active:scale-[0.98] text-white transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Order Bag</span>
                <span className="font-mono tabular-nums text-xs bg-white/20 px-1.5 py-0.5 rounded-full">
                  {cartCount}
                </span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onSwitchPortal('user')}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium rounded-full border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-900 text-stone-800 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>Customer Shop</span>
            </button>
          )}

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-stone-200 dark:border-slate-800 text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            aria-label="Mobile Navigation"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden border-t border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 space-y-1"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between min-h-[44px] px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-semibold'
                      : 'text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-900'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="text-xs font-mono">Active</span>}
                </button>
              );
            })}

            {portalMode === 'user' && isAdmin && (
              <button
                type="button"
                onClick={() => {
                  onSwitchPortal('admin');
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-between min-h-[44px] px-3 py-2.5 rounded-lg text-sm font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/40"
              >
                <span>Open Admin Console</span>
                <ShieldCheck className="w-4 h-4" />
              </button>
            )}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
