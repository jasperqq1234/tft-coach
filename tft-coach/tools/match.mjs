// 用棋子組合把我們的陣容對到 MetaTFT 的分類
const jac = (a, b) => { const B = new Set(b); let h = 0; for (const x of new Set(a)) if (B.has(x)) h++; return h / (new Set(a).size + B.size - h); };
const stat = r => { const p = r.places.slice(0, 8), n = p.reduce((a, b) => a + b, 0); return { n, avg: p.reduce((a, b, i) => a + b * (i + 1), 0) / n, top4: p.slice(0, 4).reduce((a, b) => a + b, 0) / n, win: p[0] / n }; };
const clusters = (results, details) => results.filter(r => details[r.cluster]?.units_string && r.places).map(r => ({ id: r.cluster, units: details[r.cluster].units_string.split(', '), ...stat(r) })).filter(c => c.n > 0);
// 主 C 一定要在裡面、相似度至少 .55；相似度差不多時選場次多的；同一個分類不重複使用
export function matchClusters(list, results, details) {
  const cl = clusters(results, details), picks = [], used = new Set(), out = new Map();
  for (const x of list) { const c = cl.filter(c => c.units.includes(x.carry)).map(c => ({ c, j: jac(c.units, x.final) })).filter(y => y.j >= .55).sort((a, b) => b.j - a.j); if (c.length) { const y = c.filter(y => y.j >= c[0].j - .12).sort((a, b) => b.c.n - a.c.n)[0]; picks.push({ slug: x.slug, ...y }); } }
  for (const p of picks.sort((a, b) => b.j - a.j)) if (!used.has(p.c.id)) { used.add(p.c.id); out.set(p.slug, p.c); }
  return out;
}
// 平均名次好、場次夠多，而且跟現有陣容都不像
export const strongUnlisted = (list, results, details, sample) => clusters(results, details).filter(c => c.avg <= 4.35 && c.n >= sample * .005 && !list.some(x => jac(c.units, x.final) >= .55)).sort((a, b) => a.avg - b.avg).slice(0, 5);
// 8、9、10 等各自最多人用的組合（同樣棋子的不同徽章版本合併計算）。主角要都在裡面，場次太少的等級不收
export function levelBoards(options, core, known, min = 300) {
  const out = {};
  for (const lv of [8, 9, 10]) {
    const m = new Map(); for (const o of options?.[lv] || []) { const k = [...new Set(o.units_list.split('&'))].filter(known).sort().join('&'); m.set(k, (m.get(k) || 0) + o.count); }
    const [k, n] = [...m].filter(([k]) => core.every(id => k.split('&').includes(id))).sort((a, b) => b[1] - a[1])[0] || []; if (n >= min) out[lv] = { u: k.split('&'), n };
  }
  return out;
}
