// 上線前檢查：node tools/check.cjs。資料不完整或計算出錯就回報失敗，網站會維持前一天的版本。
global.window = global; const fs = require('fs'), path = require('path'), root = path.resolve(__dirname, '..'); for (const f of ['data.js', 'routes.js', 'elite.js', 'engine.js']) require(root + '/' + f);
const bad = [], ck = (ok, m) => { if (!ok) bad.push(m); }, E = Engine.setup(TFT, ROUTES, ELITE), P = TFT.partOrder;
ck(E.comps.length === Object.keys(ROUTES).length, '陣容數量不符'); ck(/^\d+\.\d+/.test(TFT.patch), '版本格式 ' + TFT.patch); ck(!Number.isNaN(Date.parse(TFT.fetched)), '更新時間格式');
for (const c of E.comps) {
  ck(c.final.length >= 5 && c.final.length <= 11, c.name + ' 最終棋子數 ' + c.final.length); for (const id of [c.carry, c.tank, ...c.mid.g.concat(c.end.g).map(g => g[0])]) ck(c.final.some(u => u.id === id), c.name + ' 缺 ' + id);
  if (c.n) ck(c.avg > 2 && c.avg < 7 && c.top4 > .1 && c.top4 < .95 && c.win > 0 && c.win < .6, c.name + ' 勝率異常'); for (const u of c.final.concat(c.early)) ck(fs.existsSync(`${root}/img/${u.id}.png`), '缺圖片 ' + u.id);
}
for (const [round, units, parts] of [['2-1', {}, []], ['2-5', { DA_Nasus19: 2, DA_Katarina19: 1 }, [P[0], P[7]]], ['4-2', { DA_Nasus19: 3, DA_Jhin19: 1 }, [P[0], P[7], P[1]]]]) for (const c of E.comps) { const st = { round, hp: 80, units, parts, items: [], ...Engine.auto(round, c) }, r = Engine.evaluate(E, c, st, 0, Engine.allPairs(parts), 200); ck([r.score, r.f.mid, r.f.end, r.u.piece].every(Number.isFinite), `${c.name} 在 ${round} 算不出來`); }
const h = fs.readFileSync(path.join(root, '..', 'index.html'), 'utf8'); ck(h.length > 5e5 && h.includes(TFT.fetched), 'index.html 沒有打包到最新資料');
console.log(bad.length ? '檢查失敗：\n- ' + bad.join('\n- ') : `檢查通過：${E.comps.length} 套，${E.comps.filter(c => c.n).length} 套有勝率，版本 ${TFT.patch}`); process.exitCode = bad.length ? 1 : 0;
