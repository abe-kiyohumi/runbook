/* スクショ読み取り（ocr.js）と採点（tools/ocr-eval/score.js）の単体テスト。
   実行：node --test tests/
   ここで使う文字はすべて架空の数値で作った合成テキスト。実際のスクショや記録は入れない。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const ocr = require("../ocr.js");
const score = require("../tools/ocr-eval/score.js");

// Mi Fitness のラン詳細画面を読み取ったときの形を、架空の値で再現したもの
// 5.02km・33分30秒・平均6'40"/km・心拍152/171・ゾーン合計33分30秒・ストライド95cm×ケイデンス158
const SYN = `屋外ランニング
2026/10/31 23:22
5.02 km
0:33:30 312
運動時間 消費カロリー(kcal)
6'40" 152 5320
平均ペース 平均心拍数 歩数
心拍数
152 171
平均心拍数 最大心拍数
ウォームアップ 00:02:10
インテンシブ 00:05:00
有酸素 00:20:00
無酸素 00:05:00
最大酸素摂取量 00:01:20
ペース
6'40" 6'10"
平均ペース 最速ペース
km毎のペース
1 6'45"
2 6'38"
3 6'41"
4 6'36"
5 6'40"
6 6'40"
ケイデンス
158 172
平均ケイデンス 最大ケイデンス
ストライド
95 110
平均ストライド(cm) 最大ストライド(cm)
トレーニング効果
3.6
有酸素
45 ml/kg/min 120
最大酸素摂取量 トレーニング負荷
27 時間 +28
回復時間 活力スコア
`;
const EXPECTED = {
  startAt: "2026-10-31 23:22", distanceKm: 5.02, durationSec: 2010, calories: 312, paceSec: 400,
  avgHr: 152, maxHr: 171, steps: 5320,
  hrZones: {warmup: 130, intensive: 300, aerobic: 1200, anaerobic: 300, vo2max: 80},
  splits: [405, 398, 401, 396, 400, 400],
  cadence: 158, maxCadence: 172, strideCm: 95, trainingEffect: 3.6, vo2max: 45, trainingLoad: 120,
  recoveryHours: 27, vitality: 28
};
// SYN の一部を書き換える（書き換え元が見つからなければテストの書き間違いなので止める）
const variant = (from, to) => { assert.ok(SYN.includes(from), `合成テキストに「${from}」がない`); return SYN.replace(from, to); };
const parse = t => ocr.parseMiFitness(t);

/* ---------- 解析（parseMiFitness） ---------- */
test("きれいに読めた画面は、すべての項目を取り出せる", () => {
  assert.deepEqual(parse(SYN), EXPECTED);
});
test("距離：小数点が抜けて「502km」と読まれても 5.02km になる", () => {
  assert.equal(parse(variant("5.02 km", "502km")).distanceKm, 5.02);
});
test("距離：小数点がカンマに化けても読める", () => {
  assert.equal(parse(variant("5.02 km", "5,02 km")).distanceKm, 5.02);
});
test("時間：区切りがピリオドに化けても読める", () => {
  assert.equal(parse(variant("0:33:30 312", "0.33.30 312")).durationSec, 2010);
});
test("ペース：記号が消えて「6 40」になっても、時間÷距離で補う", () => {
  const r = parse(variant(`6'40" 152 5320`, "6 40 152 5320"));
  assert.equal(r.paceSec, 400);
  assert.equal(r.avgHr, 152); // 心拍の欄から取れる
});
test("km毎のペース：番号とつながった「16'45」でも1本目として読む", () => {
  assert.deepEqual(parse(variant(`1 6'45"`, `16'45"`)).splits, EXPECTED.splits);
});
test("km毎のペース：距離から見て多すぎる本数は捨てる", () => {
  const t = variant(`6 6'40"`, `6 6'40"\n7 6'40"\n8 6'40"`);
  assert.equal(parse(t).splits, undefined);
});
test("心拍ゾーン：5つの時間を順番どおりに読む", () => {
  assert.deepEqual(parse(SYN).hrZones, EXPECTED.hrZones);
});
test("日付行：開始日時は運動時間と取り違えない", () => {
  const r = parse(SYN);
  assert.equal(r.startAt, "2026-10-31 23:22");
  assert.equal(r.durationSec, 2010);
});

/* 既知の弱点（今は直っていない。直したら todo を外す） */
test("距離：小数点が空白に化けた「5 02」を 5.02km と読む", {todo: "今は時間÷ペースで補って 5.03km になる（PR2以降で対応）"}, () => {
  assert.equal(parse(variant("5.02 km", "5 02 km")).distanceKm, 5.02);
});
test("ペース：記号が「1」に化けた「6140」の行でも歩数を読む", {todo: "今はペースの行と判定できず、同じ行の歩数が取れない"}, () => {
  assert.equal(parse(variant(`6'40" 152 5320`, "6140 152 5320")).steps, 5320);
});
test("日付行：開始時刻に秒が付いていても運動時間と取り違えない", {todo: "今は「23:22:05」を運動時間として読んでしまう（整合性チェックで要確認にはなる）"}, () => {
  assert.equal(parse(variant("2026/10/31 23:22", "2026/10/31 23:22:05")).durationSec, 2010);
});

/* ---------- km毎のバー（barPace） ---------- */
test("バーの文字：記号の誤読を補正して秒にする", () => {
  assert.equal(ocr.barPace(`5'28"`), 328);
  assert.equal(ocr.barPace("5:28"), 328);
  assert.equal(ocr.barPace("5128"), 328);  // 「'」が「1」に化けた
  assert.equal(ocr.barPace("5728"), 328);  // 「'」が「7」に化けた
  assert.equal(ocr.barPace("528"), 328);   // 「'」が消えた
  assert.equal(ocr.barPace("abc"), null);
  assert.equal(ocr.barPace("1'05"), null); // 2分未満はペースとして扱わない
});

/* ---------- 複数画像のまとめ（mergeOcr / parseRawText） ---------- */
test("複数画像：多く読めた画像を基準に、足りない項目を他の画像で埋める", () => {
  const m = ocr.mergeOcr([{distanceKm: 5.02, durationSec: 2010}, {distanceKm: 5.2, durationSec: 2010, paceSec: 400, avgHr: 152}]);
  assert.equal(m.distanceKm, 5.2); // 項目数の多い画像が優先される（今の仕様。PR3で採点方式に変える予定）
  assert.equal(m.avgHr, 152);
});
test("複数画像：km毎のペースは、距離から見てありえる範囲でいちばん本数の多いもの", () => {
  const m = ocr.mergeOcr([{distanceKm: 3.0, splits: [400, 401]}, {_barSplits: [400, 401, 402]}, {_barSplits: [1, 2, 3, 4, 5, 6, 7]}]);
  assert.deepEqual(m.splits, [400, 401, 402]);
});
test("読み取った文字（アプリでコピーしたもの）から、読み取り直後と同じ結果を作れる", () => {
  const raw = `=== 画像1 ===\n${SYN}\n=== 画像2 ===\nkm毎のペース\n\n--- km毎のバー ---\n6'45"\n6'38"\n6'41"\n6'36"\n6'40"\n6'40"\n`;
  const r = ocr.parseRawText(raw);
  assert.equal(r.distanceKm, 5.02);
  assert.deepEqual(r.splits, EXPECTED.splits.slice(0, 5)); // 6本目は最後の0.02kmの区間なので入れない
});
test("区切りのない文字は1枚分として読む", () => {
  assert.equal(ocr.parseRawText(SYN).durationSec, 2010);
});

/* ---------- 整合性チェック（checkRun） ---------- */
const flagged = r => Object.keys(ocr.checkRun(r).fields).sort();
test("チェック：正しく読めた値には何も出さない", () => {
  assert.deepEqual(ocr.checkRun(EXPECTED).issues, []);
});
test("チェック：値が足りないときは、できるチェックだけ行い、エラーにしない", () => {
  assert.deepEqual(ocr.checkRun({}).issues, []);
  assert.deepEqual(ocr.checkRun({distanceKm: 5, splits: []}).issues, []);
  assert.deepEqual(ocr.checkRun(null).issues, []);
});
test("チェック：距離の小数点ずれ（50.2km）はペースと合わず要確認になる", () => {
  const f = flagged({...EXPECTED, distanceKm: 50.2});
  assert.ok(f.includes("distanceKm") && f.includes("paceSec") && f.includes("durationSec"));
});
test("チェック：ペースの差が3秒/km以内なら出さず、超えたら出す", () => {
  assert.deepEqual(flagged({distanceKm: 5, durationSec: 2010, paceSec: 400}), []);        // 計算値 402 との差 2秒
  assert.deepEqual(flagged({distanceKm: 5, durationSec: 2020, paceSec: 400}), ["distanceKm","durationSec","paceSec"]); // 差 4秒
});
test("チェック：心拍ゾーンの合計が運動時間と合わないと要確認", () => {
  assert.deepEqual(flagged({...EXPECTED, hrZones: {...EXPECTED.hrZones, aerobic: 1560}}), ["durationSec","hrZones"]);
  assert.deepEqual(flagged({...EXPECTED, hrZones: {...EXPECTED.hrZones, aerobic: 1220}}), []); // 20秒の差は許す
});
test("チェック：平均心拍が最大心拍より大きいと要確認", () => {
  assert.deepEqual(flagged({...EXPECTED, avgHr: 175}), ["avgHr","maxHr"]);
});
test("チェック：平均ケイデンスが最大より大きいと要確認", () => {
  assert.deepEqual(flagged({...EXPECTED, cadence: 185}).filter(f=>f!=="steps" && f!=="strideCm"), ["cadence","maxCadence"]);
});
test("チェック：ストライド×ケイデンスが速さと大きく合わないと要確認", () => {
  assert.deepEqual(flagged({...EXPECTED, strideCm: 49}), ["cadence","strideCm"]);  // 速さの約5割
  assert.deepEqual(flagged({...EXPECTED, strideCm: 195}), ["cadence","strideCm"]); // 速さの約2倍（桁の読み違いなど）
});
test("チェック：Mi Fitness のストライドは速さの7割台になるので、その範囲では要確認にしない", () => {
  // 架空の例：5.00km・25分（3.33m/秒）、ケイデンス175、ストライド85cm → 2.48m/秒（約74%）
  assert.deepEqual(flagged({distanceKm: 5, durationSec: 1500, paceSec: 300, cadence: 175, strideCm: 85}), []);
});
test("チェック：歩数がケイデンス×時間と合わないと要確認", () => {
  assert.deepEqual(flagged({...EXPECTED, steps: 3320}), ["cadence","steps"]);
});
test("チェック：km毎のペースが多すぎる・少なすぎると要確認", () => {
  assert.ok(flagged({...EXPECTED, splits: [400,400,400,400,400,400,400,400]}).includes("splits"));
  assert.deepEqual(flagged({...EXPECTED, splits: [405, 398]}), ["splits"]);
});
test("チェック：km毎のペースの合計が運動時間と合わないと要確認", () => {
  assert.deepEqual(flagged({...EXPECTED, splits: [405, 398, 401, 396, 500, 400]}), ["durationSec","splits"]); // 1本を100秒誤読
  assert.deepEqual(flagged({...EXPECTED, splits: [405, 398, 401, 396, 400]}), []); // 端数の1本がなくても合計は確認できる
});
test("チェック：メッセージのペースは先に丸めるので 5'60\" にならない", () => {
  const msg = ocr.checkRun({distanceKm: 5, durationSec: 1798, paceSec: 400}).issues[0].msg; // 1798÷5 = 359.6秒
  assert.ok(msg.includes(`6'00"`), msg);
  assert.ok(!msg.includes(`'60"`), msg);
});
test("読み取り：失敗したとき、前回の読み取った文字を残さない", async () => {
  ocr.lastText = "前回の文字"; ocr.lastResults = [{}];
  const saved = globalThis.Tesseract;
  globalThis.Tesseract = {createWorker: async () => { throw new Error("通信なし"); }};
  try{ await assert.rejects(ocr.ocrScreenshots([{}])); }
  finally{ if(saved===undefined) delete globalThis.Tesseract; else globalThis.Tesseract = saved; }
  assert.equal(ocr.lastText, "");
  assert.deepEqual(ocr.lastResults, []);
});
test("チェック：開始時刻を運動時間と取り違えたときは要確認になる", () => {
  const r = parse(variant("2026/10/31 23:22", "2026/10/31 23:22:05"));
  assert.ok(flagged(r).includes("durationSec"));
});

/* ---------- 採点（score.js） ---------- */
test("採点：一致・誤読・未取得と、要確認の表示を数える", () => {
  const truth = {distanceKm: 5.02, durationSec: "0:33:30", paceSec: `6'40"`, avgHr: 152, maxHr: 171, splits: [`6'45"`, "6:38"]};
  const pred = {distanceKm: 50.2, durationSec: 2010, paceSec: 400, avgHr: 152, splits: [405, 399]};
  const res = score.scoreCase(pred, truth, ocr.checkRun(pred));
  assert.equal(res.distanceKm.status, "wrong");
  assert.equal(res.distanceKm.flagged, true);
  assert.equal(res.durationSec.status, "ok");
  assert.equal(res.paceSec.status, "ok");
  assert.equal(res.maxHr.status, "missing");
  assert.equal(res.splits.status, "wrong");
  assert.equal(res.splits.itemsOk, 1);
  assert.equal(res.calories, undefined); // 正解に書いていない項目は採点しない
});
test("採点：時間は秒でも「33:30」「6'40\"」の書き方でもよい", () => {
  assert.equal(score.toSec("33:30"), 2010);
  assert.equal(score.toSec("0:33:30"), 2010);
  assert.equal(score.toSec(`6'40"`), 400);
  assert.equal(score.toSec(400), 400);
  assert.equal(score.toSec(""), null);
});
test("採点：表には件数と割合だけが入り、値そのものは入らない", () => {
  const truth = {distanceKm: 7.31, durationSec: 2777, avgHr: 163};
  const c1 = score.scoreCase({distanceKm: 7.31, durationSec: 2777, avgHr: 163}, truth);
  const c2 = score.scoreCase({distanceKm: 73.1, durationSec: 2777}, truth, {fields: {distanceKm: ["x"]}});
  const s = score.summarize([c1, c2], [1200, 1800]);
  assert.equal(s.coreN, 6);
  assert.equal(s.coreOk, 4);
  assert.equal(s.wrongFlagged, 1);
  const md = score.toMarkdown(s, "テスト");
  for(const v of ["7.31", "73.1", "2777", "163"]) assert.ok(!md.includes(v), `表に値 ${v} が入っている`);
  assert.match(md, /66\.7%/);
  assert.match(md, /全体の一致率：66\.7%（4\/6）/);
});

/* ---------- アプリの記録を正解として使う（score.js） ---------- */
test("記録から正解を作る：値のある採点項目だけを取り出す", () => {
  const r = {date: "2026-10-31", startAt: "2026-10-31 23:22", distanceKm: 5.02, durationSec: 2010, paceSec: 400, avgHr: 152, maxHr: null,
             splits: [], hrZones: {warmup: 130, intensive: 300, aerobic: 1200, anaerobic: 300}, rpe: 4, memo: "x", type: "easy"};
  const t = score.truthFromRun(r);
  assert.deepEqual(Object.keys(t).sort(), ["avgHr", "distanceKm", "durationSec", "paceSec", "startAt"]); // 空の項目・体感・メモは入れない。ゾーンは5つ揃わないと入れない
  assert.deepEqual(score.truthFromRun(null), {});
});
test("記録を探す：読み取った開始日時と同じか、10分以内でいちばん近い記録", () => {
  const runs = {a: {startAt: "2026-10-31 23:22"}, b: {startAt: "2026-10-31 23:40"}, c: {startAt: "2026-11-01 23:22"}, d: {date: "2026-10-31"}};
  assert.equal(score.findRun(runs, "2026-10-31 23:22")[0], "a");
  assert.equal(score.findRun(runs, "2026-10-31 23:30")[0], "a");   // 8分差
  assert.equal(score.findRun(runs, "2026-10-31 23:36")[0], "b");   // 4分差のほうが近い
  assert.equal(score.findRun(runs, "2026-10-31 22:00"), null);     // 10分より離れている
  assert.equal(score.findRun(runs, null), null);                    // 開始日時が読めなかった
});
test("記録を正解にした採点：確認画面の文字（33:30 など）でも採点できる", () => {
  const truth = {distanceKm: 5.02, durationSec: "33:30", paceSec: "6:40", splits: "6:45 6:38", hrZones: {warmup: "2:10", intensive: "5:00", aerobic: "20:00", anaerobic: "5:00", vo2max: "1:20"}};
  const res = score.scoreCase(EXPECTED, truth);
  assert.equal(res.durationSec.status, "ok");
  assert.equal(res.paceSec.status, "ok");
  assert.equal(res.hrZones.status, "ok");
  assert.equal(res.splits.status, "wrong"); // 正解は2本だけ書いた
  assert.equal(res.splits.itemsOk, 2);
});

/* ---------- km毎ペースを小計で補う（値はすべて架空） ---------- */
test("小計：「5 km | 時間: 00:29:40」を読む（区切りや「時間」の読み違いも）", () => {
  assert.deepEqual(ocr.subtotalsOf("5 km | 時 間 : 00:29:40\n10 km | 時 間 : 00:59:05"), {5: 1780, 10: 3545});
  assert.deepEqual(ocr.subtotalsOf("5 km l 時 画 : 00:29:40"), {5: 1780});
  assert.deepEqual(ocr.subtotalsOf("ワークアウト時間 00:38:10"), {});
});
test("小計で補う：1〜5本目で読めなかったのが1本だけなら、小計から計算して埋める", () => {
  const sp = [365, 358, null, 355, 350, 349, 344];
  assert.deepEqual(ocr.repairSplits(sp, {5: 1780}), [365, 358, 352, 355, 350, 349, 344]);
  assert.deepEqual(sp[2], null); // 元の配列は変えない
});
test("小計で補う：同じ区間で2本読めなかったときは埋めない（どちらがいくつか決められない）", () => {
  assert.deepEqual(ocr.repairSplits([365, null, null, 355, 350], {5: 1780}), [365, null, null, 355, 350]);
});
test("小計で補う：6〜10本目は、10kmまでの小計から5kmまでの小計を引いて使う", () => {
  const sp = [365, 358, 352, 355, 350, 349, 344, null, 351, 356];
  const r = ocr.repairSplits(sp, {5: 1780, 10: 1780 + 349 + 344 + 346 + 351 + 356});
  assert.equal(r[7], 346);
});
test("小計で補う：計算した値がペースとしてありえなければ埋めない", () => {
  assert.deepEqual(ocr.repairSplits([365, null, 352, 355, 350], {5: 3000}), [365, null, 352, 355, 350]);
});
test("読み取った文字から：読めなかったバーも位置を保ち、小計で埋める（先頭のバー以外の帯は除く）", () => {
  const raw = `=== 画像1 ===\n${SYN}\n5 km | 時間: 00:33:20\n--- km毎のバー ---\nnTonRn\n6'45"\n6'38"\n5"x"\n6'36"\n6'40"\n6'40"\n`;
  const r = ocr.parseRawText(raw);
  assert.deepEqual(r.splits, [405, 398, 401, 396, 400]); // 3本目（401）を小計 2000秒 から計算。6本目は端数の区間なので除く
});

/* ---------- 端数の区間・バーの読み違い（値はすべて架空） ---------- */
test("最後の1km未満の区間のバーは、km毎のペースに入れない", () => {
  assert.deepEqual(ocr.trimPartial([340, 316, 315, 329, 318, 304], 5.04), [340, 316, 315, 329, 318]);
  assert.deepEqual(ocr.trimPartial([340, 316, 315, 329, 318, 304], 5.97), [340, 316, 315, 329, 318, 304]); // 0.05km未満の不足は1kmとみなす
  assert.deepEqual(ocr.trimPartial([340, 316, 315], 5.04), [340, 316, 315]); // 足りないときはそのまま
  assert.deepEqual(ocr.mergeOcr([{distanceKm: 5.04, _barSplits: [340, 316, 315, 329, 318, 304]}]).splits, [340, 316, 315, 329, 318]);
});
test("バー：「7」が「/」に化けても読む", () => {
  assert.equal(ocr.barPace(`5.0/"`), 307);
  assert.equal(ocr.barPace(`6'1/"`), 377);
});
test("バー：秒の十の位の「6」は「5」の読み違いとみる（5'65\" → 5'55\"）", () => {
  assert.equal(ocr.barPace(`5'65"`), 355);
  assert.equal(ocr.barPace(`5'44"`), 344);
});
