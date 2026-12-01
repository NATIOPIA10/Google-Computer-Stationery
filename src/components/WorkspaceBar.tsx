import type { User } from 'firebase/auth';
import {
  LogIn,
  LogOut,
  Maximize2,
  Minimize2,
  Moon,
  Send,
  ShieldCheck,
  Store,
  Sun,
} from 'lucide-react';
import { TELEGRAM_HANDLE, TELEGRAM_URL } from '../firebase';
import type { PortalMode } from '../types';

interface WorkspaceBarProps {
  portalMode: PortalMode;
  onSwitchPortal: (mode: PortalMode) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  pricingTier: 'retail' | 'wholesale';
  onChangePricingTier: (tier: 'retail' | 'wholesale') => void;
  user: User | null;
  isAdmin: boolean;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function WorkspaceBar({
  portalMode,
  onSwitchPortal,
  theme,
  onToggleTheme,
  isFullscreen,
  onToggleFullscreen,
  pricingTier,
  onChangePricingTier,
  user,
  isAdmin,
  authLoading,
  onSignIn,
  onSignOut,
}: WorkspaceBarProps) {
  return (
    <div className="w-full border-b border-stone-200/80 dark:border-slate-800/90 bg-stone-100/70 dark:bg-slate-900/60 transition-colors duration-200">
      <div className="w-full px-4 sm:px-6 lg:px-10 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Portal-Specific Controls */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          {portalMode === 'user' ? (
            <>
              <a
                href={TELEGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#0E6648] dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 min-h-[36px]"
              >
                <Send className="w-3.5 h-3.5 shrink-0" />
                <span>{TELEGRAM_HANDLE}</span>
              </a>

              <span
                aria-hidden="true"
                className="hidden sm:inline text-stone-300 dark:text-slate-700"
              >
                |
              </span>

              {/* Retail / Wholesale Interactive Segmented Toggle */}
              <div
                role="group"
                aria-label="Pricing Tier"
                className="inline-flex items-center p-0.5 rounded-lg bg-stone-200/80 dark:bg-slate-800 border border-stone-200 dark:border-slate-700"
              >
                <button
                  type="button"
                  onClick={() => onChangePricingTier('retail')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[32px] ${
                    pricingTier === 'retail'
                      ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-white shadow-xs'
                      : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
                  }`}
                >
                  Retail Pricing
                </button>
                <button
                  type="button"
                  onClick={() => onChangePricingTier('wholesale')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[32px] ${
                    pricingTier === 'wholesale'
                      ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-white shadow-xs'
                      : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
                  }`}
                >
                  Wholesale Tier
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label="Portal Switcher"
                className="inline-flex items-center p-0.5 rounded-lg bg-stone-200/80 dark:bg-slate-800 border border-stone-200 dark:border-slate-700"
              >
                <button
                  type="button"
                  onClick={() => onSwitchPortal('user')}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200 transition-colors whitespace-nowrap shrink-0 min-h-[32px]"
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>Customer Shop</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchPortal('admin')}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md bg-white dark:bg-slate-900 text-[#0E6648] dark:text-emerald-300 shadow-xs whitespace-nowrap shrink-0 min-h-[32px]"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin Console</span>
                </button>
              </div>
              <span className="hidden md:inline text-xs font-mono text-stone-500 dark:text-slate-400">
                Operations Mode · Real-Time Firestore Control
              </span>
            </div>
          )}
        </div>

        {/* Right: Theme Switch, Fullscreen, Google Auth */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-700" />
                <span>Dark Mode</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Exit Full Screen</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Full Screen</span>
              </>
            )}
          </button>

          {authLoading ? (
            <span className="px-3 py-1.5 text-xs text-stone-500 dark:text-slate-400 whitespace-nowrap">
              Checking account...
            </span>
          ) : user ? (
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-1.5 text-xs text-stone-700 dark:text-slate-200 px-2.5 py-1.5">
                {isAdmin && (
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0E6648] dark:text-emerald-400 shrink-0" />
                )}
                <span className="font-medium truncate max-w-[140px]">
                  {user.displayName || user.email}
                </span>
                {isAdmin && (
                  <span className="text-stone-400 dark:text-slate-500 font-mono">
                    · Admin
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg bg-stone-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-stone-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
