import { rows, utc } from './db';
import { ApiError } from './http';

export function consoleQuery(url: URL) {
  const resource = url.searchParams.get('resource') || 'overview';
  if (!['overview', 'orders', 'users', 'subscriptions', 'nodes', 'audit', 'payments'].includes(resource))
    throw new ApiError(400, '管理模块不存在');
  const rawPage = Number(url.searchParams.get('page') || 1);
  if (!Number.isSafeInteger(rawPage) || rawPage < 1 || rawPage > 100000) throw new ApiError(400, '页码错误');
  const q = (url.searchParams.get('q') || '').trim().slice(0, 100),
    status = url.searchParams.get('status') || '';
  const rawUser = url.searchParams.get('userId'),
    userId = rawUser ? Number(rawUser) : null;
  if (userId !== null && (!Number.isSafeInteger(userId) || userId < 1))
    throw new ApiError(400, '用户编号错误');
  return { resource, page: rawPage, pageSize: 20, q, status, userId };
}
export async function consoleData(url: URL) {
  const { resource, page, pageSize, q, status, userId } = consoleQuery(url);
  const orderSelect =
    "SELECT o.id,o.user_id,o.amount_cents,o.status,o.created_at,o.paid_at,o.receipt_reference,p.name AS plan_name,u.phone,u.email,COALESCE(NULLIF(up.nickname,''),CONCAT('用户',RIGHT(u.phone,4))) AS nickname";
  const orderFrom =
    ' FROM vpn_orders o JOIN vpn_plans p ON p.id=o.plan_id JOIN users u ON u.id=o.user_id LEFT JOIN yxshop_user_profiles up ON up.user_id=u.id';
  if (resource === 'overview') {
    const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10),
      start = utc(new Date(new Date(today + 'T00:00:00+08:00').getTime() - 6 * 86400000));
    const [summary, recent, trend, trial] = await Promise.all([
      rows(
        `SELECT (SELECT COUNT(*) FROM vpn_user_profiles) AS users,(SELECT COUNT(*) FROM vpn_subscriptions WHERE status='active' AND expires_at>UTC_TIMESTAMP(3) AND used_bytes<base_bytes+inherited_bytes) AS active,(SELECT COUNT(*) FROM vpn_orders WHERE status='pending') AS pending,(SELECT COALESCE(SUM(amount_cents),0) FROM vpn_orders WHERE status='paid') AS revenue,(SELECT COUNT(*) FROM vpn_orders WHERE status='paid') AS paid,(SELECT COUNT(*) FROM vpn_nodes WHERE enabled=1) AS nodes`,
      ),
      rows(orderSelect + orderFrom + ' ORDER BY o.created_at DESC,o.id DESC LIMIT 5'),
      rows(
        "SELECT DATE(DATE_ADD(paid_at,INTERVAL 8 HOUR)) AS day,SUM(amount_cents) AS amount,COUNT(*) AS count FROM vpn_orders WHERE status='paid' AND paid_at>=? GROUP BY day ORDER BY day",
        [start],
      ),
      rows(
        "SELECT active,duration_days,traffic_bytes FROM vpn_plans WHERE slug='trial' AND is_trial=1 LIMIT 1",
      ),
    ]);
    return {
      summary: summary[0],
      recent,
      trend,
      trial: { serviceEnabled: process.env.ENABLE_FREE_TRIAL === 'true', plan: trial[0] || null },
      today,
    };
  }
  if (resource === 'payments') {
    const items = await rows(
      `SELECT p.id,p.name,p.slug,p.price_cents,p.duration_days,p.active,COALESCE(SUM(q.enabled=1 AND q.image_url<>''),0) AS methods FROM vpn_plans p LEFT JOIN vpn_plan_payment_qrs q ON q.plan_id=p.id AND q.amount_cents=p.price_cents WHERE p.is_trial=0 GROUP BY p.id ORDER BY p.sort_order,p.id`,
    );
    return { items, total: items.length, page: 1, pageSize: items.length || pageSize };
  }
  const where: string[] = [],
    args: unknown[] = [];
  let select = '',
    from = '',
    order = '';
  if (resource === 'orders') {
    select = orderSelect;
    from = orderFrom;
    order = 'o.created_at DESC,o.id DESC';
    if (q) {
      where.push('(o.id LIKE ? OR u.phone LIKE ? OR u.email LIKE ? OR up.nickname LIKE ? OR p.name LIKE ?)');
      args.push(...Array(5).fill('%' + q + '%'));
    }
    if (status) {
      if (!['pending', 'paid', 'rejected', 'cancelled'].includes(status))
        throw new ApiError(400, '订单状态错误');
      where.push('o.status=?');
      args.push(status);
    }
  } else if (resource === 'users') {
    select = `SELECT u.id,u.phone,u.email,u.status,u.permission_type_name,u.created_at,p.created_at AS joined_at,p.trial_claimed,COALESCE(NULLIF(up.nickname,''),CONCAT('用户',RIGHT(u.phone,4))) AS nickname,COALESCE(w.balance,100) AS points_balance,(SELECT COUNT(*) FROM vpn_subscriptions s WHERE s.user_id=u.id AND s.status='active' AND s.expires_at>UTC_TIMESTAMP(3)) AS active_subscriptions`;
    from =
      ' FROM vpn_user_profiles p JOIN users u ON u.id=p.user_id LEFT JOIN yxshop_user_profiles up ON up.user_id=u.id LEFT JOIN points_wallets w ON w.user_id=u.id';
    order = 'p.created_at DESC,u.id DESC';
    if (q) {
      where.push('(u.phone LIKE ? OR u.email LIKE ? OR up.nickname LIKE ?)');
      args.push(...Array(3).fill('%' + q + '%'));
    }
  } else if (resource === 'subscriptions') {
    select =
      'SELECT s.id,s.user_id,s.status,s.base_bytes,s.inherited_bytes,s.used_bytes,s.starts_at,s.expires_at,p.name AS plan_name,u.phone,u.email';
    from = ' FROM vpn_subscriptions s JOIN users u ON u.id=s.user_id JOIN vpn_plans p ON p.id=s.plan_id';
    order = 's.id DESC';
    if (q) {
      where.push('(u.phone LIKE ? OR u.email LIKE ? OR p.name LIKE ?)');
      args.push(...Array(3).fill('%' + q + '%'));
    }
    if (status) {
      if (!['active', 'queued', 'expired', 'exhausted'].includes(status))
        throw new ApiError(400, '订阅状态错误');
      where.push('s.status=?');
      args.push(status);
    }
    if (userId) {
      where.push('s.user_id=?');
      args.push(userId);
    }
  } else if (resource === 'nodes') {
    select = 'SELECT id,name,country,server,port,protocol,enabled,sort_order';
    from = ' FROM vpn_nodes';
    order = 'sort_order,id';
    if (q) {
      where.push('(name LIKE ? OR country LIKE ? OR server LIKE ?)');
      args.push(...Array(3).fill('%' + q + '%'));
    }
  } else {
    select = 'SELECT a.id,a.action,a.target_type,a.target_id,a.description,a.created_at,u.phone,up.nickname';
    from =
      ' FROM vpn_audit a LEFT JOIN users u ON u.id=a.actor_id LEFT JOIN yxshop_user_profiles up ON up.user_id=u.id';
    order = 'a.id DESC';
    if (q) {
      where.push('(a.action LIKE ? OR a.target_id LIKE ? OR u.phone LIKE ? OR up.nickname LIKE ?)');
      args.push(...Array(4).fill('%' + q + '%'));
    }
  }
  const filter = where.length ? ' WHERE ' + where.join(' AND ') : '';
  const [counts] = await rows<{ total: number }>('SELECT COUNT(*) AS total' + from + filter, args);
  const total = Number(counts.total),
    actualPage = Math.min(page, Math.max(1, Math.ceil(total / pageSize))),
    offset = (actualPage - 1) * pageSize;
  const items = await rows(
    select + from + filter + ' ORDER BY ' + order + ` LIMIT ${pageSize} OFFSET ${offset}`,
    args,
  );
  return { items, total, page: actualPage, pageSize };
}
