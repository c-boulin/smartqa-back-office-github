export function formatPercent(value?: number): string {
  return `${Number(value ?? 0).toLocaleString(undefined, { maximumFractionDigits: 1 })}%`;
}
