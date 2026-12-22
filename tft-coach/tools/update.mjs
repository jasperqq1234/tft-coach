// 更新資料：node tools/update.mjs（GitHub Actions 每天自動跑一次，見 .github/workflows/update.yml）
// 原則：資料怪怪的就沿用上一次的，不要讓網站壞掉；需要人工處理的事寫進 notes。
// 每個來源只請求一次。OP.GG 條款禁止程式抓取，所以這裡不碰 OP.GG（菁英推薦在 elite.js 人工整理）。
import https from 'node:https'; import zlib from 'node:zlib'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { matchClusters, strongUnlisted, levelBoards } from './match.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const once = (url, bin) => new Promise((ok, no) => https.get(url, { headers: { 'accept-encoding': 'gzip', 'user-agent': 'Mozilla/5.0' } }, r => {
  if (r.statusCode !== 200) { r.resume(); return no(new Error(r.statusCode + ' ' + url)); }
  const s = r.headers['content-encoding'] === 'gzip' ? r.pipe(zlib.createGunzip()) : r; const b = [];
  s.on('data', d => b.push(d)).on('end', () => ok(bin ? Buffer.concat(b) : Buffer.concat(b).toString('utf8'))).on('error', no);
}).on('error', no).setTimeout(30000, function () { this.destroy(new Error('逾時 ' + url)); }));
const get = async (url, bin) => { for (let i = 1; ; i++) try { return await once(url, bin); } catch (e) { if (i === 3) throw e; await new Promise(r => setTimeout(r, i * 5000)); } };
const J = async u => JSON.parse(await get(u));

globalThis.window = globalThis; await import('../routes.js'); try { await import('../data.js'); } catch { }
const old = globalThis.TFT || { comps: {} }, SLUGS = Object.keys(globalThis.ROUTES), notes = [];
const ITEMS = { RedBuff: 'RecurveBow+RecurveBow', Evenshroud: 'NegatronCloak+GiantsBelt', SpearOfShojin: 'TearOfTheGoddess+BFSword', Quicksilver: 'NegatronCloak+SparringGloves', GargoyleStoneplate: 'ChainVest+NegatronCloak', NashorsTooth: 'RecurveBow+GiantsBelt', ThiefsGloves: 'SparringGloves+SparringGloves', InfinityEdge: 'BFSword+SparringGloves', Morellonomicon: 'GiantsBelt+NeedlesslyLargeRod', ProtectorsVow: 'ChainVest+TearOfTheGoddess', WarmogsArmor: 'GiantsBelt+GiantsBelt', VoidStaff: 'RecurveBow+TearOfTheGoddess', DragonsClaw: 'NegatronCloak+NegatronCloak', SpiritVisage: 'GiantsBelt+TearOfTheGoddess', EdgeOfNight: 'BFSword+ChainVest', TitansResolve: 'RecurveBow+ChainVest', HextechGunblade: 'BFSword+NeedlesslyLargeRod', HandOfJustice: 'TearOfTheGoddess+SparringGloves', StrikersFlail: 'GiantsBelt+SparringGloves', SteadfastHeart: 'ChainVest+SparringGloves', GuinsoosRageblade: 'RecurveBow+NeedlesslyLargeRod', Bloodthirster: 'BFSword+NegatronCloak', IonicSpark: 'NeedlesslyLargeRod+NegatronCloak', RabadonsDeathcap: 'NeedlesslyLargeRod+NeedlesslyLargeRod', LastWhisper: 'RecurveBow+SparringGloves', Crownguard: 'NeedlesslyLargeRod+ChainVest', SteraksGage: 'BFSword+GiantsBelt', SunfireCape: 'ChainVest+GiantsBelt', ArchangelsStaff: 'NeedlesslyLargeRod+TearOfTheGoddess', AdaptiveHelm: 'TearOfTheGoddess+NegatronCloak', BrambleVest: 'ChainVest+ChainVest', JeweledGauntlet: 'SparringGloves+NeedlesslyLargeRod', BlueBuff: 'TearOfTheGoddess+TearOfTheGoddess', KrakensFury: 'RecurveBow+NegatronCloak', GiantSlayer: 'RecurveBow+BFSword', Deathblade: 'BFSword+BFSword' };
const PARTS = ['BFSword', 'RecurveBow', 'NeedlesslyLargeRod', 'TearOfTheGoddess', 'ChainVest', 'NegatronCloak', 'GiantsBelt', 'SparringGloves'];

const dd = 'https://ddragon.leagueoflegends.com', V = (await J(dd + '/api/versions.json'))[0];
const [ch, it, tr, cs, cd, co, page] = await Promise.all([J(`${dd}/cdn/${V}/data/zh_TW/tft-champion.json`), J(`${dd}/cdn/${V}/data/zh_TW/tft-item.json`), J(`${dd}/cdn/${V}/data/zh_TW/tft-trait.json`),
  J('https://api-hc.metatft.com/tft-comps-api/comps_stats?queue=1100&patch=current&days=3&rank=EMERALD,GOLD,PLATINUM&permit_filter_adjustment=true'),
  J('https://api-hc.metatft.com/tft-comps-api/comps_data?queue=1100'),
  J('https://api-hc.metatft.com/tft-comps-api/comp_options?queue=1100&patch=current&days=3&rank=EMERALD,GOLD,PLATINUM&permit_filter_adjustment=true').catch(e => { console.log('各等級陣容抓不到', e.message); return null; }),
  get('https://tftacademy.com/tierlist/comps/set-19-samira-qiyana')]);
if (cs.filter_adjustment.rank_filter !== 'EMERALD,GOLD,PLATINUM') throw new Error('MetaTFT 改了牌位範圍：' + cs.filter_adjustment.rank_filter);
if (cs.filter_adjustment.sample_size < 100000) { console.log('樣本只有 ' + cs.filter_adjustment.sample_size + '，可能剛改版，這次先不更新'); process.exit(0); }
if (String(cs.cluster_id) !== String(cd.results.data.cluster_id)) { console.log('MetaTFT 正在重新分類陣容，這次先不更新'); process.exit(0); }
const m = page.match(/data-url="\/api\/tierlist\/comps\?set=19"[^>]*>([\s\S]*?)<\/script>/); if (!m) throw new Error('TFTAcademy 頁面格式變了');
const guides = JSON.parse(JSON.parse(m[1]).body).guides;

const units = {}, byKey = {};
for (const c of Object.values(ch.data)) byKey[c.id.replace(/^DA_/, '').replace(/19(_Indie)?$/, '')] = c;
for (const line of fs.readFileSync(root + '/tools/units.txt', 'utf8').trim().split(/\r?\n/)) {
  const [k, role, traits, unlock] = line.split('|'), c = byKey[k]; if (!c) throw new Error('找不到棋子 ' + k);
  units[c.id] = { n: c.name + (k === 'AkaliKDA' ? '（K/DA）' : k === 'Akali_TrueDamage' ? '（TD）' : ''), c: c.cost, r: role.split(' ')[1], d: role.split(' ')[0], t: traits.split('/').map(t => { const x = tr.data['DA_' + t] || tr.data['DA_' + t + '19']; if (!x) throw new Error('羈絆 ' + t); return x.name; }), u: unlock || '' };
}
if (Object.keys(units).length !== Object.keys(ch.data).length) throw new Error('棋子數量不符，可能換季了');
const cdr = {}, items = {}; 
const PN = { BFSword: '暴風之劍', RecurveBow: '反曲弓', NeedlesslyLargeRod: '巨型魔棒', TearOfTheGoddess: '女神之淚', ChainVest: '鎖子甲', NegatronCloak: '負極斗篷', GiantsBelt: '巨人腰帶', SparringGloves: '格鬥手套' };
for (const [k, r] of Object.entries(ITEMS)) { const x = it.data['DA_' + k]; if (!x) throw new Error('裝備 ' + k); items[k] = { n: x.name, r: r.split('+') }; }

const strip = x => x.replace(/^DA_(Component_)?/, '');
const comps = {}, U = a => (a || []).filter((x, i, l) => units[x.apiName] && l.findIndex(y => y.apiName === x.apiName) === i).map(x => ({ id: x.apiName, s: x.stars, b: x.boardIndex, i: (x.items || []).map(strip) }));
const list = SLUGS.map(slug => {
  const r = globalThis.ROUTES[slug], g = guides.find(x => x.compSlug === 'set-19-' + slug), core = [...new Set([r.carry, r.tank, ...r.mid.g.map(x => x[0]), ...r.end.g.map(x => x[0])])];
  let c = g && { tier: g.tier, updated: g.updated.slice(0, 10), final: U(g.finalComp), early: U(g.earlyComp), cap: U(g.maxCap).map(x => x.id), carousel: g.carousel.map(x => strip(x.apiName)), aug: g.augmentTypes };
  const lost = c ? core.filter(id => !c.final.some(u => u.id === id)) : [];
  if (!c || lost.length || c.early.length < 2 || c.final.length < 5) {   // 攻略下架或主角換人：中文步驟會對不上，先沿用舊的
    if (!old.comps[slug]) throw new Error('缺少陣容 ' + slug);
    notes.push(`${r.name}：${c ? 'TFTAcademy 的最終陣容改了' + (lost.length ? '，不再有' + lost.map(id => units[id]?.n || id).join('、') : '') : 'TFTAcademy 已下架這套'}，目前沿用舊攻略`);
    const { n, avg, top4, win, ...keep } = old.comps[slug]; c = keep;
  }
  return { slug, carry: r.carry, core, final: c.final.map(u => u.id), c };
});
// 勝率：MetaTFT 的分類編號會變，所以每次用棋子重新比對
const found = matchClusters(list, cs.results, cd.results.data.cluster_details);
for (const { slug, c } of list) { const s = found.get(slug); comps[slug] = { ...c, n: 0, ...(s && s.n >= 1000 && { n: s.n, avg: s.avg, top4: s.top4, win: s.win }) }; if (!comps[slug].n && old.comps[slug]?.n) notes.push(globalThis.ROUTES[slug].name + '：MetaTFT 目前找不到夠多的對應資料，頁面先不顯示勝率'); }
// 最終棋子：8、9、10 等各自最多人用的組合。來源不能用時沿用舊的
const co_ok = co?.results?.options && String(co.cluster_id) === String(cs.cluster_id) && co.filter_adjustment?.rank_filter === cs.filter_adjustment.rank_filter;
if (!co_ok) notes.push('MetaTFT 的各等級陣容這次不能用，8、9、10 等的棋子沿用上一次的');
for (const { slug, core } of list) { const s = found.get(slug), b = co_ok ? s ? levelBoards(co.results.options[s.id], core, id => units[id]) : {} : old.comps[slug]?.boards; if (b && Object.keys(b).length) comps[slug].boards = b; else delete comps[slug].boards; }
const ok = SLUGS.filter(k => comps[k].n).length; if (ok < SLUGS.length * .6) throw new Error(`只有 ${ok}/${SLUGS.length} 套對得到勝率，可能換季或格式變了`);
// 還沒收錄、但值得補的陣容
for (const g of guides) if (/^[SA]/.test(g.tier) && !globalThis.ROUTES[g.compSlug.replace('set-19-', '')]) notes.push(`TFTAcademy 新的 ${g.tier} 級陣容還沒收錄：${g.metaTitle || g.compSlug}`);
for (const x of strongUnlisted(list, cs.results, cd.results.data.cluster_details, cs.filter_adjustment.sample_size)) notes.push(`MetaTFT 上表現好但還沒收錄（平均 ${x.avg.toFixed(2)}，${(x.n / 1e4).toFixed(1)} 萬場）：${x.units.map(id => units[id]?.n || id).join('、')}`);
const data = { patch: cs.resolved_patch.patch + (cs.resolved_patch.b_patch_version || ''), fetched: new Date(cs.updated).toISOString(), sample: cs.filter_adjustment.sample_size, rank: '金牌到翡翠', units, items, parts: PN, partOrder: PARTS, comps };
if (old.patch && old.patch !== data.patch) notes.push(`版本從 ${old.patch} 變成 ${data.patch}：請檢查中文步驟、解鎖條件（tools/units.txt）和菁英推薦（elite.js）`);
fs.writeFileSync(root + '/data.js', 'window.TFT=' + JSON.stringify(data) + ';\n');

const need = [...Object.keys(units).map(id => ['tft-champion/' + ch.data[id].image.icon, id]), ...Object.keys(items).map(k => ['tft-item/' + it.data['DA_' + k].image.full, k]), ...PARTS.map(k => ['tft-item/' + (it.data['DA_Component_' + k]?.image.full || 'DA_Component_' + k + '.png'), k])].filter(([, f]) => !fs.existsSync(`${root}/img/${f}.png`));
let bad = 0; const q = [...need];
await Promise.all(Array.from({ length: 6 }, async () => { for (let x; x = q.pop();) try { fs.writeFileSync(`${root}/img/${x[1]}.png`, await get(`${dd}/cdn/${V}/img/${x[0]}`, true)); } catch (e) { bad++; console.log('圖片失敗', e.message); } }));
console.log(`完成：版本 ${data.patch}，${Object.keys(units).length} 隻棋子，${Object.keys(items).length} 件裝備，新圖片 ${need.length - bad}，失敗 ${bad}`);
for (const [k, c] of Object.entries(comps)) if (c.n) console.log(k.padEnd(18), c.tier, c.avg.toFixed(2), (c.top4 * 100).toFixed(1) + '%', (c.win * 100).toFixed(1) + '%', c.n);
if (notes.length) console.log('\n需要人工處理：\n- ' + notes.join('\n- '));
if (process.env.UPDATE_NOTES) fs.writeFileSync(process.env.UPDATE_NOTES, notes.map(x => '- ' + x).join('\n'));
await import('./bundle.mjs');
