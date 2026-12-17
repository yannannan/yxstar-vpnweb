import { rows, execute, transaction } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { respondError } from '@/lib/http';
import { parseVpnPlan, VpnPlanError, type ManagedVpnPlan, type VpnPlan } from '@/lib/vpn-plans';

const headers = { 'Cache-Control': 'private, no-store' };
const columns = 'id,slug,name,price_cents,points_price,duration_days,traffic_bytes,device_limit,can_carry,active,description,sort_order,original_price_cents,is_recommended';
const history = "EXISTS(SELECT 1 FROM vpn_orders o WHERE o.plan_id=vpn_plans.id) OR EXISTS(SELECT 1 FROM vpn_subscriptions s WHERE s.plan_id=vpn_plans.id)";

function failure(error: unknown) {
  if (error instanceof VpnPlanError) return Response.json({ message: error.message }, { status: error.status, headers });
  const code = (error as { code?: string })?.code;
  if (code === 'ER_DUP_ENTRY') return Response.json({ message: '套餐英文标识已存在，请使用其他标识' }, { status: 409, headers });
  if (code === 'ER_ROW_IS_REFERENCED_2' || code === 'ER_ROW_IS_REFERENCED') {
    return Response.json({ message: '该套餐仍有关联记录，无法删除。可下架停止销售。' }, { status: 409, headers });
  }
  if (code === 'ER_NO_SUCH_TABLE' || code === 'ER_BAD_FIELD_ERROR' || /no such (?:table|column)/i.test(error instanceof Error ? error.message : '')) {
    return Response.json({ message: '套餐数据表未就绪，请按 README 核对套餐展示和现金收款的已有 SQL。', code: 'VPN_PLAN_SCHEMA_REQUIRED' }, { status: 503, headers });
  }
  console.error('VPN套餐管理失败', code || 'UNKNOWN');
  return Response.json({ message: 'VPN套餐暂时无法保存或读取，请稍后重试' }, { status: 503, headers });
}

export async function GET(request: Request) {
  try { await requireAdmin(request); } catch (error) { return respondError(error); }
  try {
    const plans = await rows<ManagedVpnPlan>(
      `SELECT ${columns},(${history}) AS has_history,
        (SELECT COUNT(*) FROM vpn_plan_payment_qrs q
          WHERE q.plan_id=vpn_plans.id AND q.amount_cents=vpn_plans.price_cents AND q.enabled=1 AND q.image_url<>'') AS payment_methods
       FROM vpn_plans WHERE is_trial=0 ORDER BY sort_order,id`,
    );
    return Response.json({ plans }, { headers });
  } catch (error) { return failure(error); }
}

function readOrder(value: unknown): number[] {
  if (!Array.isArray(value) || value.length < 2 || value.length > 500 ||
      value.some(id => typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1) ||
      new Set(value).size !== value.length) {
    throw new VpnPlanError('套餐排序名单无效，请重新加载');
  }
  return value;
}

export async function POST(request: Request) {
  let admin;
  try { admin = await requireAdmin(request); } catch (error) { return respondError(error); }
  try {
    const target = new URL(request.url), origin = request.headers.get('origin');
    let sameOrigin = origin === target.origin;
    if (origin && !sameOrigin) {
      try {
        const source = new URL(origin);
        sameOrigin = target.protocol === 'http:' && source.protocol === 'https:' && source.host === target.host &&
          request.headers.get('x-forwarded-proto')?.split(',')[0].trim() === 'https';
      } catch { sameOrigin = false; }
    }
    if (!origin || !sameOrigin || request.headers.get('sec-fetch-site') === 'cross-site') {
      throw new VpnPlanError('请从本站管理端提交操作', 403);
    }
    let body: Record<string, unknown>;
    try { body = await request.json(); } catch { throw new VpnPlanError('请求格式不正确'); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new VpnPlanError('请求格式不正确');
    const action = body.action;
    if (action !== 'save' && action !== 'status' && action !== 'delete' && action !== 'reorder') {
      throw new VpnPlanError('未知套餐操作');
    }
    const draft = action === 'save' ? parseVpnPlan(body) : null;
    const ordering = action === 'reorder' ? { before: readOrder(body.before), after: readOrder(body.after) } : null;
    const id = ordering ? 0 : draft ? draft.id : body.id;
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < (draft || ordering ? 0 : 1) ||
        (action === 'status' && typeof body.active !== 'boolean')) {
      throw new VpnPlanError('套餐编号或状态不正确');
    }

    const result = await transaction(async conn => {
      const [actor] = await rows<{ id: number }>(
        "SELECT id FROM users WHERE id=? AND status='active' AND permission_type='10002' FOR UPDATE",
        [admin.id], conn,
      );
      if (!actor) throw new VpnPlanError('管理身份已变化，请重新登录', 403);
      const audit = (targetId: number | string) => execute(
        'INSERT INTO vpn_audit(actor_id,action,target_type,target_id) VALUES(?,?,?,?)',
        [actor.id, 'vpn.plan.' + action, 'plan', String(targetId)], conn,
      );

      if (ordering) {
        const current = await rows<{ id: number; sort_order: number }>(
          'SELECT id,sort_order FROM vpn_plans WHERE is_trial=0 ORDER BY sort_order,id FOR UPDATE', [], conn,
        );
        const currentIds = current.map(plan => Number(plan.id));
        if (currentIds.length !== ordering.before.length || currentIds.some((planId, index) => planId !== ordering.before[index])) {
          throw new VpnPlanError('套餐列表已变化，请关闭窗口、刷新套餐后再调整顺序', 409);
        }
        const knownIds = new Set(currentIds);
        if (ordering.after.length !== currentIds.length || ordering.after.some(planId => !knownIds.has(planId))) {
          throw new VpnPlanError('排序必须包含全部正式套餐，每个套餐只能出现一次');
        }
        const oldSort = new Map(current.map(plan => [Number(plan.id), Number(plan.sort_order)]));
        for (const [index, planId] of ordering.after.entries()) {
          const sort = (index + 1) * 10;
          if (oldSort.get(planId) !== sort) {
            await execute('UPDATE vpn_plans SET sort_order=? WHERE id=? AND is_trial=0', [sort, planId], conn);
          }
        }
        await audit('catalog');
        return { ok: true, message: '展示顺序已保存' };
      }

      let plan: VpnPlan | undefined;
      if (id) {
        [plan] = await rows<VpnPlan>(`SELECT ${columns} FROM vpn_plans WHERE id=? AND is_trial=0 FOR UPDATE`, [id], conn);
        if (!plan) throw new VpnPlanError('正式套餐不存在，试用套餐请使用原试用开关管理', 404);
      }
      if (action === 'delete') {
        const [orders] = await rows<{ id: string }>('SELECT id FROM vpn_orders WHERE plan_id=? LIMIT 1 FOR UPDATE', [id], conn);
        const [subscriptions] = await rows<{ id: number }>('SELECT id FROM vpn_subscriptions WHERE plan_id=? LIMIT 1 FOR UPDATE', [id], conn);
        if (orders || subscriptions) throw new VpnPlanError('该套餐已有订单或订阅，无法删除。可下架停止销售。', 409);
        await execute('DELETE FROM vpn_plan_payment_qrs WHERE plan_id=?', [id], conn);
        await execute('DELETE FROM vpn_plans WHERE id=? AND is_trial=0', [id], conn);
        await audit(id);
        return { ok: true, id, message: '套餐已删除' };
      }

      let savedId = id;
      if (action === 'status') {
        await execute('UPDATE vpn_plans SET active=? WHERE id=? AND is_trial=0', [Number(body.active), id], conn);
      } else if (draft) {
        if (plan && (Number(plan.duration_days) !== draft.days || Number(plan.traffic_bytes) !== draft.bytes || Number(plan.can_carry) !== draft.carry)) {
          const [pending] = await rows<{ total: number }>("SELECT COUNT(*) AS total FROM vpn_orders WHERE plan_id=? AND status='pending'", [id], conn);
          if (Number(pending?.total) > 0) throw new VpnPlanError('该套餐有待核验订单，不能变更天数、流量和继承规则。请先处理待核验订单，或新建套餐后下架旧套餐。', 409);
        }
        const values = [draft.name, draft.price, draft.points, draft.days, draft.bytes, draft.devices, draft.carry, draft.active, draft.description, draft.sort, draft.original, draft.recommended];
        if (plan) {
          await execute('UPDATE vpn_plans SET name=?,price_cents=?,points_price=?,duration_days=?,traffic_bytes=?,device_limit=?,can_carry=?,active=?,description=?,sort_order=?,original_price_cents=?,is_recommended=? WHERE id=? AND is_trial=0', [...values, id], conn);
        } else {
          const inserted = await execute('INSERT INTO vpn_plans(name,price_cents,points_price,duration_days,traffic_bytes,device_limit,can_carry,active,description,sort_order,original_price_cents,is_recommended,slug,is_trial) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,0)', [...values, draft.slug], conn) as { insertId: number };
          savedId = Number(inserted.insertId);
        }
      }
      await audit(savedId);
      return { ok: true, id: savedId, message: 'VPN订阅套餐已保存，前台按当前配置展示' };
    });
    return Response.json(result, { headers });
  } catch (error) { return failure(error); }
}
