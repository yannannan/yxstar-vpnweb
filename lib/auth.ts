import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { rows, execute, utc, plusDays } from "./db";
import { ApiError } from "./http";
import type { NextResponse } from "next/server";
export type User = { id: number; email: string; role: "user"|"admin"; referral_code: string; referred_by:number|null; trial_claimed:number; status:string };
const COOKIE = "yx_vpn_session";
export function tokenHash(value: string) { return createHash("sha256").update(value).digest("hex"); }
export function makeToken() { return randomBytes(32).toString("base64url"); }
export function makeReferral() { return randomBytes(8).toString("hex").toUpperCase(); }
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return "scrypt:" + salt + ":" + scryptSync(password, salt, 64).toString("hex");
}
export function checkPassword(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const expected = Buffer.from(parts[2], "hex");
  if (expected.length !== 64) return false;
  const actual = scryptSync(password, parts[1], 64);
  return timingSafeEqual(expected, actual);
}
export async function sessionUser(request: Request): Promise<User | null> {
  const store = await cookies();
  const raw = store.get(COOKIE)?.value;
  if (!raw || raw.length > 100) return null;
  const list = await rows<User>(
    "SELECT u.id,u.email,u.role,u.referral_code,u.referred_by,u.trial_claimed,u.status FROM vpn_sessions s JOIN vpn_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP(3) AND u.status='active' LIMIT 1",
    [tokenHash(raw)]
  );
  return list[0] || null;
}
export async function requireUser(request: Request): Promise<User> {
  const user = await sessionUser(request);
  if (!user) throw new ApiError(401, "请先登录");
  return user;
}
export async function requireAdmin(request: Request): Promise<User> {
  const user = await requireUser(request);
  if (user.role !== "admin") throw new ApiError(403, "没有管理员权限");
  return user;
}
export async function issueSession(userId: number, response: NextResponse) {
  const raw = makeToken();
  await execute("INSERT INTO vpn_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
    [tokenHash(raw), userId, utc(plusDays(new Date(), 30))]);
  response.cookies.set(COOKIE, raw, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/", maxAge: 30 * 86400
  });
}
export async function dropSession(response: NextResponse) {
  const store = await cookies();
  const raw = store.get(COOKIE)?.value;
  if (raw) await execute("DELETE FROM vpn_sessions WHERE token_hash=?", [tokenHash(raw)]);
  response.cookies.set(COOKIE, "", { path:"/", maxAge:0, httpOnly:true, sameSite:"lax", secure: process.env.NODE_ENV === "production" });
}
