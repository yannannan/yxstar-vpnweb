export type Plan = {
  id: number; slug: string; name: string; price_cents: number; points_price: number;
  duration_days: number; traffic_bytes: number; device_limit: number; can_carry: number;
  active: number; is_trial: number; description: string; original_price_cents?: number; is_recommended?: number;
};

export function publicPlan(row: Record<string, unknown>): Plan {
  return {
    id: Number(row.id), slug: String(row.slug), name: String(row.name), price_cents: Number(row.price_cents),
    points_price: Number(row.points_price), duration_days: Number(row.duration_days), traffic_bytes: Number(row.traffic_bytes),
    device_limit: Number(row.device_limit), can_carry: Number(row.can_carry), description: String(row.description || ''),
    original_price_cents: Number(row.original_price_cents || 0), is_recommended: Number(row.is_recommended) === 1 ? 1 : 0,
    active: 1, is_trial: 0,
  };
}

export function planTraffic(bytes: number) {
  const tib = Number(bytes) >= 1099511627776;
  return (Number(bytes) / (tib ? 1099511627776 : 1073741824)).toFixed(2) + (tib ? ' TiB' : ' GiB');
}

export function priceParts(cents: number) { return (Number(cents) / 100).toFixed(2).split('.'); }
