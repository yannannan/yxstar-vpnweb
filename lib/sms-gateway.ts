import { ApiError } from './http';

export function localSmsDemoEnabled() {
  return process.env.NODE_ENV === 'development' && process.env.VPN_SMS_DEMO_ENABLED === 'true';
}
export function localSmsDemoAllowed(request: Request) {
  const loopback = (url: URL) => ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (!localSmsDemoEnabled()) return false;
  try { return loopback(new URL(request.url)) && loopback(new URL(process.env.APP_ORIGIN || request.url)); }
  catch { return false; }
}

// Same gateway protocol as yxstarshop; this module runs entirely inside VPN.
export function smsGatewayConfig() {
  let endpoint: URL;
  try { endpoint = new URL(process.env.VPN_SMS_API_URL || process.env.SMS_API_URL || 'http://127.0.0.1:9268/api/sms/send'); }
  catch { throw new ApiError(503, '短信服务地址配置错误'); }
  if (!['http:', 'https:'].includes(endpoint.protocol) || endpoint.username || endpoint.password) throw new ApiError(503, '短信服务地址配置错误');
  if (process.env.NODE_ENV === 'production' && endpoint.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname)) throw new ApiError(503, '生产短信服务请使用 HTTPS 或本机网关');
  return { endpoint, token: process.env.VPN_SMS_API_TOKEN || '' };
}

export async function deliverLoginCode(phone: string, code: string) {
  const config = smsGatewayConfig();
  const response = await fetch(config.endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(config.token ? { Authorization: 'Bearer ' + config.token } : {}) },
    body: JSON.stringify({ mobile: phone, message: `【宇星脉通】您的验证码为：${code}，宇星脉通`, dstime: '' }),
    redirect: 'error', signal: AbortSignal.timeout(15000),
  });
  const result = await response.json().catch(() => null) as { code?: string | number } | null;
  if (!response.ok || String(result?.code) !== '0') throw new Error('SMS rejected');
}
