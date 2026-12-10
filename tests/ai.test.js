/* AIの回答の読み取り（ai.js）の単体テスト。実行：node --test
   値はすべて架空。実際の回答や記録は使わない。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const ai = require("../ai.js");

const ANSWER = `振り返りです。ペースが安定してきました。

\`\`\`
成長メモ
期間 2026-09-01〜2026-10-31
同じペースでの心拍 | 160 → 152 bpm | 良くなった
同じ心拍でのペース | 6:10 → 5:55 /km | 良くなった
週間距離 | 15 → 15 km | 変わらない
最長距離 | 12km → 10km | 悪くなった
最大酸素摂取量 | 48 → ? | 判断できない
総合 | 4/5 | 順調
目標 | 10kmを6:00/kmで
目標 | 週4回を続ける
\`\`\`

予定変更
2026-11-02 イージー 5km`;

test("成長メモ：期間・項目・総合・目標を読む", () => {
  const g = ai.parseGrowthBlock(ANSWER);
  assert.deepEqual(g.period, {from: "2026-09-01", to: "2026-10-31"});
  assert.equal(g.items.length, 5);
  assert.deepEqual(g.score, {value: 4, max: 5, note: "順調"});
  assert.deepEqual(g.goals, ["10kmを6:00/kmで", "週4回を続ける"]);
});
test("成長メモ：前→今の値と単位、ペースは秒にする", () => {
  const g = ai.parseGrowthBlock(ANSWER);
  const [hr, pace, , longest] = g.items;
  assert.equal(hr.before, "160"); assert.equal(hr.after, "152"); assert.equal(hr.unit, "bpm");
  assert.equal(hr.beforeVal, 160); assert.equal(hr.afterVal, 152);
  assert.equal(pace.beforeVal, 370); assert.equal(pace.afterVal, 355); assert.equal(pace.pace, true);
  assert.equal(longest.beforeVal, 12); assert.equal(longest.unit, "km");
});
test("成長メモ：評価の言葉を4つに分ける", () => {
  const kinds = ai.parseGrowthBlock(ANSWER).items.map(it => it.kind);
  assert.deepEqual(kinds, ["good", "good", "flat", "bad", "unknown"]);
  assert.equal(ai.verdictKind("改善した"), "good");
  assert.equal(ai.verdictKind("やや低下"), "bad");
  assert.equal(ai.verdictKind("横ばい"), "flat");
});
test("成長メモ：太字・箇条書きの記号・全角の区切りが混ざっても読む", () => {
  const g = ai.parseGrowthBlock("**成長メモ**\n- 同じペースでの心拍｜160 → 152 bpm｜良くなった\n- 総合｜３/5｜まずまず");
  assert.equal(g.items[0].afterVal, 152);
  assert.equal(g.score.value, 3);
});
test("成長メモ：ブロックがなければ null", () => {
  assert.equal(ai.parseGrowthBlock("予定変更\n2026-11-02 イージー 5km"), null);
  assert.equal(ai.parseGrowthBlock("成長メモ\n\n"), null);
});
test("成長メモの表示：前→今の図と、評価を記号と言葉で出す（色だけにしない）", () => {
  const html = ai.growthCardHtml(ai.parseGrowthBlock(ANSWER));
  assert.equal((html.match(/<div class="chg">/g) || []).length, 4); // 値が2つそろった4項目だけ図にする
  assert.match(html, /−15秒/);   // ペース 6:10 → 5:55
  assert.match(html, /−8bpm/);
  assert.match(html, /▲<\/b>良くなった/);
  assert.match(html, /▼<\/b>悪くなった/);
  assert.match(html, /総合 4\/5/);
  assert.match(html, /<li>週4回を続ける<\/li>/);
});
