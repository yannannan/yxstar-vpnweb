import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import vm from 'node:vm';
import React from 'react';
import ts from 'typescript';
import { guideFor } from '../lib/tutorial-guides.ts';
import { tutorialPlatforms } from '../lib/tutorials.ts';

const require = createRequire(import.meta.url), source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const figures = JSON.parse(source('lib/tutorial-figures.json'));
const elements = node => React.isValidElement(node) ? [node, ...React.Children.toArray(node.props.children).flatMap(elements)] : [];
function component() {
  const exports = {}, code = ts.transpileModule(source('components/client-guides.tsx'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  vm.runInNewContext(code, { exports, require: name => ({ 'next/link': { default: 'a' }, 'next/image': { default: 'img' }, './tutorial-downloads': { TutorialDownloads: () => null }, '@/lib/tutorial-guides': { guideFor }, '@/lib/tutorial-figures.json': { default: figures }, '@/lib/tutorials': requireTutorials })[name] || require(name) });
  return exports.ClientGuides;
}
const requireTutorials = await import('../lib/tutorials.ts');

test('全部21个系统客户端教程均有可渲染的步骤、官方地址与故障说明', () => {
  const ClientGuides = component(); let total = 0;
  for (const platform of tutorialPlatforms) for (const client of platform.clients) {
    const guide = guideFor(platform, client), tree = ClientGuides({ platform, client }), nodes = elements(tree);
    total++;
    assert.ok(guide.prerequisites.length >= 2, platform.id + '/' + client);
    assert.ok(guide.steps.length >= 3); assert.ok(guide.faqs.length >= 1); assert.ok(guide.sources.length >= 1);
    assert.equal(nodes.filter(n => n.type === 'summary').length, guide.faqs.length);
    assert.equal(nodes.some(n => n.props.id === 'tutorial-preparation-title'), !(platform.id === 'windows' && client === 'clash'));
    if (platform.id === 'windows' && client === 'clash') {
      assert.deepEqual(guide.steps.map(step => step.title), ['核对 Windows 架构并安装', '确认系统代理与 TUN 的用法', '在代理分组选择节点']);
    }
    assert.equal(nodes.filter(n => n.type === 'pre').length, guide.steps.filter(step => step.code).length);
    for (const step of guide.steps) if (step.link) {
      assert.ok(nodes.some(n => n.props.href === step.link.href && n.props.className === 'tutorial-step-link'));
    }
    for (const link of guide.sources) { assert.equal(new URL(link.href).protocol, 'https:'); assert.ok(!link.href.includes('xxxxx')); }
    assert.ok(guide.steps.every(step => step.title && step.text.length > 25));
  }
  assert.equal(total, 21);
});

test('每个系统首页和教程中显示的准备、操作及排查区均有本地配图', () => {
  const ClientGuides = component();
  const seen = new Set();
  function check(tree, expected) {
    assert.ok(expected.every(Boolean));
    assert.deepEqual(elements(tree).filter(node => node.props.figure).map(node => node.props.figure.src), expected.map(figure => figure.src));
    for (const figure of expected) {
      assert.ok(figure.alt.length > 10);
      assert.match(figure.src, /^\/images\/tutorials\//);
      const bytes = readFileSync(new URL('../public' + figure.src, import.meta.url));
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
      seen.add(figure.src);
    }
  }
  for (const platform of tutorialPlatforms) {
    check(ClientGuides({ platform }), [figures.pages[platform.id].overview]);
    for (const client of platform.clients) {
      const gallery = figures.pages[platform.id + '/' + client];
      check(ClientGuides({ platform, client }), [
        ...(platform.id === 'windows' && client === 'clash' ? [] : [gallery.preparation]),
        ...guideFor(platform, client).steps.map(step => gallery.steps[step.title]), gallery.troubleshooting,
      ]);
    }
  }
  assert.equal(seen.size, 150);
});

test('兼容客户端说明链接轮换、多设备复用与真实错误；协议教程不得声称能导入本站订阅', () => {
  for (const platform of tutorialPlatforms) for (const client of platform.clients) {
    const guide = guideFor(platform, client);
    if (['clash', 'hiddify', 'karing', 'metacubex'].includes(client)) {
      const text = guide.steps.map(step => step.text).join(' ');
      if (!(platform.id === 'windows' && client === 'clash')) {
        assert.match(text, /重新生成会废止旧地址/);
        assert.match(text, /多台设备使用同一个/);
      }
      assert.ok(guide.faqs.some(faq => /No provisioned node available/.test(faq.answer)));
    } else if (['anyconnect', 'pptp', 'sing-box'].includes(client)) assert.match(guide.note, /不能|没有|不提供/);
  }
  const windows = tutorialPlatforms.find(p => p.id === 'windows');
  assert.throws(() => guideFor(windows, 'karing'));
  const ubuntu = tutorialPlatforms.find(p => p.id === 'ubuntu'), advanced = guideFor(ubuntu, 'metacubex');
  assert.match(advanced.steps.map(step => step.text).join(' '), /127\.0\.0\.1:9090/);
  assert.match(advanced.steps.map(step => step.text).join(' '), /127\.0\.0\.1.*7890/);
});

test('补全SQL只新增缺失ARM64成品包，重复执行保留自定义地址和停用状态，不创建表', () => {
  const sql = new DatabaseSync(':memory:');
  sql.exec('CREATE TABLE vpn_client_downloads(platform TEXT,client TEXT,label TEXT,architecture TEXT,version TEXT,url TEXT,kind TEXT,enabled INTEGER,sort_order INTEGER,UNIQUE(platform,client,architecture))');
  const migration = source('sql/010_tutorial_download_completion.sql').replace(/--[^\n]*/g, '').replace('SET NAMES utf8mb4;', '').replace('INSERT IGNORE', 'INSERT OR IGNORE');
  assert.doesNotMatch(migration, /CREATE TABLE|UPDATE|DELETE/);
  sql.exec(migration); const [row] = sql.prepare('SELECT * FROM vpn_client_downloads').all();
  assert.equal(row.platform, 'ubuntu'); assert.equal(row.client, 'metacubex'); assert.equal(row.architecture, 'arm64');
  assert.match(row.url, /^https:\/\/github\.com\/MetaCubeX\/mihomo\/releases\/download\/[^/]+\/mihomo-linux-arm64-[^/]+\.deb$/);
  sql.exec("UPDATE vpn_client_downloads SET url='https://private.example/authorized.deb',enabled=0"); sql.exec(migration);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM vpn_client_downloads').get().n, 1);
  const changed = sql.prepare('SELECT * FROM vpn_client_downloads').get(); assert.equal(changed.enabled, 0); assert.equal(changed.url, 'https://private.example/authorized.deb');
});
