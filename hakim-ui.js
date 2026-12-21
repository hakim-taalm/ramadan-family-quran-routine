/* نور حكيم — البطاقات الكبيرة والاحتفال */
(function () {
  'use strict';

  function $id(id) { return document.getElementById(id); }

  function closeOthers(card) {
    document.querySelectorAll('.big-card.open').forEach(function (other) {
      if (other === card) return;
      other.classList.remove('open');
      var h = other.querySelector('.big-head');
      if (h) h.setAttribute('aria-expanded', 'false');
    });
  }

  // delegated: survives any re-render of the child view
  document.addEventListener('click', function (e) {
    var head = e.target.closest && e.target.closest('.big-head');
    if (!head) return;
    var card = head.closest('.big-card');
    if (!card) return;
    var willOpen = !card.classList.contains('open');
    closeOthers(card);
    card.classList.toggle('open', willOpen);
    head.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    if (willOpen && window.HakimArt) {
      try { HakimArt.confetti(head); } catch (err) {}
    }
  });

  function subs() {
    if (typeof childScore !== 'function' || typeof t !== 'function') return;
    var sc = childScore();
    var sub = $id('prayBigSub');
    if (!sub) return;
    sub.textContent = sc.prayCount >= 5 ? t('praySubAll')
      : sc.prayCount > 1 ? t('praySubMany', { n: num(sc.prayCount) })
      : sc.prayCount === 1 ? t('praySubOne')
      : t('bigPraySub');
  }

  function celebrate(first) {
    if (typeof lampSVG !== 'function') return;
    var ov = document.createElement('div');
    ov.className = 'hk-celebrate';
    var wrap = document.createElement('div');
    wrap.className = 'hk-celebrate-in';
    var lamp = document.createElement('div');
    lamp.className = 'hk-cel-lamp';
    var lampEl = lampSVG('lamp-svg');
    if (typeof lampEl === 'string') lamp.innerHTML = lampEl; else lamp.appendChild(lampEl);
    wrap.appendChild(lamp);
    var title = document.createElement('p');
    title.className = 'hk-cel-title';
    title.textContent = t(first ? 'celFirst' : 'celMore');
    wrap.appendChild(title);
    var sub = document.createElement('p');
    sub.className = 'hk-cel-sub';
    sub.textContent = t('celStars', { n: num(STARS_PER_FARD) });
    wrap.appendChild(sub);
    ov.appendChild(wrap);
    document.body.appendChild(ov);
    if (window.HakimArt) { try { HakimArt.confetti(wrap); } catch (err) {} }
    requestAnimationFrame(function () { ov.classList.add('show'); });
    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      ov.classList.remove('show');
      setTimeout(function () { ov.remove(); }, 420);
    }
    ov.addEventListener('click', close);
    setTimeout(close, 2800);
  }

  window.hakimCelebrate = celebrate;
  window.hakimSubs = subs;

  function boot() { subs(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
