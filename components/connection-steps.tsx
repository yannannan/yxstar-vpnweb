import Link from "next/link";

const steps = [
  { title: "下载VPN客户端", text: "选择适合自己设备的客户端。", action: "下载客户端", href: "/docs#clients", icon: "download" },
  { title: "购买订阅套餐", text: "登录账号，选择所需订阅。", action: "查看套餐", href: "/plans", icon: "credit-card" },
  { title: "复制订阅地址", text: "在个人中心获取专属地址。", action: "个人中心", href: "/dashboard", icon: "copy" },
  { title: "一键导入VPN客户端", text: "将订阅地址导入客户端。", action: "查看教程", href: "/docs#connect", icon: "login-2" },
  { title: "完成", text: "选择网络通道，开启连接。", action: "开始连接", href: "/docs#connect", icon: "circle-check" },
];

export function ConnectionSteps() {
  return <section className="connection-section" id="connection-guide" aria-labelledby="steps-title">
    <div className="connection-inner">
      <div className="connection-heading"><span className="section-kicker">GET CONNECTED</span><h2 id="steps-title">无限畅链接步骤</h2><p>从下载到连接，五步轻松开启。</p></div>
      <ol className="connection-steps">{steps.map((step, index) => <li key={step.icon}>
        <Link href={step.href} className="connection-step">
          <div className="connection-visual" aria-hidden="true"><span className="connection-number">0{index + 1}</span><span className="connection-node"><img src={`/icons/connection/${step.icon}.svg`} alt="" width="36" height="36" /></span></div>
          <div className="connection-content"><h3>{step.title}</h3><p>{step.text}</p><span className="connection-action">{step.action}<span className="connection-arrow" aria-hidden="true" /></span></div>
        </Link>
      </li>)}</ol>
    </div>
  </section>;
}
