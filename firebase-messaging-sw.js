/* 收到推送时显示通知 */
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js', 'https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js', 'config.js?v=3');
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', e => { if (e.notification.data?.FCM_MSG) return; e.notification.close(); e.waitUntil(self.clients.openWindow('./')) });
firebase.initializeApp(self.FIREBASE_CONFIG);
firebase.messaging();
