import { requireUser } from '@/lib/auth';
import { rows } from '@/lib/db';
import { avatarImage, accountHeaders } from '@/lib/account-service';
import { respondError } from '@/lib/http';
export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    const [image] = await rows<{ avatar_data: string; avatar_mime: string }>(
      'SELECT avatar_data,avatar_mime FROM yxshop_user_profiles WHERE user_id=?',
      [user.id],
    );
    if (!image?.avatar_data) return new Response(null, { status: 404, headers: accountHeaders });
    let avatar;
    try {
      avatar = avatarImage({ data: image.avatar_data, mime: image.avatar_mime });
    } catch {
      return new Response(null, { status: 404, headers: accountHeaders });
    }
    return new Response(new Uint8Array(avatar.bytes), {
      headers: {
        ...accountHeaders,
        'Content-Type': avatar.mime,
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'",
      },
    });
  } catch (error) {
    return respondError(error);
  }
}
