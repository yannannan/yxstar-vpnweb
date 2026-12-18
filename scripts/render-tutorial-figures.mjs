import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { guideFor } from '../lib/tutorial-guides.ts';
import { tutorialClients, tutorialPlatforms } from '../lib/tutorials.ts';
import { forOverview, forPreparation, forStep, forTroubleshooting } from './tutorial-figure-data.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.TUTORIAL_PLAYWRIGHT_MODULE || 'playwright');
const width = 780;
const height = 296;
const root = new URL('../', import.meta.url);
const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

function layout(label, drawing) {
  const breadcrumbs = drawing.path.map(segment => '<span>' + escape(segment) + '</span>').join('<i>›</i>');
  const fields = drawing.rows.map(([name, value]) =>
    '<div class="field"><strong>' + escape(name) + '</strong><div>' + escape(value) + '</div></div>'
  ).join('');
  return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>' +
    '*{box-sizing:border-box}body{margin:0;width:780px;height:296px;padding:20px;background:linear-gradient(120deg,#eff6ff,#edf8f8);color:#213953;font-family:"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",system-ui,sans-serif}' +
    '.window{height:100%;background:#fff;border:1px solid #ccdaf0;border-radius:14px;overflow:hidden;box-shadow:0 6px 18px #203a6410}' +
    '.top{display:flex;align-items:center;justify-content:space-between;height:43px;padding:0 17px;background:#f5f8fe;border-bottom:1px solid #e0e9f7;font-size:17px;font-weight:700}' +
    '.top span{color:#526b8d;font-size:15px;font-weight:500}' +
    '.body{height:calc(100% - 43px);display:grid;grid-template-rows:auto 1fr auto;padding:12px 17px;gap:9px}' +
    '.path{display:flex;align-items:center;gap:9px;color:#405675;font-size:16px;line-height:23px;min-height:23px}.path i{font-style:normal;color:#6d85a5}.path span:last-child{color:#1959b4;font-weight:750}' +
    '.fields{display:grid;align-content:start;gap:7px}.field{display:grid;grid-template-columns:192px 1fr;gap:12px;align-items:center;min-height:43px;padding:6px 11px;border:1px solid #d9e5f6;border-radius:8px;background:#f8fafd;font-size:17px;line-height:23px}.field:first-child{border:2px solid #6396ee;background:#edf4ff;padding:5px 10px}.field strong{font-size:15px;color:#446180;overflow-wrap:anywhere}.field div{font-weight:650;overflow-wrap:anywhere;color:#173b61}' +
    '.action{justify-self:start;align-self:end;padding:5px 13px;border-radius:7px;background:#286cdb;color:white;font-weight:700;font-size:16px;line-height:23px}' +
    '</style><body><section class="window"><header class="top"><strong>' + escape(label) +
    '</strong><span>操作示意</span></header><div class="body"><nav class="path">' + breadcrumbs +
    '</nav><div class="fields">' + fields + '</div><div class="action">' + escape(drawing.action) +
    ' →</div></div></section></body></html>';
}

const jobs = [];
const pages = {};
function enqueue(entry, key, id, label, drawing) {
  const src = '/images/tutorials/' + id + '.webp';
  entry[key] = {
    src,
    alt: label + '：' + drawing.path.join(' → ') + '。' +
      drawing.rows.map(([name, value]) => name + '：' + value).join('。') + '。' + drawing.action + '。',
  };
  jobs.push({ src, label, drawing });
}

const realWindowsClashScreens = {
  smartscreen: {
    src: '/images/tutorials/windows/clash/real/smartscreen.webp', width: 534, height: 500,
    alt: 'Windows Microsoft Defender SmartScreen 实际提示截图：已框出更多信息选项。仅在确认安装包来源后继续运行。',
  },
  settings: {
    src: '/images/tutorials/windows/clash/real/settings-system-proxy.webp', width: 800, height: 636,
    alt: 'Clash Verge Rev Windows 实际设置界面截图：左侧设置菜单已选中；系统设置区域标出系统代理开关，TUN 模式当前关闭。',
  },
  subscription: {
    src: '/images/tutorials/windows/clash/real/subscription-import.webp', width: 800, height: 637,
    alt: 'Clash Verge Rev Windows 实际订阅界面截图：订阅页顶部显示订阅地址输入框与导入按钮，左侧订阅菜单已选中。',
  },
  proxy: {
    src: '/images/tutorials/windows/clash/real/proxy-groups-latency.webp', width: 800, height: 636,
    alt: 'Clash Verge Rev Windows 实际代理分组界面截图：左侧代理菜单已选中，页面标出延迟测试按钮；节点名称已模糊处理。',
  },
};
const windowsClashFigureAssignments = {
  preparation: 'settings',
  troubleshooting: 'proxy',
  steps: {
    '核对 Windows 架构并安装': 'smartscreen',
    '复制个人中心的订阅地址': 'subscription',
    '确认系统代理与 TUN 的用法': 'settings',
    '添加订阅并选中配置': 'subscription',
    '在代理分组选择节点': 'proxy',
    '开启系统代理并验证连接': 'settings',
    '刷新订阅与还原网络': 'subscription',
  },
};
function actualScreenshot(name) {
  return { ...realWindowsClashScreens[name], kind: 'screenshot' };
}

for (const platform of tutorialPlatforms) {
  const overview = pages[platform.id] = {};
  enqueue(overview, 'overview', platform.id + '/overview', platform.name + ' 使用教程', forOverview(platform));
  for (const client of platform.clients) {
    const guide = guideFor(platform, client);
    const prefix = platform.id + '/' + client;
    const entry = pages[prefix] = { steps: {} };
    if (platform.id === 'windows' && client === 'clash') {
      entry.preparation = actualScreenshot(windowsClashFigureAssignments.preparation);
      entry.troubleshooting = actualScreenshot(windowsClashFigureAssignments.troubleshooting);
      guide.steps.forEach(step => {
        const screenshot = windowsClashFigureAssignments.steps[step.title];
        if (!screenshot) throw new Error('缺少 Windows Clash 实际截图映射：' + step.title);
        entry.steps[step.title] = actualScreenshot(screenshot);
      });
      continue;
    }
    const label = platform.name + ' · ' + tutorialClients[client].name;
    enqueue(entry, 'preparation', prefix + '/preparation', label, forPreparation(platform, client));
    guide.steps.forEach((step, index) => enqueue(
      entry.steps, step.title, prefix + '/step-' + String(index + 1).padStart(2, '0'),
      label, forStep(platform, client, step),
    ));
    enqueue(entry, 'troubleshooting', prefix + '/troubleshooting', label, forTroubleshooting(platform, client));
  }
}

const browser = await chromium.launch({
  ...(process.env.TUTORIAL_CHROME_BIN ? { executablePath: process.env.TUTORIAL_CHROME_BIN } : {}),
  headless: true,
});
try {
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1.5 });
    try {
      for (let index = next++; index < jobs.length; index = next++) {
        const { src, label, drawing } = jobs[index];
        await page.setContent(layout(label, drawing));
        await page.evaluate(() => document.fonts.ready);
        const fits = await page.evaluate(() => {
          const action = document.querySelector('.action').getBoundingClientRect();
          const window = document.querySelector('.window').getBoundingClientRect();
          const fields = [...document.querySelectorAll('.field')];
          return action.bottom < window.bottom && fields.every(field => field.scrollWidth <= field.clientWidth);
        });
        if (!fits) throw new Error('配图内容超出画布：' + src);
        const png = await page.screenshot();
        const encoded = await page.evaluate(async data => {
          const img = new Image();
          img.src = 'data:image/png;base64,' + data;
          await img.decode();
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          canvas.getContext('2d').drawImage(img, 0, 0);
          return canvas.toDataURL('image/webp', 0.92).split(',')[1];
        }, png.toString('base64'));
        const output = fileURLToPath(new URL('public' + src, root));
        await mkdir(dirname(output), { recursive: true });
        await writeFile(output, Buffer.from(encoded, 'base64'));
      }
    } finally {
      await page.close();
    }
  }));
  const manifest = { width: width * 1.5, height: height * 1.5, pages };
  await writeFile(new URL('lib/tutorial-figures.json', root), JSON.stringify(manifest, null, 2) + '\n');
  console.log('已生成 ' + jobs.length + ' 张教程操作示意图。');
} finally {
  await browser.close();
}
