import Link from "next/link";
import Image from "next/image";
import { TutorialDownloads } from './tutorial-downloads';
import { guideFor } from '@/lib/tutorial-guides';
import figures from '@/lib/tutorial-figures.json';
import { tutorialClients, tutorialHref, type TutorialClientId, type TutorialPlatform } from "@/lib/tutorials";

type Figure = { src: string; alt: string; kind?: string; width?: number; height?: number };
type TutorialFigures = { overview?: Figure; preparation?: Figure; troubleshooting?: Figure; steps?: Record<string, Figure> };
const pageFigures: Record<string, TutorialFigures> = figures.pages;

function TutorialFigure({ figure }: { figure?: Figure }) {
  if (!figure) return null;
  return <figure className={"tutorial-illustration" + (figure.kind === "screenshot" ? " tutorial-screenshot" : "")} style={figure.width ? { maxWidth: Math.min(780, figure.width) } : undefined}>
    <a href={figure.src} target="_blank" rel="noopener noreferrer">
      <Image src={figure.src} alt={figure.alt} width={figure.width ?? figures.width} height={figure.height ?? figures.height} unoptimized loading="lazy" />
    </a>
    <figcaption>{figure.kind === "screenshot" ? "实际界面截图 · 点击图片放大" : "操作示意 · 点击图片放大"}</figcaption>
  </figure>;
}

export function TutorialClientMark({ client }: { client: TutorialClientId }) {
  if (client === "clash" || client === "hiddify") return <img className={client === "hiddify" ? "client-icon-hiddify" : ""} src={client === "clash" ? "/images/clash-verge.png" : "/images/hiddify.svg"} alt="" width="44" height="44" />;
  return <span className={"tutorial-client-mark mark-" + client} aria-hidden="true">{tutorialClients[client].mark}</span>;
}

export function ClientGuides({ platform, client }: { platform: TutorialPlatform; client?: TutorialClientId }) {
  if (!client) return <section id="clients" aria-labelledby="clients-title" className="docs-overview">
    <div className="docs-section-heading"><h2 id="clients-title">选择客户端教程</h2><p>选择下方客户端，查看该系统的下载、配置与连接方法。</p></div>
    <div className="tutorial-card-grid">{platform.clients.map(id => <Link className="tutorial-card" href={tutorialHref(platform.id, id)} id={id === "clash" ? "clash-verge" : id} key={id}>
      <TutorialClientMark client={id} /><div><h3>{tutorialClients[id].name}</h3><p>{tutorialClients[id].description}</p><span>查看教程 <span aria-hidden="true">→</span></span></div>
    </Link>)}</div>
    <TutorialFigure figure={pageFigures[platform.id]?.overview} />
    <p className="docs-overview-note">当前套餐使用 Clash 订阅。其他协议与格式的适用条件，在对应教程中单独说明。</p>
  </section>;

  const guide = guideFor(platform, client);
  const gallery = pageFigures[platform.id + '/' + client];
  const alternative = platform.id === "ios" ? "karing" : "clash";
  return <article className="tutorial-paper" id="clients" aria-labelledby="tutorial-title">
    <div className="tutorial-client-top"><div><div className="tutorial-client-heading"><TutorialClientMark client={client} /><div><span className="tutorial-status">{guide.status}</span><h2 id="tutorial-title">{guide.title}</h2></div></div><p className="tutorial-intro">{guide.intro}</p></div><TutorialDownloads key={platform.id + client} platform={platform.id} client={client}/></div>
    {guide.note && <div className="tutorial-compatibility"><strong>连接前请确认</strong><p>{guide.note}</p><Link href={tutorialHref(platform.id, alternative)}>查看{tutorialClients[alternative].name}教程 →</Link></div>}
    {!(platform.id === "windows" && client === "clash") && <section className="tutorial-preparation" aria-labelledby="tutorial-preparation-title"><h3 id="tutorial-preparation-title">开始前准备</h3><ul>{guide.prerequisites.map(item => <li key={item}>{item}</li>)}</ul><TutorialFigure figure={gallery?.preparation} /></section>}
    <ol className="tutorial-instructions">
      {guide.steps.map((step, index) => (
        <li key={step.title}>
          <span className="tutorial-step-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <div>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
            {step.code && <pre className="tutorial-code"><code>{step.code}</code></pre>}
            {step.link && <Link href={step.link.href} className="tutorial-step-link">{step.link.label} <span aria-hidden="true">→</span></Link>}
            <TutorialFigure figure={gallery?.steps?.[step.title]} />
          </div>
        </li>
      ))}
    </ol>
    <section className="tutorial-faq" aria-labelledby="tutorial-faq-title"><h3 id="tutorial-faq-title">常见问题</h3><TutorialFigure figure={gallery?.troubleshooting} />{guide.faqs.map(faq => <details key={faq.question}><summary>{faq.question}</summary><p>{faq.answer}</p></details>)}</section>
    <div className="tutorial-actions"><Link className="btn btn-primary" href={client === "apple-id" ? tutorialHref("ios", "karing") : "/dashboard"}>{client === "apple-id" ? "查看 Karing 教程" : "前往个人中心"}<span aria-hidden="true">→</span></Link><Link className="btn btn-outline" href={tutorialHref(platform.id)}>返回{platform.name}教程</Link></div>
    {guide.sources.length > 0 && <div className="tutorial-sources"><strong>官方文档与安装渠道</strong>{guide.sources.map(source => <a href={source.href} target="_blank" rel="noopener noreferrer" key={source.href}>{source.label} ↗</a>)}</div>}
    <p className="tutorial-version-note">教程核对：2026-12-18。客户端界面可能随版本调整，按钮名称与安装要求以官方文档及实际界面为准。下载地址由本站后台维护。</p>
  </article>;
}
