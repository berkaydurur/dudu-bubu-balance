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

// Lock viewport scale to prevent horizontal drift / zoom on iOS input focus
html = html.replace(
  /<meta name="viewport"[^>]*>/i,
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />'
);

const pwaTags = `
  <style id="capacious-mobile-lock">
    html,
    body,
    #root {
      width: 100%;
      max-width: 100vw;
      overflow-x: hidden;
      overscroll-behavior-x: none;
      -webkit-text-size-adjust: 100%;
      box-sizing: border-box;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }
    body,
    #root {
      position: fixed;
      inset: 0;
      margin: 0;
      padding: 0;
      overflow: hidden;
      background-color: #F7F6F2;
    }
    input, textarea, select {
      font-size: 16px !important;
      min-width: 0;
      max-width: 100%;
    }
  </style>
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="apple-mobile-web-app-title" content="Capacious" />
  <meta name="application-name" content="Capacious" />
  <link rel="manifest" href="/manifest.json?v=4" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=4" />
  <link rel="icon" type="image/png" sizes="64x64" href="/favicon.png?v=4" />
`;

html = html.replace('<link rel="icon" href="/favicon.ico"/>', '');
html = html.replace('</head>', `${pwaTags}</head>`);

fs.writeFileSync(indexPath, html, 'utf8');
console.log('[inject-pwa] Injected Capacious PWA manifest, icons & mobile overflow lock into dist/index.html');
