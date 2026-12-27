// 預渲染文章靜態頁 + sitemap/robots，讓搜尋引擎與 AI 爬蟲能直接讀到每篇文章。
// 用法：node scripts/prerender.js（修改 index.html 的 FOOD_ITEMS 後重新執行）
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://taiwan-food-map-lime.vercel.app';
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');

// 從 index.html 擷取 FOOD_ITEMS 陣列（平衡括號掃描）
function extractArray(src, marker) {
  const start = src.indexOf(marker);
  if (start < 0) throw new Error('找不到 ' + marker);
  let i = src.indexOf('[', start), depth = 0, inStr = null, esc = false;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === inStr) inStr = null;
    } else if (c === "'" || c === '"' || c === '`') inStr = c;
    else if (c === '[') depth++;
    else if (c === ']' && --depth === 0) return src.slice(i, j + 1);
  }
  throw new Error('陣列未閉合');
}
const FOOD_ITEMS = eval(extractArray(html, 'const FOOD_ITEMS'));
const CATEGORIES = eval(extractArray(html, 'const CATEGORIES'));

// 永康篇 FAQ 結構化資料（須與 index.html richContent 裡可見的 FAQ 一致）
const FAQ = {
  'yongkang-food-guide': [
    ['永康街美食必吃有哪些？', '永康街美食必吃四間：天津蔥抓餅、白水豆花、思慕昔（芒果雪花冰）與 50嵐，從捷運東門站 5 號出口走進永康街依序吃最順路。'],
    ['捷運東門站到永康街怎麼走？', '搭捷運到東門站，從 5 號出口走進永康街即可，天津蔥抓餅、白水豆花、思慕昔與 50嵐都在永康商圈巷弄與轉角。'],
    ['永康街美食需要排隊嗎？什麼時段人最少？', '假日 12:00～13:30 與 18:00～19:30 最容易排隊；平日下午 14:30～16:30 或晚間 20:30 後人潮最少，通常不用排隊超過 15 分鐘。']
  ]
};

const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

for (const item of FOOD_ITEMS) {
  const cat = CATEGORIES.find(c => c.slug === item.category);
  const url = `${SITE}/posts/${item.id}/`;
  const desc = (item.highlight || strip((item.content || [])[0])).slice(0, 150);
  const updated = item.updatedAt || item.publishedAt;
  const related = FOOD_ITEMS.filter(p => p.category === item.category && p.id !== item.id).slice(0, 2);
  const body = item.richContent || (item.content || []).map(p => `<p>${esc(p)}</p>`).join('\n');
  const jsonLd = [
    {
      '@context': 'https://schema.org', '@type': 'Article',
      headline: item.title, description: desc, inLanguage: 'zh-Hant',
      datePublished: item.publishedAt, dateModified: updated,
      author: { '@type': 'Organization', name: '我的美食地圖' },
      publisher: { '@type': 'Organization', name: '我的美食地圖' },
      mainEntityOfPage: url,
      ...(item.useRealImage ? { image: SITE + '/' + item.image.replace(/^\//, '') } : {})
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: '首頁', item: SITE + '/' },
        { '@type': 'ListItem', position: 2, name: item.title, item: url }
      ]
    },
    ...(FAQ[item.id] ? [{
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: FAQ[item.id].map(([q, a]) => ({
        '@type': 'Question', name: q,
        acceptedAnswer: { '@type': 'Answer', text: a }
      }))
    }] : [])
  ];
  const page = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(item.title)}｜我的美食地圖</title>
<meta name="description" content="${esc(desc)}" />
<link rel="canonical" href="${url}" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="我的美食地圖" />
<meta property="og:title" content="${esc(item.title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:url" content="${url}" />
${item.useRealImage ? `<meta property="og:image" content="${SITE}/${item.image.replace(/^\//, '')}" />` : ''}
<meta name="twitter:card" content="summary_large_image" />
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<style>
body{font-family:-apple-system,BlinkMacSystemFont,"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;background:#FAF6F0;color:#4A3525;line-height:1.75;margin:0}
.wrap{max-width:820px;margin:0 auto;padding:24px 20px 64px}
nav a{color:#8C6D53;text-decoration:none;font-weight:600}
h1{font-size:1.9rem;line-height:1.35;margin:18px 0 10px}
h2{font-size:1.35rem;margin:30px 0 12px}h3{font-size:1.15rem;margin:22px 0 8px}
.meta{color:#756151;font-size:.92rem}
.highlight{background:#FDECE4;border-left:4px solid #E86A33;border-radius:12px;padding:16px 20px;margin:20px 0}
table{border-collapse:collapse;width:100%;margin:16px 0;background:#FFFDF9}
th,td{border:1px solid #E6DDD0;padding:10px 12px;text-align:left}
img{max-width:100%;height:auto;border-radius:12px}
figure{margin:12px 0 22px}figcaption{color:#756151;font-size:.9rem;text-align:center}
a{color:#D4551E}
.related li{margin:8px 0}
</style>
</head>
<body>
<div class="wrap">
<nav><a href="/">我的美食地圖</a> ／ ${esc(cat ? cat.name : '')}・${esc(item.subCategory)}</nav>
<article>
<h1>${esc(item.title)}</h1>
<p class="meta">發布日期：${item.publishedAt}${item.updatedAt ? `｜更新日期：${item.updatedAt}` : ''}｜作者：我的美食地圖｜${esc(item.area)}｜價位帶：${esc(item.priceRange)}</p>
<div class="highlight"><strong>一句話亮點：</strong>${esc(item.highlight)}</div>
${item.useRealImage ? `<figure><img src="/${item.image.replace(/^\//, '')}" alt="${esc(item.imageAlt || item.title)}" /></figure>` : ''}
<h2>重點整理</h2>
<table><tbody>
<tr><th>推薦必點</th><td>${esc(item.mustOrder)}</td></tr>
<tr><th>所在區域／商圈</th><td>${esc(item.area)}</td></tr>
<tr><th>價位帶</th><td>${esc(item.priceRange)}</td></tr>
<tr><th>分類</th><td>${esc(cat ? cat.name : '')}・${esc(item.subCategory)}</td></tr>
</tbody></table>
${body}
</article>
${related.length ? `<h2>同類延伸閱讀</h2><ul class="related">${related.map(r => `<li><a href="/posts/${r.id}/">${esc(r.title)}</a></li>`).join('')}</ul>` : ''}
<p><a href="/">← 回首頁看更多美食</a></p>
</div>
</body>
</html>
`;
  const dir = path.join(ROOT, 'posts', item.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page);
  console.log('posts/' + item.id + '/index.html');
}

const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' });
const urls = [
  { loc: SITE + '/', lastmod: today, priority: '1.0' },
  ...FOOD_ITEMS.map(p => ({ loc: `${SITE}/posts/${p.id}/`, lastmod: p.updatedAt || p.publishedAt, priority: '0.8' }))
];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map(u => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`).join('\n') +
  `\n</urlset>\n`);
fs.writeFileSync(path.join(ROOT, 'robots.txt'),
  `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log('sitemap.xml / robots.txt 已更新，共', urls.length, '個 URL');
