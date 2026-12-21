// newsletter/YYYY-MM.tr.md ve .en.md dosyalarından bülten sayfalarını ve RSS akışlarını üretir.
// Kullanım: node scripts/build-newsletter.js            (taslaklar hariç)
//           node scripts/build-newsletter.js --drafts   (taslaklar dahil, yalnızca önizleme)
const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const SITE = 'https://sefkatlibaslangic.selnhmo.workers.dev'; // alan adı alınınca değiştirin
const DRAFTS = process.argv.includes('--drafts');

const L = {
  tr: {
    dir: 'bulten', home: '/', homeLabel: 'Ana sayfa', name: 'Bülten', archive: 'Bülten Arşivi',
    intro: 'Her ay güncel kılavuzlardan derlenen kanıt temelli anne ve bebek notları. Kişisel veri toplamıyoruz; yeni sayıları RSS ile takip edebilirsiniz.',
    back: '← Bülten arşivi', rss: 'RSS ile takip et', draft: 'TASLAK', empty: 'Henüz yayınlanmış sayı yok.',
    other: 'Bu sayı İngilizce', disclaimer: 'Bu bülten bilgilendirme amaçlıdır; tanı ve tedavi için hekiminize başvurunuz.',
    locale: 'tr-TR', site: 'Şefkatli Başlangıç Bülteni'
  },
  en: {
    dir: 'en/newsletter', home: '/en/', homeLabel: 'Home', name: 'Newsletter', archive: 'Newsletter Archive',
    intro: 'Evidence-based notes for mothers and babies, drawn from current guidelines every month. We collect no personal data; follow new issues via RSS.',
    back: '← Newsletter archive', rss: 'Follow via RSS', draft: 'DRAFT', empty: 'No issues published yet.',
    other: 'Read in Turkish', disclaimer: 'This newsletter is for information only; please see your doctor or midwife for diagnosis and treatment.',
    locale: 'en-GB', site: 'Şefkatli Başlangıç Newsletter'
  }
};

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function parse(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error('Ön bilgi (---) eksik: ' + file);
  const meta = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  for (const k of ['title', 'summary', 'date']) if (!meta[k]) throw new Error(`${file}: "${k}" eksik`);
  return { ...meta, draft: meta.draft === 'true', body: marked.parse(m[2]) };
}

const fmt = (d, lang) => new Date(d + 'T12:00:00Z').toLocaleDateString(L[lang].locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function page(lang, title, inner, otherHref) {
  const t = L[lang];
  const switchTo = lang === 'tr' ? { href: otherHref || '/en/newsletter/', label: 'EN', l: 'en' } : { href: otherHref || '/bulten/', label: 'TR', l: 'tr' };
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${esc(title)} | Şefkatli Başlangıç</title>
    <link rel="stylesheet" href="/assets/site.css">
    <link rel="alternate" type="application/rss+xml" title="${esc(t.site)}" href="/${t.dir}/feed.xml">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,600;1,400&family=Nunito:wght@400;600;700&display=swap" rel="stylesheet">
</head>
<body class="bg-cream text-cocoa font-sans antialiased">
    <header class="border-b border-creamDark bg-cream">
        <div class="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <a href="${t.home}" class="font-serif text-lg font-semibold text-cocoa">Şefkatli Başlangıç</a>
            <nav class="flex items-center gap-4 text-sm font-semibold text-cocoa-muted">
                <a href="${t.home}" class="hover:text-sage-dark">${t.homeLabel}</a>
                <a href="/${t.dir}/" class="hover:text-sage-dark">${t.name}</a>
                <a href="${switchTo.href}" hreflang="${switchTo.l}" lang="${switchTo.l}" class="px-3 py-2 rounded-xl font-bold text-sage-dark border border-sage/30 hover:bg-sage-light">${switchTo.label}</a>
            </nav>
        </div>
    </header>
    <main class="max-w-3xl mx-auto px-4 sm:px-6 py-12">
${inner}
    </main>
    <footer class="border-t border-creamDark py-8 text-center text-xs text-cocoa-muted px-4">
        <p class="mb-1">${t.disclaimer}</p>
        <p>© ${new Date().getFullYear()} Şefkatli Başlangıç</p>
    </footer>
</body>
</html>
`;
}

// Dosyaları topla: { '2027-01': { tr: {...}, en: {...} } }
const issues = {};
for (const f of fs.existsSync('newsletter') ? fs.readdirSync('newsletter') : []) {
  const m = f.match(/^(\d{4}-\d{2})\.(tr|en)\.md$/);
  if (!m) continue;
  const it = parse(path.join('newsletter', f));
  if (it.draft && !DRAFTS) continue;
  (issues[m[1]] ||= {})[m[2]] = it;
}
const slugs = Object.keys(issues).sort().reverse();

for (const lang of ['tr', 'en']) {
  const t = L[lang];
  const other = lang === 'tr' ? 'en' : 'tr';
  fs.rmSync(t.dir, { recursive: true, force: true });
  const list = slugs.filter(s => issues[s][lang]);

  for (const s of list) {
    const it = issues[s][lang];
    const otherHref = issues[s][other] ? `/${L[other].dir}/${s}/` : null;
    const inner = `        <a href="/${t.dir}/" class="text-sm font-semibold text-sage-dark hover:underline">${t.back}</a>
        <article class="mt-6">
            <p class="text-sm text-cocoa-muted">${fmt(it.date, lang)}${it.draft ? ` · <span class="font-bold text-blush-dark">${t.draft}</span>` : ''}</p>
            <h1 class="font-serif text-3xl sm:text-4xl font-semibold text-cocoa leading-tight mt-2 mb-4">${esc(it.title)}</h1>
            <p class="text-lg text-cocoa-muted mb-8">${esc(it.summary)}</p>
            <div class="nl-prose">
${it.body}
            </div>
        </article>${otherHref ? `
        <p class="mt-10 text-sm"><a href="${otherHref}" hreflang="${other}" class="font-semibold text-sage-dark underline">${t.other} →</a></p>` : ''}`;
    fs.mkdirSync(path.join(t.dir, s), { recursive: true });
    fs.writeFileSync(path.join(t.dir, s, 'index.html'), page(lang, it.title, inner, otherHref));
  }

  const items = list.map(s => {
    const it = issues[s][lang];
    return `            <li class="bg-white rounded-3xl p-6 border border-creamDark shadow-sm">
                <p class="text-xs text-cocoa-muted">${fmt(it.date, lang)}${it.draft ? ` · <span class="font-bold text-blush-dark">${t.draft}</span>` : ''}</p>
                <h2 class="font-serif text-xl font-semibold text-cocoa mt-1 mb-2"><a href="/${t.dir}/${s}/" class="hover:text-sage-dark">${esc(it.title)}</a></h2>
                <p class="text-sm text-cocoa-muted">${esc(it.summary)}</p>
            </li>`;
  }).join('\n');
  const archive = `        <h1 class="font-serif text-3xl sm:text-4xl font-semibold text-cocoa mb-3">${t.archive}</h1>
        <p class="text-cocoa-muted mb-4">${t.intro}</p>
        <p class="mb-10"><a href="/${t.dir}/feed.xml" class="inline-block px-4 py-2 rounded-xl bg-sage text-white text-sm font-bold hover:bg-sage-dark">${t.rss}</a></p>
        ${list.length ? `<ul class="space-y-4">\n${items}\n        </ul>` : `<p class="text-cocoa-muted italic">${t.empty}</p>`}`;
  fs.mkdirSync(t.dir, { recursive: true });
  fs.writeFileSync(path.join(t.dir, 'index.html'), page(lang, t.archive, archive, `/${L[other].dir}/`));

  const rssItems = list.map(s => {
    const it = issues[s][lang];
    const url = `${SITE}/${t.dir}/${s}/`;
    return `    <item>
      <title>${esc(it.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(it.date + 'T09:00:00Z').toUTCString()}</pubDate>
      <description>${esc(it.summary)}</description>
    </item>`;
  }).join('\n');
  fs.writeFileSync(path.join(t.dir, 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${esc(t.site)}</title>
    <link>${SITE}/${t.dir}/</link>
    <description>${esc(t.intro)}</description>
    <language>${lang}</language>
${rssItems}
  </channel>
</rss>
`);
  console.log(`${lang}: ${list.length} sayı${DRAFTS ? ' (taslaklar dahil)' : ''}`);
}
