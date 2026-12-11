// Verify Cloudflare Access application JWTs against the configured team and audience.
export interface AccessConfig {
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
  ACCESS_ADMIN_EMAILS?: string;
}

function decode64(value: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('Invalid JWT encoding');
  const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '='));
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}

export async function verifyAdmin(request: Request, env: AccessConfig): Promise<string | null> {
  const issuer = (env.ACCESS_TEAM_DOMAIN || '').trim().replace(/\/$/, '');
  const audience = (env.ACCESS_AUD || '').trim();
  const allowed = (env.ACCESS_ADMIN_EMAILS || '').split(',').map(e => e.trim().toLowerCase()).filter(Boolean);
  if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer) || !audience || !allowed.length) return null;
  const token = request.headers.get('Cf-Access-Jwt-Assertion') ||
    request.headers.get('Cookie')?.split(';').map(c => c.trim()).find(c => c.startsWith('CF_Authorization='))?.slice('CF_Authorization='.length);
  if (!token || token.length > 16384) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header64, payload64, signature64] = parts;
    const header = JSON.parse(new TextDecoder().decode(decode64(header64)));
    const payload = JSON.parse(new TextDecoder().decode(decode64(payload64)));
    const now = Math.floor(Date.now() / 1000);
    if (header.alg !== 'RS256' || typeof header.kid !== 'string' ||
        payload.iss !== issuer || !Array.isArray(payload.aud) || !payload.aud.includes(audience) ||
        typeof payload.exp !== 'number' || !Number.isFinite(payload.exp) || payload.exp <= now ||
        (payload.nbf !== undefined && (typeof payload.nbf !== 'number' || payload.nbf > now)) ||
        typeof payload.email !== 'string' || !allowed.includes(payload.email.toLowerCase())) return null;
    const response = await fetch(issuer + '/cdn-cgi/access/certs', { redirect: 'error' });
    if (!response.ok) return null;
    const data = await response.json() as { keys?: Array<JsonWebKey & { kid?: string }> };
    const jwk = data.keys?.find(k => k.kid === header.kid && k.kty === 'RSA');
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'}, false, ['verify']);
    const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, decode64(signature64), new TextEncoder().encode(header64 + '.' + payload64));
    return valid ? payload.email.toLowerCase() : null;
  } catch {
    return null;
  }
}
