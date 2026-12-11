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
  {key:"weight",      label:"体重",        unit:"kg",   min:20,  max:250,  dp:2, names:["体重","weight","body weight","体重(kg)"]},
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
  {key:"musclePct",   label:"筋肉率",      unit:"%",    min:20,  max:98,   dp:1, names:["筋肉率","musrate","muscle rate","肌肉率"]},
  {key:"skMuscleKg",  label:"骨格筋量",    unit:"kg",   min:5,   max:100,  dp:1, names:["骨格筋量","skeletal muscle mass","骨骼肌量"]},
  {key:"obesityLevel",label:"肥満レベル",  unit:"",     min:5,   max:80,   dp:1, names:["肥満レベル","肥満度","obesity","肥胖"]},
  {key:"bodyScore",   label:"ボディスコア", unit:"点",  min:1,   max:100,  dp:0, names:["ボディスコア","body score","身体得分"]},
];
/* 文字の項目（体重計アプリの判定。数値ではないのでグラフにはしない） */
const TEXT_FIELDS = [
  {key:"bodyType",     label:"ボディタイプ", names:["ボディタイプ","体型","body type","体型"]},
  {key:"healthRating", label:"健康評価",     names:["健康評価","health"]},
];
const BY_KEY = Object.fromEntries([...FIELDS, ...TEXT_FIELDS].map(f=>[f.key, f]));
const DATE_NAMES = ["日時","日付","測定日","計測日","date","time","時間","時刻","测量时间","日期"];
// 長い名前から先に当てる（「体脂肪率」と「皮下脂肪率」、「骨格筋」と「筋肉」などの取り違えを防ぐ）
const NAME_LIST = FIELDS.flatMap(f=>f.names.map(n=>({n:n.toLowerCase(), key:f.key}))).sort((a,b)=>b.n.length-a.n.length);
const roundTo = (v, dp) => { const m = Math.pow(10, dp); return Math.round(v*m)/m; };
// 小数は記録された桁まで（52.95kg は 52.95kg、60kg は 60.0kg）。内臓脂肪レベルと BMI は「6」「20.5」のように余分な「.0」を付けない
const decimals = v => { const m = String(v).match(/\.(\d+)/); return m ? m[1].length : 0; };
const fmtVal = (key, v) => { const f = BY_KEY[key]; if(!f) return "—"; if(f.dp==null) return v ? String(v) : "—"; if(!isNum(v)) return "—";
  const x = roundTo(v, f.dp); return `${f.unit ? x.toFixed(Math.min(f.dp, Math.max(f.dp?1:0, decimals(x)))) : String(x)}${f.unit}`; };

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
  return [...FIELDS.filter(f=>isNum(b[f.key])).map(f=>`${f.label} ${fmtVal(f.key, b[f.key])}`),
    ...TEXT_FIELDS.filter(f=>b[f.key]).map(f=>`${f.label} ${b[f.key]}`)];
}

/* ---------- 体重計アプリの「データの比較」画面のスクショ（INSMART Health） ----------
   左に項目名、右に2回分（または1回分）の測定の値が並ぶ表。上の見出しに測定の日時。
   画面の項目の並び（上から）。key:null は記録しない行（標準体重・増減の目安）。dec：画面に出る小数の桁 */
const SHOT_ROWS = [
  ["weight","体重(kg)",2], ["bmi","BMI",1], ["bodyFat","脂肪率(%)",1], ["muscleKg","筋肉量(kg)",1], ["waterPct","体水分率(%)",1],
  ["visceralFat","内臓脂肪",1], ["boneKg","骨量(kg)",1], ["bmr","基礎代謝(Kcal)",1], ["proteinPct","タンパク質(%)",1], ["subFatPct","皮下脂肪率(%)",1],
  ["obesityLevel","肥満レベル",1], ["bodyType","ボディタイプ",null], ["leanKg","除脂肪体重(kg)",1], [null,"標準体重(kg)",1], ["bodyAge","体年齢",0],
  ["musclePct","MusRate_name(%)",1], ["skMusclePct","骨格筋(%)",1], ["bodyScore","ボディスコア",0], ["fatKg","体脂肪量(kg)",1], ["skMuscleKg","骨格筋量(kg)",1],
  [null,"体脂肪量増減目安(kg)",1], [null,"筋肉量増減目安(kg)",1], [null,"体重増減目安(kg)",1], ["healthRating","健康評価",null],
].map(([key, label, dec])=>({key, label, dec, c:compactLabel(label)}));
function compactLabel(t){ return String(t||"").replace(/\s+/g,"").replace(/[（(].*?[)）]/g,"").replace(/_name/i,"").toLowerCase(); }
// 文字の重なり（読み違いに強いように、1文字ずつの一致で比べる）。0〜1
function similar(a, b){
  if(!a || !b) return 0;
  const bs = [...b]; let hit = 0;
  for(const ch of a){ const i = bs.indexOf(ch); if(i>=0){ hit++; bs.splice(i,1); } }
  return 2*hit/([...a].length + [...b].length);
}
// 語を行にまとめる（縦の位置が近い語どうし）
function linesOf(words){
  const ws = words.filter(w=>w && String(w.t||"").trim()).map(w=>({...w, t:String(w.t).trim(), yc:(w.y0+w.y1)/2, h:Math.max(1,w.y1-w.y0)})).sort((a,b)=>a.yc-b.yc);
  const out = [];
  for(const w of ws){
    const L = out[out.length-1];
    if(L && Math.abs(w.yc-L.yc) <= Math.max(8, 0.6*Math.min(L.h, w.h))){ L.ws.push(w); L.yc = L.ws.reduce((a,x)=>a+x.yc,0)/L.ws.length; L.h = Math.max(L.h, w.h); }
    else out.push({ws:[w], yc:w.yc, h:w.h});
  }
  out.forEach(L=>L.ws.sort((a,b)=>a.x0-b.x0));
  return out;
}
/* 見出しの日時を読む。words：見出しの部分の語（位置は元の画像の位置に直したもの）。
   左から順に [{date, hm, sortKey, x:列の中心}] */
function shotHeader(words){
  const ds = [], ts = [];
  for(const w of words||[]){
    const t = String(w.t||"").replace(/[OoＯ]/g,"0").replace(/[lI|]/g,"1");
    const d = t.match(/(20\d\d)\D?(\d{1,2})\D?(\d{1,2})/), h = t.match(/(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?/);
    if(d && !/:/.test(t)) ds.push({w, y:+d[1], m:+d[2], d:+d[3]});
    else if(h) ts.push({w, h:+h[1], mi:+h[2]});
  }
  const cx = w => (w.x0+w.x1)/2;
  ds.sort((a,b)=>cx(a.w)-cx(b.w));
  return ds.map(d=>{
    // 日付の真下にある時刻を組にする
    const t = ts.filter(t=>Math.abs(cx(t.w)-cx(d.w)) < Math.max(80, (d.w.x1-d.w.x0))).sort((a,b)=>a.w.y0-b.w.y0)[0];
    const when = parseWhen(`${d.y}-${pad(d.m)}-${pad(d.d)}${t?` ${pad(t.h)}:${pad(t.mi)}`:""}`);
    return when ? {...when, x:cx(d.w)} : null;
  }).filter(Boolean);
}
/* 表の部分を読む。words：画面全体の語、W：画像の幅、header：shotHeader の結果（読めなければ []）。
   結果：{cols:[{date, hm, sortKey}|null, ...], rows:[{key, label, vals:[値, ...], raw:[読んだ文字, ...]}]} */
function parseShot(words, W, header){
  const lines = linesOf(words);
  // 項目名の列の右端。見出しの日付があれば、いちばん左の日付の列と項目名の間
  const centers0 = (header||[]).map(h=>h.x);
  const labelEdge = centers0.length ? Math.min(W*0.42, centers0[0] - W*0.12) : W*0.36;
  // 値の列の中心：見出しから。なければ、数字の語の位置を2つに分ける
  let centers = centers0.slice(0, 2);
  if(!centers.length){
    const xs = lines.flatMap(L=>L.ws.filter(w=>w.x0>=labelEdge && /\d/.test(w.t)).map(w=>(w.x0+w.x1)/2)).sort((a,b)=>a-b);
    if(!xs.length) return {cols:[], rows:[]};
    let gap = 0, at = -1; for(let i=1;i<xs.length;i++) if(xs[i]-xs[i-1] > gap){ gap = xs[i]-xs[i-1]; at = i; }
    centers = gap > W*0.15 ? [xs.slice(0,at), xs.slice(at)].map(a=>a.reduce((x,y)=>x+y,0)/a.length) : [xs.reduce((x,y)=>x+y,0)/xs.length];
  }
  const nearest = x => centers.reduce((b,c,i)=>Math.abs(x-c) < Math.abs(x-centers[b]) ? i : b, 0);
  // 行ごとに、項目名と各列の語に分ける
  const cand = [];
  for(const L of lines){
    const lab = L.ws.filter(w=>w.x1 <= labelEdge + 4).map(w=>w.t).join("");
    const cols = centers.map(()=>[]);
    for(const w of L.ws.filter(w=>w.x0 > labelEdge)) cols[nearest((w.x0+w.x1)/2)].push(w);
    if(!cols.some(c=>c.length)) continue;
    if(/データ名|20\d\d-\d/.test(lab + cols.flat().map(w=>w.t).join(""))) continue; // 見出しの行
    cand.push({lab, c:compactLabel(lab), cols});
  }
  // 項目名を画面の並びに当てる：まず似ている名前で（上から順に、並びが逆にならないように）
  const idx = cand.map(()=>-1); let last = -1;
  cand.forEach((r,i)=>{
    let best = -1, bs = 0;
    SHOT_ROWS.forEach((x,j)=>{ if(j<=last) return; const v = similar(r.c, x.c) - (j-last-1)*0.02; if(v > bs){ bs = v; best = j; } });
    if(best>=0 && bs >= 0.6){ idx[i] = best; last = best; }
  });
  // 名前が読めなかった行：前後の行の並びから決める（前の行の次の項目）
  for(let i=0;i<cand.length;i++){
    if(idx[i]>=0) continue;
    const prev = i>0 ? idx[i-1] : -1;
    let k = i+1; while(k<cand.length && idx[k]<0) k++;
    const next = k<cand.length ? idx[k] : SHOT_ROWS.length;
    if(prev+1 < next && (next - prev) === (k - i + 1)) idx[i] = prev+1;
  }
  const rows = [];
  cand.forEach((r,i)=>{
    if(idx[i]<0) return;
    const def = SHOT_ROWS[idx[i]];
    if(!def.key) return;
    const f = BY_KEY[def.key];
    const raw = r.cols.map(ws=>ws.map(w=>w.t).join(" "));
    const vals = r.cols.map(ws=>{
      if(def.dec==null){ // 文字の項目（判定の言葉。増減の矢印は付かない）：語をつなぐ
        const t = ws.map(w=>w.t).join("").replace(/\s+/g,"").replace(/[▲▼△▽]/g,"");
        return t && !/\d/.test(t) ? t.slice(0, 20) : null;
      }
      // 数字の項目：いちばん右の数字の語（左にある増減の矢印を読み違えた語を避ける）
      const w = [...ws].reverse().find(w=>/\d/.test(w.t));
      if(!w) return null;
      const m = w.t.replace(/,/g,".").match(/-?\d+(\.\d+)?/);
      if(!m) return null;
      let v = Number(m[0]);
      if(!m[1] && def.dec) v = v / Math.pow(10, def.dec); // 小数点が消えた（578 → 57.8）
      v = roundTo(v, f.dp);
      return v>=f.min && v<=f.max ? v : null;
    });
    rows.push({key:def.key, label:f.label, vals, raw});
  });
  const cols = centers.map((_,i)=>(header||[])[i] ? {date:header[i].date, hm:header[i].hm, sortKey:header[i].sortKey} : null);
  return {cols, rows};
}
/* 読み取った表を、測定ごとの記録 [{when, vals:{項目:値}}] にする */
function shotRecords(shot){
  return shot.cols.map((when,i)=>{ const vals = {}; for(const r of shot.rows) if(r.vals[i]!=null) vals[r.key] = r.vals[i]; return {when, vals}; });
}

/* ---------- スクショの読み取り（ブラウザだけ） ----------
   worker：Tesseract の worker。画面全体を読み、見出し（日時）は灰色で小さいので切り出して拡大・濃くして読み直す */
function wordsOf(data, sx, sy, k){
  const out = [], push = w => { if(w.text && w.text.trim()) out.push({t:w.text, x0:w.bbox.x0/k+sx, x1:w.bbox.x1/k+sx, y0:w.bbox.y0/k+sy, y1:w.bbox.y1/k+sy}); };
  if(data && data.blocks && data.blocks.length){ for(const b of data.blocks) for(const p of b.paragraphs||[]) for(const l of p.lines||[]) for(const w of l.words||[]) push(w); }
  else for(const w of (data && data.words) || []) push(w);
  return out;
}
async function readShot(worker, file){
  const bmp = await createImageBitmap(file);
  const scale = bmp.width > 1400 ? 1200/bmp.width : 1;
  const W = Math.round(bmp.width*scale), H = Math.round(bmp.height*scale);
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d", {willReadFrequently:true}); g.fillStyle = "#fff"; g.fillRect(0,0,W,H); g.drawImage(bmp, 0, 0, W, H);
  const words = wordsOf((await worker.recognize(c)).data, 0, 0, 1);
  // 見出しの範囲：「データ名」の行、なければ最初の「体重」の行の上
  const ls = linesOf(words);
  const hd = ls.find(L=>/デー|データ/.test(L.ws.map(w=>w.t).join("")));
  const first = ls.find(L=>/体重/.test(L.ws.map(w=>w.t).join("")));
  let y0, y1;
  if(hd){ y0 = Math.max(0, Math.min(...hd.ws.map(w=>w.y0)) - 60); y1 = Math.min(H, Math.max(...hd.ws.map(w=>w.y1)) + 60); }
  else if(first){ y1 = Math.max(10, Math.min(...first.ws.map(w=>w.y0)) - 4); y0 = Math.max(0, y1 - 400); }
  else { y0 = 0; y1 = Math.round(H*0.15); }
  const k = 2, hc = document.createElement("canvas"); hc.width = W*k; hc.height = (y1-y0)*k;
  const hg = hc.getContext("2d", {willReadFrequently:true}); hg.drawImage(c, 0, y0, W, y1-y0, 0, 0, W*k, (y1-y0)*k);
  const img = hg.getImageData(0,0,hc.width,hc.height), d = img.data;
  for(let i=0;i<d.length;i+=4){ const v = (d[i]+d[i+1]+d[i+2])/3; const o = v >= 232 ? 255 : Math.round(v*0.45); d[i]=d[i+1]=d[i+2]=o; }
  hg.putImageData(img,0,0);
  const head = shotHeader(wordsOf((await worker.recognize(hc)).data, 0, y0, k));
  const shot = parseShot(words, W, head);
  return {shot, records: shotRecords(shot), text: ls.map(L=>L.ws.map(w=>w.t).join(" ")).join("\n")};
}
/* 何枚かのスクショの読み取り結果をまとめる。同じ日時の測定は1つにし、値は先に読めたものに空欄を足す */
function mergeShots(list){
  const out = [];
  for(const r of list){
    const same = r.when && out.find(o=>o.when && o.when.sortKey===r.when.sortKey);
    if(same){ for(const [k,v] of Object.entries(r.vals)) if(same.vals[k]==null) same.vals[k] = v; }
    else out.push({when:r.when, vals:{...r.vals}});
  }
  return out.sort((a,b)=>(b.when?b.when.sortKey:"").localeCompare(a.when?a.when.sortKey:""));
}

/* 選んだ測定を体の記録に入れる。picks：[{date, hm, vals}]。同じ日を2つ選んだときは、早い時刻の測定を使う。
   入れるのは読み取った項目だけで、ほかの項目（安静時心拍・睡眠など）は残す。入れた日の配列を返す */
function applyRecords(body, picks){
  const byDay = {};
  for(const p of picks){ if(!p.date) continue; const cur = byDay[p.date]; if(!cur || (p.hm||"99") < (cur.hm||"99")) byDay[p.date] = p; }
  for(const [k,p] of Object.entries(byDay)) body[k] = {...(body[k]||{}), ...p.vals, ...(p.hm?{weighedAt:p.hm}:{})};
  return Object.keys(byDay).sort();
}

const api = {readShot, mergeShots, applyRecords, FIELDS, TEXT_FIELDS, SHOT_ROWS, similar, linesOf, shotHeader, parseShot, shotRecords, BY_KEY, parseTable, xlsxRows, mapHeaders, matchField, parseWhen, parseNum, readRows, planImport, applyImport, series, rolling, trend, fieldsWithData, bits, fmtVal};
if(typeof module !== "undefined" && module.exports) module.exports = api;
else root.RunBody = api;
})(typeof window !== "undefined" ? window : globalThis);
