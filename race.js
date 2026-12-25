/* ランニング手帳 — 目標レース・練習の時期（期分け）・自己ベストと目安のタイム（v2.23）。
   画面を使わない計算だけをここに置く。ブラウザでは window.RunRace、node（テスト）では require で使う。

   目標レースは、プロフィール（相談用の文章）の中の1行で持つ。
     目標レース：2027-03-14 ハーフマラソン 1:40:00 大会の名前
   こうしておくと、同期もバックアップも相談文への反映も、プロフィールと同じ仕組みでそのまま働く。
   時期の分け方は、コーチ用の指示（13週以上＝基礎期、12〜5週＝強化期、4〜3週＝仕上げ期、2週＝調整期、1週＝レース週、
   レース後2週＝回復期）のとおり。 */
(function(root){
"use strict";

const DISTANCES = [
  {label:"5km", km:5}, {label:"10km", km:10}, {label:"ハーフマラソン", km:21.0975}, {label:"フルマラソン", km:42.195}
];
const GOAL_RE = /^[ \t]*目標レース[：:][ \t]*(\d{4}-\d{2}-\d{2})[ \t]+(\S+)[ \t]+(\d+:\d{2}(?::\d{2})?)(?:[ \t]+(.*?))?[ \t]*$/m;
const LINE_RE = /^[ \t]*目標レース[：:].*$\n?/m;

/* ---------- 日付（JST の "YYYY-MM-DD" 文字列。時刻は使わない） ---------- */
const dayNum = k => { const [y,m,d] = k.split("-").map(Number); return Math.round(Date.UTC(y, m-1, d) / 86400000); };
const daysBetween = (from, to) => dayNum(to) - dayNum(from);
const validDate = k => /^\d{4}-\d{2}-\d{2}$/.test(k) && (() => { const [y,m,d] = k.split("-").map(Number); const t = new Date(Date.UTC(y, m-1, d)); return t.getUTCFullYear()===y && t.getUTCMonth()===m-1 && t.getUTCDate()===d; })();

/* "1:40:00"・"45:30" を秒にする。読めなければ null */
function parseTime(t){
  const p = String(t||"").trim().split(":");
  if(p.length<2 || p.length>3 || p.some(x=>!/^\d+$/.test(x))) return null;
  const n = p.map(Number);
  const sec = p.length===3 ? n[0]*3600 + n[1]*60 + n[2] : n[0]*60 + n[1];
  return sec>0 && (p.length===2 || n[1]<60) && n[p.length===3?2:1] < 60 ? sec : null;
}
const fmtTime = s => { s = Math.round(s); const h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60; const z = n => String(n).padStart(2,"0"); return h ? `${h}:${z(m)}:${z(x)}` : `${m}:${z(x)}`; };
const fmtPace = s => { const t = Math.round(s); return `${Math.floor(t/60)}:${String(t%60).padStart(2,"0")}`; };

/* ---------- 目標レース（プロフィールの1行） ---------- */
function distanceOf(label){
  const d = DISTANCES.find(x=>x.label===label);
  if(d) return d.km;
  const m = /^(\d+(?:\.\d+)?)km$/i.exec(String(label||""));
  return m && +m[1] > 0 && +m[1] <= 200 ? +m[1] : null;
}
function parseGoal(profile){
  const m = GOAL_RE.exec(String(profile||""));
  if(!m || !validDate(m[1])) return null;
  const km = distanceOf(m[2]), sec = parseTime(m[3]);
  if(km==null || sec==null) return null;
  return {date:m[1], distLabel:m[2], distKm:km, goalSec:sec, name:(m[4]||"").trim()};
}
/* プロフィールの文章に、目標レースの行を入れる（あれば置き換え、goal が null なら消す）。ほかの行はそのまま */
function setGoalLine(profile, goal){
  const text = String(profile||"");
  const line = goal ? `目標レース：${goal.date} ${goal.distLabel} ${fmtTime(goal.goalSec)}${goal.name?` ${goal.name.replace(/[\r\n]+/g," ")}`:""}` : null;
  if(LINE_RE.test(text)) return line==null ? text.replace(LINE_RE,"").replace(/\n+$/,"") : text.replace(LINE_RE, line + "\n").replace(/\n+$/,"");
  return line==null ? text : (text.replace(/\s+$/,"") + (text.trim() ? "\n" : "") + line);
}

/* ---------- 練習の時期 ----------
   today：今日（JST の日付）。goal：parseGoal の結果か null。
   レースが無い・レース後2週を過ぎたときは、指示どおり「基礎期」として扱う。 */
const PHASE_NOTE = {
  "基礎期": "走行距離とイージーの質を積む時期。閾値走は週1回まで、ロングはゆっくり長く。",
  "強化期": "閾値走とロングを両立する時期。いちばん長いロングはこの時期に置く。",
  "仕上げ期": "レースペースに慣らす時期。レースペース走を含め、距離はピークから少し減らす。",
  "調整期": "疲れを抜く時期。距離は通常の約70%に、強度は落とさず本数を減らす。",
  "レース週": "何もしない勇気。距離は約50%に、前々日に短い刺激を入れるだけ。不安でも走り足さない。",
  "回復期": "レース後2週は回復。ポイント練習は入れず、走るなら会話できるイージーだけ。"
};
function phaseOf(today, goal){
  if(!goal) return {phase:"基礎期", weeksLeft:null, daysLeft:null, note:PHASE_NOTE["基礎期"], hasGoal:false};
  const days = daysBetween(today, goal.date);
  if(days < 0){
    if(-days <= 14) return {phase:"回復期", weeksLeft:null, daysLeft:days, note:PHASE_NOTE["回復期"], hasGoal:true, passed:true};
    return {phase:"基礎期", weeksLeft:null, daysLeft:days, note:PHASE_NOTE["基礎期"], hasGoal:false, passed:true}; // 終わったレース
  }
  const weeks = Math.max(1, Math.ceil(days/7));
  const phase = weeks>=13 ? "基礎期" : weeks>=5 ? "強化期" : weeks>=3 ? "仕上げ期" : weeks===2 ? "調整期" : "レース週";
  return {phase, weeksLeft:weeks, daysLeft:days, note:PHASE_NOTE[phase], hasGoal:true};
}
/* 時期ごとの、通常の週の距離に対する倍率（null＝特になし） */
const VOLUME_FACTOR = {"調整期":0.7, "レース週":0.5};
const EASY_ONLY = new Set(["回復期"]);

/* ---------- 自己ベストと目安 ---------- */
const TARGETS = [{label:"3km", km:3}, {label:"5km", km:5}, {label:"10km", km:10}, {label:"ハーフマラソン", km:21.0975}];
/* 記録（runs：{id: run}）から、距離ごとの最速を探す。
   ・km毎ペース（splits）があり、距離が整数kmなら、その中のいちばん速い連続区間
   ・なければ、距離がちょうどその距離（+5%以内）の記録で、記録全体の時間から換算
   どちらでもないもの（その距離まで走っていない）は数えない。 */
function bestEfforts(runs, targets){
  targets = targets || TARGETS;
  const out = [];
  for(const t of targets){
    let best = null;
    for(const [id, r] of Object.entries(runs||{})){
      if(!r || !(r.distanceKm >= t.km) || !(r.durationSec > 0)) continue;
      let sec = null, how = null;
      const sp = Array.isArray(r.splits) ? r.splits.filter(x=>x>0) : [];
      if(Number.isInteger(t.km) && sp.length >= t.km && sp.length <= Math.ceil(r.distanceKm)){
        let w = 0; for(let i=0;i<t.km;i++) w += sp[i];
        let m = w;
        for(let i=t.km;i<sp.length;i++){ w += sp[i] - sp[i-t.km]; if(w < m) m = w; }
        sec = m; how = "km毎ペースの最速区間";
      } else if(r.distanceKm <= t.km*1.05){
        sec = r.durationSec * t.km / r.distanceKm; how = "記録全体から換算";
      }
      if(sec==null) continue;
      if(!best || sec < best.sec) best = {label:t.label, km:t.km, sec:Math.round(sec), date:r.date, id, how};
    }
    if(best) out.push(best);
  }
  return out;
}
/* 自己ベストから目標の距離の目安タイムを出す（Riegel の式：T2 = T1 × (D2/D1)^1.06）。
   目標より短い距離でいちばん長いものを使う。全力で走った記録ではないと実力より遅く出るし、
   走り込みが足りない長い距離では実力より速く出る。あくまで参考。 */
function predict(pbs, targetKm){
  const base = (pbs||[]).filter(p=>p.km >= 3 && p.km <= targetKm).sort((a,b)=>b.km-a.km)[0];
  if(!base) return null;
  const sec = base.km === targetKm ? base.sec : Math.round(base.sec * Math.pow(targetKm/base.km, 1.06));
  return {fromLabel: base.label, fromSec: base.sec, sec};
}
/* 目標との差：目標ペース（秒/km）・目安タイム・差（正＝目標より遅い） */
function gap(goal, pred){
  const goalPace = goal.goalSec / goal.distKm;
  if(!pred) return {goalPace, predPace:null, diffSec:null};
  return {goalPace, predPace: pred.sec / goal.distKm, diffSec: pred.sec - goal.goalSec};
}

const api = {DISTANCES, TARGETS, PHASE_NOTE, VOLUME_FACTOR, EASY_ONLY, daysBetween, validDate, parseTime, fmtTime, fmtPace, distanceOf, parseGoal, setGoalLine, phaseOf, bestEfforts, predict, gap};
if(typeof module !== "undefined" && module.exports) module.exports = api;
else root.RunRace = api;
})(typeof window !== "undefined" ? window : globalThis);
