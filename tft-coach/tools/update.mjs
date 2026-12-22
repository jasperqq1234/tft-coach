// 更新資料：node tools/update.mjs
// 每個來源只請求一次。OP.GG 條款禁止程式抓取，所以這裡不碰 OP.GG（菁英推薦在 elite.js 人工整理）。
import https from 'node:https'; import zlib from 'node:zlib'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const get = (url, bin) => new Promise((ok, no) => https.get(url, { headers: { 'accept-encoding': 'gzip', 'user-agent': 'Mozilla/5.0' } }, r => {
  if (r.statusCode !== 200) { r.resume(); return no(new Error(r.statusCode + ' ' + url)); }
  const s = r.headers['content-encoding'] === 'gzip' ? r.pipe(zlib.createGunzip()) : r; const b = [];
  s.on('data', d => b.push(d)).on('end', () => ok(bin ? Buffer.concat(b) : Buffer.concat(b).toString('utf8'))).on('error', no);
}).on('error', no));
const J = async u => JSON.parse(await get(u));

const COMPS = [['samira-qiyana', '010'], ['draven-kaisa', '022'], ['jaxdd', '005'], ['ashe-lulu', '000'], ['malzahar-prodigy', '017'], ['slayer-viego', '008'],
  ['jhin-flex', '004'], ['jazz-pentakill', '007'], ['ionic-spazz', '014'], ['ahri-yuumi', '011'], ['ad-juggs-vayne', '026'], ['chordekaiser', '001'],
  ['vayne-graves', '013'], ['ionic-spark', '025'], ['ahri-alune', '009'], ['backstage-access', '034'], ['goth-baddie', '056'], ['hyperpop-reroll', '019'], ['beach-rock', '006'], ['kda-reroll', '016'], ['sad-sax', '024'], ['heartsteel', '049'],
  ['sona-max-cap', null], ['draven-viego', null]];   // null：MetaTFT 沒有對應的分類，不硬湊數字
const ITEMS = { RedBuff: 'RecurveBow+RecurveBow', Evenshroud: 'NegatronCloak+GiantsBelt', SpearOfShojin: 'TearOfTheGoddess+BFSword', Quicksilver: 'NegatronCloak+SparringGloves', GargoyleStoneplate: 'ChainVest+NegatronCloak', NashorsTooth: 'RecurveBow+GiantsBelt', ThiefsGloves: 'SparringGloves+SparringGloves', InfinityEdge: 'BFSword+SparringGloves', Morellonomicon: 'GiantsBelt+NeedlesslyLargeRod', ProtectorsVow: 'ChainVest+TearOfTheGoddess', WarmogsArmor: 'GiantsBelt+GiantsBelt', VoidStaff: 'RecurveBow+TearOfTheGoddess', DragonsClaw: 'NegatronCloak+NegatronCloak', SpiritVisage: 'GiantsBelt+TearOfTheGoddess', EdgeOfNight: 'BFSword+ChainVest', TitansResolve: 'RecurveBow+ChainVest', HextechGunblade: 'BFSword+NeedlesslyLargeRod', HandOfJustice: 'TearOfTheGoddess+SparringGloves', StrikersFlail: 'GiantsBelt+SparringGloves', SteadfastHeart: 'ChainVest+SparringGloves', GuinsoosRageblade: 'RecurveBow+NeedlesslyLargeRod', Bloodthirster: 'BFSword+NegatronCloak', IonicSpark: 'NeedlesslyLargeRod+NegatronCloak', RabadonsDeathcap: 'NeedlesslyLargeRod+NeedlesslyLargeRod', LastWhisper: 'RecurveBow+SparringGloves', Crownguard: 'NeedlesslyLargeRod+ChainVest', SteraksGage: 'BFSword+GiantsBelt', SunfireCape: 'ChainVest+GiantsBelt', ArchangelsStaff: 'NeedlesslyLargeRod+TearOfTheGoddess', AdaptiveHelm: 'TearOfTheGoddess+NegatronCloak', BrambleVest: 'ChainVest+ChainVest', JeweledGauntlet: 'SparringGloves+NeedlesslyLargeRod', BlueBuff: 'TearOfTheGoddess+TearOfTheGoddess', KrakensFury: 'RecurveBow+NegatronCloak', GiantSlayer: 'RecurveBow+BFSword', Deathblade: 'BFSword+BFSword' };
const PARTS = ['BFSword', 'RecurveBow', 'NeedlesslyLargeRod', 'TearOfTheGoddess', 'ChainVest', 'NegatronCloak', 'GiantsBelt', 'SparringGloves'];

const dd = 'https://ddragon.leagueoflegends.com', V = (await J(dd + '/api/versions.json'))[0];
const [ch, it, tr, cs, page] = await Promise.all([J(`${dd}/cdn/${V}/data/zh_TW/tft-champion.json`), J(`${dd}/cdn/${V}/data/zh_TW/tft-item.json`), J(`${dd}/cdn/${V}/data/zh_TW/tft-trait.json`),
  J('https://api-hc.metatft.com/tft-comps-api/comps_stats?queue=1100&patch=current&days=3&rank=EMERALD,GOLD,PLATINUM&permit_filter_adjustment=true'),
  get('https://tftacademy.com/tierlist/comps/set-19-samira-qiyana')]);
if (cs.filter_adjustment.rank_filter !== 'EMERALD,GOLD,PLATINUM') throw new Error('MetaTFT 改了牌位範圍：' + cs.filter_adjustment.rank_filter);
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
const C = String(cs.cluster_id), comps = {};
for (const [slug, cid] of COMPS) {
  const g = guides.find(x => x.compSlug === 'set-19-' + slug), s = cs.results.find(x => x.cluster === C + cid); if (!g || (cid && !s)) throw new Error('缺少陣容 ' + slug);
  const p = s ? s.places.slice(0, 8) : [], n = p.reduce((a, b) => a + b, 0);
  const U = a => (a || []).filter((x, i, l) => units[x.apiName] && l.findIndex(y => y.apiName === x.apiName) === i).map(x => ({ id: x.apiName, s: x.stars, b: x.boardIndex, i: (x.items || []).map(strip) }));
  comps[slug] = { tier: g.tier, updated: g.updated.slice(0, 10), final: U(g.finalComp), early: U(g.earlyComp), cap: U(g.maxCap).map(x => x.id), carousel: g.carousel.map(x => strip(x.apiName)), aug: g.augmentTypes,
    n, ...(n && { avg: p.reduce((a, b, i) => a + b * (i + 1), 0) / n, top4: p.slice(0, 4).reduce((a, b) => a + b, 0) / n, win: p[0] / n }) };
}
const data = { patch: cs.resolved_patch.patch + (cs.resolved_patch.b_patch_version || ''), fetched: new Date(cs.updated).toISOString(), sample: cs.filter_adjustment.sample_size, rank: '金牌到翡翠', units, items, parts: PN, partOrder: PARTS, comps };
fs.writeFileSync(root + '/data.js', 'window.TFT=' + JSON.stringify(data) + ';\n');

const need = [...Object.keys(units).map(id => ['tft-champion/' + ch.data[id].image.icon, id]), ...Object.keys(items).map(k => ['tft-item/' + it.data['DA_' + k].image.full, k]), ...PARTS.map(k => ['tft-item/' + (it.data['DA_Component_' + k]?.image.full || 'DA_Component_' + k + '.png'), k])].filter(([, f]) => !fs.existsSync(`${root}/img/${f}.png`));
let bad = 0; const q = [...need];
await Promise.all(Array.from({ length: 6 }, async () => { for (let x; x = q.pop();) try { fs.writeFileSync(`${root}/img/${x[1]}.png`, await get(`${dd}/cdn/${V}/img/${x[0]}`, true)); } catch (e) { bad++; console.log('圖片失敗', e.message); } }));
console.log(`完成：版本 ${data.patch}，${Object.keys(units).length} 隻棋子，${Object.keys(items).length} 件裝備，新圖片 ${need.length - bad}，失敗 ${bad}`);
for (const [k, c] of Object.entries(comps)) if (c.n) console.log(k.padEnd(18), c.tier, c.avg.toFixed(2), (c.top4 * 100).toFixed(1) + '%', (c.win * 100).toFixed(1) + '%', c.n);
await import('./bundle.mjs');
