// مقارنة النص اللي سمعه الموديل بالآية المكتوبة.
// الفكرة: نطبّع العربي في الطرفين، نحاذي الكلمات (مش مقارنة موضعية)،
// وبعدين نحكم على كل كلمة: صح / مش واضحة / غلط / ما اتقالتش.

const MARKS = /[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED\u08D3-\u08FF\u06DD\u0640]/g;

export function normalize(input) {
  let s = String(input || '').normalize('NFC');
  s = s.replace(/\u0670/g, '\u0627');            // الألف الخنجرية → ألف
  s = s.replace(MARKS, '');                       // تشكيل وعلامات المصحف والتطويل
  s = s.replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627'); // آ أ إ ٱ → ا
  s = s.replace(/\u0629/g, '\u0647');             // ة → ه
  s = s.replace(/\u0649/g, '\u064A');             // ى → ي
  s = s.replace(/\u0621/g, '');                   // همزة لوحدها
  s = s.replace(/\u0624/g, '\u0648');
  s = s.replace(/\u0626/g, '\u064A');
  s = s.replace(/[^\u0627-\u064A\s]/g, ' ');
  return s.replace(/\s+/g, ' ').trim();
}

// نفس الكلمة بدون ألفات: بيمسك فروق الرسم العثماني (الرحمن / الرحمان)
export function skeleton(s) {
  return s.replace(/\u0627/g, '');
}

function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = new Array(n + 1);
  let cur = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    cur[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    const t = prev; prev = cur; cur = t;
  }
  return prev[n];
}

export function wordSim(a, b) {
  const A = normalize(a), B = normalize(b);
  if (!A || !B) return 0;
  if (A === B) return 1;
  // نفس الحروف من غير الألفات: الرحمن/الرحمان، الصلحت/الصالحات
  if (skeleton(A) === skeleton(B)) return 0.97;
  const d = lev(A, B);
  const L = Math.max(A.length, B.length);
  // فرق حرف واحد جوه الكلمة مش غلطة من الطفل (الموديل ساعات بيسمعها قريبة)
  if (d === 1 && L >= 3) return 0.9;
  // كلمتين طويلتين بفارق حرفين: قريبة ومش واضحة، مش غلط
  if (d === 2 && L >= 7) return 0.8;
  return 1 - d / L;
}

const BASMALA = ['بسم', 'الله', 'الرحمن', 'الرحيم'];

function prepHyp(hypText, refTokens) {
  let toks = normalize(hypText).split(' ').filter(Boolean);
  // الطفل بيعيد الكلمة وهو بيتلخبط: نقلل التكرار المتتالي
  const out = [];
  for (const t of toks) if (out[out.length - 1] !== t) out.push(t);
  // البسملة عادة قبل السورة: نشيلها لو الآية نفسها مش بادئة بيها
  const startsWithBasmala = refTokens.length >= 4 && BASMALA.every((w, i) => wordSim(refTokens[i], w) >= 0.85);
  if (!startsWithBasmala && out.length >= 4) {
    const head = out.slice(0, 4);
    const matches = head.filter((w, i) => wordSim(BASMALA[i], w) >= 0.75).length;
    if (matches >= 3) toks = out.slice(4);
    else toks = out;
  } else toks = out;
  return toks;
}

// محاذاة Needleman-Wunsch: مطابقة / استبدال / حذف / إضافة
export function align(refTokens, hypTokens) {
  const m = refTokens.length, n = hypTokens.length;
  const sim = [];
  for (let i = 0; i < m; i++) {
    sim.push([]);
    for (let j = 0; j < n; j++) sim[i].push(wordSim(refTokens[i], hypTokens[j]));
  }
  const DEL = 1.0, INS = 1.0;
  const dp = Array.from({ length: m + 1 }, () => new Float64Array(n + 1));
  const bt = Array.from({ length: m + 1 }, () => new Uint8Array(n + 1));
  for (let i = 1; i <= m; i++) { dp[i][0] = dp[i - 1][0] + DEL; bt[i][0] = 1; }
  for (let j = 1; j <= n; j++) { dp[0][j] = dp[0][j - 1] + INS; bt[0][j] = 2; }
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const sub = dp[i - 1][j - 1] + (1 - sim[i - 1][j - 1]);
      const del = dp[i - 1][j] + DEL;
      const ins = dp[i][j - 1] + INS;
      let best = sub, dir = 0;
      if (del < best) { best = del; dir = 1; }
      if (ins < best) { best = ins; dir = 2; }
      dp[i][j] = best; bt[i][j] = dir;
    }
  }
  const pairs = new Array(m).fill(null);
  let i = m, j = n;
  while (i > 0 || j > 0) {
    const dir = bt[i][j];
    if (i > 0 && j > 0 && dir === 0) { pairs[i - 1] = { hypIndex: j - 1, sim: sim[i - 1][j - 1] }; i--; j--; }
    else if (i > 0 && (j === 0 || dir === 1)) { pairs[i - 1] = null; i--; }
    else { j--; }
  }
  return pairs;
}

export const STATUS = { correct: 'صح', unclear: 'مش واضحة', wrong: 'غلط', missing: 'ما اتقالتش' };

// عتبة الكلمة الصح: 0.85 (فرق حرف في كلمة ٤ حروف وأكثر)
// الموديل ساعات بيوصل كلمتين في كلمة واحدة (بسمالله): نفصلها لو النصين كلمات من السورة
function splitJoined(tokens, refSet) {
  const out = [];
  for (const t of tokens) {
    if (refSet.has(t) || t.length < 6) { out.push(t); continue; }
    let done = false;
    for (let k = 2; k <= t.length - 2; k++) {
      const a = t.slice(0, k), b = t.slice(k);
      if (refSet.has(a) && refSet.has(b)) { out.push(a, b); done = true; break; }
    }
    if (!done) out.push(t);
  }
  return out;
}

export function scoreVerse(refWords, hypText, opts = {}) {
  const good = opts.good ?? 0.85;
  const vague = opts.vague ?? 0.55;
  const refTokens = refWords.map((w) => normalize(typeof w === 'string' ? w : w.u || w.s));
  const refSet = new Set(refTokens);
  const hypTokens = splitJoined(prepHyp(hypText, refTokens), refSet);
  const pairs = align(refTokens, hypTokens);

  let correct = 0, unclear = 0, wrong = 0, missing = 0;
  const words = refWords.map((w, idx) => {
    const p = pairs[idx];
    const text = typeof w === 'string' ? w : w.u;
    if (!p) { missing++; return { text, status: 'missing', sim: 0, heard: '' }; }
    const heard = hypTokens[p.hypIndex] || '';
    let status;
    if (p.sim >= good) { status = 'correct'; correct++; }
    else if (p.sim >= vague) { status = 'unclear'; unclear++; }
    else { status = 'wrong'; wrong++; }
    return { text, status, sim: p.sim, heard, hypIndex: p.hypIndex };
  });

  // الكلام اللى اتسمع ومش من الآية: كان بيتشال خالص، فكانت الزيادة ببلاش
  const used = new Set();
  pairs.forEach((p) => { if (p) used.add(p.hypIndex); });
  const extras = [];
  for (let j = 0; j < hypTokens.length; j += 1) if (!used.has(j)) extras.push(hypTokens[j]);

  const total = refWords.length || 1;
  // الزيادة بتدخل المقام مرة واحدة بس: مش بنعلّم كلمة من الآية غلط بسببها كمان
  const ratio = correct / (total + extras.length);
  return {
    words, correct, unclear, wrong, missing, total,
    extras,
    ratio,
    percent: Math.round(ratio * 100),
    // نسبة الآية لوحدها من غير خصم الزيادة (بتتستخدم فى معرفة الآية اللى اتقرت)
    percentRef: Math.round((correct / total) * 100),
    pass: ratio >= (opts.threshold ?? 0.8),
    hypTokens, hypIndexes: pairs.map((p) => (p ? p.hypIndex : -1)),
  };
}

