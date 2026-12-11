/* 記録の見える化（Issue #8）：六角形グラフ・推移グラフ・比較・並べ替え。
   端末の中で SVG を組み立てるだけで、どこにも送らない。ブラウザでは window.RunViz、node（テスト）では require で使う。 */
(function(root){
"use strict";
const isNum = v => typeof v === "number" && isFinite(v);
const pad = n => String(n).padStart(2,"0");
const escX = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// 先に全体を丸めてから分・秒に分ける（359.6秒を 5'60" にしない）
const fmtPace = s => { if(!isNum(s)) return "—"; const t = Math.round(s); return `${Math.floor(t/60)}'${pad(t%60)}"`; };

/* ---------- 六角形グラフ ---------- */
// def：記録が少ないうちに使う仮の目盛り（最大値）。step：目盛りを決めるときの刻み
const AXES = [
  {key:"trainingEffect",          label:"有酸素",        short:"有酸素",   def:5.0, step:0.5, fmt:v=>v.toFixed(1)},
  {key:"trainingEffectAnaerobic", label:"無酸素",        short:"無酸素",   def:5.0, step:0.5, fmt:v=>v.toFixed(1)},
  {key:"vo2max",                  label:"最大酸素摂取量", short:"VO2max",  def:70,  step:5,   fmt:v=>`${Math.round(v)}`},
  {key:"trainingLoad",            label:"トレーニング負荷", short:"負荷",   def:150, step:10,  fmt:v=>`${Math.round(v)}`},
  {key:"recoveryHours",           label:"回復（時間）",   short:"回復",     def:72,  step:6,   fmt:v=>`${Math.round(v)}`},
  {key:"vitality",                label:"活力スコア",     short:"活力",     def:30,  step:5,   fmt:v=>`${v>0?"+":""}${Math.round(v)}`},
];
const PROVISIONAL_N = 5;   // この回数までは仮の目盛り
const hasRadar = r => !!r && AXES.some(a=>isNum(r[a.key]));
const niceCeil = (v, step) => Math.max(step, Math.ceil(v/step - 1e-9)*step);
/* 目盛り（各項目の最大値）を、本人の記録から決める。
   六角形の項目が1つでもある記録が5回分までは仮の値。ただし仮の値より大きい記録があれば、はみ出さないよう広げる */
function radarScale(runs){
  const rs = (runs||[]).filter(hasRadar);
  const provisional = rs.length <= PROVISIONAL_N;
  const max = {};
  for(const a of AXES){
    const vals = rs.map(r=>r[a.key]).filter(isNum);
    const obs = vals.length ? niceCeil(Math.max(...vals), a.step) : null;
    max[a.key] = provisional ? Math.max(a.def, obs||0) : (obs ?? a.def);
  }
  return {max, provisional, n: rs.length};
}
// 系列の色と印（色だけに頼らないよう、印の形と線の種類も変える）。重ねるのは3件まで
const SERIES = [{color:"var(--s1)", shape:"circle", dash:""}, {color:"var(--s2)", shape:"square", dash:"6 4"}, {color:"var(--s3)", shape:"triangle", dash:"2 4"}];
const MAX_SERIES = SERIES.length;
function marker(shape, x, y, color, title){
  const t = `<title>${escX(title)}</title>`, ring = `stroke="var(--surface)" stroke-width="2"`;
  if(shape==="square") return `<rect x="${(x-4.5).toFixed(1)}" y="${(y-4.5).toFixed(1)}" width="9" height="9" rx="1.5" fill="${color}" ${ring}>${t}</rect>`;
  if(shape==="triangle") return `<path d="M${x.toFixed(1)} ${(y-5.5).toFixed(1)}L${(x+5.5).toFixed(1)} ${(y+4.5).toFixed(1)}L${(x-5.5).toFixed(1)} ${(y+4.5).toFixed(1)}Z" fill="${color}" ${ring}>${t}</path>`;
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${color}" ${ring}>${t}</circle>`;
}
/* runs：[{run, name}]（3件まで）。値がない項目は 0 として描かず、点も線も置かない。
   全項目がそろっていないときは、となり合う2項目の両方に値があるところだけ線でつなぐ */
function radarSvg(series, scale){
  const W = 320, H = 286, cx = 160, cy = 146, R = 96, n = AXES.length;
  const ang = i => -Math.PI/2 + i*2*Math.PI/n;
  const pt = (i, f) => [cx + Math.cos(ang(i))*R*f, cy + Math.sin(ang(i))*R*f];
  let s = `<svg class="viz" viewBox="0 0 ${W} ${H}" role="img" aria-label="六角形グラフ">`;
  // 目盛りの六角形（4段）と軸
  for(const f of [0.25, 0.5, 0.75, 1]) s += `<polygon points="${AXES.map((_,i)=>pt(i,f).map(v=>v.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="var(--line)" stroke-width="1"/>`;
  const one = series.length === 1 ? series[0].run : null;
  AXES.forEach((a,i)=>{
    const [x,y] = pt(i,1), miss = one && !isNum(one[a.key]);
    s += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--line)" stroke-width="1"${miss?' stroke-dasharray="3 3"':""}/>`;
    const [lx,ly] = pt(i,1.2), anchor = Math.abs(lx-cx) < 4 ? "middle" : lx > cx ? "start" : "end";
    s += `<text x="${lx.toFixed(1)}" y="${(ly+4).toFixed(1)}" text-anchor="${anchor}" font-size="11" fill="${miss?"var(--muted)":"var(--ink)"}" font-weight="700">${escX(a.short)}</text>`;
    if(miss) s += `<text x="${lx.toFixed(1)}" y="${(ly+17).toFixed(1)}" text-anchor="${anchor}" font-size="10" fill="var(--muted)">記録なし</text>`;
  });
  series.forEach((se, k)=>{
    const st = SERIES[k], r = se.run;
    const f = a => isNum(r[a.key]) ? Math.min(1, Math.max(0, r[a.key]/scale.max[a.key])) : null;
    const fs = AXES.map(f);
    if(fs.every(v=>v!=null)) s += `<polygon points="${fs.map((v,i)=>pt(i,v).map(x=>x.toFixed(1)).join(",")).join(" ")}" fill="${st.color}" fill-opacity="${series.length>1?0.08:0.15}" stroke="none"/>`;
    for(let i=0;i<n;i++){
      const j = (i+1)%n; if(fs[i]==null || fs[j]==null) continue;
      const [x1,y1] = pt(i,fs[i]), [x2,y2] = pt(j,fs[j]);
      s += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${st.color}" stroke-width="2" stroke-linecap="round"${st.dash?` stroke-dasharray="${st.dash}"`:""}/>`;
    }
    AXES.forEach((a,i)=>{ if(fs[i]==null) return; const [x,y] = pt(i,fs[i]); s += marker(st.shape, x, y, st.color, `${se.name ? se.name+" " : ""}${a.label} ${a.fmt(r[a.key])}`); });
  });
  return s + `</svg>`;
}
// 凡例（2件以上のとき）
function legendHtml(series){
  if(series.length < 2) return "";
  return `<div class="viz-legend">${series.map((se,k)=>`<span><svg width="22" height="12" aria-hidden="true"><line x1="1" y1="6" x2="21" y2="6" stroke="${SERIES[k].color}" stroke-width="2"${SERIES[k].dash?` stroke-dasharray="${SERIES[k].dash}"`:""}/>${marker(SERIES[k].shape, 11, 6, SERIES[k].color, se.name)}</svg>${escX(se.name)}</span>`).join("")}</div>`;
}
// 六角形グラフ＋数値の表＋注記
function radarBlock(series, scale){
  const head = `<tr><th>項目</th>${series.length>1 ? series.map(se=>`<th class="num">${escX(se.name)}</th>`).join("") : `<th class="num">値</th>`}<th class="num muted">目盛り</th></tr>`;
  const rows = AXES.map(a=>`<tr><td>${escX(a.label)}</td>${series.map(se=>{ const v = se.run[a.key]; const st = se.run[a.key==="trainingEffect"?"trainingEffectStatus":a.key==="trainingEffectAnaerobic"?"trainingEffectAnaerobicStatus":a.key==="vo2max"?"vo2maxLevel":a.key==="trainingLoad"?"trainingLoadLevel":""]; return `<td class="num">${isNum(v) ? escX(a.fmt(v)) + (st?`<small class="muted">（${escX(st)}）</small>`:"") : `<span class="muted">記録なし</span>`}</td>`; }).join("")}<td class="num muted">${escX(a.fmt(scale.max[a.key]).replace(/^\+/,""))}</td></tr>`).join("");
  const anyNeg = series.some(se=>isNum(se.run.vitality) && se.run.vitality < 0);
  const notes = [
    scale.provisional ? `目盛りは仮の値です（六角形の項目がある記録が${PROVISIONAL_N}回分までは仮の値）。${PROVISIONAL_N+1}回分からは、あなたの記録の最大値に合わせて自動で変わります。` : `目盛りは、あなたの記録の最大値に合わせています（${scale.n}回分）。`,
    "回復は「大きいほど回復に時間がかかる」という意味です。大きいほど良い、ではありません。",
    anyNeg ? "活力スコアがマイナスの回は、グラフでは中心に置いています（値は表のとおり）。" : "",
  ].filter(Boolean);
  return `${radarSvg(series, scale)}${legendHtml(series)}<table class="viz-table">${head}${rows}</table><div class="small muted">${notes.map(escX).join("<br>")}</div>`;
}

/* ---------- 推移グラフ ---------- */
const dayNum = k => { const [y,m,d] = String(k).split("-").map(Number); return Date.UTC(y,m-1,d)/864e5; };
const mdOf = k => { const [,m,d] = String(k).split("-").map(Number); return `${m}/${d}`; };
function niceTicks(lo, hi, count){
  if(lo===hi){ lo -= 1; hi += 1; }
  const raw = (hi-lo)/count, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1,2,2.5,5,10].map(m=>m*mag).find(s=>s>=raw) || 10*mag;
  const a = Math.floor(lo/step)*step, b = Math.ceil(hi/step)*step, out = [];
  for(let v=a; v<=b+step*1e-6; v+=step) out.push(Math.round(v*1e6)/1e6);
  return out;
}
/* points：[{date:"YYYY-MM-DD", y:数値, label:"説明"}]（古い順でなくてもよい）
   opts：{fmt:目盛りの書き方, invert:true なら小さい値ほど上（ペース）, unit:"単位",
          avg:[{date, y}]（あれば、ならした線を太く重ね、毎回の点は薄くする。体重の7日間の平均など）, avgLabel:"線の名前"} */
function trendSvg(points, opts){
  const o = opts||{};
  const ps = (points||[]).filter(p=>isNum(p.y) && p.date).sort((a,b)=>a.date.localeCompare(b.date) || 0);
  if(ps.length < 2) return `<div class="small muted">記録が2回分以上あるとグラフになります。</div>`;
  const W = 340, H = 168, L = 46, Rr = 10, T = 12, B = 26;
  const fmt = o.fmt || (v=>String(v));
  const xs = ps.map(p=>dayNum(p.date)), x0 = Math.min(...xs), x1 = Math.max(...xs);
  const av = (o.avg||[]).filter(p=>isNum(p.y) && p.date).sort((a,b)=>a.date.localeCompare(b.date));
  const ys = ps.map(p=>p.y).concat(av.map(p=>p.y)), ticks = niceTicks(Math.min(...ys), Math.max(...ys), 3);
  const y0 = ticks[0], y1 = ticks[ticks.length-1];
  const X = x => L + (x1===x0 ? (W-L-Rr)/2 : (x-x0)/(x1-x0)*(W-L-Rr));
  const Y = y => { const f = (y-y0)/(y1-y0); return T + (o.invert ? f : 1-f)*(H-T-B); };
  let s = `<svg class="viz" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escX(o.title||"推移グラフ")}">`;
  for(const t of ticks){ const y = Y(t).toFixed(1); s += `<line x1="${L}" y1="${y}" x2="${W-Rr}" y2="${y}" stroke="var(--line)" stroke-width="1"/><text x="${L-6}" y="${(+y+4).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--muted)">${escX(fmt(t))}</text>`; }
  s += `<text x="${L}" y="${H-8}" font-size="10" fill="var(--muted)">${escX(mdOf(ps[0].date))}</text><text x="${W-Rr}" y="${H-8}" text-anchor="end" font-size="10" fill="var(--muted)">${escX(mdOf(ps[ps.length-1].date))}</text>`;
  const line = (list, attrs) => `<polyline points="${list.map(p=>`${X(dayNum(p.date)).toFixed(1)},${Y(p.y).toFixed(1)}`).join(" ")}" fill="none" ${attrs} stroke-linejoin="round" stroke-linecap="round"/>`;
  if(av.length) s += line(ps, `stroke="var(--s1)" stroke-opacity=".35" stroke-width="1"`) + line(av, `stroke="var(--s2)" stroke-width="2.5"`);
  else s += line(ps, `stroke="var(--s1)" stroke-width="2"`);
  for(const p of ps){
    const x = X(dayNum(p.date)), y = Y(p.y);
    s += `<g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="12" fill="transparent"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${av.length?3.5:4}" fill="var(--s1)"${av.length?' fill-opacity=".45"':""} stroke="var(--surface)" stroke-width="${av.length?1:2}"/><title>${escX(`${mdOf(p.date)} ${fmt(p.y)}${o.unit||""}${p.label?` ・ ${p.label}`:""}`)}</title></g>`;
  }
  return s + `</svg>`;
}

/* ---------- 比較の横棒 ----------
   series：[{run, name}]、metrics：[{key, label, fmt, speed:true（ペース）}]
   ペースはそのままだと「長い棒＝遅い」になって読み違えやすいので、速さ（1/ペース）で棒の長さを決め、「棒が長いほど速い」と書く */
function compareBars(series, metrics){
  return metrics.map(m=>{
    const val = r => { const v = r[m.key]; return isNum(v) && v > 0 ? (m.speed ? 1/v : v) : null; };
    const mx = Math.max(...series.map(se=>val(se.run)||0));
    if(!mx) return "";
    const rows = series.map((se,k)=>{ const v = val(se.run); const w = v ? Math.max(2, v/mx*100) : 0;
      return `<div class="viz-bar"><span class="nm">${escX(se.name)}</span><span class="tr">${v ? `<i style="width:${w.toFixed(1)}%;background:${SERIES[k%SERIES.length].color}"></i>` : ""}</span><span class="num v">${isNum(se.run[m.key]) ? escX(m.fmt(se.run[m.key])) : "—"}</span></div>`; }).join("");
    return `<div class="viz-bars"><div class="flabel">${escX(m.label)}${m.speed?`<small class="muted">（棒が長いほど速い）</small>`:""}</div>${rows}</div>`;
  }).join("");
}

/* ---------- 記録の取り出し・並べ替え ---------- */
const startKey = r => String(r.date||"") + String(r.startAt||"");
const SORTS = [
  ["new","新しい順"], ["old","古い順"], ["dist","距離が長い順"], ["pace","ペースが速い順"], ["hr","平均心拍が高い順"],
];
// entries：[[id, run], ...]。表示の順だけを変え、記録は変えない（新しい配列を返す）
function sortEntries(entries, mode){
  const by = (get, dir) => (a,b) => { const x = get(a[1]), y = get(b[1]); if(!isNum(x) && !isNum(y)) return startKey(b[1]).localeCompare(startKey(a[1])); if(!isNum(x)) return 1; if(!isNum(y)) return -1; return dir*(x-y) || startKey(b[1]).localeCompare(startKey(a[1])); };
  const list = entries.slice();
  if(mode==="old") return list.sort((a,b)=>startKey(a[1]).localeCompare(startKey(b[1])));
  if(mode==="dist") return list.sort(by(r=>r.distanceKm, -1));
  if(mode==="pace") return list.sort(by(r=>r.paceSec, 1));
  if(mode==="hr") return list.sort(by(r=>r.avgHr, -1));
  return list.sort((a,b)=>startKey(b[1]).localeCompare(startKey(a[1])));
}
// 直近 days 日（0 なら全期間）の記録。today は "YYYY-MM-DD"
function inPeriod(entries, days, today){
  if(!days) return entries.slice();
  const from = dayNum(today) - (days-1);
  return entries.filter(([,r])=>r.date && dayNum(r.date) >= from && dayNum(r.date) <= dayNum(today));
}
/* 同じくらいの距離のラン（基準の記録の距離の ±pct%）を古い順に。基準の記録も含む */
function similarRuns(entries, baseId, pct){
  const base = entries.find(([id])=>id===baseId);
  if(!base || !isNum(base[1].distanceKm)) return [];
  const d = base[1].distanceKm, lo = d*(1-pct/100), hi = d*(1+pct/100);
  return entries.filter(([,r])=>isNum(r.distanceKm) && r.distanceKm >= lo - 1e-9 && r.distanceKm <= hi + 1e-9)
    .sort((a,b)=>startKey(a[1]).localeCompare(startKey(b[1])));
}

const api = {AXES, SERIES, MAX_SERIES, PROVISIONAL_N, hasRadar, radarScale, radarSvg, radarBlock, legendHtml, niceTicks, trendSvg, compareBars, SORTS, sortEntries, inPeriod, similarRuns, fmtPace};
if(typeof module !== "undefined" && module.exports) module.exports = api;
else root.RunViz = api;
})(typeof window !== "undefined" ? window : globalThis);
