/* 位置で読む解析（parseLayout）の単体テスト。実行：node --test
   Mi Fitness の画面と同じ並び方で、架空の値の「語と位置」を作って確かめる。実際の画像や記録は使わない。
   横幅 W=1170（iPhone の画面幅）。値の行の下に見出しの行がある、という画面の作りを再現している。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const ocr = require("../ocr.js");

const W = 1170;
// 1行分の語を作る。cells: [[x, "文字"], ...]、h は文字の高さ
const row = (y, cells, h = 30) => cells.map(([x, t]) => ({t, x0: x, x1: x + Math.max(h * 0.6, t.length * h * 0.55), y0: y, y1: y + h}));
// OCR は日本語を1〜2文字ごとに区切って読むことがあるので、それも再現する（例：「平均 心拍 数」）
const split = (x, t, h = 30) => { const out = []; let cx = x; for(const part of t.split(" ")){ out.push([cx, part]); cx += part.length * h * 0.55 + 8; } return out; };
const shuffle = ws => ws.map((w, i) => [((i * 7919) % 101), w]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

// 縦長画像（有酸素・無酸素の両方、活力スコアあり、10km超）を再現。値はすべて架空
function screenA({teValues = true} = {}){
  return [
    ...row(400, [[60, "Mi"], [110, "Fitness"], [260, "|"], [290, "屋外"], [380, "ラン"], [450, "ニン"], [520, "グ"]], 28),
    ...row(470, [[50, "1"], [110, "2"], [170, "34"], [760, "6812345678"]], 90),
    ...row(560, [[60, "e"], [80, "km"], [760, "2026/10/14"], [960, "21:37"]], 28),
    ...row(700, [[60, "01:05:12"], [420, "402"], [530, "kcal"], [800, "455"], [910, "kcal"]], 48),
    ...row(770, [...split(60, "ワー クア ウト 時 間"), ...split(420, "活動 kcal"), ...split(800, "合計 kcal")], 28),
    ...row(860, [[60, "5'17\""], [420, "158"], [530, "BPM"], [800, "11020"]], 48),
    ...row(930, [...split(60, "ペー ス"), ...split(420, "平均 心拍 数"), ...split(800, "歩数")], 28),
    ...row(1150, [[150, "158"], [740, "179"]], 48),
    ...row(1220, [...split(110, "平均 心拍 数"), ...split(690, "最大 心拍 数")], 26),
    ...row(1700, [...split(90, "ウォ ー ム アッ プ"), [880, "00:00:03"]], 28),
    ...row(1760, [...split(90, "イン テン シブ"), [880, "00:00:09"]], 28),
    ...row(1820, [...split(90, "有 酸 素"), [880, "00:19:40"]], 28),
    ...row(1880, [...split(90, "無 酸 素"), [880, "00:31:10"]], 28),
    ...row(1940, [...split(90, "最大 酸素 摂取 量"), [880, "00:14:20"]], 28),
    ...row(2200, [[150, "5'17\""], [740, "5'01\""]], 48),
    ...row(2270, [...split(140, "ペー ス"), ...split(700, "最高 ペー ス")], 26),
    ...row(2500, [[60, "00:00:00"], [400, "00:21:44"], [700, "00:43:28"], [980, "01:05:12"]], 22), // グラフの目盛り
    ...row(3600, [[150, "172"], [740, "185"]], 48),
    ...row(3670, [...split(100, "平均 ケイ デン ス"), ...split(680, "最大 ケイ デン ス")], 26),
    ...row(4200, [[150, "82"], [740, "97"]], 48),
    ...row(4270, [...split(100, "平均 スト ライ ド"), ...split(680, "最大 スト ライ ド")], 26),
    ...row(4500, [...split(60, "トレ ー ニ ング 効果")], 30),
    ...(teValues ? row(4700, [[250, "4.2"], [790, "2.4"]], 56) : []),
    ...row(4790, [...split(230, "大幅 な 向上"), [800, "維持"]], 22),
    ...row(4950, [...split(240, "有 酸 素"), ...split(790, "無 酸 素")], 26),
    ...row(5150, [[60, "53"], [140, "ml/kg/min"], [640, "141"]], 44),
    ...row(5220, [...split(60, "最大 酸素 摂取 量"), [330, "良好"], ...split(640, "トレ ー ニ ング 負荷"), [900, "高"]], 24),
    ...row(5330, [[60, "41"], [140, "時間"], [640, "+15"]], 44),
    ...row(5400, [...split(60, "回 復"), ...split(640, "活 力 スコ ア")], 24),
  ];
}

test("位置で読む：縦長画像のおもな項目を、見出しの真上の値から読む", () => {
  const r = ocr.parseLayout(screenA(), W);
  assert.equal(r.distanceKm, 12.34);              // 「1 2 34」＋番号
  assert.equal(r.startAt, "2026-10-14 21:37");
  assert.equal(r.durationSec, 3600 + 5*60 + 12);
  assert.equal(r.calories, 402);
  assert.equal(r.caloriesTotal, 455);
  assert.equal(r.paceSec, 5*60 + 17);
  assert.equal(r.bestPaceSec, 5*60 + 1);
  assert.equal(r.avgHr, 158);
  assert.equal(r.maxHr, 179);
  assert.equal(r.steps, 11020);
  assert.equal(r.cadence, 172);
  assert.equal(r.maxCadence, 185);
  assert.equal(r.strideCm, 82);
  assert.equal(r.maxStrideCm, 97);
  assert.deepEqual(r.hrZones, {warmup: 3, intensive: 9, aerobic: 19*60 + 40, anaerobic: 31*60 + 10, vo2max: 14*60 + 20});
  assert.equal(r.vo2max, 53);
  assert.equal(r.vo2maxLevel, "良好");
  assert.equal(r.trainingLoad, 141);
  assert.equal(r.trainingLoadLevel, "高");
  assert.equal(r.recoveryHours, 41);
  assert.equal(r.vitality, 15);
  assert.equal(r.trainingEffect, 4.2);
  assert.equal(r.trainingEffectStatus, "大幅な向上");
  assert.equal(r.trainingEffectAnaerobic, 2.4);
  assert.equal(r.trainingEffectAnaerobicStatus, "維持");
});
test("位置で読む：読み取られる順番がばらばらでも同じ結果になる", () => {
  const a = ocr.parseLayout(screenA(), W), b = ocr.parseLayout(shuffle(screenA()), W);
  delete a._te; delete b._te;
  assert.deepEqual(b, a);
});
test("位置で読む：メーターの数値が読めなかったときは、読み直す場所（見出しの位置）を返す", () => {
  const r = ocr.parseLayout(screenA({teValues: false}), W);
  assert.equal(r.trainingEffect, undefined);
  const keys = r._te.map(t => t.key).sort();
  assert.deepEqual(keys, ["aerobic", "anaerobic"]);
  assert.ok(r._te.every(t => t.box && t.box.y0 > 4900));
  assert.equal(r.trainingEffectStatus, "大幅な向上");     // 言葉は読めている
});
test("位置で読む：心拍ゾーンの「有酸素」を、トレーニング効果の見出しと取り違えない", () => {
  const r = ocr.parseLayout(screenA({teValues: false}), W);
  assert.ok(r._te.every(t => t.box.y0 > 4000));
});

test("位置で読む：ペースが時間と同じ行にある型（トレーニング効果なし）", () => {
  const ws = [
    ...row(470, [[50, "4"], [110, "27"], [760, "6812345678"]], 90),
    ...row(560, [[60, "e"], [80, "km"], [760, "2026/10/20"], [960, "053"]], 28),   // 時刻の「:」が消えている
    ...row(700, [[60, "00:26:41"], [420, "215"], [530, "es"], [800, "6'15\""]], 48),
    ...row(770, [...split(60, "ワー クア ウト 時 間"), ...split(420, "活動 kcal"), ...split(800, "ペー ス")], 28),
    ...row(860, [[60, "151"], [180, "BpM"], [420, "4410"]], 48),
    ...row(930, [...split(60, "平均 心拍 数"), ...split(420, "歩数")], 28),
    ...row(2000, [[150, "79"], [740, "118"]], 48),
    ...row(2070, [...split(100, "平均 スト ライ ド"), ...split(680, "最大 スト ライ ド")], 26),
  ];
  const r = ocr.parseLayout(shuffle(ws), W);
  assert.equal(r.distanceKm, 4.27);
  assert.equal(r.startAt, "2026-10-20 00:53");    // 「053」は 0:53 と読む
  assert.equal(r.durationSec, 26*60 + 41);
  assert.equal(r.paceSec, 6*60 + 15);
  assert.equal(r.calories, 215);
  assert.equal(r.avgHr, 151);
  assert.equal(r.steps, 4410);
  assert.equal(r.strideCm, 79);
  assert.equal(r.trainingEffect, undefined);
});
test("位置で読む：上のカードに最大心拍・ケイデンス・ストライドがまとまっている型", () => {
  const ws = [
    ...row(470, [[50, "6.18"]], 90),                                                 // 番号が読めていない
    ...row(700, [[60, "00:31:02"], [420, "168"], [530, "kcal"], [800, "199"], [910, "kcal"]], 48),
    ...row(770, [...split(60, "ワー クア ウト 時 間"), ...split(420, "活動 kcal"), ...split(800, "合計 kcal")], 28),
    ...row(860, [[60, "5'01\""], [420, "149"], [530, "BPM"], [800, "4890"]], 48),
    ...row(930, [...split(60, "ペー ス"), ...split(420, "平均 心拍 数"), ...split(800, "歩数")], 28),
    ...row(1020, [[60, "175"], [160, "BPM"], [420, "181"], [800, "91"], [870, "cm"]], 48),
    ...row(1090, [...split(60, "最大 心拍 数"), ...split(420, "平均 ケイ デン ス"), ...split(800, "平均 スト ライ ド")], 28),
    ...row(1400, [[520, "3.1"]], 56),
    ...row(1490, [[530, "維持"]], 22),
    ...row(1650, [...split(510, "有 酸 素")], 26),
    ...row(1850, [[60, "52"], [140, "mi/kg/min"], [640, "47"]], 44),
    ...row(1920, [...split(60, "最大 酸素 摂取 量"), [330, "良好"], ...split(640, "トレ ー ニ ング 負荷"), [900, "適度"]], 24),
    ...row(2030, [[60, "21"], [140, "時間"], [640, "+6"]], 44),
  ];
  const r = ocr.parseLayout(shuffle(ws), W);
  assert.equal(r.distanceKm, 6.18);
  assert.equal(r.maxHr, 175);
  assert.equal(r.cadence, 181);
  assert.equal(r.strideCm, 91);
  assert.equal(r.steps, 4890);
  assert.equal(r.trainingEffect, 3.1);
  assert.equal(r.trainingEffectStatus, "維持");
  assert.equal(r.trainingEffectAnaerobic, undefined); // 有酸素だけの回
  assert.equal(r.vo2max, 52);
  assert.equal(r.vo2maxLevel, "良好");
  assert.equal(r.trainingLoad, 47);
  assert.equal(r.trainingLoadLevel, "適度");
  assert.equal(r.recoveryHours, 21);
  assert.equal(r.vitality, 6);
});
test("位置で読む：活力スコアがない回は空のまま", () => {
  const ws = [
    ...row(5150, [[60, "52"], [140, "ml/kg/min"], [640, "126"]], 44),
    ...row(5220, [...split(60, "最大 酸素 摂取 量"), [330, "良好"], ...split(640, "トレ ー ニ ング 負荷"), [900, "高"]], 24),
    ...row(5330, [[60, "39"], [140, "時間"]], 44),
    ...row(5400, [...split(60, "回 復")], 24),
  ];
  const r = ocr.parseLayout(ws, W);
  assert.equal(r.recoveryHours, 39);
  assert.equal(r.vitality, undefined);
  assert.equal(r.trainingLoad, 126);
});
test("メーターの読み直し：数値と言葉を取り出す", () => {
  assert.deepEqual(ocr.parseGauge("4.4\n大幅 な 向上"), {val: 4.4, status: "大幅な向上"});
  assert.deepEqual(ocr.parseGauge("0,3 僅少"), {val: 0.3, status: "僅少"});
  assert.deepEqual(ocr.parseGauge("@ 1.9\n回 復 ~"), {val: 1.9, status: "回復"});
  assert.deepEqual(ocr.parseGauge("---"), {val: null, status: null});
});
test("位置で読む：語が何もなければ空", () => {
  assert.deepEqual(ocr.parseLayout([], W), {});
});
test("位置で読む：単位や「時間」の読み違い（mgmin、時画）があっても読む", () => {
  const ws = [
    ...row(5100, [[72, "54"], [147, "mgmin"], [642, "88"]], 44),
    ...row(5165, [...split(72, "最大 酸素 摂取 量"), [307, "良好"], ...split(650, "トレ ー ニ ング 負荷"), [898, "高"]], 26),
    ...row(5270, [[72, "31"], [146, "時"], [180, "画"], [642, "+9"]], 50),
    ...row(5335, [[79, "可"], [111, "復"], [642, "活"], [701, "カ"], [723, "スコ"], [764, "ア"]], 40),
  ];
  const r = ocr.parseLayout(ws, W);
  assert.equal(r.vo2max, 54);
  assert.equal(r.trainingLoad, 88);
  assert.equal(r.recoveryHours, 31);
  assert.equal(r.vitality, 9);
});
test("位置で読む：心拍ゾーンの見出しが読めなくても、右端にそろった時間が5行あれば読む", () => {
  const ws = [
    ...row(1940, [[975, "00:00:12"]], 23), ...row(2000, [[975, "00:03:40"]], 23),
    ...row(2060, [[212, "有"], [245, "酸"], [279, "素"], [975, "00:14:05"]], 28),
    ...row(2124, [[975, "00:18:33"]], 23), ...row(2186, [[975, "00:01:40"]], 23),
    ...row(3607, [[166, "5"], [189, "km"], [237, "|"], [260, "時"], [285, "間"], [306, ":"], [320, "00:29:40"]], 30), // km毎の小計は使わない
  ];
  const r = ocr.parseLayout(shuffle(ws), W);
  assert.deepEqual(r.hrZones, {warmup: 12, intensive: 220, aerobic: 845, anaerobic: 1113, vo2max: 100});
});
test("位置で読む：km毎の小計「5 km | 時間: …」を回復時間と取り違えない", () => {
  const ws = row(3607, [[166, "5"], [189, "km"], [237, "|"], [260, "時"], [285, "間"], [306, ":"], [320, "00:29:40"]], 30);
  assert.equal(ocr.parseLayout(ws, W).recoveryHours, undefined);
});

test("開始日時：時刻が数字でなければ、日付だけ読む（値は架空）", () => {
  const ws = [
    ...row(470, [[50, "4"], [110, "27"], [760, "6812345678"]], 90),
    ...row(560, [[60, "e"], [80, "km"], [760, "2026/10/20"], [960, "a:b"]], 28),
  ];
  const r = ocr.parseLayout(ws, W);
  assert.equal(r.startAt, undefined);
  assert.equal(r.startDate, "2026-10-20");
});
