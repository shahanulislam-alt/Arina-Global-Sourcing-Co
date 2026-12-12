// Verify Cloudflare Access application tokens. Never trust an unverified identity header.
export interface AccessConfig {
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
  ACCESS_ADMIN_EMAILS?: string;
}
type Key = JsonWebKey & { kid?: string };
type Verification = { email: string | null; reason: string };
let keyCache: { issuer: string; expires: number; keys: Key[] } | undefined;

function decode64(value: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('Invalid JWT encoding');
  const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '='));
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}
function candidates(request: Request): string[] {
  const header = request.headers.get('Cf-Access-Jwt-Assertion');
  const cookies = (request.headers.get('Cookie') || '').split(';').map(c => c.trim())
    .filter(c => c.startsWith('CF_Authorization=')).map(c => c.slice('CF_Authorization='.length));
  return [...new Set([header || '', ...cookies].map(v => {
    try { return decodeURIComponent(v.trim().replace(/^"|"$/g, '')); } catch { return ''; }
  }).filter(v => v && v.length <= 16384))].slice(0, 6);
}
async function loadKeys(issuer: string, kid: string): Promise<Key[]> {
  if (keyCache?.issuer === issuer && keyCache.expires > Date.now() &&
      keyCache.keys.some(k => k.kid === kid)) return keyCache.keys;
  const response = await fetch(issuer + '/cdn-cgi/access/certs', {
    redirect: 'error', headers: { Accept: 'application/json' }
  });
  if (!response.ok) throw new Error('Signing key endpoint unavailable');
  const data = await response.json() as { keys?: Key[] };
  if (!Array.isArray(data.keys)) throw new Error('Invalid signing key response');
  keyCache = { issuer, expires: Date.now() + 5 * 60 * 1000, keys: data.keys };
  return data.keys;
}
async function verifyIdentity(request: Request, env: AccessConfig, restrictToAdmin: boolean): Promise<Verification> {
  const issuer = (env.ACCESS_TEAM_DOMAIN || '').trim().replace(/\/$/, '');
  const audience = (env.ACCESS_AUD || '').trim();
  const allowed = (env.ACCESS_ADMIN_EMAILS || '').split(',').map(e => e.trim().toLowerCase()).filter(Boolean);
  if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer) || !audience || !allowed.length)
    return { email: null, reason: 'configuration' };
  const tokens = candidates(request);
  if (!tokens.length) return { email: null, reason: 'token_missing' };
  let reason = 'token_invalid';
  for (const token of tokens) {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) { reason = 'token_format'; continue; }
      const [h, p, sig] = parts;
      const header = JSON.parse(new TextDecoder().decode(decode64(h)));
      const payload = JSON.parse(new TextDecoder().decode(decode64(p)));
      const now = Math.floor(Date.now() / 1000);
      if (header.alg !== 'RS256' || typeof header.kid !== 'string') { reason = 'token_algorithm'; continue; }
      if (payload.iss !== issuer && payload.iss !== issuer + '/') { reason = 'token_issuer'; continue; }
      const aud = typeof payload.aud === 'string' ? [payload.aud] : payload.aud;
      if (!Array.isArray(aud) || !aud.includes(audience)) { reason = 'token_audience'; continue; }
      if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp) || payload.exp <= now ||
          (payload.nbf !== undefined && (typeof payload.nbf !== 'number' || !Number.isFinite(payload.nbf) || payload.nbf > now))) {
        reason = 'token_time'; continue;
      }
      if (typeof payload.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email) || payload.email.length > 254 || (restrictToAdmin && !allowed.includes(payload.email.toLowerCase()))) {
        reason = 'token_identity'; continue;
      }
      let keys: Key[];
      try { keys = await loadKeys(issuer, header.kid); } catch { reason = 'signing_keys_unavailable'; continue; }
      const jwk = keys.find(k => k.kid === header.kid && k.kty === 'RSA');
      if (!jwk || !jwk.n || !jwk.e) { reason = 'signing_key_missing'; continue; }
      const key = await crypto.subtle.importKey('jwk', { kty:'RSA', n:jwk.n, e:jwk.e, alg:'RS256', ext:true },
        {name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
      if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode64(sig),new TextEncoder().encode(h+'.'+p))) {
        reason = 'token_signature'; continue;
      }
      return { email: payload.email.toLowerCase(), reason: 'ok' };
    } catch { reason = 'token_invalid'; }
  }
  return { email: null, reason };
}
export async function verifyAdminDetailed(request: Request, env: AccessConfig): Promise<Verification> {
  return verifyIdentity(request, env, true);
}
export async function verifyAccessIdentity(request: Request, env: AccessConfig): Promise<Verification> {
  return verifyIdentity(request, env, false);
}
export async function verifyAdmin(request: Request, env: AccessConfig): Promise<string | null> {
  return (await verifyAdminDetailed(request, env)).email;
}
