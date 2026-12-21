// عبارات بتتقال حوالين التسميع ومش جزء من الآيات: البسملة والاستعاذة في الأول،
// و«صدق الله العظيم» في الآخر. بتتشال قبل التصحيح عشان متبقاش «كلمات زيادة»
// تنقص درجة الطفل، وعشان متزحلقش محاذاة أول آية أو آخرها.
// (البسملة كمان match.js بيشيلها، وده احتياط إضافي لصفحة الامتحان.)

import { normalize } from '/match.js?v=7.20';

const LEAD = [
  ['بسم', 'الله', 'الرحمن', 'الرحيم'],
  ['اعوذ', 'بالله', 'من', 'الشيطان', 'الرجيم'],
];

const TAIL = [
  ['صدق', 'الله', 'العظيم'],
  ['تمت'],
];

function lev(a, b) {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i += 1) {
    const cur = [i];
    for (let j = 1; j <= n; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

const same = (a, b) => {
  if (a === b) return true;
  const L = Math.max(a.length, b.length);
  if (!L) return false;
  return 1 - lev(a, b) / L >= 0.8;
};

function startsWith(tokens, phrase) {
  if (tokens.length < phrase.length) return false;
  return phrase.every((w, i) => same(tokens[i], w));
}

function endsWith(tokens, phrase) {
  if (tokens.length < phrase.length) return false;
  const off = tokens.length - phrase.length;
  return phrase.every((w, i) => same(tokens[off + i], w));
}

const BASMALA = ['بسم', 'الله', 'الرحمن', 'الرحيم'];

// البسملة لو هي أول آية في النطاق (الفاتحة) والطفل مقالش: مش بنحاسب عليها.
// في العرف التعليمي هي مقدمة مش آية تُقيَّم، وحسابها بيخسّر الطفل ٤ كلمات مرة واحدة.
export function dropSkippedBasmala(words, heardText) {
  const list = Array.isArray(words) ? words : [];
  if (list.length < 5) return { words: list, skipped: false };
  const head = list.slice(0, 4).map((w) => normalize(typeof w === 'string' ? w : (w.u || w.s)));
  const isBasmala = BASMALA.every((b, i) => same(head[i], b));
  if (!isBasmala) return { words: list, skipped: false };
  const hyp = normalize(heardText).split(' ').filter(Boolean);
  const heardBasmala = BASMALA.every((b, i) => same(hyp[i], b));
  if (heardBasmala) return { words: list, skipped: false };
  return { words: list.slice(4), skipped: true };
}

export function stripRitual(text, refWords) {
  let tokens = normalize(text).split(' ').filter(Boolean);
  const ref = (refWords || []).map((w) => normalize(typeof w === 'string' ? w : (w.u || w.s)));
  for (const phrase of LEAD) {
    if (startsWith(tokens, phrase) && !startsWith(ref, phrase)) tokens = tokens.slice(phrase.length);
  }
  for (const phrase of TAIL) {
    if (endsWith(tokens, phrase) && !endsWith(ref, phrase)) tokens = tokens.slice(0, tokens.length - phrase.length);
  }
  return tokens.join(' ');
}
