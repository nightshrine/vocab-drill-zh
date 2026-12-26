// 壊そうとする試験（画面なし）。使い方: node tools/torture.mjs [試す数]（3 つを同時に動かす）
// 1. 壊れた記録を読ませる  2. でたらめな順で学習を続ける  3. 2〜3 台を GitHub の代わりの置き場で同期させる
import fs from 'fs';
import vm from 'vm';
import { spawn } from 'child_process';
const part = process.argv[3];
if (!part) {
  const ends = await Promise.all(['1', '2', '3'].map(p => new Promise(ok => spawn(process.execPath, [process.argv[1], process.argv[2] || '200', p], {stdio: 'inherit'}).on('close', ok))));
  process.exit(ends.some(Boolean) ? 1 : 0);
}
const html = fs.readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const src = html.match(/<script>\n("use strict"[\s\S]*?)\nif \(HAS_DOM\) \(function/)[1] + `
globalThis.api = {S: () => S, setS: x => { S = x; }, load, adopt, startDrill, startGrammar, pickGrammar, practise, commit, commitGrammar, stats, backlog, computeV, place: typeof place === "undefined" ? null : place,
  quotas, day: d => { FAKE_TODAY = d; }, addDays, mergeRecords, makeSync, WORDS, GRAM, PATS, BY, blank, levelInfo, pace, dueDay, stable, KEY};`;
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function app() {
  const m = new Map(), store = {getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }};
  const ctx = vm.createContext({localStorage: store, console, setTimeout, clearTimeout, TypeError});
  vm.runInContext(src, ctx);
  ctx.api.store = store; ctx.api.count = {};
  ctx.api.S() || ctx.api.setS(ctx.api.load());
  return ctx.api;
}
const N = +(process.argv[2]), A = app();
let bad = 0;
const fail = (what, more) => { if (bad++ < 12) console.log('×', what, more === undefined ? '' : String(more).slice(0, 600)); };
const numbers = (x, path = '') => { if (typeof x === 'number' && !Number.isFinite(x)) throw new Error('数でない: ' + path); if (x && typeof x === 'object') for (const k in x) numbers(x[k], path + '.' + k); };
function whole(a) {                                             // 記録としておかしくないか
  const s = a.S();
  numbers(s);
  for (const k in s.w) {
    const r = s.w[k];
    if (!a.BY[k] || r.length !== 5 || !Number.isInteger(r[0]) || r[0] < 0 || r[0] > 5 || r[2] < 0 || (r[0] && !/^\d{4}-\d\d-\d\d$/.test(r[1]))) throw new Error('記録 ' + k + JSON.stringify(r));
  }
  for (const c of [s.cur, s.gcur]) if (c && (c.items.length !== c.marks.length || !c.items.length || c.i < 0 || c.i > c.items.length)) throw new Error('ドリル');
  if (s.cur && s.cur.items.some(i => a.BY[i.k].g)) throw new Error('単語のドリルに文');
  if (s.gcur && s.gcur.items.some(i => !a.BY[i.k].g)) throw new Error('文のドリルに単語');
}
function study(a, r, T, steps) {
  a.day(T);
  for (let i = 0; i < steps; i++) {
    const p = r(), s = a.S();
    if (p < .3) { if (a.startDrill([1, 7, 10, 30, 180, 500][Math.floor(r() * 6)])) a.count[T] = (a.count[T] || 0) + a.S().cur.items.length; }
    else if (p < .45) a.startGrammar(a.pickGrammar([1, 5, 10, 30, 500][Math.floor(r() * 5)]));
    else if (p < .5) a.startGrammar(a.practise(a.PATS[Math.floor(r() * a.PATS.length)]));
    else if (p < .55) s.set.mode = s.set.mode === 'list' ? 'card' : 'list';
    else { const c = r() < .6 ? s.cur : s.gcur; if (c) { c.marks = c.marks.map(() => [0, 1, 1, 1, 2, null][Math.floor(r() * 6)]); c.i = Math.floor(r() * (c.items.length + 1)); if (c === s.cur) a.commit(); else a.commitGrammar(); } }
    whole(a);
    if (s.cur) { const k = s.cur.items.map(x => x.k); if (new Set(k).size !== k.length) throw new Error('同じ単語が 2 回'); }
    if (s.gcur) { const k = s.gcur.items.map(x => x.k); if (new Set(k).size !== k.length) throw new Error('同じ文が 2 回'); }
    const st = a.stats(); numbers(st); numbers(a.backlog(T)); const v = a.computeV();
    if (v < 0 || v > a.WORDS.length) throw new Error('語彙数 ' + v);
    if (st.learning + st.mastered > a.WORDS.length) throw new Error('集計');
  }
}

// 1. 壊れた記録
if (part === '1') {
const junk = r => { const j = [null, undefined, 0, -1, 1e308, -5, .5, NaN, Infinity, '', 'x', '2026-13-45', '2026-02-30', '9999-12-31', '0000-00-00', '<img src=x onerror=alert(1)>', [], {}, [[]], true, false, ['我'], {k: '我'}, {items: [], marks: []}, {items: [{k: '我'}], marks: [9], i: -4}, {items: [null, {k: 'g:x'}], marks: null, i: 99}, '我', 'constructor', '__proto__']; return j[Math.floor(r() * j.length)]; };
for (let seed = 1; seed <= N; seed++) {
  const r = rng(seed); A.setS(A.adopt({}));
  try {
    study(A, r, '2026-03-0' + (1 + seed % 9), 6);
    const s = JSON.parse(JSON.stringify(A.S()));
    const spots = []; (function walk(o, d) { for (const k in o) { spots.push([o, k]); if (o[k] && typeof o[k] === 'object' && d < 5) walk(o[k], d + 1); } })(s, 0);
    for (let i = 0; i < 1 + r() * 25; i++) {
      const [o, k] = i % 2 ? [s, ['w', 'days', 'log', 'set', 'cur', 'last', 'gcur', 'glast', 'celebrated', 'app', 'ver'][Math.floor(r() * 11)]] : spots[Math.floor(r() * spots.length)];
      if (r() < .1) o[['__proto__', 'constructor', 'toString', '没有这个词', '2026-02-31'][Math.floor(r() * 5)]] = junk(r); else o[k] = junk(r);
    }
    A.store.setItem(A.KEY, JSON.stringify(s) ?? 'undefined');
    A.setS(A.load()); whole(A);
    const once = A.stable(A.S()); A.setS(A.adopt(JSON.parse(JSON.stringify(A.S())))); if (A.stable(A.S()) !== once) throw new Error('2 回読むと変わる');
    study(A, r, '2026-03-20', 8);
  } catch (e) { fail('壊れた記録 種' + seed, e.stack); }
}
for (const t of ['', 'null', '[]', '1', '"x"', '{', '{"w":[]}', '{"w":{"我":null}}', '{"w":{"我":[9,"x",-1,3,4]}}']) { A.store.setItem(A.KEY, t); try { A.setS(A.load()); whole(A); study(A, rng(3), '2026-04-01', 5); } catch (e) { fail('記録 ' + t, e.stack); } }

}

// 2. 何年も使い続ける（日付が飛んだり、時計が戻ったりもする）
if (part === '2')
for (let seed = 1; seed <= Math.ceil(N / 40); seed++) {
  const r = rng(seed * 991); A.setS(A.adopt({})); let T = '2026-01-01';
  try { for (let d = 0; d < 400; d++) { study(A, r, T, 2); T = A.addDays(T, r() < .02 ? -3 : r() < .1 ? 40 : 1); } } catch (e) { fail('長く使う 種' + seed + ' ' + T, e.stack); }
  if (seed === 1) console.log(`  400 日使ったあと: 語彙数 ${A.computeV()}、マスター ${A.stats().mastered}、文 ${A.GRAM.filter(e => (A.S().w[e.k] || [0])[0]).length} / ${A.GRAM.length}`);
}

// 3. 同期
if (part === '3') {
const hub = () => {
  const gists = [], log = []; let down = 0;
  const make = r => async (url, o = {}) => {
    await null; const lost = down > 0 && r() < down, late = r() < .5; if (lost && !late) throw new TypeError('Failed to fetch');
    const u = new URL(url), ok = (b, status = 200) => ({ok: status < 400, status, json: async () => JSON.parse(JSON.stringify(b)), text: async () => b}); log.push((o.method || 'GET') + u.pathname);
    const end = x => { if (lost) throw new TypeError('Failed to fetch'); return x; };            // 届いたのに返事が来ない
    if (u.pathname.startsWith('/raw/')) return ok(gists.find(g => g.id === u.pathname.slice(5)).body);
    const view = (g, full) => ({id: g.id, description: g.d, created_at: g.at, files: {[g.f]: full ? (g.body.length > 9e5 ? {truncated: true, content: g.body.slice(0, 9e5), raw_url: 'https://x/raw/' + g.id} : {content: g.body}) : {}}});
    if (u.pathname === '/gists' && o.method === 'POST') { const b = JSON.parse(o.body), f = Object.keys(b.files)[0], g = {id: 'g' + gists.length, d: b.description, at: String(1e6 + gists.length), f, body: b.files[f].content}; gists.push(g); return end(ok(view(g))); }
    if (u.pathname === '/gists') return ok(gists.map(g => view(g)));
    const g = gists.find(x => x.id === u.pathname.slice(7)); if (!g) return ok({message: 'Not Found'}, 404);
    if (o.method === 'PATCH') { const b = JSON.parse(o.body); g.body = b.files[g.f].content; }
    return end(ok(view(g, true)));
  };
  return {gists, log, make, down: x => { down = x; }};
};
const device = (h, r) => { const a = app(); a.notes = []; a.sync = a.makeSync({fetch: h.make(r), store: a.store, get: () => a.S(), put: x => a.setS(a.adopt(x)), note: (s, t) => { if (s === 'error') a.notes.push(t); }}); return a; };
for (let seed = 1; seed <= Math.ceil(N / 10); seed++) {
  const r = rng(seed * 77), h = hub();
  h.gists.push({id: 'en', d: 'vocab-app progress (synced by Vocab Drill)', at: '1', f: 'vocab-app-progress.json', body: '{"app":"vocab","w":{"cat":[1,"2026-01-01",1,"2026-01-01",""]}}'});   // 英語版の Gist
  const en = h.gists[0].body, ds = [device(h, r), device(h, r), device(h, r)]; let T = '2026-05-01';
  try {
    const early = r() < .5; if (early) for (const d of ds) study(d, r, T, 4);
    for (const d of ds) await d.sync.connect('t');
    for (let k = 0; k < 12; k++) {
      h.down(r() < .2 ? .5 : 0);
      const d = ds[Math.floor(r() * 3)]; study(d, r, T, 3); const p = d.sync.run(); if (r() < .3) study(d, r, T, 2); await p; if (r() < .4) T = A.addDays(T, 1 + Math.floor(r() * 5));
    }
    h.down(0); for (let k = 0; k < 2; k++) for (const d of ds) { d.day(T); await d.sync.run(); }
    const w = ds.map(d => d.stable([d.S().w, d.S().days, d.S().log, d.S().set])); if (w[0] !== w[1] || w[1] !== w[2]) throw new Error('そろわない');
    ds.forEach(whole);
    if (!early) { const real = {}; for (const d of ds) for (const t in d.count) real[t] = (real[t] || 0) + d.count[t]; if (ds[0].stable(real) !== ds[0].stable(ds[0].S().days)) throw new Error('1 日の語数がずれる 本当 ' + JSON.stringify(real) + ' 記録 ' + JSON.stringify(ds[0].S().days)); }
    if (h.gists[0].body !== en) throw new Error('英語版の Gist を書きかえた');
    if (h.gists.length > 2) throw new Error('Gist が増えた ' + h.gists.length);
    const errs = ds.flatMap(d => d.notes).filter(t => !/^Offline/.test(t)); if (errs.length) throw new Error(errs[0]);
  } catch (e) { fail('同期 種' + seed, e.stack); }
}
}
const did = {1: `壊れた記録 ${N} 通り`, 2: `長い使用 ${Math.ceil(N / 40)} 通り`, 3: `同期 ${Math.ceil(N / 10)} 通り`}[part];
console.log(bad ? `壊れた: ${did} のうち ${bad} 件` : `壊れない: ${did}`);
process.exit(bad ? 1 : 0);
