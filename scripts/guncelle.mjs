// YouTube kanalına bakar, yeni bölümü bulur, YouTube + Instagram yorum oylarını sayar ve data.json dosyasını yazar.
import fs from 'node:fs';
import vm from 'node:vm';

const KEY = process.env.YOUTUBE_API_KEY || '';
const IG = process.env.INSTAGRAM_TOKEN || '';
const box = { window: {} };
vm.runInNewContext(fs.readFileSync('config.js', 'utf8'), box);
const C = box.window.CONFIG;
const CHANNEL = C.auto.channelId;
const SERIES = C.auto.series;
const old = fs.existsSync('data.json') ? JSON.parse(fs.readFileSync('data.json', 'utf8')) : null;

const low = (s) => s.toLocaleLowerCase('tr');
const toId = (s) => low(s).replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').normalize('NFD').replace(/[^a-z0-9]/g, '');
const slug = low(SERIES).replace(/[^a-z0-9ğüşöçı]+/g, '-');

async function api(path, params) {
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams({ ...params, key: KEY })}`);
  if (!r.ok) throw new Error(`YouTube ${path}: ${r.status}`);
  return r.json();
}

async function videos() {
  if (KEY) {
    const j = await api('playlistItems', { part: 'snippet,contentDetails', playlistId: 'UU' + CHANNEL.slice(2), maxResults: '20' });
    return j.items.map((i) => ({ id: i.contentDetails.videoId, title: i.snippet.title, desc: i.snippet.description, at: i.contentDetails.videoPublishedAt || i.snippet.publishedAt }));
  }
  const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL}`);
  if (!r.ok) throw new Error(`YouTube RSS: ${r.status}`);
  const un = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const pick = (e, t) => un((e.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`)) || [])[1] || '');
  return (await r.text()).split('<entry>').slice(1).map((e) => ({ id: pick(e, 'yt:videoId'), title: pick(e, 'title'), desc: pick(e, 'media:description'), at: pick(e, 'published') }));
}

// Oylama, yayından en az minHours sonraki ilk "closeHour"da kapanır (Türkiye saati, UTC+3)
function closing(at) {
  const t = Date.parse(at) + C.auto.minHours * 3600e3;
  const d = new Date(t + 3 * 3600e3); d.setUTCHours(C.auto.closeHour, 0, 0, 0);
  let c = d.getTime() - 3 * 3600e3; if (c < t) c += 86400e3;
  return new Date(c).toISOString();
}

async function parse(v) {
  if (!low(v.title + ' ' + v.desc).includes(low(SERIES))) return null;
  const ep = v.title.match(/b[öo]l[üu]m\s*(\d+)/i) || v.desc.match(/(\d+)\.\s*b[öo]l[üu]m/i);
  const op = v.desc.match(/([A-ZÇĞİÖŞÜ]{2,20})\s+ya da\s+([A-ZÇĞİÖŞÜ]{2,20})\s+yaz/);
  if (!ep || !op) return null;
  const lines = v.desc.split('\n').map((s) => s.trim()).filter(Boolean);
  const qi = lines.findIndex((l) => /yoksa.*\?/.test(l));
  const qs = qi < 0 ? [] : lines[qi].split(/(?<=[.!?])\s+/);
  const question = qs.find((s) => /yoksa/.test(s)) || `${op[1]} mı, ${op[2]} mı?`;
  const recap = lines.slice(0, Math.max(qi, 0)).filter((l) => !/^\d+\.\s*Bölüm/i.test(l)).concat(qs.slice(0, qs.indexOf(question))).join(' ').slice(0, 240);
  let image = `https://i.ytimg.com/vi/${v.id}/oardefault.jpg`;       // dikey Shorts kapağı
  try { if (!(await fetch(image, { method: 'HEAD' })).ok) throw 0; } catch { image = `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`; }
  return {
    series: SERIES, episode: +ep[1], videoId: v.id, question, recap, image, closesAt: closing(v.at),
    options: [op[1], op[2]].map((label) => ({ id: toId(label), label })),
    comments: {}, watch: { youtube: `https://youtube.com/shorts/${v.id}`, instagram: C.links.instagram }
  };
}

// Her kişinin süresi içindeki EN SON geçerli yorumu sayılır. list: [{ who, text, at }]
function tally(cur, list) {
  const [a, b] = cur.options.map((o) => o.id), last = new Map();
  for (const { who, text, at } of list) {
    if (at > Date.parse(cur.closesAt)) continue;
    const words = text.split(/[^\p{L}\p{N}]+/u).map(toId);
    const ha = words.includes(a), hb = words.includes(b);
    if (ha === hb) continue;
    if (!last.has(who) || last.get(who).at < at) last.set(who, { at, id: ha ? a : b });
  }
  const n = { [a]: 0, [b]: 0 };
  for (const v of last.values()) n[v.id]++;
  return n;
}

async function youtube(cur) {
  const list = []; let pageToken = '';
  do {
    const j = await api('commentThreads', { part: 'snippet', videoId: cur.videoId, maxResults: '100', order: 'time', textFormat: 'plainText', ...(pageToken && { pageToken }) });
    for (const it of j.items || []) {
      const c = it.snippet.topLevelComment.snippet, who = c.authorChannelId?.value || c.authorDisplayName;
      if (who !== CHANNEL) list.push({ who, text: c.textDisplay, at: Date.parse(c.publishedAt) });
    }
    pageToken = j.nextPageToken || '';
  } while (pageToken);
  return tally(cur, list);
}

async function ig(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Instagram: ${r.status} (anahtarın süresi dolmuş olabilir)`);
  return r.json();
}
async function instagram(cur) {
  const base = 'https://graph.instagram.com', q = (o) => new URLSearchParams({ ...o, access_token: IG });
  const me = await ig(`${base}/me?${q({ fields: 'username' })}`);
  const media = await ig(`${base}/me/media?${q({ fields: 'id,caption,permalink', limit: '30' })}`);
  const reel = (media.data || []).find((m) => low(m.caption || '').includes(low(SERIES)) && +(m.caption.match(/(\d+)\.\s*b[öo]l[üu]m/i) || [])[1] === cur.episode);
  if (!reel) return null;
  cur.watch.instagram = reel.permalink;
  const list = []; let url = `${base}/${reel.id}/comments?${q({ fields: 'username,text,timestamp', limit: '50' })}`;
  while (url) {
    const j = await ig(url);
    for (const c of j.data || []) if (c.username !== me.username) list.push({ who: c.username || c.id, text: c.text || '', at: Date.parse(c.timestamp) });
    url = j.paging?.next || '';
  }
  return tally(cur, list);
}

async function refresh(cur) {
  for (const [name, on, fn] of [['youtube', KEY && cur.videoId, youtube], ['instagram', IG, instagram]]) {
    if (!on) continue;
    try { const n = await fn(cur); if (n) cur.comments = { ...cur.comments, [name]: n }; } catch (e) { console.warn(`${name} yorumları sayılamadı:`, e.message); }
  }
}

async function finish(cur) {
  const t = Object.fromEntries(cur.options.map((o) => [o.id, 0]));
  const all = { ...cur.comments, ...(C.manualComments?.[cur.episode] || {}) };
  for (const p of Object.values(all)) for (const id in t) t[id] += +p[id] || 0;
  const S = C.supabase;
  if (S.url && S.anonKey) {
    const headers = { apikey: S.anonKey, 'Content-Type': 'application/json' };
    if (S.anonKey.startsWith('eyJ')) headers.Authorization = `Bearer ${S.anonKey}`;
    const r = await fetch(`${S.url.replace(/\/+$/, '')}/rest/v1/rpc/vote_counts`, { method: 'POST', headers, body: JSON.stringify({ s: slug, ep: cur.episode }) });
    if (!r.ok) throw new Error(`Supabase: ${r.status}`);     // eksik sonucu geçmişe yazma, sonraki turda dene
    for (const row of await r.json()) if (row.choice in t) t[row.choice] += +row.n;
  }
  const [x, y] = cur.options, sum = t[x.id] + t[y.id];
  if (!sum) return null;
  const [w, l] = t[x.id] >= t[y.id] ? [x, y] : [y, x];
  return { episode: cur.episode, question: cur.question, winner: t[x.id] === t[y.id] ? 'BERABERE' : w.label, loser: l.label, pct: Math.round(t[w.id] / sum * 100) };
}

let current = old?.current || C.current;
let history = old?.history || C.history;
const vids = await videos();
const eps = new Map((old?.episodes || []).map((e) => [e.episode, e]));
const seen = new Set();
for (const v of vids) {                       // en yeni yükleme önce gelir
  const m = low(v.title + ' ' + v.desc).includes(low(SERIES)) && v.title.match(/b[öo]l[üu]m\s*(\d+)/i);
  if (m && !seen.has(+m[1])) { seen.add(+m[1]); eps.set(+m[1], { episode: +m[1], videoId: v.id }); }
}
const episodes = [...eps.values()].sort((p, q) => p.episode - q.episode);
const found = (await Promise.all(vids.map(parse))).filter(Boolean).sort((p, q) => q.episode - p.episode);
await refresh(current);
if (found[0] && found[0].episode > current.episode) {
  const done = await finish(current);
  if (done) history = [done, ...history.filter((h) => h.episode !== done.episode)];
  current = found[0];
  await refresh(current);
  console.log('Yeni bölüm:', current.episode, current.options.map((o) => o.label).join(' / '));
} else console.log('Yeni bölüm yok, sayılar yenilendi.');
fs.writeFileSync('data.json', JSON.stringify({ current, history, episodes }, null, 2) + '\n');
