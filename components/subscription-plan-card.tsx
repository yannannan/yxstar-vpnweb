import { planTraffic, priceParts, type Plan } from '@/lib/plans';

type Props = { plan: Plan; disabled: boolean; busy: boolean; onBuy: (id: number, priceCents: number) => void };

export function SubscriptionPlanCard({ plan, disabled, busy, onBuy }: Props) {
  const recommended = Number(plan.is_recommended) === 1;
  const [whole, decimal] = priceParts(plan.price_cents);
  const original = Number(plan.original_price_cents || 0);
  return <article className={'subscription-card' + (recommended ? ' is-recommended' : '')}>
    {recommended && <span className="subscription-recommend">推荐</span>}
    <header><h2>{plan.name}</h2><p>{plan.duration_days} 天使用期</p></header>
    <div className="subscription-price" aria-label={'售价人民币' + (Number(plan.price_cents) / 100).toFixed(2) + '元'}><span>¥</span><strong>{whole}</strong><span>.{decimal}</span></div>
    <p className="subscription-price-note">{original > Number(plan.price_cents) ? <>原价 <del>¥{(original / 100).toFixed(2)}</del><span>{Number(plan.price_cents) === 0 ? '免费' : (Number(plan.price_cents) / original * 10).toFixed(1) + '折'}</span></> : '按套餐周期计费'}</p>
    <dl className="subscription-facts">
      <div><dt>可用流量</dt><dd>{planTraffic(plan.traffic_bytes)}</dd></div>
      <div><dt>设备额度</dt><dd>{Number(plan.device_limit) === 0 ? '无限制' : Number(plan.device_limit) > 0 ? plan.device_limit + ' 台' : '以套餐说明为准'}</dd></div>
      <div><dt>流量继承</dt><dd>{Number(plan.can_carry) ? '支持' : '不支持'}</dd></div>
      <div><dt>流量计算</dt><dd>套餐总量</dd></div>
      <div><dt>通道切换</dt><dd>按已开通节点</dd></div>
    </dl>
    <p className="subscription-description">{plan.description || '在有效期内使用套餐流量，按实际可用通道连接。'}</p>
    <div className="subscription-actions"><button className={'btn ' + (recommended ? 'btn-primary' : 'btn-outline')} disabled={disabled || !plan.paymentReady} aria-busy={busy} onClick={() => onBuy(plan.id, Number(plan.price_cents))}>{busy ? '提交中…' : plan.paymentReady ? '立即开通' : '收款方式待配置'}</button></div>
  </article>;
}
