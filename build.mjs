import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
const version = Date.now().toString(36);
const common = { bundle: true, minify: true, target: 'es2020', legalComments: 'none', assetNames: 'a/[name]-[hash]', loader: { '.webp': 'file', '.svg': 'file', '.mp3': 'file', '.woff2': 'file', '.woff': 'empty' } };
await build({ ...common, entryPoints: ['src/app.js'], format: 'esm', outfile: 'dist/app.js', define: { __BUILD__: JSON.stringify(version) } });
await build({ ...common, entryPoints: ['src/style.css'], outfile: 'dist/style.css' });
for (const f of ['manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png']) cpSync('src/' + f, 'dist/' + f);
const hash = (f) => createHash('sha1').update(readFileSync('dist/' + f)).digest('hex').slice(0, 10);
// Ссылки с отпечатком, чтобы браузер не держал старую версию из кэша
writeFileSync('dist/index.html', readFileSync('src/index.html', 'utf8')
  .replace('href="style.css"', `href="style.css?v=${hash('style.css')}"`)
  .replace('src="app.js"', `src="app.js?v=${hash('app.js')}"`));
writeFileSync('dist/sw.js', readFileSync('src/sw.js', 'utf8').replace("'rubezhi-v1'", `'rubezhi-${version}'`));
writeFileSync('dist/version.json', JSON.stringify({ v: version }));

// Один файл без сервера: открыть двойным щелчком и сыграть с ботом
const inline = { ...common, write: false, loader: { '.webp': 'dataurl', '.svg': 'dataurl', '.mp3': 'dataurl', '.woff2': 'dataurl', '.woff': 'empty' } };
const js = (await build({ ...inline, entryPoints: ['src/app.js'], format: 'iife', define: { __BUILD__: '"file"' } })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = (await build({ ...inline, entryPoints: ['src/style.css'], outdir: 'x' })).outputFiles.find((f) => f.path.endsWith('.css')).text;
writeFileSync('tri-rubezha-bot.html', readFileSync('src/index.html', 'utf8')
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`)
  .replace('<script src="app.js" type="module"></script>', () => `<script>${js}</script>`)
  .replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, ''));
console.log('ok', version);
