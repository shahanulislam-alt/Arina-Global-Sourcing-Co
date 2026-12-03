// Temporary in-memory credentials. Values disappear when the page is refreshed or closed.
const secrets = new Map<string, string>();

// Remove API credentials left behind by earlier builds that wrote them to localStorage.
if (typeof window !== 'undefined') {
  ['secure_gemini_api_key', 'secure_openai_api_key', 'secure_cloudflare_account_id', 'secure_cloudflare_api_token', 'secure_gamma_api_key']
    .forEach((key) => { try { window.localStorage.removeItem(key); } catch { /* Storage can be disabled by the browser. */ } });
}

export const getSessionSecret = (key: string): string => secrets.get(key) || '';
export const setSessionSecret = (key: string, value: string): void => {
  if (value.trim()) secrets.set(key, value.trim());
  else secrets.delete(key);
};
export const clearSessionSecret = (key: string): void => { secrets.delete(key); };
