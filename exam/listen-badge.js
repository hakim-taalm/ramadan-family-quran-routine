// مؤشر «جارٍ الاستماع…» تحت النص: بيطمن الطفل إن الصفحة شغالة مش واقفة.
const CSS = `
.listenbadge{display:flex;align-items:center;justify-content:center;gap:8px;margin:10px auto 2px;font-size:14px;color:#6b7280}
.listenbadge .dot{width:9px;height:9px;border-radius:50%;background:#7c3aed;animation:lbpulse 1.1s ease-in-out infinite}
.listenbadge.busy .dot{animation-duration:.6s}
@keyframes lbpulse{0%,100%{opacity:.25;transform:scale(.8)}50%{opacity:1;transform:scale(1.15)}}
`;

export function listenBadge(anchor, text = 'جارٍ الاستماع…') {
  if (!anchor || !anchor.parentElement) return { show() {}, hide() {}, setText() {} };
  if (!document.getElementById('listenbadge-style')) {
    const st = document.createElement('style');
    st.id = 'listenbadge-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  let el = anchor.parentElement.querySelector('.listenbadge');
  if (!el) {
    el = document.createElement('div');
    el.className = 'listenbadge';
    el.innerHTML = '<span class="dot"></span><span class="lbl"></span>';
    anchor.insertAdjacentElement('afterend', el);
  }
  const lbl = el.querySelector('.lbl');
  const api = {
    show(msg) {
      if (msg) lbl.textContent = msg;
      else if (!lbl.textContent) lbl.textContent = text;
      el.style.display = 'flex';
    },
    setText(msg) { lbl.textContent = msg; },
    hide() { el.style.display = 'none'; },
  };
  lbl.textContent = text;
  el.style.display = 'none';
  return api;
}
