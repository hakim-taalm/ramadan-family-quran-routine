/* Noor Hakim - iftar push client (preview build) */
(function () {
 const isEN = () => (document.documentElement.lang || 'ar').toLowerCase().startsWith('en');
 const T = {
 ar: {
 title: 'إشعار المغرب',
 body: 'فعّل تنبيه المغرب على هاتفك، يصلك التنبيه وقت الإفطار حتى لو كان التطبيق مغلقًا.',
 enable: 'فعّل إشعار المغرب',
 enabled: 'الإشعارات مفعّلة على هذا الجهاز',
 test: 'أرسل إشعارًا تجريبيًا',
 disable: 'أوقف الإشعارات',
 denied: 'المتصفح رفض الإشعارات. فعّلها من إعدادات الموقع.',
 iosHint: 'على الآيفون: أضف الموقع إلى الشاشة الرئيسية أولًا (زر المشاركة، ثم إضافة إلى الشاشة الرئيسية)، ثم فعّل الإشعارات من هنا.',
 unsupported: 'هذا المتصفح لا يدعم إشعارات الويب.',
 working: 'جارٍ التفعيل...',
 sent: 'أُرسل الإشعار التجريبي.',
 failed: 'حدثت مشكلة، حاول مرة أخرى.'
 },
 en: {
 title: 'Maghrib reminder',
 body: 'Turn on the Maghrib reminder and you will get an alert at iftar time even when the app is closed.',
 enable: 'Turn on Maghrib reminders',
 enabled: 'Notifications are on for this device',
 test: 'Send a test notification',
 disable: 'Turn off notifications',
 denied: 'The browser blocked notifications. Allow them in the site settings.',
 iosHint: 'On iPhone: add the site to your Home Screen first (Share, then Add to Home Screen), then turn notifications on here.',
 unsupported: 'This browser does not support web push.',
 working: 'Turning on...',
 sent: 'Test notification sent.',
 failed: 'Something went wrong, try again.'
 }
 };
 const t = () => T[isEN() ? 'en' : 'ar'];

 function b64ToBytes(s) {
 const pad = '='.repeat((4 - (s.length % 4)) % 4);
 const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
 return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
 }

 const card = document.getElementById('pushCard');
 if (!card) return;
 const titleEl = document.getElementById('pushTitle');
 const bodyEl = document.getElementById('pushBody');
 const enableBtn = document.getElementById('enablePush');
 const testBtn = document.getElementById('testPush');
 const offBtn = document.getElementById('disablePush');
 const statusEl = document.getElementById('pushStatus');
 const hintEl = document.getElementById('pushHint');

 function paint(text) {
 const s = t();
 if (titleEl) titleEl.textContent = s.title;
 if (bodyEl) bodyEl.textContent = s.body;
 if (enableBtn) enableBtn.textContent = s.enable;
 if (testBtn) testBtn.textContent = s.test;
 if (offBtn) offBtn.textContent = s.disable;
 if (statusEl && text!== undefined) statusEl.textContent = text;
 const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
 const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
 if (hintEl) {
 hintEl.hidden =!(isIOS &&!standalone);
 hintEl.textContent = s.iosHint;
 }
 }

 function setState(state) {
 const s = t();
 if (state === 'on') {
 enableBtn.hidden = true; testBtn.hidden = false; offBtn.hidden = false;
 statusEl.textContent = s.enabled;
 } else {
 enableBtn.hidden = false; testBtn.hidden = true; offBtn.hidden = true;
 statusEl.textContent = '';
 }
 }

 async function register() {
 if (!('serviceWorker' in navigator) ||!('PushManager' in window)) return null;
 try { return await navigator.serviceWorker.register('/sw.js', { scope: '/' }); }
 catch (e) { return null; }
 }

 async function currentSub() {
 const reg = await navigator.serviceWorker.ready.catch(() => null);
 if (!reg) return null;
 return reg.pushManager.getSubscription();
 }

 async function enable() {
 const s = t();
 if (!('serviceWorker' in navigator) ||!('PushManager' in window)) { statusEl.textContent = s.unsupported; return; }
 statusEl.textContent = s.working;
 const reg = await register();
 if (!reg) { statusEl.textContent = s.failed; return; }
 const perm = await Notification.requestPermission();
 if (perm!== 'granted') { statusEl.textContent = s.denied; return; }
 const keyRes = await fetch('/api/push/vapid', { cache: 'no-store' });
 const keyData = await keyRes.json();
 if (!keyData.key) { statusEl.textContent = s.failed; return; }
 let sub = await reg.pushManager.getSubscription();
 if (!sub) {
 sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(keyData.key) });
 }
 const res = await fetch('/api/push/subscribe', {
 method: 'POST',
 headers: { 'content-type': 'application/json' },
 body: JSON.stringify({ subscription: sub.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, lang: isEN() ? 'en' : 'ar' })
 });
 if (!res.ok) { statusEl.textContent = s.failed; return; }
 setState('on');
 }

 async function disable() {
 const sub = await currentSub();
 if (sub) {
 await fetch('/api/push/unsubscribe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) });
 await sub.unsubscribe().catch(() => {});
 }
 setState('off');
 }

 async function test() {
 const s = t();
 const sub = await currentSub();
 if (!sub) { setState('off'); return; }
 statusEl.textContent = s.working;
 const res = await fetch('/api/push/test-self', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint, lang: isEN() ? 'en' : 'ar' }) });
 statusEl.textContent = res.ok ? s.sent : s.failed;
 }

 paint('');
 register().then(async (reg) => {
 if (!reg) { enableBtn.disabled = true; statusEl.textContent = t().unsupported; return; }
 const sub = await currentSub();
 if (sub && Notification.permission === 'granted') setState('on'); else setState('off');
 });
 enableBtn.addEventListener('click', () => enable().catch(() => { statusEl.textContent = t().failed; }));
 offBtn.addEventListener('click', () => disable().catch(() => {}));
 testBtn.addEventListener('click', () => test().catch(() => { statusEl.textContent = t().failed; }));
 const langBtn = document.getElementById('langToggle');
 if (langBtn) langBtn.addEventListener('click', () => setTimeout(() => paint(''), 60));
})();
