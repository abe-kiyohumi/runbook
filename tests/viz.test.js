/* 記録の見える化（viz.js）の単体テスト。実行：node --test
   値はすべて架空。実際の記録は使わない。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const viz = require("../viz.js");

const run = (o) => ({date: "2026-10-01", startAt: "2026-10-01 20:00", ...o});
const full = (o) => run({trainingEffect: 3.0, trainingEffectAnaerobic: 1.0, vo2max: 50, trainingLoad: 80, recoveryHours: 20, vitality: 5, ...o});

/* ---------- 目盛り ---------- */
test("目盛り：六角形の項目がある記録が5回分までは仮の値", () => {
  const s = viz.radarScale([full(), full(), run({distanceKm: 5})]);
  assert.equal(s.provisional, true);
  assert.equal(s.n, 2);                 // 六角形の項目がない記録は数えない
  assert.deepEqual(s.max, {trainingEffect: 5, trainingEffectAnaerobic: 5, vo2max: 70, trainingLoad: 150, recoveryHours: 72, vitality: 30});
});
test("目盛り：仮の値でも、それより大きい記録があればはみ出さないよう広げる", () => {
  const s = viz.radarScale([full({trainingLoad: 183})]);
  assert.equal(s.provisional, true);
  assert.equal(s.max.trainingLoad, 190);
});
test("目盛り：6回分からは本人の記録の最大値に合わせる（刻みで切り上げ）", () => {
  const rs = [1,2,3,4,5,6].map(i => full({trainingEffect: 2 + i*0.2, vo2max: 48 + i, trainingLoad: 60 + i*7, recoveryHours: 10 + i*3, vitality: i}));
  const s = viz.radarScale(rs);
  assert.equal(s.provisional, false);
  assert.equal(s.max.trainingEffect, 3.5);   // 3.2 → 3.5
  assert.equal(s.max.vo2max, 55);            // 54 → 55
  assert.equal(s.max.trainingLoad, 110);     // 102 → 110
  assert.equal(s.max.recoveryHours, 30);     // 28 → 30
  assert.equal(s.max.vitality, 10);          // 6 → 10
  assert.equal(s.max.trainingEffectAnaerobic, 1.0);
});
test("目盛り：6回分以上でも、ある項目の記録が1つもなければ仮の値のまま", () => {
  const rs = [1,2,3,4,5,6].map(() => run({vo2max: 52}));
  const s = viz.radarScale(rs);
  assert.equal(s.max.vo2max, 55);
  assert.equal(s.max.vitality, 30);
});

/* ---------- 六角形グラフ ---------- */
test("六角形：値がない項目は 0 として描かず、点を置かない。「記録なし」と出す", () => {
  const r = full({vitality: undefined, trainingEffectAnaerobic: undefined});
  const svg = viz.radarSvg([{run: r, name: "a"}], viz.radarScale([r]));
  assert.equal((svg.match(/<circle/g) || []).length, 4);   // 6項目のうち値のある4つだけ
  assert.equal((svg.match(/記録なし/g) || []).length, 2);
  assert.ok(!/<polygon[^>]*fill-opacity/.test(svg));        // そろっていないので塗りつぶさない
});
test("六角形：全項目そろえば塗りつぶす。表には全項目と目盛りを並べ、回復の注記を付ける", () => {
  const r = full({trainingEffectStatus: "向上"});
  const html = viz.radarBlock([{run: r, name: "a"}], viz.radarScale([r]));
  assert.match(html, /fill-opacity/);
  assert.match(html, /3\.0<small class="muted">（向上）/);
  assert.match(html, /大きいほど回復に時間がかかる/);
  assert.match(html, /仮の値/);
});
test("六角形：重ね描きは系列ごとに色と印の形を変え、凡例を付ける", () => {
  const a = full(), b = full({vo2max: 55});
  const html = viz.radarBlock([{run: a, name: "10/1"}, {run: b, name: "10/8"}], viz.radarScale([a, b]));
  assert.match(html, /var\(--s1\)/);
  assert.match(html, /var\(--s2\)/);
  assert.match(html, /<rect/);                 // 2件目は四角の印
  assert.match(html, /viz-legend/);
});
test("六角形：マイナスの活力スコアは中心に置き、注記を出す", () => {
  const r = full({vitality: -4});
  const html = viz.radarBlock([{run: r, name: "a"}], viz.radarScale([r]));
  assert.match(html, /マイナス/);
  assert.match(html, /-4/);
});

/* ---------- 推移グラフ ---------- */
test("推移：2回分未満ならグラフにしない", () => {
  assert.match(viz.trendSvg([{date: "2026-10-01", y: 5}]), /2回分以上/);
});
test("推移：ペースは小さい値（速い）ほど上に描く", () => {
  const svg = viz.trendSvg([{date: "2026-10-01", y: 360}, {date: "2026-10-08", y: 300}], {invert: true});
  const pts = svg.match(/<polyline points="([^"]+)"/)[1].split(" ").map(p => +p.split(",")[1]);
  assert.ok(pts[1] < pts[0]);   // 2回目（速い）のほうが上（y が小さい）
  const svg2 = viz.trendSvg([{date: "2026-10-01", y: 5}, {date: "2026-10-08", y: 10}]);
  const pts2 = svg2.match(/<polyline points="([^"]+)"/)[1].split(" ").map(p => +p.split(",")[1]);
  assert.ok(pts2[1] < pts2[0]); // 距離は大きいほど上
});
test("推移：値のない回は飛ばし、日付の順に並べる", () => {
  const svg = viz.trendSvg([{date: "2026-10-08", y: 150}, {date: "2026-10-01", y: 140}, {date: "2026-10-05", y: null}]);
  assert.equal((svg.match(/r="4"/g) || []).length, 2);
  assert.match(svg, />10\/1<\/text>.*>10\/8<\/text>/s);
});
test("目盛り：きりのよい数字で区切る", () => {
  assert.deepEqual(viz.niceTicks(3.2, 9.7, 3), [2.5, 5, 7.5, 10]);
  assert.deepEqual(viz.niceTicks(141, 158, 3), [140, 150, 160]);
});

/* ---------- 並べ替え・期間・同じくらいの距離 ---------- */
const E = [
  ["a", run({date: "2026-10-01", startAt: "2026-10-01 20:00", distanceKm: 5.0, paceSec: 330, avgHr: 150})],
  ["b", run({date: "2026-10-05", startAt: "2026-10-05 07:00", distanceKm: 10.2, paceSec: 315, avgHr: 160})],
  ["c", run({date: "2026-10-05", startAt: "2026-10-05 21:00", distanceKm: 3.1, paceSec: 360})],
  ["d", run({date: "2026-11-20", startAt: "2026-11-20 06:30", distanceKm: 5.4, paceSec: 320, avgHr: 148})],
];
const ids = es => es.map(([id]) => id);
test("並べ替え：新しい順／古い順／距離／ペース／心拍。値のない記録は最後", () => {
  assert.deepEqual(ids(viz.sortEntries(E, "new")), ["d", "c", "b", "a"]);
  assert.deepEqual(ids(viz.sortEntries(E, "old")), ["a", "b", "c", "d"]);
  assert.deepEqual(ids(viz.sortEntries(E, "dist")), ["b", "d", "a", "c"]);
  assert.deepEqual(ids(viz.sortEntries(E, "pace")), ["b", "d", "a", "c"]);
  assert.deepEqual(ids(viz.sortEntries(E, "hr")), ["b", "a", "d", "c"]);
});
test("並べ替え：表示の順を変えるだけで、元の記録や配列は変えない", () => {
  const before = JSON.stringify(E);
  viz.sortEntries(E, "dist");
  assert.equal(JSON.stringify(E), before);
});
test("期間：直近の日数で絞る（0 は全期間）", () => {
  assert.deepEqual(ids(viz.inPeriod(E, 30, "2026-11-25")), ["d"]);
  assert.deepEqual(ids(viz.inPeriod(E, 0, "2026-11-25")), ["a", "b", "c", "d"]);
  assert.deepEqual(ids(viz.inPeriod(E, 52, "2026-11-25")), ["b", "c", "d"]); // 10/5 からちょうど52日
});
test("同じくらいの距離：基準の±%に入る記録を古い順に（基準も含む）", () => {
  assert.deepEqual(ids(viz.similarRuns(E, "a", 10)), ["a", "d"]);   // 4.5〜5.5km
  assert.deepEqual(ids(viz.similarRuns(E, "a", 5)), ["a"]);        // 4.75〜5.25km
  assert.deepEqual(viz.similarRuns(E, "zzz", 10), []);
});
test("比較の横棒：ペースは速さで棒の長さを決め、「棒が長いほど速い」と書く", () => {
  const html = viz.compareBars([{run: E[0][1], name: "a"}, {run: E[1][1], name: "b"}], [{key: "paceSec", label: "平均ペース", fmt: viz.fmtPace, speed: true}]);
  const w = [...html.matchAll(/width:([\d.]+)%/g)].map(m => +m[1]);
  assert.ok(w[1] > w[0]);       // b（速い）のほうが長い
  assert.equal(w[1], 100);
  assert.match(html, /棒が長いほど速い/);
});
test("ペースの表示：59.5秒以上の端数は次の分に繰り上げる（5'60\" にしない）", () => {
  assert.equal(viz.fmtPace(359.6), `6'00"`);
  assert.equal(viz.fmtPace(359.4), `5'59"`);
  assert.equal(viz.fmtPace(300), `5'00"`);
  assert.equal(viz.fmtPace(null), "—");
});

test("推移：ならした線（avg）があれば太い線で重ね、目盛りにも含める", () => {
  const svg = viz.trendSvg([{date: "2026-10-01", y: 60}, {date: "2026-10-08", y: 62}], {avg: [{date: "2026-10-01", y: 60}, {date: "2026-10-08", y: 59}]});
  assert.match(svg, /stroke="var\(--s2\)" stroke-width="2.5"/);
  assert.equal((svg.match(/<polyline/g) || []).length, 2);
});
