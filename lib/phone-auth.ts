import { createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { execute, rows, transaction, utc, sqlDate, type DbConnection } from './db';
import { ApiError } from './http';
import { ensureProfile, makeToken, tokenHash } from './shared-auth';
import { deliverLoginCode, localSmsDemoEnabled } from './sms-gateway';

type CodeRow = { code_hash: string; browser_hash: string; expires_at: string; sent_at: string; attempts: number; ready: number };
export type LoginCodeDelivery = { browser: string; message: string; fallback: false } | { browser: string; message: string; fallback: true; demoCode: string };
export function phoneNumber(value: unknown) {
  if (typeof value !== 'string' || !/^1\d{10}$/.test(value)) throw new ApiError(400, '请输入正确的11位手机号');
  return value;
}
function secret() {
  const value = process.env.VPN_AUTH_CODE_SECRET || '';
  if (value.length < 32) throw new ApiError(503, '请管理员配置 VPN_AUTH_CODE_SECRET（至少32字符）');
  return value;
}
export function codeHash(phone: string, code: string, channel: 'sms' | 'local' = 'sms') { return createHmac('sha256', secret()).update(`${channel === 'local' ? 'vpn-local-login' : 'vpn-login'}:${phone}:${code}`).digest('hex'); }
export function browserToken(request: Request) {
  return request.headers.get('cookie')?.match(/(?:^|;\s*)vpn_login_browser=([\w-]{43})(?:;|$)/)?.[1] || '';
}

async function chargeLimit(key: string, maximum: number, conn: DbConnection) {
  const hash = tokenHash(key), now = Date.now();
  await execute('INSERT IGNORE INTO vpn_auth_limits(bucket_hash,window_start,hits) VALUES(?,?,0)', [hash, utc(new Date(now))], conn);
  const [bucket] = await rows<{ window_start: string; hits: number }>('SELECT window_start,hits FROM vpn_auth_limits WHERE bucket_hash=? FOR UPDATE', [hash], conn);
  const expired = now - (sqlDate(bucket.window_start)?.getTime() || 0) >= 3600000;
  if (!expired && Number(bucket.hits) >= maximum) throw new ApiError(429, '验证码请求过于频繁，请稍后再试');
  await execute('UPDATE vpn_auth_limits SET window_start=?,hits=? WHERE bucket_hash=?', [expired ? utc(new Date(now)) : bucket.window_start, expired ? 1 : Number(bucket.hits) + 1, hash], conn);
}

export async function sendLoginCode(phoneValue: unknown, browser = '', allowLocalFallback = false): Promise<LoginCodeDelivery> {
  const phone = phoneNumber(phoneValue);
  secret();
  const cookie = /^[\w-]{43}$/.test(browser) ? browser : makeToken();
  const code = String(randomInt(100000, 1000000)), sendId = randomUUID(), hash = codeHash(phone, code);
  await transaction(async conn => {
    // Global bucket first: stable lock order across phone numbers and app instances.
    await chargeLimit('sms:global', 200, conn);
    await chargeLimit('sms:phone:' + phone, 5, conn);
    await chargeLimit('sms:browser:' + tokenHash(cookie), 10, conn);
    await execute("INSERT IGNORE INTO vpn_login_codes(phone,code_hash,browser_hash,send_id,expires_at,sent_at,attempts,ready) VALUES(?,'','',?,?,?,0,0)", [phone, sendId, utc(new Date(0)), utc(new Date(0))], conn);
    const [previous] = await rows<CodeRow>('SELECT * FROM vpn_login_codes WHERE phone=? FOR UPDATE', [phone], conn);
    if (Date.now() - (sqlDate(previous.sent_at)?.getTime() || 0) < 60000) throw new ApiError(429, '请60秒后再获取验证码');
    const now = new Date();
    await execute('UPDATE vpn_login_codes SET code_hash=?,browser_hash=?,send_id=?,expires_at=?,sent_at=?,attempts=0,ready=0 WHERE phone=?', [hash, tokenHash(cookie), sendId, utc(new Date(now.getTime() + 300000)), utc(now), phone], conn);
  });
  try {
    await deliverLoginCode(phone, code);
  } catch {
    if (allowLocalFallback && localSmsDemoEnabled()) {
      let demoCode: string;
      do { demoCode = String(randomInt(100000, 1000000)); } while (demoCode === code);
      await execute('UPDATE vpn_login_codes SET code_hash=?,ready=1 WHERE phone=? AND send_id=?', [codeHash(phone, demoCode, 'local'), phone, sendId]);
      return { browser: cookie, fallback: true, demoCode, message: '本地开发：短信通道不可用，已生成随机验证码并自动填入（未发送短信）' };
    }
    await execute("UPDATE vpn_login_codes SET code_hash='',ready=0 WHERE phone=? AND send_id=?", [phone, sendId]);
    throw new ApiError(503, '短信发送暂不可用，请稍后重试或联系管理员');
  }
  await execute('UPDATE vpn_login_codes SET ready=1 WHERE phone=? AND send_id=?', [phone, sendId]);
  return { browser: cookie, fallback: false, message: '验证码已发送，请查收短信' };
}

export async function verifyLogin(body: Record<string, unknown>, browser: string, establish: (id: number, conn: DbConnection) => Promise<void>, allowLocalFallback = false) {
  const phone = phoneNumber(body.phone), code = body.code;
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) throw new ApiError(400, '请输入6位短信验证码');
  const actual = codeHash(phone, code);
  const local = allowLocalFallback && localSmsDemoEnabled() ? codeHash(phone, code, 'local') : '';
  const outcome = await transaction(async conn => {
    const [record] = await rows<CodeRow>('SELECT * FROM vpn_login_codes WHERE phone=? FOR UPDATE', [phone], conn);
    const invalid = () => new ApiError(400, '验证码不正确或已过期，请重新获取');
    if (!record || !browser || record.browser_hash !== tokenHash(browser) || !record.ready || record.attempts >= 5 || (sqlDate(record.expires_at)?.getTime() || 0) <= Date.now()) return invalid();
    const matches = (hash: string) => record.code_hash.length === hash.length && timingSafeEqual(Buffer.from(record.code_hash), Buffer.from(hash));
    if (!matches(actual) && (!local || !matches(local))) {
      await execute('UPDATE vpn_login_codes SET attempts=attempts+1 WHERE phone=?', [phone], conn);
      return invalid();
    }
    let [user] = await rows<{ id: number; status: string }>('SELECT id,status FROM users WHERE phone=? FOR UPDATE', [phone], conn);
    if (!user) {
      const email = typeof body.email === 'string' ? body.email.trim() : '';
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return new ApiError(422, '首次注册请填写正确的邮箱');
      await execute("INSERT IGNORE INTO users(phone,email,status,permission_type,permission_type_name,created_at) VALUES(?,?,'active','10001','普通用户',?)", [phone, email, new Date().toISOString()], conn);
      [user] = await rows<{ id: number; status: string }>('SELECT id,status FROM users WHERE phone=? FOR UPDATE', [phone], conn);
    }
    if (!user || user.status !== 'active') {
      await execute('DELETE FROM vpn_login_codes WHERE phone=?', [phone], conn);
      return new ApiError(403, '该账户已被停用，请联系管理员');
    }
    const existingProfile = await rows('SELECT user_id FROM vpn_user_profiles WHERE user_id=?', [user.id], conn);
    await ensureProfile(user.id, conn);
    if (!existingProfile.length && typeof body.ref === 'string' && /^[A-Z0-9]{16}$/.test(body.ref)) {
      const [referrer] = await rows<{ user_id: number }>("SELECT p.user_id FROM vpn_user_profiles p JOIN users u ON u.id=p.user_id WHERE p.referral_code=? AND u.status='active'", [body.ref], conn);
      if (referrer && Number(referrer.user_id) !== Number(user.id)) await execute('UPDATE vpn_user_profiles SET referred_by=? WHERE user_id=? AND referred_by IS NULL', [referrer.user_id, user.id], conn);
    }
    await establish(user.id, conn);
    await execute('DELETE FROM vpn_login_codes WHERE phone=?', [phone], conn);
    return { id: user.id };
  });
  // Commit failed-attempt counters before reporting an invalid code.
  if (outcome instanceof ApiError) throw outcome;
  return outcome;
}
