import { type DbConnection, rows, execute, utc, plusDays, sqlDate } from "./db";
import { nextCarryBytes } from "./rules";
type Ent = { id:number; status:string; duration_days:number; base_bytes:number; inherited_bytes:number; used_bytes:number; can_carry:number; starts_at:string|null; expires_at:string|null };
export async function syncUser(c: DbConnection, userId: number, now = new Date()): Promise<void> {
  // Caller must first lock vpn_users row to serialize all changes per user.
  const list = await rows<Ent>("SELECT * FROM vpn_subscriptions WHERE user_id=? AND status IN ('active','queued') ORDER BY id FOR UPDATE", [userId], c);
  let active = list.find(x=>x.status==="active");
  let previous: Ent | undefined;
  if (active) {
    const expired = !sqlDate(active.expires_at) || sqlDate(active.expires_at)!.getTime() <= now.getTime();
    const exhausted = active.used_bytes >= active.base_bytes + active.inherited_bytes;
    if (!expired && !exhausted) return;
    await execute("UPDATE vpn_subscriptions SET status='expired' WHERE id=? AND status='active'", [active.id], c);
    previous = active;
    active = undefined;
  }
  const next = list.find(x=>x.status==="queued");
  if (!next) return;
  const carry = previous ? nextCarryBytes(previous, next) : 0;
  await execute("UPDATE vpn_subscriptions SET status='active',inherited_bytes=?,starts_at=?,expires_at=? WHERE id=? AND status='queued'",
    [carry, utc(now), utc(plusDays(now, next.duration_days)), next.id], c);
}
