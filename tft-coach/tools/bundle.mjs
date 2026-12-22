// 打包成單一檔案：node tools/bundle.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), rd = f => fs.readFileSync(root + '/' + f, 'utf8');
const img = {}; for (const f of fs.readdirSync(root + '/img')) { const k = f.replace('.png', ''), t = `${root}/tools/thumb/${k}.jpg`; img[k] = fs.existsSync(t) ? 'data:image/jpeg;base64,' + fs.readFileSync(t, 'base64') : 'data:image/png;base64,' + fs.readFileSync(`${root}/img/${f}`, 'base64'); }
const js = ['data.js', 'routes.js', 'elite.js', 'engine.js', 'app.js'].map(rd).join('\n').replace(/<\/script/g, '<\\/script');
let h = rd('index.html').replace('<link rel="stylesheet" href="style.css">', () => `<style>${rd('style.css')}</style>`).replace(/<script src[\s\S]*<\/script>/, () => `<script>window.IMG=${JSON.stringify(img)};\n${js}</script>`);
for (const n of ['index.html', '定陣台.html']) fs.writeFileSync(path.join(root, '..', n), h);   // index.html 給網站用，定陣台.html 給自己點開用（不進 git） console.log('已產生 index.html、定陣台.html', (h.length / 1024).toFixed(0) + ' KB');
