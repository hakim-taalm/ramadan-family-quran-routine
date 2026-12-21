// محرك التسميع لوضع الامتحان: نفس مسار التسميع العادي (sherpa-onnx + نفس المعالجة)،
// مكتوب هنا كوحدة مستقلة عشان صفحة الامتحان تفضل مسار منفصل تمامًا عن app.js.
// مفيش صوت بيطلع من الجهاز: كل التحويل بيحصل في المتصفح.

// بنقطع بس عند وقفة حقيقية: بنبص على أهدأ نقطة حوالين ١٢ ثانية،
// ولو مفيش سكوت واضح بنستنى (بحد أقصى ٣٠ ثانية) بدل ما نقطع في نص كلمة.
const CHUNK_SEC = 40;
const QUIET_CUT_RMS = 0.006; // سكون كافي لقطع جزء من غير ما نقسم كلمة
const HARD_MAX_SEC = 8;      // أقصى طول جزء لو الكلام متواصل من غير وقفات
const CHUNK_HARD_SEC = 60;
const SKIP_SEC = 0.8;     // جزء فيه كلام أقل من كده مش كلام
const PREROLL_SEC = 15;   // ١٥ ثانية من الصوت قبل بدء التسجيل: الطفل ساعات بيبدأ يقرأ من شاشة الاستعداد
const LEAD_KEEP = 48000;  // أول ٣ ثواني من أول جزء مش بتتقص ولا بتتضغط (بعد مخزن ما قبل الضغط)

export function createEngine({ modelBase, files, wasmBase, onProgress, chunkSec, minChunkSec }) {
  const S = {
    fullParts: [],
    fullText: '',
    timing: {},
    rec: null,
    stream: null,
    ctx: null,
    rate: 16000,
    proc: null,
    sink: null,
    src: null,
    buf: new Float32Array(0),
    bufLen: 0,
    chunkStart: 0,
    recording: false,
    preBuf: null,
    preLen: 0,
    prePos: 0,
    parts: [],
    texts: [],
    chunks: [],
    queue: Promise.resolve(),
    firstChunk: true,
  };

  const report = (done, total) => { if (onProgress) onProgress(done, total); };

  async function fetchBytes(url, onBytes) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const total = Number(res.headers.get('content-length') || 0);
    if (!res.body || !res.body.getReader) {
      const buf = new Uint8Array(await res.arrayBuffer());
      onBytes(buf.length, total || buf.length);
      return buf;
    }
    const reader = res.body.getReader();
    const parts = [];
    let loaded = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      loaded += value.length;
      onBytes(loaded, total || loaded);
    }
    const out = new Uint8Array(loaded);
    let off = 0;
    for (const p of parts) { out.set(p, off); off += p.length; }
    return out;
  }

  async function modelFile(name, onBytes) {
    const url = `${modelBase}/${name}`;
    const cacheName = 'tasmee-exam-model-v1';
    try {
      if (window.caches) {
        const cache = await caches.open(cacheName);
        const hit = await cache.match(url);
        if (hit) {
          const buf = new Uint8Array(await hit.arrayBuffer());
          onBytes(buf.length, buf.length);
          return buf;
        }
      }
    } catch (e) { /* الكاش مش متاح */ }
    const bytes = await fetchBytes(url, onBytes);
    try {
      if (window.caches) {
        const cache = await caches.open(cacheName);
        await cache.put(url, new Response(bytes.slice(0)));
      }
    } catch (e) { /* التخزين مش متاح */ }
    return bytes;
  }

  function condition(x, keepLead) {
    if (!keepLead || x.length <= LEAD_KEEP) return normalizeGain(compressPauses(trimSilence(x)));
    const lead = x.subarray(0, LEAD_KEEP);
    const rest = compressPauses(trimSilence(x.subarray(LEAD_KEEP)));
    const y = new Float32Array(lead.length + rest.length);
    y.set(lead, 0);
    y.set(rest, lead.length);
    return normalizeGain(y);
  }

  function transcribe(samples, keepLead) {
    const src = (S.rate && S.rate !== 16000) ? pcmAt16k(samples, S.rate) : samples;
    const cond = condition(src, keepLead);
    // سكوت ٠٫٣ ث قبل الكلام و٠٫٥ ث بعده: من غير سكوت في الآخر،
    // آخر كلمة بتتقص (الطفل بيدوس «خلصت» فور ما يخلص) وبتطلع «ما اتقالتش».
    const lead = 4800;
    const tail = 8000;
    const padded = new Float32Array(cond.length + lead + tail);
    padded.set(cond, lead);
    const stream = S.rec.createStream();
    stream.acceptWaveform(16000, padded);
    S.rec.decode(stream);
    const out = S.rec.getResult(stream);
    stream.free();
    return (out && out.text) || '';
  }

  function trimSilence(s) {
    const win = 800;
    let pk = 0;
    for (let i = 0; i < s.length; i += 5) { const a = Math.abs(s[i]); if (a > pk) pk = a; }
    // عتبة أهدى شوية من الأول (١٫٥٪ → ٠٫٨٪ من أعلى صوت): الكلمات الهادية في آخر الآية
    // كانت بتتحسب سكوت فبتتقص، فآخر آية تطلع ناقصة.
    const thr = Math.max(0.0008, pk * 0.008);
    let start = 0;
    let end = s.length;
    for (let p = 0; p + win <= s.length; p += win) {
      let sum = 0;
      for (let i = p; i < p + win; i++) sum += s[i] * s[i];
      if (Math.sqrt(sum / win) > thr) { start = p; break; }
    }
    for (let p = s.length - win; p >= 0; p -= win) {
      let sum = 0;
      for (let i = p; i < p + win; i++) sum += s[i] * s[i];
      if (Math.sqrt(sum / win) > thr) { end = Math.min(s.length, p + win); break; }
    }
    if (end - start < win) return s;
    start = Math.max(0, start - 2400);
    end = Math.min(s.length, end + 6400);
    return s.subarray(start, end);
  }

  function compressPauses(x, maxPause = 0.5, keep = 0.25) {
    const fr = 320;
    const n = Math.floor(x.length / fr);
    const r = new Float32Array(n);
    let mx = 0;
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let k = 0; k < fr; k++) { const v = x[i * fr + k]; s += v * v; }
      r[i] = Math.sqrt(s / fr);
      if (r[i] > mx) mx = r[i];
    }
    const thr = Math.max(0.0015, mx * 0.04);
    const maxF = Math.round(maxPause * 50);
    const keepF = Math.round(keep * 50);
    const out = [];
    let total = 0;
    const push = (a, b) => { const s = x.subarray(a * fr, b * fr); out.push(s); total += s.length; };
    let i = 0;
    while (i < n) {
      if (r[i] > thr) { push(i, i + 1); i++; continue; }
      let j = i;
      while (j < n && r[j] <= thr) j++;
      if (j - i > maxF) { push(i, i + keepF); push(j - keepF, j); } else push(i, j);
      i = j;
    }
    if (total === n * fr) return x;
    const y = new Float32Array(total + (x.length - n * fr));
    let p = 0;
    for (const o of out) { y.set(o, p); p += o.length; }
    y.set(x.subarray(n * fr), p);
    return y;
  }

  function normalizeGain(x, target = 0.5, maxGain = 20) {
    let pk = 0;
    for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > pk) pk = a; }
    if (pk < 1e-4) return x;
    const g = Math.min(maxGain, target / pk);
    if (g <= 1.05 && g >= 0.95) return x;
    if (g < 1) return x;
    const y = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) y[i] = x[i] * g;
    return y;
  }


  // أهدأ نقطة بين from و to — بنقطع عندها عشان منقسمش كلمة نصين
  function quietestPoint(samples, from, to, rate) {
    const win = Math.floor(0.1 * rate);
    const hi = Math.min(samples.length - win, to);
    let bestPos = Math.min(to, samples.length);
    let bestRms = Infinity;
    for (let p = from; p + win <= hi; p += Math.floor(win / 2)) {
      let s = 0;
      for (let i = p; i < p + win; i++) s += samples[i] * samples[i];
      const r = Math.sqrt(s / win);
      if (r < bestRms) { bestRms = r; bestPos = p + win; }
    }
    return { pos: bestPos, rms: Number.isFinite(bestRms) ? bestRms : 1 };
  }

  function quietBoundary(samples, from, target, rate) {
    const win = Math.floor(0.1 * rate);
    const minSec = minChunkSec || 2.5;
    const lo = Math.max(from + Math.floor(minSec * rate), target - Math.floor(2 * rate));
    const hi = Math.min(samples.length - win, target + Math.floor(2 * rate));
    let bestPos = Math.min(target, samples.length);
    let bestRms = Infinity;
    for (let p = lo; p + win <= hi; p += win) {
      let s = 0;
      for (let i = p; i < p + win; i++) s += samples[i] * samples[i];
      const r = Math.sqrt(s / win);
      if (r < bestRms) { bestRms = r; bestPos = p + win; }
    }
    return { pos: bestPos, rms: Number.isFinite(bestRms) ? bestRms : 0 };
  }

  function pcmAt16k(samples, rate) {
    if (!rate || rate === 16000) return samples;
    const n = Math.floor((samples.length * 16000) / rate);
    const out = new Float32Array(n);
    const step = rate / 16000;
    for (let i = 0; i < n; i++) {
      const x = i * step;
      const i0 = Math.floor(x);
      const i1 = Math.min(samples.length - 1, i0 + 1);
      const f = x - i0;
      out[i] = samples[i0] * (1 - f) + samples[i1] * f;
    }
    return out;
  }

  function rmsOf(samples) {
    let sum = 0;
    for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
    return Math.sqrt(sum / Math.max(1, samples.length));
  }

  async function loadModel() {
    await new Promise((res) => {
      if (window.__moduleReady) return res();
      window.__onModuleReady = res;
    });
    let tokensLoaded = 0;
    let modelLoaded = 0;
    const paint = () => report(tokensLoaded + modelLoaded, 0);
    const tokens = await modelFile(files.tokens, (l) => { tokensLoaded = l; paint(); });
    const model = await modelFile(files.model, (l) => { modelLoaded = l; paint(); });
    for (const name of ['tokens.txt', 'model.onnx']) {
      try { Module.FS_unlink('/' + name); } catch (e) { /* مش موجود */ }
    }
    Module.FS_createDataFile('/', 'tokens.txt', tokens, true, true, true);
    Module.FS_createDataFile('/', 'model.onnx', model, true, true, true);
    S.rec = new OfflineRecognizer({
      featConfig: { sampleRate: 16000, featureDim: 80 },
      modelConfig: {
        tokens: './tokens.txt',
        zipformerCtc: { model: './model.onnx' },
        numThreads: 1,
        provider: 'cpu',
        debug: 0,
      },
      decodingMethod: 'greedy_search',
    }, Module);
    // تسخين: أول تفريغ بيدفع تمن تخصيص الذاكرة
    transcribe(new Float32Array(16000));
    transcribe(new Float32Array(16000));
    return true;
  }

  async function openMic() {
    if (S.stream && S.stream.active && S.ctx && S.ctx.state === 'running') {
      const tr = S.stream.getAudioTracks()[0];
      if (tr && tr.readyState === 'live' && !tr.muted) return;
    }
    if (S.stream) {
      try { S.stream.getTracks().forEach((t) => t.stop()); } catch (e) { /* تجاهل */ }
    }
    // مهم على iOS: الـAudioContext لازم يتعمل ويتفتح جوه الضغطة نفسها،
    // قبل أى await — وإلا بيفضل موقوف والصوت مبيتسجلش.
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!S.ctx) {
      let c;
      try { c = new Ctx({ sampleRate: 16000 }); } catch (e) { c = new Ctx(); }
      if (!c || !c.sampleRate) c = new Ctx();
      S.ctx = c;
    }
    if (S.ctx.state !== 'running') {
      try { await S.ctx.resume(); } catch (e) { /* تجاهل */ }
    }
    S.stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    S.rate = S.ctx.sampleRate || 16000;
    if (S.ctx.state !== 'running') {
      try { await S.ctx.resume(); } catch (e) { /* تجاهل */ }
    }
    S.hasWorklet = false;
    try {
      if (S.ctx.audioWorklet && window.AudioWorkletNode) {
        const src = "class PcmTap extends AudioWorkletProcessor{process(i){const c=i[0]&&i[0][0];if(c&&c.length){this.port.postMessage(c.slice(0));}return true;}}registerProcessor('pcm-tap',PcmTap);";
        const url = URL.createObjectURL(new Blob([src], { type: 'application/javascript' }));
        await S.ctx.audioWorklet.addModule(url);
        S.hasWorklet = true;
      }
    } catch (e) { /* نكمل بـScriptProcessor */ }
    // بنسمع من أول ما الميك يفتح (شاشة الاستعداد) عشان أول كلمة متضيعش:
    // آخر ١٫٥ ثانية قبل ما الطفل يدوس «ابدأ» بتتضم للتسجيل.
    if (!S.capturing) {
      preInit();
      capture();
      S.capturing = true;
    }
  }

  function preInit() {
    const cap = Math.round(PREROLL_SEC * (S.rate || 16000));
    S.preBuf = new Float32Array(cap);
    S.preLen = 0;
    S.prePos = 0;
  }

  function prePush(b) {
    if (!S.preBuf) return;
    const cap = S.preBuf.length;
    for (let i = 0; i < b.length; i += 1) {
      S.preBuf[S.prePos] = b[i];
      S.prePos = (S.prePos + 1) % cap;
      if (S.preLen < cap) S.preLen += 1;
    }
  }

  function preTake() {
    if (!S.preBuf || !S.preLen) return new Float32Array(0);
    const cap = S.preBuf.length;
    const out = new Float32Array(S.preLen);
    let q = ((S.prePos - S.preLen) % cap + cap) % cap;
    for (let i = 0; i < S.preLen; i += 1) { out[i] = S.preBuf[q]; q = (q + 1) % cap; }
    return out;
  }

  function push(b) {
    let sum = 0;
    for (let i = 0; i < b.length; i += 1) sum += b[i] * b[i];
    S.lastRms = Math.sqrt(sum / Math.max(1, b.length));
    if (!S.recording) { prePush(b); return; }
    // سقف ٩٠ ثانية: بعد كده بنوقف تجميع الصوت الكامل (النتيجة ترجع لتفريغ الأجزاء)
    if (S.fullSecs === undefined) S.fullSecs = 0;
    if (S.fullSecs < 90) { S.fullParts.push(Float32Array.from(b)); S.fullSecs += b.length / (S.rate || 16000); }
    if (S.bufLen + b.length > S.buf.length) {
      const nb = new Float32Array(Math.max(S.buf.length * 2, S.bufLen + b.length, 16000 * 20));
      nb.set(S.buf.subarray(0, S.bufLen));
      S.buf = nb;
    }
    S.buf.set(b, S.bufLen);
    S.bufLen += b.length;
  }

  function capture() {
    const ctx = S.ctx;
    S.src = ctx.createMediaStreamSource(S.stream);
    S.buf = new Float32Array(16000 * 20);
    S.bufLen = 0;
    S.chunkStart = 0;
    S.parts = [];
    S.texts = [];
    S.firstChunk = true;
    const sink = ctx.createGain();
    sink.gain.value = 0;
    let proc;
    if (S.hasWorklet) {
      proc = new AudioWorkletNode(ctx, 'pcm-tap', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1 });
      proc.port.onmessage = (e) => push(e.data);
    } else {
      proc = ctx.createScriptProcessor(4096, 1, 1);
      proc.onaudioprocess = (e) => push(e.inputBuffer.getChannelData(0));
    }
    S.src.connect(proc);
    proc.connect(sink);
    sink.connect(ctx.destination);
    S.proc = proc;
    S.sink = sink;
  }

  function release() {
    try { if (S.src) S.src.disconnect(); } catch (e) { /* تجاهل */ }
    try { if (S.proc) { S.proc.disconnect(); S.proc.onaudioprocess = null; if (S.proc.port) S.proc.port.onmessage = null; } } catch (e) { /* تجاهل */ }
    try { if (S.sink) S.sink.disconnect(); } catch (e) { /* تجاهل */ }
    S.proc = null;
    S.sink = null;
    S.src = null;
  }

  // بيقطع الجزء الجاهز ويحطه في الطابور للتفريغ
  function cutIfReady(force) {
    const rate = S.rate || 16000;
    const minSec = minChunkSec || 2.5;
    const need = Math.max(1, minSec) * rate; // الجزء ميقصرش عن ٢.٥ ثانية ولا يطول عن ٨
    const hard = HARD_MAX_SEC * rate;
    const have = S.bufLen - S.chunkStart;
    if (!force) {
      if (have < need) return;
    } else if (have < rate * 0.4) return;

    const view = S.buf.subarray(0, S.bufLen);
    let end;
    if (force) {
      end = S.bufLen;
    } else {
      // بنقطع عند أول سكون حقيقي بعد minSec — كده الكلمة ما بتتقسمش نصين
      const q = quietestPoint(view, S.chunkStart + Math.floor(minSec * rate), S.bufLen, rate);
      if (q.rms < QUIET_CUT_RMS) end = q.pos;
      else if (have >= hard) end = q.pos; // مفيش وقفة: بنقطع عند أهدأ نقطة بعد ٨ ثواني
      else return;
    }
    if (end <= S.chunkStart) return;
    const samples = view.slice(S.chunkStart, end);
    const sec = samples.length / rate;
    const rms = rmsOf(samples);
    S.chunkStart = end;
    const keepLead = S.firstChunk;
    S.firstChunk = false;
    enqueue(samples, keepLead, sec, rms);
    compactBuf();
  }

  // بنشيل الصوت اللي اتحوّل لنص من أول المخزن. من غير ده المخزن بيكبر ١٩٢ كيلوبايت
  // كل ثانية (٤٨ ألف عينة)، والتلاوة الطويلة بتاكل ذاكرة التاب لحد ما تقع.
  function compactBuf() {
    if (S.chunkStart <= 0) return;
    const rest = S.bufLen - S.chunkStart;
    if (rest > 0) S.buf.copyWithin(0, S.chunkStart, S.bufLen);
    S.bufLen = rest;
    S.chunkStart = 0;
  }

  function enqueue(samples, keepLead, sec, rms) {
    S.queue = S.queue.then(async () => {
      const shortQuiet = rms < 0.0025; // تحته مفيش كلام حقيقي — مبنفرّغش عشان الموديل ميهلّسش
      let text = '';
      if (!shortQuiet) {
        try { text = transcribe(samples, keepLead); } catch (e) { text = ''; }
      }
      S.chunks.push({ sec: Math.round((sec || 0) * 10) / 10, rms: Math.round((rms || 0) * 1000) / 1000, skipped: shortQuiet, text: text.trim() });
      if (text.trim()) {
        S.texts.push(text.trim());
        if (S.onText) S.onText(S.texts.join(' '), text.trim());
      }
    }).catch(() => {});
  }

  function start() {
    if (S.recording) return;
    // لو الـAudioContext لسه موقوف (بيحصل على أندرويد/iOS)، بنفكّه جوه الضغطة نفسها
    if (S.ctx && S.ctx.state !== 'running') {
      try { S.ctx.resume(); } catch (e) { /* تجاهل */ }
    }
    if (!S.capturing) {
      preInit();
      capture();
      S.capturing = true;
    }
    S.texts = [];
    S.parts = [];
    S.fullParts = [];
    S.fullSecs = 0;
    S.fullText = '';
    S.timing = {};
    S.firstChunk = true;
    S.buf = new Float32Array(16000 * 60);
    S.bufLen = 0;
    S.chunkStart = 0;
    S.recording = true;
    // كل الصوت اللي اتسمع من فتح الميك لحد الضغط على «ابدأ» بيتحط أول التسجيل،
    // فلو الطفل بدأ يقرأ قبل ما حد يدوس، أول آية متضيعش.
    const pre = preTake();
    S.preAtStart = pre.length;
    if (pre.length) push(pre);
    S.startedAt = Date.now();
    S.endedAt = null;
    S.timer = setInterval(() => { cutIfReady(false); }, 500);
  }

  async function stop() {
    if (!S.recording) return S.texts.join(' ');
    S.endedAt = Date.now();
    clearInterval(S.timer);
    cutIfReady(true);
    S.recording = false;
    release();
    await S.queue;
    const chunked = S.texts.join(' ').trim();
    // النتيجة النهائية بتتحسب من تفريغ الآية كاملة مرة واحدة:
    // القطع كل ٥ ثواني بيقطع في نص الكلمة وبيفقد السياق، وده كان بيضيّع ~٣٣٪ من الكلمات.
    const t0 = Date.now();
    const rate = S.rate || 16000;
    let total = 0;
    for (const p of S.fullParts) total += p.length;
    try {
      if (total > rate * 0.4) {
        const full = new Float32Array(total);
        let off = 0;
        for (const p of S.fullParts) { full.set(p, off); off += p.length; }
        // الآيات الطويلة بتتفرّغ في أجزاء ≤٢٠ ثانية: نفس الجودة تقريبًا،
        // لكن من غير ما الشاشة تتجمّد دقيقة على موبايل ضعيف.
        const MAX_SEG = 20 * rate;
        const parts = [];
        if (full.length <= MAX_SEG) {
          parts.push(full);
        } else {
          for (let i = 0; i < full.length; i += MAX_SEG) parts.push(full.subarray(i, Math.min(full.length, i + MAX_SEG)));
        }
        const texts = [];
        for (const seg of parts) {
          const t = transcribe(seg, true).trim();
          if (t) texts.push(t);
        }
        if (texts.length) S.fullText = texts.join(' ');
      }
    } catch (e) { S.fullText = ''; }
    S.timing.fullMs = Date.now() - t0;
    S.timing.chunks = S.chunks.length;
    S.timing.secs = Math.round((total / rate) * 10) / 10;
    S.fullParts = [];
    return chunked;
  }

  // مستوى الصوت الحالي (RMS) من آخر كتلة صوت — للمؤشر في شاشة الاستعداد
  function level() {
    return S.lastRms || 0;
  }

  // هل سمعنا صوت كلام (مش بس ضوضاء) في آخر لحظة؟
  function heardVoice() {
    return (S.lastRms || 0) > 0.02;
  }

  function close() {
    try { release(); } catch (e) { /* تجاهل */ }
    S.capturing = false;
    try { if (S.stream) S.stream.getTracks().forEach((t) => t.stop()); } catch (e) { /* تجاهل */ }
    try { if (S.ctx) S.ctx.close(); } catch (e) { /* تجاهل */ }
    S.stream = null;
    S.ctx = null;
  }

  function meta() {
    return {
      rate: S.rate,
      ctxState: S.ctx ? S.ctx.state : null,
      preSec: Math.round(((S.preAtStart || 0) / (S.rate || 16000)) * 10) / 10,
      chunks: S.chunks.slice(),
      startedAt: S.startedAt || null,
      endedAt: S.endedAt || null,
    };
  }

  // onText: الصفحات بتضبطه (engine.onText = fn) — لازم يتحوّل للحالة الداخلية S
  // اللي المحرك بيقرأ منها فعلاً، وإلا التلوين أثناء القراءة ما بيشتغلش.
  return {
    loadModel, openMic, start, stop, close, level, heardVoice, meta, state: S,
    get fullText() { return S.fullText; },
    get lastTiming() { return S.timing; },
    get onText() { return S.onText; },
    set onText(fn) { S.onText = fn; },
  };
}
