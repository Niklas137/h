// Baut dist/index.html als eine einzige Datei: Skript, Stil, Schriften und Bilder sind eingebettet.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
const b64 = (p, t) => `data:${t};base64,${readFileSync(p).toString('base64')}`;
const bilder = Object.fromEntries(readdirSync('bilder').filter((f) => f.endsWith('.webp')).map((f) => [f.slice(0, -5), b64('bilder/' + f, 'image/webp')]));
const tex = { ...Object.fromEntries(readdirSync('texturen').filter((f) => f.endsWith('.webp')).map((f) => [f.slice(0, -5), b64('texturen/' + f, 'image/webp')])), figuren: readFileSync('texturen/figuren.bin').toString('base64') };
const nachweis = Object.fromEntries(Object.entries(JSON.parse(readFileSync('bilder/nachweis.json', 'utf8'))).filter(([k]) => bilder[k]));
const js = await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none', plugins: [{ name: 'bilder', setup(b) {
  b.onResolve({ filter: /\/bilder\.js$/ }, () => ({ path: 'bilder', namespace: 'v' }));
  b.onLoad({ filter: /.*/, namespace: 'v' }, () => ({ contents: `export const BILDER=${JSON.stringify(bilder)};export const NACHWEIS=${JSON.stringify(nachweis)};export const TEX=${JSON.stringify(tex)}` }));
} }] });
const schrift = (fam, paket, w) => ['latin', 'latin-ext'].map((s) => `@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(${b64(`node_modules/@fontsource/${paket}/files/${paket}-${s}-${w}-normal.woff2`, 'font/woff2')}) format("woff2");unicode-range:${s === 'latin' ? 'U+0000-00FF,U+2013-2014,U+2018-201E,U+2026,U+20AC,U+2212' : 'U+0100-02BA'}}`).join('');
const fonts = [400, 500, 600].map((w) => schrift('Barlow', 'barlow', w)).join('') + [600, 700, 800].map((w) => schrift('Barlow Condensed', 'barlow-condensed', w)).join('');
const css = (await build({ entryPoints: ['src/stil.css'], minify: true, write: false })).outputFiles[0].text;
const html = readFileSync('src/index.html', 'utf8').replace('<!--STYLE-->', () => `<style>${fonts}${css}</style>`)
  .replace('<!--SCRIPT-->', () => `<!-- three.js (MIT, threejs.org), qrcode-generator (MIT), Schrift Barlow (OFL) -->\n<script>${js.outputFiles[0].text.replace(/<\/script/g, '<\\/script')}</script>`);
mkdirSync('dist', { recursive: true }); writeFileSync('dist/index.html', html); console.log('dist/index.html', (html.length / 1e6).toFixed(2), 'MB');
