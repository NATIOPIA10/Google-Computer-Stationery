export const CURRENCY_CODE = 'ETB';

export function formatETB(
  amount: number,
  options?: { decimals?: number; compact?: boolean }
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  if (options?.compact) {
    return `${CURRENCY_CODE} ${Math.round(safeAmount).toLocaleString('en-US')}`;
  }
  const hasFraction = Math.abs(safeAmount % 1) > 0.001;
  const decimals = options?.decimals ?? (hasFraction ? 2 : 0);
  return `${CURRENCY_CODE} ${safeAmount.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}
