/* AIの回答から「成長メモ」ブロックを読み取り、表と図で見せる（Issue #2 の続き）。
   端末の中で文字を読むだけで、どこにも送らない。ブラウザでは window.RunAI、node（テスト）では require で使う。

   AIに書いてもらう形（相談文で指定する）：
     成長メモ
     期間 2026-10-01〜2026-12-10
     同じペースでの心拍 | 158 → 151 bpm | 良くなった
     同じ心拍でのペース | 5:40 → 5:25 /km | 良くなった
     総合 | 4/5 | 順調に伸びている
     目標 | 5kmを5:15/km・心拍155以下で走る
*/
(function(root){
"use strict";
const escX = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm = t => String(t||"").replace(/\r/g,"").replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/[：]/g,":").replace(/[／]/g,"/").replace(/[｜]/g,"|");

// 評価の言葉 → good（良くなった）／flat（変わらない）／bad（悪くなった）／unknown（判断できない）
function verdictKind(v){
  const s = String(v||"");
  if(/判断でき|不明|わから|分から|データ不足/.test(s)) return "unknown";
  if(/悪|低下|落ち|後退|悪化/.test(s)) return "bad";
  if(/変わら|横ばい|維持|同程度|変化なし/.test(s)) return "flat";
  if(/良|向上|改善|伸び|上が|速く/.test(s)) return "good";
  return "unknown";
}
// 「5:40」→ 340秒、「158」→ 158、「24.5」→ 24.5
function numOf(t){
  const s = String(t||"").trim();
  let m = s.match(/(\d{1,2})[:'’](\d{2})/); if(m) return {v: +m[1]*60 + +m[2], pace: true};
  m = s.match(/[-+]?\d+(?:\.\d+)?/); if(m) return {v: +m[0], pace: false};
  return null;
}
// 「158 → 151 bpm」→ {before:"158", after:"151", unit:"bpm", ...}
function parseChange(t){
  const s = String(t||"").trim();
  const m = s.match(/^(.*?)\s*(?:→|->|⇒|➡|=>|〜>)\s*(.*)$/);
  if(!m) return {before:"", after:s, unit:"", beforeVal:null, afterVal:(numOf(s)||{}).v ?? null, pace:false};
  let before = m[1].trim(), after = m[2].trim(), unit = "";
  const u = after.match(/^([-+]?[\d:.'’]+)\s*(.*)$/);
  if(u){ after = u[1]; unit = u[2].trim(); }
  const ub = before.match(/^([-+]?[\d:.'’]+)\s*(.*)$/);
  if(ub){ before = ub[1]; if(!unit) unit = ub[2].trim(); }
  const b = numOf(before), a = numOf(after);
  return {before, after, unit, beforeVal: b ? b.v : null, afterVal: a ? a.v : null, pace: !!((b && b.pace) || (a && a.pace))};
}
/* 回答の中から「成長メモ」ブロックを探して読む。見つからなければ null */
function parseGrowthBlock(text){
  const lines = norm(text).split("\n").map(l=>l.replace(/^\s*[-*・>]+\s*/,"").replace(/\*\*/g,"").trim());
  const start = lines.findIndex(l=>/^#*\s*成長メモ\s*$/.test(l));
  if(start < 0) return null;
  const out = {period:null, items:[], score:null, goals:[]};
  for(let i=start+1; i<lines.length; i++){
    const l = lines[i];
    if(/^```/.test(l)){ if(out.items.length || out.score || out.goals.length) break; else continue; }
    if(!l){ if(out.items.length || out.score || out.goals.length) break; else continue; }
    if(/^(予定変更|#)/.test(l)) break;
    const pm = l.match(/^期間\s*:?\s*(20\d\d-\d\d-\d\d)\s*(?:〜|~|-|から)\s*(20\d\d-\d\d-\d\d)/);
    if(pm){ out.period = {from: pm[1], to: pm[2]}; continue; }
    const cells = l.split("|").map(c=>c.trim()).filter((c,k,a)=>c || (k>0 && k<a.length-1));
    if(cells.length < 2) continue;
    const name = cells[0].replace(/:$/,"");
    if(/^総合/.test(name)){ const m = cells[1].match(/(\d(?:\.\d)?)\s*\/\s*(\d+)/) || cells[1].match(/(\d(?:\.\d)?)/); if(m) out.score = {value: +m[1], max: m[2] ? +m[2] : 5, note: cells.slice(2).join(" ")}; continue; }
    if(/^目標/.test(name)){ out.goals.push(cells.slice(1).join(" ")); continue; }
    if(/^項目$/.test(name)) continue; // 見出しの行
    const ch = parseChange(cells[1]);
    const verdict = cells[2] || "";
    out.items.push({name, ...ch, verdict, kind: verdictKind(verdict)});
  }
  return (out.items.length || out.score || out.goals.length) ? out : null;
}

/* ---------- 表示 ---------- */
const KIND = {
  good:    {icon:"▲", color:"var(--accent)", label:"良くなった"},
  flat:    {icon:"＝", color:"var(--muted)",  label:"変わらない"},
  bad:     {icon:"▼", color:"var(--bad)",    label:"悪くなった"},
  unknown: {icon:"？", color:"var(--muted)",  label:"判断できない"},
};
const fmtV = (v, pace) => v==null ? "" : pace ? `${Math.floor(Math.round(v)/60)}:${String(Math.round(v)%60).padStart(2,"0")}` : (Math.round(v*10)/10).toString();
// 変化の大きさ：差（ペースは秒）と、何％変わったかを横棒の長さで（20％で満タン）。色と記号は評価に合わせる
function changeSvg(it){
  if(it.beforeVal==null || it.afterVal==null) return "";
  const k = KIND[it.kind] || KIND.unknown;
  const d = it.afterVal - it.beforeVal, pct = it.beforeVal ? d/Math.abs(it.beforeVal)*100 : 0;
  const w = Math.min(100, Math.abs(pct)*5);
  const diff = it.pace ? `${d>0?"+":d<0?"−":"±"}${Math.abs(Math.round(d))}秒` : `${d>0?"+":d<0?"−":"±"}${Math.round(Math.abs(d)*10)/10}${it.unit && !/^\//.test(it.unit) ? it.unit : ""}`;
  return `<div class="chg"><span class="num chgd">${escX(diff)}<small class="muted">（${pct>0?"+":pct<0?"−":"±"}${Math.round(Math.abs(pct))}%）</small></span><span class="chgbar"><i style="width:${Math.max(4,w).toFixed(0)}%;background:${k.color}"></i></span></div>`;
}
function badge(it){
  const k = KIND[it.kind] || KIND.unknown;
  return `<span class="gbadge" style="color:${k.color}"><b aria-hidden="true">${k.icon}</b>${escX(it.verdict || k.label)}</span>`;
}
function scoreHtml(sc){
  if(!sc) return "";
  const n = Math.max(1, Math.min(10, sc.max||5)), v = Math.max(0, Math.min(n, sc.value));
  return `<div class="gscore"><div class="flabel">総合</div><div class="row" style="gap:10px;align-items:center"><div class="gmeter" role="img" aria-label="総合 ${v}/${n}">${[...Array(n)].map((_,i)=>`<i class="${i < Math.round(v) ? "on" : ""}"></i>`).join("")}</div><b class="num">${escX(v)}/${n}</b></div>${sc.note?`<div class="small">${escX(sc.note)}</div>`:""}</div>`;
}
/* 成長メモ1件のカード。g：parseGrowthBlock の結果（保存したものも同じ形） */
function growthCardHtml(g, opts){
  const o = opts||{};
  const head = [g.period ? `期間 ${escX(g.period.from)}〜${escX(g.period.to)}` : "", o.meta ? escX(o.meta) : ""].filter(Boolean).join("　");
  const rows = (g.items||[]).map(it=>`<tr><td>${escX(it.name)}</td><td class="num">${escX(it.before||"")}</td><td class="num"><b>${escX(it.after||"")}</b>${it.unit?`<small class="muted"> ${escX(it.unit)}</small>`:""}</td><td class="chgcell">${changeSvg(it)}</td><td>${badge(it)}</td></tr>`).join("");
  const counts = ["good","flat","bad"].map(k=>[k, (g.items||[]).filter(it=>it.kind===k).length]).filter(([,n])=>n);
  return `<div class="growth">
    ${head?`<div class="small muted">${head}</div>`:""}
    ${scoreHtml(g.score)}
    ${counts.length?`<div class="row" style="gap:12px;flex-wrap:wrap">${counts.map(([k,n])=>`<span class="gbadge" style="color:${KIND[k].color}"><b aria-hidden="true">${KIND[k].icon}</b>${KIND[k].label} ${n}</span>`).join("")}</div>`:""}
    ${rows?`<table class="viz-table gtable"><tr><th>項目</th><th class="num">前</th><th class="num">今</th><th>変化</th><th>評価</th></tr>${rows}</table><div class="small muted">変化：今から前を引いた差と、何％変わったか（棒は20％で満タン）。ペースは数字が小さいほど速い。評価はAIの判断です。</div>`:""}
    ${(g.goals||[]).length?`<div class="ggoals"><div class="flabel">目標</div><ul>${g.goals.map(x=>`<li>${escX(x)}</li>`).join("")}</ul></div>`:""}
  </div>`;
}

const api = {parseGrowthBlock, parseChange, verdictKind, growthCardHtml, changeSvg, fmtV, KIND};
if(typeof module !== "undefined" && module.exports) module.exports = api;
else root.RunAI = api;
})(typeof window !== "undefined" ? window : globalThis);
