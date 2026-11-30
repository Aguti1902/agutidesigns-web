// Versión dental: la portada es la landing para clínicas y el resto de rutas usa la misma página base (sin indexar).
import fs from 'node:fs';
import path from 'node:path';
const dist = path.resolve('dist');
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf-8');
fs.writeFileSync(path.join(dist, '_app.html'), html.replace('<meta name="robots" content="index, follow" />', '<meta name="robots" content="noindex, follow" />'), 'utf-8');
fs.writeFileSync(path.join(dist, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://dental.agutidesigns.io/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>\n</urlset>\n', 'utf-8');
fs.writeFileSync(path.join(dist, 'robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /app\nDisallow: /contratar\nSitemap: https://dental.agutidesigns.io/sitemap.xml\n', 'utf-8');
console.log('[postbuild-dental] portada, _app.html, sitemap y robots listos');
