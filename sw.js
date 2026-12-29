/* بيحفظ «صقر الرياض» على الجهاز عشان تشتغل من غير نت */
const C = 'riyadh-falcon-v4';
const FONT = 'https://fonts.googleapis.com/css2?family=Lalezar&family=Tajawal:wght@300;500;700&display=swap';

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(C);
  const page = await fetch('./', { cache: 'reload' });
  if (!page.ok) throw new Error('page ' + page.status);
  await c.put('./', page);
  await c.add('./apple-touch-icon.png').catch(() => {});
  /* الخطوط إضافة: لو ما اتحملتش اللعبة بتشتغل بخط الجهاز */
  try {
    const r = await fetch(FONT, { mode: 'cors' });
    if (r.ok) {
      const css = await r.clone().text();
      await c.put(FONT, r);
      await Promise.all([...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => c.add(m[1]).catch(() => {})));
    }
  } catch {}
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('riyadh-falcon-') && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET') return;
  if (q.mode === 'navigate') {
    /* فيه نت: أحدث نسخة. مفيش أو بطيء: النسخة المحفوظة */
    e.respondWith((async () => {
      const c = await caches.open(C), saved = await c.match('./');
      const net = fetch(q).then(async r => { if (r.ok) await c.put('./', r.clone()); return r; });
      if (!saved) return net;
      net.catch(() => {});
      return Promise.race([net.then(r => r.ok ? r : saved).catch(() => saved), new Promise(ok => setTimeout(ok, 3000, saved))]);
    })());
    return;
  }
  e.respondWith((async () => (await (await caches.open(C)).match(q)) || fetch(q))());
});
