/* ランニング手帳 — 食事の記録（v2.24）。画面を使わない計算だけをここに置く。
   ブラウザでは window.RunFood、node（テスト）では require で使う。

   食事の記録（DB.meals の1件）：
     {date:"2026-12-25", time:"12:30"|null, kind:"昼食", items:[{name, kcal, protein, fat, carb, fiber, salt}], note, source:"manual"|"gemini"|"paste"}
   ・数値は「推定」。写真からAIが見積もった値は、量・油・調味料で大きく変わるので、本人が確認・直してから保存する。
   ・目標のカロリーや「摂りすぎ」の判定はしない。数字は事実として並べるだけ（極端な食事制限につながる表示を作らない）。
   ・写真そのものは保存しない（推定するときに使うだけ）。 */
(function(root){
"use strict";

const KINDS = ["朝食","昼食","夕食","間食","補給"];
const MAIN_KINDS = ["朝食","昼食","夕食"];
/* 項目：キー・見出し・単位・小数の桁・入力できる範囲（1品あたり） */
const FIELDS = [
  {key:"kcal",    label:"エネルギー",   unit:"kcal", dp:0, min:0, max:5000},
  {key:"protein", label:"たんぱく質",   unit:"g",    dp:1, min:0, max:300},
  {key:"fat",     label:"脂質",         unit:"g",    dp:1, min:0, max:300},
  {key:"carb",    label:"炭水化物",     unit:"g",    dp:1, min:0, max:800},
  {key:"fiber",   label:"食物繊維",     unit:"g",    dp:1, min:0, max:100},
  {key:"salt",    label:"食塩相当量",   unit:"g",    dp:1, min:0, max:50}
];
const KEYS = FIELDS.map(f=>f.key);
const round = (v, dp) => { const m = Math.pow(10, dp); return Math.round(v*m)/m; };

/* 数にする。「約250kcal」「12.5g」「1,200」のような文字も読む。読めなければ null */
function toNum(v){
  if(v==null || v==="") return null;
  if(typeof v === "number") return isFinite(v) ? v : null;
  const m = String(v).replace(/[,，]/g,"").replace(/[０-９．]/g, c=>c==="．"?".":String.fromCharCode(c.charCodeAt(0)-0xFEE0)).match(/-?\d+(?:\.\d+)?/);
  return m ? +m[0] : null;
}
/* 1品を整える：名前が空なら捨てる、数値は範囲内の数だけ残して丸める（範囲外・読めない値は null） */
function normalizeItem(it){
  if(!it || typeof it !== "object") return null;
  const name = String(it.name ?? "").trim().slice(0, 40);
  if(!name) return null;
  const out = {name};
  for(const f of FIELDS){
    const v = toNum(it[f.key]);
    out[f.key] = v!=null && v>=f.min && v<=f.max ? round(v, f.dp) : null;
  }
  return out;
}

/* ---------- 合計 ---------- */
/* 品の一覧の合計。値のない項目は足さない（0扱い）。has＝その項目に値のある品が1つでもあるか */
function sumItems(items){
  const t = {}, has = {};
  for(const k of KEYS){ t[k] = 0; has[k] = false; }
  for(const it of items||[]) for(const k of KEYS) if(it && it[k]!=null){ t[k] += it[k]; has[k] = true; }
  for(const f of FIELDS) t[f.key] = round(t[f.key], f.dp);
  return {...t, has};
}
const mealTotals = m => sumItems(m && m.items);
/* 1日の食事（meals：その日の記録の配列）の合計。ひととおり＝朝・昼・夕がそろっているか */
function dayTotals(meals){
  const all = [].concat(...(meals||[]).map(m=>m.items||[]));
  const kinds = new Set((meals||[]).map(m=>m.kind));
  return {...sumItems(all), meals:(meals||[]).length, complete: MAIN_KINDS.every(k=>kinds.has(k))};
}
/* たんぱく質・脂質・炭水化物が、合計のエネルギーの何%か（1g＝4・9・4kcal の目安で割合を出す）。材料がなければ null */
function pfcShare(t){
  if(!t || !t.has || !(t.has.protein || t.has.fat || t.has.carb)) return null;
  const p = (t.protein||0)*4, f = (t.fat||0)*9, c = (t.carb||0)*4, s = p+f+c;
  if(s <= 0) return null;
  return {protein: Math.round(p/s*100), fat: Math.round(f/s*100), carb: Math.round(c/s*100)};
}

/* ---------- 1週間（月〜日） ----------
   byDay：{ "2026-12-21": [meal, ...], ... }。
   平均は「朝・昼・夕がそろった日」だけで出す。1食だけの日を入れると、少なく出てしまうため。 */
function weekStats(byDay, days){
  const list = days.map(d=>({date:d, t:dayTotals(byDay[d]||[])}));
  const recorded = list.filter(x=>x.t.meals>0);
  const complete = recorded.filter(x=>x.t.complete);
  const avg = {};
  for(const f of FIELDS){
    const vs = complete.filter(x=>x.t.has[f.key]).map(x=>x.t[f.key]);
    avg[f.key] = vs.length ? round(vs.reduce((a,b)=>a+b,0)/vs.length, f.dp) : null;
  }
  return {recordedDays:recorded.length, completeDays:complete.length, avg, share: complete.length ? pfcShare({...avg, has:Object.fromEntries(KEYS.map(k=>[k, avg[k]!=null]))}) : null};
}

/* ---------- AIの回答（JSON）を読む ----------
   文章の中の ```json ... ``` か、最初の { ... } / [ ... ] を探して読む。
   {items:[{name, kcal, protein, fat, carb, fiber, salt}], note} か、品の配列そのもの。 */
function extractJson(text){
  const s = String(text||"");
  const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(s);
  const cands = [];
  if(fence) cands.push(fence[1]);
  const i = s.search(/[\[{]/);
  if(i >= 0){
    const open = s[i], close = open==="{" ? "}" : "]", j = s.lastIndexOf(close);
    if(j > i) cands.push(s.slice(i, j+1));
  }
  for(const c of cands){ try{ return JSON.parse(c.trim()); }catch(e){} }
  return null;
}
function parseEstimate(text){
  const j = extractJson(text);
  if(j == null) return {error:"読み取れませんでした。AIの回答のうち、{ から } までのかたまりをそのまま貼ってください。"};
  const rawItems = Array.isArray(j) ? j : (Array.isArray(j.items) ? j.items : null);
  if(!rawItems) return {error:"品目の一覧（items）が見つかりませんでした。"};
  const items = rawItems.map(normalizeItem).filter(Boolean).slice(0, 30);
  if(!items.length) return {error:"品目を読み取れませんでした。"};
  const note = !Array.isArray(j) && j.note ? String(j.note).trim().slice(0, 200) : "";
  return {items, note};
}

/* ---------- AIに写真を見て推定してもらう文章 ---------- */
const ESTIMATE_PROMPT = `この写真の食事について、品目ごとに、1人分として食べた量の栄養を推定してください。
・写真から量が分からないものは、ふつうの1人分を仮定し、仮定した量を品目名のあとに（）で書く（例：ごはん（茶碗1杯 150g））
・油・調味料・ソースなど写真に写りにくいものも、ふつうの量を見込む
・値は幅のある推定でよい。中央の値を1つだけ書く。わからない項目は null にする
・食事を減らす・控えるような助言はしない。評価や採点もしない
・返す形は、次のJSONだけ（説明の文章は不要）。エネルギーは kcal、ほかは g

{"items":[{"name":"品目名（仮定した量）","kcal":0,"protein":0,"fat":0,"carb":0,"fiber":0,"salt":0}],"note":"推定の前提や自信がないところを一言"}`;

/* Gemini に画像つきで推定してもらうときの1通目（gemini.js の history の形） */
const estimateTurn = (image, memo) => ({role:"user", text: ESTIMATE_PROMPT + (memo ? `\n\n本人のメモ：${String(memo).slice(0,200)}` : ""), images:[image]});

/* ---------- 文字にする ---------- */
const fmtKcal = v => v==null ? "—" : `${Math.round(v)}`;
function itemText(it){
  return `${it.name}${it.kcal!=null?` ${Math.round(it.kcal)}kcal`:""}`;
}
/* AIへの相談文用。期間の食事を、1日ごとの合計（朝昼夕がそろった日を明記）にする。数値はすべて推定 */
function consultText(byDay, days){
  const lines = [];
  for(const d of days){
    const ms = byDay[d]; if(!ms || !ms.length) continue;
    const t = dayTotals(ms);
    const bits = FIELDS.filter(f=>t.has[f.key]).map(f=>`${f.label} ${t[f.key]}${f.unit}`);
    lines.push({d, text:`${t.complete?"":"（朝・昼・夕のどれかが未記録）"}${bits.join("／")}｜${ms.map(m=>`${m.kind}：${(m.items||[]).map(itemText).join("・")}`).join("／")}`});
  }
  return lines;
}

const api = {KINDS, MAIN_KINDS, FIELDS, KEYS, ESTIMATE_PROMPT, toNum, normalizeItem, sumItems, mealTotals, dayTotals, pfcShare, weekStats, extractJson, parseEstimate, estimateTurn, fmtKcal, itemText, consultText};
if(typeof module !== "undefined" && module.exports) module.exports = api;
else root.RunFood = api;
})(typeof window !== "undefined" ? window : globalThis);
