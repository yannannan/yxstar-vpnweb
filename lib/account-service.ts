import { createHash } from 'node:crypto';
import { sessionUser, requireUser } from './auth';
import { rows, execute, transaction } from './db';
import { ApiError } from './http';
import { pointsBalance } from './mall-points';
import { defaultAvatar, maskPhone, type Account } from './account-types';

export const accountHeaders = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' };
export async function readAccount(request: Request): Promise<Account> {
  const session = await sessionUser(request);
  if (!session) return { authenticated: false, user: null, pointsBalance: null };
  const [user] = await rows<{
    id: number;
    phone: string;
    email: string;
    created_at: string;
    permission_type_name: string;
  }>('SELECT id,phone,email,created_at,permission_type_name FROM users WHERE id=?', [session.id]);
  if (!user) return { authenticated: false, user: null, pointsBalance: null };
  let profile: { nickname: string; avatar_version: string } | undefined,
    profileReady = true;
  try {
    [profile] = await rows('SELECT nickname,avatar_version FROM yxshop_user_profiles WHERE user_id=?', [
      session.id,
    ]);
  } catch (error) {
    if ((error as { code?: string }).code !== 'ER_NO_SUCH_TABLE') throw error;
    profileReady = false;
  }
  let balance: number | null = null,
    pointsMessage = '';
  try {
    balance = await pointsBalance(session.id);
  } catch {
    pointsMessage = '积分暂时无法读取，请稍后重试';
  }
  return {
    authenticated: true,
    profileReady,
    pointsBalance: balance,
    ...(pointsMessage ? { pointsMessage } : {}),
    user: {
      id: Number(user.id),
      nickname: profile?.nickname || `用户${user.phone.slice(-4)}`,
      phone: user.phone,
      maskedPhone: maskPhone(user.phone),
      email: user.email,
      avatarUrl: profile?.avatar_version
        ? `/api/account/avatar?v=${encodeURIComponent(profile.avatar_version)}`
        : defaultAvatar,
      role: session.role,
      permissionName: user.permission_type_name || (session.role === 'admin' ? '管理员' : '普通用户'),
      createdAt: user.created_at,
    },
  };
}

export function avatarImage(value: unknown) {
  if (!value || typeof value !== 'object') throw new ApiError(400, '请选择有效头像');
  const { data, mime } = value as { data?: unknown; mime?: unknown };
  if (
    typeof data !== 'string' ||
    data.length > 1400000 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(data) ||
    !['image/png', 'image/jpeg'].includes(String(mime))
  )
    throw new ApiError(400, '头像仅支持1MB以内的PNG或JPG');
  const bytes = Buffer.from(data, 'base64');
  if (!bytes.length || bytes.length > 1048576 || bytes.toString('base64') !== data)
    throw new ApiError(400, '头像内容或大小不正确');
  let width = 0,
    height = 0;
  if (
    mime === 'image/png' &&
    bytes.length >= 24 &&
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
    bytes.toString('ascii', 12, 16) === 'IHDR'
  ) {
    width = bytes.readUInt32BE(16);
    height = bytes.readUInt32BE(20);
  }
  if (
    mime === 'image/jpeg' &&
    bytes[0] === 255 &&
    bytes[1] === 216 &&
    bytes.at(-2) === 255 &&
    bytes.at(-1) === 217
  ) {
    let cursor = 2;
    while (cursor + 4 <= bytes.length) {
      if (bytes[cursor++] !== 255) break;
      while (bytes[cursor] === 255) cursor++;
      const marker = bytes[cursor++];
      if (cursor + 2 > bytes.length) break;
      const length = bytes.readUInt16BE(cursor);
      if (length < 2 || cursor + length > bytes.length) break;
      if ([192, 193, 194, 195, 197, 198, 199, 201, 202, 203, 205, 206, 207].includes(marker) && length >= 8) {
        height = bytes.readUInt16BE(cursor + 3);
        width = bytes.readUInt16BE(cursor + 5);
        break;
      }
      cursor += length;
    }
  }
  if (!width || !height || width > 4096 || height > 4096)
    throw new ApiError(400, '头像格式无效或尺寸超过4096像素');
  return { data, mime: String(mime), version: createHash('sha256').update(bytes).digest('hex'), bytes };
}

export async function saveProfile(request: Request, body: Record<string, unknown>) {
  const user = await requireUser(request);
  const nickname = typeof body.nickname === 'string' ? body.nickname.trim() : '',
    email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!nickname || [...nickname].length > 32 || /[\p{Cc}\p{Cf}]/u.test(nickname))
    throw new ApiError(400, '昵称需为1～32个正常字符');
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new ApiError(400, '请输入正确的联系邮箱');
  if (body.removeAvatar !== undefined && typeof body.removeAvatar !== 'boolean')
    throw new ApiError(400, '头像参数错误');
  if (body.avatar !== undefined && body.removeAvatar) throw new ApiError(400, '请选择上传头像或移除头像');
  const avatar = body.avatar === undefined ? null : avatarImage(body.avatar),
    now = new Date().toISOString();
  await transaction(async (conn) => {
    const active = await rows(
      "SELECT id FROM users WHERE id=? AND status='active' FOR UPDATE",
      [user.id],
      conn,
    );
    if (!active.length) throw new ApiError(401, '账户已失效，请重新登录');
    const [old] = await rows<{ avatar_data: string; avatar_mime: string; avatar_version: string }>(
      'SELECT avatar_data,avatar_mime,avatar_version FROM yxshop_user_profiles WHERE user_id=?',
      [user.id],
      conn,
    );
    await execute(
      'INSERT INTO yxshop_user_profiles(user_id,nickname,avatar_data,avatar_mime,avatar_version,created_at,updated_at) VALUES(?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE nickname=VALUES(nickname),avatar_data=VALUES(avatar_data),avatar_mime=VALUES(avatar_mime),avatar_version=VALUES(avatar_version),updated_at=VALUES(updated_at)',
      [
        user.id,
        nickname,
        avatar?.data ?? (body.removeAvatar ? '' : old?.avatar_data || ''),
        avatar?.mime ?? (body.removeAvatar ? '' : old?.avatar_mime || ''),
        avatar?.version ?? (body.removeAvatar ? '' : old?.avatar_version || ''),
        now,
        now,
      ],
      conn,
    );
    await execute('UPDATE users SET email=? WHERE id=?', [email, user.id], conn);
  });
}
