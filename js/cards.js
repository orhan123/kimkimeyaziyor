// Pixel-art paylaşım kartlarını canvas ile çizer (1080x1920, hikâye boyutu).

import { SITE_HOST as SITE } from './config.js?v=4';
export { SITE };

const W = 1080, H = 1920;
const C = {
  night: '#24163f', plum: '#3a1f5c', pink: '#ff5fa2', yellow: '#ffd23f', cyan: '#3ee0cf',
  cream: '#fff4e6', red: '#ff4d4d', blue: '#4d7cff', green: '#5bd96b', ink: '#120a22',
};
const THEMES = [
  { bg: C.night, fg: C.cream, a: C.pink, b: C.cyan },
  { bg: '#ff9f1c', fg: C.ink, a: '#7a1fa2', b: C.cream },
  { bg: '#16324f', fg: C.cream, a: C.yellow, b: C.pink },
  { bg: C.pink, fg: C.ink, a: C.night, b: C.cream },
  { bg: '#0f3d3a', fg: C.cream, a: C.cyan, b: C.yellow },
  { bg: C.yellow, fg: C.ink, a: '#d7263d', b: C.night },
  { bg: '#2d1e2f', fg: C.cream, a: '#ff7b54', b: C.cyan },
  { bg: C.cyan, fg: C.ink, a: C.night, b: C.pink },
];

// 1 = ana renk, 2 = ikinci renk, 3 = açık renk
const SPR = {
  heart: ['0110110', '1111111', '1131111', '1111111', '0111110', '0011100', '0001000'],
  sun: ['001010100', '000111000', '101111101', '011111110', '111111111', '011111110', '101111101', '000111000', '001010100'],
  moon: ['0011100', '0111000', '1110000', '1110000', '1110000', '0111000', '0011100'],
  bubble: ['011111110', '111111111', '113131311', '111111111', '011111110', '001100000', '011000000'],
  clock: ['0011100', '0100010', '1001001', '1001101', '1000001', '0100010', '0011100'],
  crown: ['1001001', '1101011', '1111111', '1131311', '1111111'],
  skull: ['0111110', '1111111', '1001001', '1111111', '0111110', '0101010'],
  star: ['0001000', '0011100', '1111111', '0111110', '0110110', '1000001'],
  zzz: ['11110', '00010', '00100', '01000', '11110'],
  laugh: ['0111110', '1111111', '1311131', '1111111', '1333331', '0133310', '0011100'],
  qmark: ['011110', '110011', '000011', '000110', '001100', '000000', '001100'],
  camera: ['00111000', '11111111', '11133111', '11311311', '11311311', '11133111', '11111111'],
  scroll: ['1111110', '1333311', '1311111', '1333311', '1311111', '1333311', '0111111'],
  trash: ['0011100', '1111111', '0111110', '0101010', '0101010', '0101010', '0111110'],
  flower: ['0101010', '1111111', '0113110', '1111111', '0101010', '0002000', '0002000'],
  cal: ['0100010', '1111111', '1333331', '1313131', '1333331', '1313131', '1111111'],
  fire: ['0001000', '0011000', '0011100', '0111110', '1113111', '1133311', '0111110'],
  sleep: ['1111111', '0000011', '0001100', '0110000', '1111111'],
  mask: ['1111111', '1311131', '1111111', '1100011', '0111110'],
  envelope: ['111111111', '133333331', '113333311', '131131131', '133111331', '133333331', '111111111'],
  mic: ['0011100', '0111110', '0111110', '0111110', '1011101', '0100010', '0011100', '0001000', '0111110'],
  bolt: ['000110', '001100', '011000', '111110', '001100', '011000', '110000'],
};

let CUR = null; // o an çizilen kartın teması: arka planla aynı renkte sprite görünmesin diye
function sprite(ctx, name, x, y, px, c1, c2 = c1, c3 = '#ffffff') {
  const rows = SPR[name];
  const same = c => CUR && c && c.toLowerCase() === CUR.bg.toLowerCase();
  if (same(c1)) c1 = CUR.fg; if (same(c2)) c2 = CUR.fg; if (same(c3)) c3 = CUR.a;
  rows.forEach((r, j) => [...r].forEach((v, i) => {
    if (v === '0') return;
    ctx.fillStyle = v === '1' ? c1 : v === '2' ? c2 : c3;
    ctx.fillRect(x + i * px, y + j * px, px, px);
  }));
  return { w: rows[0].length * px, h: rows.length * px };
}

function bgPattern(ctx, t, seed) {
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  let s = seed * 9301 + 49297;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  ctx.globalAlpha = 0.18;
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rnd() * 54) * 20, y = Math.floor(rnd() * 96) * 20;
    ctx.fillStyle = rnd() > 0.5 ? t.a : t.b;
    const z = rnd() > 0.8 ? 20 : 10;
    ctx.fillRect(x, y, z, z);
  }
  ctx.globalAlpha = 1;
  // pixel çerçeve
  ctx.fillStyle = t.fg;
  for (let i = 0; i < W; i += 40) { ctx.fillRect(i, 0, 20, 20); ctx.fillRect(i + 20, H - 20, 20, 20); }
  for (let j = 0; j < H; j += 40) { ctx.fillRect(0, j + 20, 20, 20); ctx.fillRect(W - 20, j, 20, 20); }
}

function font(size, weight = 700) { return `${weight} ${size}px "Pixelify Sans", "VT323", monospace`; }

function wrap(ctx, text, x, y, maxW, lh, align = 'center') {
  ctx.textAlign = align;
  const words = String(text).split(/\s+/);
  let line = '', lines = [];
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
  return lines.length * lh;
}

function fit(ctx, text, size, maxW, weight) {
  let s = size;
  ctx.font = font(s, weight);
  while (ctx.measureText(text).width > maxW && s > 30) { s -= 4; ctx.font = font(s, weight); }
  return s;
}

function header(ctx, t, kicker, title) {
  ctx.fillStyle = t.a; ctx.fillRect(80, 120, 20 + ctx.measureText(kicker).width, 0);
  ctx.font = font(44, 600); ctx.textAlign = 'left';
  const kw = ctx.measureText(kicker).width;
  ctx.fillStyle = t.a; ctx.fillRect(80, 130, kw + 48, 72);
  ctx.fillStyle = t.bg; ctx.fillText(kicker, 104, 182);
  ctx.fillStyle = t.fg; ctx.font = font(96);
  wrap(ctx, title, 80, 330, W - 160, 104, 'left');
}

function footer(ctx, t) {
  ctx.fillStyle = t.fg; ctx.globalAlpha = 0.9;
  ctx.font = font(40, 600); ctx.textAlign = 'center';
  ctx.fillText(SITE, W / 2, H - 120);
  ctx.globalAlpha = 0.6; ctx.font = font(30, 400);
  ctx.fillText('Sohbetin telefonundan çıkmadan analiz edildi', W / 2, H - 70);
  ctx.globalAlpha = 1;
}

function bars(ctx, t, rows, y, unit = '') {
  // rows: [{label, value, text}]
  const max = Math.max(1, ...rows.map(r => r.value));
  const colors = [t.a, t.b, C.yellow, C.cyan, C.pink, C.red].filter(c => c.toLowerCase() !== t.bg.toLowerCase());
  rows.forEach((r, i) => {
    const yy = y + i * 210;
    ctx.fillStyle = t.fg; ctx.font = font(56); ctx.textAlign = 'left';
    ctx.fillText(r.label, 100, yy);
    ctx.textAlign = 'right'; ctx.fillText(r.text ?? (r.value + unit), W - 100, yy);
    const full = W - 200, bw = Math.max(20, Math.round((r.value / max) * full / 20) * 20);
    ctx.fillStyle = t.fg; ctx.globalAlpha = 0.15; ctx.fillRect(100, yy + 30, full, 80); ctx.globalAlpha = 1;
    ctx.fillStyle = colors[i % colors.length];
    for (let x = 0; x < bw; x += 40) ctx.fillRect(100 + x, yy + 30, Math.min(36, bw - x), 80);
  });
  return y + rows.length * 210;
}

function big(ctx, t, text, y, color) {
  const s = fit(ctx, text, 220, W - 160, 700);
  ctx.fillStyle = color || t.a; ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, y);
  return s;
}

function line(ctx, t, text, y, size = 56, color, weight = 500) {
  ctx.fillStyle = color || t.fg; ctx.font = font(size, weight);
  return wrap(ctx, text, W / 2, y, W - 180, size * 1.25);
}

// ---------- yardımcı metinler ----------
export function fmtDur(ms) {
  if (ms == null) return '-';
  const m = ms / 60000;
  if (m < 1) return Math.max(1, Math.round(ms / 1000)) + ' sn';
  if (m < 60) return Math.round(m) + ' dk';
  const h = m / 60;
  if (h < 48) return (h < 10 ? h.toFixed(1).replace('.', ',') : Math.round(h)) + ' saat';
  return Math.round(h / 24) + ' gün';
}
const TR_MONTH = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export function fmtDate(d) { return d.getDate() + ' ' + TR_MONTH[d.getMonth()] + ' ' + d.getFullYear(); }
function pct(x) { return '%' + Math.round(x * 100); }
function num(n) { return n.toLocaleString('tr-TR'); }

// ---------- kart tanımları ----------
// Her kart: {id, title, draw(ctx, t, s, N)} — N(name) görünen ismi verir.
function coupleCards(s, N) {
  const [p1, p2] = s.people;
  const cards = [];
  const diff = Math.abs(p1.share - p2.share);

  cards.push({
    id: 'kim-kime', title: 'Kim kime yazıyor?', draw(ctx, t) {
      header(ctx, t, 'KİM KİME YAZIYOR', diff < 0.04 ? 'Berabere! İkiniz de aynı tempoda' : `${N(p1.name)} daha çok yazıyor`);
      sprite(ctx, 'bubble', W / 2 - 160, 620, 40, t.a, t.a, t.bg);
      bars(ctx, t, [p1, p2].map(p => ({ label: N(p.name), value: p.msgs, text: pct(p.share) })), 1080);
      line(ctx, t, `Toplam ${num(s.total)} mesaj, ${num(s.activeDays)} gün`, 1560, 52);
      footer(ctx, t);
    }
  });

  const mTot = p1.morning + p2.morning;
  if (mTot >= 1) {
    const mw = p1.morning >= p2.morning ? p1 : p2, ml = mw === p1 ? p2 : p1;
    cards.push({
      id: 'gunaydin', title: 'Günaydın\'ı kim diyor?', draw(ctx, t) {
        header(ctx, t, 'GÜNAYDIN', mw.morning === ml.morning ? 'Günaydın yarışı berabere' : `Günaydın'ı hep ${N(mw.name)} diyor`);
        sprite(ctx, 'sun', W / 2 - 162, 600, 36, C.yellow, C.yellow, '#fff');
        bars(ctx, t, [mw, ml].map(p => ({ label: N(p.name), value: p.morning, text: p.morning + ' kez' })), 1080);
        line(ctx, t, ml.morning === 0 ? `${N(ml.name)} hiç günaydın dememiş 👀` : `${N(ml.name)}, sıra sende`, 1560, 52);
        footer(ctx, t);
      }
    });
  }

  if (s.longestGap.ms > 3 * 3600e3) {
    cards.push({
      id: 'kusluk', title: 'Küslük rekoru', draw(ctx, t) {
        header(ctx, t, 'KÜSLÜĞÜ BOZAN', `Küslüğü ${N(s.longestGap.breaker)} bozdu`);
        sprite(ctx, 'zzz', W / 2 - 100, 560, 40, t.a);
        ctx.font = font(220); big(ctx, t, fmtDur(s.longestGap.ms), 1000);
        line(ctx, t, `${fmtDate(s.longestGap.from)} → ${fmtDate(s.longestGap.to)}`, 1160, 48);
        line(ctx, t, 'En uzun sessizliğiniz buydu', 1340, 60, t.a, 700);
        footer(ctx, t);
      }
    });
  }

  if (p1.replyMedian != null && p2.replyMedian != null) {
    const fast = p1.replyMedian <= p2.replyMedian ? p1 : p2, slow = fast === p1 ? p2 : p1;
    cards.push({
      id: 'cevap', title: 'Cevap hızı', draw(ctx, t) {
        header(ctx, t, 'CEVAP HIZI', slow.replyMedian - fast.replyMedian <= Math.max(60000, 0.1 * slow.replyMedian) ? 'İkiniz de aynı hızda cevaplıyorsunuz' : `${N(fast.name)} şimşek gibi`);
        sprite(ctx, 'bolt', W / 2 - 120, 600, 40, C.yellow);
        bars(ctx, t, [fast, slow].map(p => ({ label: N(p.name), value: p.replyMedian, text: fmtDur(p.replyMedian) })), 1080);
        line(ctx, t, 'Ortalama cevap süresi (tipik değer)', 1560, 44);
        footer(ctx, t);
      }
    });
  }

  cards.push({
    id: 'baslatan', title: 'Sohbeti kim başlatıyor?', draw(ctx, t) {
      const st = p1.starts >= p2.starts ? p1 : p2, other = st === p1 ? p2 : p1;
      header(ctx, t, 'İLK MESAJ', `Sohbeti genelde ${N(st.name)} başlatıyor`);
      sprite(ctx, 'star', W / 2 - 140, 640, 40, t.a);
      bars(ctx, t, [st, other].map(p => ({ label: N(p.name), value: p.starts, text: p.starts + ' kez' })), 1080);
      line(ctx, t, '6 saatten uzun sessizlikten sonra ilk yazan', 1560, 44);
      footer(ctx, t);
    }
  });

  const night = [p1, p2].sort((a, b) => b.nightShare - a.nightShare)[0];
  cards.push({
    id: 'gece', title: 'Gece kuşu', draw(ctx, t) {
      header(ctx, t, 'GECE KUŞU', night.night ? `Gece kuşu: ${N(night.name)}` : 'İkiniz de erken yatıyorsunuz');
      sprite(ctx, 'moon', W / 2 - 140, 600, 40, C.yellow);
      bars(ctx, t, [p1, p2].map(p => ({ label: N(p.name), value: p.night, text: p.night + ' mesaj' })), 1080);
      line(ctx, t, `Gece 00:00-05:00 arası. En yoğun saatiniz: ${String(s.peakHour).padStart(2, '0')}:00`, 1560, 44);
      footer(ctx, t);
    }
  });

  if (p1.love + p2.love > 0) {
    const lw = p1.love >= p2.love ? p1 : p2, ll = lw === p1 ? p2 : p1;
    cards.push({
      id: 'sevgi', title: 'Sevgi sayacı', draw(ctx, t) {
        header(ctx, t, 'SEVGİ SAYACI', lw.love === ll.love ? 'Sevgide eşitlik var' : `${N(lw.name)} sevgisini daha çok söylüyor`);
        sprite(ctx, 'heart', W / 2 - 140, 620, 40, C.red, C.red, '#fff');
        bars(ctx, t, [lw, ll].map(p => ({ label: N(p.name), value: p.love, text: p.love + ' kez' })), 1080);
        line(ctx, t, '"Seni seviyorum", "aşkım", "canım"...', 1560, 44);
        footer(ctx, t);
      }
    });
  }

  cards.push(summaryCard(s, N));
  return cards;
}

function groupCards(s, N) {
  const ppl = s.people, cards = [];
  const top3 = ppl.slice(0, 4);
  cards.push({
    id: 'geveze', title: 'Grubun en gevezesi', draw(ctx, t) {
      header(ctx, t, 'EN GEVEZE', `Grubun sesi: ${N(ppl[0].name)}`);
      sprite(ctx, 'crown', W / 2 - 140, 600, 40, C.yellow, C.yellow, t.a);
      bars(ctx, t, top3.map(p => ({ label: N(p.name), value: p.msgs, text: pct(p.share) })), 900);
      footer(ctx, t);
    }
  });
  const quiet = ppl[ppl.length - 1];
  cards.push({
    id: 'sessiz', title: 'Sessiz kahraman', draw(ctx, t) {
      header(ctx, t, 'SESSİZ KAHRAMAN', `${N(quiet.name)} okuyor ama yazmıyor`);
      sprite(ctx, 'zzz', W / 2 - 100, 640, 40, t.a);
      ctx.font = font(220); big(ctx, t, pct(quiet.share), 1100);
      line(ctx, t, `Mesajların sadece ${pct(quiet.share)}'i ondan`, 1280, 56);
      footer(ctx, t);
    }
  });
  const killer = [...ppl].sort((a, b) => b.lastWord - a.lastWord)[0];
  cards.push({
    id: 'katil', title: 'Sohbet katili', draw(ctx, t) {
      header(ctx, t, 'SOHBET KATİLİ', `${N(killer.name)} yazınca herkes susuyor`);
      sprite(ctx, 'skull', W / 2 - 140, 620, 40, t.fg, t.fg, t.bg);
      ctx.font = font(220); big(ctx, t, killer.lastWord + ' kez', 1100);
      line(ctx, t, 'Son mesajı attı, grup 6 saatten uzun sustu', 1280, 52);
      footer(ctx, t);
    }
  });
  const morning = [...ppl].sort((a, b) => b.morning - a.morning)[0];
  if (morning.morning > 0) cards.push({
    id: 'gunaydin', title: 'Grubun günaydıncısı', draw(ctx, t) {
      header(ctx, t, 'GÜNAYDIN', `Günaydın'ı hep ${N(morning.name)} diyor`);
      sprite(ctx, 'sun', W / 2 - 162, 600, 36, C.yellow, C.yellow, '#fff');
      ctx.font = font(220); big(ctx, t, morning.morning + ' kez', 1100);
      footer(ctx, t);
    }
  });
  const night = [...ppl].sort((a, b) => b.night - a.night)[0];
  if (night.night > 0) cards.push({
    id: 'gece', title: 'Gece kuşu', draw(ctx, t) {
      header(ctx, t, 'GECE KUŞU', `Gece kuşu: ${N(night.name)}`);
      sprite(ctx, 'moon', W / 2 - 140, 600, 40, C.yellow);
      ctx.font = font(220); big(ctx, t, night.night + ' mesaj', 1100);
      line(ctx, t, 'Gece 00:00-05:00 arası', 1280, 52);
      footer(ctx, t);
    }
  });
  cards.push(summaryCard(s, N));
  return cards;
}

function summaryCard(s, N) {
  return {
    id: 'ozet', title: 'Sohbet karnesi', draw(ctx, t) {
      header(ctx, t, 'SOHBET KARNESİ', s.isGroup ? 'Grubunuzun özeti' : 'Sohbetinizin özeti');
      const rows = [
        ['Toplam mesaj', num(s.total)],
        ['İlk mesaj', fmtDate(s.first)],
        ['En yoğun gün', s.busiest ? `${num(s.busiest.count)} mesaj` : '-'],
        ['En uzun seri', `${s.bestStreak} gün üst üste`],
        ['En çok kelime', s.topWords[0] ? s.topWords[0][0] : '-'],
        ['En çok emoji', s.topEmoji[0] ? s.topEmoji[0][0] : '-'],
      ];
      let y = 620;
      for (const [k, v] of rows) {
        ctx.fillStyle = t.fg; ctx.globalAlpha = 0.12; ctx.fillRect(80, y - 70, W - 160, 110); ctx.globalAlpha = 1;
        ctx.fillStyle = t.fg; ctx.font = font(48, 500); ctx.textAlign = 'left'; ctx.fillText(k, 110, y);
        ctx.fillStyle = t.a; ctx.font = font(60, 700); ctx.textAlign = 'right';
        ctx.font = (/\p{Extended_Pictographic}/u.test(v) ? '64px sans-serif' : font(fit(ctx, v, 60, 460, 700)));
        ctx.fillText(v, W - 110, y + 4);
        y += 150;
      }
      footer(ctx, t);
    }
  };
}

// ---------- ek kartlar ----------
const WD = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const MSHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

function columns(ctx, t, vals, labels, y, h, every = 1) {
  const n = vals.length, max = Math.max(1, ...vals);
  const x0 = 100, w = W - 200, cw = Math.floor(w / n);
  const peak = vals.indexOf(max);
  ctx.fillStyle = t.fg; ctx.globalAlpha = 0.12; ctx.fillRect(x0, y, w, h); ctx.globalAlpha = 1;
  vals.forEach((v, i) => {
    const bh = Math.round((v / max) * h / 20) * 20;
    ctx.fillStyle = i === peak ? t.a : t.b;
    for (let yy = 0; yy < bh; yy += 20) ctx.fillRect(x0 + i * cw + 2, y + h - yy - 16, cw - 4, 16);
  });
  ctx.fillStyle = t.fg; ctx.font = font(30, 500); ctx.textAlign = 'center';
  labels.forEach((l, i) => { if (i % every === 0 || i === peak) ctx.fillText(l, x0 + i * cw + cw / 2, y + h + 44); });
}

function emojiText(ctx, e, x, y, size) {
  ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  ctx.textAlign = 'center'; ctx.fillText(e, x, y);
}

// İkili karşılaştırma kartı
function vs(o, s, N) {
  const [p1, p2] = s.people;
  const v1 = o.val(p1), v2 = o.val(p2);
  if (v1 + v2 < (o.min ?? 3)) return null;
  const hi = o.lowWins ? (v1 <= v2 ? p1 : p2) : (v1 >= v2 ? p1 : p2), lo = hi === p1 ? p2 : p1;
  const tie = Math.abs(v1 - v2) <= Math.max(1, 0.05 * Math.max(v1, v2));
  return {
    id: o.id, title: o.kicker, draw(ctx, t) {
      header(ctx, t, o.kicker, tie && o.tie ? o.tie : o.title(N(hi.name), N(lo.name)));
      const [sp, px, c1, c2, c3] = o.sprite;
      const dim = { w: SPR[sp][0].length * px };
      sprite(ctx, sp, W / 2 - dim.w / 2, 620, px, c1(t), (c2 || c1)(t), (c3 || (() => t.bg))(t));
      bars(ctx, t, [hi, lo].map(p => ({ label: N(p.name), value: o.val(p), text: o.fmt(o.val(p)) })), 1080);
      if (o.note) line(ctx, t, typeof o.note === 'function' ? o.note(N(hi.name), N(lo.name)) : o.note, 1560, 44);
      footer(ctx, t);
    }
  };
}

// Grupta kazanan kartı
function champ(o, s, N) {
  const ppl = [...s.people].sort((a, b) => o.val(b) - o.val(a));
  if (o.val(ppl[0]) < (o.min ?? 3)) return null;
  return {
    id: o.id, title: o.kicker, draw(ctx, t) {
      header(ctx, t, o.kicker, o.title(N(ppl[0].name)));
      const [sp, px, c1, c2, c3] = o.sprite;
      sprite(ctx, sp, W / 2 - SPR[sp][0].length * px / 2, 600, px, c1(t), (c2 || c1)(t), (c3 || (() => t.bg))(t));
      bars(ctx, t, ppl.slice(0, 4).map(p => ({ label: N(p.name), value: o.val(p), text: o.fmt(o.val(p)) })), 880);
      if (o.note) line(ctx, t, o.note, 1690, 36);
      footer(ctx, t);
    }
  };
}

const A = t => t.a, B = t => t.b, F = t => t.fg, Y = () => C.yellow, R = () => C.red, WH = () => '#ffffff';
const times = n => n + ' kez';

function sharedDefs() {
  return [
    { id: 'kahkaha', kicker: 'KAHKAHA METRE', val: p => p.laugh, fmt: times, sprite: ['laugh', 40, Y, Y, () => C.ink],
      title: (w) => `En çok ${w} gülüyor`, tie: 'İkiniz de aynı esprilere gülüyorsunuz', gtitle: w => `Grubun gülen yüzü: ${w}`,
      note: '"hahaha", "sjsjsj", 😂 sayıldı' },
    { id: 'ozur', kicker: 'ÖZÜR DİLERİM', val: p => p.sorry, fmt: times, sprite: ['flower', 40, () => C.pink, () => C.green, Y], min: 2,
      title: (w, l) => `Özrü hep ${w} diliyor`, tie: 'Özürde eşitlik var', gtitle: w => `Grubun özür makinesi: ${w}`,
      note: '"Özür dilerim", "kusura bakma", "pardon"' },
    { id: 'ozlem', kicker: 'ÖZLEM SAYACI', val: p => p.miss, fmt: times, sprite: ['envelope', 40, () => C.pink, () => C.pink, () => C.cream], min: 1,
      title: (w, l) => `${w} daha çok özlüyor`, tie: 'İkiniz de birbirinizi aynı özlüyorsunuz', gtitle: w => `Grubu en çok özleyen: ${w}`,
      note: '"Özledim", "özlüyorum", "miss you"' },
    { id: 'iyigece', kicker: "İYİ GECELER'Cİ", val: p => p.gn, fmt: times, sprite: ['moon', 40, Y], min: 2,
      title: (w) => `İyi geceleri hep ${w} diyor`, tie: 'İyi geceler yarışı berabere', gtitle: w => `Grubun iyi geceler'cisi: ${w}`,
      note: '"İyi geceler", "tatlı rüyalar", "iyi uykular"' },
    { id: 'sesli', kicker: 'SESLİ MESAJ KRALI', val: p => p.audio, fmt: n => n + ' ses', sprite: ['mic', 36, A, A, WH], min: 3,
      title: (w) => `${w} yazmıyor, konuşuyor`, tie: 'Sesli mesajda eşitlik', gtitle: w => `Grubun podcast'çisi: ${w}`,
      note: 'Gönderilen sesli mesajlar' },
    { id: 'burst', kicker: 'CEVAP BEKLEMEYEN', val: p => p.maxBurst, fmt: n => n + ' üst üste', sprite: ['bubble', 40, A, A, F], min: 6,
      title: (w) => `${w} cevap beklemeden yazıyor`, tie: 'İkiniz de seri yazıyorsunuz', gtitle: w => `Grubun seri yazanı: ${w}`,
      note: 'Araya kimse girmeden gönderilen en uzun mesaj serisi' },
    { id: 'soru', kicker: 'SORU MAKİNESİ', val: p => p.questions, fmt: n => n + ' soru', sprite: ['qmark', 44, A],
      title: (w) => `${w} sürekli soru soruyor`, tie: 'İkiniz de meraklısınız', gtitle: w => `Grubun meraklısı: ${w}`,
      note: (w, l) => `Cevaplayan taraf: ${l}` },
    { id: 'tamam', kicker: 'TAMAMCI', val: p => p.ok, fmt: times, sprite: ['mask', 40, A], min: 3,
      title: (w) => `${w} "tamam" deyip geçiyor`, tie: 'İkiniz de "tamam"cısınız', gtitle: w => `Grubun "tamam"cısı: ${w}`,
      note: 'Sadece "tamam", "tmm", "ok" yazılan mesajlar' },
    { id: 'destan', kicker: 'DESTAN YAZARI', val: p => Math.round(p.wordsPerMsg * 10) / 10, fmt: n => String(n).replace('.', ',') + ' kelime', sprite: ['scroll', 40, F, F, A], min: 1,
      title: (w, l) => `${w} destan yazıyor, ${l} telgraf çekiyor`, tie: 'Mesaj uzunluklarınız aynı', gtitle: w => `Grubun romancısı: ${w}`,
      note: 'Mesaj başına ortalama kelime' },
    { id: 'medya', kicker: 'FOTOĞRAF MUHABİRİ', val: p => p.media, fmt: n => n + ' medya', sprite: ['camera', 40, F, F, A], min: 5,
      title: (w) => `Fotoğrafları hep ${w} atıyor`, tie: 'Fotoğraflarda eşitlik var', gtitle: w => `Grubun muhabiri: ${w}`,
      note: 'Fotoğraf, video, ses ve çıkartmalar' },
    { id: 'silinen', kicker: 'SİLİNEN MESAJLAR', val: p => p.deleted, fmt: n => n + ' mesaj', sprite: ['trash', 40, F], min: 2,
      title: (w) => `${w} yazıp yazıp siliyor 👀`, tie: 'İkiniz de pişman oluyorsunuz', gtitle: w => `Grubun pişmanı: ${w}`,
      note: '"Bu mesaj silindi"' },
  ];
}

function hourCard(s) {
  return {
    id: 'saat', title: 'Sohbet saatiniz', draw(ctx, t) {
      const ph = String(s.peakHour).padStart(2, '0');
      header(ctx, t, 'SOHBET SAATİ', `En hareketli saat ${ph}:00`);
      sprite(ctx, 'clock', W / 2 - 140, 600, 40, t.a, t.a, t.bg);
      columns(ctx, t, s.perHour, s.perHour.map((_, i) => String(i).padStart(2, '0')), 1000, 500, 6);
      const night = s.perHour.slice(0, 5).reduce((a, b) => a + b, 0) / s.total;
      line(ctx, t, night > 0.12 ? 'Gece kuşu bir sohbet bu' : s.peakHour < 12 ? 'Sabahçısınız' : 'Akşamları canlanıyorsunuz', 1660, 48);
      footer(ctx, t);
    }
  };
}

function weekdayCard(s) {
  const i = s.perWeekday.indexOf(Math.max(...s.perWeekday));
  return {
    id: 'gunler', title: 'Haftanın günü', draw(ctx, t) {
      header(ctx, t, 'HAFTANIN GÜNÜ', `En çok ${WD[i]} konuşuyorsunuz`);
      sprite(ctx, 'cal', W / 2 - 140, 600, 40, t.a, t.a, t.bg);
      columns(ctx, t, s.perWeekday, ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'], 1000, 500);
      const wk = (s.perWeekday[5] + s.perWeekday[6]) / s.total;
      line(ctx, t, wk < 0.2 ? 'Hafta sonu sessizlik var 🤔' : wk > 0.35 ? 'Hafta sonları dolu dolu' : 'Her gün aynı tempo', 1660, 48);
      footer(ctx, t);
    }
  };
}

function monthCard(s) {
  const pm = s.perMonth.slice(-12);
  if (pm.length < 3) return null;
  const vals = pm.map(x => x[1]);
  const i = vals.indexOf(Math.max(...vals));
  const [y, m] = pm[i][0].split('-').map(Number);
  return {
    id: 'aylar', title: 'En sıcak ay', draw(ctx, t) {
      header(ctx, t, 'EN SICAK AY', `${TR_MONTH[m - 1]} ${y} alev almış`);
      sprite(ctx, 'fire', W / 2 - 140, 600, 40, C.red, C.red, C.yellow);
      columns(ctx, t, vals, pm.map(x => MSHORT[+x[0].slice(5) - 1]), 1000, 500, pm.length > 8 ? 2 : 1);
      line(ctx, t, `O ay ${num(vals[i])} mesaj`, 1660, 48);
      footer(ctx, t);
    }
  };
}

function streakCard(s) {
  if (s.bestStreak < 3) return null;
  const [y, m, d] = (s.busiest?.day || '').split('-').map(Number);
  return {
    id: 'seri', title: 'Seri', draw(ctx, t) {
      header(ctx, t, 'SERİ', 'Hiç ara vermediğiniz günler');
      sprite(ctx, 'fire', W / 2 - 140, 560, 40, C.red, C.red, C.yellow);
      ctx.font = font(220); big(ctx, t, s.bestStreak + ' gün', 1040);
      line(ctx, t, 'üst üste mesajlaştınız', 1150, 56);
      if (s.busiest) line(ctx, t, `Rekor gün: ${d} ${TR_MONTH[m - 1]} ${y}, ${num(s.busiest.count)} mesaj`, 1380, 48, t.a, 700);
      footer(ctx, t);
    }
  };
}

function emojiCard(s, N) {
  const ppl = s.people.filter(p => p.topEmoji).slice(0, s.isGroup ? 4 : 2);
  if (!ppl.length) return null;
  return {
    id: 'emoji', title: 'Emoji kimliği', draw(ctx, t) {
      header(ctx, t, 'EMOJİ KİMLİĞİ', s.isGroup ? 'Herkesin bir emojisi var' : 'Siz emojiyle konuşuyorsunuz');
      const rows = ppl.length, gap = rows > 2 ? 280 : 420, y0 = rows > 2 ? 720 : 760;
      ppl.forEach((p, i) => {
        const y = y0 + i * gap;
        ctx.fillStyle = t.fg; ctx.globalAlpha = 0.12; ctx.fillRect(80, y - 40, W - 160, gap - 60); ctx.globalAlpha = 1;
        ctx.fillStyle = t.fg; ctx.font = font(64); ctx.textAlign = 'left';
        ctx.fillText(N(p.name), 120, y + (gap - 60) / 2);
        ctx.font = font(40, 500); ctx.fillText(p.topEmoji[1] + ' kez', 120, y + (gap - 60) / 2 + 60);
        emojiText(ctx, p.topEmoji[0], W - 240, y + (gap - 60) / 2 + 50, rows > 2 ? 150 : 200);
      });
      footer(ctx, t);
    }
  };
}

function wordCard(s, N) {
  const ppl = s.people.filter(p => p.topWord).slice(0, s.isGroup ? 4 : 2);
  if (!ppl.length) return null;
  return {
    id: 'kelime', title: 'İmza kelimesi', draw(ctx, t) {
      header(ctx, t, 'İMZA KELİMESİ', 'Herkesin bir lafı var');
      sprite(ctx, 'bubble', W / 2 - 180, 560, 40, t.a, t.a, t.bg);
      ppl.forEach((p, i) => {
        const y = 960 + i * 190;
        ctx.fillStyle = t.fg; ctx.font = font(52, 500); ctx.textAlign = 'left'; ctx.fillText(N(p.name), 100, y);
        ctx.fillStyle = t.a; ctx.textAlign = 'right';
        ctx.font = font(fit(ctx, '"' + p.topWord[0] + '"', 76, 600, 700));
        ctx.fillText('"' + p.topWord[0] + '"', W - 100, y);
        ctx.fillStyle = t.fg; ctx.globalAlpha = .6; ctx.font = font(34, 400); ctx.fillText(p.topWord[1] + ' kez', W - 100, y + 56); ctx.globalAlpha = 1;
      });
      footer(ctx, t);
    }
  };
}

// Sohbet kişiliği: en baskın özelliğe göre bir tip
const TYPES = [
  { k: s => s.perHour.slice(0, 5).reduce((a, b) => a + b, 0) / s.total * 4, name: 'Gece Kuşları', sp: 'moon', d: 'Herkes uyurken siz konuşuyorsunuz.' },
  { k: s => s.people.reduce((a, p) => a + p.morning, 0) / Math.max(1, s.activeDays) * 1.5, name: 'Günaydın Takımı', sp: 'sun', d: 'Güne birbirinizle başlıyorsunuz.' },
  { k: s => { const r = s.people.map(p => p.replyMedian).filter(x => x != null); return r.length ? Math.min(1.2, 60000 / Math.max(1, Math.max(...r))) : 0; }, name: 'Şimşek Cevapçılar', sp: 'bolt', d: 'Mesaj düşer düşmez cevap geliyor.' },
  { k: s => s.people.reduce((a, p) => a + p.laugh, 0) / s.total * 6, name: 'Kahkaha Kulübü', sp: 'laugh', d: 'Bu sohbette gülmeden geçen gün yok.' },
  { k: s => s.people.reduce((a, p) => a + p.love, 0) / s.total * 10, name: 'Tatlı Çift', sp: 'heart', d: 'Şeker komasına girmek üzeresiniz.' },
  { k: s => s.people.reduce((a, p) => a + p.wordsPerMsg, 0) / s.people.length / 12, name: 'Destan Yazarları', sp: 'scroll', d: 'Mesaj değil, mektup yazıyorsunuz.' },
  { k: s => s.bestStreak / 60, name: 'Ayrılmaz İkili', sp: 'fire', d: 'Bir gün bile ara vermiyorsunuz.' },
];

function typeCard(s) {
  const best = TYPES.map(x => ({ ...x, score: x.k(s) })).sort((a, b) => b.score - a.score)[0];
  const name = s.isGroup && best.name === 'Tatlı Çift' ? 'Sevgi Dolu Grup' : s.isGroup && best.name === 'Ayrılmaz İkili' ? 'Ayrılmaz Grup' : best.name;
  return {
    id: 'kisilik', title: 'Sohbet kişiliği', draw(ctx, t) {
      header(ctx, t, 'SOHBET KİŞİLİĞİ', s.isGroup ? 'Grubunuzun tipi' : 'Sizin tipiniz');
      sprite(ctx, best.sp, W / 2 - SPR[best.sp][0].length * 30, 600, 60, t.a, t.a, t.bg);
      ctx.font = font(130); const sz = fit(ctx, name, 130, W - 160, 700);
      ctx.fillStyle = t.fg; ctx.textAlign = 'center'; ctx.fillText(name, W / 2, 1220);
      line(ctx, t, best.d, 1360, 56);
      footer(ctx, t);
    }
  };
}

function awardsCard(s, N) {
  const ppl = s.people.filter(p => p.msgs >= Math.max(3, s.total * 0.02));
  const best = (f, min = 1) => { const w = [...ppl].sort((a, b) => f(b) - f(a))[0]; return w && f(w) >= min ? w : null; };
  const rate = k => p => p[k] / Math.max(1, p.msgs);
  const rows = [
    ['En geveze', s.people[0]],
    ["Günaydın'cı", best(p => p.morning, 2)],
    ["İyi geceler'ci", best(p => p.gn, 2)],
    ['Kahkaha makinesi', best(rate('laugh'), 0.01)],
    ['Özür ustası', best(p => p.sorry, 2)],
    ["Tamam'cı", best(rate('ok'), 0.01)],
    ['Gece kuşu', best(p => p.night, 3)],
    ['Küslüğü bozan', s.longestGap.breaker && s.longestGap.ms > 86400e3 ? { name: s.longestGap.breaker } : null],
    ['Sesli mesaj kralı', best(p => p.audio, 3)],
  ].filter(r => r[1]).slice(0, 6);
  if (rows.length < 3) return null;
  return {
    id: 'oduller', title: 'Sohbet ödülleri', draw(ctx, t) {
      header(ctx, t, 'SOHBET ÖDÜLLERİ', s.isGroup ? 'Grubun ödül töreni' : 'Ödül töreni');
      let y = 560;
      rows.forEach(([k, p], i) => {
        ctx.fillStyle = '#000'; ctx.globalAlpha = .35; ctx.fillRect(90, y + 10, W - 170, 150); ctx.globalAlpha = 1;
        ctx.fillStyle = i % 2 ? t.b : t.a; ctx.fillRect(80, y, W - 170, 150);
        sprite(ctx, 'star', 110, y + 45, 10, t.bg);
        ctx.fillStyle = t.bg; ctx.textAlign = 'left'; ctx.font = font(40, 500); ctx.fillText(k, 200, y + 62);
        ctx.font = font(fit(ctx, N(p.name), 64, W - 340, 700)); ctx.fillText(N(p.name), 200, y + 126);
        y += 172;
      });
      footer(ctx, t);
    }
  };
}

export function buildCards(stats, N) {
  if (stats.people.length <= 1) return [summaryCard(stats, N)];
  const base = (stats.isGroup ? groupCards(stats, N) : coupleCards(stats, N)).filter(c => c.id !== 'ozet');
  const defs = sharedDefs();
  const extra = stats.isGroup
    ? defs.map(d => champ({ ...d, title: d.gtitle, note: typeof d.note === 'string' ? d.note : null }, stats, N))
    : defs.map(d => vs(d, stats, N));
  const pick = id => extra.find(c => c && c.id === id);
  const order = [
    base[0], awardsCard(stats, N),
    ...base.slice(1, 3),
    hourCard(stats), pick('kahkaha'), emojiCard(stats, N),
    ...base.slice(3),
    pick('ozlem'),
    pick('soru'), weekdayCard(stats), pick('ozur'), wordCard(stats, N), pick('destan'),
    pick('tamam'), monthCard(stats), pick('medya'), streakCard(stats), pick('silinen'),
    pick('iyigece'), pick('sesli'), pick('burst'),
    typeCard(stats), summaryCard(stats, N),
  ];
  return order.filter(Boolean);
}

export async function renderCard(card, i, stats, N) {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const t = THEMES[i % THEMES.length];
  CUR = t;
  bgPattern(ctx, t, i + 3);
  ctx.textBaseline = 'alphabetic';
  card.draw(ctx, t, stats, N);
  return cv;
}
