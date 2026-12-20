// Mesaj listesinden kart istatistiklerini çıkarır. Tamamen cihazda çalışır.

const HOUR = 3600e3, DAY = 24 * HOUR;
const NEW_CONVO_GAP = 6 * HOUR;   // bu kadar sessizlikten sonra yazan "sohbeti başlatmış" sayılır
const REPLY_MAX = 12 * HOUR;      // cevap süresi hesabına giren en uzun boşluk

const STOP = new Set(('ve ile de da ki bu şu o bir ben sen biz siz onlar mi mı mu mü ne ya yani ama için çok daha en gibi var yok evet hayır değil olur oldu ben beni bana benim seni sana senin onu ona onun şey şimdi sonra kadar diye ise hem her hiç neden nasıl nerede niye bi bişey bişi tamam ok okey tmm aynen hı hm hmm haha hahaha ahah ahaha jsjs ksks sjsj abi abla kanka mesela belki galiba artık zaten hani falan filan the a an and or to of in is it you i me my we for on that this be are was so but not with just like what do have no yes ok okay lol').split(' '));

const EMOJI_RE = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|\p{Emoji_Modifier})*/gu;
const MORNING_RE = /\b(günaydın|gunaydin|günaydınn+|gnydn|gnaydın|good morning|morning|gm)\b/iu;
const LOVE_RE = /(seni seviyorum|seviyorum seni|seni çok seviyorum|love you|ily\b|aşkım|askim|sevgilim|canım|canim|bebeğim|bebegim)/iu;
const MISS_RE = /(?<!\p{L})([öo]zl(edim|üyorum|uyorum|edin|edik|emişim|emisim|eyeceğim|eyecegim|edinmi|edin mi)|miss(ed)? (you|u)(?!\p{L}))/iu;
const NIGHT_RE = /(iyi geceler|iyi gece|iyi uykular|tatlı rüyalar|tatli ruyalar|good night|gece gece|gn\b)/iu;
const OK_RE = /^(tamam|tmm|tm|ok|okey|okay|peki|olur|aynen)[.!]*$/iu;
const LAUGH_RE = /(ha){2,}|(ah){2,}|(sj|js|ks|sk|kd|dk){2,}|asdf|xd\b|😂|🤣|lol\b/iu;
const SORRY_RE = /(özür dilerim|ozur dilerim|kusura bakma|pardon|affet|sorry)/iu;
const QUESTION_RE = /\?\s*$/;

function words(s) {
  return s.toLocaleLowerCase('tr').replace(/https?:\/\/\S+/g, ' ').match(/[\p{L}']{3,}/gu) || [];
}

function top(map, n = 1) {
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
}

function median(arr) {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function computeStats(msgs, opts = {}) {
  const people = new Map();
  const P = name => {
    if (!people.has(name)) people.set(name, {
      name, msgs: 0, words: 0, media: 0, starts: 0, morning: 0, love: 0, ok: 0, laugh: 0, sorry: 0,
      night: 0, questions: 0, miss: 0, gn: 0, audio: 0, photo: 0, burst: 0, maxBurst: 0, deleted: 0, textMsgs: 0, lastWord: 0, replies: [], wordMap: new Map(), emojiMap: new Map(),
      longest: 0,
    });
    return people.get(name);
  };

  const allWords = new Map(), allEmoji = new Map(), perDay = new Map(), perHour = new Array(24).fill(0), perWeekday = new Array(7).fill(0), perMonth = new Map();
  let longestGap = { ms: 0, from: null, to: null, breaker: null };
  let prev = null, run = 0;

  for (const m of msgs) {
    const p = P(m.author);
    p.msgs++;
    if (m.kind === 'media') p.media++;
    if (m.kind === 'deleted') p.deleted++;
    if (m.mtype === 'audio') p.audio++;
    if (m.mtype === 'photo') p.photo++;
    const h = m.t.getHours();
    perHour[h]++;
    perWeekday[(m.t.getDay() + 6) % 7]++;
    const mk = m.t.getFullYear() + '-' + String(m.t.getMonth() + 1).padStart(2, '0');
    perMonth.set(mk, (perMonth.get(mk) || 0) + 1);
    if (h < 5) p.night++;
    const dk = m.t.getFullYear() + '-' + String(m.t.getMonth() + 1).padStart(2, '0') + '-' + String(m.t.getDate()).padStart(2, '0');
    perDay.set(dk, (perDay.get(dk) || 0) + 1);

    if (m.kind === 'text') {
      const b = m.body;
      p.textMsgs++;
      const ws = words(b);
      p.words += ws.length;
      if (b.length > p.longest) p.longest = b.length;
      for (const w of ws) if (!STOP.has(w)) {
        allWords.set(w, (allWords.get(w) || 0) + 1);
        p.wordMap.set(w, (p.wordMap.get(w) || 0) + 1);
      }
      for (const e of b.match(EMOJI_RE) || []) {
        allEmoji.set(e, (allEmoji.get(e) || 0) + 1);
        p.emojiMap.set(e, (p.emojiMap.get(e) || 0) + 1);
      }
      if (MORNING_RE.test(b) && h >= 4 && h < 14) p.morning++;
      if (LOVE_RE.test(b)) p.love++;
      if (MISS_RE.test(b)) p.miss++;
      if (NIGHT_RE.test(b) && (h >= 20 || h < 5)) p.gn++;
      if (OK_RE.test(b.trim())) p.ok++;
      if (LAUGH_RE.test(b)) p.laugh++;
      if (SORRY_RE.test(b)) p.sorry++;
      if (QUESTION_RE.test(b)) p.questions++;
    }

    if (!prev) p.starts++;
    else {
      const gap = m.t - prev.t;
      if (gap >= NEW_CONVO_GAP) {
        p.starts++;
        P(prev.author).lastWord++; // sessizlikten önceki son mesaj: "sohbet katili"
      }
      if (prev.author !== m.author && gap < REPLY_MAX) p.replies.push(gap);
      if (gap > longestGap.ms) longestGap = { ms: gap, from: prev.t, to: m.t, breaker: m.author };
    }
    run = prev && prev.author === m.author && (m.t - prev.t) < 2 * HOUR ? run + 1 : 1;
    if (run > p.maxBurst) p.maxBurst = run;
    if (run === 4) p.burst++;
    prev = m;
  }

  const list = [...people.values()].sort((a, b) => b.msgs - a.msgs);
  const total = msgs.length;
  for (const p of list) {
    p.share = p.msgs / total;
    p.replyMedian = median(p.replies);
    p.topWord = top(p.wordMap)[0] || null;
    p.topEmoji = top(p.emojiMap)[0] || null;
    p.nightShare = p.msgs ? p.night / p.msgs : 0;
    p.wordsPerMsg = p.textMsgs ? p.words / p.textMsgs : 0;
    delete p.wordMap; delete p.emojiMap; delete p.replies;
  }

  const first = msgs[0].t, last = msgs[msgs.length - 1].t;
  const busiest = top(perDay)[0];
  const peakHour = perHour.indexOf(Math.max(...perHour));
  const activeDays = perDay.size;
  const spanDays = Math.max(1, Math.round((last - first) / DAY) + 1);

  // En uzun "seri": art arda mesajlaşılan gün sayısı
  const days = [...perDay.keys()].sort();
  let streak = 0, best = 0, prevD = null;
  for (const d of days) {
    const cur = new Date(d + 'T12:00:00');
    streak = prevD && (cur - prevD) < 1.5 * DAY ? streak + 1 : 1;
    if (streak > best) best = streak;
    prevD = cur;
  }

  return {
    total, people: list, isCouple: list.length === 2, isGroup: list.length > 2,
    first, last, spanDays, activeDays, busiest: busiest ? { day: busiest[0], count: busiest[1] } : null,
    peakHour, perHour, perWeekday, perMonth: [...perMonth.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1), longestGap, bestStreak: best,
    topWords: top(allWords, 5), topEmoji: top(allEmoji, 5),
  };
}
