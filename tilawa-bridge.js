/* Noor Hakim - tilawa (recitation) tab: pick a surah, read it inside the app, record it. */
(function () {
  const wrap = document.getElementById('tilawaFrameWrap');
  const frame = document.getElementById('tilawaFrame');
  const select = document.getElementById('tilawaSurah');
  const startBtn = document.getElementById('tilawaStart');
  const statusEl = document.getElementById('tilawaStatus');
  if (!wrap || !frame || !select || !startBtn) return;

  const isEN = () => (document.documentElement.lang || 'ar').toLowerCase().startsWith('en');
  const S = {
    ar: {
      choose: 'اختر سورة',
      loading: 'جارٍ تحميل السور…',
      starting: 'جارٍ فتح صفحة التلاوة…',
      done: 'سُجّلت السورة في صفحتك، وأضاء فانوس اليوم.',
      doneLow: 'أتممت السورة، لكن النتيجة كانت {p}٪. أعد قراءتها بصوت أوضح.',
      localOnly: 'سُجّلت على هذا الجهاز. أدخل كود العائلة لتظهر لأمك.',
      fail: 'تعذّر تسجيل السورة الآن. حاول مرة أخرى.',
      again: 'اقرأ سورة أخرى'
    },
    en: {
      choose: 'Choose a surah',
      loading: 'Loading surahs...',
      starting: 'Opening the reading page...',
      done: 'The surah is recorded on your page and today\'s lantern is lit.',
      doneLow: 'You finished, but the score was {p}%. Try again a little clearer.',
      localOnly: 'Saved on this device. Join with the family code so mum sees it.',
      fail: 'We could not record the surah right now. Try again.',
      again: 'Read another surah'
    }
  };
  const t = () => S[isEN() ? 'en' : 'ar'];
  const THRESHOLD = 50;

  function loadSurahs() {
    statusEl.textContent = t().loading;
    fetch('/quran.json', { cache: 'force-cache' })
      .then((r) => r.json())
      .then((data) => {
        const names = (data && data.n) || [];
        select.innerHTML = '';
        names.forEach((name, i) => {
          const opt = document.createElement('option');
          opt.value = String(i + 1);
          opt.textContent = `${i + 1}. ${name}`;
          select.appendChild(opt);
        });
        statusEl.textContent = '';
      })
      .catch(() => { statusEl.textContent = t().fail; });
  }

  function openSurah() {
    const n = select.value;
    if (!n) return;
    statusEl.textContent = t().starting;
    frame.src = `/tilawa/?embed=1&surah=${encodeURIComponent(n)}`;
    wrap.hidden = false;
    startBtn.textContent = t().again;
    frame.scrollIntoView({ behavior: 'smooth', block: 'start' });
    statusEl.textContent = '';
  }

  function saveLocal(rec) {
    try {
      const key = 'nh-tilawa';
      const list = JSON.parse(localStorage.getItem(key) || '[]');
      list.push(rec);
      localStorage.setItem(key, JSON.stringify(list.slice(-60)));
    } catch (e) {}
  }

  async function record(name, pct) {
    // الصفحة الرئيسية بقت بتحسب النتيجة بنفسها (فانوس + تسجيل + مزامنة العيلة)
    if (typeof window.noorTilawaDone === 'function') {
      try { await window.noorTilawaDone(name, pct); statusEl.textContent = ''; return; } catch (e) { /* كمّل بالطريقة القديمة */ }
    }
    const rec = { date: new Date().toISOString().slice(0, 10), surah: name, pct };
    saveLocal(rec);
    let joined = false;
    try { joined = !!JSON.parse(localStorage.getItem('nh-child') || 'null'); } catch (e) {}
    const canPost = typeof window.postEvent === 'function';
    if (pct >= THRESHOLD) {
      if (joined && canPost) {
        const ok = await window.postEvent('quran', name);
        statusEl.textContent = ok ? t().done : t().localOnly;
      } else {
        statusEl.textContent = t().localOnly;
      }
    } else {
      statusEl.textContent = t().doneLow.replace('{p}', String(pct));
    }
  }

  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin) return;
    const d = e.data || {};
    if (d.type === 'noor:tilawa-height') {
      const f = document.getElementById('readFrame');
      const h = Number(d.h) || 0;
      if (f && h > 0) f.style.height = Math.max(420, Math.min(980, h + 8)) + 'px';
      return;
    }
    if (d.type === 'noor:tilawa-started') {
      if (typeof window.noorTilawaStarted === 'function') window.noorTilawaStarted();
      return;
    }
    if (d.type === 'noor:tilawa-close') {
      if (typeof window.noorTilawaClose === 'function') window.noorTilawaClose();
      return;
    }
    if (d.type !== 'noor:tilawa-done') return;
    record(d.name || '', Number(d.pct) || 0);
  });

  startBtn.addEventListener('click', openSurah);
  loadSurahs();
})();
