export { cn } from "cn";

export function formatTaka(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const hasFraction = Math.abs(safeAmount % 1) > Number.EPSILON;
  return `৳${safeAmount.toLocaleString("en-BD", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  })}`;
}
