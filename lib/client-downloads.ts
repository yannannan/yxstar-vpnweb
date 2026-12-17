import { ApiError } from './http';
import { tutorialPlatforms } from './tutorials';

export type ClientDownload = {
  id: number; platform: string; client: string; label: string; architecture: string;
  version: string; url: string; kind: 'installer' | 'store'; enabled: number; sort_order: number;
};

export function downloadSelection(platform: unknown, client: unknown) {
  const selected = tutorialPlatforms.find(p => p.id === platform);
  if (!selected || !selected.clients.some(c => c === client)) throw new ApiError(400, '请选择对应的系统和客户端');
  return { platform: selected.id, client: String(client) };
}

export function validateDownloadUrl(value: unknown, platform: string, kind: string) {
  if (typeof value !== 'string' || value.length > 2048) throw new ApiError(400, '下载地址过长或格式错误');
  let url: URL;
  try { url = new URL(value.trim()); } catch { throw new ApiError(400, '请输入完整的软件下载地址'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.hash) throw new ApiError(400, '下载地址仅支持不含账号和片段的 HTTP / HTTPS 链接');
  if (kind === 'store') {
    if (platform !== 'ios' || url.protocol !== 'https:' || url.hostname !== 'apps.apple.com' || !/\/id\d+/.test(url.pathname)) throw new ApiError(400, 'iOS 商店入口请填写应用的 App Store 详情地址');
  } else {
    let path: string;
    try { path = decodeURIComponent(url.pathname); } catch { throw new ApiError(400, '下载安装包的地址编码不正确'); }
    const extensions: Record<string, RegExp> = {
      windows: /\.(exe|msi|msix|zip)$/i,
      macos: /\.(dmg|pkg)$/i,
      android: /\.apk$/i,
      ubuntu: /\.(deb|appimage)$/i,
    };
    const filename = path.slice(path.lastIndexOf('/') + 1);
    const sourceZip = /\.zip$/i.test(filename) && (
      url.hostname === 'codeload.github.com' || /(?:^|[-_.])(?:sources?|source[-_.]?code|src)(?:[-_.]|$)/i.test(filename)
    );
    if (!extensions[platform]?.test(path) || /\/(archive|source|sources|zipball)\//i.test(path) || sourceZip) {
      throw new ApiError(400, '请填写对应系统的成品安装包直链。Windows 支持 EXE、MSI、MSIX 或安装包 ZIP；其他系统支持 DMG/PKG、APK、DEB/AppImage。不能使用源码或发布页。');
    }
  }
  return url.href;
}

export function downloadDraft(body: Record<string, unknown>) {
  const selection = downloadSelection(body.platform, body.client);
  const label = typeof body.label === 'string' ? body.label.trim() : '';
  const architecture = typeof body.architecture === 'string' ? body.architecture.trim() : '';
  const version = typeof body.version === 'string' ? body.version.trim() : '';
  if (!label || label.length > 80 || !/^[a-zA-Z0-9_-]{1,32}$/.test(architecture) || version.length > 40) throw new ApiError(400, '请填写按钮名称、架构（字母数字）和有效版本');
  if (body.kind !== 'installer' && body.kind !== 'store') throw new ApiError(400, '请选择安装包或 App Store');
  if (typeof body.enabled !== 'boolean' || !Number.isInteger(body.sortOrder) || Math.abs(Number(body.sortOrder)) > 10000) throw new ApiError(400, '启用状态或排序错误');
  const id = body.id === undefined ? undefined : Number(body.id);
  if (id !== undefined && (!Number.isSafeInteger(id) || id < 1)) throw new ApiError(400, '下载配置编号错误');
  return { ...selection, id, label, architecture, version, kind: body.kind, enabled: body.enabled, sortOrder: body.sortOrder, url: validateDownloadUrl(body.url, selection.platform, body.kind) };
}
