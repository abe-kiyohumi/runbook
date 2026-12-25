/* データ同期（sync.js）の単体テスト。実行：node --test
   記録はすべて架空のもの。GitHub には接続せず、メモリ上の偽物（fakeRepo）で確かめる。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");

// Node には localStorage がないので、メモリ上の代わりを置く
const mem = new Map();
globalThis.localStorage = {getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k,v) => mem.set(k, String(v)), removeItem: k => mem.delete(k)};
globalThis.fetch = async () => { throw new Error("テストでは通信しない"); }; // 本物の GitHub に接続しないため
const S = require("../sync.js");
test.after(() => S._reset());

const run = (date, extra) => ({date, startAt: `${date} 23:10`, distanceKm: 5, durationSec: 2000, paceSec: 400, avgHr: 150, memo: "", ...extra});
const fresh = () => ({runs:{}, plans:{}, weeks:{}, body:{}, deleted:{}});
const clone = o => JSON.parse(JSON.stringify(o));

/* ---------- 変更の追跡 ---------- */
test("追跡：新しい記録・変えた記録に更新時刻、消した記録に削除の印が付く", () => {
  S._reset();
  const db = fresh();
  db.runs["20261201-a"] = run("2026-12-01");
  db.runs["20251230-b"] = run("2025-12-30");
  S.initTracker(fresh());                     // 何もない状態から始めた
  assert.deepEqual(S.track(db, 1000).sort(), ["2025", "2026"]);
  assert.equal(db.runs["20261201-a"].mtime, 1000);
  assert.deepEqual(S.track(db, 2000), []);     // 何も変えていなければ何も起きない
  assert.equal(db.runs["20261201-a"].mtime, 1000);
  db.runs["20261201-a"].memo = "直した";
  assert.deepEqual(S.track(db, 3000), ["2026"]);
  assert.equal(db.runs["20261201-a"].mtime, 3000);
  delete db.runs["20251230-b"];
  assert.deepEqual(S.track(db, 4000), ["2025"]);
  assert.equal(db.deleted["runs/20251230-b"], 4000);
  db.runs["20251230-b"] = run("2025-12-30", {memo: "作り直し"});
  S.track(db, 5000);
  assert.equal(db.deleted["runs/20251230-b"], undefined); // 作り直したら削除の印は外れる
});
test("追跡：キーの順番が違うだけなら変更とみなさない", () => {
  S._reset();
  const db = fresh(); db.plans["2026-12-03"] = {date: "2026-12-03", type: "easy", distanceKm: 3};
  S.initTracker(db);
  db.plans["2026-12-03"] = {distanceKm: 3, type: "easy", date: "2026-12-03"};
  assert.deepEqual(S.track(db, 1), []);
});
test("追跡：プロフィールの変更は meta として数える", () => {
  S._reset();
  const db = fresh(); S.initTracker(db);
  db.profile = "週4日走れる";
  assert.deepEqual(S.track(db, 7), ["meta"]);
  assert.equal(db.profileMtime, 7);
});

/* ---------- マージ ---------- */
test("マージ：同じ記録は更新時刻の新しいほうが残る（どちら向きでも）", () => {
  const a = fresh(), b = fresh();
  a.runs.x = run("2026-12-01", {memo: "古い", mtime: 100});
  b.runs.x = run("2026-12-01", {memo: "新しい", mtime: 200});
  const a2 = clone(a); S.mergeInto(a2, b); assert.equal(a2.runs.x.memo, "新しい");
  const b2 = clone(b); S.mergeInto(b2, a); assert.equal(b2.runs.x.memo, "新しい");
});
test("マージ：片方にしかない記録は足される", () => {
  const a = fresh(), b = fresh();
  a.runs.x = run("2026-12-01", {mtime: 1}); b.runs.y = run("2026-12-02", {mtime: 2}); b.plans["2026-12-05"] = {date: "2026-12-05", type: "easy", mtime: 3};
  S.mergeInto(a, b);
  assert.deepEqual(Object.keys(a.runs).sort(), ["x", "y"]);
  assert.ok(a.plans["2026-12-05"]);
});
test("マージ：削除した記録は、ほかの端末の古いデータで復活しない", () => {
  const a = fresh(), b = fresh();
  b.runs.x = run("2026-12-01", {mtime: 100});
  a.deleted["runs/x"] = 150;                      // A で消した（B の記録より後）
  const a2 = clone(a); S.mergeInto(a2, b);
  assert.equal(a2.runs.x, undefined);
  const b2 = clone(b); S.mergeInto(b2, a);        // B 側でも消える
  assert.equal(b2.runs.x, undefined);
  assert.equal(b2.deleted["runs/x"], 150);
});
test("マージ：削除より後に直した記録は残る", () => {
  const a = fresh(), b = fresh();
  a.deleted["runs/x"] = 100;
  b.runs.x = run("2026-12-01", {memo: "あとで直した", mtime: 200});
  S.mergeInto(a, b);
  assert.equal(a.runs.x.memo, "あとで直した");
  assert.equal(a.deleted["runs/x"], undefined);
});
test("マージ：更新時刻が同じでも、どちらの端末でも同じ結果になる", () => {
  const a = fresh(), b = fresh();
  a.weeks["2026-11-30"] = {weekStart: "2026-11-30", headline: "A"};  // 更新時刻なし（以前のデータ）
  b.weeks["2026-11-30"] = {weekStart: "2026-11-30", headline: "B"};
  const a2 = clone(a); S.mergeInto(a2, b);
  const b2 = clone(b); S.mergeInto(b2, a);
  assert.deepEqual(a2.weeks, b2.weeks);
});
test("マージ：プロフィールは新しいほう、作成日は古いほう", () => {
  const a = {...fresh(), profile: "古い", profileMtime: 1, createdAt: "2026-11-01 10:00"};
  S.mergeInto(a, {profile: "新しい", profileMtime: 2, createdAt: "2026-10-22 09:00"});
  assert.equal(a.profile, "新しい");
  assert.equal(a.createdAt, "2026-10-22 09:00");
});

test("マージ：更新時刻のない以前のプロフィールも、未設定の端末には渡る", () => {
  const a = {...fresh(), profile: "目標：ハーフ", profileMtime: null};
  const b = {...fresh(), profile: null, profileMtime: null};
  S.mergeInto(b, S.sliceMeta(a));
  assert.equal(b.profile, "目標：ハーフ");
});
test("マージ：更新時刻のないプロフィールが両方にあっても、どちらの端末でも同じ結果になる", () => {
  const a = {...fresh(), profile: "Aのプロフィール"}, b = {...fresh(), profile: "Bのプロフィール"};
  const a2 = clone(a); S.mergeInto(a2, S.sliceMeta(b));
  const b2 = clone(b); S.mergeInto(b2, S.sliceMeta(a));
  assert.equal(a2.profile, b2.profile);
});
test("マージ：あとで書き換えたプロフィールは、以前のプロフィールより優先される", () => {
  const a = {...fresh(), profile: "以前のまま"};
  S.mergeInto(a, {profile: "書き換えた", profileMtime: 5});
  assert.equal(a.profile, "書き換えた");
  const b = {...fresh(), profile: "書き換えた", profileMtime: 5};
  S.mergeInto(b, {profile: "以前のまま"});
  assert.equal(b.profile, "書き換えた");
});

/* ---------- 重複の除去 ---------- */
test("重複：別々の端末で同じランを記録していたら1件にする（値の多いほうを残す）", () => {
  S._reset();
  const db = fresh();
  db.runs["20261201-a"] = run("2026-12-01", {mtime: 1});
  db.runs["20261201-b"] = run("2026-12-01", {mtime: 2, rpe: 4, fatigue: 2});
  assert.deepEqual(S.dedupeRuns(db, 99), ["2026"]);
  assert.deepEqual(Object.keys(db.runs), ["20261201-b"]);
  assert.equal(db.deleted["runs/20261201-a"], 99);
});
test("重複：開始時刻が同じでも距離が違えば別のラン", () => {
  const db = fresh();
  db.runs.a = run("2026-12-01", {distanceKm: 5});
  db.runs.b = run("2026-12-01", {distanceKm: 3});
  assert.deepEqual(S.dedupeRuns(db, 1), []);
  assert.equal(Object.keys(db.runs).length, 2);
});
test("重複：同じヘルスケアIDなら同じラン", () => {
  const db = fresh();
  db.runs.a = run("2026-12-01", {healthId: "hk-1", startAt: "2026-12-01 23:10"});
  db.runs.b = run("2026-12-01", {healthId: "hk-1", startAt: "2026-12-01 23:11", avgHr: null});
  S.dedupeRuns(db, 1);
  assert.deepEqual(Object.keys(db.runs), ["a"]);
});

/* ---------- ファイルの形 ---------- */
test("ファイル：年ごとに分け、同じ内容なら同じ文字になる", () => {
  const db = fresh();
  db.runs["20261201-a"] = run("2026-12-01", {mtime: 1});
  db.runs["20251230-b"] = run("2025-12-30", {mtime: 2});
  db.plans["2026-12-03"] = {type: "easy", date: "2026-12-03"};
  db.deleted["runs/20251229-c"] = 5;
  assert.deepEqual(S.yearsIn(db), ["2025", "2026"]);
  const y25 = S.sliceYear(db, "2025");
  assert.deepEqual(Object.keys(y25.runs), ["20251230-b"]);
  assert.deepEqual(y25.deleted, {"runs/20251229-c": 5});
  const t1 = S.fileText(S.sliceYear(db, "2026"));
  const db2 = clone(db); db2.plans["2026-12-03"] = {date: "2026-12-03", type: "easy"};
  assert.equal(S.fileText(S.sliceYear(db2, "2026")), t1);
  assert.deepEqual(JSON.parse(t1).runs["20261201-a"].distanceKm, 5);
});
test("ファイル：プロフィール用のファイルにトークンや記録は入らない", () => {
  const meta = S.sliceMeta({...fresh(), profile: "p", runs: {x: run("2026-12-01")}});
  assert.deepEqual(Object.keys(meta).sort(), ["createdAt", "healthImportedAt", "profile", "profileMtime", "v"]);
});
test("文字コード：日本語を含む内容を base64 にして戻せる", () => {
  const t = '{"memo":"会話できる速さで🏃"}';
  assert.equal(S.b64decode(S.b64encode(t)), t);
});

/* ---------- 同期の流れ（偽物の GitHub） ---------- */
function fakeRepo(){
  const files = new Map(); let n = 0, conflictOnce = false;
  const client = {
    calls: [],
    repo: async () => ({}),
    list: async () => [...files].map(([name, f]) => ({name, sha: f.sha})),
    get: async name => { client.calls.push("get " + name); const f = files.get(name); if(!f) throw new S.SyncError("notfound", 404); return {sha: f.sha, text: f.text}; },
    put: async (name, text, sha) => {
      client.calls.push("put " + name);
      const cur = files.get(name);
      if(conflictOnce){ conflictOnce = false; const t = cur ? cur.text : "{}"; files.set(name, {text: t, sha: "x" + (++n)}); throw new S.SyncError("conflict", 409); }
      if(cur ? cur.sha !== sha : !!sha) throw new S.SyncError("conflict", 409);
      const s = "s" + (++n); files.set(name, {text, sha: s}); return s;
    },
    conflictNext(){ conflictOnce = true; }
  };
  return {files, client};
}
function device(){
  S._reset(); mem.clear();
  const db = fresh();
  S.init({getDB: () => db, save: () => {}});
  S.configure("someone/runbook_data", "dummy-token-for-test");
  return db;
}
test("同期：最初の同期で、端末の記録を年ごとのファイルにして送る", async () => {
  const {files, client} = fakeRepo();
  const db = device();
  db.runs["20261201-a"] = run("2026-12-01"); db.profile = "p";
  S.onPersist(db);
  const r = await S.syncNow({client});
  assert.equal(r.ok, true);
  assert.deepEqual([...files.keys()].sort(), ["2026.json", "meta.json"]);
  assert.equal(JSON.parse(files.get("2026.json").text).runs["20261201-a"].distanceKm, 5);
  assert.equal(S.status().pending, 0);
  // 変更がなければ、次の同期では何も送らない
  client.calls.length = 0;
  await S.syncNow({client});
  assert.deepEqual(client.calls, []);
});
test("同期：ほかの端末と同時に保存して競合したら、取り直してまとめて送り直す", async () => {
  const {files, client} = fakeRepo();
  const db = device();
  db.runs["20261201-a"] = run("2026-12-01"); S.onPersist(db);
  await S.syncNow({client});
  db.runs["20261202-b"] = run("2026-12-02"); S.onPersist(db);
  client.conflictNext();
  const r = await S.syncNow({client});
  assert.equal(r.ok, true);
  const saved = JSON.parse(files.get("2026.json").text);
  assert.deepEqual(Object.keys(saved.runs).sort(), ["20261201-a", "20261202-b"]);
});
test("同期：通信できないときは未送信として残り、記録は消えない", async () => {
  const db = device();
  db.runs["20261201-a"] = run("2026-12-01"); S.onPersist(db);
  const offline = {repo: async () => { throw new S.SyncError("network"); }};
  const r = await S.syncNow({client: offline});
  assert.equal(r.ok, false);
  assert.equal(S.status().pending, 1);
  assert.equal(S.status().stopped, false);    // 通信の問題なら、自動の同期は止めない
  assert.ok(db.runs["20261201-a"]);
});
test("同期：最初の同期で、以前からあるプロフィールも送られ、ほかの端末に入る", async () => {
  const {files, client} = fakeRepo();
  const a = device(); a.profile = "以前からのプロフィール"; // 更新時刻なし
  S.initTracker(a, {reset: true});
  await S.syncNow({client});
  const b = device();
  await S.syncNow({client});
  assert.equal(b.profile, "以前からのプロフィール");
  assert.equal(JSON.parse(files.get("meta.json").text).profile, "以前からのプロフィール");
});
test("同期：GitHub 上のファイルが読めないときは上書きせず、止めて知らせる", async () => {
  const {files, client} = fakeRepo();
  files.set("2026.json", {text: "{ 壊れた", sha: "bad1"});
  const db = device();
  db.runs["20261201-a"] = run("2026-12-01"); S.onPersist(db);
  const r = await S.syncNow({client});
  assert.equal(r.ok, false);
  assert.equal(files.get("2026.json").text, "{ 壊れた");     // 上書きしていない
  assert.equal(S.status().stopped, true);
  assert.match(S.status().error.msg, /2026\.json/);
  assert.ok(db.runs["20261201-a"]);                          // 端末の記録は残る
});
test("通信：応答がないときは時間切れにして、待ち続けない", async () => {
  const never = () => new Promise(() => {});
  const c = S.makeClient({repo: "someone/runbook_data", token: "t"}, never, 50);
  const t0 = Date.now();
  await assert.rejects(c.repo(), e => e.kind === "timeout");
  assert.ok(Date.now() - t0 < 1000);
});
test("同期：トークンが無効なら自動の同期を止め、理由を残す", async () => {
  const db = device();
  db.runs["20261201-a"] = run("2026-12-01"); S.onPersist(db);
  const bad = {repo: async () => { throw new S.SyncError("auth", 401); }};
  await S.syncNow({client: bad});
  const s = S.status();
  assert.equal(s.stopped, true);
  assert.match(s.error.msg, /トークン/);
  assert.ok(!JSON.stringify(s).includes("dummy-token-for-test")); // 状態の表示にトークンは出ない
});
test("設定：同期をやめるとトークンは消え、記録は残る", () => {
  const db = device();
  db.runs["20261201-a"] = run("2026-12-01");
  S.disconnect();
  assert.equal(S.status().configured, false);
  assert.ok(!(localStorage.getItem(S.STATE_KEY) || "").includes("dummy-token-for-test"));
  assert.ok(db.runs["20261201-a"]);
});
test("設定：リポジトリ名の形を確かめる", () => {
  device();
  assert.match(S.configure("runbook_data", "t"), /ユーザー名\/リポジトリ名/);
  assert.equal(S.configure("https://github.com/someone/runbook_data.git", "t"), null);
  assert.equal(S.status().repo, "someone/runbook_data");
});

/* ---------- シューズ（v2.22） ---------- */
test("シューズ：追跡・年ごとのファイル・マージ・削除の印が、記録と同じように働く", () => {
  S._reset();
  const db = {...fresh(), shoes: {}};
  S.initTracker(clone(db));
  db.shoes["20261225-abc"] = {name: "テスト靴A", startKm: 12, retired: false, addedAt: "2026-12-25"};
  assert.deepEqual(S.track(db, 1000), ["2026"]);
  assert.equal(db.shoes["20261225-abc"].mtime, 1000);
  assert.ok(S.sliceYear(db, "2026").shoes["20261225-abc"], "2026年のファイルに入る");
  // 別の端末のデータにマージされる
  const other = {...fresh(), shoes: {}};
  S.mergeInto(other, S.sliceYear(db, "2026"));
  assert.equal(other.shoes["20261225-abc"].name, "テスト靴A");
  // 削除の印が付き、古いデータで復活しない
  delete db.shoes["20261225-abc"];
  S.track(db, 2000);
  assert.equal(db.deleted["shoes/20261225-abc"], 2000);
  const stale = {...fresh(), shoes: {"20261225-abc": {name: "テスト靴A", startKm: 12, mtime: 1000}}};
  S.mergeInto(stale, S.sliceYear(db, "2026"));
  assert.equal(stale.shoes["20261225-abc"], undefined);
});

/* ---------- 食事（v2.24） ---------- */
test("食事：記録と同じように追跡・年ごとのファイル・マージ・削除の印が働く", () => {
  S._reset();
  const db = {...fresh(), meals: {}};
  S.initTracker(clone(db));
  db.meals["20261225-xyz"] = {date: "2026-12-25", kind: "昼食", items: [{name: "テスト定食", kcal: 700}], source: "manual"};
  assert.deepEqual(S.track(db, 1000), ["2026"]);
  assert.equal(db.meals["20261225-xyz"].mtime, 1000);
  const other = {...fresh(), meals: {}};
  S.mergeInto(other, S.sliceYear(db, "2026"));
  assert.equal(other.meals["20261225-xyz"].items[0].name, "テスト定食");
  delete db.meals["20261225-xyz"];
  S.track(db, 2000);
  assert.equal(db.deleted["meals/20261225-xyz"], 2000);
  const stale = {...fresh(), meals: {"20261225-xyz": {date: "2026-12-25", kind: "昼食", items: [], mtime: 1000}}};
  S.mergeInto(stale, S.sliceYear(db, "2026"));
  assert.equal(stale.meals["20261225-xyz"], undefined);
});
