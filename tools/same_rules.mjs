// 出題と復習のルールが英語版と同じかを、両方を同じ条件で動かして比べる。
// 使い方: node tools/same_rules.mjs <英語版の template.html か site/index.html> [app/template.html]
// 同じ架空の単語・同じ乱数・同じ答えで 150 日ぶん動かし、毎日の出題（順番も）・段階・次の日付・語彙数・予定の見通しが一致するかを見る。
// 中国語版で意図して変えた所（級の呼び名と配分・新しい語の並び順）だけは、英語版のほうを読みかえてから比べる
import fs from 'fs';
import vm from 'vm';
const [en, zh = new URL('../app/template.html', import.meta.url).pathname] = process.argv.slice(2);
const script = p => fs.readFileSync(p, 'utf8').match(/<script>\n("use strict"[\s\S]*?)\nif \(HAS_DOM\) \(function/)[1];
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('英語版の中身が変わっている: ' + a); return s.replace(a, () => b); };
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const r0 = rng(5), LV = [60, 50, 90, 150, 200, 150], words = [];
LV.forEach((n, l) => { for (let i = 0; i < n; i++) words.push({k: `w${l}_${i}`, l, c: Math.floor(r0() * 3)}); });

let A = script(en).replace(/const DATA = .*;\n/, () => 'const DATA = globalThis.DATA_;\n');
A = swap(A, 'const LADDER = ["A1", "A2", "B1"];', 'const LADDER = ["A1", "A2", "B1"];const M4 = {B2: .8, C1: .2};');
A = swap(A, 'const up = LEVELS[Math.max(LEVELS.indexOf(ladder[0].lv) + 1, LEVELS.indexOf("B1"))];', 'const up = LEVELS[LEVELS.indexOf(ladder[0].lv) + 1];');
A = swap(A, 'const mix = levelMix(computeV());', 'const v_ = computeV(), mix = v_ < 2000 ? M4 : v_ < 3600 ? {B2: .2, C1: .6, C2: .2} : {C1: .2, C2: .6, X: .2};');
A = A.replaceAll('b.ad - a.ad', 'a.ad - b.ad');
let B = swap(script(zh), '/*__DATA__*/null', 'globalThis.DATA_');

const play = (src, data, keys) => {
  const ctx = vm.createContext({DATA_: data, localStorage: {getItem: () => null, setItem() {}}, console, setTimeout, clearTimeout});
  vm.runInContext(src + `\ninit(); globalThis.api = {S: () => S, start: startDrill, commit, day: d => { FAKE_TODAY = d; }, add: addDays, v: computeV, back: backlog, stats, set: (k, x) => { S.set[k] = x; }};`, ctx);
  vm.runInContext('Math.random = globalThis.r_', Object.assign(ctx, {r_: rng(77)}));
  return ctx.api;
};
const a = play(A, {words: words.map((w, i) => [w.k, w.c, w.l, '', '', '', '', '', i, 0, ''])});
const b = play(B, {grammar: [], words: words.map(w => [w.k, w.k, '', w.c, w.l, '', '', '', '', [], '', '', '', [], []])});
const ans = rng(9), rec = s => JSON.stringify(Object.keys(s.w).sort().map(k => [k, ...s.w[k]]));
let day = '2026-01-01', cards = 0, kinds = {};
const must = (x, y, what) => { if (JSON.stringify(x) !== JSON.stringify(y)) { console.log(`違う: ${day} ${what}\n  英 ${JSON.stringify(x).slice(0, 400)}\n  中 ${JSON.stringify(y).slice(0, 400)}`); process.exit(1); } };
for (let d = 0; d < 150; d++) {
  a.day(day); b.day(day);
  for (let k = 0; k < (d % 9 === 4 ? 0 : 1 + d % 3); k++) {
    const n = [10, 30, 45, 7][(d + k) % 4], ra = a.start(n), rb = b.start(n);
    must(ra, rb, '始められるか');
    if (!ra) continue;
    const x = a.S().cur, y = b.S().cur;
    must(x.items.map(i => [i.k, i.r, i.y]), y.items.map(i => [i.k, i.r, i.y]), '出題');
    x.items.forEach((it, i) => { const p = ans(), m = p < .22 ? 0 : p < .9 ? 1 : p < .95 ? 2 : null; x.marks[i] = m; y.marks[i] = m; kinds[it.y + (it.r ? ' 日→外' : '')] = (kinds[it.y + (it.r ? ' 日→外' : '')] || 0) + 1; });
    cards += x.items.length;
    a.commit(); b.commit();
    must(rec(a.S()), rec(b.S()), '記録'); must(a.v(), b.v(), '語彙数'); must(a.S().log, b.S().log, '推移');
  }
  must(a.back(day), b.back(day), '予定の見通し');
  const s = a.stats(), t = b.stats();
  for (const k of ['stage', 'learning', 'mastered', 'seen', 'due', 'todayNew', 'todayRev', 'todayMast', 'streak', 'weekSeen', 'weekLearned', 'v', 'total']) must(s[k], t[k], '集計 ' + k);
  day = a.add(day, 1);
}
console.log(`一致。150 日 · ${cards} 枚 · 内訳 ${JSON.stringify(kinds)} · 語彙数 ${a.v()} · マスター ${a.stats().mastered}`);
