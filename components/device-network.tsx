type Platform = "windows" | "mac" | "linux" | "android" | "ios";

export function PlatformIcon({ platform }: { platform: Platform }) {
  if (platform === "windows") return <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="m3 6 11-1.6V15H3zm13-1.9L29 2v13H16zM3 17h11v10.6L3 26zm13 0h13v13l-13-2z" /></svg>;
  if (platform === "linux") return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="5" width="26" height="22" rx="4" /><path d="m8 12 5 4-5 4m9 0h7" /></svg>;
  if (platform === "android") return <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M6 15a10 10 0 0 1 20 0v9H6zm3 11h4v4H9zm10 0h4v4h-4zM1 15h3v10H1zm27 0h3v10h-3z" /><path d="m9 3 3 5m11-5-3 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><circle cx="12" cy="12" r="1" fill="#153956" /><circle cx="20" cy="12" r="1" fill="#153956" /></svg>;
  return <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M20.2 7.4c1.5-1.6 1.5-3.7 1.4-4.4-1.5.1-3.3 1-4.3 2.2-1 1.1-1.6 2.7-1.4 4.2 1.6.1 3.1-.7 4.3-2zM25.3 18c0-3.6 2.9-5.3 3-5.4-1.6-2.4-4.1-2.7-5-2.7-2.1-.2-4.1 1.3-5.2 1.3s-2.8-1.3-4.6-1.2c-2.4 0-4.7 1.4-5.9 3.5-2.5 4.3-.6 10.7 1.8 14.2 1.2 1.7 2.5 3.5 4.4 3.4 1.8-.1 2.5-1.1 4.7-1.1s2.8 1.1 4.7 1c2-.1 3.2-1.7 4.3-3.4a16 16 0 0 0 2-4.1c-.1 0-4.2-1.6-4.2-5.5z" transform="translate(-2 -1) scale(.95)" /></svg>;
}

const devices: { platform: Platform; name: string; type: string }[] = [
  { platform: "windows", name: "Windows", type: "电脑端" },
  { platform: "mac", name: "macOS", type: "电脑端" },
  { platform: "linux", name: "Linux", type: "电脑端" },
  { platform: "android", name: "Android", type: "安卓手机" },
  { platform: "ios", name: "iOS", type: "苹果手机" },
];

export function DeviceNetwork() {
  return <figure className="device-network" aria-label="一个账号连接 Windows、macOS、Linux、Android 安卓手机和 iOS 苹果手机">
    <div className="device-network-label"><span className="status-dot" /> ONE ACCOUNT · ALL YOUR DEVICES</div>
    <div className="device-diagram">
      <div className="device-orbit orbit-outer" /><div className="device-orbit orbit-inner" />
      <svg className="device-connections" viewBox="0 0 520 420" preserveAspectRatio="none" fill="none" aria-hidden="true"><path d="M260 195 105 80M260 195 415 80M260 195 80 300M260 195V350M260 195 440 300" stroke="currentColor" strokeWidth="1.5" strokeDasharray="5 7" /><circle cx="260" cy="195" r="91" stroke="currentColor" strokeOpacity=".2" /></svg>
      <div className="account-hub">
        <span className="vpn-global-icon"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <circle cx="21" cy="20" r="16" /><ellipse cx="21" cy="20" rx="7" ry="16" />
          <path d="M5 20h32M7.3 12h27.4M7.3 28h27.4" />
          <circle cx="21" cy="4" r="2.2" fill="currentColor" stroke="none" /><circle cx="5" cy="20" r="2.2" fill="currentColor" stroke="none" /><circle cx="37" cy="20" r="2.2" fill="currentColor" stroke="none" />
          <rect x="17" y="29" width="29" height="14" rx="5" fill="#173d6b" />
          <text x="31.5" y="38.7" textAnchor="middle" fontSize="8" fontWeight="800" letterSpacing=".7" fill="currentColor" stroke="none">VPN</text>
        </svg></span>
        <strong>一个账号</strong><span>多终端 · 随心连接</span>
      </div>
      {devices.map(device => <div className={`device-card device-${device.platform}`} key={device.platform}><div className="device-screen"><PlatformIcon platform={device.platform} /><strong>{device.name}</strong></div><span className="device-kind">{device.type}</span></div>)}
    </div>
    <figcaption><span className="device-caption-icon" aria-hidden="true">⇄</span><div><strong>电脑、手机，扫描订阅同步一键上网</strong><span>桌面端与移动端，连接你的日常</span></div></figcaption>
  </figure>;
}
