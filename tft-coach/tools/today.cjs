// 台灣時間今天是否已經更新過：node tools/today.cjs → 印出 yes 或 no（用 UTC+8 直接算，不靠系統時區）
const day = t => new Date(+new Date(t) + 8 * 36e5).toISOString().slice(0, 10);
const [fetched = require('fs').readFileSync(require('path').join(__dirname, '../data.js'), 'utf8').match(/"fetched":"([^"]+)"/)[1], now = Date.now()] = process.argv.slice(2);
console.log(day(fetched) === day(now) ? 'yes' : 'no');
