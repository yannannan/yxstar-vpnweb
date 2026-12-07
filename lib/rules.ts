export function referralRateBps(lifetimeCents: number): number {
  if (lifetimeCents > 10000000) return 3500;
  if (lifetimeCents > 5000000) return 3000;
  if (lifetimeCents > 1000000) return 2500;
  if (lifetimeCents > 500000) return 2000;
  if (lifetimeCents > 100000) return 1500;
  return 1000;
}
export function commissionCents(amountCents: number, bps: number): number {
  return Math.floor(amountCents * bps / 10000);
}
// Inherited traffic is spent first and can never be inherited again.
export function transferableBaseBytes(base: number, inherited: number, used: number): number {
  return Math.max(0, base - Math.max(0, used - inherited));
}
export function nextCarryBytes(previous: {base_bytes:number; inherited_bytes:number; used_bytes:number; can_carry:number}, next: {base_bytes:number; can_carry:number}): number {
  if (!previous.can_carry || !next.can_carry) return 0;
  return Math.min(next.base_bytes, transferableBaseBytes(previous.base_bytes, previous.inherited_bytes, previous.used_bytes));
}
export function bytesToGiB(value: number): string { return (value / 1073741824).toFixed(1); }
export function yamlScalar(value: string): string {
  // JSON double quoted string is valid YAML scalar and avoids user controlled YAML syntax.
  return JSON.stringify(value);
}
