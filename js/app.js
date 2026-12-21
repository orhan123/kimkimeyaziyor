import { parseChat, textFromFile } from './parser.js?v=4';
import { computeStats } from './stats.js?v=4';
import { buildCards, renderCard } from './cards.js?v=4';
import { SITE_URL } from './config.js?v=5';

// ---- Sayaç: sadece olay sayısı gönderilir (ör. "analiz tamamlandı +1").
// Sohbet içeriği, isim, dosya veya kişisel bilgi asla gönderilmez.
const NS = 'kimkimeyaziyor-2026';
const ref = (new URLSearchParams(location.search).get('ref') || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
function count(ev) {
  try {
    const keys = [ev];
    if (ref) keys.push(ref + '-' + ev);
    for (const k of keys) fetch(`https://abacus.jasoncameron.dev/hit/${NS}/${k}`, { mode: 'cors', keepalive: true }).catch(() => {});
  } catch (e) { /* sayaç çalışmasa da sayfa çalışır */ }
}
count('ziyaret');

const $ = id => document.getElementById(id);
const state = { stats: null, cards: [], showNames: false, canvases: [] };

// İsim gizleme: varsayılan olarak "Kişi A", "Kişi B"...
function makeNamer(people, show) {
  const map = new Map(people.map((p, i) => [p.name, 'Kişi ' + (i < 26 ? String.fromCharCode(65 + i) : i + 1)]));
  return name => show ? (name.length > 14 ? name.slice(0, 13) + '…' : name) : (map.get(name) || name);
}

function setView(v) {
  for (const id of ['view-start', 'view-busy', 'view-result']) $(id).hidden = id !== v;
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

function showError(msg) {
  setView('view-start');
  const e = $('err');
  e.textContent = msg; e.hidden = false;
}

async function handleFile(file) {
  $('err').hidden = true;
  if (!file) return;
  if (file.size > 80 * 1024 * 1024) return showError('Dosya çok büyük. Sohbeti "Medya olmadan" seçeneğiyle dışa aktarıp tekrar dene.');
  setView('view-busy');
  await new Promise(r => setTimeout(r, 50));
  let text;
  try { text = await textFromFile(file); }
  catch (e) {
    count('hata-dosya');
    return showError(e.message === 'zip-old'
      ? 'Telefonunun tarayıcısı bu .zip dosyasını açamadı. Dosyanın içindeki _chat.txt dosyasını seçmeyi dene.'
      : 'Bu dosyayı açamadım. WhatsApp\'tan dışa aktardığın .txt ya da .zip dosyasını seç.');
  }
  await runText(text, false);
}

async function runText(text, sample) {
  state.sample = sample;
  const r = parseChat(text);
  if (!r.ok) {
    count('hata-bicim');
    return showError('Bu dosyada WhatsApp mesajı bulamadım. Sohbeti WhatsApp\'ın "Sohbeti dışa aktar" seçeneğiyle aldığından emin ol.');
  }
  if (r.msgs.length < 20) {
    count('hata-kisa');
    return showError(`Sadece ${r.msgs.length} mesaj buldum. Kartlar için en az 20 mesajlık bir sohbet gerekiyor.`);
  }
  state.stats = computeStats(r.msgs);
  r.msgs.length = 0; // mesajları bellekten bırak
  count(sample ? 'ornek' : 'analiz');
  if (!sample) count(state.stats.isGroup ? 'analiz-grup' : 'analiz-ikili');
  await draw();
  setView('view-result');
}

async function draw() {
  try { await document.fonts.load('700 96px "Pixelify Sans"'); await document.fonts.load('500 48px "Pixelify Sans"'); } catch (e) {}
  const N = makeNamer(state.stats.people, state.showNames);
  state.cards = buildCards(state.stats, N);
  state.canvases = [];
  const wrap = $('cards');
  wrap.textContent = '';
  for (let i = 0; i < state.cards.length; i++) {
    const cv = await renderCard(state.cards[i], i, state.stats, N);
    state.canvases.push(cv);
    const fig = document.createElement('figure');
    fig.className = 'card';
    const img = document.createElement('img');
    img.alt = state.cards[i].title;
    img.src = cv.toDataURL('image/png');
    const bar = document.createElement('div');
    bar.className = 'card-actions';
    const share = document.createElement('button');
    share.type = 'button'; share.className = 'btn primary'; share.textContent = 'Paylaş';
    share.addEventListener('click', () => shareCard(i));
    const dl = document.createElement('button');
    dl.type = 'button'; dl.className = 'btn'; dl.textContent = 'İndir';
    dl.addEventListener('click', () => downloadCard(i));
    bar.append(share, dl);
    fig.append(img, bar);
    wrap.append(fig);
  }
  $('card-count').textContent = state.cards.length + ' kart';
  $('kind-note').textContent = (state.sample ? 'Örnek sohbet · ' : '') + (state.stats.isGroup
    ? `${state.stats.people.length} kişilik grup, ${state.stats.total.toLocaleString('tr-TR')} mesaj`
    : `${state.stats.total.toLocaleString('tr-TR')} mesaj, ${state.stats.activeDays.toLocaleString('tr-TR')} gün`);
}

function blobOf(i) { return new Promise(r => state.canvases[i].toBlob(r, 'image/png')); }
function fname(i) { return `kimkimeyaziyor-${state.cards[i].id}.png`; }

async function shareCard(i) {
  const blob = await blobOf(i);
  const file = new File([blob], fname(i), { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: 'Seninkini dene: ' + SITE_URL });
      count('paylas');
      return;
    } catch (e) { if (e.name === 'AbortError') return; }
  }
  downloadBlob(blob, fname(i));
  count('indir');
  toast('Paylaşma bu tarayıcıda yok, kartı indirdim. Galeriden paylaşabilirsin.');
}

async function downloadCard(i) {
  downloadBlob(await blobOf(i), fname(i));
  count('indir');
  toast('Kart indirildi.');
}

function downloadBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

let toastT;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3500);
}

// ---- örnek sohbet (gerçek kimsenin değil, sayfada üretilir)
function demoText() {
  const A = 'Deniz', B = 'Ece', lines = [];
  const say = ['günaydın ☀️', 'günaydın canım', 'tamam', 'tmm', 'iyi geceler 🌙', 'tatlı rüyalar', 'hahaha çok iyi', 'sjsjsjs', 'seni seviyorum ❤️', 'özledim', 'pardon geç gördüm', 'kusura bakma', 'ne zaman geliyorsun?', 'akşam ne yapıyoruz?', '<Medya dahil edilmedi>', 'naber', 'geliyorum', 'haha 😂😂', 'bunu gördün mü', 'yok ya', 'olur 👍', 'çok iyiymiş', 'yarın konuşuruz', 'uyudun mu?', 'kahve?', 'sonra ararım', 'aşkım', 'film izleyelim mi'];
  let s = 11; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const p2 = n => String(n).padStart(2, '0');
  for (let d = 0; d < 90; d++) {
    if (d === 40 || d === 41) continue; // küslük :)
    let t = new Date(2026, 8, 1 + d, 7 + Math.floor(rnd() * 16), Math.floor(rnd() * 60));
    let who = rnd() < .6 ? B : A;
    const n = 4 + Math.floor(rnd() * 16);
    for (let i = 0; i < n; i++) {
      t = new Date(t.getTime() + (who === A ? 1 + rnd() * 30 : 1 + rnd() * 6) * 60000);
      lines.push(`${p2(t.getDate())}.${p2(t.getMonth() + 1)}.${t.getFullYear()} ${p2(t.getHours())}:${p2(t.getMinutes())} - ${who}: ${say[Math.floor(rnd() * say.length)]}`);
      if (rnd() < (who === B ? .4 : .7)) who = who === A ? B : A;
    }
  }
  return lines.join('\n');
}

// ---- olaylar
$('demo').addEventListener('click', async () => { $('err').hidden = true; setView('view-busy'); await new Promise(r => setTimeout(r, 50)); await runText(demoText(), true); });
$('copylink').addEventListener('click', async () => {
  count('adres-kopyala');
  try { await navigator.clipboard.writeText(SITE_URL); toast('Sayfa adresi kopyalandı. Hikâyende bağlantı çıkartmasına yapıştırabilirsin.'); }
  catch (e) { toast('Kopyalanamadı. Adres: ' + SITE_URL); }
});
$('file').addEventListener('change', e => handleFile(e.target.files[0]));
const drop = $('drop');
['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => handleFile(e.dataTransfer.files[0]));
$('names').addEventListener('change', async e => { state.showNames = e.target.checked; await draw(); });
$('again').addEventListener('click', () => { state.stats = null; $('file').value = ''; $('names').checked = false; state.showNames = false; setView('view-start'); });
$('premium').addEventListener('click', () => {
  count('premium-ilgi');
  $('premium').disabled = true;
  $('premium').textContent = 'Not aldık, teşekkürler!';
  $('premium-note').hidden = false;
});
document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-selected', x === b));
  document.querySelectorAll('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== b.dataset.tab; });
}));
if (/iPhone|iPad|iPod/.test(navigator.userAgent)) document.querySelector('[data-tab="ios"]').click();

// ---- Uygulama (PWA): ana ekrana ekleme ve WhatsApp'tan doğrudan paylaşım
const isApp = matchMedia('(display-mode: standalone)').matches || document.referrer.startsWith('android-app://');
if (isApp) document.documentElement.classList.add('app');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

// Paylaşım listesinden gelen sohbet dosyasını cihazdaki geçici önbellekten al, hemen sil.
async function takeShared() {
  const p = new URLSearchParams(location.search).get('paylasim');
  if (p === null) return;
  history.replaceState(null, '', location.pathname);
  if (p !== '1') { count('hata-paylasim'); return showError('Paylaşılan dosyayı alamadım. Sohbeti tekrar "Sohbeti dışa aktar" ile paylaşmayı ya da dosyayı seçmeyi dene.'); }
  try {
    const cache = await caches.open('kky-paylasim');
    const res = await cache.match('/__paylasilan-sohbet');
    await cache.delete('/__paylasilan-sohbet');
    if (!res) return showError('Paylaşılan dosya bulunamadı. Sohbeti WhatsApp\'tan tekrar paylaş.');
    const name = decodeURIComponent(res.headers.get('X-Dosya-Adi') || 'sohbet.txt');
    const blob = await res.blob();
    count('paylasimdan-geldi');
    await handleFile(new File([blob], name, { type: blob.type }));
  } catch (e) {
    count('hata-paylasim');
    showError('Paylaşılan dosyayı açamadım. Sohbet dosyanı seç düğmesiyle dene.');
  }
}
takeShared();

let installEvt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installEvt = e;
  $('install').hidden = false;
});
$('install').addEventListener('click', async () => {
  if (!installEvt) return;
  count('yukle-tik');
  installEvt.prompt();
  const r = await installEvt.userChoice.catch(() => null);
  if (r && r.outcome === 'accepted') { count('yuklendi'); $('install').hidden = true; toast('Eklendi! Artık WhatsApp\'ta "Sohbeti dışa aktar" dediğinde listede Kim Kime Yazıyor çıkacak.'); }
  installEvt = null;
});
window.addEventListener('appinstalled', () => { $('install').hidden = true; });
