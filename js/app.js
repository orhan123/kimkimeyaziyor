import { parseChat, textFromFile } from './parser.js?v=2';
import { computeStats } from './stats.js?v=2';
import { buildCards, renderCard } from './cards.js?v=2';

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

// İsim gizleme: varsayılan olarak baş harf
function makeNamer(people, show) {
  const used = new Map();
  return name => {
    if (show) return name.length > 14 ? name.slice(0, 13) + '…' : name;
    if (!used.has(name)) {
      let ini = (name.trim()[0] || '?').toLocaleUpperCase('tr');
      let label = ini + '.';
      let n = 2;
      while ([...used.values()].includes(label)) label = ini + n++ + '.';
      used.set(name, label);
    }
    return used.get(name);
  };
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
  count('analiz');
  count(state.stats.isGroup ? 'analiz-grup' : 'analiz-ikili');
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
  $('kind-note').textContent = state.stats.isGroup
    ? `${state.stats.people.length} kişilik grup, ${state.stats.total.toLocaleString('tr-TR')} mesaj`
    : `${state.stats.total.toLocaleString('tr-TR')} mesaj, ${state.stats.activeDays.toLocaleString('tr-TR')} gün`;
}

function blobOf(i) { return new Promise(r => state.canvases[i].toBlob(r, 'image/png')); }
function fname(i) { return `kimkimeyaziyor-${state.cards[i].id}.png`; }

async function shareCard(i) {
  const blob = await blobOf(i);
  const file = new File([blob], fname(i), { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: 'Sen de dene: https://orhan123.github.io/kimkimeyaziyor' });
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

// ---- olaylar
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
