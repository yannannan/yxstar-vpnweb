import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { rows, execute, transaction } from '@/lib/db';
import { ApiError, input, sameOrigin, privateHeaders, respondError } from '@/lib/http';
import { downloadDraft, type ClientDownload } from '@/lib/client-downloads';

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    return NextResponse.json({ downloads: await rows<ClientDownload>('SELECT * FROM vpn_client_downloads ORDER BY platform,client,sort_order,id') }, { headers: privateHeaders });
  } catch (error) { return respondError(error); }
}
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const user = await requireAdmin(request), draft = downloadDraft(await input(request));
    await transaction(async conn => {
      const actor = await rows<{ id: number }>("SELECT id FROM users WHERE id=? AND status='active' AND permission_type='10002' FOR UPDATE", [user.id], conn);
      if (!actor.length) throw new ApiError(403, '需要管理员权限');
      if (draft.id) {
        const existing = await rows('SELECT id FROM vpn_client_downloads WHERE id=? FOR UPDATE', [draft.id], conn);
        if (!existing.length) throw new ApiError(404, '配置不存在，请刷新');
      }
      const duplicate = await rows<{ id: number }>('SELECT id FROM vpn_client_downloads WHERE platform=? AND client=? AND architecture=?', [draft.platform, draft.client, draft.architecture], conn);
      if (duplicate.some(row => Number(row.id) !== draft.id)) throw new ApiError(409, '该系统、客户端和架构已有下载配置，请编辑原记录');
      const values = [draft.platform, draft.client, draft.label, draft.architecture, draft.version, draft.url, draft.kind, draft.enabled ? 1 : 0, draft.sortOrder];
      if (draft.id) await execute('UPDATE vpn_client_downloads SET platform=?,client=?,label=?,architecture=?,version=?,url=?,kind=?,enabled=?,sort_order=? WHERE id=?', [...values, draft.id], conn);
      else await execute('INSERT INTO vpn_client_downloads(platform,client,label,architecture,version,url,kind,enabled,sort_order) VALUES(?,?,?,?,?,?,?,?,?)', values, conn);
      await execute('INSERT INTO vpn_audit(actor_id,action,target_type,target_id,description) VALUES(?,?,?,?,?)', [user.id, 'download.save', 'client-download', `${draft.platform}/${draft.client}/${draft.architecture}`, JSON.stringify({ enabled: draft.enabled, version: draft.version })], conn);
    });
    return NextResponse.json({ ok: true }, { headers: privateHeaders });
  } catch (error) {
    if ((error as { code?: string })?.code === 'ER_DUP_ENTRY') return respondError(new ApiError(409, '已有相同架构配置，请刷新后编辑'));
    return respondError(error);
  }
}
