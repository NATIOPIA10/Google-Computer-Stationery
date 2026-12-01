import { useState, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  ChevronDown,
  ChevronRight,
  Images,
  LogOut,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  PackagePlus,
  Search,
  Send,
  ShieldCheck,
  Store,
  Sun,
  X,
} from 'lucide-react';
import { TELEGRAM_URL } from '../firebase';
import type { AdminTab } from '../types';

interface AdminShellProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  onBackToShop: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  user: User;
  onSignOut: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  lowStockCount: number;
  onOpenAddSku: () => void;
  onSelectLowStockFilter: () => void;
  onJumpToLedger: () => void;
  children: ReactNode;
}

export function AdminShell({
  activeTab,
  onSelectTab,
  onBackToShop,
  theme,
  onToggleTheme,
  isFullscreen,
  onToggleFullscreen,
  user,
  onSignOut,
  searchQuery,
  onSearchChange,
  lowStockCount,
  onOpenAddSku,
  onSelectLowStockFilter,
  onJumpToLedger,
  children,
}: AdminShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [inventorySubOpen, setInventorySubOpen] = useState(true);

  const displayName = user.displayName || 'Administrator';
  const firstName = displayName.split(' ')[0];
  const initials = displayName
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const handleInventorySubAction = (action: 'overview' | 'add' | 'lowStock' | 'ledger') => {
    onSelectTab('inventory');
    setSidebarOpen(false);
    if (action === 'add') {
      setTimeout(() => onOpenAddSku(), 40);
    } else if (action === 'lowStock') {
      setTimeout(() => onSelectLowStockFilter(), 40);
    } else if (action === 'ledger') {
      setTimeout(() => onJumpToLedger(), 80);
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 px-4 py-5 select-none">
      <div className="space-y-6">
        {/* Sidebar Brand Header */}
        <div className="flex items-center justify-between px-2">
          <button
            type="button"
            onClick={() => {
              onSelectTab('inventory');
              setSidebarOpen(false);
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#1D5BF5] text-white shadow-xs shrink-0">
              <Boxes className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              Google Admin
            </span>
          </button>

          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Admin Profile Card */}
        <div className="flex flex-col items-center text-center px-2 py-3">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-full object-cover border-2 border-blue-100 dark:border-slate-700 shadow-xs"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-blue-50 dark:bg-blue-950/60 border-2 border-blue-100 dark:border-blue-800 text-[#1D5BF5] dark:text-blue-300 flex items-center justify-center font-display text-lg font-bold">
              {initials || 'AD'}
            </div>
          )}
          <p className="mt-3 text-sm text-slate-800 dark:text-slate-100">
            Hello, <span className="font-semibold">{firstName}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-400 truncate max-w-[200px]">
            {user.email}
          </p>
        </div>

        {/* Primary Vertical Navigation */}
        <nav aria-label="Admin Sidebar Navigation" className="space-y-1.5">
          <button
            type="button"
            onClick={() => {
              onSelectTab('inventory');
              setSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3 min-h-[42px] px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'inventory'
                ? 'bg-[#EEF4FF] dark:bg-blue-950/60 text-[#1D5BF5] dark:text-blue-300 font-semibold'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
            }`}
          >
            <Boxes className="w-4 h-4 shrink-0" />
            <span>Dashboard</span>
          </button>

          {/* Expandable Warehouse / Inventory Quick Actions */}
          <div>
            <button
              type="button"
              onClick={() => setInventorySubOpen((v) => !v)}
              className="w-full flex items-center justify-between min-h-[40px] px-3.5 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-3">
                <PackagePlus className="w-4 h-4 shrink-0" />
                <span>Warehouse Stock</span>
              </span>
              {inventorySubOpen ? (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {inventorySubOpen && (
              <div className="mt-1 pl-10 pr-2 space-y-1">
                <button
                  type="button"
                  onClick={() => handleInventorySubAction('add')}
                  className="w-full text-left py-1.5 px-2 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#1D5BF5] dark:hover:text-blue-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  Add New SKU
                </button>
                <button
                  type="button"
                  onClick={() => handleInventorySubAction('lowStock')}
                  className="w-full flex items-center justify-between py-1.5 px-2 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#1D5BF5] dark:hover:text-blue-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <span>Low Stock List</span>
                  {lowStockCount > 0 && (
                    <span className="font-mono tabular-nums text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                      {lowStockCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleInventorySubAction('ledger')}
                  className="w-full text-left py-1.5 px-2 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#1D5BF5] dark:hover:text-blue-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  Movement History
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onSelectTab('analytics');
              setSidebarOpen(false);
            }}
            className={`w-full flex items-center justify-between min-h-[42px] px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'analytics'
                ? 'bg-[#EEF4FF] dark:bg-blue-950/60 text-[#1D5BF5] dark:text-blue-300 font-semibold'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
            }`}
          >
            <span className="inline-flex items-center gap-3">
              <BarChart3 className="w-4 h-4 shrink-0" />
              <span>Orders &amp; Analytics</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectTab('galleries');
              setSidebarOpen(false);
            }}
            className={`w-full flex items-center justify-between min-h-[42px] px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'galleries'
                ? 'bg-[#EEF4FF] dark:bg-blue-950/60 text-[#1D5BF5] dark:text-blue-300 font-semibold'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
            }`}
          >
            <span className="inline-flex items-center gap-3">
              <Images className="w-4 h-4 shrink-0" />
              <span>Gallery Manager</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={onBackToShop}
            className="w-full flex items-center justify-between min-h-[42px] px-3.5 py-2.5 rounded-xl text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors whitespace-nowrap"
          >
            <span className="inline-flex items-center gap-3">
              <Store className="w-4 h-4 shrink-0" />
              <span>Customer Shop</span>
            </span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </nav>
      </div>

      {/* Sidebar Bottom Footer */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800 px-2 space-y-3">
        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-2.5 min-h-[38px] px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out Admin</span>
        </button>

        <div className="text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed">
          <p className="font-semibold text-slate-600 dark:text-slate-300">
            Google Computer &amp; Stationery
          </p>
          <p>&copy; {new Date().getFullYear()} Admin Operations</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full flex bg-[#F5F7FB] dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Desktop Fixed Left Sidebar (256px) */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-slate-950/50 backdrop-blur-xs"
          onClick={() => setSidebarOpen(false)}
        >
          <div
            className="w-72 max-w-[85vw] h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Right Main Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Header matching Boltz Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              aria-label="Open admin menu"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={
                  activeTab === 'analytics'
                    ? 'Search order #, customer, item...'
                    : activeTab === 'galleries'
                      ? 'Search gallery title, caption, origin...'
                      : 'Search SKU, product, brand...'
                }
                aria-label="Search admin workspace"
                className="w-full h-10 pl-10 pr-4 text-sm rounded-full bg-[#F4F6FA] dark:bg-slate-800 border border-transparent focus:border-[#1D5BF5] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none transition-colors"
              />
            </div>
          </div>

          {/* Right Quick Links & Functional Circular Icon Controls */}
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <nav className="hidden xl:flex items-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <button
                type="button"
                onClick={onBackToShop}
                className="hover:text-[#1D5BF5] dark:hover:text-blue-400 transition-colors whitespace-nowrap"
              >
                Live Storefront
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('analytics')}
                className="hover:text-[#1D5BF5] dark:hover:text-blue-400 transition-colors whitespace-nowrap"
              >
                Order Queue
              </button>
              <a
                href={TELEGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#1D5BF5] dark:hover:text-blue-400 transition-colors whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Telegram</span>
              </a>
            </nav>

            <div className="flex items-center gap-2">
              {lowStockCount > 0 && (
                <button
                  type="button"
                  onClick={() => handleInventorySubAction('lowStock')}
                  aria-label={`${lowStockCount} low stock alerts`}
                  title={`${lowStockCount} Low Stock Alerts`}
                  className="relative inline-flex items-center justify-center w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#1D5BF5] text-white text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
                    {lowStockCount}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={onToggleFullscreen}
                aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
                title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={onBackToShop}
                aria-label="Return to Customer Shop"
                title="Customer Shop"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#1D5BF5] hover:bg-blue-700 text-white transition-colors shadow-xs"
              >
                <ShieldCheck className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Scrollable Dashboard Area */}
        <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
