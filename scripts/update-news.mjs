// Mengambil judul berita konflik dari RSS lalu menulis news.json.
// Jalankan manual: node scripts/update-news.mjs   (butuh Node 20 atau lebih baru)
import { writeFile } from 'node:fs/promises';

// ===== Pengaturan: silakan ubah =====
const FEEDS = [
  { name: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' },
  { name: 'BBC News', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
  { name: 'The Guardian', url: 'https://www.theguardian.com/world/rss' },
  { name: 'DW', url: 'https://rss.dw.com/rdf/rss-en-world' },
  { name: 'UN News', url: 'https://news.un.org/feed/subscribe/en/news/all/rss.xml' },
  { name: 'NPR', url: 'https://feeds.npr.org/1004/rss.xml' },
];
const MAX_TOTAL = 12;       // jumlah kartu di website
const MAX_PER_SOURCE = 3;   // batas kartu per media agar beragam
const MAX_AGE_DAYS = 7;     // abaikan berita yang lebih lama dari ini

// Kata kunci perang/konflik
const CORE = /\b(wars?|ceasefire|truce|air ?strikes?|shelling|missiles?|drone attacks?|troops|offensive|rebels?|militias?|invasion|front ?lines?|hostilities|hostages?|insurgen\w*|junta|bombing|bombard\w*|armed groups?|military operation|peacekeep\w*)\b/i;
const SOFT = /\b(attacks?|attacked|strikes?|struck|killed|clashes|fighting|offensive)\b/i;

// Penentuan wilayah dari isi judul
const REGIONS = [
  ['Europe', /\b(ukrain\w*|russia\w*|kyiv|kiev|moscow|donbas|kharkiv|zelensk\w*|putin|nato)\b/i],
  ['Middle East', /\b(gaza|israel\w*|hamas|hezbollah|lebanon|lebanese|iran\w*|tehran|syria\w*|yemen\w*|houthis?|iraq\w*|west bank|hormuz)\b/i],
  ['Africa', /\b(sudan\w*|rsf|darfur|congo\w*|m23|sahel|mali|burkina|niger|somalia|al-shabaab|ethiopia\w*|tigray|nigeria\w*|libya\w*|mozambique)\b/i],
  ['Asia', /\b(myanmar|burma|afghan\w*|taliban|pakistan\w*|kashmir|taiwan|philippines|rakhine)\b/i],
  ['Americas', /\b(haiti\w*|venezuela\w*|colombia\w*|cartels?)\b/i],
];
// ====================================

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '\u2019', lsquo: '\u2018', ldquo: '\u201C', rdquo: '\u201D', ndash: '\u2013', mdash: '\u2014', hellip: '\u2026' };

function decode(s) {
  return s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => {
    if (e[0] === '#') {
      const c = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(c) && c > 0 && c < 0x110000 ? String.fromCodePoint(c) : m;
    }
    return ENT[e.toLowerCase()] ?? m;
  });
}
function clean(s) {
  return decode(s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}
function tag(block, name) {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? clean(m[1]) : '';
}
function parseItems(xml) {
  const out = [];
  const re = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = re.exec(xml))) {
    const b = m[1];
    out.push({
      title: tag(b, 'title'),
      link: tag(b, 'link') || (b.match(/<link[^>]*href="([^"]+)"/i) || [])[1] || '',
      desc: tag(b, 'description'),
      date: tag(b, 'pubDate') || tag(b, 'dc:date'),
    });
  }
  return out;
}
async function loadFeed(feed) {
  const res = await fetch(feed.url, {
    headers: { 'User-Agent': 'warwiki-news-bot/1.0 (RSS reader)', Accept: 'application/rss+xml, application/xml, text/xml, */*' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return parseItems(await res.text()).map((i) => ({ ...i, source: feed.name }));
}
function regionOf(text) {
  for (const [name, re] of REGIONS) if (re.test(text)) return name;
  return '';
}
function isWarNews(i) {
  const text = i.title + ' ' + i.desc;
  return CORE.test(text) || (regionOf(i.title) && SOFT.test(text));
}

const results = await Promise.allSettled(FEEDS.map(loadFeed));
const all = [];
results.forEach((r, idx) => {
  if (r.status === 'fulfilled') { console.log(`OK    ${FEEDS[idx].name}: ${r.value.length} item`); all.push(...r.value); }
  else console.error(`GAGAL ${FEEDS[idx].name}: ${r.reason?.message || r.reason}`);
});

const cutoff = Date.now() - MAX_AGE_DAYS * 864e5;
const seen = new Set();
const perSource = {};
const items = all
  .map((i) => ({ ...i, t: Date.parse(i.date) }))
  .filter((i) => i.title && /^https:\/\//.test(i.link) && Number.isFinite(i.t) && i.t >= cutoff && isWarNews(i))
  .sort((a, b) => b.t - a.t)
  .filter((i) => {
    const key = i.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (seen.has(key) || seen.has(i.link)) return false;
    seen.add(key); seen.add(i.link);
    perSource[i.source] = (perSource[i.source] || 0) + 1;
    return perSource[i.source] <= MAX_PER_SOURCE;
  })
  .slice(0, MAX_TOTAL)
  .map((i) => ({
    title: i.title.slice(0, 200),
    url: i.link,
    source: i.source,
    region: regionOf(i.title + ' ' + i.desc) || 'World',
    date: new Date(i.t).toISOString(),
  }));

if (items.length < 3) {
  console.error('Terlalu sedikit berita ditemukan. news.json tidak diubah.');
  process.exit(1);
}
await writeFile('news.json', JSON.stringify({ generatedAt: new Date().toISOString(), items }, null, 2) + '\n');
console.log(`news.json diperbarui dengan ${items.length} berita.`);
