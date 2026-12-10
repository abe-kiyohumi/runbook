/* ランニング手帳 — OCRの読み取り結果を正解データと照らし合わせて採点する（測定用。アプリ本体では使わない）。
   ブラウザでは window.OcrScore、Node では require("./score.js")。
   出力するのは項目ごとの件数・割合だけ。値そのものは出さない（個人のデータを共有しないため）。 */
"use strict";
(function(root){

// 採点する項目。core は「基本データ」（受け入れ条件で90%以上を目安にする項目）
const FIELDS = [
  {key:"distanceKm", label:"距離", core:true},
  {key:"durationSec", label:"時間", core:true, time:true},
  {key:"paceSec", label:"平均ペース", core:true, time:true},
  {key:"avgHr", label:"平均心拍", core:true},
  {key:"maxHr", label:"最大心拍", core:true},
  {key:"startAt", label:"開始日時"},
  {key:"calories", label:"kcal"},
  {key:"steps", label:"歩数"},
  {key:"cadence", label:"ケイデンス"},
  {key:"maxCadence", label:"最大ケイデンス"},
  {key:"strideCm", label:"ストライド"},
  {key:"splits", label:"km毎のペース", list:true},
  {key:"hrZones", label:"心拍ゾーン", zones:true},
  {key:"trainingEffect", label:"効果 有酸素"},
  {key:"trainingEffectStatus", label:"有酸素の評価", text:true},
  {key:"trainingEffectAnaerobic", label:"効果 無酸素"},
  {key:"trainingEffectAnaerobicStatus", label:"無酸素の評価", text:true},
  {key:"vo2max", label:"VO2max"},
  {key:"vo2maxLevel", label:"VO2maxの評価", text:true},
  {key:"trainingLoad", label:"トレーニング負荷"},
  {key:"trainingLoadLevel", label:"負荷の程度", text:true},
  {key:"recoveryHours", label:"回復時間"},
  {key:"vitality", label:"活力スコア"}
];
const ZONES = ["warmup","intensive","aerobic","anaerobic","vo2max"];

/* 正解データは数値でも、人が書きやすい文字（"33:30"、"6'40\""、"0:33:30"）でもよい */
function toSec(v){
  if(v==null || v==="") return null;
  if(typeof v === "number") return v;
  const p = String(v).trim().replace(/"$/,"").split(/[:'’]/).map(Number);
  if(p.some(isNaN)) return null;
  return p.length===3 ? p[0]*3600+p[1]*60+p[2] : p.length===2 ? p[0]*60+p[1] : p[0];
}
function normTruth(t){
  const o = {};
  for(const f of FIELDS){
    let v = t[f.key];
    if(v==null || v==="") continue;
    if(f.time) v = toSec(v);
    else if(f.list) v = (Array.isArray(v) ? v : String(v).split(/[\s,、]+/)).map(toSec).filter(x=>x!=null);
    else if(f.zones){ const z = {}; ZONES.forEach(k=>z[k]=toSec(v[k])); v = z; }
    else if(f.key!=="startAt" && !f.text) v = Number(v);
    o[f.key] = v;
  }
  return o;
}
function same(f, a, b){
  if(f.key==="distanceKm") return Math.abs(a-b) < 0.005;
  if(f.key==="trainingEffect" || f.key==="trainingEffectAnaerobic") return Math.abs(a-b) < 0.05;
  if(f.text) return String(a).trim()===String(b).trim();
  if(f.list) return Array.isArray(a) && a.length===b.length && a.every((x,i)=>Math.round(x)===Math.round(b[i]));
  if(f.zones) return !!a && ZONES.every(k=>a[k]!=null && Math.round(a[k])===Math.round(b[k]));
  if(f.key==="startAt") return String(a)===String(b);
  return Math.round(a)===Math.round(b);
}

/* 1件分を採点する。pred は読み取り結果、truth は正解、check は checkRun の結果（省略可） */
function scoreCase(pred, truth, check){
  const t = normTruth(truth||{}), res = {};
  for(const f of FIELDS){
    if(t[f.key]==null) continue;
    const p = pred ? pred[f.key] : null;
    const status = (p==null) ? "missing" : same(f, p, t[f.key]) ? "ok" : "wrong";
    const r = {status, flagged: !!(check && check.fields && check.fields[f.key])};
    if(f.list && Array.isArray(p)){ r.items = t[f.key].length; r.itemsOk = t[f.key].filter((x,i)=>p[i]!=null && Math.round(p[i])===Math.round(x)).length; }
    else if(f.list){ r.items = t[f.key].length; r.itemsOk = 0; }
    res[f.key] = r;
  }
  return res;
}

/* 何件分もの採点結果を、項目ごとの件数にまとめる。times は画像1枚ごとの読み取り時間（ミリ秒、省略可） */
function summarize(cases, times){
  const rows = FIELDS.map(f=>{
    const rs = cases.map(c=>c[f.key]).filter(Boolean);
    const cnt = s => rs.filter(r=>r.status===s).length;
    const row = {key:f.key, label:f.label, core:!!f.core, n:rs.length, ok:cnt("ok"), wrong:cnt("wrong"), missing:cnt("missing"),
      wrongFlagged: rs.filter(r=>r.status==="wrong" && r.flagged).length, okFlagged: rs.filter(r=>r.status==="ok" && r.flagged).length};
    if(f.list){ row.items = rs.reduce((a,r)=>a+(r.items||0),0); row.itemsOk = rs.reduce((a,r)=>a+(r.itemsOk||0),0); }
    return row;
  }).filter(r=>r.n);
  const core = rows.filter(r=>r.core);
  const sum = (a,k) => a.reduce((x,r)=>x+r[k],0);
  const tm = (times||[]).filter(x=>x>0);
  return {
    cases: cases.length, rows,
    coreN: sum(core,"n"), coreOk: sum(core,"ok"), allN: sum(rows,"n"), allOk: sum(rows,"ok"),
    wrong: sum(rows,"wrong"), wrongFlagged: sum(rows,"wrongFlagged"), ok: sum(rows,"ok"), okFlagged: sum(rows,"okFlagged"),
    images: tm.length, msAvg: tm.length ? tm.reduce((a,b)=>a+b,0)/tm.length : null, msMax: tm.length ? Math.max(...tm) : null
  };
}
const pct = (a,b) => b ? `${Math.round(a/b*1000)/10}%` : "—";
/* PRやIssueに貼れる表（Markdown）。値は含まない */
function toMarkdown(s, title){
  const lines = [];
  if(title) lines.push(`### ${title}`, "");
  lines.push(`件数：${s.cases}件${s.images?`／画像${s.images}枚（1枚あたり平均${(s.msAvg/1000).toFixed(1)}秒・最長${(s.msMax/1000).toFixed(1)}秒）`:""}`, "");
  lines.push("| 項目 | 対象 | 一致 | 誤読 | 未取得 | 一致率 | 誤読のうち要確認表示 | 一致なのに要確認表示 |");
  lines.push("|---|---:|---:|---:|---:|---:|---:|---:|");
  for(const r of s.rows){
    const extra = r.items!=null ? `（1本ずつ ${r.itemsOk}/${r.items}）` : "";
    lines.push(`| ${r.label}${r.core?"★":""}${extra} | ${r.n} | ${r.ok} | ${r.wrong} | ${r.missing} | ${pct(r.ok,r.n)} | ${r.wrongFlagged}/${r.wrong} | ${r.okFlagged}/${r.ok} |`);
  }
  lines.push("", `**全体の一致率：${pct(s.allOk,s.allN)}（${s.allOk}/${s.allN}）**`);
  lines.push(`★基本データ（距離・時間・平均ペース・平均/最大心拍）の一致率：${pct(s.coreOk,s.coreN)}（${s.coreOk}/${s.coreN}）`);
  lines.push(`誤読を要確認で見つけられた割合：${pct(s.wrongFlagged,s.wrong)}（${s.wrongFlagged}/${s.wrong}）／正しい値への誤った要確認：${pct(s.okFlagged,s.ok)}（${s.okFlagged}/${s.ok}）`);
  return lines.join("\n");
}

/* ---------- アプリの記録を正解として使う ---------- */
// 記録（DB.runs の1件）から、採点に使う項目だけを取り出す。値のない項目は入れない（採点しない）
function truthFromRun(r){
  const t = {};
  if(!r) return t;
  for(const f of FIELDS){
    const v = r[f.key];
    if(v==null || v==="") continue;
    if(f.list){ if(Array.isArray(v) && v.length) t[f.key] = v.slice(); continue; }
    if(f.zones){ if(v && ZONES.every(k=>typeof v[k]==="number")) t[f.key] = {...v}; continue; }
    t[f.key] = v;
  }
  return t;
}
const startMs = s => { const m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec(String(s||"")); return m ? Date.UTC(+m[1],m[2]-1,+m[3],+m[4],+m[5]) : null; };
// 読み取った開始日時から、同じランの記録を探す。同じ日時がなければ10分以内でいちばん近いもの。戻り値：[id, 記録] か null
function findRun(runs, startAt){
  const t = startMs(startAt);
  if(t==null) return null;
  let best = null, bestD = Infinity;
  for(const [id, r] of Object.entries(runs||{})){
    const u = startMs(r && r.startAt);
    if(u==null) continue;
    const d = Math.abs(u - t);
    if(d < bestD){ best = [id, r]; bestD = d; }
  }
  return best && bestD <= 10*60e3 ? best : null;
}

const api = {FIELDS, ZONES, toSec, normTruth, scoreCase, summarize, toMarkdown, truthFromRun, findRun};
root.OcrScore = api;
if(typeof module!=="undefined") module.exports = api;
})(typeof window!=="undefined" ? window : globalThis);
