/* 食事の記録（food.js）の単体テスト。実行：node --test
   食べ物・数値はすべて架空。実際の記録・実際の写真は使わない。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const F = require("../food.js");

const item = (name, kcal, protein, fat, carb, fiber = null, salt = null) => ({name, kcal, protein, fat, carb, fiber, salt});
const meal = (date, kind, items) => ({date, kind, items});

/* ---------- 数の読み取り・1品の整え ---------- */
test("数：単位や全角・カンマ付きの文字も読む。読めなければ null", () => {
  assert.equal(F.toNum("約250kcal"), 250);
  assert.equal(F.toNum("12.5g"), 12.5);
  assert.equal(F.toNum("1,200"), 1200);
  assert.equal(F.toNum("１２．５"), 12.5);
  assert.equal(F.toNum(null), null);
  assert.equal(F.toNum("なし"), null);
  assert.equal(F.toNum(NaN), null);
});
test("1品：名前がなければ捨て、範囲外や読めない値は null にして、桁をそろえる", () => {
  assert.equal(F.normalizeItem({kcal: 100}), null);
  assert.equal(F.normalizeItem(null), null);
  const n = F.normalizeItem({name: " ごはん ", kcal: "251.6", protein: 3.84, fat: -1, carb: 9999, fiber: "x"});
  assert.deepEqual(n, {name: "ごはん", kcal: 252, protein: 3.8, fat: null, carb: null, fiber: null, salt: null});
});

/* ---------- 合計 ---------- */
test("合計：値のない項目は足さず、値のある項目だけ has が立つ", () => {
  const t = F.sumItems([item("A", 200, 10, 5, 30, null, null), item("B", 100, 2.5, null, 20, 1.5, 0.5)]);
  assert.equal(t.kcal, 300); assert.equal(t.protein, 12.5); assert.equal(t.fat, 5); assert.equal(t.carb, 50); assert.equal(t.fiber, 1.5); assert.equal(t.salt, 0.5);
  assert.deepEqual(t.has, {kcal:true, protein:true, fat:true, carb:true, fiber:true, salt:true});
  const e = F.sumItems([]);
  assert.equal(e.kcal, 0); assert.equal(e.has.kcal, false);
});
test("1日：朝・昼・夕がそろっていれば complete", () => {
  const a = F.dayTotals([meal("d","朝食",[item("a",300)]), meal("d","昼食",[item("b",600)])]);
  assert.equal(a.complete, false); assert.equal(a.kcal, 900); assert.equal(a.meals, 2);
  const b = F.dayTotals([meal("d","朝食",[item("a",300)]), meal("d","昼食",[item("b",600)]), meal("d","夕食",[item("c",700)]), meal("d","間食",[item("d",100)])]);
  assert.equal(b.complete, true); assert.equal(b.kcal, 1700);
});
test("割合：たんぱく質4・脂質9・炭水化物4 kcal/g で、合わせて100%前後。材料がなければ null", () => {
  const s = F.pfcShare(F.sumItems([item("a", 500, 25, 20, 50)]));   // 100 + 180 + 200 = 480
  assert.deepEqual(s, {protein: 21, fat: 38, carb: 42});
  assert.equal(F.pfcShare(F.sumItems([item("a", 500)])), null);
  assert.equal(F.pfcShare(null), null);
});

/* ---------- 1週間 ---------- */
const days = ["2026-12-21","2026-12-22","2026-12-23","2026-12-24","2026-12-25","2026-12-26","2026-12-27"];
test("週：平均は朝・昼・夕がそろった日だけで出す（1食だけの日は入れない）", () => {
  const byDay = {
    "2026-12-21": [meal("2026-12-21","朝食",[item("a",300,10,5,50)]), meal("2026-12-21","昼食",[item("b",600,20,15,80)]), meal("2026-12-21","夕食",[item("c",700,30,20,90)])], // 1600
    "2026-12-22": [meal("2026-12-22","朝食",[item("a",400,10,5,50)]), meal("2026-12-22","昼食",[item("b",600,20,15,80)]), meal("2026-12-22","夕食",[item("c",800,30,20,90)])], // 1800
    "2026-12-23": [meal("2026-12-23","昼食",[item("d",100,1,1,10)])]   // 1食だけ。平均に入れない
  };
  const w = F.weekStats(byDay, days);
  assert.equal(w.recordedDays, 3); assert.equal(w.completeDays, 2);
  assert.equal(w.avg.kcal, 1700);
  assert.ok(w.share && w.share.protein + w.share.fat + w.share.carb >= 99);
});
test("週：記録がない週は平均なし", () => {
  const w = F.weekStats({}, days);
  assert.equal(w.recordedDays, 0); assert.equal(w.avg.kcal, null); assert.equal(w.share, null);
});

/* ---------- AIの回答を読む ---------- */
test("回答：コードブロックのJSONを読む", () => {
  const r = F.parseEstimate('推定しました。\n```json\n{"items":[{"name":"ごはん（茶碗1杯 150g）","kcal":252,"protein":3.8,"fat":0.5,"carb":55.7,"fiber":0.5,"salt":0},{"name":"みそ汁","kcal":40,"protein":3,"fat":1.5,"carb":4,"fiber":1,"salt":1.2}],"note":"量は仮定"}\n```\n以上です');
  assert.equal(r.items.length, 2); assert.equal(r.items[0].kcal, 252); assert.equal(r.items[1].salt, 1.2); assert.equal(r.note, "量は仮定");
});
test("回答：コードブロックなしの JSON、品の配列だけでも読む。null の項目は null のまま", () => {
  const a = F.parseEstimate('{"items":[{"name":"サラダ","kcal":80,"protein":null,"fat":5,"carb":6}]}');
  assert.equal(a.items[0].protein, null); assert.equal(a.items[0].fat, 5);
  const b = F.parseEstimate('[{"name":"バナナ","kcal":86,"carb":22}]');
  assert.equal(b.items[0].name, "バナナ");
});
test("回答：読めないときは理由を返す（保存はしない）", () => {
  assert.ok(F.parseEstimate("ごめんなさい、わかりません").error);
  assert.ok(F.parseEstimate('{"foo":1}').error);
  assert.ok(F.parseEstimate('{"items":[{"kcal":10}]}').error);
  assert.ok(F.parseEstimate("").error);
});
test("回答：範囲外の値（桁の間違いなど）は捨てて null にする", () => {
  const r = F.parseEstimate('{"items":[{"name":"X","kcal":250000,"protein":4}]}');
  assert.equal(r.items[0].kcal, null); assert.equal(r.items[0].protein, 4);
});

/* ---------- 文章 ---------- */
test("推定の文章：食事を減らす助言をしない・JSONで返す、を頼んでいる", () => {
  assert.match(F.ESTIMATE_PROMPT, /減らす・控えるような助言はしない/);
  assert.match(F.ESTIMATE_PROMPT, /"items"/);
  const t = F.estimateTurn({mime:"image/jpeg", data:"AAAA"}, "夕食");
  assert.equal(t.role, "user"); assert.equal(t.images.length, 1); assert.match(t.text, /本人のメモ：夕食/);
});
test("相談文：1日ごとに合計と品目を並べ、朝昼夕がそろわない日は明記する", () => {
  const byDay = {"2026-12-21": [meal("2026-12-21","朝食",[item("トースト", 250, 8, 5, 40)])]};
  const lines = F.consultText(byDay, days);
  assert.equal(lines.length, 1);
  assert.match(lines[0].text, /朝・昼・夕のどれかが未記録/);
  assert.match(lines[0].text, /朝食：トースト 250kcal/);
});
