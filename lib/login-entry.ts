// Legacy shared links open the global login dialog on the VPN home page.
export function legacyLoginTarget(ref: unknown): string {
  return '/?auth=1' + (typeof ref === 'string' && /^[A-Z0-9]{16}$/.test(ref) ? '&ref=' + encodeURIComponent(ref) : '');
}
