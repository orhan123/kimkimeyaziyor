// Pixel-art paylaşım kartlarını canvas ile çizer (1080x1920, hikâye boyutu).

export const SITE = 'orhan123.github.io/kimkimeyaziyor';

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
  bolt: ['000110', '001100', '011000', '111110', '001100', '011000', '110000'],
};

function sprite(ctx, name, x, y, px, c1, c2 = c1, c3 = '#ffffff') {
  const rows = SPR[name];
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
  const colors = [t.a, t.b, C.yellow, C.cyan, C.pink];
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
        header(ctx, t, 'KÜSLÜK REKORU', 'En uzun sessizliğiniz');
        sprite(ctx, 'zzz', W / 2 - 100, 560, 40, t.a);
        ctx.font = font(220); big(ctx, t, fmtDur(s.longestGap.ms), 1000);
        line(ctx, t, `${fmtDate(s.longestGap.from)} → ${fmtDate(s.longestGap.to)}`, 1160, 48);
        line(ctx, t, `Sessizliği ${N(s.longestGap.breaker)} bozdu`, 1340, 68, t.a, 700);
        footer(ctx, t);
      }
    });
  }

  if (p1.replyMedian != null && p2.replyMedian != null) {
    const fast = p1.replyMedian <= p2.replyMedian ? p1 : p2, slow = fast === p1 ? p2 : p1;
    cards.push({
      id: 'cevap', title: 'Cevap hızı', draw(ctx, t) {
        header(ctx, t, 'CEVAP HIZI', `${N(fast.name)} şimşek gibi`);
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

export function buildCards(stats, N) {
  return stats.people.length <= 1 ? [summaryCard(stats, N)] : stats.isGroup ? groupCards(stats, N) : coupleCards(stats, N);
}

export async function renderCard(card, i, stats, N) {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const t = THEMES[i % THEMES.length];
  bgPattern(ctx, t, i + 3);
  ctx.textBaseline = 'alphabetic';
  card.draw(ctx, t, stats, N);
  return cv;
}
