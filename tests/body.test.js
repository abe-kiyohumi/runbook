/* 体の記録（body.js）の単体テスト。実行：node --test
   値はすべて架空。実際の記録・実際の書き出しファイルは使わない。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const B = require("../body.js");

/* ---------- 表の読み込み ---------- */
test("表：カンマ区切り・引用符・BOMを読む", () => {
  const rows = B.parseTable('﻿日時,体重(kg),"メモ, 補足"\r\n2026/12/01 07:10,"60.5",a\r\n\r\n');
  assert.deepEqual(rows, [["日時", "体重(kg)", "メモ, 補足"], ["2026/12/01 07:10", "60.5", "a"]]);
});
test("表：タブ区切りを見分ける", () => {
  const rows = B.parseTable("Date\tWeight\n2026-12-01\t60.0\n");
  assert.deepEqual(rows[1], ["2026-12-01", "60.0"]);
});

/* ---------- 列名 ---------- */
test("列名：日本語・英語・中国語の列名を項目に当てる", () => {
  assert.equal(B.matchField("体重(kg)"), "weight");
  assert.equal(B.matchField("Body Fat(%)"), "bodyFat");
  assert.equal(B.matchField("皮下脂肪率(%)"), "subFatPct");
  assert.equal(B.matchField("骨格筋率"), "skMusclePct");
  assert.equal(B.matchField("内臓脂肪レベル"), "visceralFat");
  assert.equal(B.matchField("基礎代謝(kcal)"), "bmr");
  assert.equal(B.matchField("体脂率"), "bodyFat");
  assert.equal(B.matchField("肌肉量(kg)"), "muscleKg");
});
test("列名：取り違えやすい列を別の項目にしない", () => {
  assert.equal(B.matchField("体脂肪量(kg)"), "fatKg");      // 体脂肪率ではない
  assert.equal(B.matchField("除脂肪体重"), "leanKg");        // 体重ではない
  assert.equal(B.matchField("目標体重"), null);              // 記録ではない
  assert.equal(B.matchField("筋肉率(%)"), null);             // 筋肉量（kg）として読まない
  assert.equal(B.matchField("メモ"), null);
});
test("列名：見出しの行がタイトル行の下にあっても見つける", () => {
  const m = B.mapHeaders([["体重記録の書き出し"], ["測定日", "時刻", "体重", "体脂肪率"], ["2026/12/01", "07:00", "60", "18"]]);
  assert.equal(m.row, 1);
  assert.equal(m.date, 0);
  assert.equal(m.time, 1);
  assert.deepEqual(Object.keys(m.cols).sort(), ["bodyFat", "weight"]);
});
test("列名：見出しが見つからなければ null", () => {
  assert.equal(B.mapHeaders([["a", "b"], ["1", "2"]]), null);
});

/* ---------- 日時と数値 ---------- */
test("日時：いろいろな書き方を読み、朝5時より前は前日にする", () => {
  assert.equal(B.parseWhen("2026/12/01 07:10").date, "2026-12-01");
  assert.equal(B.parseWhen("2026-12-01 04:30:00").date, "2026-11-30");
  assert.equal(B.parseWhen("2026年12月1日 7時05分").hm, "07:05");
  assert.equal(B.parseWhen("12/01/2026 11:30 PM").hm, "23:30");
  assert.equal(B.parseWhen("25/12/2026").date, "2026-12-25");   // 13以上の数は日
  assert.equal(B.parseWhen("2026/12/01").hm, "");                 // 時刻なしでも日付は読む
  assert.equal(B.parseWhen("2026/12/01", "03:00").date, "2026-11-30");
  assert.equal(B.parseWhen("きのう"), null);
});
test("日時：Excelの日付の数値を読む", () => {
  // 46357 = 2026-12-01、0.25 = 6:00
  const w = B.parseWhen("46357.25");
  assert.equal(w.date, "2026-12-01");
  assert.equal(w.hm, "06:00");
});
test("数値：単位つき・小数点がカンマ・空欄", () => {
  assert.equal(B.parseNum("60.5kg"), 60.5);
  assert.equal(B.parseNum("18,5 %"), 18.5);
  assert.equal(B.parseNum("1,450"), 1450);
  assert.equal(B.parseNum("--"), null);
  assert.equal(B.parseNum(""), null);
});

/* ---------- ファイル全体 ---------- */
const CSV = [
  "測定日時,体重(kg),体脂肪率(%),筋肉量(kg),体水分率(%),骨量(kg),内臓脂肪,基礎代謝(kcal),BMI",
  "2026/12/01 07:00,60.4,18.2,46.5,55.0,2.6,6,1480,20.9",
  "2026/12/01 22:00,61.0,18.0,46.6,55.2,2.6,6,1482,21.1",   // 同じ日の夜：朝の測定を使う
  "2026/12/02 07:05,60.2,,46.4,,,,,",                      // 空欄の項目は入れない
  "2026/12/03 07:00,602,18.1,,,,,,",                       // 体重602は範囲外 → 捨てる
  "日付なし,60.0,18.0,,,,,,",
].join("\n");
test("取り込み：同じ日は朝の測定を使い、空欄と範囲外の値は入れない", () => {
  const r = B.readRows(B.parseTable(CSV));
  assert.equal(r.from, "2026-12-01");
  assert.equal(r.to, "2026-12-03");
  assert.deepEqual(r.days["2026-12-01"], {weight: 60.4, bodyFat: 18.2, muscleKg: 46.5, waterPct: 55, boneKg: 2.6, visceralFat: 6, bmr: 1480, bmi: 20.9});
  assert.equal(r.measured["2026-12-01"], "07:00");
  assert.deepEqual(r.days["2026-12-02"], {weight: 60.2, muscleKg: 46.4});
  assert.deepEqual(r.days["2026-12-03"], {bodyFat: 18.1});
  assert.equal(r.outOfRange, 1);
  assert.equal(r.skipped, 1);
});
test("取り込み：列名が「斤」「lb」なら kg に直す", () => {
  const r = B.readRows(B.parseTable("日期,体重(斤)\n2026-12-01 08:00,121.0\n"));
  assert.equal(r.days["2026-12-01"].weight, 60.5);
  const r2 = B.readRows(B.parseTable("Date,Weight (lb)\n2026-12-01 08:00,133.4\n"));
  assert.equal(r2.days["2026-12-01"].weight, 60.5);
});
test("下見と取り込み：ほかの項目（安静時心拍・睡眠）は残す", () => {
  const r = B.readRows(B.parseTable(CSV));
  const body = {"2026-12-01": {weight: 60.4, bodyFat: 18.2, muscleKg: 46.5, waterPct: 55, boneKg: 2.6, visceralFat: 6, bmr: 1480, bmi: 20.9},
                "2026-12-02": {weight: 60.0, restingHr: 52}, "2026-12-03": {sleepMin: 400}};
  const p = B.planImport(r, body);
  assert.deepEqual(p, {add: ["2026-12-03"], change: ["2026-12-02"], same: 1});
  B.applyImport(r, body);
  assert.deepEqual(body["2026-12-02"], {weight: 60.2, restingHr: 52, muscleKg: 46.4});
  assert.deepEqual(body["2026-12-03"], {sleepMin: 400, bodyFat: 18.1});
});

/* ---------- Excel ---------- */
test("Excel：共有文字列と数値のセルを読む", () => {
  const enc = s => new TextEncoder().encode(s);
  const files = {
    "xl/sharedStrings.xml": enc('<sst><si><t>日時</t></si><si><t>体重</t></si><si><r><t>体脂肪</t></r><r><t>率</t></r></si></sst>'),
    "xl/worksheets/sheet1.xml": enc('<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c></row>' +
      '<row r="2"><c r="A2"><v>46357.3</v></c><c r="C2"><v>18.4</v></c></row></sheetData></worksheet>'),
  };
  const rows = B.xlsxRows(files);
  assert.deepEqual(rows, [["日時", "体重", "体脂肪率"], ["46357.3", "", "18.4"]]);
  const r = B.readRows(rows);
  assert.deepEqual(r.days["2026-12-01"], {bodyFat: 18.4});
});

/* ---------- 推移 ---------- */
const body = {};
for(let i = 0; i < 35; i++){ const d = new Date(Date.UTC(2026, 10, 1 + i)); const k = d.toISOString().slice(0, 10); body[k] = {weight: 62 - i*0.05}; }
test("推移：7日間の平均は、その日までの7日に測った値の平均", () => {
  const s = B.series({"2026-12-01": {weight: 60}, "2026-12-03": {weight: 62}, "2026-12-10": {weight: 64}}, "weight");
  const r = B.rolling(s, 7);
  assert.deepEqual(r.map(p => p.y), [60, 61, 64]);   // 12/10 の7日（12/4〜12/10）は12/10だけ
});
test("推移：4週前の7日間の平均と比べる。測定が少ない週は比べない", () => {
  const t = B.trend(body, "weight", "2026-12-05", 4);
  assert.ok(Math.abs(t.diff - (-1.4)) < 1e-9);       // 28日 × 0.05kg
  assert.equal(B.trend({"2026-12-05": {weight: 60}}, "weight", "2026-12-05", 4), null);
});
test("表示：記録がある項目と、1日分の説明", () => {
  assert.deepEqual(B.fieldsWithData({"a": {weight: 60, restingHr: 50}, "b": {bmr: 1400}}).map(f => f.key), ["weight", "bmr"]);
  assert.deepEqual(B.bits({weight: 60, bodyFat: 18.25, bmr: 1480, restingHr: 50}), ["体重 60.0kg", "体脂肪率 18.3%", "基礎代謝 1480kcal"]);
});
test("表示：単位のない項目（内臓脂肪レベル・BMI）は余分な .0 を付けない", () => {
  assert.equal(B.fmtVal("visceralFat", 6), "6");
  assert.equal(B.fmtVal("bmi", 20.94), "20.9");
  assert.equal(B.fmtVal("weight", 60), "60.0kg");
});
