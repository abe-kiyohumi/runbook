/* ランニング手帳 — iPhoneのヘルスケア書き出し（export.zip / export.xml）の読み込み。
   ファイルは端末の中だけで少しずつ読み、どこにも送らない。 */
"use strict";
(function(root){

const JST = 9*3600e3;
const pad2 = n => String(n).padStart(2,"0");
const jstKey = ms => { const d = new Date(ms+JST); return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth()+1)}-${pad2(d.getUTCDate())}`; };
const jstHM = ms => { const d = new Date(ms+JST); return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`; };

/* "2026-10-30 23:12:45 +0900" → epoch ms */
function hkTime(s){
  const m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d):(\d\d) ([+-])(\d\d)(\d\d)/.exec(s||"");
  if(!m) return NaN;
  const off = (m[7]==="-"?-1:1)*(+m[8]*60 + +m[9])*60e3;
  return Date.UTC(+m[1],m[2]-1,+m[3],+m[4],+m[5],+m[6]) - off;
}
function attrs(line){
  const o = {}, re = /([A-Za-z]+)="([^"]*)"/g; let m;
  while((m = re.exec(line))) o[m[1]] = m[2].replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">");
  return o;
}
const toKm = (v,u) => { v = +v; if(!isFinite(v)) return null; u = (u||"km").toLowerCase(); return u==="mi" ? v*1.609344 : u==="m" ? v/1000 : u==="ft" ? v*0.0003048 : v; };
const toSec = (v,u) => { v = +v; if(!isFinite(v)) return null; u = (u||"min").toLowerCase(); return u==="s" ? v : u==="hr"||u==="h" ? v*3600 : v*60; };
const toKcal = (v,u) => { v = +v; if(!isFinite(v)) return null; return /kj/i.test(u||"") ? v/4.184 : v; };
const toKg = (v,u) => { v = +v; if(!isFinite(v)) return null; u = (u||"kg").toLowerCase(); return u==="lb" ? v*0.45359237 : u==="g" ? v/1000 : u==="st" ? v*6.35029 : v; };

const R = '<Record type="HKQuantityTypeIdentifier';
const T_HR = R+'HeartRate"', T_RHR = R+'RestingHeartRate"', T_MASS = R+'BodyMass"', T_FAT = R+'BodyFatPercentage"', T_STEP = R+'StepCount"';
const T_SLEEP = '<Record type="HKCategoryTypeIdentifierSleepAnalysis"';
const ASLEEP = /SleepAnalysis(Asleep|AsleepUnspecified|AsleepCore|AsleepDeep|AsleepREM)$/;

/* opts.since: "YYYY-MM-DD"（この日以降のデータだけ拾う。nullなら全部） */
function createParser(opts){
  const sinceMs = opts && opts.since ? Date.UTC(...opts.since.split("-").map((v,i)=>i===1?v-1:+v)) - JST : -Infinity;
  let buf = "", w = null, lines = 0, sawHealth = false;
  const hr = [], steps = [], sleep = [], workouts = [], dayVals = {};
  const setDay = (ms, field, val) => {
    const k = jstKey(ms), d = dayVals[k] || (dayVals[k] = {});
    const cur = d[field];
    if(!cur || ms >= cur.t) d[field] = {t:ms, v:val};
  };

  function line(raw){
    lines++;
    const s = raw.trimStart();
    if(s.charCodeAt(0) !== 60) return; // "<"
    if(w){
      if(s.startsWith("</Workout>")){ workouts.push(w); w = null; return; }
      if(w.skip) return;
      if(s.startsWith("<WorkoutStatistics ")){ const a = attrs(s); w.stats[a.type] = a; return; }
      if(s.startsWith('<MetadataEntry key="HKIndoorWorkout"')){ w.indoor = /value="1"/.test(s); return; }
      return;
    }
    if(s.startsWith("<Record ")){
      sawHealth = true;
      if(s.startsWith(T_HR)){
        const a = attrs(s), t = hkTime(a.startDate);
        if(t >= sinceMs){ const v = +a.value; if(v>25 && v<240) hr.push([t, v, a.sourceName]); }
      } else if(s.startsWith(T_STEP)){
        const a = attrs(s), t = hkTime(a.startDate);
        if(t >= sinceMs) steps.push([t, hkTime(a.endDate), +a.value, a.sourceName]);
      } else if(s.startsWith(T_SLEEP)){
        const a = attrs(s), e = hkTime(a.endDate);
        if(e >= sinceMs) sleep.push({s:hkTime(a.startDate), e, src:a.sourceName, asleep:ASLEEP.test(a.value), stage:(a.value||"").replace(/^HKCategoryValueSleepAnalysis/,"")});
      } else if(s.startsWith(T_RHR)){
        const a = attrs(s), t = hkTime(a.startDate);
        if(t >= sinceMs && +a.value>25 && +a.value<150) setDay(t, "restingHr", Math.round(+a.value));
      } else if(s.startsWith(T_MASS)){
        const a = attrs(s), t = hkTime(a.startDate), kg = toKg(a.value, a.unit);
        if(t >= sinceMs && kg>20 && kg<300) setDay(t, "weight", Math.round(kg*10)/10);
      } else if(s.startsWith(T_FAT)){
        const a = attrs(s), t = hkTime(a.startDate); let v = +a.value;
        if(v <= 1) v *= 100;
        if(t >= sinceMs && v>2 && v<70) setDay(t, "bodyFat", Math.round(v*10)/10);
      }
      return;
    }
    if(s.startsWith("<Workout ")){
      sawHealth = true;
      const a = attrs(s), t = hkTime(a.startDate);
      const run = /HKWorkoutActivityTypeRunning$/.test(a.workoutActivityType||"");
      w = {skip: !run || !(t >= sinceMs), a, stats:{}, start:t, end:hkTime(a.endDate)};
      if(/\/>\s*$/.test(s)){ workouts.push(w); w = null; }
      return;
    }
    if(s.startsWith("<HealthData")) sawHealth = true;
  }

  function feed(text){
    buf += text;
    let i = buf.lastIndexOf("\n");
    if(i < 0) return;
    const chunk = buf.slice(0, i); buf = buf.slice(i+1);
    let p = 0, n;
    while((n = chunk.indexOf("\n", p)) >= 0){ line(chunk.slice(p, n)); p = n+1; }
    line(chunk.slice(p));
  }

  function finish(){
    if(buf){ line(buf); buf = ""; }
    if(w){ workouts.push(w); w = null; }
    hr.sort((x,y)=>x[0]-y[0]);
    const runs = workouts.filter(x=>!x.skip).map(x=>buildRun(x, hr, steps)).filter(Boolean);
    const body = {};
    for(const [k,d] of Object.entries(dayVals)){ body[k] = {}; for(const f in d) body[k][f] = d[f].v; }
    for(const [k,v] of Object.entries(sleepByDay(sleep))) body[k] = {...(body[k]||{}), ...v};
    return {runs, body, lines, sawHealth};
  }
  return {feed, finish};
}

function lowerBound(arr, t){ let lo = 0, hi = arr.length; while(lo<hi){ const m = (lo+hi)>>1; if(arr[m][0] < t) lo = m+1; else hi = m; } return lo; }

function buildRun(x, hr, steps){
  const a = x.a, st = x.stats, src = a.sourceName;
  const dS = st.HKQuantityTypeIdentifierDistanceWalkingRunning;
  let km = dS ? toKm(dS.sum, dS.unit) : a.totalDistance ? toKm(a.totalDistance, a.totalDistanceUnit) : null;
  let sec = a.duration ? toSec(a.duration, a.durationUnit) : null;
  if(!sec && x.end > x.start) sec = (x.end - x.start)/1000;
  const eS = st.HKQuantityTypeIdentifierActiveEnergyBurned;
  const kcal = eS ? toKcal(eS.sum, eS.unit) : a.totalEnergyBurned ? toKcal(a.totalEnergyBurned, a.totalEnergyBurnedUnit) : null;
  if(!(km >= 0.3) && !(sec >= 300)) return null;
  // 心拍：ワークアウトの集計値 → なければ時間内の心拍の記録から計算（同じアプリの記録を優先）
  let avgHr = null, maxHr = null;
  const hS = st.HKQuantityTypeIdentifierHeartRate;
  if(hS && +hS.average){ avgHr = Math.round(+hS.average); maxHr = +hS.maximum ? Math.round(+hS.maximum) : null; }
  else if(x.end > x.start){
    const i0 = lowerBound(hr, x.start), i1 = lowerBound(hr, x.end+1);
    let pick = hr.slice(i0, i1);
    const same = pick.filter(h=>h[2]===src);
    if(same.length >= 3) pick = same;
    if(pick.length >= 3){ avgHr = Math.round(pick.reduce((s,h)=>s+h[1],0)/pick.length); maxHr = Math.round(Math.max(...pick.map(h=>h[1]))); }
  }
  // ケイデンス：同じアプリの歩数をワークアウト時間で按分
  let cadence = null;
  if(x.end > x.start && sec){
    let n = 0;
    for(const [s,e,v,sn] of steps){
      if(sn!==src || e<=x.start || s>=x.end) continue;
      const span = Math.max(1, e-s), ov = Math.min(e,x.end) - Math.max(s,x.start);
      n += v * Math.max(0,ov)/span;
    }
    const c = n / (sec/60);
    if(c > 100 && c < 240) cadence = Math.round(c);
  }
  if(km != null) km = Math.round(km*100)/100;
  return {
    healthId: `hk-${x.start}`, startMs: x.start, startAt: `${jstKey(x.start)} ${jstHM(x.start)}`,
    distanceKm: km, durationSec: sec ? Math.round(sec) : null,
    paceSec: km && sec ? Math.round(sec/km) : null,
    avgHr, maxHr, calories: kcal ? Math.round(kcal) : null, cadence,
    indoor: !!x.indoor, source: src || ""
  };
}

/* 睡眠：起きた日の記録にする。アプリごとに区間を重ねずに合計し、いちばん長く記録しているアプリの値を使う */
function sleepByDay(list){
  const bySrc = {};
  for(const r of list){ if(r.e > r.s) (bySrc[r.src] = bySrc[r.src] || []).push(r); }
  const out = {};
  for(const [src, rs] of Object.entries(bySrc)){
    const asleep = rs.filter(r=>r.asleep);
    const use = asleep.length ? asleep : rs; // 眠っていた区間がなければ「ベッドにいた時間」で代用
    const merged = mergeIv(use.map(r=>[r.s,r.e]));
    const perDay = {};
    merged.forEach(([s,e])=>{ const k = jstKey(e); perDay[k] = (perDay[k]||0) + (e-s)/60e3; });
    const stageMin = (k, re) => Math.round(mergeIv(asleep.filter(r=>re.test(r.stage) && jstKey(r.e)===k).map(r=>[r.s,r.e])).reduce((a,[s,e])=>a+(e-s)/60e3,0));
    const real = asleep.length > 0;
    for(const [k, min] of Object.entries(perDay)){
      if(min < 60) continue; // 昼寝だけの日は数えない
      const cur = out[k];
      // 眠っていた区間の記録（バンドなど）を、ベッドにいた時間だけの記録より優先する
      if(cur && (cur._real && !real || cur._real===real && cur.sleepMin >= min)) continue;
      const deep = stageMin(k, /Deep/), rem = stageMin(k, /REM/);
      out[k] = {sleepMin: Math.round(min), deepMin: deep || null, remMin: rem || null, sleepSrc: src, _real: real};
    }
  }
  for(const v of Object.values(out)) delete v._real;
  return out;
}
function mergeIv(iv){
  iv.sort((a,b)=>a[0]-b[0]);
  const out = [];
  for(const [s,e] of iv){ const l = out[out.length-1]; if(l && s <= l[1]) l[1] = Math.max(l[1], e); else out.push([s,e]); }
  return out;
}

/* ---------- ファイルを少しずつ読む ---------- */
const CHUNK = 4*1024*1024;
let fflateLoad = null;
function loadFflate(){
  if(root.fflate) return Promise.resolve();
  if(!fflateLoad) fflateLoad = new Promise((res,rej)=>{ const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/fflate@0.8.2/umd/index.js"; s.onload = res; s.onerror = ()=>{ fflateLoad = null; rej(new Error("load")); }; document.head.appendChild(s); });
  return fflateLoad;
}
async function isZip(file){ const b = new Uint8Array(await file.slice(0,4).arrayBuffer()); return b[0]===0x50 && b[1]===0x4b; }

/* file: File/Blob。onProgress(0〜1)。結果は createParser().finish() の形 */
async function readHealthExport(file, opts, onProgress){
  const parser = createParser(opts);
  const total = file.size || 1;
  if(await isZip(file)){
    await loadFflate();
    const ff = root.fflate;
    let found = false, err = null;
    const uz = new ff.Unzip();
    uz.register(ff.UnzipInflate);
    uz.onfile = f => {
      const name = f.name || "";
      if(!/\.xml$/i.test(name) || /cda/i.test(name) || /\/(workout-routes|electrocardiograms|clinical-records)\//i.test(name)) return;
      found = true;
      const dec = new TextDecoder("utf-8");
      f.ondata = (e, chunk, final) => { if(e){ err = e; return; } parser.feed(dec.decode(chunk, {stream: !final})); };
      f.start();
    };
    for(let pos = 0; pos < total; pos += CHUNK){
      const b = new Uint8Array(await file.slice(pos, pos+CHUNK).arrayBuffer());
      uz.push(b, pos+CHUNK >= total);
      if(err) throw err;
      onProgress && onProgress(Math.min(1, (pos+CHUNK)/total));
    }
    if(!found) throw new Error("noxml");
  } else {
    const dec = new TextDecoder("utf-8");
    for(let pos = 0; pos < total; pos += CHUNK){
      const b = await file.slice(pos, pos+CHUNK).arrayBuffer();
      parser.feed(dec.decode(b, {stream: pos+CHUNK < total}));
      onProgress && onProgress(Math.min(1, (pos+CHUNK)/total));
    }
  }
  const res = parser.finish();
  if(!res.sawHealth) throw new Error("nothealth");
  return res;
}

const api = {createParser, readHealthExport, hkTime, sleepByDay, loadFflate};
root.HealthImport = api;
if(typeof module!=="undefined") module.exports = api;
})(typeof window!=="undefined" ? window : globalThis);
