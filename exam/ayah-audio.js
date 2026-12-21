// رابط تلاوة الآية من Quran.com (مؤسسة القرآن) — مستخدم في التلاوة التلقائية.
const API = 'https://api.quran.com/api/v4';
const AUDIO_BASE = 'https://verses.quran.com/';
const cache = new Map();

export async function ayahAudioUrl(surah, ayah, reciter = 12) {
  const key = `${reciter}:${surah}:${ayah}`;
  if (cache.has(key)) return cache.get(key);
  const res = await fetch(`${API}/recitations/${reciter}/by_ayah/${surah}:${ayah}`, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const data = await res.json();
  const f = (data.audio_files || [])[0];
  if (!f || !f.url) throw new Error('لا يوجد تسجيل لهذه الآية');
  const raw = String(f.url);
  const url = raw.startsWith('//') ? 'https:' + raw
    : (/^https?:/i.test(raw) ? raw : AUDIO_BASE + raw.replace(/^\//, ''));
  cache.set(key, url);
  return url;
}
