(() => {
  const D = window.TFT, { R, name: rn, RULE } = Engine, E = Engine.setup(D, ROUTES, ELITE), $ = s => document.querySelector(s), U = D.units, I = D.items, KEY = 'tft-coach-2';
  const blank = () => ({ round: '2-1', lv: null, gold: null, hp: 100, xp: null, capt: 0, units: {}, parts: [], items: [], contest: {}, sel: null, kind: 'all', by: null, blv: null });
  let S = blank(); try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
  let res = [], timer;
  // 還沒選牌：成型率先不顯示，照前四率排；選牌後預設照推薦排，手動選過排序（by）就照手動的
  const idle = () => !S.parts.length && !S.items.length && !Object.keys(S.units).length, sortBy = () => idle() ? 'top4' : S.by || 'fit', t4 = r => r.comp.n ? r.comp.top4 : -1, byTop4 = (a, b) => t4(b) - t4(a);
  const live = c => { const a = Engine.auto(S.round, c || E.comps.find(x => x.slug === S.sel)); return { ...S, lv: S.lv ?? a.lv, gold: S.gold ?? a.gold, xp: S.xp ?? (S.lv === null || S.lv === a.lv ? a.xp : null) }; };   // 沒手動填的等級、經驗、金幣，照這套的節奏估
  const pic = k => window.IMG?.[k] || `img/${k}.png`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pct = x => x > 0 && x < .01 ? '<1%' : x > .99 ? '>99%' : Math.round(x * 100) + '%', iname = k => D.parts[k] || I[k]?.n || k;
  const star = n => n >= 9 ? '★★★' : n >= 3 ? '★★' : n ? '★' : '';
  const tile = (id, { off, gear, act, nm } = {}) => { const u = U[id], n = S.units[id] || 0; return `<${act ? 'button type="button"' : 'div'} class="u k${u.c}${off ? ' off' : ''}" data-tip="${id}"${act ? ` data-unit="${id}" aria-label="${esc(u.n)}，已有 ${n} 張"` : ''}><img src="${pic(id)}" alt="${esc(u.n)}">${n ? `<span class="ct">${n}</span><span class="st">${star(n)}</span>` : ''}${gear?.length ? `<span class="gear">${gear.map(g => I[g] ? `<img src="${pic(g)}" alt="${I[g].n}">` : '').join('')}</span>` : ''}${nm ? `<span class="nm">${esc(u.n)}</span>` : ''}</${act ? 'button' : 'div'}>`; };
  const LAMP = { green: '可以定', yellow: '可以考慮', red: '先不考慮', none: '待輸入' }, EL = c => c.elite ? `<span class="el" title="OP.GG 菁英推薦評級（版本 19.1）">菁英 ${c.elite.tier}</span>` : '', TYPE = { reroll: '賭陣', fast8: '營運・衝 8', fast9: '營運・衝 9' };
  const goalText = g => g.map(([id, n]) => `${U[id].n} ${n >= 9 ? '3 星' : n >= 3 ? '2 星' : n + ' 張'}`).join('、');

  function inputs() {
    const f = document.activeElement?.dataset || {}, key = ['num', 'step', 'unit', 'part', 'item'].find(k => f[k]), inMine = !!document.activeElement?.closest?.('#mine'), back = key && `${inMine ? '#mine ' : ''}[data-${key}="${f[key]}"]`;
    const T = live(), box = (k, label, v, lo, hi, st) => `<div class="num"><span>${label}</span><button type="button" data-step="${k},-${st}" aria-label="${label}減少">−</button>${k === 'round' ? `<output>${v}</output>` : `<input data-num="${k}" value="${v ?? ''}"${(k === 'lv' || k === 'gold') && S[k] === null ? ' class="auto" title="照選中陣容的節奏估，可以直接改"' : ''} inputmode="numeric" aria-label="${label}"${k === 'xp' ? ' placeholder="自動"' : ''}>`}<button type="button" data-step="${k},${st}" aria-label="${label}增加">＋</button></div>`;
    $('#state').innerHTML = box('round', '回合', S.round, 0, 0, 1) + box('lv', '等級', T.lv, 1, 10, 1) + box('xp', '經驗', S.xp, 0, 99, 2) + box('gold', '金幣', T.gold, 0, 200, 5) + box('hp', '血量', S.hp, 1, 100, 5);
    const cnt = (a, k) => a.filter(x => x === k).length;
    $('#parts').innerHTML = D.partOrder.map(k => { const n = cnt(S.parts, k); return `<button type="button" class="pic${n ? ' on' : ''}" data-part="${k}" title="${D.parts[k]}" aria-label="${D.parts[k]}，已有 ${n}"><img src="${pic(k)}" alt="">${n ? `<b>${n}</b>` : ''}</button>`; }).join('');
    $('#items').innerHTML = Object.keys(I).map(k => { const n = cnt(S.items, k); return `<button type="button" class="pic${n ? ' on' : ''}" data-item="${k}" title="${I[k].n}＝${I[k].r.map(iname).join('＋')}" aria-label="${I[k].n}，已有 ${n}"><img src="${pic(k)}" alt="">${n ? `<b>${n}</b>` : ''}</button>`; }).join('');
    $('#itemsHave').textContent = S.items.length ? S.items.map(iname).join('、') : '點開選已經合好的裝備';
    const own = Object.keys(S.units).sort((a, b) => U[b].c - U[a].c || S.units[b] - S.units[a]);
    $('#mine').innerHTML = own.length ? own.map(id => tile(id, { act: 1 })).join('') : '<p>點下面的棋子加入，每點一次加 1 張，會自動算星數。</p>';
    $('#traits').innerHTML = Engine.traits(E, S).slice(0, 8).map(t => `<span class="${t.on ? 'on' : ''}">${t.t} ${t.n}${t.on ? '' : '/' + t.th}</span>`).join(''); pool();
    if (back) document.querySelector(back)?.focus({ preventScroll: true });
  }
  const match = () => { const q = $('#q').value.trim().toLowerCase(); return Object.keys(U).filter(id => !q || U[id].n.toLowerCase().includes(q) || U[id].t.some(t => t.toLowerCase().includes(q))); };
  function pool() { const m = match(); $('#pool').innerHTML = [1, 2, 3, 4, 5, 7].map(c => { const a = m.filter(id => U[id].c === c); return a.length ? `<div class="cost k${c}"><i style="color:var(--k)">${c}</i><div>${a.map(id => tile(id, { act: 1, nm: 1 })).join('')}</div></div>` : ''; }).join('') || '<p>找不到符合的棋子。</p>'; }

  const seed = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const run = (c, st, N) => Engine.evaluate(E, c, st, S.contest[c.slug] || 0, run.pairs, N, seed(c.slug));
  function calc() {
    run.pairs = Engine.allPairs(S.parts); res = E.comps.map(c => run(c, live(c), 1000)).sort(idle() ? byTop4 : Engine.order);
    // 再拿到幾張主 C 就會變綠燈
    for (const r of res.filter(r => r.light === 'yellow' && (r.comp.type === 'reroll' || +S.round[0] >= 4)).slice(0, 4)) for (const n of [1, 2, 3]) { const id = r.comp.carry, t = { ...live(r.comp), units: { ...S.units, [id]: (S.units[id] || 0) + n } }; if (run(r.comp, t, 400).light === 'green') { r.next = n; break; } }
    render();
  }
  const later = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } clearTimeout(timer); timer = setTimeout(calc, 90); };
  const change = () => { inputs(); later(); };

  const nm = id => U[id].n, names = a => a.map(nm).join('、');
  // 為什麼推薦：開局羈絆、解鎖進度、裝備，一句話講完
  function why(r, short) {
    const o = r.u.open, a = [], cc = S.units[r.comp.carry] || 0;
    if (cc) a.push(`${nm(r.comp.carry)}已有 ${cc} 張`);
    if (o.n) a.push(o.on ? `${o.t} ${o.n} 隻已啟動` : `${o.t}還差 ${o.th - o.n} 隻啟動`);
    const q = r.u.unl.find(q => q.k === 'c' && q.on && !q.done) || r.u.unl.find(q => !q.done && q.have && q.p >= .5 && q.k !== 'c'); if (q) a.push(q.k === 'c' ? `${nm(q.id)}估 ${rn(q.at)} 解鎖` : `${nm(q.id)}解鎖進度 ${q.have}/${q.need}`);
    const m = r.i.make.find(x => x.u === r.comp.carry) || r.i.make.find(x => x.u); if (m) a.push(`能合${iname(m.i)}給${nm(m.u)}`);
    return a.length ? a.slice(0, short || 9).join('，') : '手上還沒有這套的棋子或裝備';
  }
  const buy = r => r.u.want.filter(w => !w.shut).slice(0, 3).map(w => w.id);
  const next = r => r.next ? `再拿 ${r.next} 張${nm(r.comp.carry)}就定` : buy(r).length ? `看到${names(buy(r))}就買` : r.comp.hold;
  function banner() {
    const g = res.filter(r => r.light === 'green'), y = res.filter(r => r.light === 'yellow').slice(0, 3), any = res[0].light !== 'none', b = $('#banner'), low = S.hp <= 45 || +S.round[0] >= 4 && S.hp <= 60;
    const board = Object.keys(S.units).filter(id => S.units[id] >= 3).sort((a, c) => U[c].c - U[a].c).slice(0, 5).map(id => U[id].n), T = live(), strong = board.length ? `先上 2 星的${board.join('、')}` : '先湊任何 2 星棋子上場', dl = r => R(S.round) >= R(r.comp.decide) ? '已經到決定時間' : `最晚 ${r.comp.decide} 決定`;
    if (!any) { b.className = 'none'; b.innerHTML = '<strong>先點你的散件和棋子</strong><p>目前按金牌到翡翠的前四率排序。選牌後會改成照你的牌推薦，並開始算成型率。</p>'; return; }
    if (g.length) { b.className = 'green'; b.innerHTML = `<strong>可以定：${g[0].comp.name}</strong><p>${why(g[0])}。照右邊步驟走。${g[1] ? `也可以走${g[1].comp.name}。` : ''}${low ? `血量偏低，${strong}，不要再存錢。` : ''}</p>`; }
    else if (y.length && R(S.round) >= R(y[0].comp.decide)) { b.className = 'yellow'; b.innerHTML = `<strong>該決定了：最接近的是${y[0].comp.name}</strong><p>${why(y[0])}。${y[0].next ? `再拿 ${y[0].next} 張${nm(y[0].comp.carry)}會更穩。` : '條件還不夠好，目標放在保前四。'}${low ? `血量偏低，${strong}。` : ''}</p>`; }
    else if (y.length) { b.className = 'yellow'; b.innerHTML = `<strong>可以考慮：${y[0].comp.name}</strong><p>${why(y[0])}。${next(y[0])}，${dl(y[0])}。</p>${y.length > 1 ? `<ul>${y.slice(1).map(r => `<li>也留意${r.comp.name}：${why(r, 2)}</li>`).join('')}</ul>` : ''}${low ? `<p>血量偏低，${strong}。</p>` : ''}`; }
    else { const r = res[0]; b.className = 'red'; b.innerHTML = `<strong>別硬湊，先保血</strong><p>${strong}，裝備先合來用。目前最接近的是${r.comp.name}，${dl(r)}。</p>`; }
  }
  function list() {
    const seg = (el, k, o) => $(el).innerHTML = Object.entries(o).map(([v, t]) => `<button type="button" data-${k}="${v}" aria-pressed="${(k === 'sort' ? sortBy() : S[k]) === v}"${k === 'sort' && v !== 'top4' && idle() ? ' disabled title="選牌後才能用"' : ''}>${t}</button>`).join('');
    seg('#kind', 'kind', { all: '全部', reroll: '賭陣', fast: '營運' }); seg('#sort', 'sort', { fit: '推薦', end: '成型率', top4: '前四率' });
    let a = res.filter(r => S.kind === 'all' || (S.kind === 'reroll') === (r.comp.type === 'reroll')); const by = sortBy(); if (by === 'end') a = [...a].sort((x, y) => y.f.end - x.f.end); if (by === 'top4') a = [...a].sort(byTop4);
    $('#rows').innerHTML = a.map(r => { const c = r.comp, k = S.contest[c.slug] || 0; return `<article class="comp ${r.light}${c.slug === S.sel ? ' sel' : ''}" data-sel="${c.slug}" tabindex="0">
      <div class="top"><span class="lamp">${LAMP[r.light]}</span><strong>${c.name}</strong>${EL(c)}<span class="ty">${TYPE[c.type]}</span><span class="vs">同行<button type="button" data-vs="${c.slug},-1" aria-label="同行減少">−</button><b>${k}</b><button type="button" data-vs="${c.slug},1" aria-label="同行增加">＋</button></span></div>
      ${r.light === 'none' ? '' : `<p class="why">${why(r)}</p>`}<div class="stats"><div class="hi" title="開局羈絆、解鎖進度、過渡場面和最終陣容，跟你手上棋子的符合程度"><b>${r.light === 'none' ? '–' : Math.round(r.u.piece * 100) + '%'}</b><span>棋子契合</span></div><div class="hi" title="${c.end.by} 前湊齊：${goalText(c.end.g)}"><b>${r.light === 'none' ? '–' : pct(r.f.end)}</b><span>成型率</span></div><div class="hi" title="${c.mid.by} 前湊齊：${goalText(c.mid.g)}"><b>${r.light === 'none' ? '–' : pct(r.f.mid)}</b><span>穩血率</span></div><div><b>${r.i.fit === null ? '–' : Math.round(r.i.fit * 100) + '%'}</b><span>裝備契合</span></div><div><b>${c.n ? (c.top4 * 100).toFixed(1) + '%' : '–'}</b><span>前四率</span></div><div><b>${c.n ? (c.win * 100).toFixed(1) + '%' : '–'}</b><span>勝率</span></div></div>
      <div class="line" title="${c.main ? `MetaTFT，${c.main} 等最多人用的組合` : 'TFTAcademy 的最終陣容'}">${c.final.map(u => tile(u.id, { off: !S.units[u.id] })).join('')}</div></article>`; }).join('');
  }
  function todo(r) {
    const S = live(r.comp), c = r.comp, now = R(S.round), o = [], rr = c.type === 'reroll', need = c.end.g.filter(([id, n]) => (S.units[id] || 0) < n).map(([id, n]) => `${U[id].n}還差 ${n - (S.units[id] || 0)} 張`), xp = S.xp ?? Math.floor((RULE.xp[S.lv] || 0) / 2), up = Math.ceil(Math.max(0, (RULE.xp[S.lv] || 0) - xp) / 4) * 4;
    if (r.f.late) return ['已經過了這套的成型期限，優先用現有最強場面拚名次', need.length ? need.join('、') : '核心已經完成，升等補上限'];
    const op = r.u.open; if (+S.round[0] <= 3 && op.n) { const q = r.u.unl.find(q => q.k === 'c' && !q.done); if (op.on) o.push(`${names(op.ids.slice(0, 5))}一起上場，開 ${op.t}${op.t === '古典樂' && q ? `，開始累積${nm(q.id)}（估 ${rn(q.at)} 解鎖）` : ''}`); else o.push(`${op.t}還差 ${op.th - op.n} 隻就啟動，優先補這個`); }
    if (r.i.make.some(x => x.u)) o.push('先合 ' + r.i.make.filter(x => x.u).map(x => iname(x.i)).join('、'));
    if (r.s.left <= 25) o.push(`照平均掉血估計，到 ${c.mid.by} 只剩約 ${Math.max(0, Math.round(r.s.left))} 血，要先穩場面`);
    if (!need.length) o.push('核心已完成，存錢升等補前排和 5 費');
    else if (rr) {
      if (S.lv < c.lv) { const at = { 5: '2-5', 6: '3-2', 7: '4-1' }[c.lv]; o.push(now >= R(at) ? `花約 ${up} 金升 ${S.lv + 1} 等，目標停在 ${c.lv} 等` : `先不要大 D，${at} 升到 ${c.lv} 等再開始`); }
      else if (r.f.mid < .999 && c.mid.g.some(([id, n]) => (S.units[id] || 0) < n)) o.push(`先 D 到${goalText(c.mid.g)}，留 20 金；到 ${c.mid.by} 還沒中就 D 到底`);
      else if (now >= R(c.end.by)) o.push('最後期限到了，D 到底或改升等'); else o.push(S.gold > 51 ? `可以 D ${Math.floor((S.gold - 50) / 2)} 次，留 50 金` : `存到 50 金再 D，還差 ${50 - S.gold > 0 ? 50 - S.gold : 0} 金`);
      if (S.lv > c.lv) o.push(`你已經超過 ${c.lv} 等，${U[c.carry].c} 費出現率會變低`);
    } else if (S.lv < 8) o.push(now >= R('4-2') ? `優先升 8 等，這級約還要 ${up} 金` : r.s.left <= 25 ? `不要等利息，先 D 出現有前排 2 星，4-2 就升 8 等找${U[c.carry].n}` : `目前以連勝和存錢為主，目標 4-2 升 8 等`); else o.push(`D ${goalText(c.mid.g.concat(c.end.g.filter(([id]) => !c.mid.g.some(m => m[0] === id))))}，穩住後再升 9 等`);
    if (need.length) o.push(need.join('、')); if (S.contest[c.slug]) o.push(`有 ${S.contest[c.slug]} 個同行，看下面的備案`); return o;
  }
  const LK = { n: '隻', s: '星', i: '件裝備', u: '張', c: '秒' };
  function lockRow(r, id) {
    const q = Engine.unlock(E, live(r.comp), id); let t = ''; if (q) { if (q.done) t = '條件已達成'; else if (q.k === 'c') t = `<span class="num cap"><button type="button" data-step="capt,-25" aria-label="迷住秒數減少">−</button><input data-num="capt" value="${S.capt || 0}" inputmode="numeric" aria-label="已迷住秒數"><button type="button" data-step="capt,25" aria-label="迷住秒數增加">＋</button></span> / ${q.need} 秒，${q.on ? `估 ${rn(q.at)} 解鎖` : `還沒開 2 古典樂，現在開始找約 ${rn(Math.min(34, q.at))} 才解鎖`}`; else t = `${q.have}/${q.need} ${LK[q.k]}${q.lv ? `，還要 ${q.lv} 等` : ''}`; }
    return `<tr><td style="white-space:nowrap">${nm(id)}</td><td>${U[id].u}${t ? `<br><b>${t}</b>` : ''}</td></tr>`;
  }
  function detail() {
    const r = res.find(x => x.comp.slug === S.sel) || res[0], c = r.comp, stg = Math.min(5, +S.round[0]), hex = Array(28).fill(null), lvs = Object.keys(c.boards || {}), lv = lvs.includes(S.blv) ? S.blv : c.main, brd = c.board(lv), added = brd.filter(u => u.add), src = t => ` <small>${t}</small>`; brd.forEach(u => hex[u.b] = u);
    const lock = brd.concat(c.final, c.cap.filter(id => !c.final.some(u => u.id === id)).map(id => ({ id }))).filter((u, i, a) => U[u.id].u && a.findIndex(x => x.id === u.id) === i), pv = Engine.pivots(res, r), el = c.elite, own = Object.keys(S.units).length, rk = res.filter(x => x.comp.n).sort((a, b) => a.comp.avg - b.comp.avg).findIndex(x => x.comp === c) + 1, AUG = { ITEMS: '裝備', ECON: '金幣', COMBAT: '戰鬥', EMBLEM: '徽章' };
    const forge = r.i.make.map(x => `<div><img src="${pic(x.i)}" alt="">${I[x.i].r.map(p => `<img class="s" src="${pic(p)}" alt="${iname(p)}">`).join('')}<span>${iname(x.i)}${x.u ? ` 給${U[x.u].n}${x.best ? '' : '（替代）'}` : '：這套用不到，先留散件'}</span></div>`).join('');
    $('#detail').innerHTML = `<div class="${r.light}"><h3>${c.name} ${EL(c)}</h3><small>${TYPE[c.type]}。主 C ${U[c.carry].n}，主坦 ${U[c.tank].n}</small>
      <div class="now"><strong>現在（${S.round}）該做的事</strong><ul>${todo(r).map(t => `<li>${t}</li>`).join('')}</ul></div>
      ${forge ? `<h4>手上散件怎麼合</h4><div class="forge">${forge}</div>` : ''}
      <h4>這套怎麼開局</h4><p>${c.open.n}。${c.open.why}。</p>${own ? `<p class="why">你的手牌：${why(r)}。</p>` : `<p class="why">適合的手牌：${c.hold}。</p>`}
      ${r.u.want.length ? `<h4>接下來看到就買${src('本工具照你的牌計算')}</h4><div class="want">${r.u.want.map(w => `<div>${tile(w.id, { nm: 1 })}<span>${w.shut ? '要先解鎖' : w.why}</span></div>`).join('')}</div>` : ''}
      <h4>一步一步成型${src('改寫自 TFTAcademy')}</h4><ol class="steps">${[2, 3, 4, 5].map(n => `<li class="stg ${n < stg ? 'past' : n === stg ? 'cur' : ''}"><b>${n} 階段</b><div>${n === 2 ? `<div class="opens"><div><small>TFTAcademy 過渡</small><div class="line">${c.early.map(u => tile(u.id, { off: !S.units[u.id], gear: u.i })).join('')}</div></div>${c.eopen.length ? `<div><small>菁英過渡：${el.on}</small><div class="line">${c.eopen.map(id => tile(id, { off: !S.units[id] })).join('')}</div></div>` : ''}</div>` : ''}<ul>${c['s' + n].map(t => `<li>${t}</li>`).join('')}</ul></div></li>`).join('')}</ol>
      ${el?.key ? `<h4>菁英玩家怎麼打</h4><div class="elite"><p><b>什麼時候選</b>：${el.pick}</p><p><b>開局</b>：${el.on}。${el.note}</p><ul>${el.key.map(k => `<li>${k}</li>`).join('')}</ul><small>重點整理自 <a href="https://op.gg/zh-tw/tft/challenger-picks?deckId=${el.deck}#tier-list-comp-${el.deck}" target="_blank" rel="noopener">OP.GG × TFT Labs 菁英推薦</a>，版本 19.1</small></div>` : ''}
      <div class="fin"><h4>最終陣容</h4>${lvs.length ? `<div class="seg">${lvs.map(v => `<button type="button" data-blv="${v}" aria-pressed="${v === lv}">${v} 等</button>`).join('')}</div>` : ''}</div>
      <p class="from">${lv ? `棋子：MetaTFT，${lv} 等最多人用的 ${brd.length} 隻（${(c.boards[lv].n / 1e4).toFixed(c.boards[lv].n < 1e4 ? 2 : 1)} 萬場）。裝備和站位：TFTAcademy。${added.length ? `虛線框的${added.map(u => nm(u.id)).join('、')}在 TFTAcademy 沒有站位，位置是本工具補的。` : ''}` : 'MetaTFT 沒有這套的足夠資料，棋子、裝備和站位都用 TFTAcademy。'}上面是前排。</p><div class="board">${[0, 1, 2, 3].map(y => `<div>${hex.slice(y * 7, y * 7 + 7).map(u => `<div class="hex${u?.add ? ' add' : ''}">${u ? tile(u.id, { gear: u.i, off: !S.units[u.id] }) : ''}</div>`).join('')}</div>`).join('')}</div>
      ${lock.length ? `<h4>解鎖進度</h4><table>${lock.map(u => lockRow(r, u.id)).join('')}</table>` : ''}
      <div class="two"><div><h4>海克斯優先順序${src('TFTAcademy')}</h4><p>${c.aug.map(a => AUG[a] || a).join(' → ')}</p></div><div><h4>選秀優先順序${src('TFTAcademy')}</h4><p>${c.carousel.map(iname).join(' → ')}</p></div></div>
      <h4>撞同行或沒中時的備案${src('本工具計算')}</h4><div class="pv">${pv.map(p => `<button type="button" data-sel="${p.r.comp.slug}"><b>${p.r.comp.name}</b>${r.light === 'none' ? '' : `　成型率 ${pct(p.r.f.end)}`}<br><span>${p.share.length ? '共用裝備：' + p.share.map(iname).join('、') : '裝備大多要重合'}</span></button>`).join('')}</div>
      <h4>${D.rank}的表現${src('MetaTFT')}</h4>${c.n ? `<table><tr><th>平均名次</th><th>前四率</th><th>勝率</th><th>這區間排名</th><th>場次</th></tr><tr><td>${c.avg.toFixed(2)}</td><td>${(c.top4 * 100).toFixed(1)}%</td><td>${(c.win * 100).toFixed(1)}%</td><td>${rk} / ${res.filter(x => x.comp.n).length}</td><td>${(c.n / 1e4).toFixed(1)} 萬</td></tr></table>` : '<p>MetaTFT 目前沒有這套的足夠資料，所以不顯示勝率。</p>'}
      <p class="src"><a href="https://www.metatft.com/comps" target="_blank" rel="noopener">MetaTFT</a>　<a href="https://tftacademy.com/tierlist/comps/set-19-${c.slug}" target="_blank" rel="noopener">TFTAcademy：${c.tier} 級，${c.updated} 更新</a>${el ? `　<a href="https://op.gg/zh-tw/tft/challenger-picks${el.deck ? `?deckId=${el.deck}#tier-list-comp-${el.deck}` : ''}" target="_blank" rel="noopener">OP.GG 菁英推薦：${el.tier}${el.tier.length === 1 ? ' 級' : ''}</a>` : ''}</p>
      <div class="note"><p><b>成型率</b>：${c.end.by} 前湊齊${goalText(c.end.g)}。<b>穩血率</b>：${c.mid.by} 前湊齊${goalText(c.mid.g)}。</p><p>用 Set 19 商店機率模擬 1,000 局得出，誤差約 3 個百分點。假設每回合平均多 ${RULE.extra} 金（連勝敗、打怪等），每個同行拿走 3 到 6 張。解鎖時間照你手上的棋子估；古典樂抓每隻每場約迷住 13 秒，是我的估計，按回合＋會自動累加，也可以在解鎖進度改成遊戲裡的實際秒數。</p><p>勝率和前四率是${D.rank}所有玩家的平均，不是你這局的勝率。版本 ${D.patch}，資料時間 ${new Date(D.fetched).toLocaleString('zh-TW', { dateStyle: 'short', timeStyle: 'short' })}。菁英推薦是 2026/12/22 人工整理。</p><p>這是玩家自製的非官方工具，與 Riot Games 無關，也未獲其認可。遊戲名稱與圖片的權利屬於 Riot Games。</p></div></div>`;
  }
  const render = () => { banner(); list(); detail(); };

  const lim = { capt: [0, 275], lv: [2, 10], gold: [0, 200], hp: [1, 100], xp: [0, 99] }, clamp = (k, v) => Math.max(lim[k][0], Math.min(lim[k][1], v));
  const unit = (id, d) => { const n = Math.max(0, Math.min(9, (S.units[id] || 0) + d)); if (n) S.units[id] = n; else delete S.units[id]; change(); };
  const bag = (k, id, d) => { const a = S[k], i = a.indexOf(id); if (d > 0) { if (a.length < 10) a.push(id); } else if (i >= 0) a.splice(i, 1); change(); };
  const press = (e, d) => { const t = e.target.closest('[data-unit],[data-part],[data-item]'); if (!t) return false; if (t.dataset.unit) unit(t.dataset.unit, d); else if (t.dataset.part) bag('parts', t.dataset.part, d); else bag('items', t.dataset.item, d); return true; };
  document.addEventListener('contextmenu', e => { if (press(e, -1)) e.preventDefault(); });
  document.addEventListener('click', e => {
    if (press(e, 1)) return; const t = e.target.closest('button,[data-sel]'); if (!t) return; const d = t.dataset;
    if (d.step) { const [k, v] = d.step.split(','); if (k === 'round') { const a = R(S.round), b = Math.max(0, Math.min(34, a + +v)), g = Engine.captGain(E, S, Math.min(a, b)); S.round = rn(b); if (a !== b) S.capt = clamp('capt', (S.capt || 0) + Math.sign(b - a) * g); S.gold = null; if (S.lv !== null && S.lv <= Engine.auto(S.round).lv) S.lv = null; } else S[k] = clamp(k, (live()[k] ?? 0) + +v); if (k === 'lv') S.xp = null; e.preventDefault(); change(); }
    else if (d.vs) { const [k, v] = d.vs.split(','); S.contest[k] = Math.max(0, Math.min(3, (S.contest[k] || 0) + +v)); later(); }
    else if (d.kind) { S.kind = d.kind; list(); } else if (d.sort) { if (!idle()) { S.by = d.sort; list(); later(); } }
    else if (d.blv) { S.blv = d.blv; const y = $('#detail').scrollTop; detail(); $('#detail').scrollTop = y; later(); }
    else if (d.sel) { if (S.sel !== d.sel) S.blv = null; S.sel = d.sel; inputs(); list(); detail(); $('#detail').scrollTop = 0; later(); }
    else if (t.id === 'reset') { S = { ...blank(), kind: S.kind }; $('#q').value = ''; change(); }
  });
  document.addEventListener('change', e => { const k = e.target.dataset.num; if (!k) return; const v = parseInt(e.target.value, 10); S[k] = Number.isNaN(v) ? (k === 'xp' || k === 'lv' || k === 'gold' ? null : S[k]) : clamp(k, v); change(); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.comp')) e.target.click(); });
  $('#q').addEventListener('input', pool); $('#q').addEventListener('keydown', e => { if (e.key === 'Enter') { const m = match(); if (m.length && $('#q').value.trim()) { unit(m[0], 1); $('#q').select(); } } });
  const tip = $('#tip'); document.addEventListener('mouseover', e => { const t = e.target.closest('[data-tip]'); if (!t) { tip.hidden = true; return; } const u = U[t.dataset.tip]; tip.innerHTML = `<b>${u.n}</b>　${u.c} 費<br>${u.t.join('、')}${u.u ? `<br>解鎖：${u.u}` : ''}`; tip.hidden = false; const b = t.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.max(4, Math.min(innerWidth - w - 8, b.left)) + 'px'; tip.style.top = (b.bottom + h + 8 > innerHeight ? b.top - h - 6 : b.bottom + 6) + 'px'; });
  { const d = new Date(D.fetched), days = Math.floor((Date.now() - d) / 864e5), old = days >= 3; $('#fresh').textContent = `版本 ${D.patch}，資料 ${d.getMonth() + 1}/${d.getDate()} 更新${old ? `（已 ${days} 天沒更新）` : ''}`; $('#fresh').className = old ? 'old' : ''; }
  inputs(); calc();
})();
