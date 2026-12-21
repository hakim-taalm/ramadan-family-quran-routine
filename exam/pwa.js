// تسجيل عامل الخدمة + تحميل ملفات الموديل للاستخدام أوفلاين.
const MODEL_BASE = 'https://huggingface.co/Abdou/quran-asr-small/resolve/main';
const WASM_BASE = 'https://cdn.jsdelivr.net/npm/speech-asr@1.1.6/src/lib';
const MODEL_FILES = ['model.int8.onnx', 'tokens.txt'];
const WASM_FILES = ['sherpa-onnx-asr.js', 'sherpa-onnx-wasm-main-asr.js'];
const FLAG = 'tasmee.offlineReady';

let deferredPrompt = null;
let installed = false;
const listeners = new Set();
const emit = () => { listeners.forEach((cb) => { try { cb(); } catch (e) { /* تجاهل */ } }); };

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installed = true;
    emit();
  });
}

export function isStandalone() {
  try {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  } catch (e) { return false; }
}

export function canInstall() { return !!deferredPrompt && !isStandalone() && !installed; }
export function isInstalled() { return installed || isStandalone(); }
export function onInstallChange(cb) { listeners.add(cb); }

export async function promptInstall() {
  if (!deferredPrompt) return false;
  try {
    deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    deferredPrompt = null;
    emit();
    return res && res.outcome === 'accepted';
  } catch (e) {
    deferredPrompt = null;
    emit();
    return false;
  }
}

export function registerPWA() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
}

export function isOfflineReady() {
  try { return localStorage.getItem(FLAG) === '1'; } catch (e) { return false; }
}

const MODEL_CHECK = [
  `${MODEL_BASE}/model.int8.onnx`,
  `${MODEL_BASE}/tokens.txt`,
];

// مش بنصدّق العلم لوحده: بنتأكد إن ملفات الموديل فعلًا في الكاش.
// لو الكاش اتمسح (تخزين المتصفح اتملى أو المستخدم مسح بيانات الموقع) بنشيل العلم.
export async function verifyOffline() {
  let ok = false;
  let bytes = 0;
  try {
    const cache = await caches.open(RUNTIME_CACHE);
    const model = await cache.match(new Request(MODEL_CHECK[0], { mode: 'cors', credentials: 'omit' }), { ignoreVary: true })
      || await cache.match(MODEL_CHECK[0], { ignoreVary: true });
    const tokens = await cache.match(new Request(MODEL_CHECK[1], { mode: 'cors', credentials: 'omit' }), { ignoreVary: true })
      || await cache.match(MODEL_CHECK[1], { ignoreVary: true });
    if (model && tokens) {
      bytes = (await model.blob()).size;
      ok = bytes > 30 * 1024 * 1024;
    }
  } catch (e) { ok = false; }
  try {
    if (ok) localStorage.setItem(FLAG, '1');
    else localStorage.removeItem(FLAG);
  } catch (e) { /* تجاهل */ }
  return { ok, bytes };
}

// التخزين الدائم: بيمنع المتصفح من مسح الكاش لما الذاكرة تقرّب تمتلي
export async function requestPersist() {
  try {
    if (!navigator.storage || !navigator.storage.persist) return { granted: false, supported: false };
    const already = navigator.storage.persisted ? await navigator.storage.persisted() : false;
    const granted = already || await navigator.storage.persist();
    return { granted, supported: true };
  } catch (e) { return { granted: false, supported: false }; }
}

export async function storageInfo() {
  try {
    if (!navigator.storage || !navigator.storage.estimate) return null;
    const e = await navigator.storage.estimate();
    return { usage: e.usage || 0, quota: e.quota || 0 };
  } catch (e) { return null; }
}

export function isOnline() { return navigator.onLine !== false; }

// تحميل كل اللي محتاجينه أوفلاين: ملفات الموديل + wasm + بيانات القرآن
export async function downloadOffline(onProgress) {
  await requestPersist();
  const list = [
    ...MODEL_FILES.map((f) => ({ url: `${MODEL_BASE}/${f}`, weight: f.endsWith('.onnx') ? 34 : 1 })),
    ...WASM_FILES.map((f) => ({ url: `${WASM_BASE}/${f}`, weight: 1 })),
    { url: '/quran.json', weight: 2 },
  ];
  const total = list.reduce((a, x) => a + x.weight, 0);
  let done = 0;
  for (const item of list) {
    try {
      const res = await fetch(item.url, { cache: 'reload' });
      if (res.body && res.body.getReader) {
        const reader = res.body.getReader();
        while (true) {
          const { done: fin, value } = await reader.read();
          if (fin) break;
          done += (value ? value.length : 0) / (1024 * 1024 * 1);
          if (onProgress) onProgress(Math.min(0.98, done / (total || 1)));
        }
      } else {
        await res.arrayBuffer();
        done += item.weight;
      }
    } catch (e) { /* نكمّل الباقي */ }
    if (onProgress) onProgress(Math.min(0.99, (list.indexOf(item) + 1) / list.length));
  }
  const check = await verifyOffline();
  if (onProgress) onProgress(1);
  return check.ok;
}

export async function clearOffline() {
  try { localStorage.removeItem(FLAG); } catch (e) { /* تجاهل */ }
  if (navigator.serviceWorker && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({ type: 'clear-runtime' });
  }
  try {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('tasmee-runtime')).map((k) => caches.delete(k)));
  } catch (e) { /* تجاهل */ }
}

// ---------------------------------------------------------------------------
// صوت سورة كاملة للاستخدام بدون إنترنت.
// كل آية بتتخزن في نفس كاش التشغيل اللي عامل الخدمة بيقرأ منه، عشان تلاوة
// «اقرأ خلف الشيخ» تشتغل أوفلاين من غير أي طلب شبكة.
const RUNTIME_CACHE = 'tasmee-runtime-v1';
const AUDIO_API = 'https://api.quran.com/api/v4';
const AUDIO_BASE = 'https://verses.quran.com/';

// متوسط مقاس آية الحصري (١٢٨ ك.ب/ث) ≈ ١٤٢ كيلوبايت — للتقدير قبل التنزيل
export function surahAudioEstimateMB(ayahCount) {
  return Math.max(1, Math.round((Number(ayahCount) || 0) * 0.21 * 10) / 10);
}

function audioUrlOf(raw) {
  const s = String(raw || '');
  if (!s) return '';
  if (s.startsWith('//')) return 'https:' + s;
  if (/^https?:/i.test(s)) return s;
  return AUDIO_BASE + s.replace(/^\//, '');
}

export async function downloadSurahAudio(surah, ayahCount, reciter = 12, onProgress) {
  const cache = await caches.open(RUNTIME_CACHE);
  const n = Number(ayahCount) || 0;
  const urls = [];
  let saved = 0;
  for (let a = 1; a <= n; a += 1) {
    try {
      const r = await fetch(`${AUDIO_API}/recitations/${reciter}/by_ayah/${surah}:${a}`, { headers: { Accept: 'application/json' } });
      if (r.ok) {
        const d = await r.json();
        const url = audioUrlOf(((d.audio_files || [])[0] || {}).url);
        if (url) {
          const key = new Request(url, { mode: 'cors', credentials: 'omit' });
          const hit = await cache.match(key, { ignoreVary: true });
          if (hit) {
            urls.push(url);
            saved += 1;
          } else {
            const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
            if (res && res.status === 200) {
              await cache.put(key, res.clone()).catch(() => {});
              urls.push(url);
              saved += 1;
            }
          }
        }
      }
    } catch (e) { /* نكمّل باقي الآيات */ }
    if (onProgress) onProgress((a) / Math.max(1, n));
  }
  let bytes = 0;
  for (const u of urls) {
    try {
      const hit = await cache.match(new Request(u, { mode: 'cors', credentials: 'omit' }), { ignoreVary: true });
      if (hit) bytes += (await hit.blob()).size;
    } catch (e) { /* تجاهل */ }
  }
  return { saved, total: n, bytes };
}

export async function surahAudioReady(surah, ayahCount, reciter = 12) {
  try {
    const cache = await caches.open(RUNTIME_CACHE);
    const r = await fetch(`${AUDIO_API}/recitations/${reciter}/by_ayah/${surah}:1`, { headers: { Accept: 'application/json' } });
    if (!r.ok) return false;
    const d = await r.json();
    const url = audioUrlOf(((d.audio_files || [])[0] || {}).url);
    if (!url) return false;
    return !!(await cache.match(new Request(url, { mode: 'cors', credentials: 'omit' }), { ignoreVary: true }));
  } catch (e) { return false; }
}

// تقريب حجم التحميل بالميجا
export const OFFLINE_SIZE_MB = 36;
