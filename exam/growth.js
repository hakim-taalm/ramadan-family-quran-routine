// عنصر تشجيع متحرك بيكبر مع كل تكرار الطفل يخلصه.
// للتبديل: غيّر GROWTH_KIND هنا وبس (plant | stars).
export const GROWTH_KIND = 'stars';

const STAGES = 5;

const CSS = `
.growth{display:inline-flex;align-items:center;justify-content:center;width:64px;height:64px;flex:0 0 64px}
.growth svg{overflow:visible}
.growth .growpart{transition:transform .7s cubic-bezier(.22,1,.36,1),opacity .5s ease}
.growth .sway{animation:gsway 3.2s ease-in-out infinite;transform-origin:50% 100%}
.growth .growpart.lit{animation:gtwinkle 2.4s ease-in-out infinite}
@keyframes gtwinkle{0%,100%{opacity:1}50%{opacity:.72}}
.growth .spark{opacity:0;transition:opacity .4s ease}
.growth.full .spark{opacity:1;animation:gspark 1.6s ease-in-out infinite}
.growth{transition:transform .6s cubic-bezier(.22,1,.36,1)}
.growth.rep-2{transform:scale(1.07)}
.growth.rep-3{transform:scale(1.14)}
.growth.rep-4{transform:scale(1.2)}
.growth.rep-5{transform:scale(1.26)}
.growth.blooming svg{animation:gbloom .9s cubic-bezier(.22,1,.36,1)}
@keyframes gbloom{0%{transform:scale(.9)}55%{transform:scale(1.08)}100%{transform:scale(1)}}
@keyframes gsway{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg)}}
@keyframes gspark{0%,100%{opacity:.35;transform:scale(.85)}50%{opacity:1;transform:scale(1.15)}}
@media (prefers-reduced-motion: reduce){.growth .sway,.growth .spark{animation:none}}
`;

function plantSvg() {
  return `
  <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
    <g class="sway">
      <ellipse cx="32" cy="56" rx="14" ry="4" fill="#c7b299"/>
      <g class="growpart stem" style="transform-origin:32px 54px">
        <rect x="30.5" y="30" width="3" height="24" rx="1.5" fill="#4d9f4a"/>
      </g>
      <g class="growpart leafL" style="transform-origin:30px 44px">
        <ellipse cx="23" cy="42" rx="8" ry="4.5" fill="#67c25f" transform="rotate(-22 23 42)"/>
      </g>
      <g class="growpart leafR" style="transform-origin:34px 36px">
        <ellipse cx="41" cy="35" rx="8" ry="4.5" fill="#57b352" transform="rotate(22 41 35)"/>
      </g>
      <g class="growpart bloom" style="transform-origin:32px 30px">
        <circle cx="32" cy="26" r="5" fill="#f7b731"/>
        <circle cx="32" cy="19" r="4" fill="#ff7aa2"/>
        <circle cx="25.5" cy="23" r="4" fill="#ff9ec0"/>
        <circle cx="38.5" cy="23" r="4" fill="#ff9ec0"/>
        <circle cx="27" cy="30" r="4" fill="#ffb3cd"/>
        <circle cx="37" cy="30" r="4" fill="#ffb3cd"/>
        <circle cx="32" cy="26" r="3" fill="#f7b731"/>
      </g>
      <g class="spark">
        <circle cx="50" cy="14" r="1.6" fill="#f7b731"/>
        <circle cx="14" cy="20" r="1.3" fill="#ff9ec0"/>
        <circle cx="46" cy="46" r="1.3" fill="#67c25f"/>
      </g>
    </g>
  </svg>`;
}

function starsSvg() {
  // ٦ نجوم في قوس — كل نجمة بتولّع لوحدها مع تقدّم القراءة
  const pts = [
    [10, 40, 5.2], [19, 27, 6.2], [31, 19, 7.6], [43, 25, 6.6], [52, 38, 5.4], [32, 46, 4.6],
  ];
  const cols = ['#ffd166', '#f7b731', '#ffe08a', '#f7b731', '#ffd166', '#ffc94d'];
  const star = ([x, y, r], i) => {
    const p = [];
    for (let k = 0; k < 10; k += 1) {
      const ang = -Math.PI / 2 + (k * Math.PI) / 5;
      const rr = k % 2 === 0 ? r : r * 0.45;
      p.push(`${(x + rr * Math.cos(ang)).toFixed(2)},${(y + rr * Math.sin(ang)).toFixed(2)}`);
    }
    return `<g class="growpart s${i + 1}" style="transform-origin:${x}px ${y}px"><polygon points="${p.join(' ')}" fill="${cols[i]}" stroke="#f0a800" stroke-width=".7" stroke-linejoin="round"/></g>`;
  };
  return `
  <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
    ${pts.map(star).join('')}
    <g class="spark">
      <circle cx="6" cy="20" r="1.4" fill="#ffe08a"/>
      <circle cx="57" cy="18" r="1.2" fill="#ffd166"/>
      <circle cx="58" cy="52" r="1.3" fill="#ffe08a"/>
    </g>
  </svg>`;
}

export function growthMeter(anchor, kind = GROWTH_KIND) {
  if (!anchor || !anchor.parentElement) return { set() {}, bump() {}, reset() {} };
  if (!document.getElementById('growth-style')) {
    const st = document.createElement('style');
    st.id = 'growth-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  const el = document.createElement('span');
  el.className = 'growth';
  el.setAttribute('aria-label', 'مؤشر التشجيع');
  el.innerHTML = kind === 'stars' ? starsSvg() : plantSvg();
  anchor.insertAdjacentElement('afterend', el);

  const stem = el.querySelector('.stem');
  const leafL = el.querySelector('.leafL');
  const leafR = el.querySelector('.leafR');
  const bloom = el.querySelector('.bloom');
  const parts = { s1: el.querySelector('.s1'), s2: el.querySelector('.s2'), s3: el.querySelector('.s3'), s4: el.querySelector('.s4') };

  const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
  const stars = [1, 2, 3, 4, 5, 6].map((i) => el.querySelector('.s' + i));
  function set(value) {
    const s = Math.max(0, Math.min(STAGES, Number(value) || 0));
    el.classList.toggle('full', s >= STAGES - 0.01);
    stars.forEach((st, i) => {
      if (!st) return;
      const t = (s - i * 0.75) / 1.0;          // كل نجمة بتظهر بعد اللي قبلها
      const on = Math.max(0, Math.min(1, t));
      st.style.opacity = String(on < 0.02 ? 0.18 : on);
      st.style.transform = `scale(${(0.55 + 0.45 * on).toFixed(3)})`;
      st.classList.toggle('lit', on > 0.95);
    });
    el.dataset.step = String(Math.round(s * 100) / 100);
  }

  set(0);
  const cur = () => Number(el.dataset.step || 0);
  return {
    set,
    // كل النجوم تولّع أول ما المحاولة تخلص
    bloom() {
      set(STAGES);
      el.classList.add('blooming');
      setTimeout(() => el.classList.remove('blooming'), 1000);
    },
    // كل تكرار إضافي بيكبّر النجوم شوية (من غير ما تنطفي)
    setScale(mult) { for (let i = 1; i <= 5; i += 1) el.classList.toggle('rep-' + i, i === Math.round(Number(mult) || 1)); },
    bump(n = 1) { set(cur() + n); },
    // بنرفع القيمة لرقم أعلى بس — مفيش رجوع لورا
    atLeast(v) { if (Number(v) > cur()) set(v); },
    get() { return cur(); },
    reset() { set(0); },
  };
}
