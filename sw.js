// Kim Kime Yazıyor servis çalışanı.
// Tek işi: Android'de WhatsApp "Sohbeti dışa aktar" ile paylaşılan dosyayı
// telefonun içinde sayfaya teslim etmek. Dosya hiçbir sunucuya gönderilmez;
// bu cihazdaki geçici bir önbelleğe konur, sayfa açılınca okunup hemen silinir.
const SHARE_CACHE = 'kky-paylasim';
const SHARE_KEY = '/__paylasilan-sohbet';

// İnternet yokken de açılsın diye sayfanın kendi dosyalarının son hali bu cihazda tutulur.
// Önce her zaman internetten taze sürüm istenir; yalnızca bağlantı yoksa kopya kullanılır.
const SHELL_CACHE = 'kky-sayfa-v1';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL_CACHE).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== SHELL_CACHE && k !== SHARE_CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

async function networkFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const res = await fetch(request);
    if (res && res.ok && res.type === 'basic') cache.put(request, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    const hit = await cache.match(request, { ignoreSearch: request.mode === 'navigate' })
      || (request.mode === 'navigate' ? await cache.match('/') : null);
    if (hit) return hit;
    throw err;
  }
}

function pickFile(files) {
  const list = files.filter(f => f && typeof f === 'object' && 'size' in f && f.size > 0);
  return list.find(f => /\.(txt|zip)$/i.test(f.name || ''))
      || list.find(f => /^text\/|zip/i.test(f.type || ''))
      || list[0] || null;
}

async function handleShare(request) {
  try {
    const form = await request.formData();
    let file = pickFile(form.getAll('sohbet'));
    let name = file ? (file.name || 'sohbet.txt') : '';
    let body = file;
    if (!file) {
      const text = String(form.get('text') || '');
      if (text.length > 40) { body = new Blob([text], { type: 'text/plain' }); name = 'sohbet.txt'; }
    }
    if (body) {
      const cache = await caches.open(SHARE_CACHE);
      await cache.put(SHARE_KEY, new Response(body, {
        headers: { 'Content-Type': body.type || 'application/octet-stream', 'X-Dosya-Adi': encodeURIComponent(name) }
      }));
      return Response.redirect('/?paylasim=1', 303);
    }
  } catch (e) { /* aşağıda hata ekranına düşer */ }
  return Response.redirect('/?paylasim=0', 303);
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.origin === self.location.origin && url.pathname === '/paylas') {
    e.respondWith(handleShare(e.request));
  }
  else if (e.request.method === 'GET' && url.origin === self.location.origin) {
    e.respondWith(networkFirst(e.request));
  }
  // Başka sitelere giden istekler (yazı tipi, sayaç) olduğu gibi internetten gelir.
});
