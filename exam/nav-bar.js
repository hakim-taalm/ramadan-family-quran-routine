
// حارس أخطاء: أي خطأ غير متوقع يظهر كسطر عربي قصير بدل شاشة بيضاء أو تعليق.
// مهم على الموبايل: لو التاب وقع أو حصل خطأ في التسجيل، المستخدم يفهم ويقدر يكمّل.
let guardShown = false;
function showGuard(msg) {
  if (guardShown) return;
  guardShown = true;
  try {
    const el = document.createElement('div');
    el.dir = 'rtl';
    el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:74px;z-index:120;background:#fff;'
      + 'border:1px solid #fecaca;border-radius:14px;padding:10px 14px;font:14px/1.6 system-ui,sans-serif;'
      + 'color:#7f1d1d;box-shadow:0 6px 20px rgba(0,0,0,.12)';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => { try { el.remove(); guardShown = false; } catch (e) { /* تجاهل */ } }, 6000);
  } catch (e) { /* تجاهل */ }
}
if (typeof window !== 'undefined' && !window.__errGuard) {
  window.__errGuard = true;
  window.addEventListener('error', (e) => {
    const m = String((e && (e.message || (e.error && e.error.message))) || '');
    if (/Script error|ResizeObserver|benign/i.test(m)) return;
    showGuard('حدث خطأ مؤقت. ارجع خطوة وكمّل، ولو اتكرر أعد تحميل الصفحة.');
  });
  window.addEventListener('unhandledrejection', (e) => {
    const m = String((e && e.reason && (e.reason.message || e.reason)) || '');
    if (/AbortError|play\(\) request was interrupted/i.test(m)) return;
    showGuard('تعذّر إكمال العملية. جرّب تاني.');
  });
}
// شريط تنقّل صغير ثابت تحت: من أي صفحة تروح لأي قسم بضغطة.
const ITEMS = [
  { id: 'free', label: 'تلاوة حرة', href: '/tilawa/?mode=free' },
  { id: 'readalong', label: 'اقرأ خلف الشيخ', href: '/read-along/' },
  { id: 'exam', label: 'التسميع', href: '/exam/' },
  { id: 'mut', label: 'المتشابهات', href: '/mutashabihat/' },
];

const CSS = `
.sitenav{position:fixed;left:0;right:0;bottom:0;z-index:65;display:flex;justify-content:center;
 gap:6px;padding:8px 8px calc(8px + env(safe-area-inset-bottom,0px));
 background:rgba(255,255,255,.96);border-top:1px solid #eef0f4;
 -webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);box-sizing:border-box}
.sitenav a{flex:0 1 auto;min-width:0;padding:7px 10px;border-radius:999px;text-decoration:none;
 font:inherit;font-size:12px;line-height:1;color:#4b5563;white-space:nowrap;border:1px solid transparent}
.sitenav a.on{background:#ede9fe;color:#5b21b6;border-color:#ddd6fe;font-weight:600}
.sitenav a:active{transform:scale(.97)}
body.has-sitenav{padding-bottom:60px}
`;

export function navBar(active) {
  if (!document.getElementById('sitenav-style')) {
    const st = document.createElement('style');
    st.id = 'sitenav-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  if (document.getElementById('sitenav')) return;
  const nav = document.createElement('nav');
  nav.id = 'sitenav';
  nav.className = 'sitenav';
  nav.setAttribute('aria-label', 'التنقل بين الأقسام');
  nav.innerHTML = ITEMS.map((it) =>
    `<a href="${it.href}"${it.id === active ? ' class="on" aria-current="page"' : ''}>${it.label}</a>`).join('');
  document.body.appendChild(nav);
  document.body.classList.add('has-sitenav');
}
