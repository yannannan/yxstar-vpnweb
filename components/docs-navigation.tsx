"use client";

import Link from "next/link";
import { useState } from "react";
import { PlatformIcon } from "@/components/device-network";

type MenuGroup = { id: string; name: string; href: string; children: { id: string; name: string; href: string }[] };
type Props = { groups: MenuGroup[]; platform: string; client?: string };
const icons = { windows: "windows", macos: "mac", ios: "ios", android: "android", ubuntu: "linux" } as const;

export function DocsNavigation({ groups, platform, client }: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  function toggleGroup(id: string) {
    setExpandedGroups(current => ({ ...current, [id]: !(current[id] ?? id === platform) }));
  }

  return <aside className="docs-sidebar" aria-label="教程目录">
    <button className="docs-menu-toggle" type="button" aria-expanded={mobileOpen} aria-controls="docs-menu" onClick={() => setMobileOpen(!mobileOpen)}>
      <span>教程目录 <small>{groups.find(group => group.id === platform)?.name}</small></span><span aria-hidden="true">{mobileOpen ? "−" : "+"}</span>
    </button>
    <nav id="docs-menu" className={`docs-menu${mobileOpen ? " is-open" : ""}`} aria-label="系统与客户端教程">
      <div className="docs-nav-heading"><span className="section-kicker">GET STARTED</span><strong>开始使用</strong><p>选择系统与客户端</p></div>
      {groups.map(group => {
        const open = expandedGroups[group.id] ?? group.id === platform;
        return <div className={`docs-nav-group${platform === group.id ? " is-current" : ""}`} key={group.id}>
          <div className="docs-group-heading">
            <Link className="docs-group-label" href={group.href} aria-current={platform === group.id && !client ? "page" : undefined} onClick={() => {
              setExpandedGroups(current => ({ ...current, [group.id]: true }));
              setMobileOpen(false);
            }}>
              <span className="docs-platform-icon" aria-hidden="true"><PlatformIcon platform={icons[group.id as keyof typeof icons]} /></span>{group.name}
            </Link>
            <button className="docs-group-toggle" type="button" aria-label={`${open ? "收起" : "展开"}${group.name}`} aria-expanded={open} aria-controls={`docs-group-${group.id}`} onClick={() => toggleGroup(group.id)}>
              <span className={`docs-chevron${open ? " is-open" : ""}`} aria-hidden="true" />
            </button>
          </div>
          <ul id={`docs-group-${group.id}`} hidden={!open}>{group.children.map(item => <li key={item.id}><Link href={item.href} aria-current={platform === group.id && client === item.id ? "page" : undefined} onClick={() => setMobileOpen(false)}>{item.name}<span aria-hidden="true">→</span></Link></li>)}</ul>
        </div>;
      })}
      <div className="docs-nav-help"><span>已经有订阅？</span><Link href="/dashboard">进入个人中心 →</Link></div>
    </nav>
  </aside>;
}
