/* RARE Academy – bildirişlər üçün service worker (çatbot cavabı / admin üçün yeni sual).
   Web Push gələndə bildiriş göstərir; bildirişə basanda sayt/panel açılır. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'RARE Academy', {
    body: d.body || '', icon: 'chat-avatar.png', badge: 'favicon.png', tag: d.tag || 'rare-chat', renotify: true,
    data: { url: d.url || '/#chat' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin);
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).pathname === target.pathname && 'focus' in c) { await c.focus(); c.postMessage({ type: 'rare-chat-open' }); return; }
    }
    if (self.clients.openWindow) await self.clients.openWindow(target.href);
  })());
});
