import { formatUnits, parseUnits } from "viem";

/** Shorten an address to `0x1234…abcd`. */
export function shortAddress(address: string | undefined, chars = 4): string {
  if (!address) return "";
  if (address.length <= 2 + chars * 2) return address;
  return `${address.slice(0, 2 + chars)}…${address.slice(-chars)}`;
}

/** Format a raw bigint balance in the token's base units for display. */
export function formatAmount(
  value: bigint | undefined,
  decimals: number,
  maxFractionDigits = 4,
): string {
  if (value === undefined) return "";
  const [int, frac = ""] = formatUnits(value, decimals).split(".");
  if (!frac || /^0*$/.test(frac)) return int;
  const trimmed = frac.slice(0, maxFractionDigits).replace(/0+$/, "");
  return trimmed ? `${int}.${trimmed}` : int;
}

/** Parse a human-readable amount into base units; `null` when invalid. */
export function parseAmount(input: string, decimals: number): bigint | null {
  if (!input.trim()) return null;
  try {
    return parseUnits(input.trim(), decimals);
  } catch {
    return null;
  }
}
