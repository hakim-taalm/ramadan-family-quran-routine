// زر «رجوع» ثابت فوق الشمال: بيرجّع المستخدم لصفحة اختيار السورة/النطاق
// مع الحفاظ على اختياره السابق. لو التسجيل شغال بيسأل تأكيد قبل الخروج.
const CSS = `
.backfab{position:fixed;top:calc(10px + env(safe-area-inset-top,0px));left:10px;z-index:70;
 display:none;align-items:center;gap:6px;padding:8px 13px;border-radius:999px;
 background:rgba(255,255,255,.94);border:1px solid #e5e7eb;color:#374151;
 font:inherit;font-size:14px;line-height:1;cursor:pointer;
 box-shadow:0 2px 12px rgba(15,23,42,.14);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.backfab.show{display:inline-flex}
.backfab:active{transform:scale(.97)}
.backfab .ar{font-size:15px}
`;

export function backButton(onBack) {
  if (!document.getElementById('backfab-style')) {
    const st = document.createElement('style');
    st.id = 'backfab-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  let el = document.getElementById('backfab');
  if (!el) {
    el = document.createElement('button');
    el.id = 'backfab';
    el.type = 'button';
    el.className = 'backfab';
    el.setAttribute('aria-label', 'رجوع لاختيار السورة');
    el.innerHTML = '<span class="ar">→</span><span>رجوع</span>';
    el.addEventListener('click', () => onBack());
    document.body.appendChild(el);
  }
  return {
    setVisible(v) { el.classList.toggle('show', !!v); },
    isVisible() { return el.classList.contains('show'); },
  };
}
