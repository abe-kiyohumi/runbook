/* Gemini に直接聞く（gemini.js）の単体テスト。実行：node --test
   通信はしない。キーは架空の文字列。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");

// 端末の保存場所の代わり
const mem = {};
globalThis.localStorage = {getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; }};
const G = require("../gemini.js");
const FAKE = "AIzaFAKE_key_for_tests_0000000000";

test("設定：キーとモデルを記録データとは別の場所に保存し、消せる", () => {
  assert.equal(G.status().configured, false);
  assert.match(G.configure("", ""), /入れてください/);
  assert.match(G.configure("あいう", ""), /読み取れません/);
  assert.match(G.configure("short", ""), /読み取れません/);
  G.clear();
  assert.equal(G.configure(FAKE, "gemini-test-flash"), null);
  assert.deepEqual(G.status(), {configured: true, model: "gemini-test-flash", keyTail: "0000"});
  assert.ok(!("runbook.v1" in mem));                     // 記録データ（同期される）には入れない
  assert.equal(G.configure("", "gemini-other"), null);   // キーを空のまま保存しても、前のキーは残る
  assert.equal(G.status().model, "gemini-other");
  G.clear();
  assert.equal(G.status().configured, false);
});
test("送る内容：それまでのやりとりを順に入れる", () => {
  const r = G.buildRequest([{role: "user", text: "相談"}, {role: "model", text: "回答"}, {role: "user", text: "続き"}]);
  assert.deepEqual(r.contents.map(c => [c.role, c.parts[0].text]), [["user", "相談"], ["model", "回答"], ["user", "続き"]]);
});
test("返ってきた内容：回答の文字・途中で切れた・止められた", () => {
  assert.deepEqual(G.parseResponse({candidates: [{content: {parts: [{text: "a"}, {text: "b"}]}, finishReason: "STOP"}]}), {text: "ab", cut: false});
  assert.equal(G.parseResponse({candidates: [{content: {parts: [{text: "a"}]}, finishReason: "MAX_TOKENS"}]}).cut, true);
  assert.match(G.parseResponse({promptFeedback: {blockReason: "SAFETY"}}).error, /答えられない/);
  assert.match(G.parseResponse({}).error, /返ってきませんでした/);
});
test("エラーの説明：キーの間違い・上限・モデルなし", () => {
  assert.match(G.errorMessage(400, {error: {message: "API key not valid. Please pass a valid API key."}}), /API キーが正しくない/);
  assert.match(G.errorMessage(429, {}), /上限/);
  assert.match(G.errorMessage(404, {}), /モデルが見つかりません/);
  assert.match(G.errorMessage(503, {}), /混み合って/);
});
test("モデルの一覧：文章を作れる gemini のモデルだけを、flash から並べる", () => {
  const list = {models: [
    {name: "models/gemini-9-pro", supportedGenerationMethods: ["generateContent"]},
    {name: "models/gemini-9-flash", supportedGenerationMethods: ["generateContent"]},
    {name: "models/gemini-9-flash-preview", supportedGenerationMethods: ["generateContent"]},
    {name: "models/text-embedding-9", supportedGenerationMethods: ["embedContent"]},
    {name: "models/gemini-9-flash-tts", supportedGenerationMethods: ["generateContent"]},
  ]};
  assert.deepEqual(G.pickModels(list), ["gemini-9-flash", "gemini-9-flash-preview", "gemini-9-pro"]);
});
test("回答の表示：太字・見出し・箇条書き・コードブロック。HTMLは文字のまま", () => {
  const h = G.answerHtml("## 振り返り\n- **良い**点\n<script>x</script>\n```\n予定変更\n2026-12-14 イージー 5km\n```");
  assert.match(h, /<div class="ai-h">振り返り<\/div>/);
  assert.match(h, /・<b>良い<\/b>点/);
  assert.match(h, /&lt;script&gt;/);
  assert.match(h, /<pre class="ai-code">予定変更\n2026-12-14 イージー 5km<\/pre>/);
});

test("キーの貼り付け：空白・改行・見えない文字・引用符・「key=」を取り除き、形の違うキーも受け付ける", () => {
  assert.equal(G.cleanKey(" AIzaFAKE_key\n_for_tests_00\u200b00 "), "AIzaFAKE_key_for_tests_0000");
  assert.equal(G.cleanKey("「AIzaFAKEkeyfortests000000000」"), "AIzaFAKEkeyfortests000000000");
  assert.equal(G.cleanKey("GEMINI_API_KEY=AIzaFAKEkeyfortests000000000"), "AIzaFAKEkeyfortests000000000");
  assert.equal(G.cleanKey("ＡＩｚａFAKEkeyfortests000000000"), "AIzaFAKEkeyfortests000000000");  // 全角は半角に
  G.clear();
  assert.equal(G.configure("AQ.Ab8FAKE-new.format_key_0000000000", ""), null);                // 新しい形のキー（点を含む）も通す
  G.clear();
});
