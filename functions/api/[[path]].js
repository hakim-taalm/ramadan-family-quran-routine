/* Family sync API for Noor Hakim / Ramadan Family Quran Routine v3.
   Shared storage: Cloudflare KV (binding FAMILY_KV) or D1 (binding FAMILY_DB).
   One JSON document per family code. */

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_EVENTS = 80;
const MAX_CHILDREN = 12;
const MAX_NAME = 20;
const MAX_MESSAGE = 120;
const MAX_DETAIL = 40;
const TYPES = new Set(['quran', 'pray', 'message']);

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
const fail = (error, status) => json({ error }, status);

function randomCode(n = 6) {
  const bytes = new Uint8Array(n);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < n; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}
const randomId = () => 'c' + Array.from(crypto.getRandomValues(new Uint8Array(6))).map(b => b.toString(16).padStart(2, '0')).join('');

function kvStore(kv) {
  return {
    kind: 'kv',
    async get(code) {
      const raw = await kv.get('family:' + code);
      if (!raw) return null;
      try { return JSON.parse(raw); } catch (e) { return null; }
    },
    async put(code, doc) { await kv.put('family:' + code, JSON.stringify(doc)); },
  };
}

function d1Store(db) {
  return {
    kind: 'd1',
    async get(code) {
      const row = await db.prepare('SELECT doc FROM families WHERE code = ?1').bind(code).first();
      if (!row || !row.doc) return null;
      try { return JSON.parse(row.doc); } catch (e) { return null; }
    },
    async put(code, doc) {
      await db.prepare('INSERT INTO families (code, doc, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(code) DO UPDATE SET doc = ?2, updated_at = ?3')
        .bind(code, JSON.stringify(doc), new Date().toISOString()).run();
    },
  };
}

function pickStore(env) {
  if (env && env.FAMILY_KV) return kvStore(env.FAMILY_KV);
  if (env && env.FAMILY_DB) return d1Store(env.FAMILY_DB);
  return null;
}

async function body(request) {
  try { return await request.json(); } catch (e) { return {}; }
}
const clean = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);

/* ---------- Quran Foundation Content API proxy ----------
   The client secret never leaves the worker. The browser calls /api/qf/<v4 path>;
   we attach an OAuth2 client-credentials token and the x-client-id header. */
const QF_BASE = {
  prelive: 'https://apis-prelive.quran.foundation',
  production: 'https://apis.quran.foundation',
};
const QF_TOKEN_URL = {
  prelive: 'https://prelive-oauth2.quran.foundation/oauth2/token',
  production: 'https://oauth2.quran.foundation/oauth2/token',
};
let qfMemo = { token: '', exp: 0 };

async function qfToken(env, kv) {
  const now = Date.now();
  if (qfMemo.token && qfMemo.exp > now + 30000) return qfMemo.token;
  if (kv) {
    try {
      const raw = await kv.get('qf:token');
      if (raw) {
        const o = JSON.parse(raw);
        if (o.token && o.exp > now + 30000) { qfMemo = o; return o.token; }
      }
    } catch (e) {}
  }
  const envName = env.QF_ENV === 'production' ? 'production' : 'prelive';
  const basic = btoa((env.QF_CLIENT_ID || '') + ':' + (env.QF_CLIENT_SECRET || ''));
  const scopes = env.QF_SCOPE ? [env.QF_SCOPE] : ['content', 'content.quran.read content.tafsirs.read content.audio.read content.metadata.read'];
  let lastErr = 'token_failed';
  for (const scope of scopes) {
    const res = await fetch(QF_TOKEN_URL[envName], {
      method: 'POST',
      headers: { authorization: 'Basic ' + basic, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'client_credentials', scope }),
    });
    const text = await res.text();
    if (!res.ok) { lastErr = 'token_' + res.status + ':' + text.slice(0, 160); continue; }
    let data = {};
    try { data = JSON.parse(text); } catch (e) { lastErr = 'token_bad_json'; continue; }
    if (!data.access_token) { lastErr = 'token_no_access_token'; continue; }
    const ttl = Math.max(60, Number(data.expires_in || 3600) - 60);
    qfMemo = { token: data.access_token, exp: Date.now() + ttl * 1000 };
    if (kv) { try { await kv.put('qf:token', JSON.stringify(qfMemo), { expirationTtl: ttl }); } catch (e) {} }
    return qfMemo.token;
  }
  throw new Error(lastErr);
}

async function qfProxy(env, path, search) {
  if (!env.QF_CLIENT_ID || !env.QF_CLIENT_SECRET) return fail('quran_not_configured', 503);
  const envName = env.QF_ENV === 'production' ? 'production' : 'prelive';
  const url = QF_BASE[envName] + '/content/api/v4/' + path + (search || '');
  const kv = env.FAMILY_KV || null;
  const call = token => fetch(url, { headers: { 'x-auth-token': token, 'x-client-id': env.QF_CLIENT_ID } });
  let token;
  try { token = await qfToken(env, kv); } catch (e) { return fail(String(e.message || e), 502); }
  let res = await call(token);
  if (res.status === 401) {
    qfMemo = { token: '', exp: 0 };
    try { token = await qfToken(env, kv); } catch (e) { return fail(String(e.message || e), 502); }
    res = await call(token);
  }
  const text = await res.text();
  return new Response(text, {
    status: res.status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': res.ok ? 'public, max-age=600' : 'no-store',
      'x-quran-source': 'foundation-' + envName,
    },
  });
}


export async function onRequest(context) {
  const { request, env, params } = context;
  const store = pickStore(env);
  const seg = Array.isArray(params.path) ? params.path : (params.path ? String(params.path).split('/') : []);
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') return new Response(null, { status: 204, headers: { allow: 'GET,POST,OPTIONS' } });

  if (seg[0] === 'health') return json({ ok: true, storage: store ? store.kind : 'none' });
  if (seg[0] === 'qf') return qfProxy(env, seg.slice(1).join('/'), new URL(request.url).search);
  if (seg[0] !== 'family') return fail('not_found', 404);

  if (!store) return fail('storage_unavailable', 503);

  /* POST /api/family  → create a family code */
  if (seg.length === 1) {
    if (method !== 'POST') return fail('method_not_allowed', 405);
    const data = await body(request);
    let code = '';
    for (let i = 0; i < 6; i++) {
      const candidate = randomCode(6);
      if (!(await store.get(candidate))) { code = candidate; break; }
    }
    if (!code) return fail('code_generation_failed', 500);
    const doc = {
      code,
      familyName: clean(data.name, 28),
      createdAt: new Date().toISOString(),
      children: [],
      events: [],
      message: null,
    };
    await store.put(code, doc);
    return json({ code: doc.code, familyName: doc.familyName });
  }

  const code = String(seg[1] || '').toUpperCase();
  if (!/^[A-Z0-9]{4,10}$/.test(code)) return fail('bad_code', 400);

  /* GET /api/family/:code → family state */
  if (seg.length === 2) {
    if (method !== 'GET') return fail('method_not_allowed', 405);
    const doc = await store.get(code);
    if (!doc) return fail('not_found', 404);
    return json(doc);
  }

  const action = seg[2];
  const doc = await store.get(code);
  if (!doc) return fail('not_found', 404);

  /* POST /api/family/:code/join */
  if (action === 'join') {
    if (method !== 'POST') return fail('method_not_allowed', 405);
    const data = await body(request);
    const name = clean(data.name, MAX_NAME);
    if (!name) return fail('bad_name', 400);
    if (doc.children.length >= MAX_CHILDREN) return fail('family_full', 409);
    const child = { id: randomId(), name, joinedAt: new Date().toISOString() };
    doc.children.push(child);
    await store.put(code, doc);
    return json({ code: doc.code, childId: child.id, name: child.name });
  }

  /* POST /api/family/:code/event */
  if (action === 'event') {
    if (method !== 'POST') return fail('method_not_allowed', 405);
    const data = await body(request);
    const child = doc.children.find(c => c.id === data.childId);
    if (!child) return fail('unknown_child', 404);
    const type = String(data.type || '');
    if (!TYPES.has(type)) return fail('bad_type', 400);
    doc.events.push({
      childId: child.id,
      type,
      detail: clean(data.detail, MAX_DETAIL),
      at: new Date().toISOString(),
    });
    if (doc.events.length > MAX_EVENTS) doc.events = doc.events.slice(-MAX_EVENTS);
    await store.put(code, doc);
    return json({ ok: true, count: doc.events.filter(e => e.childId === child.id).length });
  }

  /* POST /api/family/:code/message */
  if (action === 'message') {
    if (method !== 'POST') return fail('method_not_allowed', 405);
    const data = await body(request);
    const text = clean(data.text, MAX_MESSAGE);
    if (!text) return fail('bad_message', 400);
    doc.message = { text, at: new Date().toISOString() };
    await store.put(code, doc);
    return json({ ok: true, message: doc.message });
  }

  return fail('not_found', 404);
}

// build 1796950457

// build 1796950936

// build 1796951110

// build 1796951260

// build 1796951318

// build 1796951770

// build 1796951792

// build 1796951874

// build 1796951909

// build 1796952113

// build 1796952132

// build 1796952333

// build 1796952361

// build 1796952405

// build 1796952459

// build 1796952763

// build 1796952787

// build 1796952820

// build 1796952842

// build 1796952872

// build 1796953063

// build 1796953126

// build 1796953176

// build 1796953220

// build 1796953278

// build 1796953789

// build 1796953823

// build 1796975992

// build 1796976666

// build 1796977422

// build 1796977667

// build 1796983811

// build 1796983868

// build 1796984172

// build 1796984191

// build 1796984491

// build 1796984519

// build 1797007070

// Companion release: preserve the Pages Functions bundle.
