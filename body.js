/* 体の記録（体重・体組成）。ロードマップ①：INSMART Health などの体重計アプリの書き出しファイルの読み込みと、推移の計算。
   ファイルは端末の中だけで読み、どこにも送らない。ブラウザでは window.RunBody、node（テスト）では require で使う。
   体の記録は DB.body["YYYY-MM-DD"] = {weight, bodyFat, ...}。項目の追加は後方互換（ない項目はそのまま）。 */
(function(root){
"use strict";
const isNum = v => typeof v === "number" && isFinite(v);
const pad = n => String(n).padStart(2,"0");

/* ---------- 項目 ----------
   key：保存名、label：画面の名前、unit：単位、min/max：これを外れた値は読み違いとして取り込まない、
   dp：小数の桁、names：書き出しファイルの列名（日本語・英語・中国語。小文字にして部分一致で探す） */
const FIELDS = [
  {key:"weight",      label:"体重",        unit:"kg",   min:20,  max:250,  dp:1, names:["体重","weight","body weight","体重(kg)"]},
  {key:"bodyFat",     label:"体脂肪率",    unit:"%",    min:2,   max:70,   dp:1, names:["体脂肪率","体脂肪","body fat","bodyfat","fat rate","fat%","体脂率","脂肪率"]},
  {key:"bmi",         label:"BMI",         unit:"",     min:10,  max:60,   dp:1, names:["bmi"]},
  {key:"fatKg",       label:"体脂肪量",    unit:"kg",   min:1,   max:150,  dp:1, names:["体脂肪量","脂肪量","fat mass","body fat mass","脂肪重量"]},
  {key:"leanKg",      label:"除脂肪体重",  unit:"kg",   min:15,  max:200,  dp:1, names:["除脂肪体重","除脂肪量","lean body mass","fat-free mass","fat free mass","去脂体重"]},
  {key:"muscleKg",    label:"筋肉量",      unit:"kg",   min:10,  max:150,  dp:1, names:["筋肉量","muscle mass","muscle","肌肉量","肌肉"]},
  {key:"skMusclePct", label:"骨格筋率",    unit:"%",    min:10,  max:70,   dp:1, names:["骨格筋率","骨格筋","skeletal muscle","骨骼肌"]},
  {key:"waterPct",    label:"体水分率",    unit:"%",    min:20,  max:80,   dp:1, names:["体水分率","体水分","水分率","water","body water","水分"]},
  {key:"boneKg",      label:"骨量",        unit:"kg",   min:0.5, max:10,   dp:1, names:["骨量","推定骨量","bone mass","bone","骨盐量"]},
  {key:"visceralFat", label:"内臓脂肪レベル", unit:"",  min:1,   max:60,   dp:1, names:["内臓脂肪","visceral fat","visceral","内脏脂肪"]},
  {key:"bmr",         label:"基礎代謝",    unit:"kcal", min:600, max:4000, dp:0, names:["基礎代謝","bmr","basal metabolic","basal metabolism","基础代谢"]},
  {key:"proteinPct",  label:"タンパク質率", unit:"%",   min:5,   max:40,   dp:1, names:["タンパク質","たんぱく質","蛋白質","protein","蛋白质"]},
  {key:"subFatPct",   label:"皮下脂肪率",  unit:"%",    min:2,   max:60,   dp:1, names:["皮下脂肪","subcutaneous fat","subcutaneous"]},
  {key:"bodyAge",     label:"体内年齢",    unit:"歳",   min:10,  max:100,  dp:0, names:["体内年齢","体年齢","body age","metabolic age","身体年龄"]},
];
const BY_KEY = Object.fromEntries(FIELDS.map(f=>[f.key, f]));
const DATE_NAMES = ["日時","日付","測定日","計測日","date","time","時間","時刻","测量时间","日期"];
// 長い名前から先に当てる（「体脂肪率」と「皮下脂肪率」、「骨格筋」と「筋肉」などの取り違えを防ぐ）
const NAME_LIST = FIELDS.flatMap(f=>f.names.map(n=>({n:n.toLowerCase(), key:f.key}))).sort((a,b)=>b.n.length-a.n.length);
const roundTo = (v, dp) => { const m = Math.pow(10, dp); return Math.round(v*m)/m; };
// 内臓脂肪レベルと BMI は「6」「20.5」のように、余分な「.0」を付けない
const fmtVal = (key, v) => { const f = BY_KEY[key]; if(!f || !isNum(v)) return "—"; return `${f.unit ? v.toFixed(f.dp) : String(roundTo(v, f.dp))}${f.unit}`; };

/* ---------- 表の読み込み（CSV / TSV / テキスト） ---------- */
function parseTable(text){
  text = String(text||"").replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const head = text.split("\n").slice(0, 5).join("\n");
  const count = c => (head.match(new RegExp(c==="\t"?"\\t":c==="|"?"\\|":c, "g"))||[]).length;
  const delim = ["\t", ",", ";", "|"].map(c=>[c, count(c)]).sort((a,b)=>b[1]-a[1])[0];
  const d = delim[1] ? delim[0] : ",";
  const rows = []; let row = [], cell = "", q = false;
  for(let i=0;i<text.length;i++){
    const c = text[i];
    if(q){ if(c==='"'){ if(text[i+1]==='"'){ cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if(c==='"' && cell==="") { q = true; continue; }
    if(c===d){ row.push(cell); cell = ""; continue; }
    if(c==="\n"){ row.push(cell); rows.push(row); row = []; cell = ""; continue; }
    cell += c;
  }
  if(cell!=="" || row.length){ row.push(cell); rows.push(row); }
  return rows.map(r=>r.map(s=>s.trim())).filter(r=>r.some(s=>s!==""));
}

/* ---------- Excel（.xlsx）の読み込み ----------
   files：zip を展開した {パス: Uint8Array}（fflate.unzipSync の結果）。最初のシートだけを読む */
function xlsxRows(files){
  const dec = new TextDecoder("utf-8");
  const txt = p => files[p] ? dec.decode(files[p]) : "";
  const unx = s => s.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(+n)).replace(/&amp;/g,"&");
  const shared = [];
  const ss = txt("xl/sharedStrings.xml");
  for(const m of ss.matchAll(/<si>([\s\S]*?)<\/si>/g)) shared.push(unx([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x=>x[1]).join("")));
  const sheetPath = Object.keys(files).filter(p=>/^xl\/worksheets\/sheet\d+\.xml$/.test(p)).sort((a,b)=>parseInt(a.match(/\d+/)[0])-parseInt(b.match(/\d+/)[0]))[0];
  if(!sheetPath) return [];
  const col = ref => { let n = 0; for(const ch of ref.replace(/\d+/g,"")) n = n*26 + (ch.charCodeAt(0)-64); return n-1; };
  const rows = [];
  for(const rm of txt(sheetPath).matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)){
    const row = [];
    for(const cm of rm[1].matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
      const at = cm[1], inner = cm[2]||"";
      const ref = (at.match(/r="([A-Z]+\d+)"/)||[])[1];
      const t = (at.match(/t="(\w+)"/)||[])[1];
      const sv = (inner.match(/<v>([\s\S]*?)<\/v>/)||[])[1];
      let v = "";
      if(t==="s") v = shared[+sv] ?? "";
      else if(t==="inlineStr") v = unx([...inner.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x=>x[1]).join(""));
      else if(sv!=null) v = unx(sv);
      const i = ref ? col(ref) : row.length;
      while(row.length < i) row.push("");
      row[i] = String(v).trim();
    }
    if(row.some(s=>s!=="")) rows.push(row);
  }
  return rows;
}

/* ---------- 列名の対応づけ ---------- */
// 目標・標準などの列は、記録ではないので読まない
const SKIP_HEADER = /標準|目標|理想|基準|standard|target|ideal|goal|标准|目标/i;
function matchField(h){
  const s = String(h||"").toLowerCase().replace(/\s+/g," ").trim();
  if(!s || SKIP_HEADER.test(s)) return null;
  const pct = /率|%|％|percent|rate/.test(s);
  // kg の項目に「率」「%」の列を当てない（「筋肉率」を筋肉量として読まない）。その逆も同じ
  const hit = NAME_LIST.find(x=>s.includes(x.n) && (BY_KEY[x.key].unit==="kg" ? !pct : BY_KEY[x.key].unit==="%" ? !/\bkg\b|（kg）|\(kg\)|量/.test(s) || /率|%/.test(s) : true));
  return hit ? hit.key : null;
}
const isDateHeader = h => { const s = String(h||"").toLowerCase(); return DATE_NAMES.some(n=>s.includes(n)); };
const isTimeOnly = h => /^(時刻|時間|time|测量时间)$/i.test(String(h||"").trim());
/* 見出しの行を探して、どの列が何の項目かを決める。見つからなければ null */
function mapHeaders(rows){
  for(let r=0; r<Math.min(rows.length, 15); r++){
    const hs = rows[r], cols = {}; let date = -1, time = -1;
    hs.forEach((h,i)=>{
      const k = matchField(h);
      if(k){ if(cols[k]==null) cols[k] = {i, scale: unitScale(h, k)}; return; }
      if(!isDateHeader(h)) return;
      if(date<0) date = i; else if(time<0) time = i;
    });
    // 「時刻」の列が「日付」の列より先にあったときは入れかえる
    if(time>=0 && isTimeOnly(hs[date]) && !isTimeOnly(hs[time])) [date, time] = [time, date];
    if(time>=0 && !isTimeOnly(hs[time])) time = -1;
    if(date>=0 && Object.keys(cols).length) return {row:r, date, time, cols};
  }
  return null;
}
// 列名に書かれた単位から kg への倍率を決める（lb・斤）。体重・筋肉量・骨量だけ
function unitScale(h, key){
  if(!["weight","muscleKg","boneKg"].includes(key)) return 1;
  const s = String(h||"").toLowerCase();
  if(/\blbs?\b|ポンド/.test(s)) return 0.45359237;
  if(/斤/.test(s)) return 0.5;
  return 1;
}

/* ---------- 日時と数値 ---------- */
/* 文字の日時、または Excel の日付の数値 → {date:"YYYY-MM-DD"（朝5時区切り）, hm:"HH:MM", sortKey}。読めなければ null */
function parseWhen(s, timeCell){
  let str = String(s??"").trim();
  if(timeCell) str += " " + String(timeCell).trim();
  let y, mo, d, h = 12, mi = 0, noTime = true;
  const serial = /^\d{5}(\.\d+)?$/.test(String(s??"").trim()) ? Number(String(s).trim()) : null;
  if(serial!=null){
    // Excel の日付（1900年方式）。1日 = 1。時刻は小数部分
    const ms = Math.round((serial - 25569) * 864e5);
    const dt = new Date(ms);
    y = dt.getUTCFullYear(); mo = dt.getUTCMonth()+1; d = dt.getUTCDate();
    if(serial % 1){ h = dt.getUTCHours(); mi = dt.getUTCMinutes(); noTime = false; }
    if(timeCell){ const tm = String(timeCell).match(/(\d{1,2}):(\d{2})/); if(tm){ h = +tm[1]; mi = +tm[2]; noTime = false; } }
  } else {
    let m = str.match(/(\d{4})\s*[\/\-.年]\s*(\d{1,2})\s*[\/\-.月]\s*(\d{1,2})/);
    if(m){ y = +m[1]; mo = +m[2]; d = +m[3]; }
    else if((m = str.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/))){
      // 月/日/年 か 日/月/年。13以上の数がある側を日とみる。どちらとも取れるときは 月/日/年
      const a = +m[1], b = +m[2]; y = +m[3];
      if(a > 12){ d = a; mo = b; } else { mo = a; d = b; }
    } else return null;
    const rest = str.slice((m.index||0) + m[0].length);
    const t = rest.match(/(\d{1,2})\s*[:時]\s*(\d{2})/);
    if(t){ h = +t[1]; mi = +t[2]; noTime = false;
      if(/pm|午後/i.test(rest) && h < 12) h += 12;
      if(/am|午前/i.test(rest) && h === 12) h = 0;
    }
  }
  if(!(y>=2000 && y<=2100 && mo>=1 && mo<=12 && d>=1 && d<=31 && h<24 && mi<60)) return null;
  const base = Date.UTC(y, mo-1, d);
  const shifted = new Date(base + (h<5 && !noTime ? -864e5 : 0)); // 朝5時より前の測定は前日の記録にする
  const date = `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth()+1)}-${pad(shifted.getUTCDate())}`;
  return {date, hm: noTime ? "" : `${pad(h)}:${pad(mi)}`, sortKey: `${y}-${pad(mo)}-${pad(d)} ${pad(h)}:${pad(mi)}`};
}
/* "65.2kg"・"18,5 %"・"--" などから数値を取り出す。読めなければ null */
function parseNum(s){
  const t = String(s??"").trim();
  if(!t || /^[-–—]+$/.test(t)) return null;
  const m = t.replace(/(\d),(\d{1,2})(?!\d)/, "$1.$2").replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
}

/* ---------- 書き出しファイル全体を読む ----------
   rows：表の行（parseTable / xlsxRows の結果）。
   結果：{map, days:{日付:{項目:値}}, measured:{日付:"HH:MM"}, rows:読めた行数, skipped:読めなかった行数, outOfRange:範囲外で捨てた値の数, from, to}
   同じ日に何回も測ったときは、その日いちばん早い測定（朝の測定）を使う */
function readRows(rows){
  const map = mapHeaders(rows);
  if(!map) return {map:null, days:{}, measured:{}, rows:0, skipped:0, outOfRange:0, from:null, to:null};
  const best = {}; let ok = 0, skipped = 0, outOfRange = 0;
  for(const r of rows.slice(map.row+1)){
    const w = parseWhen(r[map.date], map.time>=0 ? r[map.time] : null);
    if(!w){ skipped++; continue; }
    const vals = {};
    for(const [k, c] of Object.entries(map.cols)){
      let v = parseNum(r[c.i]);
      if(v==null) continue;
      v = roundTo(v * c.scale, BY_KEY[k].dp);
      if(v < BY_KEY[k].min || v > BY_KEY[k].max){ outOfRange++; continue; }
      vals[k] = v;
    }
    if(!Object.keys(vals).length){ skipped++; continue; }
    ok++;
    const cur = best[w.date];
    if(!cur || w.sortKey < cur.sortKey) best[w.date] = {sortKey:w.sortKey, hm:w.hm, vals};
  }
  const days = {}, measured = {};
  for(const [k, b] of Object.entries(best)){ days[k] = b.vals; if(b.hm) measured[k] = b.hm; }
  const keys = Object.keys(days).sort();
  return {map, days, measured, rows:ok, skipped, outOfRange, from:keys[0]||null, to:keys[keys.length-1]||null};
}

/* 取り込みの下見：今の体の記録と比べて、新しい日・値が変わる日を数える。値は変えない */
function planImport(res, body){
  const add = [], change = [], same = [];
  for(const [k, v] of Object.entries(res.days)){
    const cur = (body||{})[k];
    if(!cur || !FIELDS.some(f=>isNum(cur[f.key]))){ add.push(k); continue; }
    if(Object.entries(v).some(([f,x])=>cur[f]!==x)) change.push(k); else same.push(k);
  }
  return {add:add.sort(), change:change.sort(), same:same.length};
}
/* 取り込む。書き出しファイルにある項目だけを上書きし、ほかの項目（安静時心拍・睡眠など）は残す */
function applyImport(res, body){
  for(const [k, v] of Object.entries(res.days)) body[k] = {...(body[k]||{}), ...v};
  return body;
}

/* ---------- 推移 ---------- */
const dayNum = k => { const [y,m,d] = String(k).split("-").map(Number); return Date.UTC(y,m-1,d)/864e5; };
const keyOf = n => { const d = new Date(n*864e5); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`; };
/* 項目の値を日付順に [{date, y}] で */
function series(body, field, from, to){
  return Object.entries(body||{}).filter(([k,v])=>v && isNum(v[field]) && (!from || k>=from) && (!to || k<=to))
    .sort((a,b)=>a[0].localeCompare(b[0])).map(([k,v])=>({date:k, y:v[field]}));
}
/* 7日間の平均（その日を含む過去7日に測った値の平均）。1日ごとの上下（水分・食事）をならして傾向を見る */
function rolling(points, days){
  const n = days || 7;
  return points.map(p=>{ const e = dayNum(p.date), w = points.filter(q=>{ const x = dayNum(q.date); return x<=e && x>e-n; });
    return {date:p.date, y: w.reduce((a,q)=>a+q.y,0)/w.length, n:w.length}; });
}
/* 数週間の傾向：直近7日の平均と、weeks 週前の7日の平均の差。どちらかの7日に測定が2回未満なら null（単週で断定しない） */
function trend(body, field, today, weeks){
  const w = weeks || 4, t = dayNum(today);
  const avgIn = (a, b) => { const v = series(body, field, keyOf(a), keyOf(b)).map(p=>p.y); return v.length>=2 ? {avg: v.reduce((x,y)=>x+y,0)/v.length, n:v.length} : null; };
  const now = avgIn(t-6, t), before = avgIn(t-6-7*w, t-7*w);
  if(!now || !before) return null;
  return {now: now.avg, before: before.avg, diff: now.avg - before.avg, weeks: w};
}
/* 記録がある項目（多い順ではなく、FIELDS の順） */
const fieldsWithData = body => FIELDS.filter(f=>Object.values(body||{}).some(v=>v && isNum(v[f.key])));
/* 1日分の体組成の短い説明（画面・AIへの相談文用） */
function bits(b){
  if(!b) return [];
  return FIELDS.filter(f=>isNum(b[f.key])).map(f=>`${f.label} ${fmtVal(f.key, b[f.key])}`);
}

const api = {FIELDS, BY_KEY, parseTable, xlsxRows, mapHeaders, matchField, parseWhen, parseNum, readRows, planImport, applyImport, series, rolling, trend, fieldsWithData, bits, fmtVal};
if(typeof module !== "undefined" && module.exports) module.exports = api;
else root.RunBody = api;
})(typeof window !== "undefined" ? window : globalThis);
