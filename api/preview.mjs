import { createHash, createHmac, randomBytes } from 'node:crypto';

const consentVersion = 'preview-2026-11-29';
const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const roles = ['student', 'professional', 'explorer'];
const digest = value => createHash('sha256').update(value).digest('hex');

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const send = (status, body) => res.status(status).json(body);
  if (!['GET', 'POST'].includes(req.method)) {
    res.setHeader('Allow', 'GET, POST'); return send(405, { error: 'Method not supported.' });
  }
  const contact = process.env.PREVIEW_PRIVACY_CONTACT || 'harshvmishra123@gmail.com';
  const url = process.env.SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret || secret === '[SENSITIVE]') return send(503, { error: 'Registration is temporarily unavailable. Please try again later.', contact });
  const db = async (path, options = {}) => {
    const response = await fetch(`${url}/rest/v1/${path}`, {
      ...options, signal: AbortSignal.timeout(10000),
      headers: { apikey: secret, 'Content-Type': 'application/json', ...options.headers },
    });
    if (!response.ok) throw new Error('Database request failed');
    return response.json();
  };
  const local = process.env.VERCEL !== '1' && /^localhost(:\d+)?$|^127\.0\.0\.1(:\d+)?$/.test(req.headers.host || '');
  const cookieName = local ? 'simply-preview-local' : '__Host-simply-preview';
  try {
    if (req.method === 'GET') {
      const cookies = String(req.headers.cookie || '').split(';').map(part => part.trim());
      const token = cookies.find(part => part.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
      if (!token || !/^[a-f0-9]{64}$/.test(token)) return send(200, { complete: false, contact });
      const rows = await db(`preview_sessions?token_hash=eq.${digest(token)}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&select=expires_at&limit=1`);
      return send(200, { complete: rows.length === 1, contact,
        validForMs: rows.length === 1 ? Math.max(0, Date.parse(rows[0].expires_at) - Date.now()) : 0 });
    }
    const origin = `${local ? 'http' : 'https'}://${req.headers.host}`;
    if (req.headers.origin !== origin) return send(403, { error: 'Please submit this form from Simply AI.' });
    if (!String(req.headers['content-type']).startsWith('application/json')) return send(415, { error: 'Unsupported request format.' });
    const serialized = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
    if (Buffer.byteLength(serialized) > 4096) return send(413, { error: 'The submission is too large.' });
    let body;
    try { body = JSON.parse(serialized); } catch { return send(400, { error: 'Please check your form and try again.' }); }
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (email.length > 254 || !validEmail.test(email) || !roles.includes(body?.role)) return send(400, { error: 'Enter a valid email address and choose a visitor category.' });
    if (!contact) return send(503, { error: 'Registration is not open yet. Please try again later.' });
    const token = randomBytes(32).toString('hex');
    // Vercel supplies the trusted client address. Never retain the raw value.
    const address = String(req.headers['x-vercel-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
    const bucket = createHmac('sha256', secret).update(address).digest('hex');
    const accepted = await db('rpc/register_preview_visitor', { method: 'POST', body: JSON.stringify({
      p_email: email, p_role: body.role, p_consent: consentVersion,
      p_token_hash: digest(token), p_bucket_hash: bucket,
    }) });
    if (!accepted) { res.setHeader('Retry-After', '900'); return send(429, { error: 'Too many attempts. Please wait 15 minutes before trying again.' }); }
    res.setHeader('Set-Cookie', `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${local ? '' : '; Secure'}`);
    return send(200, { complete: true });
  } catch {
    // Deliberately do not log request bodies, database responses or credentials.
    return send(503, { error: 'We could not save your information. Please try again.' });
  }
}
