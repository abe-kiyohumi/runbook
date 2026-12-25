/* ランニング手帳 — 非公開リポジトリ（runbook_data）とのデータ同期（Issue #4）。
   - データは今までどおり端末内（localStorage の runbook.v1）に保存し、通信できるときに GitHub と同期する。
   - 記録ごとに更新時刻（mtime、ミリ秒）を持たせ、競合したら新しいほうを残す。
   - 削除は「削除した」印（DB.deleted["runs/<id>"] = 削除時刻）を残し、ほかの端末の古いデータで復活させない。
   - トークンは runbook.v1 とは別のキー（runbook.sync.v1）に保存し、データ・バックアップ・相談文には入れない。
   ブラウザでは window.RunSync、Node では require("./sync.js")（純粋関数のテスト用）。 */
"use strict";
(function(root){

const COLS = ["runs","plans","weeks","body","insights","shoes","meals"]; // insights：AIの成長メモ（キーは保存日時 "2026-12-11T08:50"）、shoes：シューズ・meals：食事（キーは日付・登録日から始まる id）
const STATE_KEY = "runbook.sync.v1";
const DIR = "data";
const DEFAULT_REPO = "abe-kiyohumi/runbook_data";

/* ---------- 共通 ---------- */
// キーの順番に左右されない JSON（端末ごとの並び順の違いで「変わった」と判定しないため）
function stable(v){
  if(Array.isArray(v)) return "[" + v.map(x=>stable(x===undefined?null:x)).join(",") + "]";
  if(v && typeof v === "object") return "{" + Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+":"+stable(v[k])).join(",") + "}";
  return JSON.stringify(v===undefined ? null : v);
}
const body = rec => { if(!rec || typeof rec !== "object") return stable(rec); const {mtime, ...rest} = rec; return stable(rest); };
const mt = rec => (rec && typeof rec.mtime === "number") ? rec.mtime : 0;
// 記録がどの年のファイルに入るか。キーの先頭（"2026..."）で決める（日付を直してもファイルが変わらない）
function yearOf(key, rec){
  const m = /^(\d{4})/.exec(key);
  if(m) return m[1];
  const d = rec && (rec.date || rec.weekStart);
  return d && /^\d{4}/.test(d) ? d.slice(0,4) : "0000";
}
const tombKey = (col, key) => `${col}/${key}`;
const splitTomb = tk => { const i = tk.indexOf("/"); return [tk.slice(0,i), tk.slice(i+1)]; };

/* ---------- 変更の追跡 ----------
   保存のたびに、前回保存した内容と比べて「変わった記録」に mtime を付け、「消えた記録」に削除の印を付ける。
   アプリの各処理を直さずに済むよう、比べるのは保存の直前だけ。 */
let snap = null, snapProfile = null;
function initTracker(db, opts){
  if(snap && !(opts && opts.reset)) return;
  snap = new Map();
  for(const col of COLS) for(const [k,v] of Object.entries(db[col]||{})) snap.set(tombKey(col,k), body(v));
  snapProfile = stable(db.profile ?? null);
}
/* 戻り値：変わった年の一覧 */
function track(db, now){
  now = now || Date.now();
  if(!snap){ snap = new Map(); snapProfile = stable(null); }
  if(!db.deleted) db.deleted = {};
  const years = new Set(), seen = new Set();
  for(const col of COLS){
    if(!db[col]) db[col] = {};
    for(const [k,v] of Object.entries(db[col])){
      const tk = tombKey(col,k); seen.add(tk);
      const b = body(v);
      if(snap.get(tk) !== b){
        if(v && typeof v === "object") v.mtime = now;
        snap.set(tk, b); years.add(yearOf(k, v));
        if(db.deleted[tk] != null) delete db.deleted[tk]; // 作り直した記録は、削除の印より新しい
      }
    }
  }
  for(const tk of [...snap.keys()]){
    if(seen.has(tk)) continue;
    snap.delete(tk);
    const [, k] = splitTomb(tk);
    db.deleted[tk] = now; years.add(yearOf(k));
  }
  const p = stable(db.profile ?? null);
  if(p !== snapProfile){ db.profileMtime = now; snapProfile = p; years.add("meta"); }
  return [...years];
}

/* ---------- マージ ----------
   local（この端末のDB）に remote（ファイルの中身）を取り込む。local を直接書き換える。
   同じ記録が両方にあれば mtime の新しいほう。削除の印が記録より新しければ削除。
   mtime が同じなら、どの端末でも同じ結果になるよう JSON の大小で決める。 */
function mergeInto(local, remote){
  if(!remote) return false;
  let changed = false;
  if(!local.deleted) local.deleted = {};
  const rdel = remote.deleted || {};
  for(const col of COLS){
    if(!local[col]) local[col] = {};
    const L = local[col], R = remote[col] || {};
    const keys = new Set([...Object.keys(L), ...Object.keys(R)]);
    for(const tk of Object.keys(rdel)){ const [c,k] = splitTomb(tk); if(c===col) keys.add(k); }
    for(const tk of Object.keys(local.deleted)){ const [c,k] = splitTomb(tk); if(c===col) keys.add(k); }
    for(const k of keys){
      const tk = tombKey(col,k);
      const l = L[k], r = R[k];
      let best = l, bestM = l ? mt(l) : -1;
      if(r){
        const rm = mt(r);
        if(!l || rm > bestM || (rm === bestM && stable(r) > stable(l))){ best = r; bestM = rm; }
      }
      const tomb = Math.max(local.deleted[tk] ?? -1, rdel[tk] ?? -1);
      if(tomb >= 0 && tomb >= bestM){
        if(l){ delete L[k]; changed = true; }
        if(local.deleted[tk] !== tomb){ local.deleted[tk] = tomb; changed = true; }
      } else if(best){
        if(best !== l){ L[k] = best; changed = true; }
        if(local.deleted[tk] != null){ delete local.deleted[tk]; changed = true; }
      }
    }
  }
  // プロフィールなど（meta.json）。記録と同じく新しいほう。
  // v2.5 より前のプロフィールには更新時刻がないので、「設定されていれば時刻0」として扱う（未設定の端末には必ず渡る）。
  // 時刻が同じなら、どの端末でも同じ結果になるよう JSON の大小で決める
  const pTime = o => o.profileMtime != null ? o.profileMtime : (o.profile != null ? 0 : -1);
  const rp = pTime(remote), lp = pTime(local);
  if(rp > lp || (rp === lp && rp >= 0 && stable(remote.profile ?? null) > stable(local.profile ?? null))){
    local.profile = remote.profile ?? null; local.profileMtime = remote.profileMtime ?? null; changed = true;
  }
  if(remote.healthImportedAt && String(remote.healthImportedAt) > String(local.healthImportedAt||"")){ local.healthImportedAt = remote.healthImportedAt; changed = true; }
  if(remote.createdAt && (!local.createdAt || String(remote.createdAt) < String(local.createdAt))){ local.createdAt = remote.createdAt; changed = true; }
  return changed;
}

/* ---------- 重複の除去 ----------
   別々の端末で同じランを記録していた場合（最初の同期など）に、二重にしない。
   同じヘルスケアID、または同じ開始日時で距離の差が0.05km以内なら同じランとみなし、
   値の入っている項目が多いほうを残して、もう一方に削除の印を付ける。戻り値：消した記録の年 */
function dedupeRuns(db, now){
  now = now || Date.now();
  const filled = r => Object.values(r).filter(v=>v!=null && v!=="" && !(Array.isArray(v) && !v.length)).length;
  const groups = new Map();
  for(const [id,r] of Object.entries(db.runs||{})){
    if(!r) continue;
    const keys = [];
    if(r.healthId) keys.push("h:" + r.healthId);
    if(r.startAt) keys.push("s:" + r.startAt);
    for(const g of keys){ if(!groups.has(g)) groups.set(g, []); groups.get(g).push(id); }
  }
  const removed = new Set(), years = new Set();
  for(const [g, ids] of groups){
    const live = ids.filter(i=>!removed.has(i) && db.runs[i]);
    if(live.length < 2) continue;
    live.sort((a,b)=>filled(db.runs[b]) - filled(db.runs[a]) || mt(db.runs[b]) - mt(db.runs[a]) || (a<b?-1:1));
    const keep = db.runs[live[0]];
    for(const id of live.slice(1)){
      const r = db.runs[id];
      if(g.startsWith("s:") && !(keep.healthId && keep.healthId===r.healthId)){
        const a = keep.distanceKm, b = r.distanceKm;
        if(a!=null && b!=null && Math.abs(a-b) > 0.05) continue; // 開始時刻が同じでも距離が違えば別のラン
      }
      delete db.runs[id]; removed.add(id);
      if(!db.deleted) db.deleted = {};
      db.deleted[tombKey("runs",id)] = now; years.add(yearOf(id, r));
    }
  }
  if(snap) for(const id of removed) snap.delete(tombKey("runs",id));
  return [...years];
}

/* ---------- ファイルの形 ----------
   data/2026.json：その年のラン・予定・週のまとめ・体の記録・削除の印
   data/meta.json：プロフィール、作成日、ヘルスケア取り込み日時
   1記録1行で、キーの順番をそろえる（同じ内容なら同じ文字になる） */
function yearsIn(db){
  const ys = new Set();
  for(const col of COLS) for(const [k,v] of Object.entries(db[col]||{})) ys.add(yearOf(k,v));
  for(const tk of Object.keys(db.deleted||{})) ys.add(yearOf(splitTomb(tk)[1]));
  return [...ys].sort();
}
function sliceYear(db, y){
  const o = {v:1};
  for(const col of COLS){ o[col] = {}; for(const [k,v] of Object.entries(db[col]||{})) if(yearOf(k,v)===y) o[col][k] = v; }
  o.deleted = {};
  for(const [tk,t] of Object.entries(db.deleted||{})) if(yearOf(splitTomb(tk)[1])===y) o.deleted[tk] = t;
  return o;
}
const sliceMeta = db => ({v:1, profile: db.profile ?? null, profileMtime: db.profileMtime ?? null, createdAt: db.createdAt ?? null, healthImportedAt: db.healthImportedAt ?? null});
function fileText(o){
  const parts = Object.keys(o).sort().map(k=>{
    const v = o[k];
    if(v && typeof v === "object" && !Array.isArray(v) && (COLS.includes(k) || k==="deleted")){
      const ks = Object.keys(v).sort();
      return JSON.stringify(k) + ":{" + (ks.length ? "\n" + ks.map(x=>JSON.stringify(x)+":"+stable(v[x])).join(",\n") + "\n" : "") + "}";
    }
    return JSON.stringify(k) + ":" + stable(v);
  });
  return "{\n" + parts.join(",\n") + "\n}\n";
}

/* ---------- GitHub（Contents API） ---------- */
function b64encode(text){
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for(let i=0;i<bytes.length;i+=0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i+0x8000));
  return btoa(bin);
}
function b64decode(b64){
  const bin = atob(String(b64||"").replace(/\s/g,""));
  const bytes = new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder("utf-8").decode(bytes);
}
class SyncError extends Error{ constructor(kind, status, msg){ super(msg||kind); this.kind = kind; this.status = status; } }
const TIMEOUT_MS = 15000; // 応答がないまま待ち続けない（起動時の週のまとめ作成などを待たせないため）
function makeClient(cfg, fetchImpl, timeoutMs){
  const f = fetchImpl || ((...a)=>root.fetch(...a));
  const limit = timeoutMs || TIMEOUT_MS;
  const base = `https://api.github.com/repos/${cfg.repo}`;
  async function call(method, path, payload){
    let res;
    const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
    let timedOut = false;
    const tid = setTimeout(()=>{ timedOut = true; if(ac) ac.abort(); }, limit);
    try{
      res = await Promise.race([f(base + path, {method, cache:"no-store", signal: ac ? ac.signal : undefined, headers:{
        "Accept":"application/vnd.github+json", "Authorization":`Bearer ${cfg.token}`, "X-GitHub-Api-Version":"2022-11-28",
        ...(payload ? {"Content-Type":"application/json"} : {})}, body: payload ? JSON.stringify(payload) : undefined}),
        new Promise((_, rej)=>setTimeout(()=>rej(new Error("timeout")), limit + 50))]);
    }catch(e){ throw new SyncError(timedOut || e.message==="timeout" ? "timeout" : "network"); }
    finally{ clearTimeout(tid); }
    if(res.ok) return res.status===204 ? null : res.json();
    let data = null; try{ data = await res.json(); }catch(e){}
    const st = res.status;
    if(st===401) throw new SyncError("auth", st);
    if(st===403 || st===429){
      if(res.headers && res.headers.get && res.headers.get("x-ratelimit-remaining")==="0") throw new SyncError("rate", st);
      throw new SyncError("perm", st);
    }
    if(st===404) throw new SyncError("notfound", st);
    if(st===409 || st===422) throw new SyncError("conflict", st, data && data.message);
    throw new SyncError("other", st, data && data.message);
  }
  return {
    repo: () => call("GET", ""),
    list: async () => { try{ return await call("GET", `/contents/${DIR}`); }catch(e){ if(e.kind==="notfound" || (e.kind==="conflict" && /empty/i.test(e.message))) return []; throw e; } },
    get: async name => { const d = await call("GET", `/contents/${DIR}/${name}`); return {sha: d.sha, text: b64decode(d.content)}; },
    put: async (name, text, sha) => { const d = await call("PUT", `/contents/${DIR}/${name}`, {message:`同期 ${name}`, content: b64encode(text), ...(sha?{sha}:{})}); return d.content.sha; }
  };
}

/* ---------- 同期の状態（トークンなど。データとは別のキー） ---------- */
function loadState(){
  let s = null;
  try{ s = JSON.parse(root.localStorage.getItem(STATE_KEY)); }catch(e){}
  return Object.assign({repo:"", token:"", shas:{}, pending:[], lastSyncAt:null, everSynced:false, error:null}, s||{});
}
let state = null;
const st = () => state || (state = loadState());
function saveState(){ try{ root.localStorage.setItem(STATE_KEY, JSON.stringify(st())); }catch(e){} }

const MSG = {
  auth: "トークンが無効か、有効期限が切れています。新しいトークンを入れてください。",
  perm: "トークンにデータを書き込む権限がありません。トークンの「Contents」を「Read and write」にしてください。",
  notfound: "保存先のリポジトリが見つかりません。リポジトリ名と、トークンの対象リポジトリ（runbook_data）を確認してください。",
  rate: "GitHub への通信回数の上限に達しました。しばらくしてから自動で再開します。",
  network: "通信できませんでした。記録はこの端末に保存されています。通信できるようになったら自動で送ります。",
  conflict: "ほかの端末と同時に保存したため、送り直せませんでした。もう一度同期してください。",
  timeout: "GitHub から応答がありませんでした。記録はこの端末に保存されています。あとで自動で送ります。",
  broken: "GitHub 上のデータ（{file}）が読めない形になっています。上書きしないよう同期を止めました。runbook_data のそのファイルを確認してください。",
  other: "同期できませんでした。記録はこの端末に保存されています。"
};
const STOPS = new Set(["auth","perm","notfound","broken"]); // 設定を直すまで自動の同期を止める

/* ---------- 同期の本体 ---------- */
let hooks = null, running = null, again = false, timer = null;
function init(h){
  hooks = h;
  initTracker(h.getDB());
}
const configured = () => !!(st().token && st().repo);
function markPending(years){
  if(!years || !years.length) return;
  const s = st(), set = new Set(s.pending);
  years.forEach(y=>set.add(y)); s.pending = [...set]; saveState();
}
/* アプリの persist() から呼ぶ：変更を記録して、少し待ってから同期する */
function onPersist(db){
  markPending(track(db));
  schedule();
}
/* 記録をまるごと入れ替えたとき（バックアップの読み込み）：消えた記録を削除扱いにせず、今ある記録をすべて送る */
function adopt(db){
  if(!db.deleted) db.deleted = {};
  initTracker(db, {reset:true});
  markPending([...yearsIn(db), "meta"]);
  schedule();
}
function schedule(delay){
  if(!configured()) return;
  const e = st().error;
  if(e && STOPS.has(e.kind)) return;
  clearTimeout(timer);
  timer = setTimeout(()=>{ syncNow().catch(()=>{}); }, delay ?? 1500);
}
function syncNow(opts){
  if(!configured()) return Promise.resolve({skipped:true});
  if(running){ again = true; return running; }
  running = run(opts).finally(()=>{
    running = null;
    if(again){ again = false; schedule(300); }
  });
  return running;
}
async function run(opts){
  const s = st(), db = hooks.getDB();
  const client = (opts && opts.client) || makeClient(s, opts && opts.fetch);
  const working = new Set(s.pending); s.pending = []; saveState();
  hooks.onStatus && hooks.onStatus("syncing");
  try{
    await client.repo();
    const list = await client.list();
    const remote = {};
    for(const f of (Array.isArray(list) ? list : [])){ const m = /^(\d{4}|meta)\.json$/.exec(f.name||""); if(m) remote[m[1]] = f.sha; }
    const first = !s.everSynced;
    const fetched = {};
    const pull = async name => {
      const g = await client.get(`${name}.json`);
      let d = null;
      try{ d = JSON.parse(g.text); }catch(e){}
      // 読めないファイルを、この端末の内容で上書きしない（手で直したときの書き間違いなどに気づけるよう、止めて知らせる）
      if(!d || typeof d !== "object") throw new SyncError("broken", 0, `${name}.json`);
      fetched[name] = {sha:g.sha, data:d, text:g.text}; return d;
    };
    // 1. ほかの端末の変更を取り込む
    let merged = false;
    for(const name of Object.keys(remote)){
      if(!first && remote[name] === s.shas[name]) continue;
      const d = await pull(name);
      if(d && mergeInto(db, d)) merged = true;
    }
    // 2. 重複を除く（削除の印はほかの端末にも送る）
    dedupeRuns(db).forEach(y=>working.add(y));
    initTracker(db, {reset:true}); // 取り込んだ内容は「この端末での変更」ではない
    // 3. この端末の変更を送る
    const names = new Set([...Object.keys(fetched), ...working]);
    if(first){ yearsIn(db).forEach(y=>names.add(y)); names.add("meta"); }
    for(const name of [...names].sort()){
      for(let attempt=0; ; attempt++){
        const text = fileText(name==="meta" ? sliceMeta(db) : sliceYear(db, name));
        const cur = fetched[name];
        const sha = cur ? cur.sha : remote[name];
        if(cur && cur.text === text){ s.shas[name] = cur.sha; break; }
        if(!cur && sha && !working.has(name) && !first){ s.shas[name] = sha; break; } // どちらも変わっていない
        // ここに来るのは「この端末で変わった」か「最初の同期」。前回から変わっていないファイルには、そのまま上書きで送る
        try{ s.shas[name] = await client.put(`${name}.json`, text, sha); break; }
        catch(e){
          if(e.kind !== "conflict" || attempt >= 2) throw e;
          const d = await pull(name); if(d) mergeInto(db, d); initTracker(db, {reset:true}); // 取り直してまとめ、送り直す
        }
      }
    }
    s.everSynced = true; s.lastSyncAt = Date.now(); s.error = null; saveState();
    hooks.save(); hooks.onStatus && hooks.onStatus("ok"); hooks.onChange && hooks.onChange(merged);
    return {ok:true, merged};
  }catch(e){
    const kind = e.kind || "other";
    const set = new Set(s.pending); working.forEach(y=>set.add(y)); s.pending = [...set]; // 送れなかった分は残す
    s.error = {kind, msg: (MSG[kind] || MSG.other).replace("{file}", kind==="broken" ? e.message : ""), at: Date.now()}; saveState();
    try{ hooks.save(); }catch(x){}
    hooks.onStatus && hooks.onStatus("error");
    return {ok:false, kind};
  }
}

/* ---------- 設定 ---------- */
function configure(repo, token){
  const s = st();
  repo = String(repo||"").trim().replace(/^https?:\/\/github\.com\//,"").replace(/\.git$/,"").replace(/\/$/,"");
  if(!/^[\w.-]+\/[\w.-]+$/.test(repo)) return "リポジトリ名は「ユーザー名/リポジトリ名」の形で入れてください。";
  token = String(token||"").trim();
  if(!token && !s.token) return "トークンを入れてください。";
  if(repo !== s.repo){ s.shas = {}; s.everSynced = false; }
  s.repo = repo; if(token) s.token = token; s.error = null; saveState();
  return null;
}
function disconnect(){ // この端末からトークンを消す（データは消さない）
  const s = st();
  s.token = ""; s.shas = {}; s.everSynced = false; s.error = null; saveState();
}
function status(){
  const s = st();
  return {configured: configured(), repo: s.repo || DEFAULT_REPO, hasToken: !!s.token, pending: s.pending.length, lastSyncAt: s.lastSyncAt,
          error: s.error, running: !!running, stopped: !!(s.error && STOPS.has(s.error.kind))};
}

const api = {STATE_KEY, DEFAULT_REPO, stable, yearOf, initTracker, track, mergeInto, dedupeRuns, yearsIn, sliceYear, sliceMeta, fileText,
             b64encode, b64decode, makeClient, SyncError, init, onPersist, adopt, schedule, syncNow, configure, disconnect, status,
             _reset(){ snap = null; snapProfile = null; state = null; hooks = null; running = null; again = false; clearTimeout(timer); }};
root.RunSync = api;
if(typeof module!=="undefined") module.exports = api;
})(typeof window!=="undefined" ? window : globalThis);
