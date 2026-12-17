'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useAccount, refreshAccount } from '@/lib/account-client';
import { AccountControl } from './account-control';
import { LoginLink } from './auth-modal';
import { VpnPlanManagement } from './admin-vpn-plan-management';
import { AdminDownloads } from './admin-downloads';
import { VpnCashPaymentEditor } from './vpn-cash-payment-editor';
import type { VpnPlan } from '@/lib/vpn-plans';
import {
  ConsoleDialog,
  ConsoleEmpty,
  ConsoleIcon,
  ConsoleNotice,
  StatusPill,
  consoleRequest,
  money,
  dateTime,
  volume,
  stateLabels,
  type AdminRow,
} from './console-ui';
import './admin-console.css';

const menus = [
  {
    id: 'overview',
    label: '运营工作台',
    group: '总览',
    description: '掌握订阅运营情况，及时处理待核验订单。',
  },
  {
    id: 'orders',
    label: '订单管理',
    group: '业务管理',
    description: '查询订购记录，核验实际收款并开通权益。',
  },
  { id: 'plans', label: '订阅套餐', group: '', description: '管理套餐价格、使用权益、推荐和上架状态。' },
  { id: 'payments', label: '收款配置', group: '', description: '为每个套餐金额配置微信和支付宝收款码。' },
  { id: 'users', label: '用户管理', group: '', description: '查看已使用 VPN 的共享账户及积分、订阅情况。' },
  {
    id: 'subscriptions',
    label: '订阅权益',
    group: '',
    description: '查询用户套餐的生效顺序、使用流量和有效期。',
  },
  {
    id: 'nodes',
    label: '线路节点',
    group: '运营配置',
    description: '维护授权节点的连接信息、排序与启停状态。',
  },
  { id: 'trial', label: '免费试用', group: '', description: '查看7天试用规则，控制新用户领取入口。' },
  {
    id: 'downloads',
    label: '客户端下载',
    group: '',
    description: '管理各系统教程里的安装包地址及显示状态。',
  },
  { id: 'audit', label: '操作日志', group: '安全与记录', description: '查询管理操作及订单核验记录。' },
] as const;
type Section = (typeof menus)[number]['id'];
type Route = { section: Section; q: string; status: string; page: number; userId: string };
type Go = (section: Section, options?: Partial<Route>) => void;
type Listing = { items: AdminRow[]; total: number; page: number; pageSize: number };
type OverviewData = {
  summary: Record<string, number>;
  recent: AdminRow[];
  trend: { day: string; amount: number; count: number }[];
  today: string;
  trial: {
    serviceEnabled: boolean;
    plan: { active: number; duration_days: number; traffic_bytes: number } | null;
  };
};
const initialRoute: Route = { section: 'overview', q: '', status: '', page: 1, userId: '' };
function readRoute(): Route {
  const url = new URL(window.location.href),
    value = url.searchParams.get('section') || (url.hash === '#client-downloads' ? 'downloads' : 'overview');
  return {
    section: menus.some((m) => m.id === value) ? (value as Section) : 'overview',
    q: url.searchParams.get('q') || '',
    status: url.searchParams.get('status') || '',
    page: Math.max(1, Number(url.searchParams.get('page')) || 1),
    userId: url.searchParams.get('userId') || '',
  };
}

export function AdminConsole() {
  const { account, loading, error } = useAccount(),
    [route, setRoute] = useState<Route>(initialRoute),
    [mobile, setMobile] = useState(false),
    [revision, setRevision] = useState(0);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const sync = () => setRoute(readRoute());
    const timer = window.setTimeout(sync, 0);
    window.addEventListener('popstate', sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('popstate', sync);
    };
  }, []);
  useEffect(() => {
    if (!mobile) return;
    const old = document.body.style.overflow,
      escape = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          setMobile(false);
          menuButton.current?.focus();
        }
      };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', escape);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener('keydown', escape);
    };
  }, [mobile]);
  const go: Go = (section, options = {}) => {
    const next = { ...initialRoute, section, ...options },
      query = new URLSearchParams({ section });
    if (next.q) query.set('q', next.q);
    if (next.status) query.set('status', next.status);
    if (next.page > 1) query.set('page', String(next.page));
    if (next.userId) query.set('userId', next.userId);
    window.history.pushState(null, '', '/admin?' + query);
    setRoute(next);
    setMobile(false);
  };
  const refresh = () => setRevision((value) => value + 1),
    menu = menus.find((m) => m.id === route.section)!;
  if (!account && loading)
    return (
      <main className="console-gate">
        <div className="console-gate-card">
          <span className="brand-icon">✦</span>
          <h1>正在进入运营后台</h1>
          <p role="status">正在读取账户和管理权限…</p>
        </div>
      </main>
    );
  if (!account && error)
    return (
      <main className="console-gate">
        <div className="console-gate-card">
          <h1>账户暂时无法读取</h1>
          <p>{error}</p>
          <button className="console-button primary" onClick={() => void refreshAccount()}>
            重新加载
          </button>
        </div>
      </main>
    );
  if (!account?.authenticated || !account.user)
    return (
      <main className="console-gate">
        <div className="console-gate-card">
          <span className="brand-icon">✦</span>
          <h1>登录运营后台</h1>
          <p>使用具有管理权限的共享账户登录。</p>
          <LoginLink className="btn btn-primary">登录 / 注册</LoginLink>
          <Link href="/">返回 VPN 首页</Link>
        </div>
      </main>
    );
  if (account.user.role !== 'admin')
    return (
      <main className="console-gate">
        <div className="console-gate-card">
          <ConsoleIcon name="users" size={38} />
          <h1>当前账户没有管理权限</h1>
          <p>{account.user.nickname}，你可以前往个人中心管理自己的订阅。</p>
          <Link className="btn btn-primary" href="/dashboard">
            前往个人中心
          </Link>
          <Link href="/">返回首页</Link>
        </div>
      </main>
    );
  return (
    <div className={'vpn-console' + (mobile ? ' menu-open' : '')}>
      {mobile && (
        <button className="console-menu-shade" aria-label="关闭管理菜单" onClick={() => setMobile(false)} />
      )}
      <aside className="console-sidebar" aria-label="后台导航">
        <Link className="console-brand" href="/">
          <span className="brand-icon">✦</span>
          <span>
            畅游 VPN<small>运营管理中心</small>
          </span>
        </Link>
        <nav aria-label="管理菜单">
          {menus.map((item) => (
            <div key={item.id}>
              {item.group && <p className="console-nav-group">{item.group}</p>}
              <button
                className={route.section === item.id ? 'active' : ''}
                aria-current={route.section === item.id ? 'page' : undefined}
                onClick={() => go(item.id)}
              >
                <ConsoleIcon name={item.id} />
                <span>{item.label}</span>
                {route.section === item.id && <i />}
              </button>
            </div>
          ))}
        </nav>
        <div className="console-sidebar-foot">
          <span className="console-live-dot" />
          <div>
            独立运营后台<small>共享账户 · VPN 独立业务</small>
          </div>
          <Link href="/" aria-label="访问VPN网站">
            ↗
          </Link>
        </div>
      </aside>
      <div className="console-workspace">
        <header className="console-topbar">
          <div className="console-breadcrumb">
            <button
              ref={menuButton}
              className="console-icon-button console-mobile-menu"
              aria-label="展开管理菜单"
              aria-expanded={mobile}
              onClick={() => setMobile(!mobile)}
            >
              <ConsoleIcon name="menu" />
            </button>
            <span>管理中心</span>
            <i>/</i>
            <strong>{menu.label}</strong>
          </div>
          <div className="console-top-actions">
            <Link href="/" target="_blank" rel="noreferrer" className="console-site-link">
              访问网站 ↗
            </Link>
            <AccountControl compact />
          </div>
        </header>
        <main className="console-content">
          <div className="console-page-heading">
            <div>
              <h1>{menu.label}</h1>
              <p>{menu.description}</p>
            </div>
            <button className="console-button" onClick={refresh}>
              <ConsoleIcon name="refresh" size={16} />
              刷新数据
            </button>
          </div>
          {route.section === 'overview' && <Overview revision={revision} go={go} />}
          {['orders', 'users', 'subscriptions', 'nodes', 'audit'].includes(route.section) && (
            <ResourceTable key={route.section} route={route} go={go} revision={revision} refresh={refresh} />
          )}
          {route.section === 'plans' && (
            <div className="console-module" key={'plans' + revision}>
              <VpnPlanManagement />
            </div>
          )}
          {route.section === 'payments' && <Payments revision={revision} />}
          {route.section === 'trial' && <Trial revision={revision} refresh={refresh} />}
          {route.section === 'downloads' && (
            <div className="console-module" key={'downloads' + revision}>
              <AdminDownloads />
            </div>
          )}
          <footer className="console-footer">
            <span>畅游 VPN · 运营管理中心</span>
            <span>仅授权管理员可访问</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

function useOverview(revision: number) {
  const [data, setData] = useState<OverviewData | null>(null),
    [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    consoleRequest<OverviewData>('/api/admin/console?resource=overview', undefined, controller.signal)
      .then((result) => {
        setData(result);
        setError('');
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [revision]);
  return { data, error };
}
function Overview({ revision, go }: { revision: number; go: Go }) {
  const { data, error } = useOverview(revision);
  if (error) return <ConsoleNotice error={error} />;
  if (!data)
    return (
      <div className="console-loading" role="status">
        正在加载运营数据…
      </div>
    );
  const values = [
    {
      key: 'revenue',
      title: '累计核验收款',
      value: money(data.summary.revenue),
      detail: `${data.summary.paid} 笔已核验订单`,
      icon: 'payments',
      color: 'blue',
    },
    {
      key: 'pending',
      title: '待核验订单',
      value: data.summary.pending,
      detail: '核实到账后开通权益',
      icon: 'orders',
      color: 'amber',
    },
    {
      key: 'active',
      title: '活跃订阅',
      value: data.summary.active,
      detail: '有有效期及可用流量',
      icon: 'subscriptions',
      color: 'green',
    },
    {
      key: 'users',
      title: 'VPN 用户',
      value: data.summary.users,
      detail: '已建立 VPN 账户资料',
      icon: 'users',
      color: 'purple',
    },
  ];
  const days = Array.from({ length: 7 }, (_, index) => {
      const day = new Date(new Date(data.today + 'T12:00:00Z').getTime() - (6 - index) * 86400000)
          .toISOString()
          .slice(0, 10),
        item = data.trend.find((t) => String(t.day).slice(0, 10) === day);
      return { day, amount: Number(item?.amount || 0) };
    }),
    max = Math.max(1, ...days.map((d) => d.amount));
  return (
    <>
      <section className="console-welcome">
        <div>
          <h2>{Number(data.summary.pending) ? `${data.summary.pending} 笔订单待核验` : '当前没有待核验订单'}</h2>
          <p>核对实际到账金额和交易凭据后，可为用户开通订阅。</p>
          <button className="console-button primary" onClick={() => go('orders', { status: 'pending' })}>
            处理待核验订单
            <ConsoleIcon name="arrow" size={16} />
          </button>
        </div>
        <div className="console-welcome-visual" aria-hidden="true">
          <i />
          <b>
            <ConsoleIcon name="nodes" size={42} />
          </b>
        </div>
      </section>
      <section className="console-metrics">
        {values.map((item) => (
          <article className={'console-metric ' + item.color} key={item.key}>
            <div>
              <span>{item.title}</span>
              <i>
                <ConsoleIcon name={item.icon} />
              </i>
            </div>
            <strong>{item.value}</strong>
            <small>{item.detail}</small>
          </article>
        ))}
      </section>
      <div className="console-overview-grid">
        <section className="console-panel">
          <div className="console-panel-heading">
            <div>
              <h2>近7日核验收款</h2>
              <p>按北京时间统计已核验订单金额</p>
            </div>
            <span className="console-muted">单位：元</span>
          </div>
          <div
            className="console-chart"
            role="img"
            aria-label={days.map((day) => day.day + ' ' + money(day.amount)).join('；')}
          >
            {days.map((day) => (
              <div key={day.day} className="console-chart-column">
                <span>{money(day.amount)}</span>
                <div>
                  <i style={{ height: `${(day.amount / max) * 100}%` }} />
                </div>
                <small>{day.day.slice(5).replace('-', '/')}</small>
              </div>
            ))}
          </div>
        </section>
        <section className="console-panel console-quick">
          <div className="console-panel-heading">
            <div>
              <h2>运营事项</h2>
              <p>常用操作与服务状态</p>
            </div>
          </div>
          <button onClick={() => go('nodes')}>
            <i className="green">
              <ConsoleIcon name="nodes" />
            </i>
            <span>
              <b>已启用线路</b>
              <small>{data.summary.nodes} 个节点已启用</small>
            </span>
            <span>→</span>
          </button>
          <button onClick={() => go('trial')}>
            <i className="blue">
              <ConsoleIcon name="trial" />
            </i>
            <span>
              <b>7天免费试用</b>
              <small>
                {data.trial.serviceEnabled && data.trial.plan?.active ? '领取入口开放中' : '当前未开放领取'}
              </small>
            </span>
            <span>→</span>
          </button>
          <button onClick={() => go('downloads')}>
            <i className="purple">
              <ConsoleIcon name="downloads" />
            </i>
            <span>
              <b>客户端与教程</b>
              <small>维护软件安装包下载地址</small>
            </span>
            <span>→</span>
          </button>
        </section>
      </div>
      <section className="console-panel">
        <div className="console-panel-heading">
          <div>
            <h2>最近订单</h2>
            <p>最新5笔订阅记录</p>
          </div>
          <button className="console-text-button" onClick={() => go('orders')}>
            查看全部 →
          </button>
        </div>
        {data.recent.length ? (
          <div className="console-table-scroll">
            <table className="console-table">
              <thead>
                <tr>
                  <th>用户</th>
                  <th>订阅套餐</th>
                  <th>订单金额</th>
                  <th>状态</th>
                  <th>创建时间</th>
                </tr>
              </thead>
              <tbody>
                {data.recent.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <b>{row.nickname}</b>
                      <small>{row.phone}</small>
                    </td>
                    <td>{row.plan_name}</td>
                    <td className="console-money">{money(row.amount_cents)}</td>
                    <td>
                      <StatusPill status={row.status} />
                    </td>
                    <td>{dateTime(row.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <ConsoleEmpty text="还没有订阅订单" hint="用户提交订单后，会显示在这里。" />
        )}
      </section>
    </>
  );
}

function ResourceTable({
  route,
  go,
  revision,
  refresh,
}: {
  route: Route;
  go: Go;
  revision: number;
  refresh: () => void;
}) {
  const [data, setData] = useState<Listing | null>(null),
    [search, setSearch] = useState(route.q),
    [error, setError] = useState(''),
    [message, setMessage] = useState('');
  const [review, setReview] = useState<{ kind: 'approve' | 'reject'; row: AdminRow } | null>(null),
    [reference, setReference] = useState(''),
    [busy, setBusy] = useState(false),
    [editing, setEditing] = useState<AdminRow | null>(null),
    [toggling, setToggling] = useState<AdminRow | null>(null);
  const section = route.section;
  useEffect(() => {
    const controller = new AbortController(),
      params = new URLSearchParams({
        resource: section,
        page: String(route.page),
        q: route.q,
        status: route.status,
        userId: route.userId,
      });
    const timer = window.setTimeout(() => {
      setData(null);
      setError('');
      setSearch(route.q);
    }, 0);
    consoleRequest<Listing>('/api/admin/console?' + params, undefined, controller.signal)
      .then((result) => {
        window.clearTimeout(timer);
        setData(result);
        setError('');
        setSearch(route.q);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [section, route.page, route.q, route.status, route.userId, revision]);
  async function verify() {
    if (!review || busy) return;
    if (review.kind === 'approve' && !reference.trim()) {
      setError('请填写实际收款核验凭据');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await consoleRequest('/api/admin', {
        action: review.kind === 'approve' ? 'approve-order' : 'reject-order',
        orderId: review.row.id,
        reference: reference.trim(),
      });
      setMessage(review.kind === 'approve' ? '订单已核验，订阅权益已开通或进入生效队列。' : '订单已拒绝。');
      setReview(null);
      refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function toggleNode() {
    if (!toggling) return;
    setBusy(true);
    setError('');
    try {
      await consoleRequest('/api/admin/nodes', {
        action: 'status',
        id: Number(toggling.id),
        enabled: !Number(toggling.enabled),
      });
      setToggling(null);
      setMessage('节点状态已更新');
      refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const headings: Record<string, string[]> = {
    orders: ['用户 / 订单号', '订阅套餐', '金额', '订单状态', '创建时间', '核验操作'],
    users: ['共享账户', '联系邮箱', '共享积分', '有效订阅', '加入时间', '操作'],
    subscriptions: ['用户', '订阅套餐', '状态', '流量使用', '生效时间', '到期时间'],
    nodes: ['节点名称', '国家 / 地区', '连接地址', '协议', '状态', '排序', '操作'],
    audit: ['操作人', '操作类型', '对象', '说明', '时间'],
  };
  const options =
    section === 'orders'
      ? ['pending', 'paid', 'rejected', 'cancelled']
      : section === 'subscriptions'
        ? ['active', 'queued', 'expired', 'exhausted']
        : [];
  const itemCell = (row: AdminRow) =>
    section === 'orders' ? (
      <>
        <td>
          <b>{row.nickname}</b>
          <small>{row.phone}</small>
          <code className="console-order-id" title={String(row.id)}>
            {row.id}
          </code>
        </td>
        <td>{row.plan_name}</td>
        <td className="console-money">{money(row.amount_cents)}</td>
        <td>
          <StatusPill status={row.status} />
        </td>
        <td>{dateTime(row.created_at)}</td>
        <td>
          {row.status === 'pending' ? (
            <div className="console-row-actions">
              <button
                onClick={() => {
                  setError('');
                  setReference('');
                  setReview({ kind: 'approve', row });
                }}
              >
                核验开通
              </button>
              <button
                className="danger"
                onClick={() => {
                  setError('');
                  setReview({ kind: 'reject', row });
                }}
              >
                拒绝
              </button>
            </div>
          ) : (
            <span className="console-muted">{row.receipt_reference || '—'}</span>
          )}
        </td>
      </>
    ) : section === 'users' ? (
      <>
        <td>
          <b>{row.nickname}</b>
          <small>{row.phone}</small>
          <small>
            {row.permission_type_name} · {row.status === 'active' ? '正常' : '已停用'}
          </small>
        </td>
        <td>{row.email}</td>
        <td className="console-number">{Number(row.points_balance).toLocaleString('zh-CN')}</td>
        <td>{row.active_subscriptions}</td>
        <td>{dateTime(row.joined_at)}</td>
        <td>
          <button
            className="console-text-button"
            onClick={() => go('subscriptions', { userId: String(row.id) })}
          >
            查看权益 →
          </button>
        </td>
      </>
    ) : section === 'subscriptions' ? (
      <>
        <td>
          <b>{row.phone}</b>
          <small>{row.email}</small>
        </td>
        <td>
          {row.plan_name}
          <small>权益编号 #{row.id}</small>
        </td>
        <td>
          <StatusPill status={row.status} />
        </td>
        <td>
          <b>
            {volume(row.used_bytes)} / {volume(Number(row.base_bytes) + Number(row.inherited_bytes))}
          </b>
          <div className="console-usage-bar">
            <i
              style={{
                width:
                  Math.min(
                    100,
                    (Number(row.used_bytes) /
                      Math.max(1, Number(row.base_bytes) + Number(row.inherited_bytes))) *
                      100,
                  ) + '%',
              }}
            />
          </div>
        </td>
        <td>{dateTime(row.starts_at)}</td>
        <td>{dateTime(row.expires_at)}</td>
      </>
    ) : section === 'nodes' ? (
      <>
        <td>
          <b>{row.name}</b>
        </td>
        <td>{row.country}</td>
        <td>
          <code>
            {row.server}:{row.port}
          </code>
        </td>
        <td>{String(row.protocol).toUpperCase()}</td>
        <td>
          <span className={'console-status ' + (Number(row.enabled) ? 'status-paid' : 'status-disabled')}>
            {Number(row.enabled) ? '已启用' : '已停用'}
          </span>
        </td>
        <td>{row.sort_order}</td>
        <td>
          <div className="console-row-actions">
            <button onClick={() => setEditing(row)}>编辑</button>
            <button onClick={() => setToggling(row)}>{Number(row.enabled) ? '停用' : '启用'}</button>
          </div>
        </td>
      </>
    ) : (
      <>
        <td>
          <b>{row.nickname || row.phone || '系统'}</b>
          <small>{row.phone}</small>
        </td>
        <td>
          <code>{row.action}</code>
        </td>
        <td>
          {row.target_type}
          <small>{row.target_id}</small>
        </td>
        <td>{row.description || '—'}</td>
        <td>{dateTime(row.created_at)}</td>
      </>
    );
  return (
    <>
      <ConsoleNotice error={error} message={message} />
      <section className="console-panel">
        <div className="console-list-toolbar">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              go(section, { ...route, q: search, page: 1 });
            }}
          >
            <ConsoleIcon name="search" size={17} />
            <input
              aria-label="搜索管理记录"
              placeholder={
                section === 'nodes'
                  ? '搜索节点名称、国家或地址'
                  : section === 'audit'
                    ? '搜索操作、对象或操作人'
                    : '搜索手机号、邮箱或名称'
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="console-button" type="submit">
              搜索
            </button>
          </form>
          <div>
            {options.length > 0 && (
              <select
                aria-label="筛选状态"
                value={route.status}
                onChange={(e) => go(section, { ...route, status: e.target.value, page: 1 })}
              >
                <option value="">全部状态</option>
                {options.map((s) => (
                  <option key={s} value={s}>
                    {stateLabels[s]}
                  </option>
                ))}
              </select>
            )}
            {section === 'nodes' && (
              <button
                className="console-button primary"
                onClick={() =>
                  setEditing({
                    id: 0,
                    name: '',
                    country: '',
                    server: '',
                    port: 1080,
                    protocol: 'socks5',
                    sort_order: 0,
                  })
                }
              >
                ＋ 新增节点
              </button>
            )}
          </div>
        </div>
        {route.userId && (
          <div className="console-filter-note">
            正在查看用户 #{route.userId} 的订阅 <button onClick={() => go(section)}>清除筛选 ×</button>
          </div>
        )}
        {!data ? (
          <div className="console-loading" role="status">
            {error ? '数据加载失败，可点击刷新重试。' : '正在读取记录…'}
          </div>
        ) : data.items.length ? (
          <div className="console-table-scroll">
            <table className="console-table">
              <thead>
                <tr>
                  {headings[section].map((label) => (
                    <th key={label}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => (
                  <tr key={row.id}>{itemCell(row)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <ConsoleEmpty
            text={route.q || route.status || route.userId ? '没有找到匹配的记录' : '暂无记录'}
            hint={
              section === 'nodes'
                ? '先添加你运营的授权节点，保存后再启用。'
                : '有新的业务记录后，将显示在这里。'
            }
          />
        )}
        {data && (
          <div className="console-pagination">
            <span>
              共 {data.total} 条 · 每页 {data.pageSize} 条
            </span>
            <div>
              <button
                disabled={data.page <= 1}
                onClick={() => go(section, { ...route, page: data.page - 1 })}
              >
                上一页
              </button>
              <span>
                {data.page} / {Math.max(1, Math.ceil(data.total / data.pageSize))}
              </span>
              <button
                disabled={data.page * data.pageSize >= data.total}
                onClick={() => go(section, { ...route, page: data.page + 1 })}
              >
                下一页
              </button>
            </div>
          </div>
        )}
      </section>
      {review && (
        <ConsoleDialog
          title={review.kind === 'approve' ? '核验收款并开通订阅' : '拒绝这笔订单'}
          subtitle="请确认订单与实际收款情况一致。"
          busy={busy}
          onClose={() => setReview(null)}
        >
          <div className="console-dialog-body">
            <dl className="console-review">
              <div>
                <dt>购买用户</dt>
                <dd>
                  {review.row.nickname} · {review.row.phone}
                </dd>
              </div>
              <div>
                <dt>订阅套餐</dt>
                <dd>{review.row.plan_name}</dd>
              </div>
              <div>
                <dt>订单金额</dt>
                <dd>{money(review.row.amount_cents)}</dd>
              </div>
              <div>
                <dt>订单编号</dt>
                <dd>
                  <code>{review.row.id}</code>
                </dd>
              </div>
            </dl>
            {review.kind === 'approve' ? (
              <label className="console-field">
                实际收款核验凭据
                <input
                  autoFocus
                  maxLength={100}
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="填写交易编号或收款核验记录"
                  disabled={busy}
                />
                <small>确认已实际到账后再开通，点击按钮不会自动扣款。</small>
              </label>
            ) : (
              <p>拒绝后不会开通该订单的订阅权益，请核对后操作。</p>
            )}
            <ConsoleNotice error={error} />
          </div>
          <div className="console-dialog-footer">
            <button className="console-button" disabled={busy} onClick={() => setReview(null)}>
              取消
            </button>
            <button
              className={'console-button ' + (review.kind === 'reject' ? 'danger' : 'primary')}
              disabled={busy || (review.kind === 'approve' && !reference.trim())}
              onClick={() => void verify()}
            >
              {busy ? '处理中…' : review.kind === 'approve' ? '确认到账并开通' : '确认拒绝订单'}
            </button>
          </div>
        </ConsoleDialog>
      )}
      {editing && (
        <NodeEditor
          key={editing.id}
          row={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setMessage('节点信息已保存');
            refresh();
          }}
        />
      )}
      {toggling && (
        <ConsoleDialog
          title={Number(toggling.enabled) ? '停用节点' : '启用节点'}
          busy={busy}
          onClose={() => setToggling(null)}
        >
          <div className="console-dialog-body">
            <p>
              确认{Number(toggling.enabled) ? '停用' : '启用'}「{toggling.name}」？
              {Number(toggling.enabled)
                ? '客户端更新订阅后将不再获取该节点。'
                : '请先确认这是你有权运营且已测试可用的节点。'}
            </p>
            <ConsoleNotice error={error} />
          </div>
          <div className="console-dialog-footer">
            <button className="console-button" disabled={busy} onClick={() => setToggling(null)}>
              取消
            </button>
            <button className="console-button primary" disabled={busy} onClick={() => void toggleNode()}>
              {busy ? '处理中…' : '确认操作'}
            </button>
          </div>
        </ConsoleDialog>
      )}
    </>
  );
}

function NodeEditor({ row, onClose, onSaved }: { row: AdminRow; onClose: () => void; onSaved: () => void }) {
  const [draft, setDraft] = useState({
      name: String(row.name || ''),
      country: String(row.country || ''),
      server: String(row.server || ''),
      port: String(row.port || 1080),
      protocol: String(row.protocol || 'socks5'),
      sortOrder: String(row.sort_order || 0),
    }),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await consoleRequest('/api/admin/nodes', {
        action: 'save',
        ...(Number(row.id) ? { id: Number(row.id) } : {}),
        ...draft,
        port: Number(draft.port),
        sortOrder: Number(draft.sortOrder),
      });
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <ConsoleDialog
      title={Number(row.id) ? '编辑线路节点' : '新增线路节点'}
      subtitle="新节点保存为停用状态，测试可用后再启用。"
      busy={busy}
      onClose={onClose}
    >
      <form onSubmit={save}>
        <div className="console-dialog-body console-form-grid">
          <label className="console-field">
            节点名称
            <input
              required
              maxLength={100}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              disabled={busy}
            />
          </label>
          <label className="console-field">
            国家 / 地区
            <input
              required
              maxLength={80}
              value={draft.country}
              onChange={(e) => setDraft({ ...draft, country: e.target.value })}
              disabled={busy}
            />
          </label>
          <label className="console-field full">
            服务器域名或IP
            <input
              required
              maxLength={253}
              value={draft.server}
              onChange={(e) => setDraft({ ...draft, server: e.target.value })}
              placeholder="不带协议前缀，例如 proxy.example.com"
              disabled={busy}
            />
          </label>
          <label className="console-field">
            端口
            <input
              required
              type="number"
              min={1}
              max={65535}
              value={draft.port}
              onChange={(e) => setDraft({ ...draft, port: e.target.value })}
              disabled={busy}
            />
          </label>
          <label className="console-field">
            协议
            <select
              value={draft.protocol}
              onChange={(e) => setDraft({ ...draft, protocol: e.target.value })}
              disabled={busy}
            >
              <option value="socks5">SOCKS5</option>
              <option value="http">HTTP</option>
            </select>
          </label>
          <label className="console-field">
            排序
            <input
              required
              type="number"
              min={-10000}
              max={10000}
              value={draft.sortOrder}
              onChange={(e) => setDraft({ ...draft, sortOrder: e.target.value })}
              disabled={busy}
            />
          </label>
          <p className="full console-muted">本页编辑基本连接信息，已有的上游认证资料会保留。</p>
          <div className="full">
            <ConsoleNotice error={error} />
          </div>
        </div>
        <div className="console-dialog-footer">
          <button type="button" className="console-button" onClick={onClose} disabled={busy}>
            取消
          </button>
          <button className="console-button primary" disabled={busy}>
            {busy ? '正在保存…' : '保存节点'}
          </button>
        </div>
      </form>
    </ConsoleDialog>
  );
}

function Payments({ revision }: { revision: number }) {
  const [data, setData] = useState<Listing | null>(null),
    [error, setError] = useState(''),
    [editing, setEditing] = useState<VpnPlan | null>(null),
    [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    consoleRequest<Listing>('/api/admin/console?resource=payments', undefined, controller.signal)
      .then((result) => {
        setData(result);
        setError('');
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [revision, version]);
  return (
    <>
      <ConsoleNotice error={error} />
      <div className="console-info">
        <ConsoleIcon name="payments" />
        <p>每个套餐金额独立配置收款方式。改价后需配置新金额；历史订单保留原收款码。</p>
      </div>
      <section className="console-panel">
        {!data ? (
          <div className="console-loading">正在读取收款配置…</div>
        ) : !data.items.length ? (
          <ConsoleEmpty text="暂无正式套餐" hint="请先在订阅套餐中新增套餐。" />
        ) : (
          <div className="console-table-scroll">
            <table className="console-table">
              <thead>
                <tr>
                  <th>订阅套餐</th>
                  <th>当前金额</th>
                  <th>有效天数</th>
                  <th>上架状态</th>
                  <th>可用收款方式</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <b>{row.name}</b>
                      <small>{row.slug}</small>
                    </td>
                    <td className="console-money">{money(row.price_cents)}</td>
                    <td>{row.duration_days} 天</td>
                    <td>
                      <span
                        className={
                          'console-status ' + (Number(row.active) ? 'status-paid' : 'status-disabled')
                        }
                      >
                        {Number(row.active) ? '已上架' : '已下架'}
                      </span>
                    </td>
                    <td>
                      <span
                        className={
                          'console-status ' + (Number(row.methods) ? 'status-active' : 'status-pending')
                        }
                      >
                        {Number(row.methods) ? `${row.methods} 种已启用` : '待配置'}
                      </span>
                    </td>
                    <td>
                      <button
                        className="console-text-button"
                        onClick={() => setEditing(row as unknown as VpnPlan)}
                      >
                        配置收款码 →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {editing && (
        <VpnCashPaymentEditor
          plan={editing}
          endpoint="/api/admin/payments"
          onClose={() => {
            setEditing(null);
            setVersion((v) => v + 1);
          }}
        />
      )}
    </>
  );
}
function Trial({ revision, refresh }: { revision: number; refresh: () => void }) {
  const { data, error } = useOverview(revision),
    [confirm, setConfirm] = useState(false),
    [busy, setBusy] = useState(false),
    [failure, setFailure] = useState(''),
    [message, setMessage] = useState('');
  const enabled = Boolean(data?.trial.plan?.active);
  async function toggle() {
    setBusy(true);
    setFailure('');
    try {
      await consoleRequest('/api/admin', { action: 'toggle-trial', enabled: !enabled });
      setConfirm(false);
      setMessage('试用领取设置已更新');
      refresh();
    } catch (e) {
      setFailure((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!data)
    return (
      <>
        <ConsoleNotice error={error} />
        <div className="console-loading">正在读取试用设置…</div>
      </>
    );
  return (
    <>
      <ConsoleNotice error={failure} message={message} />
      <section className="console-panel console-trial">
        <div className="console-trial-icon">
          <ConsoleIcon name="trial" size={34} />
        </div>
        <h2>7天免费试用</h2>
        <p>为新用户提供一次完整的连接体验。</p>
        <span
          className={
            'console-status ' + (data.trial.serviceEnabled && enabled ? 'status-active' : 'status-disabled')
          }
        >
          {data.trial.serviceEnabled && enabled ? '领取入口已开放' : '领取入口未开放'}
        </span>
        <div className="console-trial-facts">
          <div>
            <span>试用时长</span>
            <b>{data.trial.plan?.duration_days || 7} 天</b>
          </div>
          <div>
            <span>流量额度</span>
            <b>{volume(data.trial.plan?.traffic_bytes)}</b>
          </div>
          <div>
            <span>领取次数</span>
            <b>每账户一次</b>
          </div>
        </div>
        <p className="console-trial-description">关闭后停止新的领取，已领取权益仍按原有效期和额度使用。</p>
        {!data.trial.serviceEnabled && (
          <div className="console-info">
            <p>服务器总开关尚未开启。需将 ENABLE_FREE_TRIAL 设置为 true 并重启服务，领取入口才会生效。</p>
          </div>
        )}
        {!data.trial.plan && <ConsoleNotice error="试用套餐尚未初始化，请先完成试用SQL升级。" />}
        <button
          className="console-button primary"
          disabled={!data.trial.plan || busy}
          onClick={() => setConfirm(true)}
        >
          {enabled ? '关闭新用户领取' : '开启新用户领取'}
        </button>
      </section>
      {confirm && (
        <ConsoleDialog
          title={enabled ? '关闭试用领取' : '开启试用领取'}
          busy={busy}
          onClose={() => setConfirm(false)}
        >
          <div className="console-dialog-body">
            <p>确认{enabled ? '关闭' : '开启'}新用户试用领取？已有订阅不受此次设置影响。</p>
            <ConsoleNotice error={failure} />
          </div>
          <div className="console-dialog-footer">
            <button className="console-button" disabled={busy} onClick={() => setConfirm(false)}>
              取消
            </button>
            <button className="console-button primary" disabled={busy} onClick={() => void toggle()}>
              {busy ? '处理中…' : '确认设置'}
            </button>
          </div>
        </ConsoleDialog>
      )}
    </>
  );
}
