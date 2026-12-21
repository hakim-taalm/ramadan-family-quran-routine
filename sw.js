/* Noor Hakim push service worker (preview only) */
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });

self.addEventListener('push', (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch (err) { payload = { body: event.data ? event.data.text() : '' }; }
  const title = payload.title || 'نور حكيم';
  const options = {
    body: payload.body || '',
    icon: '/assets/hakim-eid.jpg',
    badge: '/assets/hakim-eid.jpg',
    lang: payload.lang || 'ar',
    dir: payload.dir || 'rtl',
    tag: payload.tag || 'noor-prayer',
    data: { url: payload.url || '/#mother' }
  };
  event.waitUntil((async () => {
    await self.registration.showNotification(title, options);
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    all.forEach((c) => c.postMessage({ type: 'push-received', title, body: options.body }));
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url.includes(self.location.origin)) { await c.focus(); if (c.navigate) { try { await c.navigate(target); } catch (e) {} } return; }
    }
    if (self.clients.openWindow) return self.clients.openWindow(target);
  })());
});
