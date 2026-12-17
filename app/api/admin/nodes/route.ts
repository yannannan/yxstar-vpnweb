import { isIP } from 'node:net';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { rows, execute, transaction } from '@/lib/db';
import { ApiError, input, sameOrigin, respondError, privateHeaders } from '@/lib/http';
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const admin = await requireAdmin(request),
      body = await input(request),
      id = body.id === undefined ? null : Number(body.id);
    if (id !== null && (!Number.isSafeInteger(id) || id < 1)) throw new ApiError(400, '节点编号错误');
    if (!['save', 'status'].includes(String(body.action))) throw new ApiError(400, '操作无效');
    if (body.action === 'status' && (!id || typeof body.enabled !== 'boolean'))
      throw new ApiError(400, '节点状态错误');
    const text = (key: string) => (typeof body[key] === 'string' ? String(body[key]).trim() : '');
    const name = text('name'),
      country = text('country'),
      server = text('server'),
      port = Number(body.port),
      protocol = text('protocol'),
      sort = Number(body.sortOrder);
    if (
      body.action === 'save' &&
      (!name ||
        name.length > 100 ||
        !country ||
        country.length > 80 ||
        server.length > 253 ||
        !(isIP(server) || /^(?=.{1,253}$)[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?$/.test(server)) ||
        !Number.isInteger(port) ||
        port < 1 ||
        port > 65535 ||
        !['http', 'socks5'].includes(protocol) ||
        !Number.isSafeInteger(sort) ||
        Math.abs(sort) > 10000)
    )
      throw new ApiError(400, '请填写正确的节点名称、国家、域名/IP、端口、协议和排序');
    const target = await transaction(async (conn) => {
      const actor = await rows(
        "SELECT id FROM users WHERE id=? AND status='active' AND permission_type='10002' FOR UPDATE",
        [admin.id],
        conn,
      );
      if (!actor.length) throw new ApiError(403, '需要管理员权限');
      if (id && !(await rows('SELECT id FROM vpn_nodes WHERE id=? FOR UPDATE', [id], conn)).length)
        throw new ApiError(404, '节点不存在');
      let targetId = id;
      if (body.action === 'status')
        await execute('UPDATE vpn_nodes SET enabled=? WHERE id=?', [body.enabled ? 1 : 0, id], conn);
      else if (id)
        await execute(
          'UPDATE vpn_nodes SET name=?,country=?,server=?,port=?,protocol=?,sort_order=? WHERE id=?',
          [name, country, server, port, protocol, sort, id],
          conn,
        );
      else {
        const result = (await execute(
          'INSERT INTO vpn_nodes(name,country,server,port,protocol,sort_order,enabled) VALUES(?,?,?,?,?,?,0)',
          [name, country, server, port, protocol, sort],
          conn,
        )) as { insertId: number };
        targetId = Number(result.insertId);
      }
      await execute(
        'INSERT INTO vpn_audit(actor_id,action,target_type,target_id,description) VALUES(?,?,?,?,?)',
        [
          admin.id,
          body.action === 'status' ? 'node.status' : id ? 'node.update' : 'node.create',
          'node',
          String(targetId),
          body.action === 'status' ? (body.enabled ? '启用节点' : '停用节点') : name,
        ],
        conn,
      );
      return targetId;
    });
    return NextResponse.json({ ok: true, id: target }, { headers: privateHeaders });
  } catch (error) {
    return respondError(error);
  }
}
