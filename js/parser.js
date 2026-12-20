// WhatsApp "Sohbeti dışa aktar" dosyasını okur.
// Android ve iPhone, Türkçe ve İngilizce biçimleri destekler.
// Hiçbir veri bu dosyanın dışına gönderilmez: her şey tarayıcıda çalışır.

const INVIS = /[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;

// [31.12.2023 21:15:30] Ad: mesaj   (iPhone)
// [12/31/23, 9:15:30 PM] Ad: mesaj  (iPhone, İngilizce)
const IOS_RE = /^\[(\d{1,4})[./-](\d{1,2})[./-](\d{1,4}),?\s+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?\s*([AaPp]\.?\s?[Mm]\.?|ÖÖ|ÖS|öö|ös)?\]\s?(.*)$/;
// 31.12.2023 21:15 - Ad: mesaj      (Android)
// 12/31/23, 9:15 PM - Ad: mesaj     (Android, İngilizce)
const AND_RE = /^(\d{1,4})[./-](\d{1,2})[./-](\d{1,4}),?\s+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?\s*([AaPp]\.?\s?[Mm]\.?|ÖÖ|ÖS|öö|ös)?\s?[-–]\s(.*)$/;

const MEDIA_RE = /^<?(medya dahil edilmedi|media omitted|görüntü dahil edilmedi|image omitted|video dahil edilmedi|video omitted|ses dahil edilmedi|audio omitted|çıkartma dahil edilmedi|sticker omitted|gif dahil edilmedi|gif omitted|belge dahil edilmedi|document omitted|kişi kartı dahil edilmedi|contact card omitted)>?$/i;
const DELETED_RE = /^(bu mesaj silindi|bu mesajı sildiniz|this message was deleted|you deleted this message)\.?$/i;
const SYSTEM_RE = /(uçtan uca şifreli|end-to-end encrypted|güvenlik kodu|security code changed|bu grubu oluşturdu|created group|created this group|gruba ekledi|added you|grubu terk etti|left the group|kaybolan mesajlar|disappearing messages|cevapsız sesli arama|cevapsız görüntülü arama|missed voice call|missed video call|bu sohbet.*yedeklen)/i;
const EDITED_RE = /\s*<(bu mesaj düzenlendi|this message was edited)>\s*$/i;

function splitHead(rest) {
  // "Ad: mesaj" -> [ad, mesaj]; ":" yoksa sistem mesajıdır.
  const i = rest.indexOf(': ');
  if (i <= 0 || i > 80) return null;
  return [rest.slice(0, i).trim(), rest.slice(i + 2)];
}

export function parseChat(text) {
  text = String(text || '').replace(/\r\n?/g, '\n').replace(/\u202f|\u00a0/g, ' ');
  const lines = text.split('\n');
  const raw = [];
  let cur = null;
  for (let line of lines) {
    const clean = line.replace(INVIS, '');
    const m = IOS_RE.exec(clean) || AND_RE.exec(clean);
    if (m) {
      cur = { a: +m[1], b: +m[2], c: +m[3], h: +m[4], mi: +m[5], s: +(m[6] || 0), ap: m[7] || '', rest: m[8] };
      raw.push(cur);
    } else if (cur) {
      cur.rest += '\n' + clean;
    }
  }
  if (!raw.length) return { ok: false, error: 'format' };

  // Gün/ay sırasını bul: ilk alan 12'den büyükse gün önce, ikinci alan 12'den büyükse ay önce.
  let dayFirst = null, yearFirst = false;
  for (const r of raw) {
    if (r.a > 31) { yearFirst = true; break; }
    if (r.a > 12) { dayFirst = true; break; }
    if (r.b > 12) { dayFirst = false; break; }
  }
  if (dayFirst === null) dayFirst = true; // Türkiye varsayılanı

  const msgs = [];
  for (const r of raw) {
    let y, mo, d;
    if (yearFirst) { y = r.a; mo = r.b; d = r.c; }
    else if (dayFirst) { d = r.a; mo = r.b; y = r.c; }
    else { mo = r.a; d = r.b; y = r.c; }
    if (y < 100) y += 2000;
    let h = r.h;
    const ap = r.ap.toLowerCase().replace(/[.\s]/g, '');
    if (ap === 'pm' || ap === 'ös') { if (h < 12) h += 12; }
    else if ((ap === 'am' || ap === 'öö') && h === 12) h = 0;
    const t = new Date(y, mo - 1, d, h, r.mi, r.s);
    if (isNaN(t)) continue;
    const head = splitHead(r.rest);
    if (!head) continue; // sistem mesajı (şifreleme, gruba katıldı vb.)
    let [author, body] = head;
    body = body.replace(EDITED_RE, '').trim();
    if (body.length < 300 && SYSTEM_RE.test(body)) continue;
    const kind = MEDIA_RE.test(body) ? 'media' : DELETED_RE.test(body) ? 'deleted' : 'text';
    const mtype = kind !== 'media' ? null : /ses|audio/i.test(body) ? 'audio' : /görüntü|image|fotoğraf|photo/i.test(body) ? 'photo' : 'other';
    msgs.push({ t, author, body: kind === 'text' ? body : '', kind, mtype });
  }
  if (!msgs.length) return { ok: false, error: 'empty' };
  msgs.sort((x, y) => x.t - y.t);
  return { ok: true, msgs };
}

// Basit ZIP okuyucu (iPhone dışa aktarımı .zip verir). Sadece _chat.txt / .txt dosyasını açar.
export async function textFromFile(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  if (buf[0] === 0x50 && buf[1] === 0x4b) return await textFromZip(buf);
  return new TextDecoder('utf-8').decode(buf);
}

async function textFromZip(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  // Merkez dizinin sonunu bul
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('zip');
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const entries = [];
  for (let k = 0; k < count; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
    const off = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nlen));
    entries.push({ name, method, csize, off });
    p += 46 + nlen + xlen + clen;
  }
  const txt = entries.filter(e => /\.txt$/i.test(e.name) && !/__MACOSX/.test(e.name))
    .sort((a, b) => (/_chat\.txt$/i.test(b.name) ? 1 : 0) - (/_chat\.txt$/i.test(a.name) ? 1 : 0) || b.csize - a.csize)[0];
  if (!txt) throw new Error('zip-notxt');
  const lnl = dv.getUint16(txt.off + 26, true), lxl = dv.getUint16(txt.off + 28, true);
  const start = txt.off + 30 + lnl + lxl;
  const data = buf.subarray(start, start + txt.csize);
  let out;
  if (txt.method === 0) out = data;
  else if (txt.method === 8) {
    if (typeof DecompressionStream === 'undefined') throw new Error('zip-old');
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([data]).stream().pipeThrough(ds);
    out = new Uint8Array(await new Response(stream).arrayBuffer());
  } else throw new Error('zip-method');
  return new TextDecoder('utf-8').decode(out);
}
