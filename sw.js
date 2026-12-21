// Kim Kime Yazıyor servis çalışanı.
// Tek işi: Android'de WhatsApp "Sohbeti dışa aktar" ile paylaşılan dosyayı
// telefonun içinde sayfaya teslim etmek. Dosya hiçbir sunucuya gönderilmez;
// bu cihazdaki geçici bir önbelleğe konur, sayfa açılınca okunup hemen silinir.
const SHARE_CACHE = 'kky-paylasim';
const SHARE_KEY = '/__paylasilan-sohbet';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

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
  // Diğer tüm istekler olduğu gibi internetten gelir.
});
