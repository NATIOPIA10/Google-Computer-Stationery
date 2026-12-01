import { useState } from 'react';
import { Keyboard, Laptop, Monitor, PenTool, Printer, Warehouse } from 'lucide-react';

interface ProductVisualProps {
  imageUrl?: string;
  title: string;
  subtitle?: string;
  specs?: string;
  iconType?: 'laptop' | 'printer' | 'pen' | 'keyboard' | 'warehouse' | 'monitor';
  className?: string;
  zoomOnHover?: boolean;
}

export function ProductVisual({
  imageUrl,
  title,
  subtitle,
  specs,
  iconType = 'laptop',
  className = '',
  zoomOnHover = true,
}: ProductVisualProps) {
  const [imgError, setImgError] = useState(false);

  const hasValidImage = Boolean(imageUrl && imageUrl.trim().length > 0 && !imgError);

  if (hasValidImage) {
    return (
      <div
        className={`relative overflow-hidden bg-[#F4F7F5] dark:bg-slate-800/80 ${className}`}
      >
        <img
          src={imageUrl}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            zoomOnHover ? 'group-hover:scale-[1.03]' : ''
          }`}
        />
      </div>
    );
  }

  const Icon =
    iconType === 'printer'
      ? Printer
      : iconType === 'pen'
        ? PenTool
        : iconType === 'keyboard'
          ? Keyboard
          : iconType === 'warehouse'
            ? Warehouse
            : iconType === 'monitor'
              ? Monitor
              : Laptop;

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#F4F7F5] via-[#F9FCFA] to-[#E6EFE9] dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex flex-col justify-between p-6 border-b border-stone-200/70 dark:border-slate-800 ${className}`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-25 dark:opacity-15 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
          backgroundSize: '20px 20px',
        }}
      />
      <div className="relative flex items-center justify-between">
        <span className="text-xs font-mono text-stone-500 dark:text-slate-400 tracking-wide">
          {subtitle || 'SPECIFICATION PLATE'}
        </span>
        <div className="w-10 h-10 rounded-lg bg-white/90 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 flex items-center justify-center text-[#0E6648] dark:text-emerald-400">
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="relative my-auto py-4">
        <p className="font-display text-base sm:text-lg font-semibold text-stone-900 dark:text-slate-100 leading-snug line-clamp-2">
          {title}
        </p>
        {specs && (
          <p className="mt-2 text-xs font-mono text-stone-600 dark:text-slate-400 leading-relaxed line-clamp-2">
            {specs}
          </p>
        )}
      </div>

      <div className="relative flex items-center justify-between text-[11px] font-mono text-stone-500 dark:text-slate-400 pt-2 border-t border-stone-200/80 dark:border-slate-700/80">
        <span>GOOGLE COMPUTER &amp; STATIONERY</span>
        <span>VERIFIED IMPORT</span>
      </div>
    </div>
  );
}
