import type { User } from 'firebase/auth';
import { ArrowLeft, LogIn, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';

interface AdminAccessGateProps {
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onBackToShop: () => void;
}

export function AdminAccessGate({
  user,
  authLoading,
  onSignIn,
  onSignOut,
  onBackToShop,
}: AdminAccessGateProps) {
  return (
    <div className="py-12 sm:py-20">
      <div className="max-w-lg mx-auto bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-8 sm:p-10 text-center space-y-5 shadow-sm">
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto ${
            user
              ? 'bg-amber-500 text-white'
              : 'bg-[#1D5BF5] text-white'
          }`}
        >
          {user ? (
            <ShieldAlert className="w-6 h-6" />
          ) : (
            <ShieldCheck className="w-6 h-6" />
          )}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Admin Console · Protected Store Operations
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {authLoading
              ? 'Verifying Administrator Session...'
              : user
                ? 'Administrator Access Required'
                : 'Store Administrator Sign In'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {authLoading
              ? 'Checking your Google authentication credentials.'
              : user
                ? `Signed in as ${user.email}. Inventory management, order fulfillment, customer analytics, and gallery publishing are restricted to the verified store administrator.`
                : 'Sign in with your verified administrator Google account to manage live warehouse stock, process customer orders, view analytics, and publish gallery photos.'}
          </p>
        </div>

        {!authLoading && (
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            {!user ? (
              <button
                type="button"
                onClick={onSignIn}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#1D5BF5] hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In as Admin</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignOut}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg border border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 text-sm font-medium transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Switch Account</span>
              </button>
            )}

            <button
              type="button"
              onClick={onBackToShop}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-stone-800 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-slate-700 text-sm font-medium transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Customer Shop</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
