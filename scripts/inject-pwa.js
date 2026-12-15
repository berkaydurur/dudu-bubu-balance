const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const distDir = path.join(rootDir, 'dist');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(distDir) || !fs.existsSync(indexPath)) {
  console.error('dist/index.html not found');
  process.exit(1);
}

// Copy public/* -> dist/
if (fs.existsSync(publicDir)) {
  for (const file of fs.readdirSync(publicDir)) {
    fs.copyFileSync(path.join(publicDir, file), path.join(distDir, file));
  }
}

let html = fs.readFileSync(indexPath, 'utf8');

const pwaTags = `
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="apple-mobile-web-app-title" content="Capacious" />
  <meta name="application-name" content="Capacious" />
  <link rel="manifest" href="/manifest.json?v=3" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=3" />
  <link rel="icon" type="image/png" sizes="64x64" href="/favicon.png?v=3" />
`;

html = html.replace('<link rel="icon" href="/favicon.ico"/>', '');
html = html.replace('</head>', `${pwaTags}</head>`);

fs.writeFileSync(indexPath, html, 'utf8');
console.log('[inject-pwa] Injected Capacious PWA manifest & Apple/Android icons into dist/index.html');
