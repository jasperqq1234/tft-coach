global.window = global; const p = require('path').resolve(__dirname, '..') + '/'; for (const f of ['data.js', 'routes.js', 'elite.js', 'engine.js']) require(p + f);
const E = Engine.setup(TFT, ROUTES, ELITE);
for (const k of Object.keys(ELITE)) if (!ROUTES[k]) console.log('菁英推薦對不到陣容', k); for (const c of E.comps) { c.eopen.forEach((x, i) => { if (!TFT.units[x]) console.log('菁英開局棋子錯誤', c.name, c.elite.open[i]); }); }
for (const [k, q] of Object.entries(Engine.UNLOCK)) { if (!TFT.units[`DA_${k}19`]?.u) console.log('解鎖規則對不到棋子', k); for (const t of q.t || []) if (!Engine.TH[t]) console.log('羈絆名稱錯誤', k, t); for (const o of q.of || []) if (!TFT.units[`DA_${o}19`]) console.log('棋子代號錯誤', o); }
for (const c of E.comps) for (const t of c.open.t) if (!Engine.TH[t]) console.log('開局羈絆錯誤', c.name, t); const nm = i => TFT.units[i]?.n || TFT.items[i]?.n || i;
for (const c of E.comps) { for (const [id] of [...c.mid.g, ...c.end.g]) if (!TFT.units[id] || !c.final.some(u => u.id === id)) console.log('目標不在最終陣容', c.name, nm(id)); if (!c.final.some(u => u.id === c.carry) || !c.final.some(u => u.id === c.tank)) console.log('主C/主坦缺', c.name); }
const show = (t, st, k = {}) => { const t0 = Date.now(), pr = Engine.allPairs(st.parts); const rs = E.comps.map(c => Engine.evaluate(E, c, st, k[c.slug] || 0, pr)).sort(Engine.order); console.log(`\n== ${t} (${Date.now() - t0}ms, 配法 ${pr.length})`); for (const r of rs.slice(0, 9)) console.log(r.light.padEnd(6), r.score.toFixed(0).padStart(3), `穩 ${(r.f.mid * 100).toFixed(0)}% 成 ${(r.f.end * 100).toFixed(0)}% 裝 ${r.i.fit === null ? '-' : (r.i.fit * 100).toFixed(0)} 棋 ${(r.u.piece * 100).toFixed(0)} 開局 ${r.u.open.t}${r.u.open.n}/${r.u.open.th} 血剩 ${r.s.left.toFixed(0)}`, r.comp.name, '|', r.i.make.map(x => nm(x.i) + '→' + nm(x.u)).join(' ')); return rs; };
const S = (round, lv, gold, hp, units = {}, parts = [], items = []) => ({ round, lv, gold, hp, units, parts, items });
const K = (...a) => Object.fromEntries(a.map(x => Array.isArray(x) ? ['DA_' + x[0] + '19', x[1]] : ['DA_' + x + '19', 1])), P = { 劍: 'BFSword', 弓: 'RecurveBow', 棒: 'NeedlesslyLargeRod', 淚: 'TearOfTheGoddess', 甲: 'ChainVest', 斗: 'NegatronCloak', 帶: 'GiantsBelt', 拳: 'SparringGloves' }, pt = t => [...t].map(c => P[c]);
const rank = (rs, slug) => rs.findIndex(r => r.comp.slug === slug) + 1, expect = [];
const want = (t, slug, st, top = 1) => { const rs = show(t, st), n = rank(rs, slug); expect.push([t, n <= top && rs[n - 1].light !== 'red', `${ROUTES[slug].name} 第 ${n} 名（${rs[n - 1].light}）`]); };
want('使用者的例子：納瑟斯、凱能、卡特蓮娜＋劍拳', 'jhin-flex', S('2-1', 4, 10, 100, K('Nasus', 'Kennen', 'Katarina'), pt('劍拳')));
want('歐拉夫、吶兒、卡爾瑟斯＋弓棒', 'chordekaiser', S('2-1', 4, 10, 100, K(['Olaf', 2], 'Gnar', 'Karthus'), pt('弓棒')), 4);
want('海灘三隻＋棒淚', 'beach-rock', S('2-2', 4, 16, 100, K(['Taric', 2], 'Zoe', 'Renekton'), pt('棒淚')), 3);
want('Ionic Spark 三隻＋劍拳', 'ionic-spark', S('2-2', 4, 16, 100, K('Elise', ['Yunara', 3], 'Annie'), pt('劍拳')), 2);
want('心鋼三隻＋弓棒', 'heartsteel', S('2-2', 4, 16, 100, K(['Kayn', 2], 'Sett', 'Ezreal'), pt('弓棒')), 2);
want('K/DA 莉莉亞2 妮可2', 'kda-reroll', S('2-2', 4, 16, 100, K(['Lillia', 2], ['Neeko', 2], 'Gragas'), pt('淚拳')), 3);
want('賈克斯2 納瑟斯1 莉莉亞1', 'jaxdd', S('2-3', 4, 18, 100, K(['Jax', 2], 'Nasus', 'Lillia'), pt('劍淚')), 1);
want('希格斯2 柯布柯 弓棒', 'hyperpop-reroll', S('2-2', 4, 16, 100, K(['Ziggs', 4], 'Kobuko', 'Lulu'), pt('弓棒')), 2);
want('搖滾樂三隻＋弓棒', 'rock-idol', S('2-2', 4, 16, 100, K(['Olaf', 2], 'Varus', 'Camille'), pt('弓棒')));
want('搖滾樂四隻＋劍拳', 'rock-idol', S('2-5', 5, 30, 90, K(['Olaf', 3], ['Varus', 3], 'Camille', 'Swain'), pt('劍拳')));
show('空白 2-1', S('2-1', 4, 10, 100));
show('2-5 姬亞娜3 劍拳', S('2-5', 4, 24, 90, { DA_Qiyana19: 3, DA_Kennen19: 3, DA_Ekko19: 1, DA_Gragas19: 1 }, ['BFSword', 'SparringGloves', 'TearOfTheGoddess', 'SparringGloves']));
show('同上 同行2', S('2-5', 4, 24, 90, { DA_Qiyana19: 3, DA_Kennen19: 3, DA_Ekko19: 1, DA_Gragas19: 1 }, ['BFSword', 'SparringGloves', 'TearOfTheGoddess', 'SparringGloves']), { 'samira-qiyana': 2 });
show('4-1 法系 血少', S('4-1', 7, 40, 38, { DA_Zoe19: 3, DA_Taric19: 3, DA_Annie19: 3, DA_19_Ahri: 1 }, ['NeedlesslyLargeRod', 'TearOfTheGoddess'], ['JeweledGauntlet', 'GargoyleStoneplate']));
show('2-5 法系開局', S('2-5', 5, 30, 92, { DA_Zoe19: 3, DA_Taric19: 3, DA_Annie19: 2, DA_Renekton19: 1 }, ['NeedlesslyLargeRod', 'TearOfTheGoddess', 'SparringGloves', 'NeedlesslyLargeRod']));
// 數學驗算：只在當回合 D 牌、至少中 1 張，和公式 1-(1-p)^n 比對；再用獨立寫法驗算多張
let bad = 0; const near = (t, a, b, e = .015) => { const ok = Math.abs(a - b) < e; if (!ok) bad++; console.log(ok ? '通過' : '不符', t, (a * 100).toFixed(1) + '%', '應為', (b * 100).toFixed(1) + '%'); };
// 最後一次 D 完要留得起買棋子的錢，所以有效商店數 = rolls
const base = E.comps.find(c => c.slug === 'samira-qiyana'), one = (id, n, lv) => ({ ...base, lv, mid: { by: '5-1', g: [[id, n]] }, end: { by: '5-1', g: [[id, n]] } });
console.log('\n== 驗算');
for (const [id, lv, rolls] of [['DA_Qiyana19', 6, 5], ['DA_Draven19', 7, 10], ['DA_19_Ahri', 8, 20]]) { const u = TFT.units[id], c = one(id, 1, lv), per = Engine.RULE.odds[lv][u.c - 1] / 100 / c.kinds[u.c - 1]; near(`${u.n} ${lv} 等 D ${rolls} 次中 1 張`, Engine.simulate(E, c, S('5-1', lv, rolls * 2 + (u.c > 2 ? u.c - 2 : 0) , 100), 0, 60000).end, 1 - (1 - per) ** (5 * rolls), .01); }
{ // 獨立版本：牌池逐張抽
  const c = one('DA_Qiyana19', 9, 6), K = c.kinds[1]; let ok = 0; const N = 30000; for (let t = 0; t < N; t++) { let h = 5, g = 50, first = true; while (h < 9) { if (!first) { if (g < 2) break; g -= 2; } first = false; for (let s = 0; s < 5; s++) if (Math.random() < .4 && Math.floor(Math.random() * 25 * K) < 25 - h && g >= 2 && h < 9) { h++; g -= 2; } } ok += h >= 9; }
  near('姬亞娜 5 張、50 金追 9 張', Engine.simulate(E, c, S('5-1', 6, 50, 100, { DA_Qiyana19: 5 }), 0, 30000).end, ok / N); }
const q = E.comps[0], a = Engine.simulate(E, q, S('3-2', 6, 40, 80, { DA_Qiyana19: 4 }), 0, 4000).end, b = Engine.simulate(E, q, S('3-2', 6, 40, 80, { DA_Qiyana19: 4 }), 1, 4000).end, d = Engine.simulate(E, q, S('3-2', 6, 40, 80, { DA_Qiyana19: 6 }), 0, 4000).end;
console.log(b < a && d > a ? '通過' : '不符', '同行變多機率下降、手牌變多機率上升', [b, a, d].map(x => (x * 100).toFixed(0) + '%').join(' < ')); if (!(b < a && d > a)) bad++;
for (const [t, ok, m] of expect) { if (!ok) bad++; console.log(ok ? '通過' : '不符', '反推：' + t, '→', m); }
const jf = E.comps.find(c => c.slug === 'jhin-flex'), sim = st => Engine.simulate(E, jf, st, 0, 6000).end, early = sim(S('2-1', 4, 10, 100, K('Nasus', 'Katarina'))), late = sim(S('3-3', 6, 30, 80)); { const x = Engine.unlock(E, S('2-1', 4, 10, 100, K('Nasus', 'Katarina')), 'DA_Thresh19'), y = Engine.unlock(E, S('3-3', 6, 30, 80), 'DA_Thresh19'); const ok = x.at < y.at && early > late; if (!ok) bad++; console.log(ok ? '通過' : '不符', '越早開古典樂，瑟雷西越早解鎖', Engine.name(x.at), '<', Engine.name(y.at), '成型率', (early * 100).toFixed(0) + '% >', (late * 100).toFixed(0) + '%'); }
// 手牌不變、只推進回合時，成型率不該亂跳（賭陣只看到開始 D 牌為止，之後沒中牌本來就會掉）
for (const slug of ['jhin-flex', 'samira-qiyana', 'ahri-yuumi', 'draven-kaisa']) { const c = E.comps.find(x => x.slug === slug), v = []; let capt = 0; const stop = c.type === 'reroll' ? Engine.R(c.decide) + 1 : 14; for (let r = 0; r <= stop; r++) { const rd = Engine.name(r), st = { round: rd, hp: 100, parts: [], items: [], capt, ...Engine.auto(rd, c), units: slug === 'jhin-flex' ? K('Nasus', 'Katarina') : slug === 'samira-qiyana' ? K(['Qiyana', 3]) : {} }; v.push(Engine.simulate(E, c, st, 0, 3000).end); capt = Math.min(275, capt + Engine.captGain(E, st, r)); } const jump = Math.max(...v.slice(1).map((x, i) => Math.abs(x - v[i]))), ok = jump < .12; if (!ok) bad++; console.log(ok ? '通過' : '不符', '推進回合不亂跳', c.name, v.map(x => (x * 100).toFixed(0)).join(' ')); }
console.log('自動估算', [0, 4, 8, 11, 15, 18].map(r => Engine.name(r) + ' ' + JSON.stringify(Engine.auto(Engine.name(r)))).join(' '));
console.log('各費用可抽到的棋子種類（未解鎖不算）', E.comps[0].kinds.join('/')); process.exitCode = bad ? 1 : 0;
