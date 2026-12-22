// 計算核心，不碰畫面，node 也能測。
(function (G) {
  const RULE = {
    odds: { 1: [100, 0, 0, 0, 0], 2: [100, 0, 0, 0, 0], 3: [75, 25, 0, 0, 0], 4: [55, 30, 15, 0, 0], 5: [45, 33, 20, 2, 0], 6: [30, 40, 25, 5, 0], 7: [16, 30, 43, 10, 1], 8: [15, 20, 32, 30, 3], 9: [10, 17, 25, 33, 15], 10: [5, 10, 20, 40, 25] },
    bag: [30, 25, 18, 10, 9], xp: { 1: 2, 2: 2, 3: 6, 4: 10, 5: 20, 6: 36, 7: 60, 8: 68, 9: 68 }, base: 5, extra: 2,   // extra：連勝敗、勝場與打怪金幣的平均估計
  };
  const R = s => { const [a, b] = s.split('-').map(Number); return (a - 2) * 7 + b - 1; };         // 2-1 → 0
  const name = r => `${Math.floor(r / 7) + 2}-${r % 7 + 1}`;
  const AD = ['Deathblade', 'InfinityEdge', 'LastWhisper', 'GiantSlayer', 'Bloodthirster', 'EdgeOfNight', 'SteraksGage', 'KrakensFury', 'GuinsoosRageblade', 'SpearOfShojin', 'HandOfJustice', 'TitansResolve', 'StrikersFlail', 'RedBuff'];
  const AP = ['RabadonsDeathcap', 'ArchangelsStaff', 'JeweledGauntlet', 'BlueBuff', 'VoidStaff', 'Morellonomicon', 'NashorsTooth', 'HextechGunblade', 'GuinsoosRageblade', 'SpearOfShojin', 'HandOfJustice', 'StrikersFlail', 'AdaptiveHelm', 'RedBuff'];
  const TK = ['GargoyleStoneplate', 'WarmogsArmor', 'BrambleVest', 'DragonsClaw', 'SunfireCape', 'Evenshroud', 'ProtectorsVow', 'SpiritVisage', 'Crownguard', 'SteadfastHeart', 'IonicSpark', 'AdaptiveHelm'];

  // 每個羈絆最低幾隻會啟動（MetaTFT Set 19 羈絆表）
  const TH = { 編舞者: 2, 爵士樂: 2, 殺戮者: 2, 'True Damage': 3, 'K/DA': 3, 心鋼之聲: 3, 經紀人: 2, 'Ionic Spark': 3, 古風: 2, 不世之才: 2, 金曲製造機: 2, 殺五社: 3, 主唱: 2, 搖滾樂: 3, 叛徒: 2, 海灘流行樂: 3, '要不要來首安可曲': 2, 超流行: 2, 炫技射手: 2, 電子舞曲: 2, 重裝戰士: 2, 古典樂: 2, 奧術大師: 2, 迅捷先鋒: 2, 保鑣: 2, IllBeats: 2, 合作: 3 };
  // 解鎖規則：n 不同棋子數、s 不同棋子總星數、i 該羈絆棋子帶幾件成裝、u 指定棋子 2 星（可加裝備）、c 迷住秒數
  const UNLOCK = {
    Thresh: { k: 'c', n: 275, t: ['古典樂'] }, Zac: { k: 'n', n: 5, lv: 7, t: ['海灘流行樂', '重裝戰士'] }, Kayle: { k: 'n', n: 4, lv: 7, t: ['殺五社', '迅捷先鋒'] }, Alune: { k: 'n', n: 4, lv: 7, t: ['心鋼之聲', '不世之才'] },
    Evelynn: { k: 'n', n: 3, t: ['K/DA', '叛徒'] }, Lulu: { k: 'n', n: 2, t: ['超流行'] }, Tristana: { k: 'n', n: 2, t: ['超流行'] }, Vayne: { k: 's', n: 5, lv: 7, t: ['搖滾樂', '炫技射手'] }, Yasuo: { k: 's', n: 6, lv: 7, t: ['True Damage', '殺戮者'] },
    Mordekaiser: { k: 's', n: 9, t: ['殺五社'] }, AkaliKDA: { k: 's', n: 12, t: ['K/DA'] }, Samira: { k: 'i', n: 2, t: ['古典樂', '叛徒', '炫技射手'] }, Ashe: { k: 'i', n: 2, t: ['海灘流行樂'] }, Jinx: { k: 'i', n: 3, lv: 7, t: ['Ionic Spark', '金曲製造機'] },
    Kobuko: { k: 'u', of: ['Ziggs'], item: 1 }, Tibbers: { k: 'u', of: ['Annie'], item: 1 }, Aphelios: { k: 'u', of: ['Alune', 'Yone'] } };
  const FAST = { RenataGlasc: 1.6 };   // 睿娜妲的毒會迷住多個目標，菁英攻略也說她解鎖瑟雷西最快
  const CAPT = 13;   // 每隻古典樂每場戰鬥約迷住幾秒：估計值，用「3 階段中解鎖瑟雷西」回推
  const uid = k => `DA_${k}19`, stars = n => n >= 9 ? 3 : n >= 3 ? 2 : n ? 1 : 0;
  const withT = (E, st, ts) => Object.keys(st.units).filter(id => E.data.units[id].t.some(t => ts.includes(t)));

  const power = ids => ids.reduce((a, x) => a + (FAST[x.replace(/^DA_|19$/g, '')] || 1), 0);
  // 打完第 r 回合大約累積幾秒；沒開 2 古典樂或選秀回合是 0
  const captGain = (E, st, r) => { const ids = withT(E, st, ['古典樂']); return ids.length >= 2 && r % 7 !== 3 ? Math.round(CAPT * power(ids)) : 0; };
  // 這隻棋子的解鎖進度，和照目前手牌估的解鎖回合；沒有規則的回傳 null
  function unlock(E, st, id) {
    const q = UNLOCK[id.replace(/^DA_|19$/g, '')]; if (!q) return null; const now = R(st.round), lvR = q.lv && st.lv < q.lv ? Math.max(now + 1, R('3-5')) : now;
    if (st.units[id]) return { id, done: true, have: q.n || 1, need: q.n || 1, at: now, p: 1, k: q.k };
    if (q.k === 'c') { const ids = withT(E, st, q.t), own = ids.length, pow = power(ids), have = Math.min(q.n, st.capt || 0); let left = q.n - have, r = now + (own >= 2 || left <= 0 ? 0 : 2 - own + 1), g = 0; while (left > 0 && g++ < 60) { if (r % 7 !== 3) left -= CAPT * Math.max(2, pow); r++; }
      return { id, done: have >= q.n, have, need: q.n, at: r, on: own >= 2, own, k: 'c', p: own >= 2 || have ? Math.max(.2, Math.min(1, 1 - .12 * (r - R('4-2')))) : own * .25 }; }
    if (q.k === 'u') { const c = Math.max(...q.of.map(k => st.units[uid(k)] || 0)), it = !q.item || st.items.length + (st.parts.length >> 1) >= q.item, p = (Math.min(3, c) / 3) * (it ? 1 : .7); return { id, done: c >= 3 && it, have: Math.min(3, c), need: 3, at: now + (3 - Math.min(3, c)) + (it ? 0 : 2), p, k: 'u' }; }
    const own = withT(E, st, q.t), have = Math.min(q.n, q.k === 'n' ? own.length : q.k === 's' ? own.reduce((a, x) => a + stars(st.units[x]), 0) : own.length ? st.items.length : 0), miss = q.n - have;
    return { id, done: !miss && lvR === now, have, need: q.n, lv: q.lv && st.lv < q.lv ? q.lv : 0, at: Math.max(lvR, now + Math.ceil(miss * (q.k === 'i' ? 2 : .8))), p: have / q.n, k: q.k };
  }
  // 開局引擎：手上哪個羈絆最接近、啟動了沒
  function opening(E, comp, st) {
    let best = null; for (const t of comp.open.t) { const ids = withT(E, st, [t]), n = ids.length, th = TH[t], top = Math.max(th, comp.open.best), v = n >= th ? (top === th ? 1 : .6 + .4 * Math.min(1, (n - th) / (top - th))) : .3 * n / th; const eg = comp.open.engine, key = Array.isArray(eg) ? eg.includes(t) : !!eg, k = v * (key ? 1 : .75); if (!best || k > best.k) best = { t, ids, n, th, on: n >= th, v, k, key }; }
    best.two = best.ids.filter(id => st.units[id] >= 3).length; return best;
  }
  // 接下來看到就買：先補啟動羈絆和解鎖條件，再補最終會用的
  function wants(E, comp, st, open, unl) {
    const core = new Set(comp.end.g.concat(comp.mid.g).map(g => g[0])), goal = {}; comp.end.g.concat(comp.mid.g).forEach(([id, n]) => goal[id] = Math.max(goal[id] || 0, n));
    const maxC = st.lv < 7 ? 3 : 5, need = new Set(unl.filter(x => !x.done && 'nsc'.includes(x.k)).flatMap(x => UNLOCK[x.id.replace(/^DA_|19$/g, '')].t)), out = [];
    for (const [id, u] of Object.entries(E.data.units)) { const have = st.units[id] || 0, cap = goal[id] || (u.c <= 3 ? 3 : 1); if (u.c > maxC || have >= cap) continue;
      const fin = comp.final.some(x => x.id === id), ear = comp.early.some(x => x.id === id) || comp.eopen.includes(id), op = u.t.includes(open.t), nl = u.t.some(t => need.has(t)) && !have; if (!fin && !(+st.round[0] <= 3 && (ear || op || nl))) continue;
      const lock = u.u ? unlock(E, st, id) : null, shut = u.u && !have && !(lock && lock.done);
      const v = (id === comp.carry ? 3 : 0) + (core.has(id) ? 1.5 : 0) + (fin ? 1.5 : 0) + (ear ? 1.2 : 0) + (op ? (open.on ? .8 : 2) : 0) + (nl ? 1 : 0) + (have ? .8 : 0) + (nl && FAST[id.replace(/^DA_|19$/g, '')] ? .8 : 0) - (shut ? 1.5 : 0) - u.c * .15;
      out.push({ id, v, shut, why: id === comp.carry ? '主 C' : op && !open.on ? `啟動${open.t}` : have ? '湊 2 星' : nl ? '推進解鎖' : fin ? '最終陣容' : '過渡' }); }
    return out.sort((a, b) => b.v - a.v).slice(0, 5);
  }
  // 手上這些棋子已經啟動哪些羈絆
  const traits = (E, st) => { const c = {}; for (const id of Object.keys(st.units)) for (const t of E.data.units[id].t) if (TH[t]) c[t] = (c[t] || 0) + 1; return Object.entries(c).map(([t, n]) => ({ t, n, th: TH[t], on: n >= TH[t] })).sort((a, b) => b.on - a.on || b.n / b.th - a.n / a.th); };

  // 沒有站位的棋子：坦克和鬥士從前排中間找空位，其他人從後排找
  function place(a, units) { const used = new Set(a.filter(u => !u.add).map(u => u.b)), mid = [3, 2, 4, 1, 5, 0, 6]; for (const u of a.filter(u => u.add)) { const rows = /Tank|Fighter/.test(units[u.id].r) ? [0, 1, 2, 3] : [3, 2, 1, 0]; u.b = rows.flatMap(y => mid.map(x => y * 7 + x)).find(b => !used.has(b)); used.add(u.b); } }
  function setup(data, routes, elite = {}) {
    const kinds = [0, 0, 0, 0, 0]; for (const u of Object.values(data.units)) if (u.c <= 5 && !u.u) kinds[u.c - 1]++;
    const made = {}; for (const [k, v] of Object.entries(data.items)) made[[...v.r].sort().join('+')] = k;
    const comps = Object.entries(routes).map(([slug, r]) => {
      const raw = data.comps[slug], lvs = Object.keys(raw.boards || {}), want = r.type === 'reroll' ? 8 : 9, main = lvs.sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0] || null;
      // 棋子用 MetaTFT 這個等級最多人用的組合，裝備和站位用 TFTAcademy；沒有的位置由 place 補
      const board = lv => { const b = raw.boards?.[lv]; if (!b) return raw.final; const a = b.u.map(id => ({ ...(raw.final.find(u => u.id === id) || { id, s: 1, i: [], add: 1 }) })).sort((x, y) => data.units[x.id].c - data.units[y.id].c); place(a, data.units); return a; };
      const c = { ...raw, final: board(main), main, board }, k = [...kinds]; for (const u of c.final) { const x = data.units[u.id]; if (x.u && x.c <= 5) k[x.c - 1]++; }
      const wants = []; for (const u of c.final) for (const i of u.i) if (data.items[i]) wants.push({ i, u: u.id, w: u.id === r.carry ? 1 : u.id === r.tank ? .85 : .55 });
      const el = elite[slug] || null; return { slug, ...r, ...c, kinds: k, wants, elite: el, eopen: (el?.open || []).map(x => data.units[uid(x)] ? uid(x) : Object.keys(data.units).find(i => i.startsWith('DA_' + x + '19'))) };
    });
    // 每套自己的正常水準：2-1 空手、照一般經濟走。營運陣天生比較低，用這個當比較基準
    const E = { data, comps, made }; let h = 7; const rnd = () => (h = (h * 48271) % 2147483647) / 2147483647; for (const c of comps) { const b = simulate(E, c, { round: '2-1', lv: 4, gold: 10, units: {}, items: [], parts: [] }, 0, 1500, rnd); c.base = { mid: Math.max(.02, b.mid), end: Math.max(.02, b.end) }; }
    return E;
  }

  // 蒙地卡羅：從現在的回合、等級、金幣、張數一路模擬到期限
  function simulate(E, comp, st, contest, N = 1200, rnd = Math.random) {
    const now = R(st.round), midR = R(comp.mid.by), endR = R(comp.end.by), ids = [], idx = {};
    const add = ([id, n, from], key) => { if (!(id in idx)) { idx[id] = ids.length; const c = E.data.units[id].c; ids.push({ id, c, from: (E2 => E2 ? E2.done ? -1 : E2.at : from ? R(from) : -1)(unlock(E, st, id)), mid: 0, end: 0, own: st.units[id] || 0 }); } ids[idx[id]][key] = n; };
    comp.mid.g.forEach(g => add(g, 'mid')); comp.end.g.forEach(g => add(g, 'end')); ids.forEach(u => { u.need = Math.max(u.mid, u.end); u.bag = Math.max(0, RULE.bag[u.c - 1] - contest * (u.need > 3 ? 6 : u.c === 5 ? 1 : 3)); });
    const m = ids.length, pool = RULE.bag.map((b, i) => b * comp.kinds[i]), rr = comp.type === 'reroll';
    const lvAt = rr ? { 5: R('2-5'), 6: R('3-2'), 7: R('4-1') } : { 5: R('2-5'), 6: R('3-2'), 7: R('3-5'), 8: R('4-2'), 9: comp.type === 'fast9' ? R('5-2') : 99 };
    // 其他隊友也要花錢：把還沒有的最終棋子費用平均攤到剩下的回合
    let other = 0; for (const u of comp.final) if (!(u.id in idx) && !st.units[u.id]) other += E.data.units[u.id].c; const tax = Math.min(3, other / Math.max(4, endR - now));
    let okM = 0, okE = 0; const have = new Array(m);
    for (let t = 0; t < N; t++) {
      let g = st.gold, lv = st.lv, xp = st.xp ?? Math.floor((RULE.xp[st.lv] || 0) / 2), mid = false, end = false; for (let i = 0; i < m; i++) have[i] = ids[i].own;
      const done = k => { for (let i = 0; i < m; i++) if (have[i] < ids[i][k]) return false; return true; };
      const shop = r => { for (let s = 0; s < 5; s++) { let x = rnd() * 100, c = 0; const o = RULE.odds[Math.min(lv, 10)]; while (c < 4 && x >= o[c]) x -= o[c++];
        let y = rnd() * pool[c]; for (let i = 0; i < m; i++) { const u = ids[i]; if (u.c !== c + 1 || r < u.from) continue; const left = u.bag - have[i]; if (left <= 0) continue; if (y < left) { if (have[i] < u.need && g >= u.c) { have[i]++; g -= u.c; } break; } y -= left; } } };
      const last = Math.max(endR, now);
      for (let r = now; r <= last; r++) {
        if (r > now) { const carousel = r % 7 === 4; if (!carousel) { g += RULE.base + RULE.extra + Math.min(5, Math.floor(g / 10)); g = Math.max(0, g - tax); xp += 2; } }   // r%7===4：剛過 x-4 選秀，不算收入
        while (lv < 10 && xp >= RULE.xp[lv]) { xp -= RULE.xp[lv]; lv++; }
        const cap = rr ? comp.lv : comp.type === 'fast9' ? 9 : 8, midOk = done('mid');
        while (lv < cap && r >= lvAt[lv + 1] && g >= 4 && (lv + 1 < 9 || midOk)) { g -= 4; xp += 4; while (lv < 10 && xp >= RULE.xp[lv]) { xp -= RULE.xp[lv]; lv++; } }
        shop(r);
        if (lv >= comp.lv) { const floor = r >= last ? 0 : !done('mid') ? (r >= midR ? 0 : rr ? 20 : 10) : rr ? 50 : lv < cap ? 50 : 10;
          while (g - 2 >= floor && !done(r >= last || done('mid') ? 'end' : 'mid')) { g -= 2; shop(r); } }
        if (r <= Math.max(midR, now) && done('mid')) mid = true; if (done('end')) { end = true; if (done('mid')) mid = mid || r <= midR; break; }
      }
      okM += mid; okE += end;
    }
    return { mid: okM / N, end: okE / N, late: now > endR };
  }

  // 散件配對：列出全部配法，挑這套陣容最想要的
  function pairings(parts) { const out = []; (function go(p, acc) { if (p.length < 2) { out.push({ pairs: acc, left: p }); return; } const [a, ...rest] = p; const seen = new Set(); rest.forEach((b, i) => { if (seen.has(b)) return; seen.add(b); go(rest.filter((_, j) => j !== i), [...acc, [a, b]]); }); if (p.length % 2) go(rest.slice(), [...acc]) && 0; })(parts, []); return out; }
  function allPairs(parts) { if (parts.length % 2 === 0) return pairings(parts); const out = [], seen = new Set(); parts.forEach((x, i) => { if (seen.has(x)) return; seen.add(x); for (const p of pairings(parts.filter((_, j) => j !== i))) out.push({ pairs: p.pairs, left: [x] }); }); return out; }
  function credit(E, comp, list) {
    const w = comp.wants.map(x => ({ ...x })), out = []; let sum = 0; const flex = [];
    for (const i of list) { const h = w.filter(x => x.i === i && !x.used).sort((a, b) => b.w - a.w)[0]; if (h) { h.used = 1; sum += h.w; out.push({ i, u: h.u, best: true }); } else flex.push(i); }
    let c = w.filter(x => !x.used && x.u === comp.carry).length, k = w.filter(x => !x.used && x.u === comp.tank).length;
    for (const i of flex) { if (TK.includes(i) && k > 0) { k--; sum += .45; out.push({ i, u: comp.tank }); } else if ((comp.dmg === 'AD' ? AD : AP).includes(i) && c > 0) { c--; sum += .5; out.push({ i, u: comp.carry }); } else out.push({ i, u: null }); }
    return { sum, out, w };
  }
  function items(E, comp, st, pairs) {
    const n = st.items.length + Math.floor(st.parts.length / 2) + (st.parts.length % 2 ? .5 : 0); if (!n) return { fit: null, make: [], keep: [], left: [] };
    let best = null; for (const p of pairs) { const made = p.pairs.map(q => E.made[[...q].sort().join('+')]), r = credit(E, comp, [...st.items, ...made]); let s = r.sum;
      if (p.left.length) { const h = r.w.filter(x => !x.used && E.data.items[x.i].r.includes(p.left[0])).sort((a, b) => b.w - a.w)[0]; if (h) s += h.w * .5; }
      if (!best || s > best.s) best = { s, r, made, left: p.left }; }
    const top = comp.wants.map(x => x.w).sort((a, b) => b - a); let max = 0; for (let i = 0; i < Math.floor(n); i++) max += top[i] ?? .45; if (n % 1) max += (top[Math.floor(n)] ?? .45) * .5;
    const pool = [...best.made]; const make = [], keep = []; for (const o of best.r.out) { const j = pool.indexOf(o.i), k = st.items.filter(x => x === o.i).length, kept = keep.filter(x => x.i === o.i).length; if (kept < k) keep.push(o); else if (j >= 0) { pool.splice(j, 1); make.push(o); } }
    return { fit: Math.min(1, best.s / max), make, keep, left: best.left };
  }
  function units(E, comp, st) {
    let a = 0, b = 0; const core = {}; comp.end.g.concat(comp.mid.g).forEach(([id, n]) => core[id] = Math.max(core[id] || 0, n));
    for (const u of comp.final) { const w = u.id === comp.carry ? 3 : core[u.id] ? 2 : 1, n = core[u.id] || 1; a += w * Math.min(1, (st.units[u.id] || 0) / n); b += w; }
    // 過渡場面：TFTAcademy 和菁英推薦各一組開局，取比較接近的
    const near = ids => ids.length ? ids.reduce((a, id) => a + (st.units[id] >= 3 ? 1 : st.units[id] ? .65 : 0), 0) / ids.length : 0, e = Math.max(near(comp.early.map(u => u.id)), near(comp.eopen));
    const open = opening(E, comp, st), unl = comp.final.map(u => unlock(E, st, u.id)).filter(Boolean); let x = 0, y = 0; for (const q of unl) { const w = core[q.id] ? 2 : 1; x += w * q.p; y += w; }
    const o = open.k, any = Object.keys(st.units).length;   // engine：越早開越賺的開局，證據比「什麼法系都行」更強
    return { fit: a / b, early: e, open, unl, piece: any ? Math.min(1, a / b + .5 * o + .35 * e + .15 * (y ? x / y : o)) : 0, want: wants(E, comp, st, open, unl) };
  }
  // 血量：估到「能穩住」之前會掉多少血（每階段敗場約 3 / 6 / 10 / 15，當作輸六成）
  function survive(comp, st, midRate) { const now = R(st.round), t = R(comp.mid.by); let loss = 0; for (let r = now; r < Math.max(t, now + 1); r++) if (r % 7 !== 3 && r % 7 !== 6) loss += .6 * [3, 6, 10, 15, 20][Math.min(4, Math.floor(r / 7))]; const left = st.hp - loss; return { left, k: Math.max(.35, Math.min(1, .35 + left / 40 * .65)) }; }
  const meta = c => !c.n ? .3 : Math.max(0, Math.min(1, (4.55 - c.avg) / .45));

  function evaluate(E, comp, st, contest, pairs, N, rnd) {
    const f = simulate(E, comp, st, contest, N, rnd), i = items(E, comp, st, pairs), u = units(E, comp, st), s = survive(comp, st, f.mid), any = st.parts.length + st.items.length + Object.keys(st.units).length;
    const rr = comp.type === 'reroll', fly = Object.keys(st.units).length, itf = i.fit ?? .5;
    const form = Math.min(1, (.55 * f.mid + .45 * f.end) / (1.3 * (.55 * comp.base.mid + .45 * comp.base.end)));   // 和這套自己的正常水準比，超過 1.3 倍算滿
    const score = 100 * s.k * (.25 * form + .22 * itf + .4 * u.piece + .13 * meta(comp));
    const cc = st.units[comp.carry] || 0, tk = st.units[comp.tank] || 0, stg = +st.round[0], pieces = st.parts.length / 2 + st.items.length, o = u.open;
    const commit = rr ? cc >= 3 || (cc >= 2 && (tk >= 2 || o.on)) : stg >= 4 ? cc + tk >= 2 || (cc + tk >= 1 && (o.on || u.early > .4)) : o.on && (o.n > o.th || o.two >= 1) && o.two >= (o.key ? 0 : 2) && u.piece >= .6;
    const midOk = f.mid >= (rr ? .6 : Math.min(.35, comp.base.mid)), endOk = f.end >= (rr ? .35 : Math.min(.3, comp.base.end)), sign = fly ? u.piece >= (cc > 0 ? .2 : .3) && (cc > 0 || o.on || u.early >= .3) : itf >= .75;
    let light = any ? 'red' : 'none'; if (any) { if (commit && itf >= .6 && pieces >= 1.5 && midOk && endOk && s.left > 25) light = 'green'; else if ((itf >= .5 || i.fit === null) && sign && f.mid >= Math.min(rr ? .35 : .2, .5 * comp.base.mid) && f.end >= Math.min(.08, .5 * comp.base.end) && s.left > 0) light = 'yellow'; }
    return { comp, f, i, u, s, score, light, commit, contest };
  }
  function pivots(res, main) { const mine = main.comp.wants; return res.filter(r => r !== main).map(r => { const o = r.comp.wants.map(x => x.i), sh = []; for (const x of mine) { const j = o.indexOf(x.i); if (j >= 0) { o.splice(j, 1); sh.push(x.i); } } return { r, share: sh, v: r.score * (.4 + .6 * sh.length / mine.length) }; }).sort((a, b) => b.v - a.v).slice(0, 2); }
  // 沒填等級、經驗、金幣時，用和 simulate 相同的經濟規則從 2-1 推到這回合。營運照升 8 節奏；賭陣停在該停的等級，到了之後只留 50 金
  const memo = {};
  function auto(round, comp) {
    const rr = comp?.type === 'reroll', cap = rr ? comp.lv : 8, key = (rr ? 'r' : 'f') + cap;
    if (!memo[key]) { const at = rr ? { 5: R('2-5'), 6: R('3-2'), 7: R('4-1') } : { 5: R('2-5'), 6: R('3-2'), 7: R('3-5'), 8: R('4-2') }, out = memo[key] = []; let g = 10, lv = 4, xp = RULE.xp[4] / 2;
      const up = () => { while (lv < 10 && xp >= RULE.xp[lv]) { xp -= RULE.xp[lv]; lv++; } };
      for (let r = 0; r <= 34; r++) { if (r && r % 7 !== 4) { g += RULE.base + RULE.extra + Math.min(5, Math.floor(g / 10)) - 1; xp += 2; } up(); while (lv < cap && r >= at[lv + 1] && g >= 4) { g -= 4; xp += 4; up(); } if (rr && lv >= cap) g = Math.min(g, 50); out.push({ lv, xp, gold: g }); } }
    return memo[key][Math.max(0, Math.min(34, R(round)))];
  }
  const RANK = { green: 0, yellow: 1, none: 2, red: 2 }, order = (a, b) => RANK[a.light] - RANK[b.light] || b.score - a.score;

  G.Engine = { RULE, R, name, setup, simulate, allPairs, items, units, survive, evaluate, pivots, order, unlock, captGain, traits, auto, TH, UNLOCK };
})(typeof window === 'undefined' ? globalThis : window);
