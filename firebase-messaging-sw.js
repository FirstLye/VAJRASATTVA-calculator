/* 收到推送就一定显示通知，不管手机锁着、在用别的 app，还是这页正开着 */
const HOME = new URL('./', self.location).href;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let n = {};
  try { n = e.data.json().notification || {} } catch (x) {}
  const title = n.title || '念咒功课时间到了', body = n.body || '百字明和短咒，念完记得打卡。';
  e.waitUntil(Promise.allSettled([
    self.registration.showNotification(title, { body, icon: HOME + 'icon.png', badge: HOME + 'icon.png', tag: 'homework-' + Date.now() }),
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(all => all.forEach(c => c.postMessage({ homework: 1, title, body })))
  ]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(all => { const c = all.find(x => x.url.startsWith(HOME)); return c ? c.focus() : self.clients.openWindow(HOME) }));
});
