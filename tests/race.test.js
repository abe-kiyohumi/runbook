/* 目標レース・練習の時期・自己ベスト（race.js）の単体テスト。実行：node --test
   値はすべて架空。実際の記録は使わない。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const R = require("../race.js");

/* ---------- 時間の読み書き ---------- */
test("時間：1:40:00 と 45:30 を秒にして、戻せる", () => {
  assert.equal(R.parseTime("1:40:00"), 6000);
  assert.equal(R.parseTime("45:30"), 2730);
  assert.equal(R.fmtTime(6000), "1:40:00");
  assert.equal(R.fmtTime(2730), "45:30");
  assert.equal(R.parseTime("1:75:00"), null);
  assert.equal(R.parseTime("abc"), null);
  assert.equal(R.parseTime(""), null);
});

/* ---------- 目標レースの行 ---------- */
test("目標レース：プロフィールの1行から読む（大会名はあってもなくてもよい）", () => {
  const g = R.parseGoal("20代。\n目標レース：2027-03-14 ハーフマラソン 1:40:00 テスト大会\n自己ベスト：なし");
  assert.deepEqual(g, {date:"2027-03-14", distLabel:"ハーフマラソン", distKm:21.0975, goalSec:6000, name:"テスト大会"});
  assert.equal(R.parseGoal("目標レース：2027-03-14 10km 45:30").name, "");
  assert.equal(R.parseGoal("目標レース：2027-03-14 10km 45:30").distKm, 10);
});
test("目標レース：読めない行は無いものとして扱う", () => {
  assert.equal(R.parseGoal("目標：ハーフ 1:40:00"), null);
  assert.equal(R.parseGoal("目標レース：2027-13-40 10km 45:30"), null);   // 存在しない日付
  assert.equal(R.parseGoal("目標レース：2027-03-14 謎の距離 45:30"), null);
  assert.equal(R.parseGoal(null), null);
});
test("目標レース：行を足す・置き換える・消す。ほかの行はそのまま", () => {
  const base = "20代。\n目標：健康のため。";
  const g1 = {date:"2027-03-14", distLabel:"ハーフマラソン", goalSec:6000, name:"テスト大会"};
  const a = R.setGoalLine(base, g1);
  assert.equal(a, base + "\n目標レース：2027-03-14 ハーフマラソン 1:40:00 テスト大会");
  const b = R.setGoalLine(a + "\n自己ベスト：なし", {...g1, date:"2027-04-04", goalSec:5700, name:""});
  assert.equal(b, base + "\n目標レース：2027-04-04 ハーフマラソン 1:35:00\n自己ベスト：なし");
  assert.equal(R.setGoalLine(b, null), base + "\n自己ベスト：なし");
  assert.equal(R.setGoalLine("", g1), "目標レース：2027-03-14 ハーフマラソン 1:40:00 テスト大会");
  assert.equal(R.parseGoal(b).goalSec, 5700);
});
test("目標レース：大会名の改行は1行に直す", () => {
  const t = R.setGoalLine("", {date:"2027-03-14", distLabel:"10km", goalSec:2700, name:"A\nB"});
  assert.equal(t.split("\n").length, 1);
});

/* ---------- 時期 ---------- */
const goal = d => ({date:d, distLabel:"ハーフマラソン", distKm:21.0975, goalSec:6000, name:""});
test("時期：レースがなければ基礎期（残り週数なし）", () => {
  const p = R.phaseOf("2026-12-25", null);
  assert.equal(p.phase, "基礎期"); assert.equal(p.weeksLeft, null); assert.equal(p.hasGoal, false);
});
test("時期：期の名前は残り週数で決まる", () => {
  const ph = n => R.phaseOf("2026-12-25", goal(new Date(Date.UTC(2026,11,25) + n*7*86400000).toISOString().slice(0,10))).phase;
  assert.equal(ph(20), "基礎期");
  assert.equal(ph(13), "基礎期");
  assert.equal(ph(12), "強化期");
  assert.equal(ph(5), "強化期");
  assert.equal(ph(4), "仕上げ期");
  assert.equal(ph(3), "仕上げ期");
  assert.equal(ph(2), "調整期");
  assert.equal(ph(1), "レース週");
});
test("時期：レース当日はレース週、レース後2週は回復期、それより後は基礎期", () => {
  assert.equal(R.phaseOf("2027-03-14", goal("2027-03-14")).phase, "レース週");
  assert.equal(R.phaseOf("2027-03-15", goal("2027-03-14")).phase, "回復期");
  assert.equal(R.phaseOf("2027-03-28", goal("2027-03-14")).phase, "回復期");
  const after = R.phaseOf("2027-03-29", goal("2027-03-14"));
  assert.equal(after.phase, "基礎期"); assert.equal(after.hasGoal, false);
});
test("時期：調整期は約70%、レース週は約50%、回復期はイージーのみ", () => {
  assert.equal(R.VOLUME_FACTOR["調整期"], 0.7);
  assert.equal(R.VOLUME_FACTOR["レース週"], 0.5);
  assert.ok(R.EASY_ONLY.has("回復期"));
});

/* ---------- 自己ベスト ---------- */
const run = (id, date, km, sec, splits) => [id, {date, distanceKm:km, durationSec:sec, splits}];
test("自己ベスト：km毎ペースがあれば、最速の連続区間を使う", () => {
  // 6km。ペースは 400 400 360 350 355 420（秒/km）。3kmの最速は 360+350+355=1065、5kmの最速は 400+360+350+355+420 か 400+400+360+350+355
  const runs = Object.fromEntries([run("a","2026-12-20",6,2285,[400,400,360,350,355,420])]);
  const pbs = R.bestEfforts(runs);
  const p3 = pbs.find(p=>p.km===3), p5 = pbs.find(p=>p.km===5);
  assert.equal(p3.sec, 1065); assert.equal(p3.how, "km毎ペースの最速区間");
  assert.equal(p5.sec, Math.min(400+400+360+350+355, 400+360+350+355+420));
  assert.equal(pbs.find(p=>p.km===10), undefined);     // 10kmは走っていない
});
test("自己ベスト：km毎ペースがなければ、その距離ちょうどの記録だけ全体から換算する", () => {
  const runs = Object.fromEntries([run("a","2026-12-01",5.1,2040), run("b","2026-12-02",8,3200)]);
  const p5 = R.bestEfforts(runs).find(p=>p.km===5);
  assert.equal(p5.id, "a"); assert.equal(p5.sec, Math.round(2040*5/5.1)); assert.equal(p5.how, "記録全体から換算");
  // 8kmの記録は、km毎ペースがないので5kmの記録としては数えない
});
test("自己ベスト：速いほうを選び、日付と id を残す", () => {
  const runs = Object.fromEntries([run("a","2026-12-01",5,2100), run("b","2026-12-10",5,2000), run("c","2026-12-11",5,2200)]);
  const p5 = R.bestEfforts(runs).find(p=>p.km===5);
  assert.deepEqual([p5.id, p5.date, p5.sec], ["b","2026-12-10",2000]);
});
test("自己ベスト：時間のない記録・距離が足りない記録は数えない", () => {
  const runs = Object.fromEntries([run("a","2026-12-01",5,null), run("b","2026-12-02",2.9,1000)]);
  assert.deepEqual(R.bestEfforts(runs), []);
});

/* ---------- 目安のタイム ---------- */
test("目安：目標より短い距離でいちばん長い自己ベストから、Riegel の式で出す", () => {
  const pbs = [{label:"5km", km:5, sec:1500}, {label:"10km", km:10, sec:3200}];
  const p = R.predict(pbs, 21.0975);
  assert.equal(p.fromLabel, "10km");
  assert.equal(p.sec, Math.round(3200 * Math.pow(21.0975/10, 1.06)));
});
test("目安：材料がなければ null。目標と同じ距離の自己ベストはそのまま", () => {
  assert.equal(R.predict([], 21.0975), null);
  assert.equal(R.predict([{label:"3km", km:3, sec:900}], 2), null);
  assert.equal(R.predict([{label:"10km", km:10, sec:3000}], 10).sec, 3000);
});
test("目標との差：目標ペースと、目安との差（正＝目標より遅い）", () => {
  const g = {distKm:21.0975, goalSec:6000};
  const x = R.gap(g, {sec:6600});
  assert.equal(Math.round(x.goalPace), 284);
  assert.equal(x.diffSec, 600);
  assert.equal(R.gap(g, null).diffSec, null);
});
