// صفحة «تلاوة»: الطالب يختار السورة والآيات، يشوفها، ويقرأ — والنظام يلوّن الكلمات
// وهو بيقرأ (صح / مش واضحة / غلط / لم تُقرأ). تدريب مش امتحان: مفيش درجة نجاح ولا شهادة
// ولا حفظ في قاعدة البيانات. بتستخدم نفس محرك المطابقة ونفس مسار التسجيل المُصلَح.

import { scoreVerse } from '/match.js?v=7.20';
import { stripRitual } from '/exam/ritual.js?v=7.20';
import { createEngine } from '/exam/asr.js?v=7.58';
import { ayahs, wordCount, wordCountAcc, correctWords, extraWords, pct } from '/exam/ar-count.js?v=7.58';
import { listenBadge } from '/exam/listen-badge.js?v=7.58';
import { backButton } from '/exam/back-btn.js?v=7.58';
import { navBar } from '/exam/nav-bar.js?v=7.58';
import { registerPWA } from '/exam/pwa.js?v=7.58';
registerPWA();
import { ayahAudioUrl } from '/exam/ayah-audio.js?v=7.58';
import { growthMeter } from '/exam/growth.js?v=7.58';

const LIVE_GROWTH_CAP = 4.3;
const PARAMS = new URLSearchParams(location.search); // أثناء القراءة بتوصل لحد ما قبل التفتّح الكامل
const $ = (s) => document.querySelector(s);
const ar = (v) => String(v).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);

let backUI = null;
const state = {
  quran: null,
  surah: 1,
  from: 1,
  to: 7,
  flat: [],
  spans: [],
  engine: null,
  timerId: 0,
  meterId: 0,
  startedAt: 0,
  busy: false,
  auto: false,
  autoHeard: [],
  repeat: 1,
  autoAbort: false,
  ready: false,
  micLive: false,
  embed: false,
};

function show(id) {
  document.querySelectorAll('.scr').forEach((el) => el.classList.toggle('on', el.id === id));
  window.scrollTo(0, 0);
  if (backUI) backUI.setVisible(id === 's-read' || id === 's-done');
}

// رجوع لاختيار السورة/الآيات: بيوقف الميك لو التسجيل شغال، ويسأل تأكيد،
// وبيسيب الاختيار اللي قبل كده زي ما هو.
function goBack() {
  if (state.busy && state.auto) {
    if (!window.confirm('التلاوة شغالة. توقف وترجع لاختيار السورة؟')) return;
    state.autoAbort = true;
    try { state.engine.close(); } catch (e) { /* تجاهل */ }
    if (state.listenUI) state.listenUI.hide();
    state.busy = false;
    show('s-pick');
    return;
  }
  if (state.busy && state.engine) {
    if (!window.confirm('التسجيل شغال. توقف التسجيل وترجع لاختيار السورة؟')) return;
    try { clearInterval(state.timerId); } catch (e) { /* تجاهل */ }
    try { state.engine.stop(); } catch (e) { /* تجاهل */ }
    try { state.engine.close(); } catch (e) { /* تجاهل */ }
    state.busy = false;
    if (state.listenUI) state.listenUI.hide();
  }
  show('s-pick');
}

function fail(msg) {
  $('#errBox').textContent = msg;
  show('s-error');
}

navBar('tilawa');
backUI = backButton(goBack);

async function loadQuran() {
  const res = await fetch('/quran.json', { cache: 'force-cache' });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}

const versesOf = (n) => (state.quran && state.quran.s && state.quran.s[n - 1]) || [];

function fillSurahs() {
  const sel = $('#surah');
  sel.innerHTML = state.quran.n.map((name, i) => `<option value="${i + 1}">${name} · ${ar(i + 1)}</option>`).join('');
  sel.value = '1';
}

function fillAyahs() {
  const count = versesOf(Number($('#surah').value)).length || 1;
  const opts = Array.from({ length: count }, (_, i) => `<option value="${i + 1}">${ar(i + 1)}</option>`).join('');
  $('#fromA').innerHTML = opts;
  $('#toA').innerHTML = opts;
  $('#fromA').value = '1';
  $('#toA').value = String(count);
  updateInfo();
}

function readRange() {
  const n = Number($('#surah').value);
  let from = Number($('#fromA').value);
  let to = Number($('#toA').value);
  if (from > to) { const t = from; from = to; to = t; }
  return { n, from, to };
}

function updateInfo() {
  const { n, from, to } = readRange();
  const count = versesOf(n).length || 1;
  const words = buildFlat(n, from, to).length;
  $('#rangeInfo').textContent = `السورة ${state.quran.n[n - 1]} فيها ${ayahs(count)} · ستقرأ ${wordCountAcc(words)}.`;
}

function buildFlat(n, from, to) {
  const out = [];
  const vs = versesOf(n);
  for (let a = from; a <= to && a <= vs.length; a += 1) {
    const text = vs[a - 1] || '';
    text.split(/\s+/).filter(Boolean).forEach((w) => out.push({ u: w, s: w, ayah: a }));
  }
  return out;
}

function renderVerses(target, flat, interactive) {
  const vs = versesOf(state.surah);
  let html = '';
  let idx = 0;
  for (let a = state.from; a <= state.to; a += 1) {
    const words = (vs[a - 1] || '').split(/\s+/).filter(Boolean);
    html += `<div class="ayah" data-ayah="${a}">`;
    words.forEach((w) => {
      html += `<span class="word" data-i="${idx}" data-ayah="${a}">${w}</span> `;
      idx += 1;
    });
    html += `<span class="an">${ar(a)}</span></div>`;
  }
  target.innerHTML = html;
  return [...target.querySelectorAll('.word')];
}

function paint(score) {
  // لو لسه مسمعناش نص كفاية، منلوّنش حاجة (بدل ما كل الكلمات تبان حمرا وهي لسه لم تُقرأ)
  const heardCount = score.words.filter((w) => w.status !== 'missing').length;
  if (heardCount < Math.max(1, Math.floor(score.words.length * 0.15))) return;
  // بنلوّن بس الكلمات اللي وصلها السماع، والباقي بيفضل زي ما هو
  let lastHeard = -1;
  score.words.forEach((w, i) => { if (w.status !== 'missing') lastHeard = i; });
  state.spans.forEach((sp, i) => {
    if (i > lastHeard) return;
    const w = score.words[i];
    if (!w) return;
    sp.className = 'word ' + ({ correct: 'c', unclear: 'u', wrong: 'w', missing: 'm' }[w.status] || '');
  });
  // آخر كلمة اتسمعت = مؤشر «إنت هنا»
  let last = -1;
  score.words.forEach((w, i) => { if (w.status !== 'missing') last = i; });
  state.spans.forEach((sp, i) => sp.classList.toggle('now', i === last + 1));
  if (last >= 0 && state.spans[last]) {
    const el = state.spans[last];
    const box = $('#ayahs');
    if (el.offsetTop > box.scrollTop + box.clientHeight - 80) box.scrollTop = el.offsetTop - 80;
  }
}

async function prepare() {
  const { n, from, to } = readRange();
  state.surah = n;
  state.from = from;
  state.to = to;
  state.flat = buildFlat(n, from, to);
  if (!state.flat.length) return fail('لا توجد آيات في هذا النطاق.');

  const btn = $('#go');
  btn.disabled = true;
  btn.textContent = 'جارٍ التجهيز…';
  try {
    if (!state.engine) {
      state.engine = createEngine({
        modelBase: window.__MODEL_BASE_URL,
        files: window.__MODEL_FILES,
        wasmBase: window.__WASM_BASE_URL,
        chunkSec: 5,
        onProgress: (done, total) => {
          const pct = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
          $('#modelBar').firstElementChild.style.width = pct + '%';
          $('#modelNote').textContent = pct
            ? `جارٍ تحميل محرّك الاستماع… ${ar(pct)}٪ (${ar(Math.round(done / 1048576))} من ${ar(Math.round(total / 1048576))} ميجا)`
            : `جارٍ تحميل محرّك الاستماع… ${ar(Math.round(done / 1048576))} ميجا`;
        },
      });
    }
    show('s-prep');
    await state.engine.openMic();
    startMicMeter();
    await state.engine.loadModel();
    $('#modelBar').firstElementChild.style.width = '100%';
    $('#modelNote').textContent = 'المحرّك جاهز.';
    state.ready = true;
    gateStart();
  } catch (e) {
    const msg = String((e && e.message) || e);
    if (/permission|denied|NotAllowed/i.test(msg)) {
      fail('الميكروفون غير مسموح. اسمح للموقع باستخدامه من إعدادات المتصفح، ثم حاول مرة أخرى.');
    } else {
      fail('تعذّر تجهيز المحرّك: ' + msg);
    }
  } finally {
    btn.disabled = false;
    btn.textContent = 'ابدأ';
  }
}

// زرار «ابدأ» بيفتح لما نشوف مستوى صوت، أو بعد ٤ ثواني لو الدنيا هادية
function gateStart() {
  const go = $('#start');
  if (!go) return;
  go.disabled = true;
  go.textContent = 'جارٍ تجهيز الميكروفون…';
  setTimeout(() => {
    if (state.ready && !state.busy) {
      go.disabled = false;
      go.textContent = 'ابدأ القراءة';
      if (!state.micLive) {
        const t = $('#micState');
        if (t) t.textContent = 'الميكروفون جاهز. اضغط «ابدأ القراءة» واقرأ بصوت واضح.';
      }
    }
  }, 4000);
}

function startMicMeter() {
  if (state.meterId) return;
  const box = document.querySelector('.miccheck');
  const bar = $('#micLevel');
  const txt = $('#micState');
  let loud = 0;
  state.meterId = setInterval(() => {
    const lv = state.engine ? state.engine.level() : 0;
    if (bar) bar.style.width = Math.min(100, Math.round(lv * 500)) + '%';
    if (lv > 0.008) loud += 1;
    if (loud >= 3 && !state.micLive) {
      state.micLive = true;
      if (box) box.classList.add('ok');
      if (txt) txt.textContent = 'الميكروفون يعمل ✓ — اضغط «ابدأ القراءة».';
      if (state.ready) {
        const go = $('#start');
        if (go) { go.disabled = false; go.textContent = 'ابدأ القراءة'; }
      }
    }
  }, 120);
}

function stopMicMeter() {
  if (state.meterId) clearInterval(state.meterId);
  state.meterId = 0;
}

// سجل تشخيصي: متى اتفتح الميك ومتى اتقفل (للقياس في الاختبار)
function autoLog(ev, extra) {
  if (!window.__autoLog) window.__autoLog = [];
  window.__autoLog.push({ t: Math.round(performance.now()), ev, ...(extra || {}) });
}

// تلاوة تلقائية: الشيخ يقرأ، الميك بيتقفل وقتها، وبيفتح في دور الطفل بس،
// والتطبيق بينتقل لوحده للآية اللي بعدها، والنتيجة بتظهر في الآخر.
// تظليل كلمة بكلمة مع صوت الشيخ (تقديري من طول الكلمات — الـAPI مش بيرجّع توقيتات)
let ayahSyncId = 0;
function stopAyahSync() {
  if (ayahSyncId) cancelAnimationFrame(ayahSyncId);
  ayahSyncId = 0;
  document.querySelectorAll('#ayahs .word.said').forEach((el) => el.classList.remove('said'));
}
function startAyahSync(audio, ayahNo) {
  stopAyahSync();
  const spans = [...document.querySelectorAll(`#ayahs .word[data-ayah="${ayahNo}"]`)];
  if (!spans.length) return;
  const weights = spans.map((sp) => Math.max(1, (sp.textContent || '').length));
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const bounds = [];
  let acc = 0;
  weights.forEach((w) => { acc += w; bounds.push(acc / total); });
  const tick = () => {
    const d = audio.duration;
    if (!d || !isFinite(d) || d <= 0) { ayahSyncId = requestAnimationFrame(tick); return; }
    const p = Math.min(1, Math.max(0, audio.currentTime / d));
    let idx = 0;
    while (idx < bounds.length - 1 && p > bounds[idx]) idx += 1;
    for (let i = 0; i < spans.length; i += 1) spans[i].classList.toggle('said', i <= idx);
    if (!audio.paused && !audio.ended) ayahSyncId = requestAnimationFrame(tick);
  };
  ayahSyncId = requestAnimationFrame(tick);
}

async function startAuto() {
  if (!state.engine || state.busy) return;
  state.busy = true;
  state.autoAbort = false;
  state.autoHeard = [];
  state.growth = state.growth || growthMeter($('#autoStatus'));
  state.growth.reset();
  state.growthBase = 0;
  state.attemptsDone = 0;
  state.growth.setScale(1);
  state.spans = renderVerses($('#ayahs'), state.flat, true);
  $('#finish').style.display = 'none';
  show('s-read');
  const status = $('#autoStatus');
  state.listenUI = state.listenUI || listenBadge($('#ayahs'));
  state.startedAt = Date.now();
  state.timerId = setInterval(() => {
    const s = Math.floor((Date.now() - state.startedAt) / 1000);
    $('#timer').textContent = `${ar(Math.floor(s / 60))}:${ar(String(s % 60).padStart(2, '0'))}`;
  }, 500);

  const vs = versesOf(state.surah);
  const ayahsList = [];
  for (let a = state.from; a <= state.to; a += 1) ayahsList.push(a);

  const audio = new Audio();
  audio.preload = 'auto';
  for (const a of ayahsList) {
    if (state.autoAbort) break;
    let best = null;
    for (let k = 1; k <= state.repeat; k += 1) {
    if (state.autoAbort) break;
    // ١) دور الشيخ — الميك مقفول تمامًا
    try { state.engine.close(); } catch (e) { /* تجاهل */ }
    if (state.listenUI) state.listenUI.hide();
    autoLog('mic-closed', { ayah: a });
    status.textContent = state.repeat > 1
      ? `الشيخ يقرأ الآية ${ar(a)} — محاولة ${ar(k)} من ${ar(state.repeat)}…`
      : `الشيخ يقرأ الآية ${ar(a)}…`;
    markCurrentAyah(a);
    try {
      audio.src = await ayahAudioUrl(state.surah, a, 12);
      startAyahSync(audio, a);
      await new Promise((resolve) => {
        let done = false;
        const fin = () => { if (!done) { done = true; resolve(); } };
        audio.onended = () => { autoLog('play-ended', { ayah: a }); fin(); };
        audio.onerror = () => {
          autoLog('play-error', { ayah: a });
          if (navigator.onLine === false) {
            const n = document.querySelector('#audioOfflineNote');
            if (n) n.style.display = '';
          }
          fin();
        };
        audio.play().then(() => {
          const n = document.querySelector('#audioOfflineNote');
          if (n) n.style.display = 'none';
          autoLog('play-start', { ayah: a, dur: Math.round((audio.duration || 0) * 10) / 10 });
          setTimeout(fin, 45000); // سقف أمان لو الصوت ما خلصش
        }).catch(fin);
      });
    } catch (e) { /* لو التلاوة فشلت، بنكمّل بدور الطفل */ }
    stopAyahSync();
    autoLog('play-end', { ayah: a });
    if (state.autoAbort) break;

    // ٢) دور الطفل — الميك بيفتح دلوقتي بس
    status.textContent = state.repeat > 1
      ? `دورك الآن: اقرأ الآية ${ar(a)} — محاولة ${ar(k)} من ${ar(state.repeat)}`
      : `دورك الآن: اقرأ الآية ${ar(a)}`;
    if (state.listenUI) state.listenUI.show();
    let heard = '';
    try {
      await state.engine.openMic();
      autoLog('mic-open', { ayah: a });
      const verseWordsNow = state.flat.filter((w) => w.ayah === a);
      state.engine.onText = (all) => {
        try {
          const sc = scoreVerse(verseWordsNow, stripRitual(all, verseWordsNow), { threshold: 0.8 });
          const spoken = sc.words.filter((w) => w.status !== 'missing').length;
          const ratio = spoken / Math.max(1, sc.words.length);
          if (state.growth) {
            const target = (state.growthBase || 0) + ratio * (LIVE_GROWTH_CAP - (state.growthBase || 0));
            state.growth.atLeast(Math.min(LIVE_GROWTH_CAP, target));
          }
        } catch (e) { /* تجاهل */ }
      };
      state.engine.start();
      const t0 = performance.now();
      let spoken = false;
      let lastLoud = t0;
      await new Promise((resolve) => {
        const iv = setInterval(() => {
          if (state.autoAbort) { clearInterval(iv); resolve(); return; }
          const lv = state.engine.level();
          const now = performance.now();
          if (lv > 0.02) { spoken = true; lastLoud = now; }
          if (!spoken && now - t0 > 10000) { clearInterval(iv); resolve(); return; } // ما قراش خالص
          if (spoken && now - lastLoud > 1200) { clearInterval(iv); resolve(); return; } // سكت → خلص
          if (now - t0 > 30000) { clearInterval(iv); resolve(); return; }
        }, 100);
      });
      heard = await state.engine.stop();
      try { if (state.engine.fullText) heard = state.engine.fullText; } catch (e) { /* تجاهل */ }
    } catch (e) { heard = ''; }
    try { state.engine.close(); } catch (e) { /* تجاهل */ }
    if (state.listenUI) state.listenUI.hide();
    autoLog('mic-closed', { ayah: a, heardLen: (heard || '').length });
    if ((heard || '').trim() && state.growth) {
      state.growthBase = LIVE_GROWTH_CAP;
      state.attemptsDone = (state.attemptsDone || 0) + 1;
      state.growth.bloom();
      state.growth.setScale(1 + Math.min(state.attemptsDone - 1, 4));
    }
    // تلوين الآية بأفضل محاولة لحد دلوقتي
    try {
      const verseWords = state.flat.filter((w) => w.ayah === a);
      const sc = scoreVerse(verseWords, stripRitual(heard || '', verseWords), { threshold: 0.8 });
      if (!best || sc.percentRef > best.percentRef) best = { percentRef: sc.percentRef, heard: heard || '', sc };
      paintAyah(a, best.sc);
    } catch (e) { /* تجاهل */ }
    } // آخر محاولة للآية
    state.autoHeard.push(best ? best.heard : '');
  }

  clearInterval(state.timerId);
  try { audio.pause(); } catch (e) { /* تجاهل */ }
  state.busy = false;
  $('#finish').style.display = '';
  if (state.autoAbort) { show('s-pick'); return; }
  finishAuto();
}

// تلوين آية واحدة في وضع التلاوة التلقائية
function paintAyah(ayahNo, sc) {
  const spans = state.spans.filter((sp) => sp.dataset.ayah === String(ayahNo));
  spans.forEach((sp, i) => {
    const w = sc.words[i];
    if (!w) return;
    sp.className = 'word ' + ({ correct: 'c', unclear: 'u', wrong: 'w', missing: 'm' }[w.status] || '');
  });
}

function markCurrentAyah(ayahNo) {
  document.querySelectorAll('#ayahs .ayah').forEach((el) => {
    el.classList.toggle('current', el.dataset.ayah === String(ayahNo));
  });
}

// النتيجة النهائية بعد آخر آية
// رسم النتيجة — مكان واحد للوضعين، والرقم والنص بيتحسبوا من نفس الكائن
function renderResult(score) {
  const percent = pct(score.correct, score.total);
  $('#scoreNum').innerHTML = `${ar(percent)}<small>٪</small>`;
  $('#scoreSub').textContent = `${correctWords(score.correct)} من ${wordCount(score.total)}`
    + (score.extras.length ? ` · ${extraWords(score.extras.length)}` : '')
    + (score.wrong ? ` · ${ar(score.wrong)} كلمة غير مطابقة` : '')
    + (score.missing ? ` · ${ar(score.missing)} لم تُقرأ` : '');
  $('#words').innerHTML = score.words
    .map((w) => `<span class="${({ correct: 'c', unclear: 'u', wrong: 'w', missing: 'm' })[w.status]}">${w.text}</span>`)
    .join('');
  const done = renderVerses($('#ayahsDone'), state.flat, true);
  done.forEach((sp, i) => {
    const w = score.words[i];
    if (w) sp.className = 'word ' + ({ correct: 'c', unclear: 'u', wrong: 'w', missing: 'm' }[w.status] || '');
  });
  show('s-done');
}

function finishAuto() {
  const clean = stripRitual(state.autoHeard.join(' '), state.flat);
  renderResult(scoreVerse(state.flat, clean, { threshold: 0.8 }));
}

function startReading() {
  if (!state.engine || state.busy) return;
  if (state.auto) return startAuto();
  state.busy = true;
  stopMicMeter();

  state.spans = renderVerses($('#ayahs'), state.flat, true);
  $('#finish').style.display = '';
  $('#autoStatus').textContent = '';
  $('#timer').textContent = '٠:٠٠';
  show('s-read');
  state.listenUI = state.listenUI || listenBadge($('#ayahs'));
  // جوه نور حكيم مؤشر واحد بس: نقطة التسجيل أعلى النص
  if (!state.embed) state.listenUI.show();

  state.engine.onText = (all) => {
    const clean = stripRitual(all, state.flat);
    paint(scoreVerse(state.flat, clean, { threshold: 0.8 }));
  };
  state.engine.start();
  state.startedAt = Date.now();
  state.timerId = setInterval(() => {
    const s = Math.floor((Date.now() - state.startedAt) / 1000);
    $('#timer').textContent = `${ar(Math.floor(s / 60))}:${ar(String(s % 60).padStart(2, '0'))}`;
  }, 500);
}

async function finishReading() {
  if (!state.busy) return;
  state.busy = false;
  $('#finish').disabled = true;
  clearInterval(state.timerId);
  if (state.listenUI) state.listenUI.hide();

  let heard = '';
  const finBtn = $('#finish');
  const finLabel = finBtn ? finBtn.textContent : '';
  if (finBtn) { finBtn.disabled = true; finBtn.textContent = 'جارٍ حساب النتيجة…'; }
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  try { heard = await state.engine.stop(); } catch (e) { heard = ''; }
  try { if (state.engine.fullText) heard = state.engine.fullText; } catch (e) { /* تجاهل */ }
  if (finBtn) { finBtn.disabled = false; finBtn.textContent = finLabel; }
  state.engine.close();

  const clean = stripRitual(heard, state.flat);
  // النسبة = الصح ÷ كلمات النطاق؛ الزيادة ملاحظة لوحدها مش في المقام
  renderResult(scoreVerse(state.flat, clean, { threshold: 0.8 }));
  $('#finish').disabled = false;
}

function wire() {
  const rep = $('#repeat');
  if (rep) {
    const saved = Number(localStorage.getItem('tasmee.repeat') || 1);
    if ([1, 2, 3, 5].includes(saved)) rep.value = String(saved);
    state.repeat = Number(rep.value) || 1;
    rep.addEventListener('change', () => {
      state.repeat = Number(rep.value) || 1;
      try { localStorage.setItem('tasmee.repeat', String(state.repeat)); } catch (e) { /* تجاهل */ }
    });
  }
  // ?mode=free أو ?mode=auto: الوضع مقفول من رابط التاب، ومفيش تبديل
  try {
    const q = new URLSearchParams(location.search).get('mode');
    if (q === 'free' || q === 'auto') {
      state.auto = q === 'auto';
      document.querySelectorAll('#modeRow .mode').forEach((b) => {
        b.classList.toggle('on', (b.dataset.auto === '1') === state.auto);
        b.disabled = true;
      });
      const row = $('#modeRow');
      if (row) row.style.display = 'none';
      // «عدد التكرار» بتاع وضع «اقرأ خلف الشيخ» بس — الوضع الحر بيقرا النطاق مرة واحدة
      const rep = $('#repeatBox');
      if (rep) rep.style.display = state.auto ? '' : 'none';
      try {
        const label = state.auto ? 'اقرأ خلف الشيخ' : 'تلاوة حرة';
        document.title = `${label} · تسميع القرآن من حكيم`;
        const ttl = document.querySelector('.xbar .ttl');
        if (ttl) ttl.innerHTML = `${label}<small>${state.auto ? 'الشيخ يقرأ ثم تقرأ، بدون أزرار' : 'اقرأ ونصحّح لك كلمة بكلمة'}</small>`;
      } catch (e) { /* تجاهل */ }
      const note = $('#modeNote');
      if (note) {
        note.textContent = state.auto
          ? 'يقرأ الشيخ الآية، ثم يُفتح الميكروفون لك لتقرأ بنفسك، ثم ينتقل للآية التالية دون أزرار. النتيجة في الآخر.'
          : 'تقرأ الآيات التي اخترتها، وتُلوَّن الكلمات أثناء القراءة، والنتيجة في الآخر.';
      }
    }
  } catch (e) { /* تجاهل */ }
  document.querySelectorAll('#modeRow .mode').forEach((b) => {
    b.addEventListener('click', () => {
      state.auto = b.dataset.auto === '1';
      document.querySelectorAll('#modeRow .mode').forEach((x) => x.classList.toggle('on', x === b));
      $('#modeNote').textContent = state.auto
        ? 'تلاوة تلقائية: يقرأ الشيخ الآية، ثم يُفتح الميكروفون بعد انتهاء التلاوة ليقرأ المستخدم بنفسه، دون أي أزرار.'
        : 'قراءة حرة: اضغط «انتهيت» عند الانتهاء، والتلوين يعمل مع كل كلمة.';
    });
  });
  $('#surah').addEventListener('change', fillAyahs);
  $('#fromA').addEventListener('change', updateInfo);
  $('#toA').addEventListener('change', updateInfo);
  $('#go').addEventListener('click', prepare);
  $('#start').addEventListener('click', startReading);
  $('#finish').addEventListener('click', finishReading);
  $('#again').addEventListener('click', () => { prepare(); });
  $('#other').addEventListener('click', () => {
    // جوه نور حكيم: «تم» بيقفل لوحة القراءة ويرجّع الطفل للبطاقة
    if (state.embed) {
      if (window.parent && window.parent !== window) window.parent.postMessage({ type: 'noor:tilawa-close' }, location.origin);
      return;
    }
    show('s-pick');
  });
  $('#back').addEventListener('click', () => (state.embed ? prepare() : show('s-pick')));
}

async function boot() {
  wire();
  try {
    state.quran = await loadQuran();
  } catch (e) {
    return fail('تعذّر تحميل بيانات السور. حدّث الصفحة.');
  }
  fillSurahs();
  fillAyahs();
  applyEmbedParams();
}

// وضع التضمين: الصفحة بتتفتح جوه نور حكيم على سورة محددة، من غير شاشة اختيار،
// وبتجهّز الميكروفون والمحرّك على طول. لو الميكروفون مرفوض، زرار «حاول مرة أخرى» بيحاول تاني.
function applyEmbedParams() {
  if (!PARAMS.has('embed')) return;
  state.embed = true;
  document.body.classList.add('embed');
  const total = (state.quran && state.quran.n && state.quran.n.length) || 114;
  const n = Number(PARAMS.get('surah'));
  if (n >= 1 && n <= total) {
    $('#surah').value = String(n);
    fillAyahs();
    const verses = versesOf(n).length || 1;
    const from = Number(PARAMS.get('from'));
    const to = Number(PARAMS.get('to'));
    if (from >= 1) $('#fromA').value = String(Math.min(from, verses));
    if (to >= 1) $('#toA').value = String(Math.min(to, verses));
    updateInfo();
  }
  const back = $('#back');
  if (back) back.textContent = 'حاول مرة أخرى';
  const other = $('#other');
  if (other) { other.textContent = 'تم'; other.style.display = ''; }
  const again = $('#again');
  if (again) again.textContent = 'اقرأ تاني';
  setTimeout(() => { prepare(); }, 80);
}

boot();
