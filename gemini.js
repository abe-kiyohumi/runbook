/* Gemini にこのサイトから直接聞く（本人の API キーで Gemini API だけを使う。2026-12-11 本人決定）。
   キーとモデル名はこの端末の localStorage（runbook.gemini.v1）にだけ保存する。
   記録データ（runbook.v1）とは別にしてあるので、同期・バックアップ・データの引っ越し・相談文には入らない。
   送り先は generativelanguage.googleapis.com だけ。ブラウザでは window.RunGemini、node（テスト）では require で使う。 */
(function(root){
"use strict";
const STORE = "runbook.gemini.v1";
const BASE = "https://generativelanguage.googleapis.com/v1beta";
const DEFAULT_MODEL = "gemini-2.5-flash";

/* ---------- 端末内の設定 ---------- */
function load(){ try{ return JSON.parse(root.localStorage.getItem(STORE)) || {}; }catch(e){ return {}; } }
function save(c){ try{ root.localStorage.setItem(STORE, JSON.stringify(c)); return true; }catch(e){ return false; } }
const status = () => { const c = load(); return {configured: !!c.key, model: c.model || DEFAULT_MODEL, keyTail: c.key ? c.key.slice(-4) : ""}; };
function configure(key, model){
  const c = load();
  if(key != null){ const k = cleanKey(key); if(k) c.key = k; }
  if(model) c.model = String(model).trim();
  if(!c.key) return "API キーを入れてください。";
  // キーの形は Google の都合で変わることがあるので、細かくは決めつけない（正しいかは「試しに聞く」で Google に確かめる）
  if(c.key.length < 20 || /[^\x21-\x7e]/.test(c.key)) return "API キーを読み取れませんでした。Google AI Studio の「API キー」の画面で、キーの横のコピーのボタンを押してから貼ってください。";
  return save(c) ? null : "この端末に保存できませんでした。";
}
/* 貼り付けたときに混ざりやすいもの（空白・改行・見えない文字・かぎかっこ・引用符・「key=」など）を取り除く */
function cleanKey(v){
  let k = String(v||"").normalize("NFKC").replace(/[\s\u200b-\u200d\u2060\ufeff]/g, "");
  k = k.replace(/^["'「『“‘]+|["'」』”’]+$/g, "");
  const m = k.match(/(?:key=|apikey[:=]|GEMINI_API_KEY=|GOOGLE_API_KEY=)([^&]+)/i);
  if(m) k = m[1];
  return k;
}
const clear = () => { try{ root.localStorage.removeItem(STORE); }catch(e){} };

/* ---------- 送る内容と、返ってきた内容 ---------- */
/* history：[{role:"user"|"model", text, images?:[{mime, data(base64)}]}]。続けて質問するときは、それまでのやりとりも一緒に送る。
   images は食事の写真など（画像を先に、文章をあとに並べる）。opts.json は、JSONで答えてもらうとき（ゆらぎの小さい設定にする） */
function buildRequest(history, opts){
  return {
    contents: history.map(h=>({role: h.role==="model" ? "model" : "user", parts: [...(h.images||[]).map(im=>({inlineData: {mimeType: im.mime, data: im.data}})), {text: String(h.text||"")}]})),
    generationConfig: opts && opts.json ? {temperature: 0.2, responseMimeType: "application/json"} : {temperature: 0.4},
  };
}
/* 返ってきた JSON から回答の文字を取り出す。取り出せなければ {error} */
function parseResponse(j){
  const c = j && j.candidates && j.candidates[0];
  const text = c && c.content && (c.content.parts||[]).map(p=>p.text||"").join("");
  if(text) return {text, cut: c.finishReason === "MAX_TOKENS"};
  if(j && j.promptFeedback && j.promptFeedback.blockReason) return {error: "Gemini が、この内容には答えられないと返しました。相談の内容や期間を変えて試してください。"};
  if(c && c.finishReason === "SAFETY") return {error: "Gemini が安全のため回答を止めました。相談の内容を変えて試してください。"};
  return {error: "Gemini から回答が返ってきませんでした。少し待ってからもう一度試してください。"};
}
/* うまくいかなかったときの説明（HTTP の状態と、返ってきたエラーの内容から） */
function errorMessage(status, body){
  const msg = String((body && body.error && (body.error.message || body.error.status)) || "");
  if(status === 400 && /api key|API_KEY/i.test(msg)) return "API キーが正しくないようです。設定で入れ直してください。";
  if(status === 400) return "Gemini が受け付けない内容でした。相談の期間を短くして試してください。";
  if(status === 401 || status === 403) return "この API キーでは使えませんでした。キーが有効か、Google AI Studio で確かめてください。";
  if(status === 404) return "選んだモデルが見つかりませんでした。設定で「使えるモデルを読み込む」を押して選び直してください。";
  if(status === 429 && noFreeQuota(body)) return "このモデルは無料の枠では使えません（上限が 0）。設定で「使えるモデルを読み込む」を押し、名前に flash が入ったモデルを選んでください。";
  if(status === 429){ const w = retrySeconds(body); return `使える回数・量の上限に達しました（無料の枠には1分・1日あたりの上限があります）。${w ? `${w}秒ほど待ってから` : "しばらく待ってから"}試してください。`; }
  if(status >= 500) return "Gemini 側が混み合っているか、一時的に使えません。少し待ってからもう一度試してください。";
  return `うまくいきませんでした（${status}）。少し待ってからもう一度試してください。`;
}
/* 429 のうち「無料の枠ではこのモデルの上限が 0」（＝無料では使えないモデル）かどうか */
function noFreeQuota(body){
  const msg = String((body && body.error && body.error.message) || "");
  return /limit:\s*0\b/i.test(msg);
}
/* 429 のときに Google が示す「あと何秒待てばよいか」 */
function retrySeconds(body){
  const ds = (body && body.error && body.error.details) || [];
  const r = ds.find(d=>/RetryInfo/.test(d["@type"]||""));
  const m = r && String(r.retryDelay||"").match(/([\d.]+)s/);
  if(m) return Math.ceil(+m[1]);
  const m2 = String((body && body.error && body.error.message) || "").match(/retry in ([\d.]+)s/i);
  return m2 ? Math.ceil(+m2[1]) : null;
}
/* モデルの一覧から、文章を作れるものを、速くて無料枠で使いやすい順（flash を先）に並べる */
function pickModels(list){
  const ms = ((list && list.models) || []).filter(m=>(m.supportedGenerationMethods||[]).includes("generateContent"))
    .map(m=>String(m.name||"").replace(/^models\//,"")).filter(n=>/^gemini-/.test(n) && !/embedding|aqa|tts|image|vision|live|audio/i.test(n));
  const score = n => (/flash/.test(n)?0:1)*10 + (/lite/.test(n)?1:0) + (/preview|exp/.test(n)?3:0);
  return ms.sort((a,b)=>score(a)-score(b) || b.localeCompare(a));
}

/* ---------- 送る ---------- */
async function call(path, opts){
  const c = load();
  if(!c.key) throw new Error("設定で Gemini の API キーを入れてください。");
  let res;
  try{ res = await root.fetch(`${BASE}/${path}`, {...opts, headers: {"x-goog-api-key": c.key, ...(opts && opts.body ? {"Content-Type":"application/json"} : {})}}); }
  catch(e){ if(e && e.name === "AbortError") throw e; throw new Error("通信できませんでした。電波のよいところで試してください。"); }
  let body = null; try{ body = await res.json(); }catch(e){}
  if(!res.ok){ const e = new Error(errorMessage(res.status, body)); e.status = res.status; e.detail = body && body.error && body.error.message || ""; e.noFree = res.status === 429 && noFreeQuota(body); throw e; }
  return body;
}
const generate = (model, history, signal, opts) => call(`models/${encodeURIComponent(model)}:generateContent`, {method:"POST", body: JSON.stringify(buildRequest(history, opts)), signal});
/* history を送って回答の文字を返す。
   選んだモデルが見つからない・使えない（404。古くなって終わったモデルなど）ときは、このキーで使えるモデルを順に試し、
   使えたモデルに自動で切り替えて保存する（結果の switchedTo に新しいモデル名） */
async function ask(history, signal, opts){
  const cur = status().model;
  let j, switchedTo = null;
  try{ j = await generate(cur, history, signal, opts); }
  catch(e){
    // 見つからない（404）か、無料の枠では使えない（429・上限0）ときは、ほかのモデルを試す
    if(e.status !== 404 && !e.noFree) throw e;
    let list = [];
    try{ list = (await listModels()).filter(m=>m !== cur); }catch(e2){ throw e; }
    let last = e;
    for(const m of list.slice(0, 6)){
      try{ j = await generate(m, history, signal, opts); switchedTo = m; break; }
      catch(e3){ last = e3; if(e3.status !== 404 && e3.status !== 400 && e3.status !== 403 && !e3.noFree) throw e3; }
    }
    if(!switchedTo){ const err = new Error(list.length ? `このキーで使えるモデルが見つかりませんでした（${Math.min(list.length,6)}個試しました）。Google AI Studio でキーが有効か確かめてください。` : last.message); err.status = last.status; err.detail = last.detail; throw err; }
    configure(null, switchedTo);
  }
  const r = parseResponse(j);
  if(r.error) throw new Error(r.error);
  return {...r, switchedTo};
}
async function listModels(){ return pickModels(await call("models?pageSize=200", {method:"GET"})); }

/* ---------- 回答の表示（太字・見出し・箇条書き・コードブロックだけを読みやすくする。ほかは文字のまま） ---------- */
const escH = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function answerHtml(text){
  const out = []; let code = null;
  const inline = s => escH(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>");
  for(const line of String(text||"").replace(/\r\n?/g,"\n").split("\n")){
    if(/^\s*```/.test(line)){ if(code){ out.push(`<pre class="ai-code">${escH(code.join("\n"))}</pre>`); code = null; } else code = []; continue; }
    if(code){ code.push(line); continue; }
    let m;
    if((m = line.match(/^\s*#{1,6}\s+(.*)$/))) out.push(`<div class="ai-h">${inline(m[1])}</div>`);
    else if((m = line.match(/^\s*[-*・]\s+(.*)$/))) out.push(`<div class="ai-li">・${inline(m[1])}</div>`);
    else if(!line.trim()) out.push(`<div class="ai-sp"></div>`);
    else out.push(`<div>${inline(line)}</div>`);
  }
  if(code) out.push(`<pre class="ai-code">${escH(code.join("\n"))}</pre>`);
  return out.join("");
}

const api = {noFreeQuota, retrySeconds, STORE, DEFAULT_MODEL, status, configure, cleanKey, clear, buildRequest, parseResponse, errorMessage, pickModels, ask, listModels, answerHtml};
if(typeof module !== "undefined" && module.exports) module.exports = api;
else root.RunGemini = api;
})(typeof window !== "undefined" ? window : globalThis);
