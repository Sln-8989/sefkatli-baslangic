// Yayınlanacak dosyaları dist/ klasörüne kopyalar (Cloudflare yalnızca dist/ yükler)
const fs = require('fs');
fs.rmSync('dist', { recursive: true, force: true });
fs.mkdirSync('dist/assets', { recursive: true });
fs.copyFileSync('index.html', 'dist/index.html');
fs.mkdirSync('dist/en', { recursive: true });
fs.copyFileSync('en/index.html', 'dist/en/index.html');
fs.copyFileSync('assets/site.css', 'dist/assets/site.css');
for (const d of ['bulten', 'en/newsletter']) if (fs.existsSync(d)) fs.cpSync(d, 'dist/' + d, { recursive: true });
console.log('dist/ hazır');
