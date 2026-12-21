import { buildPushPayload } from '@block65/webcrypto-web-push';

const PREFIX = 'push:sub:';
const SENT = 'push:sent:';
const TIMES = 'push:times:';

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

async function sha256hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function cairoParts(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false
  });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

async function maghribFor(env, dateStr) {
  const cached = await env.FAMILY_KV.get(TIMES + dateStr);
  if (cached) return cached;
  const [y, m, d] = dateStr.split('-');
  const url = `https://api.aladhan.com/v1/timings/${d}-${m}-${y}?latitude=30.0444&longitude=31.2357&method=5`;
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) return null;
  const data = await res.json();
  const raw = data && data.data && data.data.timings && data.data.timings.Maghrib;
  if (!raw) return null;
  const hhmm = String(raw).split(' ')[0].slice(0, 5);
  await env.FAMILY_KV.put(TIMES + dateStr, hhmm, { expirationTtl: 172800 });
  return hhmm;
}

async function sendTo(env, record, payload) {
  const subscription = { endpoint: record.endpoint, keys: record.keys };
  const vapid = {
    subject: env.VAPID_SUBJECT || 'mailto:hello@example.com',
    publicKey: env.VAPID_PUBLIC_KEY,
    privateKey: env.VAPID_PRIVATE_KEY
  };
  const message = { data: payload, options: { ttl: 3600, urgency: 'high' } };
  const built = await buildPushPayload(message, subscription, vapid);
  const res = await fetch(subscription.endpoint, built);
  return res.status;
}

async function listSubs(env) {
  const out = [];
  let cursor;
  do {
    const page = await env.FAMILY_KV.list({ prefix: PREFIX, cursor });
    for (const key of page.keys) {
      const raw = await env.FAMILY_KV.get(key.name);
      if (raw) { try { out.push({ key: key.name, ...JSON.parse(raw) }); } catch (e) {} }
    }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  return out;
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const route = url.pathname.replace(/^\/api\/push\/?/, '').split('/').filter(Boolean)[0] || '';
  const kv = env.FAMILY_KV;
  if (!kv) return json({ error: 'no_storage' }, 503);

  if (route === 'vapid') return json({ key: env.VAPID_PUBLIC_KEY || '' });

  if (route === 'subscribe') {
    if (request.method !== 'POST') return json({ error: 'method' }, 405);
    const body = await request.json().catch(() => null);
    const sub = body && body.subscription;
    if (!sub || !sub.endpoint || !sub.keys) return json({ error: 'bad_subscription' }, 400);
    const id = await sha256hex(sub.endpoint);
    const record = {
      endpoint: sub.endpoint,
      keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
      tz: body.tz || 'Africa/Cairo',
      lang: body.lang || 'ar',
      ua: (request.headers.get('user-agent') || '').slice(0, 120),
      created: Date.now()
    };
    await kv.put(PREFIX + id, JSON.stringify(record));
    return json({ ok: true, id });
  }

  if (route === 'unsubscribe') {
    if (request.method !== 'POST') return json({ error: 'method' }, 405);
    const body = await request.json().catch(() => null);
    if (!body || !body.endpoint) return json({ error: 'bad_request' }, 400);
    await kv.delete(PREFIX + (await sha256hex(body.endpoint)));
    return json({ ok: true });
  }

  if (route === 'status') {
    const subs = await listSubs(env);
    const { date, time } = cairoParts();
    const maghrib = await maghribFor(env, date);
    const lastrun = await kv.get('push:lastrun');
    return json({ lastrun, subscriptions: subs.length, now: `${date} ${time}`, maghrib, token_ok: url.searchParams.get('token') === env.PUSH_RUN_TOKEN, env: { subject: env.VAPID_SUBJECT || null, pub: env.VAPID_PUBLIC_KEY ? env.VAPID_PUBLIC_KEY.slice(0, 8) : null, priv: env.VAPID_PRIVATE_KEY ? 'set' : null, kv: !!env.FAMILY_KV } });
  }

  if (route === 'test-self') {
    if (request.method !== 'POST') return json({ error: 'method' }, 405);
    const body = await request.json().catch(() => null);
    if (!body || !body.endpoint) return json({ error: 'bad_request' }, 400);
    const id = await sha256hex(body.endpoint);
    const raw = await kv.get(PREFIX + id);
    if (!raw) return json({ error: 'not_subscribed' }, 404);
    const record = JSON.parse(raw);
    const en = body.lang === 'en';
    const payload = en
      ? { title: 'Test notification from Noor Hakim', body: 'If this arrived with the app closed, web push is working.', url: '/#mother', lang: 'en', dir: 'ltr', tag: 'noor-test' }
      : { title: 'إشعار تجريبي من نور حكيم', body: 'إذا وصل هذا الإشعار والتطبيق مغلق، فالإشعارات تعمل.', url: '/#mother', lang: 'ar', dir: 'rtl', tag: 'noor-test' };
    const status = await sendTo(env, record, payload);
    return json({ ok: status >= 200 && status < 300, status });
  }

  if (route === 'test') {
    if (url.searchParams.get('token') !== env.PUSH_RUN_TOKEN) return json({ error: 'forbidden' }, 403);
    const subs = await listSubs(env);
    const payload = {
      title: 'إشعار تجريبي من نور حكيم',
      body: 'إذا وصل هذا الإشعار والتطبيق مغلق، فالإشعارات تعمل.',
      url: '/#mother',
      lang: 'ar',
      dir: 'rtl',
      tag: 'noor-test'
    };
    const results = [];
    for (const s of subs) {
      try { results.push({ id: s.key.slice(-8), status: await sendTo(env, s, payload) }); }
      catch (e) { results.push({ id: s.key.slice(-8), error: String(e && e.message || e).slice(0, 120) }); }
    }
    return json({ sent: results.length, results });
  }

  if (route === 'run') {
    if (url.searchParams.get('token') !== env.PUSH_RUN_TOKEN) return json({ error: 'forbidden' }, 403);
    const { date, time } = cairoParts();
    const maghrib = await maghribFor(env, date);
    await kv.put('push:lastrun', JSON.stringify({ at: new Date().toISOString(), date, now: time, maghrib }), { expirationTtl: 86400 });
    if (!maghrib) return json({ ok: false, reason: 'no_maghrib', date, now: time });
    const [mh, mm] = maghrib.split(':').map(Number);
    const [nh, nm] = time.split(':').map(Number);
    const diff = (nh * 60 + nm) - (mh * 60 + mm);
    const force = url.searchParams.get('force') === '1';
    if (!force && (diff < 0 || diff > 10)) return json({ ok: true, skipped: true, maghrib, now: time, diff });

    const subs = await listSubs(env);
    const results = [];
    for (const s of subs) {
      const sentKey = SENT + date + ':' + s.key;
      if (await kv.get(sentKey)) { results.push({ id: s.key.slice(-8), skipped: 'already_sent' }); continue; }
      const payload = s.lang === 'en'
        ? { title: 'Maghrib is here', body: 'Time to break the fast. Open Noor Hakim and light the lantern together.', url: '/#mother', lang: 'en', dir: 'ltr', tag: 'noor-maghrib' }
        : { title: 'حان وقت المغرب', body: 'حان وقت الإفطار. افتح نور حكيم وأضئ الفانوس.', url: '/#mother', lang: 'ar', dir: 'rtl', tag: 'noor-maghrib' };
      try {
        const status = await sendTo(env, s, payload);
        if (status === 404 || status === 410) { await kv.delete(s.key); results.push({ id: s.key.slice(-8), removed: status }); continue; }
        await kv.put(sentKey, '1', { expirationTtl: 172800 });
        results.push({ id: s.key.slice(-8), status });
      } catch (e) {
        results.push({ id: s.key.slice(-8), error: String(e && e.message || e).slice(0, 120) });
      }
    }
    return json({ ok: true, maghrib, now: time, sent: results.length, results });
  }

  return json({ error: 'not_found', routes: ['vapid', 'subscribe', 'unsubscribe', 'status', 'test', 'run'] }, 404);
}
