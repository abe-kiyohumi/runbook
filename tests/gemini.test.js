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
test("送る内容：画像は文章の前に付き、JSONで答えてもらう設定ができる", () => {
  const r = G.buildRequest([{role: "user", text: "推定して", images: [{mime: "image/jpeg", data: "AAAA"}]}], {json: true});
  assert.deepEqual(r.contents[0].parts, [{inlineData: {mimeType: "image/jpeg", data: "AAAA"}}, {text: "推定して"}]);
  assert.equal(r.generationConfig.responseMimeType, "application/json");
  assert.equal(G.buildRequest([{role: "user", text: "a"}]).generationConfig.responseMimeType, undefined);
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

/* ---------- 送る（fetch の代わりを使う。通信はしない） ---------- */
function fakeFetch(handler){
  const calls = [];
  globalThis.fetch = async (url, opts) => { calls.push(url); const [status, body] = handler(url, opts); return {ok: status < 400, status, json: async () => body}; };
  return calls;
}
const okBody = t => ({candidates: [{content: {parts: [{text: t}]}, finishReason: "STOP"}]});
const LIST = {models: ["gemini-old-flash", "gemini-9-flash-lite", "gemini-9-flash", "gemini-9-pro"].map(n => ({name: "models/" + n, supportedGenerationMethods: ["generateContent"]}))};
test("送る：選んだモデルが見つからない（404）ときは、使えるモデルを順に試して切り替える", async () => {
  G.clear(); G.configure(FAKE, "gemini-old-flash");
  const calls = fakeFetch(url => {
    if(/\/models\?/.test(url)) return [200, LIST];
    if(/gemini-9-flash:/.test(url)) return [200, okBody("つながりました")];
    return [404, {error: {message: "models/x is not found"}}];
  });
  const r = await G.ask([{role: "user", text: "テスト"}]);
  assert.equal(r.text, "つながりました");
  assert.equal(r.switchedTo, "gemini-9-flash");
  assert.equal(G.status().model, "gemini-9-flash");            // 次からは切り替えたモデルを使う
  assert.ok(!calls.some(u => /gemini-old-flash:.*/.test(u) && calls.indexOf(u) > 0)); // 見つからなかったモデルは試し直さない
  G.clear();
});
test("送る：404 以外（上限など）は切り替えずにそのまま知らせる", async () => {
  G.clear(); G.configure(FAKE, "gemini-9-flash");
  fakeFetch(() => [429, {error: {message: "quota"}}]);
  await assert.rejects(G.ask([{role: "user", text: "テスト"}]), /上限/);
  assert.equal(G.status().model, "gemini-9-flash");
  G.clear();
});
test("送る：どのモデルも使えなければ、その旨を知らせる", async () => {
  G.clear(); G.configure(FAKE, "gemini-old-flash");
  fakeFetch(url => /\/models\?/.test(url) ? [200, LIST] : [404, {error: {message: "not found"}}]);
  await assert.rejects(G.ask([{role: "user", text: "テスト"}]), /使えるモデルが見つかりませんでした（3個試しました）/);
  G.clear();
});

const quota0 = {error: {code: 429, message: "You exceeded your current quota. Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0, model: gemini-9-pro", status: "RESOURCE_EXHAUSTED"}};
const quotaWait = {error: {code: 429, message: "You exceeded your current quota. limit: 10, model: gemini-9-flash. Please retry in 37.2s.", details: [{"@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: "37s"}]}};
test("上限：無料の枠で使えないモデル（上限0）と、待てば使える上限を見分ける", () => {
  assert.equal(G.noFreeQuota(quota0), true);
  assert.equal(G.noFreeQuota(quotaWait), false);
  assert.match(G.errorMessage(429, quota0), /無料の枠では使えません/);
  assert.match(G.errorMessage(429, quotaWait), /37秒ほど待って/);
  assert.equal(G.retrySeconds({error: {message: "Please retry in 5.5s."}}), 6);
});
test("送る：無料の枠で使えないモデル（429・上限0）なら、無料で使えるモデルに切り替える", async () => {
  G.clear(); G.configure(FAKE, "gemini-9-pro");
  fakeFetch(url => {
    if(/\/models\?/.test(url)) return [200, LIST];
    if(/gemini-9-flash:/.test(url)) return [200, okBody("つながりました")];
    if(/gemini-9-pro:/.test(url)) return [429, quota0];
    return [404, {error: {message: "not found"}}];
  });
  const r = await G.ask([{role: "user", text: "テスト"}]);
  assert.equal(r.switchedTo, "gemini-9-flash");
  G.clear();
});
test("送る：待てば使える上限（429）は切り替えず、待つ秒数を知らせる", async () => {
  G.clear(); G.configure(FAKE, "gemini-9-flash");
  fakeFetch(() => [429, quotaWait]);
  await assert.rejects(G.ask([{role: "user", text: "テスト"}]), e => /37秒/.test(e.message) && /limit: 10/.test(e.detail));
  G.clear();
});
