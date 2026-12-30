// https://mench.com/@3541686 Messages
// What this browser does when it is told something while Mench is not open on it (apps/3541686.phone.js on the server). What Mench is, in full: https://mench.com/about
'use strict';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const pages = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });
// Shown, unless its reader is looking at the site on this very device
self.addEventListener('push', e => { let m = {}; try { m = e.data.json(); } catch (x) { return; }
  e.waitUntil(pages().then(open => !m.always && open.some(c => c.visibilityState === 'visible' && c.focused) ? null : self.registration.showNotification(m.title, { body: m.body, tag: m.tag || undefined, renotify: !!m.tag, data: { to: m.to } }))); });
// Pressed: the page it is about, in the window that is open or in one of its own. An address of another site is not followed
self.addEventListener('notificationclick', e => { e.notification.close(); const to = new URL((e.notification.data || {}).to || '/', self.location.origin); if (to.origin !== self.location.origin) return;
  e.waitUntil(pages().then(open => (open[0] && open[0].navigate ? open[0].focus().then(c => c.navigate(to.href)) : self.clients.openWindow(to.href)))); });
