// Рендер одной карты: node render.mjs имя ширина выход.png
import puppeteer from 'puppeteer-core'; import { readFileSync, writeFileSync } from 'node:fs';
const [,, name, W0 = '300', out] = process.argv; const W = +W0, H = Math.round(W * 1.4); const d = new URL('.', import.meta.url).pathname; const R = (f) => readFileSync(d + f + '.glsl', 'utf8');
const src = [R('common'), R('bgs'), R(name), R('render')].join('\n');
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
const p = await b.newPage(); p.on('console', (m) => console.log(m.text()));
const url = await p.evaluate(async (src, W, H, A) => {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
  const mk = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
  const P = g.createProgram(); g.attachShader(P, mk(g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}')); g.attachShader(P, mk(g.FRAGMENT_SHADER, src)); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) throw new Error('link ' + g.getProgramInfoLog(P)); g.useProgram(P);
  g.uniform2f(g.getUniformLocation(P, 'uRes'), W, H); g.enable(g.SCISSOR_TEST); const px = new Uint8Array(4);
  for (let y = 0; y < H; y += 30) { g.scissor(0, y, W, 30); g.drawArrays(g.TRIANGLES, 0, 3); g.readPixels(0, y, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); await new Promise((r) => setTimeout(r)); }
  const o = document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d'); x.fillRect(0, 0, W, H); const buf = new Uint8ClampedArray(W * H * 4); g.scissor(0, 0, W, H); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(buf.buffer)); const im = x.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(buf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); if (!A) for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; x.putImageData(im, 0, 0); return o.toDataURL('image/png');
}, src, W, H, process.argv[5] === 'alpha').catch((e) => { console.log(String(e.message).slice(0, 1500)); return null; });
if (url) writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close();
