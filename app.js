/* ランニング手帳 — standalone version. All data stays on this phone (localStorage). No AI service is used. */
"use strict";
const APP_VERSION = "2.25";
/* 更新の内容（新しい順）。バージョンを上げたら、ここにも本人向けのやさしい言葉で足す。
   画面上部のバージョン（v2.19 など）を押すと出る */
const CHANGELOG = [
  ["2.25", "2026-12-25", ["4週間の予定案を、週ごとにカレンダーへ追加できるようにしました（「この週をカレンダーに追加」）。追加した週だけが置き換わり、ほかの週の予定はそのままです。続けて別の週も追加できます。4週まとめて追加するボタンも残しています"]],
  ["2.24", "2026-12-25", ["画面上部に「食事」のページを追加しました。食事を、朝食・昼食・夕食・間食・補給に分けて、品目ごとのエネルギー・たんぱく質・脂質・炭水化物・食物繊維・食塩相当量で記録できます", "食事の写真を選ぶと、Gemini（設定で API キーを入れたとき）が品目と栄養を推定します。ChatGPT などに頼む文章をコピーして、回答を貼り付ける方法もあります。推定値は、確認して直してから保存します（写真は保存しません）", "食事のカレンダー・週のまとめ（朝・昼・夕がそろった日の平均とたんぱく質・脂質・炭水化物の割合）・記録の一覧を見られます。ランの週のまとめと AI への相談文にも、食事の傾向を入れます", "食事の数字は事実として並べるだけで、目標や「摂りすぎ」の判定はしません"]],
  ["2.23", "2026-12-25", ["目標レース（日にち・距離・目標タイム）を設定タブで登録できるようにしました。登録すると、レースまでの残り週数に合わせて「基礎期・強化期・仕上げ期・調整期・レース週・回復期」を週のまとめに出し、調整期とレース週は距離を自動で減らします", "ランの記録のタブに、3km・5km・10km・ハーフの自己ベストと、そこから計算した目標までの目安を出すようにしました（全力で走った記録ではないので、目安は遅めに出ます）", "目標レースと自己ベストを、AIへの相談文にも入れるようにしました"]],
  ["2.22", "2026-12-25", ["ランの記録に、天気・気温（自分で測った値）・履いたシューズ・補給（ジェルや水分）・痛みの部位を残せるようにしました", "心拍がおかしいと感じた回は、記録のなかで「心拍を集計から外す」を選べます", "シューズの走行距離を自動で足していき、買い替えの目安（500km）が近づくとお知らせします。設定タブで登録します", "週のまとめに、前の週と比べた距離の増え方（上限+10%）を出すようにしました"]],
  ["2.21", "2026-12-11", ["Gemini で、無料の枠では使えないモデルに当たって「上限に達しました」と出る問題を直しました。無料で使えるモデルを自動で探して切り替えます", "うまくいかなかったときに、Google からの説明も見られるようにしました"]],
  ["2.20", "2026-12-11", ["Gemini で「選んだモデルが見つかりませんでした」と出る問題を直しました。使えるモデルを自動で探して切り替えます"]],
  ["2.19", "2026-12-11", ["Gemini の API キーが「形が違う」と断られて保存できない問題を直しました", "体のページから、体重計アプリの「データの比較」画面の画像で記録を追加できるようにしました（体の記録タブ・体のカレンダー・右下の＋）", "バージョンを押すと、このように更新の内容を見られるようにしました"]],
  ["2.18", "2026-12-11", ["画面上部で「ランニング」と「体」のページを切り替えられるようにしました。それぞれにカレンダー・週のまとめ・記録があります", "記録タブで期間（1か月・3か月・1年・全期間・期間を指定）を選び、その期間をAIに相談できるようにしました", "自分の API キーを入れると、アプリを移らずにこのサイトの中で Gemini に相談し、続けて質問できるようにしました"]],
  ["2.17", "2026-12-11", ["体重・体組成を記録できるようにしました（体重計アプリの書き出しファイル・比較画面のスクショ・手入力）", "体の記録の推移を、7日間の平均の線と4週前との差で見られるようにしました"]],
  ["2.16", "2026-12-11", ["AIの回答の予定の案を、直してからカレンダーに入れられるようにしました", "AIの成長メモを、表と図で残せるようにしました"]],
  ["2.15", "2026-12-11", ["AIへの相談で、対象（1回・1週間・期間・選んだ記録）と目的を選べるようにしました", "ChatGPT／Gemini を開いて相談できるようにしました"]],
  ["2.14", "2026-12-11", ["同期・プロフィール・ヘルスケアの取り込み・バックアップを「設定」タブにまとめました"]],
  ["2.13", "2026-12-11", ["カレンダーを左右にスワイプして月を移せるようにしました"]],
  ["2.12", "2026-12-11", ["記録の見える化：六角形グラフ・推移・比較・並べ替えを追加しました"]],
  ["2.11", "2026-12-11", ["スクショの読み取りの改善（開始時刻・km毎のバー）"]],
  ["2.10", "2026-12-11", ["スクショの読み取りの改善（km毎のバー・端数の区間）"]],
  ["2.9", "2026-12-11", ["スクショの読み取りの改善（km毎ペースの抜けを小計で補う）"]],
  ["2.8", "2026-12-11", ["スクショの読み取りの改善（灰色の文字・距離・メーター・ストライド）"]],
  ["2.7", "2026-12-11", ["縦長のスクショを読めるようにし、記録する項目を増やしました"]],
  ["2.6", "2026-12-11", ["週のまとめを今週と先週だけにして開閉できるように・上に戻るボタン・バージョン表示"]],
  ["2.5", "2026-12-11", ["ほかの端末との同期（GitHub の非公開の保存先）を追加しました"]],
];

/* ---------- constants ---------- */
const TYPES = {
  easy:{label:"イージー",cls:"t-easy"}, recovery:{label:"リカバリー",cls:"t-recovery"},
  long:{label:"ロング",cls:"t-long"}, threshold:{label:"閾値走",cls:"t-threshold"},
  interval:{label:"インターバル",cls:"t-interval"}, race:{label:"レースペース",cls:"t-race"},
  rest:{label:"休養",cls:"t-rest"}
};
const POINT = new Set(["long","threshold","interval","race"]);
const RPE_CAP = ["とても楽","楽","楽","やや楽","ややきつい","ややきつい","きつい","かなりきつい","非常にきつい","限界"];
const FATIGUE_CAP = ["元気","少し疲れ","疲れ","かなり疲れ","限界"];
/* 天気は自分で感じたものを選ぶ（時計の気温センサーは体温や日差しで高く出るので、気温も手入力にする） */
const WEATHERS = ["晴れ","くもり","雨","雪","路面が凍っていた"];
const PAIN_PARTS = ["ふくらはぎ","すね","ひざ","太もも","足首","足の裏・かかと","股関節","腰","その他"];
const SHOE_WARN_KM = 500;          // 買い替えの目安（一般に500〜800km）
const HOLIDAYS = new Set(["2026-10-12","2026-11-03","2026-11-23","2027-01-01","2027-01-11","2027-02-11","2027-02-23","2027-03-22","2027-04-29","2027-05-03","2027-05-04","2027-05-05"]);
const EST_MAX_HR = 197;            // 220 - 23歳（推定）
const EASY_HR_LIMIT = Math.round(EST_MAX_HR * 0.80);
const DEFAULT_EASY = [400, 430];   // 6:40-7:10 /km（推定）
const STORE_KEY = "runbook.v1";

/* ---------- date helpers (JST, 5:00 cutoff) ---------- */
const pad = n => String(n).padStart(2,"0");
const key = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`;
const fromKey = k => { const [y,m,d] = k.split("-").map(Number); return new Date(Date.UTC(y,m-1,d)); };
const addDays = (k,n) => { const d = fromKey(k); d.setUTCDate(d.getUTCDate()+n); return key(d); };
const dow = k => (fromKey(k).getUTCDay()+6)%7; // 0 = Mon
const mondayOf = k => addDays(k,-dow(k));
const logicalToday = () => key(new Date(Date.now() + 4*3600e3)); // JST(+9) − 5h
const jstNowText = () => { const d = new Date(Date.now()+9*3600e3); return `${key(d)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`; };
function logicalDateOf(start){
  const m = String(start||"").match(/(\d{4})\D(\d{1,2})\D(\d{1,2})\D+(\d{1,2}):(\d{2})/);
  if(!m) return null;
  let k = `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  if(+m[4] < 5) k = addDays(k,-1);
  return k;
}
const md = k => { const d = fromKey(k); return `${d.getUTCMonth()+1}/${d.getUTCDate()}`; };
const WD = ["月","火","水","木","金","土","日"];
const mdw = k => `${md(k)}(${WD[dow(k)]})`;
// 先に全体を丸めてから分・秒に分ける（359.6秒を 5'60" にしない）
const fmtPace = s => { if(!s) return "—"; const t = Math.round(s); return `${Math.floor(t/60)}'${pad(t%60)}"`; };
const paceTxt = s => { const t = Math.round(s); return `${Math.floor(t/60)}:${pad(t%60)}`; };
const fmtDur = s => { if(!s) return "—"; s=Math.round(s); const h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=s%60; return h ? `${h}:${pad(m)}:${pad(x)}` : `${m}:${pad(x)}`; };
const parseDur = t => { if(t==null||t==="") return null; const p = String(t).trim().split(/[:'"’”]+/).filter(Boolean).map(Number); if(p.some(isNaN)) return null; return p.length===3 ? p[0]*3600+p[1]*60+p[2] : p.length===2 ? p[0]*60+p[1] : p[0]*60; };
const num = v => { if(v===""||v==null) return null; const n = Number(v); return isFinite(n) ? n : null; };
const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const r1 = n => Math.round(n*10)/10;
const r05 = n => Math.round(n*2)/2;

/* ---------- local store ---------- */
function loadDB(){
  try{ const d = JSON.parse(localStorage.getItem(STORE_KEY)); if(d && d.runs) return d; }catch(e){}
  return null;
}
let DB = loadDB();
let storageOK = true;
if(!DB){
  DB = {runs:{}, plans:{}, weeks:{}, createdAt: jstNowText()};
  // 初期の仮予定（11月：基礎期、週間距離は前週比+10%以内）
  const seed = [["2026-11-04",2.5,"会話できる速さで"],["2026-11-07",3,"週末はゆっくり長め"],["2026-11-11",2.5,"走る習慣づくり"],["2026-11-14",3.5,"週末はゆっくり長め"],
                ["2026-11-18",3,"走る習慣づくり"],["2026-11-21",3.6,"週末はゆっくり長め"],["2026-11-25",2.5,"回復週"],["2026-11-28",3,"回復週"]];
  if(logicalToday() < "2026-11-04") seed.forEach(([d,km,note])=>DB.plans[d]={date:d,type:"easy",distanceKm:km,durationMin:null,pace:"6:40-7:10",note,source:"auto",updatedAt:jstNowText()});
  persist();
}
if(!DB.body) DB.body = {};
if(!DB.shoes) DB.shoes = {}; // シューズ（キーは登録日から始まる id）
if(!DB.meals) DB.meals = {}; // 食事（キーは日付から始まる id）
if(!DB.insights) DB.insights = {}; // AIの成長メモ（キーは保存した日時）
if(!DB.deleted) DB.deleted = {};
/* 保存。fromSync=true は同期で取り込んだ内容の保存（この端末での変更として数えない） */
function persist(fromSync){
  if(!fromSync && window.RunSync) RunSync.onPersist(DB); // 変わった記録に更新時刻、消えた記録に削除の印を付ける
  try{ localStorage.setItem(STORE_KEY, JSON.stringify(DB)); storageOK = true; }catch(e){ storageOK = false; }
}
if(window.RunSync) RunSync.init({getDB:()=>DB, save:()=>persist(true), onStatus:()=>updateSyncBar(), onChange:merged=>{ if(merged) render(); else updateSyncBar(); }});
const setRun = (id,d) => { DB.runs[id] = d; persist(); };
const delRun = id => { delete DB.runs[id]; persist(); };
const setPlan = (k,d) => { DB.plans[k] = d; persist(); };
const delPlan = k => { delete DB.plans[k]; persist(); };
const setWeek = (k,d) => { DB.weeks[k] = d; persist(); };

/* ---------- state ---------- */
const S = { tab:"cal", sel:logicalToday(), view:null, oldWeeks:false, cmp:null }; // cmp：比べる記録を選んでいるときの id の配列
/* 画面の表示の好み（週のまとめの開閉）。記録データとは別に、この端末だけに保存する（同期しない） */
const UI_KEY = "runbook.ui.v1";
const UI = (()=>{ try{ return JSON.parse(localStorage.getItem(UI_KEY)) || {}; }catch(e){ return {}; } })();
if(!UI.folded) UI.folded = {};
const saveUI = () => { try{ localStorage.setItem(UI_KEY, JSON.stringify(UI)); }catch(e){} };
{ const t = fromKey(logicalToday()); S.view = {y:t.getUTCFullYear(), m:t.getUTCMonth()}; }
/* 見るページ：run（ランニング）か body（体）。それぞれにカレンダー・週のまとめ・記録がある。この端末に覚える */
S.page = UI.page==="body" ? "body" : UI.page==="meal" ? "meal" : "run";
const isBody = () => S.page==="body";
const isMeal = () => S.page==="meal";

const runsOn = k => Object.entries(DB.runs).filter(([,r])=>r.date===k).sort((a,b)=>String(a[1].startAt).localeCompare(String(b[1].startAt)));
function weekStats(mon){
  const days = [...Array(7)].map((_,i)=>addDays(mon,i));
  const runs = days.flatMap(d=>runsOn(d).map(([id,r])=>({id,...r})));
  const plans = days.map(d=>DB.plans[d]).filter(Boolean);
  const km = runs.reduce((a,r)=>a+(r.distanceKm||0),0);
  const sec = runs.reduce((a,r)=>a+(r.durationSec||0),0);
  const planRunsArr = plans.filter(p=>p.type!=="rest");
  const planKm = planRunsArr.reduce((a,p)=>a+(p.distanceKm||0),0);
  const doneDays = planRunsArr.filter(p=>runsOn(p.date).length).length;
  const rpes = runs.map(r=>r.rpe).filter(Boolean), fats = runs.map(r=>r.fatigue).filter(Boolean);
  const hrs = runs.filter(r=>r.avgHr && r.durationSec && !hrSuspicious(r));
  const avgHr = hrs.length ? hrs.reduce((a,r)=>a+r.avgHr*r.durationSec,0)/hrs.reduce((a,r)=>a+r.durationSec,0) : null;
  const longest = runs.reduce((a,r)=>Math.max(a,r.distanceKm||0),0);
  return {days, runs, plans, km, sec, planKm, planRuns:planRunsArr.length, doneDays, longest,
    avgPace: km ? sec/km : null, avgHr, avgRpe: rpes.length ? rpes.reduce((a,b)=>a+b,0)/rpes.length : null,
    maxFatigue: fats.length ? Math.max(...fats) : null, pain: runs.some(hasPain)};
}
const hasPain = r => !!r.pain || /痛|違和感/.test(r.memo||"");
function hrSuspicious(r){
  if(!r.avgHr) return false;
  if(r.hrExclude) return true;     // 本人が「この回の心拍は外す」と選んだ回
  if(r.avgHr < 70 || r.avgHr > 215) return true;
  if(r.maxHr && r.avgHr > r.maxHr) return true;
  // 体感がかなり楽（RPE≦3）なのに心拍が推定最大の90%以上 → 手首心拍の誤作動の可能性
  if(r.rpe && r.rpe <= 3 && r.avgHr >= EST_MAX_HR*0.9) return true;
  return false;
}

/* ---------- シューズ ---------- */
const shoeList = () => Object.entries(DB.shoes||{}).map(([id,s])=>({id,...s})).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
// 走行距離＝最初に入れた距離＋そのシューズで記録したランの距離の合計
const shoeKm = id => { const s = (DB.shoes||{})[id]; return s ? (s.startKm||0) + Object.values(DB.runs).filter(r=>r.shoeId===id).reduce((a,r)=>a+(r.distanceKm||0),0) : 0; };
const shoeName = id => { const s = (DB.shoes||{})[id]; return s ? s.name : ""; };
/* 記録の天気・シューズ・補給をひとことにまとめる（記録の一覧・AIへの相談文で共通） */
const extraBits = r => [r.weather||"", r.tempC!=null?`気温${r.tempC}℃`:"", r.shoeId&&shoeName(r.shoeId)?`シューズ ${shoeName(r.shoeId)}`:"", r.fuel?`補給 ${r.fuel}`:""].filter(Boolean);

/* ---------- rendering ---------- */
const $ = id => document.getElementById(id);
/* 同期の状態（未送信・エラー）を、画面上部の帯で知らせる */
function updateSyncBar(){
  const el = $("syncBar"); if(!el || !window.RunSync) return;
  const s = RunSync.status();
  let html = "", cls = "";
  // 送れなかったときだけ出す（保存直後の、自動で送るまでの数秒間は出さない）
  if(s.configured && s.error){ cls = s.stopped ? "bad" : "warn"; html = s.stopped ? "同期が止まっています。タップして設定を確認してください" : (s.pending ? "未送信の変更があります。通信できるときに自動で送ります" : "同期できませんでした。タップして確認してください"); }
  el.hidden = !html; el.className = `syncbar ${cls}`; el.textContent = html;
}
function syncCard(){
  const s = RunSync.status();
  const when = s.lastSyncAt ? new Date(s.lastSyncAt + 9*3600e3).toISOString().slice(5,16).replace("-","/").replace("T"," ") : null;
  const stateLine = !s.configured ? `<div class="small muted">今はこの端末の中だけに保存しています。</div>`
    : `<div class="small">保存先：<b>${esc(s.repo)}</b>（トークン設定済み）</div>
       <div class="small ${s.error?"":"muted"}">${s.error ? `<span class="pill ${s.stopped?"bad":"warn"}">${s.stopped?"停止中":"未送信あり"}</span> ${esc(s.error.msg)}`
         : s.pending ? `<span class="pill warn">未送信あり</span> まもなく送ります。` : when ? `最後に同期：${when}` : "まだ同期していません。"}</div>`;
  const form = `<div class="field"><label for="syncRepo">保存先のリポジトリ</label><input id="syncRepo" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(s.repo)}"></div>
    <div class="field"><label for="syncToken">トークン${s.hasToken?"（入れ直すときだけ）":""}</label><input id="syncToken" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…"></div>`;
  const howto = `<details class="small"><summary>トークンの作り方</summary><ol class="clean-ol">
    <li>GitHub の Settings → Developer settings → Personal access tokens → <b>Fine-grained tokens</b> → Generate new token</li>
    <li>Repository access：<b>Only select repositories</b> で <b>runbook_data</b> だけを選ぶ</li>
    <li>Permissions：Repository permissions の <b>Contents</b> を <b>Read and write</b> にする（ほかは変えない）</li>
    <li>有効期限を選んで作成し、表示されたトークンをコピーしてここに貼る</li></ol>
    <div>トークンはこの端末の中だけに保存し、バックアップや相談文には入りません。チャット・Issue・メモなど、ほかの場所には貼らないでください。</div></details>`;
  return `<div class="section" id="syncSection"><div class="card"><b>ほかの端末と同期（GitHub）</b>
    <div class="small muted">Safari・ホーム画面のアプリ・パソコンで同じデータを使えます。通信できないときもこの端末に保存され、あとで送られます。</div>
    ${stateLine}${form}${howto}
    <div class="btns"><button class="btn primary" id="syncSave">${s.configured?"設定を保存して同期":"保存して同期を始める"}</button>${s.configured?`<button class="btn ghost" id="syncNowBtn">今すぐ同期</button>`:""}</div>
    ${s.configured?`<button class="btn ghost" id="syncOff">この端末で同期をやめる</button>`:""}</div></div>`;
}
/* 更新の内容を見る。開いたら、このバージョンは見たことにする（バージョンの横の印を消す） */
function openChanges(){
  UI.seenVer = APP_VERSION; saveUI(); render();
  const item = ([v, d, list], open) => `<details class="card"${open?" open":""}><summary><b class="num">v${esc(v)}</b>${v===APP_VERSION?`<span class="pill" style="margin-left:6px">今のバージョン</span>`:""}<span class="small muted num" style="margin-left:6px">${esc(d.replace(/-/g,"/"))}</span></summary><ul class="clean-ul">${list.map(t=>`<li>${esc(t)}</li>`).join("")}</ul></details>`;
  openSheet(`<div class="row between"><h3>更新の内容</h3><button class="btn ghost sm" data-close-sheet="1">閉じる</button></div>
    ${CHANGELOG.map((c,i)=>item(c, i<2)).join("")}
    <div class="small muted">新しいバージョンにならないときは、画面を下に引っぱって更新してください。</div>`);
}
function render(){
  document.querySelectorAll(".tab").forEach(b=>b.setAttribute("aria-selected", b.dataset.tab===S.tab));
  $("dowRow").hidden = S.tab!=="cal";
  $("prev").hidden = $("next").hidden = $("todayBtn").hidden = $("verLabel").hidden = S.tab!=="cal";
  $("verLabel").textContent = `v${APP_VERSION}`;
  $("verLabel").classList.toggle("new", UI.seenVer !== APP_VERSION); // まだ更新の内容を見ていない
  $("verLabel").setAttribute("aria-label", `バージョン ${APP_VERSION}。押すと更新の内容を見られます`);
  $("fab").hidden = !!S.cmp || S.tab==="set"; // 比べる記録を選んでいる間と設定タブでは隠す
  $("fab").setAttribute("aria-label", isBody() ? "体の記録を入れる" : isMeal() ? "食事を記録" : "ランを記録");
  $("pageSw").hidden = S.tab==="set"; // 設定は2つのページで共通
  document.querySelectorAll("#pageSw [data-page]").forEach(b=>b.setAttribute("aria-selected", b.dataset.page===S.page));
  document.body.classList.toggle("page-body", isBody());
  document.body.classList.toggle("page-meal", isMeal());
  if(S.cmp) $("toTop").hidden = true;
  const main = $("main");
  if(S.tab==="cal"){ $("monthLabel").innerHTML = `${S.view.m+1}月<small class="num">${S.view.y}</small>`; main.innerHTML = isBody() ? renderBodyCal() : isMeal() ? renderMealCal() : renderCal(); }
  else if(S.tab==="weeks"){ $("monthLabel").textContent = isBody() ? "体の週のまとめ" : isMeal() ? "食事の週のまとめ" : "週のまとめ"; main.innerHTML = isBody() ? renderBodyWeeks() : isMeal() ? renderMealWeeks() : renderWeeks(); }
  else if(S.tab==="set"){ $("monthLabel").textContent = "設定"; main.innerHTML = renderSettings(); }
  else { $("monthLabel").textContent = isBody() ? "体の記録" : isMeal() ? "食事の記録" : "ランの記録"; main.innerHTML = isBody() ? renderBodyLog() : isMeal() ? renderMealLog() : renderLog(); }
  updateSyncBar();
}
const storeNote = () => storageOK ? "" : `<div class="note bad" style="margin-top:12px">この端末に保存できませんでした。プライベートブラウズを切るか、空き容量を確認してください。</div>`;

function renderCal(){
  const {y,m} = S.view;
  const first = key(new Date(Date.UTC(y,m,1)));
  const last = key(new Date(Date.UTC(y,m+1,0)));
  let k = mondayOf(first);
  const end = addDays(mondayOf(last),6);
  const today = logicalToday();
  let cells = "";
  while(k <= end){
    const d = fromKey(k), wd = dow(k);
    const cls = ["cell", d.getUTCMonth()!==m?"out":"", wd===5?"sat":"", wd===6?"sun":"", HOLIDAYS.has(k)?"hol":"", k===today?"today":"", k===S.sel?"sel":""].join(" ");
    const p = DB.plans[k], runs = runsOn(k);
    let chips = "";
    if(p){ const t = TYPES[p.type]||TYPES.easy; chips += `<span class="chip plan ${t.cls} ${runs.length?"done":""}">${t.label}${p.distanceKm?" "+p.distanceKm:""}</span>`; }
    runs.forEach(([,r])=>{ chips += `<span class="chip run ${(r.fatigue>=4||hasPain(r))?"hi":""} num">✓${r.distanceKm!=null?r1(r.distanceKm):""}km</span>`; });
    cells += `<button class="cell ${cls}" data-day="${k}" aria-label="${mdw(k)}"><span class="d num">${d.getUTCDate()}</span>${chips}</button>`;
    k = addDays(k,1);
  }
  const legend = `<div class="legend">${Object.values(TYPES).map(t=>`<span><i class="${t.cls}"></i>${t.label}</span>`).join("")}<span><i style="box-shadow:inset 0 0 0 1.5px var(--c-run)"></i>実施</span></div>`;
  return `${storeNote()}<div class="cal">${cells}</div>${legend}${renderDay(S.sel)}${autoBanner()}<div class="section"><button class="btn ghost" data-answer-paste="1">AIの回答を貼り付けて予定に入れる</button></div>`;
}

function autoBanner(){
  const prev = addDays(mondayOf(logicalToday()),-7);
  const w = DB.weeks[prev];
  if(w && w.proposalStatus==="pending" && (w.proposals||[]).length)
    return `<div class="section"><button class="banner" style="border:0;text-align:left" data-goto-weeks="1"><b>来週の予定の変更候補があります。</b><span class="muted">週のまとめで確認</span></button></div>`;
  return "";
}

function renderDay(k){
  const p = DB.plans[k], runs = runsOn(k);
  const st = weekStats(mondayOf(k));
  const pct = st.planKm ? Math.min(100, st.km/st.planKm*100) : (st.km?100:0);
  let planHtml;
  if(p){
    const t = TYPES[p.type]||TYPES.easy;
    const bits = [p.distanceKm?`${p.distanceKm} km`:"", p.durationMin?`${p.durationMin} 分`:"", p.pace?`${esc(p.pace)}/km`:""].filter(Boolean).join(" ・ ");
    planHtml = `<button class="card" style="border:0;text-align:left;width:100%" data-edit-plan="${k}">
      <div class="row between"><span class="tag ${t.cls}">${t.label}</span><span class="small muted">${p.source==="auto"?"自動提案から":"予定"}</span></div>
      ${bits?`<div class="num" style="font-weight:700">${bits}</div>`:""}
      ${p.note?`<div class="small muted">${esc(p.note)}</div>`:""}</button>`;
  } else {
    planHtml = `<button class="empty" data-edit-plan="${k}">予定はありません。タップして予定を入れる</button>`;
  }
  const runHtml = runs.length ? runs.map(([id,r])=>runCard(id,r)).join("") :
    `<button class="empty" data-new-run="${k}">この日の記録はありません。Mi Fitnessのスクショから記録する</button>`;
  return `<div class="section">
    <div class="sec-h"><h2>${mdw(k)}</h2><span class="sub num">この週 ${r1(st.km)} / ${r1(st.planKm)} km</span></div>
    <div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
    ${planHtml}${runHtml}</div>`;
}
function bodyBits(b){
  if(!b) return [];
  return [...RunBody.bits(b), b.restingHr!=null?`安静時心拍 ${b.restingHr}`:"", b.sleepMin?`睡眠 ${fmtSleep(b.sleepMin)}`:""].filter(Boolean);
}
const fmtSleep = m => `${Math.floor(m/60)}時間${pad(Math.round(m%60))}分`;

function bodyWeek(mon){
  const days = [...Array(7)].map((_,i)=>DB.body[addDays(mon,i)]).filter(Boolean);
  const avg = f => { const v = days.map(d=>d[f]).filter(x=>x!=null); return v.length ? v.reduce((a,b)=>a+b,0)/v.length : null; };
  return {n:days.length, weight:avg("weight"), bodyFat:avg("bodyFat"), restingHr:avg("restingHr"), sleepMin:avg("sleepMin"), shortSleep:days.filter(d=>d.sleepMin && d.sleepMin<360).length};
}

function runCard(id,r){
  const flags = [];
  if(r.rpe) flags.push(`<span class="pill ${r.rpe>=8?"bad":r.rpe>=6?"warn":"ok"}">強度 ${r.rpe}/10</span>`);
  if(r.fatigue) flags.push(`<span class="pill ${r.fatigue>=4?"bad":r.fatigue>=3?"warn":"ok"}">疲労 ${r.fatigue}/5</span>`);
  if(hasPain(r)) flags.push(`<span class="pill bad">痛み・違和感${r.painPart?`（${esc(r.painPart)}）`:""}</span>`);
  if(r.weather || r.tempC!=null) flags.push(`<span class="pill">${esc([r.weather||"", r.tempC!=null?`${r.tempC}℃`:""].filter(Boolean).join(" "))}</span>`);
  if(!r.rpe || !r.fatigue) flags.push(`<span class="pill warn">体感を入力</span>`);
  const t = String(r.startAt||"").slice(11,16);
  const ty = TYPES[runTypeOf(r)];
  const sel = S.cmp && S.cmp.includes(id);
  return `<button class="runitem${S.cmp?" picking":""}${sel?" picked":""}" data-run="${id}"${S.cmp?` aria-pressed="${!!sel}"`:""}>
    ${S.cmp?`<span class="pick" aria-hidden="true">${sel?"✓":""}</span>`:""}
    <div class="dt"><b class="num">${r.distanceKm!=null?r1(r.distanceKm):"—"}</b><span class="small muted">km</span></div>
    <div class="mid"><div class="num" style="font-weight:700">${fmtDur(r.durationSec)} ・ ${fmtPace(r.paceSec)}/km${r.avgHr?` ・ ${r.avgHr} bpm`:""}</div>
    <div class="row small muted num" style="gap:6px"><span class="tag ${ty.cls}" style="font-size:10px;padding:1px 7px">${ty.label}</span>${t?t+" スタート":""}</div>
    <div class="row" style="flex-wrap:wrap;gap:4px;margin-top:4px">${flags.join("")}</div></div></button>`;
}

/* 目標レースと自己ベスト（ランの記録のタブ）。目安のタイムは、最速の区間から計算した参考値 */
function goalCard(){
  const g = goalOf(), ph = RunRace.phaseOf(logicalToday(), g), pbs = RunRace.bestEfforts(DB.runs);
  if(!g && !pbs.length) return "";
  let html = `<div class="section"><div class="card"><b>目標レースと自己ベスト</b>`;
  if(g && ph.hasGoal){
    html += `<div class="num">${esc(g.name||g.distLabel)}（${esc(g.date.replace(/-/g,"/"))}）まで あと${ph.daysLeft}日${ph.weeksLeft!=null?`（残り${ph.weeksLeft}週）`:""}</div>
      <div><span class="pill ok">${esc(ph.phase)}</span> <span class="small">${esc(ph.note)}</span></div>
      <div class="small num">目標 ${esc(g.distLabel)} ${RunRace.fmtTime(g.goalSec)}（${RunRace.fmtPace(g.goalSec/g.distKm)}/km）</div>`;
  } else if(g){
    html += `<div class="small muted">登録した目標レース（${esc(g.date.replace(/-/g,"/"))}）は終わりました。次の目標は、設定タブで登録できます。</div>`;
  }
  if(pbs.length) html += `<div class="flabel">記録から拾った最速</div>`+pbs.map(x=>`<div class="row between small num"><span>${esc(x.label)}</span><b>${RunRace.fmtTime(x.sec)}</b><span class="muted">${esc(md(x.date))}・${esc(x.how)}</span></div>`).join("");
  const goalKm = g && ph.hasGoal ? g.distKm : 21.0975;
  const pred = RunRace.predict(pbs, goalKm);
  if(pred){
    const label = g && ph.hasGoal ? g.distLabel : "ハーフマラソン";
    html += `<div class="small num" style="margin-top:6px">${esc(label)}の目安：${RunRace.fmtTime(pred.sec)}（${esc(pred.fromLabel)}の最速から計算）`;
    if(g && ph.hasGoal){ const gp = RunRace.gap(g, pred); html += `<br>目標との差：${gp.diffSec>0?`目標より ${RunRace.fmtTime(gp.diffSec)} 遅い`:gp.diffSec<0?`目標より ${RunRace.fmtTime(-gp.diffSec)} 速い`:"目標と同じ"}（目安 ${RunRace.fmtPace(gp.predPace)}/km ・ 目標 ${RunRace.fmtPace(gp.goalPace)}/km）`; }
    html += `</div><div class="small muted">全力で走った記録ではないので、今の実力より遅めに出ます。長い距離が増えると変わります。レースの結果を約束するものではありません。</div>`;
  } else if(pbs.length) html += `<div class="small muted">3km以上のランが増えると、ハーフの目安タイムを出します。</div>`;
  return html + `</div></div>`;
}
function renderLog(){
  const list = Object.entries(DB.runs).sort((a,b)=>String(b[1].date+b[1].startAt).localeCompare(String(a[1].date+a[1].startAt)));
  const total = list.reduce((a,[,r])=>a+(r.distanceKm||0),0);
  const last28 = addDays(logicalToday(),-27);
  const km28 = list.filter(([,r])=>r.date>=last28).reduce((a,[,r])=>a+(r.distanceKm||0),0);
  const head = `<div class="section"><div class="stats">
    <div class="stat"><b class="num">${list.length}</b><span>回</span></div>
    <div class="stat"><b class="num">${r1(km28)}</b><span>直近4週 km</span></div>
    <div class="stat"><b class="num">${r1(total)}</b><span>累計 km</span></div></div></div>`;
  return storeNote()+head+goalCard()+periodCard("run", "ランの記録")+(list.length>=2?trendsHtml(list):"")+insightsHtml()+logListHtml(list);
}
/* Gemini のエラーの表示（説明＋Google からの説明（英語）を開いて見られる） */
const gemErrHtml = e => `<div class="note bad small">${esc(e && e.message || String(e))}${e && e.detail ? `<details><summary>Google からの説明（英語）</summary><div class="num" style="word-break:break-all">${esc(String(e.detail).slice(0,600))}</div></details>` : ""}</div>`;
/* Gemini に直接聞く設定（本人の API キー。キーはこの端末だけに保存し、同期・バックアップには入れない） */
function geminiCard(){
  const g = RunGemini.status();
  const models = S.gemModels || [g.model];
  return `<div class="section" id="gemSection"><div class="card"><b>AIに直接聞く（Gemini）</b>
    <div class="small muted">自分の Gemini の API キーを入れると、「AIに相談する」の画面で、アプリを移らずにこのサイトの中で Gemini の回答を読めます。続けて質問することもできます。</div>
    ${g.configured?`<div class="small">API キー：設定済み（末尾 ${esc(g.keyTail)}）・モデル：<b>${esc(g.model)}</b></div>`:`<div class="small muted">今は未設定です。未設定のあいだは、これまでどおり ChatGPT／Gemini のアプリを開いて相談します。</div>`}
    <div class="field"><label for="gemKey">API キー${g.configured?"（入れ直すときだけ）":""}</label><input id="gemKey" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="AIza…"></div>
    <div class="field"><label for="gemModel">モデル</label><select id="gemModel">${(models.includes(g.model)?models:[g.model,...models]).map(m=>`<option${m===g.model?" selected":""}>${esc(m)}</option>`).join("")}</select></div>
    <details class="small"><summary>API キーの作り方と注意</summary><ol class="clean-ol">
      <li>Google AI Studio（aistudio.google.com）に Google アカウントでログインする</li>
      <li>「Get API key」→「API キーを作成」で作ったキーをコピーして、ここに貼る</li></ol>
      <div>キーはこの端末の中だけに保存し、同期・バックアップ・相談文には入りません。チャット・Issue・メモなど、ほかの場所には貼らないでください。端末ごとに入れてください。</div>
      <div>無料の枠では、送った内容（プロフィール・記録）が Google のサービス改善に使われることがあります。また、1分・1日あたりに使える回数に上限があります。</div></details>
    <div class="btns"><button class="btn primary" id="gemSave">保存</button>${g.configured?`<button class="btn ghost" id="gemTest">試しに聞く</button><button class="btn ghost" id="gemModels">使えるモデルを読み込む</button>`:""}</div>
    <div id="gemMsg"></div>
    ${g.configured?`<button class="btn ghost" id="gemOff">この端末から API キーを消す</button>`:""}</div></div>`;
}
/* 設定タブ：記録そのもの以外（同期・相談用プロフィール・ヘルスケアの取り込み・バックアップ・データの引っ越し） */
/* 目標レースの登録（プロフィールの「目標レース：…」の行を書き換える） */
function raceCard(){
  const g = goalOf();
  return `<div class="section"><div class="card"><b>目標レース</b>
    <div class="small muted">登録すると、レースまでの残り週数に合わせた練習の時期を週のまとめに出し、AIへの相談文にも入ります。保存すると、下のプロフィールの「目標レース：」の行が書き換わります。</div>
    <div class="grid2"><div class="field"><label for="raceDate">レースの日</label><input type="date" id="raceDate" value="${esc(g?g.date:"")}"></div>
    <div class="field"><label for="raceDist">距離</label><select id="raceDist">${RunRace.DISTANCES.map(d=>`<option${g&&g.distLabel===d.label?" selected":""}>${esc(d.label)}</option>`).join("")}</select></div>
    <div class="field"><label for="raceTime">目標タイム（例 1:40:00）</label><input id="raceTime" value="${g?esc(RunRace.fmtTime(g.goalSec)):""}"></div>
    <div class="field"><label for="raceName">大会の名前（任意）</label><input id="raceName" value="${esc(g?g.name:"")}"></div></div>
    <div class="btns"><button class="btn ghost" id="raceSave">保存</button>${g?`<button class="btn ghost" id="raceClear">目標を消す</button>`:""}</div></div></div>`;
}
function shoeCard(){
  const rows = shoeList().map(sh=>{ const km = shoeKm(sh.id), warn = !sh.retired && km>=SHOE_WARN_KM;
    return `<div class="row between" style="gap:8px;align-items:center"><div><b>${esc(sh.name)}</b>${sh.retired?` <span class="pill">引退</span>`:""}${warn?` <span class="pill warn">買い替えの目安</span>`:""}<div class="small muted num">${r1(km)} km</div></div>
      <div class="btns" style="margin:0"><button class="btn ghost sm" data-shoe-retire="${esc(sh.id)}">${sh.retired?"戻す":"引退"}</button><button class="btn ghost sm" data-shoe-del="${esc(sh.id)}">削除</button></div></div>`; }).join("");
  return `<div class="section"><div class="card"><b>シューズ</b>
    <div class="small muted">登録しておくと、ランの記録で選ぶだけで走行距離が積み上がります。一般に${SHOE_WARN_KM}〜800kmが買い替えの目安です（体重・走り方・靴の種類で変わります）。</div>
    ${rows || `<div class="small muted">まだ登録がありません。</div>`}
    <div class="grid2"><div class="field"><label for="shoeName">名前（例：ペガサス）</label><input id="shoeName"></div><div class="field"><label for="shoeStart">すでに走った距離 km（任意）</label><input id="shoeStart" inputmode="decimal"></div></div>
    <button class="btn ghost" id="shoeAdd">追加</button></div></div>`;
}
function renderSettings(){
  const prof = `<div class="section"><div class="card"><b>相談用プロフィール</b>
    <div class="small muted">AIに相談する文章の先頭に入ります。目標や走れる日数が変わったら書き換えてください。</div>
    <div class="field"><label for="profTxt">プロフィール</label><textarea id="profTxt" rows="7">${esc(getProfile())}</textarea></div>
    <button class="btn ghost" id="profSave">保存</button></div></div>`;
  const hk = `<div class="section"><div class="card"><b>iPhoneのヘルスケアから取り込む</b>
    <div class="small muted">ヘルスケアアプリ → 右上の自分のアイコン → 「すべてのヘルスケアデータを書き出す」で作ったファイル（書き出したデータ.zip）を選ぶと、ランの記録・体重・安静時心拍・睡眠を取り込みます。ファイルはこのスマホの中だけで読み、どこにも送りません。</div>
    <div class="field"><label for="hkSince">取り込む期間</label><select id="hkSince"><option value="30">直近30日</option><option value="90" selected>直近90日</option><option value="365">直近1年</option><option value="0">すべて（時間がかかります）</option></select></div>
    <label class="btn ghost" for="hkFile" style="text-align:center">ファイルを選んで取り込む<input type="file" id="hkFile" accept=".zip,.xml,application/zip,application/xml,text/xml" hidden></label>
    ${DB.healthImportedAt?`<div class="small muted">前回の取り込み：${esc(DB.healthImportedAt)}</div>`:""}</div></div>`;
  const bi = `<div class="section" id="bodyImportSec"><div class="card"><b>体重計アプリから取り込む（INSMART Health など）</b>
    <div class="small muted">体重計アプリの書き出し機能で作ったファイル（CSV・テキスト・Excel）を選ぶと、体重・体脂肪率・筋肉量・体水分率・骨量・内臓脂肪・基礎代謝などを日ごとに取り込みます。取り込む前に内容を確認できます。ファイルはこのスマホの中だけで読み、どこにも送りません。</div>
    <div class="small muted">体重と体脂肪率だけなら、上の「ヘルスケアから取り込む」でも入ります。</div>
    <label class="btn ghost" for="biShot" style="text-align:center">「データの比較」画面のスクショから読み取る<input type="file" id="biShot" accept="image/*" multiple hidden></label>
    <div class="small muted">INSMART Health の「データの比較」画面（2回分の測定が左右に並ぶ一覧）のスクショを選ぶと、全項目を読み取ります。何枚でも選べます。読み取ったあと、測定ごとに記録するかどうかを選べます。</div>
    <label class="btn ghost" for="biFile" style="text-align:center">書き出しファイルを選んで取り込む<input type="file" id="biFile" accept=".csv,.txt,.tsv,.xlsx,text/csv,text/plain,text/tab-separated-values,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden></label></div></div>`;
  const shoes = raceCard() + shoeCard();
  const backup = (window.RunSync ? syncCard() : "") + (window.RunGemini ? geminiCard() : "") + shoes + prof + hk + bi + `<div class="section"><div class="card"><b>バックアップ</b>
    <div class="small muted">${window.RunSync && RunSync.status().configured ? "データはこの端末と GitHub（非公開）に保存されています。" : "データはこのスマホの中だけに保存されています。"}機種変更やブラウザのデータ削除に備えて、ときどき書き出してください。</div>
    <div class="btns"><button class="btn ghost" id="exportBtn">データを書き出す</button><label class="btn ghost" for="importFile" style="text-align:center">読み込む<input type="file" id="importFile" accept="application/json,.json" hidden></label></div></div></div>
    <div class="section"><div class="card"><b>データの引っ越し（Safari ⇄ ホーム画面のアプリ）</b>
    <div class="small muted">iPhoneでは、Safariで開いたときとホーム画面のアプリで開いたときで、保存場所が別々になっています。移したい側で「コピー」、移す先で「貼り付けて取り込む」を押してください。今ある記録は消えず、まとめて1つになります。</div>
    <button class="btn ghost" id="moveCopy">このデータをコピー</button>
    <div class="field"><label for="moveTxt">コピーしたデータを貼り付け</label><textarea id="moveTxt" rows="3" placeholder="ここに貼り付け"></textarea></div>
    <button class="btn ghost" id="moveIn">貼り付けて取り込む</button>
    <div class="small muted">${standalone ? "今はホーム画面のアプリで開いています。" : "今はSafariで開いています。"}記録 ${Object.keys(DB.runs).length}件・予定 ${Object.keys(DB.plans).length}件</div></div></div>`;
  return storeNote() + backup + `<div class="section" style="text-align:center"><button class="btn ghost sm" data-changes="1">ランニング手帳 v${APP_VERSION}・更新の内容を見る</button></div>`;
}
function logListHtml(list){
  let out = "";
  if(!list.length) out = `<div class="empty">まだ記録がありません。右下の＋からMi Fitnessのスクリーンショットを選ぶと、距離・ペース・心拍などを読み取って記録します。</div>`;
  // 並べ替えは表示だけ。日付順のときだけ月の見出しを付ける
  const mode = UI.logSort || "new";
  const shown = RunViz.sortEntries(list, mode), byDate = mode==="new" || mode==="old";
  if(byDate){
    // 月ごとにまとめ、見出しを押すとしまえる（しまった月はこの端末に覚える）
    const months = [];
    shown.forEach(e=>{ const mo = e[1].date.slice(0,7); const g = months[months.length-1]; if(g && g.mo===mo) g.list.push(e); else months.push({mo, list:[e]}); });
    for(const {mo, list:ms} of months){
      const fk = "m:"+mo, folded = !!UI.folded[fk];
      const km = ms.reduce((a,[,r])=>a+(r.distanceKm||0),0);
      out += `<button class="foldbtn sec-h monthhead" data-fold="${fk}" aria-expanded="${!folded}"><span class="chev">${folded?"▸":"▾"}</span><h2>${mo.slice(0,4)!==logicalToday().slice(0,4)?`${mo.slice(0,4)}年`:""}${+mo.slice(5)}月</h2><span class="sub num" style="margin-left:auto">${ms.length}回・${r1(km)}km</span></button>`;
      if(!folded) ms.forEach(([id,r])=>{ out += `<div class="small muted">${mdw(r.date)}</div>` + runCard(id,r); });
    }
  } else shown.forEach(([id,r])=>{ out += `<div class="small muted">${r.date.slice(0,4)}/${mdw(r.date)}</div>` + runCard(id,r); });
  const ctl = list.length ? `<div class="row between" style="gap:8px">
      <select id="logSort" aria-label="並べ替え">${RunViz.SORTS.map(([k,l])=>`<option value="${k}"${k===mode?" selected":""}>${l}</option>`).join("")}</select>
      ${list.length>=2?`<button class="btn ghost" data-cmp-toggle="1" style="flex:none">${S.cmp?"比べるのをやめる":"記録を比べる"}</button>`:""}</div>
    ${S.cmp?`<div class="note">比べたい記録を${RunViz.MAX_SERIES}件まで選んでください（2件以上）。</div>`:""}` : "";
  const bar = S.cmp ? `<div class="cmpbar"><span class="num">${S.cmp.length}件 選択中</span><button class="btn primary" data-cmp-go="1"${S.cmp.length<2?" disabled":""}>比べる</button></div>` : "";
  return `<div class="section">${ctl}${out}${bar}</div>`;
}

/* 記録タブの期間：1か月・3か月・1年・全期間・期間を指定。グラフ・数値の表・AIへの相談に同じ期間を使う。
   pref：run（ランの記録）か body（体の記録）。選んだ期間はこの端末に覚える */
const PERIODS = [["30","1か月"],["90","3か月"],["365","1年"],["0","全期間"],["custom","期間を指定"]];
const firstDateOf = pref => (pref==="body" ? Object.keys(DB.body).filter(k=>RunBody.bits(DB.body[k]).length) : Object.values(DB.runs).map(r=>r.date)).sort()[0];
function periodOf(pref){
  const today = logicalToday(), mode = String(UI[pref+"Period"] ?? "90");
  if(mode==="custom"){
    let from = UI[pref+"From"] || addDays(today, -27), to = UI[pref+"To"] || today;
    if(from > to) [from, to] = [to, from];
    return {mode, from, to, label:`${from.replace(/-/g,"/")}〜${to.replace(/-/g,"/")}`};
  }
  const d = +mode || 0;
  return {mode: String(d), from: d ? addDays(today, -(d-1)) : (firstDateOf(pref) || today), to: today, label: (PERIODS.find(p=>p[0]===String(d))||PERIODS[1])[1]};
}
function periodCard(pref, what){
  const p = periodOf(pref);
  const chips = PERIODS.map(([k,l])=>`<button class="btn ${k===p.mode?"primary":"ghost"} sm" data-period="${pref}:${k}" aria-pressed="${k===p.mode}">${l}</button>`).join("");
  return `<div class="section"><div class="card"><div class="flabel">見る期間</div><div class="btns seg flexwrap">${chips}</div>
    ${p.mode==="custom"?`<div class="grid2"><div class="field"><label for="${pref}From">開始日</label><input type="date" id="${pref}From" data-pfrom="${pref}" value="${p.from}"></div><div class="field"><label for="${pref}To">終了日</label><input type="date" id="${pref}To" data-pto="${pref}" value="${p.to}"></div></div>`:""}
    <div class="small muted num">${esc(p.from.replace(/-/g,"/"))} 〜 ${esc(p.to.replace(/-/g,"/"))}。下のグラフ・表・AIへの相談は、この期間の${esc(what)}を使います。</div>
    <button class="btn primary" data-consult-period="${pref}">この期間をAIに相談する</button></div></div>`;
}
/* 推移グラフ（距離・平均ペース・平均心拍）。1つのグラフに1つの量だけ（目盛りを2つ持つグラフにしない） */
function trendsHtml(list){
  const p = periodOf("run");
  const es = list.filter(([,r])=>r.date>=p.from && r.date<=p.to);
  const pts = (k, lab) => es.map(([,r])=>({date:r.date, y:r[k], label:lab(r)}));
  const lab = r => `${r1(r.distanceKm||0)}km`;
  const rows = RunViz.sortEntries(es, "old").map(([,r])=>`<tr><td class="num">${md(r.date)}</td><td class="num">${r.distanceKm!=null?r1(r.distanceKm):"—"}</td><td class="num">${fmtPace(r.paceSec)}</td><td class="num">${r.avgHr??"—"}</td></tr>`).join("");
  return `<div class="section"><div class="sec-h"><h2>推移</h2><span class="sub">${es.length}回分</span></div>
    <div class="card">
    <div class="flabel">距離（km）</div>${RunViz.trendSvg(pts("distanceKm", r=>""), {title:"距離の推移", fmt:v=>`${r1(v)}`, unit:"km"})}
    <div class="flabel">平均ペース（/km・上ほど速い）</div>${RunViz.trendSvg(pts("paceSec", lab), {title:"平均ペースの推移", fmt:fmtPace, invert:true, unit:"/km"})}
    <div class="flabel">平均心拍数（bpm）</div>${RunViz.trendSvg(pts("avgHr", lab), {title:"平均心拍数の推移", fmt:v=>`${Math.round(v)}`, unit:"bpm"})}
    <div class="small muted">点を押すと、その日の値が出ます。心拍は気温や体調でも上下します。</div>
    ${es.length?`<details><summary class="small">数値で見る</summary><table class="viz-table"><tr><th>日付</th><th class="num">km</th><th class="num">ペース</th><th class="num">平均心拍</th></tr>${rows}</table></details>`:""}</div></div>`;
}
/* 体の記録の推移（体のページの記録タブ）：項目を選んで推移を見る。1日ごとの値は水分や食事で上下するので、7日間の平均の線と、4週前との差（傾向）を出す */
function bodyHtml(){
  const fs = RunBody.fieldsWithData(DB.body);
  const btns = `<button class="btn ghost sm" data-goto-bodyimport="1">書き出しファイル・ヘルスケアから取り込む（設定）</button>`;
  if(!fs.length) return `<div class="section"><div class="sec-h"><h2>推移</h2></div><div class="card"><div class="small muted">体重・体脂肪率・筋肉量などを記録すると、ここで推移を見られます。上の「体の記録を追加」から入れてください。</div>${btns}</div></div>`;
  const field = fs.find(f=>f.key===UI.bodyField) || fs[0], today = logicalToday();
  const per = periodOf("body"), inP = p => p.date>=per.from && p.date<=per.to;
  const all = RunBody.series(DB.body, field.key);
  const pts = all.filter(inP);
  // 7日間の平均は、期間の始まりより前の記録も使って計算してから期間で切る
  const avg = RunBody.rolling(all, 7).filter(inP);
  const fmt = v => RunBody.fmtVal(field.key, v);
  const tr = RunBody.trend(DB.body, field.key, today, 4);
  const sign = v => (v>0?"+":v<0?"−":"±") + RunBody.fmtVal(field.key, Math.abs(v));
  const trTxt = tr ? `直近7日の平均 <b class="num">${esc(fmt(tr.now))}</b>（4週前の7日間より <b class="num">${esc(sign(tr.diff))}</b>）` : `4週前と比べるには、直近7日と4週前の7日にそれぞれ2回以上の測定が必要です。`;
  const latestK = Object.keys(DB.body).filter(k=>RunBody.bits(DB.body[k]).length).sort().pop();
  const latest = latestK ? DB.body[latestK] : null;
  const rows = latest ? RunBody.FIELDS.filter(f=>latest[f.key]!=null).map(f=>`<tr><td>${esc(f.label)}</td><td class="num">${esc(RunBody.fmtVal(f.key, latest[f.key]))}</td></tr>`).join("") : "";
  const fchips = `<select id="bodyField" aria-label="見る項目">${fs.map(f=>`<option value="${f.key}"${f.key===field.key?" selected":""}>${esc(f.label)}</option>`).join("")}</select>`;
  const rowsP = pts.slice().reverse().map(p=>`<tr><td class="num">${md(p.date)}</td><td class="num">${esc(fmt(p.y))}</td></tr>`).join("");
  return `<div class="section"><div class="sec-h"><h2>推移</h2><span class="sub">${pts.length}日分</span></div>
    <div class="card">${fchips}
    <div class="flabel">${esc(field.label)}${field.unit?`（${esc(field.unit)}）`:""}</div>
    ${RunViz.trendSvg(pts, {title:`${field.label}の推移`, fmt:v=>RunBody.fmtVal(field.key, v).replace(field.unit,""), unit:field.unit, avg, avgLabel:"7日間の平均"})}
    ${pts.length>=2?`<div class="viz-legend"><span><svg width="22" height="12" aria-hidden="true"><circle cx="11" cy="6" r="3.5" fill="var(--s1)" fill-opacity=".45"/></svg>測った日の値</span><span><svg width="22" height="12" aria-hidden="true"><line x1="1" y1="6" x2="21" y2="6" stroke="var(--s2)" stroke-width="2.5"/></svg>7日間の平均</span></div>`:""}
    <div class="small">${trTxt}</div>
    <div class="small muted">体重や体組成は、水分や食事で1日のうちにも上下します。1回の値ではなく、数週間の傾向で見てください。体脂肪率などは体重計の推定値です。</div>
    ${pts.length?`<details><summary class="small">数値で見る</summary><table class="viz-table"><tr><th>日付</th><th class="num">${esc(field.label)}</th></tr>${rowsP}</table></details>`:""}
    ${latest?`<details><summary class="small">いちばん新しい記録（${esc(mdw(latestK))}）</summary><table class="viz-table">${rows}</table><button class="btn ghost sm" data-body-day="${latestK}">この日の記録を直す</button></details>`:""}
    ${btns}</div></div>`;
}
/* ---------- 体のページ ---------- */
/* 「データの比較」画面の画像から記録するボタン（体のページのあちこちから使う）。押すと画像を選び、読み取って確認画面へ */
const shotBtn = (cls, text) => `<label class="btn ${cls||"ghost"}" style="text-align:center">${text||"比較画面の画像から記録する"}<input type="file" class="bodyShotIn" accept="image/*" multiple hidden></label>`;
const hasBody = k => !!DB.body[k] && RunBody.bits(DB.body[k]).length > 0;
// カレンダー：測った日に体重（なければ体脂肪率）を出す
function renderBodyCal(){
  const {y,m} = S.view;
  const first = key(new Date(Date.UTC(y,m,1))), last = key(new Date(Date.UTC(y,m+1,0)));
  let k = mondayOf(first); const end = addDays(mondayOf(last),6), today = logicalToday();
  let cells = "";
  while(k <= end){
    const d = fromKey(k), wd = dow(k), b = DB.body[k];
    const cls = ["cell", d.getUTCMonth()!==m?"out":"", wd===5?"sat":"", wd===6?"sun":"", HOLIDAYS.has(k)?"hol":"", k===today?"today":"", k===S.sel?"sel":""].join(" ");
    let chips = "";
    if(b && b.weight!=null) chips += `<span class="chip bodyc num">${r1(b.weight)}kg</span>`;
    else if(b && b.bodyFat!=null) chips += `<span class="chip bodyc num">${r1(b.bodyFat)}%</span>`;
    else if(hasBody(k)) chips += `<span class="chip bodyc">記録</span>`;
    if(runsOn(k).length) chips += `<span class="chip runmini" aria-label="ランあり">走</span>`;
    cells += `<button class="cell ${cls}" data-day="${k}" aria-label="${mdw(k)}"><span class="d num">${d.getUTCDate()}</span>${chips}</button>`;
    k = addDays(k,1);
  }
  const legend = `<div class="legend"><span><i style="box-shadow:inset 0 0 0 1.5px var(--s2)"></i>体重（測った日）</span><span><i style="background:var(--surface-2)"></i>走った日</span></div>`;
  return `${storeNote()}<div class="cal">${cells}</div>${legend}${renderBodyDay(S.sel)}`;
}
function renderBodyDay(k){
  const b = DB.body[k] || {};
  const wk = bodyWeekStats(mondayOf(k));
  const rows = [...RunBody.FIELDS.filter(f=>b[f.key]!=null).map(f=>[f.label, RunBody.fmtVal(f.key, b[f.key])]),
    ...RunBody.TEXT_FIELDS.filter(f=>b[f.key]).map(f=>[f.label, b[f.key]]),
    ...(b.restingHr!=null?[["安静時心拍", `${b.restingHr}`]]:[]), ...(b.sleepMin?[["睡眠", fmtSleep(b.sleepMin)]]:[])];
  const main = hasBody(k)
    ? `<button class="card" style="border:0;text-align:left;width:100%" data-body-day="${k}">
        <div class="row between"><b>体の記録</b><span class="small muted">${b.weighedAt?`${esc(b.weighedAt)} の測定・`:""}押して直す</span></div>
        <table class="viz-table">${rows.map(([a,v])=>`<tr><td>${esc(a)}</td><td class="num">${esc(v)}</td></tr>`).join("")}</table></button>`
    : `<button class="empty" data-body-day="${k}">この日の体の記録はありません。タップして入れる</button>${rows.length?`<div class="small muted num">${rows.map(([a,v])=>`${esc(a)} ${esc(v)}`).join(" ・ ")}</div>`:""}`;
  const runs = runsOn(k);
  const runTxt = runs.length ? `<div class="small muted num">この日のラン：${runs.map(([,r])=>`${r.distanceKm!=null?r1(r.distanceKm)+"km":"—"}`).join("・")}</div>` : "";
  return `<div class="section"><div class="sec-h"><h2>${mdw(k)}</h2><span class="sub num">${wk.weight?`この週の体重 平均${r1(wk.weight.avg)}kg`:"この週の体重の記録なし"}</span></div>${main}${runTxt}<div class="btns">${shotBtn("ghost")}</div></div>`;
}
/* 1週間（月〜日）の体の記録の集計。項目ごとに平均・最小・最大・測定日数 */
const WEEK_FIELDS = ["weight","bodyFat","muscleKg","fatKg","skMuscleKg","waterPct","bmr"];
function bodyWeekStats(mon){
  const days = [...Array(7)].map((_,i)=>addDays(mon,i));
  const out = {mon, n: days.filter(hasBody).length};
  for(const f of [...WEEK_FIELDS, "restingHr", "sleepMin"]){
    const v = days.map(d=>DB.body[d] && DB.body[d][f]).filter(x=>typeof x==="number");
    out[f] = v.length ? {avg: v.reduce((a,b)=>a+b,0)/v.length, min: Math.min(...v), max: Math.max(...v), n: v.length} : null;
  }
  out.km = weekStats(mon).km;
  return out;
}
function renderBodyWeeks(){
  const cur = mondayOf(logicalToday());
  const mons = new Set([cur]);
  Object.keys(DB.body).filter(hasBody).forEach(k=>mons.add(mondayOf(k)));
  const all = [...mons].filter(k=>k<=cur).sort().reverse();
  const prev = addDays(cur, -7);
  const list = S.oldBodyWeeks ? all : all.filter(k=>k>=prev);
  const older = all.length - all.filter(k=>k>=prev).length;
  const moreBtn = older ? `<button class="btn ghost" data-old-bweeks="1">${S.oldBodyWeeks ? "過去の週を閉じる" : `過去の週を見る（${older}週）`}</button>` : "";
  return storeNote()+`<div class="section">${list.map(bodyWeekCard).join("")}${moreBtn}</div>
    <p class="small muted" style="margin-top:14px">体重や体組成は、水分や食事で日によって上下します。1週の増減で判断せず、数週間の流れで見てください。週は月曜始まり、朝5時より前の測定は前日の記録です。</p>`;
}
function bodyWeekCard(mon){
  const st = bodyWeekStats(mon), pv = bodyWeekStats(addDays(mon,-7));
  const isCur = mon===mondayOf(logicalToday()), fk = "b:"+mon, folded = !!UI.folded[fk];
  const title = `<button class="foldbtn" data-fold="${fk}" aria-expanded="${!folded}"><span class="chev">${folded?"▸":"▾"}</span><b class="num">${md(mon)} 〜 ${md(addDays(mon,6))}</b>${isCur?`<span class="pill">今週</span>`:""}</button>`;
  if(folded) return `<div class="card folded">${title}<div class="small muted num">測定 ${st.n}日${st.weight?` ・ 体重 平均${r1(st.weight.avg)}kg`:""}</div></div>`;
  const chg = (f) => { if(!st[f] || !pv[f]) return ""; const d = st[f].avg - pv[f].avg; const u = RunBody.BY_KEY[f].unit; return `<small class="muted">前週比 ${d>0?"+":d<0?"−":"±"}${Math.abs(d).toFixed(f==="bmr"?0:1)}${u}</small>`; };
  const rows = WEEK_FIELDS.filter(f=>st[f]).map(f=>{ const F = RunBody.BY_KEY[f], v = st[f];
    return `<tr><td>${esc(F.label)}</td><td class="num">${esc(RunBody.fmtVal(f, v.avg))}<br>${chg(f)}</td><td class="num muted">${v.n>1?`${esc(RunBody.fmtVal(f, v.min))}〜${esc(RunBody.fmtVal(f, v.max))}`:"1日だけ"}</td></tr>`; }).join("");
  const extra = [st.restingHr?`安静時心拍 平均${Math.round(st.restingHr.avg)}`:"", st.sleepMin?`睡眠 平均${fmtSleep(st.sleepMin.avg)}`:"", `走った距離 ${r1(st.km)}km`].filter(Boolean).join(" ・ ");
  return `<div class="card">${title}
    <div class="stats"><div class="stat"><b class="num">${st.n}<small style="font-size:11px"> 日</small></b><span>測った日</span></div>
      <div class="stat"><b class="num">${st.weight?r1(st.weight.avg):"—"}<small style="font-size:11px"> kg</small></b><span>体重 平均</span></div>
      <div class="stat"><b class="num">${st.bodyFat?r1(st.bodyFat.avg):"—"}<small style="font-size:11px"> %</small></b><span>体脂肪率 平均</span></div></div>
    ${rows?`<table class="viz-table"><tr><th>項目</th><th class="num">平均</th><th class="num">いちばん低い〜高い</th></tr>${rows}</table>`:`<div class="small muted">この週の体の記録はありません。</div>`}
    <div class="small muted num">${extra}</div>
    ${st.n && pv.n ? `<div class="small muted">前週比は参考です。1週の差は水分や食事でも出ます。</div>` : ""}
    <button class="btn ghost" data-consult-bweek="${mon}">この週をAIに相談する</button></div>`;
}
function renderBodyLog(){
  const days = Object.keys(DB.body).filter(hasBody).sort().reverse();
  const latest = days[0] ? DB.body[days[0]] : null;
  const tr = RunBody.trend(DB.body, "weight", logicalToday(), 4);
  const head = `<div class="section"><div class="stats">
    <div class="stat"><b class="num">${days.length}</b><span>測った日</span></div>
    <div class="stat"><b class="num">${latest && latest.weight!=null ? esc(RunBody.fmtVal("weight", latest.weight)) : "—"}</b><span>最新の体重${days[0]?`（${md(days[0])}）`:""}</span></div>
    <div class="stat"><b class="num">${tr ? `${tr.diff>0?"+":tr.diff<0?"−":"±"}${Math.abs(tr.diff).toFixed(1)}` : "—"}</b><span>4週前より（kg）</span></div></div></div>`;
  // 一覧：月ごとにまとめ、押すとしまえる
  let list = "";
  const months = [];
  days.forEach(k=>{ const mo = k.slice(0,7); const g = months[months.length-1]; if(g && g.mo===mo) g.list.push(k); else months.push({mo, list:[k]}); });
  for(const {mo, list:ks} of months){
    const fk = "bm:"+mo, folded = !!UI.folded[fk];
    list += `<button class="foldbtn sec-h monthhead" data-fold="${fk}" aria-expanded="${!folded}"><span class="chev">${folded?"▸":"▾"}</span><h2>${mo.slice(0,4)!==logicalToday().slice(0,4)?`${mo.slice(0,4)}年`:""}${+mo.slice(5)}月</h2><span class="sub num" style="margin-left:auto">${ks.length}日</span></button>`;
    if(!folded) ks.forEach(k=>{ list += `<button class="runitem" data-body-day="${k}"><div class="dt"><b class="num">${DB.body[k].weight!=null?r1(DB.body[k].weight):"—"}</b><span class="small muted">kg</span></div><div class="mid"><div class="num" style="font-weight:700">${mdw(k)}${DB.body[k].weighedAt?` <span class="small muted">${esc(DB.body[k].weighedAt)}</span>`:""}</div><div class="small muted num">${RunBody.bits(DB.body[k]).filter(t=>!t.startsWith("体重 ")).slice(0,4).map(esc).join(" ・ ")}</div></div></button>`; });
  }
  if(!days.length) list = `<div class="empty">まだ体の記録がありません。右下の＋から入れるか、設定の「体重計アプリから取り込む」でスクショやファイルから取り込めます。</div>`;
  const add = `<div class="section"><div class="card"><b>体の記録を追加</b>
    <div class="small muted">INSMART Health の「データの比較」画面（2回分の測定が左右に並ぶ一覧）の画像を選ぶと、全項目を読み取ります。測定ごとに、記録するかどうかを選べます。</div>
    <div class="btns">${shotBtn("primary")}<button class="btn ghost" data-body-day="${logicalToday()}">手で入れる</button></div></div></div>`;
  return storeNote()+head+add+periodCard("body", "体の記録")+bodyHtml()+`<div class="section">${list}</div>`;
}
/* 体の記録をAIに相談する文章。食事制限・減量を勧めない、数週間の傾向で見る、を守ってもらう */
const BODY_PURPOSES = [["review","体の変化の振り返り"],["run","ランニングとの関係"],["next","これからの過ごし方の目安"]];
const BODY_RULES = `・医療的な診断はしない。急な体重の変化や体調の変化が続くときは、受診を勧める
・食事制限や減量を勧めない。極端な食事制限につながる提案はしない
・体重・体組成は水分や食事で1日のうちにも上下する。1日や1週の差で判断せず、数週間の傾向で見る
・体脂肪率・筋肉量などは体重計の推定値（体組成計の測り方や時刻でもずれる）として扱う
・書かれていない項目や「記録なし」の項目は、無いものとして扱い、推測で埋めない
・指摘は3つまで。数値の根拠をつける`;
function buildBodyConsult(o){
  const from = o.from <= o.to ? o.from : o.to, to = o.from <= o.to ? o.to : o.from;
  const days = daysBetween(from, to).filter(hasBody);
  const ask = {review:"この期間の体重・体組成の変化を振り返ってください。", run:"この期間の体重・体組成の変化と、ランニングの量・内容との関係を見てください。", next:"この期間の記録から、これからの過ごし方（練習量・休養・睡眠など）の目安を考えてください。"}[o.purpose] || "";
  const line = k => { const b = DB.body[k]; return `${md(k)}（${WD[dow(k)]}）${b.weighedAt?` ${b.weighedAt}`:""} ${bodyBits(b).join("／")}`; };
  let data;
  if(days.length <= 31) data = days.map(line).join("\n");
  else {
    // 長い期間は1週ごとの平均にする
    const mons = []; for(let m = mondayOf(from); m <= to; m = addDays(m, 7)) mons.push(m);
    data = mons.map(m=>{ const st = bodyWeekStats(m); const bits = WEEK_FIELDS.filter(f=>st[f]).map(f=>`${RunBody.BY_KEY[f].label} ${RunBody.fmtVal(f, st[f].avg)}`); return `${md(m)}〜${md(addDays(m,6))}：測定${st.n}日${bits.length?"／"+bits.join("／"):""}`; }).join("\n");
  }
  const mons = []; for(let m = mondayOf(from); m <= to && mons.length < 60; m = addDays(m, 7)) mons.push(m);
  const runs = mons.map(m=>{ const s = weekStats(m); return `${md(m)}〜${md(addDays(m,6))}：${r1(s.km)}km／${s.runs.length}回／平均ペース ${fmtPace(s.avgPace)}/km`; }).join("\n");
  const tr = RunBody.trend(DB.body, "weight", to, 4);
  const parts = [`あなたは市民ランナーの体調管理を手伝うコーチです。下のデータをもとに答えてください。${ask}`,
    `【ランナー】\n${getProfile()}`, `【守ってほしいルール】\n${BODY_RULES}`,
    `【対象】${from}〜${to}（測った日 ${days.length}日）。日付は朝5時区切り。${days.length>31?"日数が多いので、1週ごとの平均にしています。":""}`,
    `【体の記録（体重計・ヘルスケアから）】\n${data || "記録なし"}`,
    tr ? `【体重の傾向】直近7日の平均 ${tr.now.toFixed(1)}kg、4週前の7日間の平均 ${tr.before.toFixed(1)}kg（差 ${tr.diff>0?"+":""}${tr.diff.toFixed(1)}kg）` : "",
    `【同じ期間のランニング（1週ごと）】\n${runs || "記録なし"}`,
    `【回答の形式】\n${{review:"1. 変化の要点（数週間の傾向として）\n2. 気になる点があれば、その理由\n3. 次に見ておくとよい項目", run:"1. 体の変化とランの量・内容の関係\n2. ほかの理由（季節・睡眠など）で説明できる可能性\n3. 練習で気をつけること", next:"1. 今の状態の要点\n2. これから2〜4週間の過ごし方の目安（練習量・休養・睡眠）\n3. その理由"}[o.purpose]}`].filter(Boolean);
  return {text: parts.join("\n\n"), planDays: [], count: days.length};
}
/* 体の記録の入力・修正（1日分）。入れた項目だけを保存し、空にした項目は消す。安静時心拍・睡眠はそのまま */
const BODY_MAIN = ["weight","bodyFat","muscleKg"];
function openBody(k0){
  const cur = DB.body[k0] || {};
  const inp = f => `<div class="field"><label for="bf_${f.key}">${esc(f.label)}${f.unit?`（${esc(f.unit)}）`:""}</label><input id="bf_${f.key}" inputmode="decimal" value="${cur[f.key]!=null?esc(cur[f.key]):""}" placeholder="—"></div>`;
  const main = RunBody.FIELDS.filter(f=>BODY_MAIN.includes(f.key)), more = RunBody.FIELDS.filter(f=>!BODY_MAIN.includes(f.key));
  const hasMore = more.some(f=>cur[f.key]!=null) || RunBody.TEXT_FIELDS.some(f=>cur[f.key]);
  const tinp = f => `<div class="field"><label for="bf_${f.key}">${esc(f.label)}</label><input id="bf_${f.key}" value="${esc(cur[f.key]||"")}" placeholder="—"></div>`;
  openSheet(`<h3>体の記録</h3>
    <div class="card"><div class="small muted">体重計アプリの「データの比較」画面の画像があれば、読み取って全項目を入れられます（日付は画像から読みます）。</div>${shotBtn("primary", "比較画面の画像から読み取る")}</div>
    <div class="flabel">手で入れる</div>
    <div class="field"><label for="bfDate">日付</label><input type="date" id="bfDate" value="${k0}"></div>
    <div class="grid2">${main.map(inp).join("")}</div>
    <details${hasMore?" open":""}><summary class="small">ほかの項目（BMI・体水分率・骨量・内臓脂肪・基礎代謝など）</summary><div class="grid2">${more.map(inp).join("")}${RunBody.TEXT_FIELDS.map(tinp).join("")}</div></details>
    <div class="small muted">体重計の画面やアプリの値をそのまま入れてください。空欄の項目は保存しません。</div>
    <div id="bfErr"></div>
    <div class="btns"><button class="btn primary" id="bfSave">保存</button><button class="btn ghost" data-close-sheet="1">やめる</button></div>`, ()=>{
    $("bfSave").onclick = ()=>{
      const k = $("bfDate").value || k0;
      const vals = {}, bad = [];
      for(const f of RunBody.FIELDS){
        const raw = $("bf_"+f.key).value.trim(); if(raw==="") continue;
        const v = RunBody.parseNum(raw);
        if(v==null || v < f.min || v > f.max){ bad.push(`${f.label}（${f.min}〜${f.max}${f.unit}）`); continue; }
        vals[f.key] = Math.round(v*Math.pow(10,f.dp))/Math.pow(10,f.dp);
      }
      for(const f of RunBody.TEXT_FIELDS){ const t = $("bf_"+f.key).value.trim(); if(t) vals[f.key] = t.slice(0, 20); }
      if(bad.length){ $("bfErr").innerHTML = `<div class="note bad small">入力を確かめてください：${bad.map(esc).join("、")}</div>`; return; }
      // 日付を変えたときは、元の日の体組成を新しい日へ移す（元の日の安静時心拍・睡眠は残す）
      const base = k===k0 ? {...cur} : {...(DB.body[k]||{})};
      for(const f of [...RunBody.FIELDS, ...RunBody.TEXT_FIELDS]) delete base[f.key];
      const next = {...base, ...vals};
      if(k!==k0){ const old = {...cur}; for(const f of [...RunBody.FIELDS, ...RunBody.TEXT_FIELDS]) delete old[f.key]; delete old.weighedAt; if(Object.keys(old).some(x=>x!=="mtime")) DB.body[k0] = old; else delete DB.body[k0]; }
      if(Object.keys(next).some(x=>x!=="mtime")) DB.body[k] = next; else delete DB.body[k];
      persist(); closeSheet(); render(); toast(storageOK ? "体の記録を保存しました" : "この端末に保存できませんでした");
    };
  });
}
/* 体重計アプリ（INSMART Health など）の書き出しファイルを読む。CSV・テキスト・Excel（.xlsx）。ファイルはこの端末の中だけで読む */
async function readBodyFile(file){
  const head = new Uint8Array(await file.slice(0,4).arrayBuffer());
  if(head[0]===0x50 && head[1]===0x4b){
    await HealthImport.loadFflate();
    return RunBody.xlsxRows(fflate.unzipSync(new Uint8Array(await file.arrayBuffer())));
  }
  if(head[0]===0xd0 && head[1]===0xcf) throw new Error("xls");
  const buf = await file.arrayBuffer();
  // 文字コード：まず UTF-8。文字化けしたら Shift_JIS、だめなら GBK（中国語）で読み直す
  let text = new TextDecoder("utf-8").decode(buf);
  for(const enc of ["shift_jis","gbk"]){ if(!text.includes("\uFFFD")) break; try{ text = new TextDecoder(enc).decode(buf); }catch(e){} }
  return RunBody.parseTable(text);
}
async function bodyImport(file){
  let rows;
  try{ rows = await readBodyFile(file); }
  catch(e){
    const msg = e && e.message==="xls" ? "古い形式のExcelファイル（.xls）は読めません。アプリでCSVかテキストで書き出すか、Excel・Numbersで「.xlsx」か「.csv」に保存し直してください。"
      : e && e.message==="load" ? "読み込みに必要な部品を取得できませんでした（初回は通信が必要です）。電波のよいところでもう一度試してください。"
      : "ファイルを読めませんでした。CSV（.csv）・テキスト（.txt）・Excel（.xlsx）のどれかを選んでください。";
    openSheet(`<h3>体重計アプリから取り込む</h3><div class="note bad">${msg}</div><button class="btn ghost" data-close-sheet="1">閉じる</button>`);
    return;
  }
  const res = RunBody.readRows(rows);
  if(!res.map){
    const heads = (rows.find(r=>r.filter(Boolean).length>=2) || rows[0] || []).filter(Boolean).slice(0,15);
    openSheet(`<h3>体重計アプリから取り込む</h3>
      <div class="note bad">日付と体重などの列が見つかりませんでした。</div>
      ${heads.length?`<div class="small">ファイルの先頭の列名：<br><span class="num">${heads.map(esc).join("　/　")}</span></div><div class="small muted">この列名（数値は不要）を開発の相談先に伝えてもらえれば、読めるように直します。</div>`:""}
      <button class="btn ghost" data-close-sheet="1">閉じる</button>`);
    return;
  }
  const plan = RunBody.planImport(res, DB.body);
  const head = rows[res.map.row];
  const mapRows = [[head[res.map.date] + (res.map.time>=0?` ＋ ${head[res.map.time]}`:""), "日付"], ...Object.entries(res.map.cols).map(([k,c])=>[head[c.i], RunBody.BY_KEY[k].label + (c.scale!==1?"（kgに直す）":"")])];
  const recent = Object.keys(res.days).sort().slice(-3).reverse();
  const nothing = !plan.add.length && !plan.change.length;
  openSheet(`<h3>取り込む内容の確認</h3>
    <div class="small muted num">${res.from?`${esc(res.from.replace(/-/g,"/"))} 〜 ${esc(res.to.replace(/-/g,"/"))}・`:""}${Object.keys(res.days).length}日分（${res.rows}回の測定）を読みました。同じ日に何回も測ったときは、その日いちばん早い測定を使います。</div>
    <div><div class="flabel">読んだ列</div><table class="viz-table">${mapRows.map(([a,b])=>`<tr><td>${esc(a)}</td><td>→ ${esc(b)}</td></tr>`).join("")}</table></div>
    ${recent.length?`<div><div class="flabel">新しい日の例</div>${recent.map(k=>`<div class="prop"><b class="num">${mdw(k)}</b><div class="num">${RunBody.bits(res.days[k]).map(esc).join(" ・ ")}</div></div>`).join("")}</div>`:""}
    ${nothing?`<div class="note ok">新しく取り込む記録はありませんでした（${plan.same}日分は取り込み済みです）。</div>`
      :`<div class="note ok small">新しく入れる日：${plan.add.length}日${plan.change.length?`／値が変わる日：${plan.change.length}日（ファイルの値で上書きします）`:""}</div>`}
    ${res.outOfRange||res.skipped?`<div class="small muted">${res.outOfRange?`ありえない値（読み違いの可能性）${res.outOfRange}個は入れません。`:""}${res.skipped?`日付や値が読めない行が${res.skipped}行ありました。`:""}</div>`:""}
    <div class="small muted">安静時心拍・睡眠など、ファイルにない項目はそのまま残します。</div>
    <div class="btns">${nothing?"":`<button class="btn primary" id="biApply">取り込む</button>`}<button class="btn ghost" data-close-sheet="1">${nothing?"閉じる":"やめる"}</button></div>`, ()=>{
    const ap = $("biApply");
    if(ap) ap.onclick = ()=>{
      RunBody.applyImport(res, DB.body); persist(); closeSheet(); render();
      toast(storageOK ? `体の記録を取り込みました（新しく${plan.add.length}日・更新${plan.change.length}日）` : "この端末に保存できませんでした");
    };
  });
}
/* 体重計アプリの「データの比較」画面のスクショを読み取る。読み取りは端末の中だけ（画像はどこにも送らず、保存もしない） */
async function bodyShotImport(files){
  openSheet(`<h3>スクショを読み取る</h3><div class="banner"><span class="spin"></span><span id="bsTxt">読み取りの準備をしています…</span></div>
    <div class="small muted">1枚あたり10〜30秒ほどかかります。画面を閉じずに待ってください。</div>`);
  const recs = [], texts = [];
  let worker = null;
  try{
    await RunOcr.loadTesseract();
    worker = await Tesseract.createWorker(["jpn","eng"], 1);
    for(let i=0;i<files.length;i++){
      const t = $("bsTxt"); if(t) t.textContent = `読み取っています（${i+1}/${files.length}枚目）`;
      const r = await RunBody.readShot(worker, files[i]);
      recs.push(...r.records); texts.push(r.text);
    }
  }catch(e){
    openSheet(`<h3>スクショを読み取る</h3><div class="note bad">${e && e.message==="load" ? "読み取りに必要な部品を取得できませんでした（初回は通信が必要です）。電波のよいところでもう一度試してください。" : "画像を読み取れませんでした。"}</div><button class="btn ghost" data-close-sheet="1">閉じる</button>`);
    return;
  }finally{ if(worker) worker.terminate(); }
  const list = RunBody.mergeShots(recs).filter(r=>Object.keys(r.vals).length);
  if(!list.length){
    openSheet(`<h3>スクショを読み取る</h3><div class="note bad">項目と値を読み取れませんでした。INSMART Health の「データの比較」画面のスクショか確かめてください。</div>
      <details><summary class="small">読み取った文字</summary><pre class="small" style="white-space:pre-wrap">${esc(texts.join("\n---\n"))}</pre></details>
      <button class="btn ghost" data-close-sheet="1">閉じる</button>`);
    return;
  }
  openShotReview(list);
}
/* 読み取った測定を、測定ごとに確認・修正して、記録するものを選ぶ。列＝測定、行＝項目 */
function openShotReview(list){
  const keys = [...RunBody.FIELDS, ...RunBody.TEXT_FIELDS].filter(f=>list.some(r=>r.vals[f.key]!=null));
  const same = r => { const cur = r.when && DB.body[r.when.date]; return !!cur && Object.entries(r.vals).every(([k,v])=>cur[k]===v); };
  const head = list.map((r,i)=>{
    const has = r.when && RunBody.bits(DB.body[r.when.date]||{}).length;
    return `<th class="shotcol"><label class="row" style="gap:6px;justify-content:center"><input type="checkbox" id="bsUse${i}"${same(r)?"":" checked"}>記録する</label>
      <input type="date" id="bsDate${i}" value="${r.when?r.when.date:""}" aria-label="${i+1}つ目の測定の日付">
      <div class="small muted num">${r.when&&r.when.hm?`${esc(r.when.hm)} の測定`:"日時を読めませんでした"}</div>
      <div class="small ${same(r)?"muted":has?"warn-t":"muted"}">${same(r)?"記録済み（同じ値）":has?"この日の記録を上書き":"新しい日"}</div></th>`;
  }).join("");
  const rows = keys.map(f=>`<tr><td>${esc(f.label)}${f.unit?`<small class="muted">（${esc(f.unit)}）</small>`:""}</td>${list.map((r,i)=>`<td><input class="num" id="bs_${i}_${f.key}" ${f.dp!=null?'inputmode="decimal"':""} value="${r.vals[f.key]!=null?esc(r.vals[f.key]):""}" placeholder="—"></td>`).join("")}</tr>`).join("");
  openSheet(`<h3>読み取った内容の確認</h3>
    <div class="small muted">${list.length}回分の測定を読み取りました。記録する測定にチェックを入れ、値が画面と違うところは直してください。空欄の項目は記録しません。</div>
    <div style="overflow-x:auto"><table class="viz-table shot-table"><tr><th></th>${head}</tr>${rows}</table></div>
    <div class="small muted">朝5時より前の測定は前日の記録になります。同じ日に2回分を記録するときは、早い時刻の測定を使います。標準体重と増減の目安は記録しません。</div>
    <div id="bsErr"></div>
    <div class="btns"><button class="btn primary" id="bsSave">チェックした測定を記録する</button><button class="btn ghost" data-close-sheet="1">やめる</button></div>`, ()=>{
    $("bsSave").onclick = ()=>{
      const picks = [], bad = [];
      list.forEach((r,i)=>{
        if(!$("bsUse"+i).checked) return;
        const date = $("bsDate"+i).value;
        if(!date){ bad.push(`${i+1}つ目の測定の日付`); return; }
        const vals = {};
        for(const f of keys){
          const raw = $(`bs_${i}_${f.key}`).value.trim(); if(raw==="") continue;
          if(f.dp==null){ vals[f.key] = raw.slice(0,20); continue; }
          const v = RunBody.parseNum(raw);
          if(v==null || v < f.min || v > f.max){ bad.push(`${mdw(date)}の${f.label}（${f.min}〜${f.max}${f.unit}）`); continue; }
          vals[f.key] = Math.round(v*Math.pow(10,f.dp))/Math.pow(10,f.dp);
        }
        if(Object.keys(vals).length) picks.push({date, hm:(r.when && r.when.date===date) ? r.when.hm : "", vals});
      });
      if(bad.length){ $("bsErr").innerHTML = `<div class="note bad small">入力を確かめてください：${bad.map(esc).join("、")}</div>`; return; }
      if(!picks.length){ $("bsErr").innerHTML = `<div class="note small">記録する測定にチェックを入れてください。</div>`; return; }
      const days = RunBody.applyRecords(DB.body, picks);
      persist(); closeSheet(); render();
      toast(storageOK ? `体の記録を保存しました（${days.map(md).join("・")}）` : "この端末に保存できませんでした");
    };
  });
}
/* AIの成長メモ（記録タブ）：いちばん新しいメモを表と図で、総合の点の変化をグラフで、前のメモは開いて見る */
function insightsHtml(){
  const list = Object.entries(DB.insights||{}).sort((a,b)=>b[0].localeCompare(a[0]));
  const btn = `<button class="btn ghost" data-answer-paste="1">AIの回答を貼り付ける</button>`;
  if(!list.length) return `<div class="section" id="insightSec"><div class="sec-h"><h2>AIの成長メモ</h2></div><div class="card"><div class="small muted">「この推移をAIに相談する」などでAIに聞き、回答をコピーしてここに貼り付けると、成長の具合を表と図で残せます。</div>${btn}</div></div>`;
  const meta = ([k,g]) => `${k.slice(0,10)} 保存${g.ai?`・${g.ai}`:""}`;
  const [k0, g0] = list[0];
  const scores = list.filter(([,g])=>g.score).map(([k,g])=>({date:(g.period&&g.period.to)||k.slice(0,10), y:g.score.value/(g.score.max||5)*5, label:g.score.note||""}));
  const older = list.slice(1).map(e=>`<details class="card"><summary class="small"><b>${esc(e[1].period?`${e[1].period.from}〜${e[1].period.to}`:e[0].slice(0,10))}</b>${e[1].score?`　総合 ${esc(e[1].score.value)}/${esc(e[1].score.max||5)}`:""}</summary>${RunAI.growthCardHtml(e[1], {meta:meta(e)})}<button class="btn ghost sm" data-insight-del="${esc(e[0])}">このメモを消す</button></details>`).join("");
  return `<div class="section" id="insightSec"><div class="sec-h"><h2>AIの成長メモ</h2><span class="sub">${list.length}件</span></div>
    <div class="card">${RunAI.growthCardHtml(g0, {meta:meta(list[0])})}
      <div class="btns">${btn}<button class="btn ghost sm" data-insight-del="${esc(k0)}" style="flex:none">消す</button></div></div>
    ${scores.length>=2?`<div class="card"><div class="flabel">総合の点の変化（5点満点）</div>${RunViz.trendSvg(scores, {title:"総合の点の変化", fmt:v=>`${Math.round(v*10)/10}`, unit:"点"})}</div>`:""}
    ${older}</div>`;
}
const runName = r => `${md(r.date)} ${r.distanceKm!=null?r1(r.distanceKm)+"km":""}`.trim();
const BASIC = [
  ["距離","distanceKm", v=>`${r1(v)} km`], ["時間","durationSec", fmtDur], ["平均ペース","paceSec", v=>`${fmtPace(v)}/km`],
  ["平均心拍","avgHr", v=>`${v} bpm`], ["最大心拍","maxHr", v=>`${v} bpm`], ["ケイデンス","cadence", v=>`${v}`], ["ストライド","strideCm", v=>`${v} cm`],
];
// A. 選んだ記録を並べて比べる（3件まで。六角形の重ね描き＋横棒＋表）
function openCompare(ids){
  const series = ids.map(id=>[id, DB.runs[id]]).filter(([,r])=>r).sort((a,b)=>String(a[1].date+a[1].startAt).localeCompare(String(b[1].date+b[1].startAt))).map(([,r])=>({run:r, name:runName(r)}));
  if(series.length < 2) return;
  const radar = series.some(se=>RunViz.hasRadar(se.run)) ? `<div class="card"><div class="flabel">トレーニングの六角形</div>${RunViz.radarBlock(series, RunViz.radarScale(Object.values(DB.runs)))}</div>` : "";
  const bars = RunViz.compareBars(series, [
    {key:"distanceKm", label:"距離", fmt:v=>`${r1(v)} km`},
    {key:"paceSec", label:"平均ペース", fmt:v=>`${fmtPace(v)}/km`, speed:true},
    {key:"avgHr", label:"平均心拍数", fmt:v=>`${v} bpm`},
  ]);
  const table = `<table class="viz-table"><tr><th></th>${series.map(se=>`<th class="num">${esc(se.name)}</th>`).join("")}</tr>${BASIC.map(([l,k,f])=>`<tr><td>${l}</td>${series.map(se=>`<td class="num">${se.run[k]!=null?esc(f(se.run[k])):"—"}</td>`).join("")}</tr>`).join("")}</table>`;
  consultCtx = {scope:"multi", ids:ids.slice(), purpose:"growth"};
  openSheet(`<div class="row between"><h3>記録を比べる</h3><button class="btn ghost sm" data-close-sheet="1">閉じる</button></div>
    <div class="card">${RunViz.legendHtml(series)}${bars}${table}</div>${radar}
    <button class="btn ghost" data-consult="1">この比較をAIに相談する</button>`);
}
// B. 同じくらいの距離のランを古い順に並べて、ペースと心拍の変化を見る
const SIM_PCTS = [5, 10, 20];
let consultCtx = null; // 比較・同じくらいの距離の画面から「AIに相談」するときの対象
function openSimilar(id){
  const base = DB.runs[id]; if(!base || base.distanceKm==null) return;
  const pct = UI.simPct || 10;
  const es = RunViz.similarRuns(Object.entries(DB.runs), id, pct);
  consultCtx = {scope:"multi", ids:es.map(([i])=>i), similar:{km:base.distanceKm, pct}, purpose:"growth"};
  const lab = r => `${r1(r.distanceKm)}km`;
  const rows = es.map(([rid,r])=>`<tr${rid===id?' class="cur"':""}><td class="num">${r.date.slice(2).replace(/-/g,"/")}</td><td class="num">${r1(r.distanceKm)}</td><td class="num">${fmtPace(r.paceSec)}</td><td class="num">${r.avgHr??"—"}</td></tr>`).join("");
  openSheet(`<div class="row between"><h3>同じくらいの距離のラン</h3><button class="btn ghost sm" data-close-sheet="1">閉じる</button></div>
    <div class="card"><div class="field"><label for="simPct">${r1(base.distanceKm)}km の前後どこまでを「同じくらい」とするか</label>
      <select id="simPct" data-sim="${esc(id)}">${SIM_PCTS.map(p=>`<option value="${p}"${p===pct?" selected":""}>±${p}%（${r1(base.distanceKm*(1-p/100))}〜${r1(base.distanceKm*(1+p/100))}km）</option>`).join("")}</select></div>
    <div class="small muted">${es.length}回分（この記録を含む・古い順）</div>
    <div class="flabel">平均ペース（/km・上ほど速い）</div>${RunViz.trendSvg(es.map(([,r])=>({date:r.date, y:r.paceSec, label:lab(r)})), {title:"平均ペースの変化", fmt:fmtPace, invert:true, unit:"/km"})}
    <div class="flabel">平均心拍数（bpm）</div>${RunViz.trendSvg(es.map(([,r])=>({date:r.date, y:r.avgHr, label:lab(r)})), {title:"平均心拍数の変化", fmt:v=>`${Math.round(v)}`, unit:"bpm"})}
    <div class="small muted">同じペースで心拍が下がっていく、または同じ心拍でペースが上がっていくのが、走力が上がっているしるしです。気温や体調の影響も受けるので、1回ごとの上下より流れを見てください。</div>
    <table class="viz-table"><tr><th>日付</th><th class="num">km</th><th class="num">ペース</th><th class="num">平均心拍</th></tr>${rows}</table></div>
    ${es.length>=2?`<button class="btn ghost" data-consult="1">この変化をAIに相談する</button>`:""}`);
}

function renderWeeks(){
  const cur = mondayOf(logicalToday());
  const mons = new Set([cur]);
  Object.values(DB.runs).forEach(r=>mons.add(mondayOf(r.date)));
  Object.keys(DB.weeks).forEach(k=>mons.add(k));
  const all = [...mons].filter(k=>k<=cur).sort().reverse();
  // ふだんは今週と先週だけ。それより前は「過去の週を見る」で開く
  const prev = addDays(cur, -7);
  const list = S.oldWeeks ? all : all.filter(k=>k>=prev);
  const older = all.length - all.filter(k=>k>=prev).length;
  const moreBtn = older ? `<button class="btn ghost" data-old-weeks="1">${S.oldWeeks ? "過去の週を閉じる" : `過去の週を見る（${older}週）`}</button>` : "";
  const planCard = `<div class="card"><div><b>これから4週間の予定</b><div class="small muted">記録とルール（週+10%以内など）から、来週月曜からの予定案を作ります。週ごとにカレンダーへ追加できます</div></div>
    <button class="btn ghost" data-plan4="1">予定案を作る</button></div>`;
  return storeNote()+`<div class="section">${planCard}${list.map(weekCard).join("")}${moreBtn}</div>
    <p class="small muted" style="margin-top:14px">月曜の朝5時を過ぎてからアプリを開くと、前の週（月〜日）のまとめと来週の予定の変更候補が自動で作られます。朝5時までのランは前日の記録として扱います。</p>`;
}

function weekCard(mon){
  const st = weekStats(mon), w = DB.weeks[mon];
  const isCur = mon===mondayOf(logicalToday());
  const folded = !!UI.folded[mon];
  const title = `<button class="foldbtn" data-fold="${mon}" aria-expanded="${!folded}"><span class="chev">${folded?"▸":"▾"}</span><b class="num">${md(mon)} 〜 ${md(addDays(mon,6))}</b>${isCur?`<span class="pill">今週</span>`:""}</button>`;
  // 閉じているときは、見出しと距離・回数だけ
  if(folded) return `<div class="card folded">${title}<div class="small muted num">${r1(st.km)} km ・ ${st.runs.length} 回${w && w.proposalStatus==="pending" ? ` ・ <span class="pill warn">変更候補あり</span>` : ""}</div></div>`;
  const head = `${title}
    <div class="stats">
      <div class="stat"><b class="num">${r1(st.km)}<small style="font-size:11px"> km</small></b><span>予定 ${r1(st.planKm)} km</span></div>
      <div class="stat"><b class="num">${st.runs.length}<small style="font-size:11px"> 回</small></b><span>予定日の実施 ${st.doneDays}/${st.planRuns}</span></div>
      <div class="stat"><b class="num">${fmtPace(st.avgPace)}</b><span>平均ペース/km</span></div>
      <div class="stat"><b class="num">${st.avgHr?Math.round(st.avgHr):"—"}</b><span>平均心拍</span></div>
      <div class="stat"><b class="num">${st.avgRpe?r1(st.avgRpe):"—"}</b><span>体感強度 平均</span></div>
      <div class="stat"><b class="num">${st.maxFatigue??"—"}</b><span>疲労度 最大</span></div>
    </div>${(()=>{
      // 前週比。上限は+10%。今週は途中なので、上限を超えたときだけ知らせる
      const pk = weekStats(addDays(mon,-7)).km; if(!(pk>0 && st.km>0)) return "";
      const over = st.km > pk*1.1+0.05; if(isCur && !over) return "";
      const pct = Math.round((st.km/pk-1)*100);
      return `<div class="small num ${over?"":"muted"}"${over?` style="color:var(--bad);font-weight:700"`:""}>前週 ${r1(pk)}km → ${pct>0?"+":pct<0?"−":"±"}${Math.abs(pct)}%${over?"（上限の+10%を超えています。次の週は増やさず、回復週にしてください）":"（上限の+10%以内）"}</div>`; })()}${(()=>{ const b = bodyWeek(mon); const bits = [b.restingHr!=null?`安静時心拍 平均${Math.round(b.restingHr)}`:"", b.sleepMin!=null?`睡眠 平均${fmtSleep(b.sleepMin)}`:""].filter(Boolean); return bits.length?`<div class="small muted num">${bits.join(" ・ ")}</div>`:""; })()}${(()=>{ const f = mealWeekStats(mon); return f.completeDays ? `<div class="small muted num">食事（推定）：朝・昼・夕がそろった${f.completeDays}日の平均 ${Math.round(f.avg.kcal)}kcal${f.share?`（たんぱく質${f.share.protein}%・脂質${f.share.fat}%・炭水化物${f.share.carb}%）`:""}</div>` : ""; })()}`;
  let body = "";
  if(w){
    body = `${w.declaration?`<div class="decl">${esc(w.declaration)}</div>`:""}
      ${w.headline?`<div style="font-weight:700">${esc(w.headline)}</div>`:""}
      ${w.painAlert?`<div class="note bad">痛みや違和感の記録があります。走るのを止めて、続くようなら医療機関に相談してください。</div>`:""}
      ${(w.dataNotes||[]).length?`<div><div class="flabel">データの扱い</div><ul class="clean small">${w.dataNotes.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`:""}
      ${(w.good||[]).length?`<div><div class="flabel">良かった点</div><ul class="clean">${w.good.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`:""}
      ${(w.change||[]).length?`<div><div class="flabel">次に変える点</div><ul class="clean">${w.change.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`:""}
      ${proposalsHtml(mon,w)}
      <div class="small muted">${w.generatedAt?`作成 ${esc(w.generatedAt)}`:""}${w.generatedBy==="auto"?"（自動）":""}</div>`;
  }
  const canGen = st.runs.length || st.plans.length;
  const genBtn = canGen ? `<button class="btn ${w?"ghost":"primary"}" data-gen="${mon}">${w?"作り直す":isCur?"途中までの内容でまとめる":"まとめを作る"}</button>` : "";
  const askBtn = canGen ? `<div class="btns"><button class="btn ghost" data-ask="${mon}">AIに相談する</button><button class="btn ghost" data-paste="${mon}">AIの回答を貼り付ける</button></div>` : "";
  return `<div class="card">${head}${body}${genBtn}${askBtn}</div>`;
}

function proposalsHtml(mon,w){
  const props = w.proposals||[];
  const next = addDays(mon,7);
  if(!props.length) return `<div class="note ok">来週（${md(next)}〜）の予定は変更なしで大丈夫です。${w.proposalReason?esc(w.proposalReason):""}</div>`;
  const rows = props.map(p=>{
    const t = TYPES[p.type]||TYPES.easy;
    const cur = DB.plans[p.date];
    const curTxt = cur ? `${(TYPES[cur.type]||TYPES.easy).label}${cur.distanceKm?" "+cur.distanceKm+"km":""}` : "なし";
    const newTxt = p.action==="delete" ? "予定を外す" : `${t.label}${p.distanceKm?" "+p.distanceKm+"km":""}${p.durationMin?" "+p.durationMin+"分":""}${p.pace?" "+esc(p.pace)+"/km":""}`;
    return `<div class="prop"><b class="num">${mdw(p.date)}</b><div><div class="small muted">現在：${curTxt}</div><div><b>→ ${newTxt}</b></div>${p.note?`<div class="small muted">${esc(p.note)}</div>`:""}</div></div>`;
  }).join("");
  const status = w.proposalStatus;
  const actions = status==="applied" ? `<span class="pill ok">予定に反映済み</span>` : status==="dismissed" ? `<span class="pill">見送り</span>` :
    `<div class="btns"><button class="btn primary" data-apply="${mon}">この内容で予定を変更</button><button class="btn ghost" data-dismiss="${mon}">見送る</button></div>`;
  return `<div><div class="flabel">来週の予定の変更候補</div>${w.proposalReason?`<div class="small" style="margin:4px 0">${esc(w.proposalReason)}</div>`:""}<div>${rows}</div></div>${actions}`;
}

/* ---------- 食事（food.js で計算。数字はすべて推定。目標や「摂りすぎ」の判定はしない） ---------- */
const mealsOn = k => Object.entries(DB.meals||{}).filter(([,m])=>m.date===k).sort((a,b)=>String(a[1].time||"99:99").localeCompare(String(b[1].time||"99:99")) || String(a[1].createdAt||"").localeCompare(String(b[1].createdAt||"")));
const mealDay = k => RunFood.dayTotals(mealsOn(k).map(([,m])=>m));
function mealWeekStats(mon){
  const days = [...Array(7)].map((_,i)=>addDays(mon,i));
  return RunFood.weekStats(Object.fromEntries(days.map(d=>[d, mealsOn(d).map(([,m])=>m)])), days);
}
const MEAL_SHORT = {kcal:"kcal", protein:"たんぱく質 g", fat:"脂質 g", carb:"炭水化物 g", fiber:"食物繊維 g", salt:"食塩 g"};
const mealNums = t => `${RunFood.fmtKcal(t.kcal)}kcal` + (t.has.protein||t.has.fat||t.has.carb ? `・P ${r1(t.protein)}／F ${r1(t.fat)}／C ${r1(t.carb)}g` : "");
const mealNote = `<p class="small muted" style="margin-top:14px">食事の数字は、写真や記憶からの推定です。量・油・調味料で大きく変わるので、1日や1食の数字で判断せず、傾向として見てください。目標や「摂りすぎ」の判定はしません。週は月曜始まり、朝5時より前の食事は前日に入れてください。</p>`;

function renderMealCal(){
  const {y,m} = S.view;
  const first = key(new Date(Date.UTC(y,m,1))), last = key(new Date(Date.UTC(y,m+1,0)));
  let k = mondayOf(first); const end = addDays(mondayOf(last),6), today = logicalToday();
  let cells = "";
  while(k <= end){
    const d = fromKey(k), wd = dow(k), t = mealDay(k);
    const cls = ["cell", d.getUTCMonth()!==m?"out":"", wd===5?"sat":"", wd===6?"sun":"", HOLIDAYS.has(k)?"hol":"", k===today?"today":"", k===S.sel?"sel":""].join(" ");
    let chips = "";
    if(t.meals) chips += t.complete && t.has.kcal ? `<span class="chip mealc num">${Math.round(t.kcal)}</span>` : `<span class="chip mealc part num">${t.meals}食</span>`;
    if(runsOn(k).length) chips += `<span class="chip runmini" aria-label="ランあり">走</span>`;
    cells += `<button class="cell ${cls}" data-day="${k}" aria-label="${mdw(k)}"><span class="d num">${d.getUTCDate()}</span>${chips}</button>`;
    k = addDays(k,1);
  }
  const legend = `<div class="legend"><span><i style="box-shadow:inset 0 0 0 1.5px var(--s3)"></i>朝・昼・夕がそろった日（kcal）</span><span><i style="box-shadow:inset 0 0 0 1.5px var(--line)"></i>そろっていない日（食数）</span></div>`;
  return `${storeNote()}<div class="cal">${cells}</div>${legend}${renderMealDay(S.sel)}`;
}
function mealRow(id, m){
  const t = RunFood.mealTotals(m);
  return `<button class="card" style="border:0;text-align:left;width:100%" data-meal="${esc(id)}">
    <div class="row between"><span><span class="pill ok">${esc(m.kind||"食事")}</span> <span class="small muted num">${esc(m.time||"")}</span>${m.source==="gemini"||m.source==="paste"?` <span class="pill">AIの推定</span>`:""}</span><b class="num">${RunFood.fmtKcal(t.kcal)} kcal</b></div>
    <div class="small">${(m.items||[]).map(it=>esc(it.name)).join("・")||"—"}</div></button>`;
}
function renderMealDay(k){
  const list = mealsOn(k), t = mealDay(k);
  const share = RunFood.pfcShare(t);
  const total = list.length ? `<div class="card"><div class="stats">
      <div class="stat"><b class="num">${RunFood.fmtKcal(t.kcal)}</b><span>kcal</span></div>
      <div class="stat"><b class="num">${t.has.protein?r1(t.protein):"—"}</b><span>たんぱく質 g</span></div>
      <div class="stat"><b class="num">${t.has.fat?r1(t.fat):"—"}</b><span>脂質 g</span></div>
      <div class="stat"><b class="num">${t.has.carb?r1(t.carb):"—"}</b><span>炭水化物 g</span></div></div>
    <div class="small muted num">${[t.has.fiber?`食物繊維 ${r1(t.fiber)}g`:"", t.has.salt?`食塩相当量 ${r1(t.salt)}g`:"", share?`エネルギー比 たんぱく質${share.protein}%・脂質${share.fat}%・炭水化物${share.carb}%`:""].filter(Boolean).join(" ・ ")}</div>
    ${t.complete ? "" : `<div class="small muted">朝食・昼食・夕食のどれかが未記録なので、記録した分だけの合計です。</div>`}</div>` : "";
  const runs = runsOn(k);
  const runTxt = runs.length ? `<div class="small muted num">この日のラン：${runs.map(([,r])=>`${r.distanceKm!=null?r1(r.distanceKm)+"km":"—"}`).join("・")}</div>` : "";
  return `<div class="section"><div class="sec-h"><h2>${mdw(k)}</h2><span class="sub num">${list.length?`${list.length}食`:"記録なし"}</span></div>
    ${list.length ? list.map(([id,m])=>mealRow(id,m)).join("") : `<button class="empty" data-new-meal="${k}">この日の食事はありません。タップして入れる</button>`}
    ${total}${runTxt}
    ${list.length ? `<div class="btns"><button class="btn ghost" data-new-meal="${k}">この日の食事を足す</button></div>` : ""}${mealNote}</div>`;
}
function renderMealWeeks(){
  const cur = mondayOf(logicalToday());
  const mons = new Set([cur]);
  Object.values(DB.meals).forEach(m=>mons.add(mondayOf(m.date)));
  const all = [...mons].filter(k=>k<=cur).sort().reverse();
  const prev = addDays(cur, -7);
  const list = S.oldMealWeeks ? all : all.filter(k=>k>=prev);
  const older = all.length - all.filter(k=>k>=prev).length;
  const moreBtn = older ? `<button class="btn ghost" data-old-mweeks="1">${S.oldMealWeeks ? "過去の週を閉じる" : `過去の週を見る（${older}週）`}</button>` : "";
  return storeNote()+`<div class="section">${list.map(mealWeekCard).join("")}${moreBtn}</div>${mealNote}`;
}
function mealWeekCard(mon){
  const st = mealWeekStats(mon), isCur = mon===mondayOf(logicalToday()), fk = "m:"+mon, folded = !!UI.folded[fk];
  const title = `<button class="foldbtn" data-fold="${fk}" aria-expanded="${!folded}"><span class="chev">${folded?"▸":"▾"}</span><b class="num">${md(mon)} 〜 ${md(addDays(mon,6))}</b>${isCur?`<span class="pill">今週</span>`:""}</button>`;
  if(folded) return `<div class="card folded">${title}<div class="small muted num">記録した日 ${st.recordedDays}日${st.avg.kcal!=null?` ・ 平均 ${Math.round(st.avg.kcal)}kcal`:""}</div></div>`;
  if(!st.recordedDays) return `<div class="card">${title}<div class="small muted">この週の食事の記録はありません。</div></div>`;
  const rows = RunFood.FIELDS.filter(f=>st.avg[f.key]!=null).map(f=>`<tr><td>${esc(f.label)}</td><td class="num">${f.key==="kcal"?Math.round(st.avg[f.key]):r1(st.avg[f.key])} ${esc(f.unit)}</td></tr>`).join("");
  const b = bodyWeek(mon), km = weekStats(mon).km;
  return `<div class="card">${title}
    <div class="stats"><div class="stat"><b class="num">${st.recordedDays}<small style="font-size:11px"> 日</small></b><span>記録した日</span></div>
      <div class="stat"><b class="num">${st.completeDays}<small style="font-size:11px"> 日</small></b><span>朝・昼・夕がそろった日</span></div>
      <div class="stat"><b class="num">${st.avg.kcal!=null?Math.round(st.avg.kcal):"—"}</b><span>kcal 平均/日</span></div></div>
    ${rows?`<table class="viz-table"><tr><th>項目</th><th class="num">1日の平均</th></tr>${rows}</table>`:`<div class="small muted">朝・昼・夕がそろった日がないので、平均は出していません。</div>`}
    ${st.share?`<div class="small muted num">エネルギー比 たんぱく質${st.share.protein}%・脂質${st.share.fat}%・炭水化物${st.share.carb}%</div>`:""}
    <div class="small muted num">${[`走った距離 ${r1(km)}km`, b.weight!=null?`体重 平均 ${r1(b.weight)}kg`:""].filter(Boolean).join(" ・ ")}</div>
    <div class="small muted">平均は、朝・昼・夕がそろった日だけで出しています。体重の増減は1週で判断せず、数週間の傾向で見てください。</div></div>`;
}
function renderMealLog(){
  const days = [...new Set(Object.values(DB.meals).map(m=>m.date))].sort().reverse().slice(0, 60);
  const head = `<div class="section"><div class="stats"><div class="stat"><b class="num">${Object.keys(DB.meals).length}</b><span>食</span></div><div class="stat"><b class="num">${new Set(Object.values(DB.meals).map(m=>m.date)).size}</b><span>記録した日</span></div></div></div>`;
  const body = days.length ? days.map(d=>{ const t = mealDay(d);
    return `<div class="section"><div class="sec-h"><h2>${mdw(d)}</h2><span class="sub num">${t.has.kcal?`${Math.round(t.kcal)}kcal${t.complete?"":"（記録した分）"}`:""}</span></div>${mealsOn(d).map(([id,m])=>mealRow(id,m)).join("")}</div>`; }).join("")
    : `<div class="empty">まだ食事の記録がありません。右下の＋から記録します。</div>`;
  return storeNote()+head+body+(Object.keys(DB.meals).length ? `<p class="small muted">新しい順に、直近60日分まで表示しています。</p>` : "")+mealNote;
}
/* AIへの相談文用：期間の食事（1日ごと。長い期間は直近の日だけ） */
function mealConsultRange(from, to){
  if(!from) return "";
  const days = daysBetween(from, to).filter(d=>mealsOn(d).length);
  if(!days.length) return "";
  const byDay = Object.fromEntries(days.map(d=>[d, mealsOn(d).map(([,m])=>m)]));
  const lines = RunFood.consultText(byDay, days.slice(-14)).map(l=>`${md(l.d)}（${WD[dow(l.d)]}） ${l.text}`);
  return (days.length>14 ? `（記録のある${days.length}日のうち、直近14日分）\n` : "") + lines.join("\n");
}

/* 写真を縮めて、推定に送る形（base64）にする。縮めた写真はこの画面を閉じると消える（保存しない） */
function shrinkImage(file, maxPx){
  return new Promise((resolve, reject)=>{
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = ()=>{
      const sc = Math.min(1, maxPx/Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(img.width*sc)); c.height = Math.max(1, Math.round(img.height*sc));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      const du = c.toDataURL("image/jpeg", 0.8);
      resolve({mime:"image/jpeg", data: du.split(",")[1], url: du});
    };
    img.onerror = ()=>{ URL.revokeObjectURL(url); reject(new Error("この写真は読み込めませんでした。")); };
    img.src = url;
  });
}
const guessKind = () => { const h = +jstNowText().slice(11,13); return h>=5&&h<10 ? "朝食" : h>=10&&h<15 ? "昼食" : h>=17&&h<22 ? "夕食" : "間食"; };
const blankItem = () => ({name:"", kcal:null, protein:null, fat:null, carb:null, fiber:null, salt:null});

function openMeal(k0, id){
  const cur = id ? DB.meals[id] : null;
  const m = cur ? {...cur} : {date:k0, time: k0===logicalToday() ? jstNowText().slice(11,16) : "", kind: guessKind(), note:"", source:"manual"};
  let items = cur && cur.items && cur.items.length ? cur.items.map(x=>({...x})) : [blankItem()];
  let photo = null, source = m.source || "manual";
  const gem = window.RunGemini ? RunGemini.status() : {configured:false};
  const itemRow = (it,i) => `<div class="card"><div class="row between" style="gap:8px;align-items:flex-end"><div class="field" style="flex:1"><label for="mi_name_${i}">品目（量も書くと分かりやすい）</label><input id="mi_name_${i}" value="${esc(it.name||"")}"></div><button class="btn ghost sm" type="button" data-mi-del="${i}">消す</button></div>
    <div class="mgrid">${RunFood.FIELDS.map(f=>`<div class="field"><label for="mi_${f.key}_${i}">${esc(MEAL_SHORT[f.key])}</label><input id="mi_${f.key}_${i}" inputmode="decimal" value="${it[f.key]!=null?esc(it[f.key]):""}" placeholder="—"></div>`).join("")}</div></div>`;
  openSheet(`<h3>${id?"食事を直す":"食事を記録"}</h3>
    <div class="grid2"><div class="field"><label for="mDate">日付</label><input type="date" id="mDate" value="${esc(m.date)}"></div>
      <div class="field"><label for="mTime">時刻（任意）</label><input type="time" id="mTime" value="${esc(m.time||"")}"></div></div>
    <div class="field"><label for="mKind">区分</label><select id="mKind">${RunFood.KINDS.map(x=>`<option${x===m.kind?" selected":""}>${esc(x)}</option>`).join("")}</select></div>
    <div class="card"><div class="flabel">写真から推定する（任意）</div>
      <div class="small muted">写真から品目と栄養をAIが見積もります。量・油・調味料で大きくずれるので、確認して直してから保存してください。写真は保存せず、この画面を閉じると消えます。</div>
      <label class="btn ghost" for="mImg" style="text-align:center">写真を選ぶ<input type="file" id="mImg" accept="image/*" hidden></label>
      <div id="mPhoto"></div>
      ${gem.configured ? `<button class="btn primary" type="button" id="mGem" disabled>Gemini で推定する</button>` : `<div class="small muted">設定タブで Gemini の API キーを入れると、ここで推定できます。</div>`}
      <div id="mAiMsg"></div>
      <details><summary class="small" style="cursor:pointer;font-weight:700">ChatGPT など、ほかのAIで推定して貼り付ける</summary>
        <div class="small muted">1. 下のボタンで頼む文章をコピー　2. AIのアプリに、写真と一緒に貼って送る　3. 返ってきた回答（{ から } まで）をここに貼る</div>
        <button class="btn ghost" type="button" id="mCopyPrompt">頼む文章をコピー</button>
        <div class="field"><label for="mPaste">AIの回答を貼り付け</label><textarea id="mPaste" rows="4"></textarea></div>
        <button class="btn ghost" type="button" id="mParse">読み取って品目に入れる</button></details></div>
    <div class="flabel">品目</div><div id="mItems"></div>
    <button class="btn ghost" type="button" id="mAdd">品目を足す</button>
    <div class="field"><label for="mNote">メモ</label><input id="mNote" value="${esc(m.note||"")}"></div>
    <div class="small muted">数字は推定でかまいません。空欄の項目は記録しません。</div>
    <div id="mErr"></div>
    <div class="btns"><button class="btn primary" id="mSave">保存</button>${id?`<button class="btn danger" id="mDel">削除</button>`:""}<button class="btn ghost" data-close-sheet="1">やめる</button></div>`, sh=>{
    const draw = () => { $("mItems").innerHTML = items.map(itemRow).join(""); };
    // 入力中の内容を items に取り込む。範囲外・読めない数は bad に（保存を止める）
    const collect = () => {
      const bad = [];
      items = items.map((it,i)=>{
        const o = {name: ($("mi_name_"+i).value||"").trim().slice(0,40)};
        for(const f of RunFood.FIELDS){
          const raw = $("mi_"+f.key+"_"+i).value.trim();
          if(raw===""){ o[f.key] = null; continue; }
          const v = RunFood.toNum(raw);
          if(v==null || v<f.min || v>f.max){ bad.push(`${o.name||`品目${i+1}`}の${f.label}（${f.min}〜${f.max}${f.unit}）`); o[f.key] = null; }
          else o[f.key] = Math.round(v*Math.pow(10,f.dp))/Math.pow(10,f.dp);
        }
        return o;
      });
      return bad;
    };
    const addItems = list => { collect(); items = items.filter(it=>it.name || RunFood.KEYS.some(k=>it[k]!=null)).concat(list); draw(); };
    draw();
    $("mAdd").onclick = ()=>{ collect(); items.push(blankItem()); draw(); };
    $("mItems").onclick = e=>{ const b = e.target.closest("[data-mi-del]"); if(!b) return; collect(); items.splice(+b.dataset.miDel, 1); if(!items.length) items.push(blankItem()); draw(); };
    $("mImg").onchange = async e=>{
      const f = e.target.files[0]; if(!f) return;
      try{ photo = await shrinkImage(f, 1024); $("mPhoto").innerHTML = `<img src="${photo.url}" alt="選んだ食事の写真" style="max-height:160px;border-radius:8px">`; if($("mGem")) $("mGem").disabled = false; }
      catch(err){ photo = null; $("mAiMsg").innerHTML = `<div class="note bad small">${esc(err.message)}</div>`; }
    };
    if($("mGem")) $("mGem").onclick = async ()=>{
      if(!photo) return;
      $("mGem").disabled = true; $("mAiMsg").innerHTML = `<div class="small muted">推定しています…</div>`;
      try{
        const r = await RunGemini.ask([RunFood.estimateTurn(photo, $("mNote").value)], null, {json:true});
        const est = RunFood.parseEstimate(r.text);
        if(est.error){ $("mAiMsg").innerHTML = `<div class="note bad small">${esc(est.error)}</div>`; }
        else { addItems(est.items); source = "gemini"; if(est.note && !$("mNote").value.trim()) $("mNote").value = est.note; $("mAiMsg").innerHTML = `<div class="note ok small">${est.items.length}品目を入れました。量や数字を確かめて、違うところは直してください。</div>`; }
      }catch(err){ $("mAiMsg").innerHTML = gemErrHtml(err); }
      $("mGem").disabled = false;
    };
    $("mCopyPrompt").onclick = async ()=>{ toast(await copyText(RunFood.ESTIMATE_PROMPT) ? "コピーしました。写真と一緒にAIへ送ってください" : "コピーできませんでした"); };
    $("mParse").onclick = ()=>{
      const est = RunFood.parseEstimate($("mPaste").value);
      if(est.error){ $("mAiMsg").innerHTML = `<div class="note bad small">${esc(est.error)}</div>`; return; }
      addItems(est.items); source = "paste"; if(est.note && !$("mNote").value.trim()) $("mNote").value = est.note;
      $("mAiMsg").innerHTML = `<div class="note ok small">${est.items.length}品目を入れました。量や数字を確かめて、違うところは直してください。</div>`;
    };
    $("mSave").onclick = ()=>{
      const bad = collect();
      if(bad.length){ $("mErr").innerHTML = `<div class="note bad small">入力を確かめてください：${bad.map(esc).join("、")}</div>`; return; }
      const kept = items.filter(it=>it.name || RunFood.KEYS.some(k=>it[k]!=null));
      if(kept.some(it=>!it.name)){ $("mErr").innerHTML = `<div class="note bad small">数字のある品目には、名前を入れてください。</div>`; return; }
      if(!kept.length){ $("mErr").innerHTML = `<div class="note bad small">品目を1つ以上入れてください。</div>`; return; }
      const date = $("mDate").value; if(!date){ $("mErr").innerHTML = `<div class="note bad small">日付を入れてください。</div>`; return; }
      const rec = {date, time: $("mTime").value || null, kind: $("mKind").value, items: kept.map(it=>RunFood.normalizeItem(it)), note: $("mNote").value.trim(), source, createdAt: m.createdAt || jstNowText()};
      const key2 = id || `${date.replace(/-/g,"")}-${Date.now().toString(36)}`;
      DB.meals[key2] = rec; persist();
      if(!storageOK){ $("mErr").innerHTML = `<div class="note bad small">この端末に保存できませんでした。</div>`; return; }
      S.sel = date; const d = fromKey(date); S.view = {y:d.getUTCFullYear(), m:d.getUTCMonth()};
      closeSheet(); render(); toast("食事を記録しました");
    };
    const del = $("mDel");
    if(del) del.onclick = ()=>{ if(del.dataset.armed){ delete DB.meals[id]; persist(); closeSheet(); render(); toast("食事の記録を消しました"); } else { del.dataset.armed="1"; del.textContent="もう一度押すと削除"; } };
  });
}

/* ---------- sheet ---------- */
function openSheet(html, onMount){
  const root = $("sheetRoot");
  root.innerHTML = `<div class="scrim" id="scrim"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div></div>`;
  $("scrim").addEventListener("click", e=>{ if(e.target.id==="scrim") closeSheet(); });
  onMount && onMount(root.querySelector(".sheet"));
}
const closeSheet = () => { $("sheetRoot").innerHTML = ""; };
function toast(msg){ const t = document.createElement("div"); t.className="toast"; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(),2200); }

function openPlan(k){
  const p = DB.plans[k] || {type:"easy"};
  let type = p.type;
  openSheet(`<h3>${mdw(k)}の予定</h3>
    <div class="types">${Object.entries(TYPES).map(([id,t])=>`<button class="${t.cls}" data-type="${id}" aria-pressed="${id===type}">${t.label}</button>`).join("")}</div>
    <div class="grid2"><div class="field"><label for="pDist">距離 km</label><input id="pDist" inputmode="decimal" value="${p.distanceKm??""}"></div>
    <div class="field"><label for="pMin">時間 分</label><input id="pMin" inputmode="numeric" value="${p.durationMin??""}"></div></div>
    <div class="field"><label for="pPace">設定ペース（例 6:40-7:10）</label><input id="pPace" value="${esc(p.pace||"")}"></div>
    <div class="field"><label for="pNote">メモ</label><input id="pNote" value="${esc(p.note||"")}"></div>
    <div class="btns"><button class="btn primary" id="pSave">保存</button>${DB.plans[k]?`<button class="btn danger" id="pDel">予定を消す</button>`:""}</div>`, sh=>{
    sh.querySelectorAll("[data-type]").forEach(b=>b.onclick=()=>{ type=b.dataset.type; sh.querySelectorAll("[data-type]").forEach(x=>x.setAttribute("aria-pressed",x===b)); });
    $("pSave").onclick = ()=>{
      setPlan(k,{date:k,type,distanceKm:num($("pDist").value),durationMin:num($("pMin").value),pace:$("pPace").value.trim(),note:$("pNote").value.trim(),source:"manual",updatedAt:jstNowText()});
      closeSheet(); render(); toast("予定を保存しました");
    };
    const del = $("pDel");
    if(del) del.onclick = ()=>{
      if(del.dataset.armed){ delPlan(k); closeSheet(); render(); toast("予定を消しました"); }
      else { del.dataset.armed="1"; del.textContent="もう一度押すと消えます"; }
    };
  });
}

/* トレーニング効果などの表示（記録の詳細・AIへの相談文で共通） */
const TE_STATUS = ["大幅な向上","向上","維持","回復","僅少","過負荷","なし"];
const VO2_LEVELS = ["きわめて優秀","優秀","良好","中程度","普通","やや低い","低い"];
const LOAD_LEVELS = ["非常に高","過度","高","適度","低"];
const ZONES = [["warmup","ウォームアップ"],["intensive","インテンシブ"],["aerobic","有酸素"],["anaerobic","無酸素"],["vo2max","最大酸素摂取量"]];
const withLv = (v, lv) => lv ? `${v}（${lv}）` : `${v}`;
function effectBits(r){
  return [
    r.trainingEffect!=null ? `トレーニング効果 有酸素 ${withLv(r.trainingEffect, r.trainingEffectStatus)}` : "",
    r.trainingEffectAnaerobic!=null ? `無酸素 ${withLv(r.trainingEffectAnaerobic, r.trainingEffectAnaerobicStatus)}` : "",
    r.vo2max ? `最大酸素摂取量 ${withLv(r.vo2max, r.vo2maxLevel)}` : "",
    r.trainingLoad!=null ? `トレーニング負荷 ${withLv(r.trainingLoad, r.trainingLoadLevel)}` : "",
    r.recoveryHours!=null ? `回復 ${r.recoveryHours}時間` : "",
    r.vitality!=null ? `活力スコア ${r.vitality>0?"+":""}${r.vitality}` : ""
  ].filter(Boolean);
}
// 選択肢にない言葉が読み取られても消えないよう、そのときは選択肢に足して選んでおく
const selOpts = (list, cur) => `<option value="">—</option>` + (cur && !list.includes(cur) ? [...list, cur] : list).map(v=>`<option${v===cur?" selected":""}>${esc(v)}</option>`).join("");
function openRun(id){
  const r = DB.runs[id]; if(!r) return;
  const splits = r.splits||[];
  const maxS = Math.max(...splits,1), minS = Math.min(...splits,maxS);
  const zones = r.hrZones||{};
  const zlist = ZONES;
  const zTot = zlist.reduce((a,[z])=>a+(zones[z]||0),0);
  openSheet(`<div class="row between"><h3>${mdw(r.date)}のラン</h3><span class="small muted num">${esc(String(r.startAt||"").slice(11,16))} スタート</span></div>
    <div class="kv">
      <div class="stat"><b class="num">${r.distanceKm??"—"}</b><span>km</span></div>
      <div class="stat"><b class="num">${fmtDur(r.durationSec)}</b><span>時間</span></div>
      <div class="stat"><b class="num">${fmtPace(r.paceSec)}</b><span>ペース/km</span></div>
      <div class="stat"><b class="num">${r.avgHr??"—"}<small style="font-size:11px">/${r.maxHr??"—"}</small></b><span>心拍 平均/最大</span></div>
      <div class="stat"><b class="num">${r.cadence??"—"}</b><span>ケイデンス</span></div>
      <div class="stat"><b class="num">${r.strideCm??"—"}</b><span>ストライド cm</span></div>
    </div>
    ${RunViz.hasRadar(r)?`<div class="card"><div class="flabel">トレーニングの六角形</div>${RunViz.radarBlock([{run:r, name:runName(r)}], RunViz.radarScale(Object.values(DB.runs)))}</div>`:""}
    <div class="btns">${r.distanceKm!=null && Object.keys(DB.runs).length>=2?`<button class="btn ghost" data-similar="${esc(id)}">同じくらいの距離と比べる</button>`:""}<button class="btn ghost" data-consult-run="${esc(id)}">この回をAIに相談</button></div>
    ${splits.length?`<div class="card"><div class="flabel">km毎のペース</div><div class="splits">${splits.map((s,i)=>`<div class="split num"><span>${i+1}</span><div class="bar"><i style="width:${30+70*(maxS-s)/Math.max(1,maxS-minS)}%"></i></div><span>${fmtPace(s)}</span></div>`).join("")}</div></div>`:""}
    ${zTot?`<div class="card"><div class="flabel">心拍ゾーン（Mi Fitness判定）</div><div class="splits">${zlist.filter(([z])=>zones[z]).map(([z,l])=>`<div class="split num" style="grid-template-columns:96px minmax(0,1fr) 48px"><span>${l}</span><div class="bar"><i style="width:${zones[z]/zTot*100}%;background:var(--c-threshold)"></i></div><span>${fmtDur(zones[z])}</span></div>`).join("")}</div><div class="small muted">手首の光学式心拍のため、明らかに外れた値はまとめで除外します。</div></div>`:""}
    <div class="small muted num">${[...effectBits(r), r.calories?`${r.calories} kcal`:"", r.steps?`${r.steps}歩`:"", r.bestPaceSec?`最高ペース ${fmtPace(r.bestPaceSec)}`:"", r.maxStrideCm?`最大ストライド ${r.maxStrideCm}cm`:""].filter(Boolean).join(" ・ ")}</div>
    ${feelFields(r)}
    <div class="field"><label for="fMemo">メモ</label><textarea id="fMemo" rows="2">${esc(r.memo||"")}</textarea></div>
    <div class="btns"><button class="btn primary" id="rSave">保存</button><button class="btn ghost" id="rEdit">数値を直す</button><button class="btn danger" id="rDel">削除</button></div>`, sh=>{
    const feel = bindFeel(sh, r);
    $("rSave").onclick = ()=>{ setRun(id,{...r, type:feel.type, rpe:feel.rpe, fatigue:feel.fatigue, pain:$("fPain").checked, memo:$("fMemo").value.trim(), ...extraFromForm(feel)}); closeSheet(); render(); toast("保存しました"); };
    $("rEdit").onclick = ()=>openRunForm({...r}, id);
    const del = $("rDel");
    del.onclick = ()=>{ if(del.dataset.armed){ delRun(id); closeSheet(); render(); toast("記録を削除しました"); } else { del.dataset.armed="1"; del.textContent="もう一度押すと削除"; } };
  });
}

const runTypeOf = r => r.type || ((DB.plans[r.date] && DB.plans[r.date].type!=="rest") ? DB.plans[r.date].type : "easy");
function feelFields(r){
  const cur = runTypeOf(r);
  return `<div class="card"><div class="flabel">練習の種類</div>
    <div class="types" id="rtype">${Object.entries(TYPES).filter(([id])=>id!=="rest").map(([id,t])=>`<button type="button" class="${t.cls}" data-rtype="${id}" aria-pressed="${id===cur}">${t.label}</button>`).join("")}</div>
    <div class="small muted">${DB.plans[r.date]&&!r.type?"この日の予定から選んでいます。違えば変えてください。":""}</div></div>
  <div class="card"><div class="flabel">体感強度（10段階）</div>
    <div class="scale" id="rpe">${[...Array(10)].map((_,i)=>`<button data-v="${i+1}" aria-pressed="${r.rpe===i+1}" class="num">${i+1}</button>`).join("")}</div>
    <div class="scale-cap"><span>1 とても楽</span><span id="rpeCap">${r.rpe?RPE_CAP[r.rpe-1]:""}</span><span>10 限界</span></div>
    <div class="flabel" style="margin-top:6px">疲労度（5段階）</div>
    <div class="scale five" id="fat">${[...Array(5)].map((_,i)=>`<button data-v="${i+1}" aria-pressed="${r.fatigue===i+1}" class="num">${i+1}</button>`).join("")}</div>
    <div class="scale-cap"><span>1 元気</span><span id="fatCap">${r.fatigue?FATIGUE_CAP[r.fatigue-1]:""}</span><span>5 限界</span></div>
    <label class="toggle" for="fPain"><input type="checkbox" id="fPain" ${r.pain?"checked":""}>痛み・違和感がある</label>
    <div class="field" id="painPartWrap"${r.pain?"":" hidden"}><label for="fPainPart">痛み・違和感の場所</label><select id="fPainPart">${selOpts(PAIN_PARTS, r.painPart)}</select>
      <div class="small muted">痛みがあるときは走るのを止めて、続くようなら医療機関で相談してください。</div></div></div>
  ${extraFields(r)}`;
}
/* 天気・気温・シューズ・補給。時計の気温センサーは体温や日差しで高く出るので、気温は天気アプリなどで見た値を入れる */
function extraFields(r){
  const shoes = shoeList().filter(s=>!s.retired || s.id===r.shoeId);
  return `<div class="card"><div class="flabel">天気・気温・シューズ・補給</div>
    <div class="types" id="rweather">${WEATHERS.map(w=>`<button type="button" class="wbtn" data-weather="${esc(w)}" aria-pressed="${r.weather===w}">${esc(w)}</button>`).join("")}</div>
    <div class="grid2"><div class="field"><label for="fTemp">気温 ℃（天気アプリなどの値）</label><input id="fTemp" inputmode="decimal" value="${r.tempC??""}"></div>
    ${shoes.length ? `<div class="field"><label for="fShoe">シューズ</label><select id="fShoe"><option value="">—</option>${shoes.map(s=>`<option value="${esc(s.id)}"${s.id===r.shoeId?" selected":""}>${esc(s.name)}</option>`).join("")}</select></div>` : `<div class="small muted">シューズは「設定」タブで登録すると選べます。</div>`}</div>
    <div class="field"><label for="fFuel">補給（ジェル・水分・食べたものなど）</label><input id="fFuel" value="${esc(r.fuel||"")}" placeholder="例：ジェル1個・水500ml"></div>
    ${r.avgHr?`<label class="toggle" for="fHrEx"><input type="checkbox" id="fHrEx" ${r.hrExclude?"checked":""}>この回の心拍は集計から外す（手首の計測がおかしいとき）</label>`:""}</div>`;
}
/* 保存するときに、天気・気温・シューズ・補給・痛みの場所・心拍の除外をまとめて取り出す */
function extraFromForm(feel){
  const pain = $("fPain").checked;
  const hrEx = $("fHrEx");
  return {
    weather: feel.weather || null, tempC: num($("fTemp").value),
    shoeId: ($("fShoe") ? $("fShoe").value : (feel.shoeId||"")) || null,
    fuel: $("fFuel").value.trim() || null,
    painPart: pain ? ($("fPainPart").value || null) : null,
    hrExclude: hrEx ? hrEx.checked : !!feel.hrExclude
  };
}
function bindFeel(sh, r){
  const st = {rpe:r.rpe||null, fatigue:r.fatigue||null, type:runTypeOf(r), weather:r.weather||null, shoeId:r.shoeId||null, hrExclude:!!r.hrExclude};
  sh.querySelectorAll("[data-weather]").forEach(b=>b.onclick=()=>{ st.weather = st.weather===b.dataset.weather ? null : b.dataset.weather; sh.querySelectorAll("[data-weather]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.weather===st.weather)); });
  const pn = $("fPain"); if(pn) pn.onchange = ()=>{ $("painPartWrap").hidden = !pn.checked; };
  sh.querySelectorAll("[data-rtype]").forEach(b=>b.onclick=()=>{ st.type=b.dataset.rtype; sh.querySelectorAll("[data-rtype]").forEach(x=>x.setAttribute("aria-pressed",x===b)); });
  sh.querySelectorAll("#rpe button").forEach(b=>b.onclick=()=>{ st.rpe=+b.dataset.v; sh.querySelectorAll("#rpe button").forEach(x=>x.setAttribute("aria-pressed",x===b)); $("rpeCap").textContent=RPE_CAP[st.rpe-1]; });
  sh.querySelectorAll("#fat button").forEach(b=>b.onclick=()=>{ st.fatigue=+b.dataset.v; sh.querySelectorAll("#fat button").forEach(x=>x.setAttribute("aria-pressed",x===b)); $("fatCap").textContent=FATIGUE_CAP[st.fatigue-1]; });
  return st;
}

function openNewRun(defDate){
  openSheet(`<h3>ランを記録</h3>
    <label class="drop" for="img"><input type="file" id="img" accept="image/*" multiple>
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>
      <b>Mi Fitnessのスクリーンショットを選ぶ</b>
      <span class="small muted">何枚でも選べます。全体の画面に加えて、「km毎のペース」や「トレーニング効果」を拡大したスクショも一緒に選ぶと読み取りが正確になります</span></label>
    <div id="readArea"></div>
    <button class="btn ghost" id="manual">手入力で記録する</button>`, sh=>{
    $("manual").onclick = ()=>openRunForm({date:defDate||logicalToday()});
    $("img").onchange = async e=>{
      const files = [...e.target.files]; if(!files.length) return;
      $("readArea").innerHTML = `<div class="row" style="gap:6px;overflow-x:auto">${files.map((f,i)=>`<img src="${URL.createObjectURL(f)}" alt="画像${i+1}" style="height:120px;width:auto;border-radius:8px;flex:none">`).join("")}</div><div class="banner"><span class="spin"></span><span id="rsTxt">読み取りの準備をしています（初回は文字データの読み込みで少し時間がかかります）</span></div>`;
      let ex = {}, failed = false;
      try{ ex = await RunOcr.ocrScreenshots(files, (i,p)=>{ const t = $("rsTxt"); if(t && p>=0) t.textContent = files.length>1 ? `画像${i+1}/${files.length}を読み取っています ${Math.min(100,p)}%` : `文字を読み取っています ${Math.min(100,p)}%`; }); }
      catch(err){ failed = true; }
      const found = Object.keys(ex).length;
      openRunForm({...ex, date: logicalDateOf(ex.startAt) || ex.startDate || defDate || logicalToday(), _read: failed ? "fail" : found ? "ok" : "none"});
    };
  });
}

function openRunForm(r, existingId){
  const readNote = r._read==="ok" ? `<div class="note ok small">読み取った値を入れました。スクショと見比べて、違うところは直してください。${r.startAt?`朝5時までのランは前日扱いのため、記録する日は「${mdw(r.date)}」にしています。`:r.startDate?`開始時刻が読み取れませんでした。開始時刻を入れてください（夜0時〜朝5時のランは前日の記録になります）。`:"日付と時刻は読み取れなかったので入れてください。"}</div>`
    : r._read==="none" ? `<div class="note small">数値を読み取れませんでした。手で入れてください。</div>`
    : r._read==="fail" ? `<div class="note small">読み取りに失敗しました（初回は通信が必要です）。手で入れてください。</div>` : "";
  openSheet(`<h3>${existingId?"記録を直す":"内容を確認して保存"}</h3>${readNote}
    <div class="note small" id="fChk" hidden></div>
    <div class="grid2">
      <div class="field"><label for="fDate">記録する日</label><input type="date" id="fDate" value="${esc(r.date||"")}"></div>
      <div class="field"><label for="fStart">開始時刻</label><input type="time" id="fStart" value="${esc(String(r.startAt||"").slice(11,16))}"></div>
      <div class="field"><label for="fDist">距離 km</label><input id="fDist" inputmode="decimal" value="${r.distanceKm??""}"></div>
      <div class="field"><label for="fDur">時間（例 28:10）</label><input id="fDur" value="${r.durationSec?fmtDur(r.durationSec):""}"></div>
      <div class="field"><label for="fHr">平均心拍</label><input id="fHr" inputmode="numeric" value="${r.avgHr??""}"></div>
      <div class="field"><label for="fMax">最大心拍</label><input id="fMax" inputmode="numeric" value="${r.maxHr??""}"></div>
      <div class="field"><label for="fCad">ケイデンス</label><input id="fCad" inputmode="numeric" value="${r.cadence??""}"></div>
      <div class="field"><label for="fStr">ストライド cm</label><input id="fStr" inputmode="numeric" value="${r.strideCm??""}"></div>
    </div>
    <div class="grid2">
      <div class="field"><label for="fPace">平均ペース /km（例 5:36）</label><input id="fPace" value="${r.paceSec?paceTxt(r.paceSec):""}"></div>
      <div class="field"><label for="fCal">活動 kcal</label><input id="fCal" inputmode="numeric" value="${r.calories??""}"></div>
    </div>
    <div class="field"><label for="fSplits">km毎のペース（例 5:28 5:40 5:51）</label><input id="fSplits" value="${esc((r.splits||[]).map(paceTxt).join(" "))}"></div>
    <div class="card"><div class="flabel">心拍ゾーンの時間（例 16:44）</div>
      <div class="grid2">${ZONES.map(([k,l])=>`<div class="field"><label for="fZ_${k}">${l}</label><input id="fZ_${k}" class="zone" value="${r.hrZones && r.hrZones[k]!=null ? fmtDur(r.hrZones[k]) : ""}"></div>`).join("")}</div></div>
    <div class="card"><div class="flabel">効果・回復</div>
      <div class="grid2">
        <div class="field"><label for="fTE">効果 有酸素（例 3.4）</label><input id="fTE" inputmode="decimal" value="${r.trainingEffect??""}"></div>
        <div class="field"><label for="fTEs">有酸素の評価</label><select id="fTEs">${selOpts(TE_STATUS, r.trainingEffectStatus)}</select></div>
        <div class="field"><label for="fTEa">効果 無酸素（例 0.3）</label><input id="fTEa" inputmode="decimal" value="${r.trainingEffectAnaerobic??""}"></div>
        <div class="field"><label for="fTEas">無酸素の評価</label><select id="fTEas">${selOpts(TE_STATUS, r.trainingEffectAnaerobicStatus)}</select></div>
        <div class="field"><label for="fVO2">最大酸素摂取量</label><input id="fVO2" inputmode="decimal" value="${r.vo2max??""}"></div>
        <div class="field"><label for="fVO2l">最大酸素摂取量の評価</label><select id="fVO2l">${selOpts(VO2_LEVELS, r.vo2maxLevel)}</select></div>
        <div class="field"><label for="fLoad">トレーニング負荷</label><input id="fLoad" inputmode="numeric" value="${r.trainingLoad??""}"></div>
        <div class="field"><label for="fLoadl">負荷の程度</label><select id="fLoadl">${selOpts(LOAD_LEVELS, r.trainingLoadLevel)}</select></div>
        <div class="field"><label for="fRec">回復 時間</label><input id="fRec" inputmode="numeric" value="${r.recoveryHours??""}"></div>
        <div class="field"><label for="fVit">活力スコア（例 +28）</label><input id="fVit" inputmode="numeric" value="${r.vitality!=null?(r.vitality>0?"+":"")+r.vitality:""}"></div>
      </div></div>
    ${feelFields(r)}
    <div class="field"><label for="fMemo">メモ（天気・体調など）</label><textarea id="fMemo" rows="2">${esc(r.memo||"")}</textarea></div>
    <div class="note small" id="fErr" hidden></div>
    <button class="btn primary" id="fSave">保存</button>
    <div class="small muted" style="text-align:center">アプリのバージョン ${APP_VERSION}</div>
    ${r._read && RunOcr.lastText ? `<details class="card"><summary class="small" style="cursor:pointer;font-weight:700">読み取った文字を見る（うまく読めないときの確認用・v${APP_VERSION}）</summary>
      <div class="small muted">読み取りがうまくいかないときは、この文字をコピーして改善の相談に使えます。</div>
      <button class="btn ghost" id="rawCopy" type="button">文字をコピー</button>
      <textarea id="rawTxt" rows="8" readonly style="width:100%;font-size:12px">${esc(RunOcr.lastText)}</textarea></details>` : ""}`, sh=>{
    const feel = bindFeel(sh, r);
    bindRunCheck(sh, r);
    const rc = $("rawCopy"); if(rc) rc.onclick = async()=>{ try{ await navigator.clipboard.writeText(RunOcr.lastText); toast("コピーしました"); }catch(e){ const t=$("rawTxt"); t.focus(); t.select(); } };
    const relog = ()=>{ const t = $("fStart").value; const base = String(r.startAt||"").slice(0,10) || r.startDate || ""; if(t && base){ const k = logicalDateOf(`${base} ${t}`); if(k) $("fDate").value = k; } };
    $("fStart").onchange = relog;
    $("fSave").onclick = ()=>{
      const date = $("fDate").value;
      if(!date){ $("fErr").hidden=false; $("fErr").textContent="記録する日を入れてください。"; return; }
      const dist = num($("fDist").value), dur = parseDur($("fDur").value);
      const t = $("fStart").value;
      const startDay = String(r.startAt||"").slice(0,10) || r.startDate || date;
      const splits = $("fSplits").value.split(/[\s,、]+/).map(parseDur).filter(n=>n && n>120 && n<1200);
      // 画面にない項目（ヘルスケアのIDなど）は、元の記録の値を残す
      const base = {...r}; delete base._read; delete base.startDate;
      const data = {...base,
        date, startAt: t ? `${startDay} ${t}` : (r.startAt||null), distanceKm: dist, durationSec: dur,
        paceSec: parseDur($("fPace").value) || (dist && dur ? Math.round(dur/dist) : (r.paceSec??null)),
        avgHr: num($("fHr").value), maxHr: num($("fMax").value), cadence: num($("fCad").value), strideCm: num($("fStr").value),
        calories: num($("fCal").value), steps: r.steps??null, maxCadence: r.maxCadence??null, splits,
        hrZones: zonesFromForm(), trainingEffect: num($("fTE").value), trainingEffectStatus: $("fTEs").value || null,
        trainingEffectAnaerobic: num($("fTEa").value), trainingEffectAnaerobicStatus: $("fTEas").value || null,
        vo2max: num($("fVO2").value), vo2maxLevel: $("fVO2l").value || null,
        trainingLoad: num($("fLoad").value), trainingLoadLevel: $("fLoadl").value || null,
        recoveryHours: num($("fRec").value), vitality: num(String($("fVit").value).replace(/^\+/,"")),
        type: feel.type, rpe: feel.rpe, fatigue: feel.fatigue, pain: $("fPain").checked, memo: $("fMemo").value.trim(),
        ...extraFromForm(feel),
        createdAt: r.createdAt || jstNowText()
      };
      setRun(existingId || `${date.replace(/-/g,"")}-${Date.now().toString(36)}`, data);
      if(!storageOK){ $("fErr").hidden=false; $("fErr").textContent="この端末に保存できませんでした。"; return; }
      S.sel = date; const d = fromKey(date); S.view = {y:d.getUTCFullYear(), m:d.getUTCMonth()};
      closeSheet(); S.tab="cal"; render(); toast("記録しました");
    };
  });
}

/* 読み取った値どうしの食い違いを、保存前の画面で「要確認」として見せる（値は勝手に直さない） */
const CHK_INPUT = {distanceKm:"fDist", durationSec:"fDur", paceSec:"fPace", avgHr:"fHr", maxHr:"fMax", cadence:"fCad", strideCm:"fStr", splits:"fSplits"};
// この画面に入力欄がない項目。読み違いなら、記録しないことを選べるようにする
const CHK_LOCKED = {steps:"歩数", maxCadence:"最大ケイデンス"};
// 心拍ゾーンの入力欄から。5つとも空なら記録しない
function zonesFromForm(){
  const z = {}; let any = false;
  for(const [k] of ZONES){ const el = $("fZ_"+k); const v = el ? parseDur(el.value) : null; z[k] = v; if(v!=null) any = true; }
  if(!any) return null;
  for(const [k] of ZONES) if(z[k]==null) z[k] = 0;
  return z;
}
function bindRunCheck(sh, r){
  const run = ()=>{
    const dist = num($("fDist").value), dur = parseDur($("fDur").value);
    const cur = {
      distanceKm: dist, durationSec: dur, paceSec: parseDur($("fPace").value),
      avgHr: num($("fHr").value), maxHr: num($("fMax").value), cadence: num($("fCad").value), strideCm: num($("fStr").value),
      splits: $("fSplits").value.split(/[\s,、]+/).map(parseDur).filter(n=>n && n>120 && n<1200),
      hrZones: zonesFromForm(), steps: r.steps??null, maxCadence: r.maxCadence??null
    };
    const res = RunOcr.checkRun(cur);
    Object.entries(CHK_INPUT).forEach(([f,id])=>{ const el = $(id); if(el) el.closest(".field").classList.toggle("chk", !!res.fields[f]); });
    ZONES.forEach(([k])=>{ const el = $("fZ_"+k); if(el) el.closest(".field").classList.toggle("chk", !!res.fields.hrZones); });
    const box = $("fChk");
    const locked = Object.keys(CHK_LOCKED).filter(f=>res.fields[f] && cur[f]!=null);
    box.hidden = !res.issues.length;
    box.innerHTML = res.issues.length ? `<b>要確認</b>（スクショと見比べてください）<ul class="clean">${res.issues.map(i=>`<li>${esc(i.msg)}</li>`).join("")}</ul>`
      + (locked.length ? `<div class="small" style="margin-top:6px">${locked.map(f=>CHK_LOCKED[f]).join("・")}はこの画面では直せません。スクショと違っていたら、記録しないこともできます。</div><div class="btns">${locked.map(f=>`<button type="button" class="btn ghost" data-drop="${f}">${CHK_LOCKED[f]}を記録しない</button>`).join("")}</div>` : "") : "";
  };
  sh.addEventListener("input", e=>{ if(e.target.matches("input")) run(); });
  $("fChk").addEventListener("click", e=>{
    const f = e.target.dataset && e.target.dataset.drop;
    if(f && CHK_LOCKED[f]){ r[f] = null; run(); toast(`${CHK_LOCKED[f]}は記録しません`); }
  });
  run();
}

/* ---------- weekly analysis (rule-based) ---------- */
function easyPaceRange(){
  // 直近のイージー計画に入っているペースを引き継ぐ。なければ推定値
  const ks = Object.keys(DB.plans).sort().reverse();
  for(const k of ks){ const p = DB.plans[k]; const m = String(p.pace||"").match(/(\d+):(\d{2})\s*-\s*(\d+):(\d{2})/); if(p.type==="easy" && m) return [+m[1]*60+ +m[2], +m[3]*60+ +m[4]]; }
  return DEFAULT_EASY.slice();
}
const rangeTxt = ([a,b]) => `${paceTxt(a)}-${paceTxt(b)}`;
function isEasyRun(r){ const t = runTypeOf(r); return t==="easy" || t==="recovery"; }
function km4Before(mon){ let s = 0; for(let i=0;i<4;i++) s += weekStats(addDays(mon,-7*i)).km; return s; }
function longestBefore(mon){ return Object.values(DB.runs).filter(r=>r.date>=addDays(mon,-21) && r.date<=addDays(mon,6)).reduce((a,r)=>Math.max(a,r.distanceKm||0),0); }
function buildWeeksUp(mon){ let n = 0; for(let i=0;i<4;i++){ const a = weekStats(addDays(mon,-7*i)).km, b = weekStats(addDays(mon,-7*(i+1))).km; if(a > b && b > 0) n++; else break; } return n; }

/* build one week's plan from a target distance */
function buildWeek(mon, targetKm, opts){
  const {km4, longest, easy, painRest, easyOnly} = opts;
  const days = d => addDays(mon,d);
  if(painRest) return [];
  targetKm = Math.max(0, targetKm);
  const pts = [];
  let layout;
  if(targetKm < 8) layout = [[2,"easy",0.45],[5,"easy",0.55]];                       // 水・土
  else if(targetKm < 14) layout = [[1,"easy",0.3],[3,"easy",0.3],[5,"easy",0.4]];   // 火・木・土
  else layout = [[1,"easy",0.25],[3,"easy",0.22],[5,"long",0.38],[6,"recovery",0.15]]; // 火・木・土・日
  const usePoint = targetKm >= 12;                                   // 量が少ないうちは強度を入れない
  const thresholdOK = km4 >= 60;                                     // 月60km未満はポイント週1回まで
  layout.forEach(([d,type,share])=>{
    let km = r05(targetKm*share);
    if(type==="long"){
      if(!usePoint) type = "easy";
      km = Math.min(km, r05(Math.max(longest,3)+2));
    }
    if(thresholdOK && d===3) type = "threshold";
    if(easyOnly && POINT.has(type)) type = "easy";                  // レース後の回復期は、ポイント練習を入れない
    // 時間の上限：平日60分・週末90分（遅い側のペースで計算）
    const cap = (d>=5 ? 90 : 60)*60/easy[1];
    km = Math.max(1.5, Math.min(km, Math.floor(cap*2)/2));
    const pace = type==="threshold" ? "ややきつい（会話は短く）" : type==="recovery" ? rangeTxt([easy[0]+20, easy[1]+30]) : type==="long" ? rangeTxt([easy[0]+10, easy[1]+10]) : rangeTxt(easy);
    const note = type==="long" ? "ゆっくり長く。距離に慣れる" : type==="recovery" ? "前日の疲れを抜く" : type==="threshold" ? "20分のややきつい持続走" : "会話できる速さで";
    pts.push({date:days(d), action:"set", type, distanceKm:km, durationMin:null, pace, note});
  });
  // 合計が目標を超えたら土曜以外から削る
  let tot = pts.reduce((a,p)=>a+p.distanceKm,0);
  for(const p of pts){ if(tot <= targetKm+0.05) break; if(p.type==="long") continue; const cut = Math.min(p.distanceKm-1.5, r05(tot-targetKm)); if(cut>0){ p.distanceKm = r05(p.distanceKm-cut); tot -= cut; } }
  return pts;
}

function analyzeWeek(mon){
  const st = weekStats(mon), prev = weekStats(addDays(mon,-7));
  const nextMon = addDays(mon,7);
  const nextDays = [...Array(7)].map((_,i)=>addDays(nextMon,i));
  const km4 = km4Before(mon), longest = longestBefore(mon);
  let easy = easyPaceRange();
  const dataNotes = [], good = [], change = [];
  // データ品質
  const sus = st.runs.filter(hrSuspicious);
  sus.forEach(r=>dataNotes.push(`${mdw(r.date)}の心拍（平均${r.avgHr}）は体感や前後と合わないため、手首計測の誤差とみなして集計から外しました。`));
  const noFeel = st.runs.filter(r=>!r.rpe || !r.fatigue);
  if(noFeel.length) dataNotes.push(`体感強度・疲労度が未入力のランが${noFeel.length}回あります。入力すると判定が正確になります。`);
  // 判定材料
  const pain = st.runs.some(hasPain);
  const highFat = st.runs.filter(r=>r.fatigue>=4);
  const easyHard = st.runs.filter(r=>isEasyRun(r) && ((r.rpe && r.rpe>=7) || (r.avgHr && !hrSuspicious(r) && r.avgHr>EASY_HR_LIMIT)));
  const easyCalm = st.runs.filter(r=>isEasyRun(r) && r.rpe && r.rpe<=4 && (!r.avgHr || r.avgHr<=EASY_HR_LIMIT-10));
  // 良かった点
  if(st.planRuns) { if(st.doneDays/st.planRuns >= 0.75) good.push(`予定${st.planRuns}回のうち${st.doneDays}回を実施（${r1(st.km)}km）。習慣づくりとして十分です。`); }
  else if(st.runs.length) good.push(`${st.runs.length}回・${r1(st.km)}kmを走りました。`);
  if(prev.km && st.km > prev.km && st.km <= prev.km*1.15) good.push(`走行距離が前週${r1(prev.km)}km→${r1(st.km)}kmと無理のない範囲で増えています。`);
  const fats = st.runs.map(r=>r.fatigue).filter(Boolean);
  if(fats.length && Math.max(...fats)<=3) good.push(`疲労度は最大${Math.max(...fats)}/5で、負荷は適正な範囲です。`);
  // 同じペース帯で心拍が下がったか（±15秒/km）
  const past = Object.values(DB.runs).filter(r=>r.date<mon && r.date>=addDays(mon,-42) && r.avgHr && r.paceSec && !hrSuspicious(r));
  for(const r of st.runs){ if(!r.avgHr || !r.paceSec || hrSuspicious(r)) continue; const sim = past.filter(p=>Math.abs(p.paceSec-r.paceSec)<=15); if(sim.length){ const avg = sim.reduce((a,p)=>a+p.avgHr,0)/sim.length; if(r.avgHr <= avg-4){ good.push(`同じくらいのペース（${fmtPace(r.paceSec)}/km）で、心拍が以前の平均${Math.round(avg)}→${r.avgHr}に下がりました。`); break; } } }
  // 次に変える点（最大3つ）
  if(pain) change.push("痛み・違和感の記録があります。来週は走る予定を入れていません。痛みが続くなら医療機関で相談してください。");
  if(easyHard.length){ const r = easyHard[0]; change.push(`イージーのつもりの${mdw(r.date)}が${r.avgHr?`心拍${r.avgHr}（目安${EASY_HR_LIMIT}以下・推定）`:""}${r.rpe?` 体感${r.rpe}/10`:""}でした。ペースを15秒/kmほど落として、会話できる速さにしてください。`); easy = [easy[0]+15, easy[1]+15]; }
  if(highFat.length>=2) change.push(`疲労度4以上が${highFat.length}回ありました。来週は距離を15%ほど減らします。`);
  if(st.planRuns && st.doneDays/st.planRuns < 0.5 && !pain) change.push(`予定${st.planRuns}回のうち実施は${st.doneDays}回でした。来週は回数を増やさず、確実にこなせる量にしています。`);
  // 来週の目標距離
  const base = st.km || prev.km || 5;
  const ups = buildWeeksUp(mon);
  let target, reason;
  if(pain){ target = 0; reason = "痛み・違和感の記録があるため、来週は走らず様子を見る提案です。"; }
  else if(highFat.length>=2 || easyHard.length>=2){ target = base*0.85; reason = `疲れが強く出ているため、来週は今週の${r1(base)}kmから約15%減らして${r1(r05(target))}kmにします。`; }
  else if(ups>=3){ target = base*0.85; reason = `3週続けて距離を伸ばしたので、来週は回復週として${r1(r05(target))}kmに落とします。`; }
  else if(st.planRuns && st.doneDays/st.planRuns < 0.5){ target = Math.min(base*1.1, Math.max(st.km, prev.km)); reason = `予定の実施が少なかったため、来週は今週並みの${r1(r05(target))}kmにします。`; }
  else { target = base*1.1; reason = `今週${r1(base)}kmに対して+10%以内の${r1(r05(Math.min(target,base*1.1)))}km以内に収めます。`; }
  target = r05(Math.min(target, base*1.1));
  // 練習の時期（来週）：調整期は通常の約70%、レース週は約50%に。回復期はイージーだけ
  const phNext = RunRace.phaseOf(nextMon, goalOf());
  const phFactor = RunRace.VOLUME_FACTOR[phNext.phase];
  let phaseCut = false;
  if(phFactor && !pain){
    const normal = Math.max(...[0,1,2,3].map(i=>weekStats(addDays(mon,-7*i)).km));
    const cap = r05(normal*phFactor);
    if(cap < target){ target = cap; phaseCut = true; reason = `来週は${phNext.phase}のため、通常の週（${r1(normal)}km）の約${Math.round(phFactor*100)}%の${r1(cap)}kmにします。`; }
  }
  const easyOnlyNext = RunRace.EASY_ONLY.has(phNext.phase);
  if(phNext.hasGoal && phNext.phase!=="基礎期") dataNotes.push(`来週は${phNext.phase}${phNext.weeksLeft!=null?`（レースまで残り${phNext.weeksLeft}週）`:""}です。${phNext.note}`);
  { // 残り週数に対して距離が足りないときは、目標の見直しも選択肢
    const g = goalOf();
    if(g && phNext.weeksLeft!=null && phNext.weeksLeft<=8 && g.distKm>=21 && longest<10) dataNotes.push(`レースまで残り${phNext.weeksLeft}週で、直近3週のロングは最長${r1(longest)}kmです。目標タイムの見直しも選択肢です（目標を下げるのは失敗ではありません）。`);
  }
  const reduce = pain || highFat.length>=2 || easyHard.length>=2 || ups>=3 || phaseCut;
  if(easyCalm.length>=3 && !easyHard.length) reason += " イージーは余裕が出てきていますが、距離を伸ばす週なのでペースは据え置きます。";
  // 来週の現在の予定と比較
  const curNext = nextDays.map(d=>DB.plans[d]).filter(p=>p && p.type!=="rest");
  const curKm = curNext.reduce((a,p)=>a+(p.distanceKm||0),0);
  const needsPace = easyHard.length>0;
  let proposals = [];
  // 量を落とす週は、今の予定より増やす提案はしない
  if(reduce && curKm > 0 && curKm < target){ target = r05(curKm); reason += ` 来週の予定（${r1(curKm)}km）はすでにそれ以下なので、距離はそのままにします。`; }
  const lowOK = reduce ? 0 : target*0.8;
  const fine = !pain && curNext.length && curKm <= target+0.05 && curKm >= lowOK && !needsPace && curNext.filter(p=>POINT.has(p.type)).length <= (km4>=60?2:1) && !(easyOnlyNext && curNext.some(p=>POINT.has(p.type)));
  if(!fine){
    const built = buildWeek(nextMon, target, {km4, longest, easy, painRest:pain, easyOnly:easyOnlyNext});
    const builtMap = Object.fromEntries(built.map(p=>[p.date,p]));
    nextDays.forEach(d=>{
      const cur = DB.plans[d], nw = builtMap[d];
      if(nw){ if(!cur || cur.type!==nw.type || cur.distanceKm!==nw.distanceKm || cur.pace!==nw.pace) proposals.push(nw); }
      else if(cur && cur.type!=="rest") proposals.push({date:d, action:"delete", type:cur.type, note: pain ? "休養" : "量の調整のため休み"});
    });
  } else reason = `来週の予定（${r1(curKm)}km）は、+10%以内の上限${r1(target)}kmに収まっているので変更しません。`;
  const headline = pain ? "痛み・違和感あり。まずは休むことを優先" :
    highFat.length>=2 ? "疲れが溜まり気味。来週は量を落とす" :
    easyHard.length ? "イージーが速め。来週はペースを落とす" :
    st.km ? `${r1(st.km)}km・${st.runs.length}回。この調子で少しずつ` : "走れなかった週。来週は軽めから再開";
  const runDays = Math.max(2, proposals.filter(p=>p.action==="set").length || curNext.length);
  return {
    weekStart: mon, declaration: declOf(mon),
    headline, dataNotes, good: good.slice(0,3), change: change.slice(0,3), painAlert: pain,
    proposalReason: reason, proposals, proposalStatus: proposals.length ? "pending" : "none",
    generatedAt: jstNowText(), runDays
  };
}

function generateWeek(mon, auto){
  const w = analyzeWeek(mon);
  w.generatedBy = auto ? "auto" : "manual";
  setWeek(mon, w);
  render();
}
function maybeAuto(){
  const prev = addDays(mondayOf(logicalToday()),-7);
  if(DB.weeks[prev]) return;
  const st = weekStats(prev);
  if(!st.runs.length && !st.plans.length) return;
  generateWeek(prev, true);
}
function applyProposals(mon){
  const w = DB.weeks[mon]; if(!w) return;
  (w.proposals||[]).forEach(p=>{
    if(p.action==="delete") delete DB.plans[p.date];
    else DB.plans[p.date] = {date:p.date,type:p.type,distanceKm:p.distanceKm,durationMin:p.durationMin,pace:p.pace,note:p.note,source:"auto",updatedAt:jstNowText()};
  });
  w.proposalStatus = "applied"; w.appliedAt = jstNowText();
  persist(); render(); toast("来週の予定を変更しました");
}

/* 4-week plan */
function plan4(){
  const cur = mondayOf(logicalToday());
  const start = addDays(cur,7);
  const curSt = weekStats(cur), prevSt = weekStats(addDays(cur,-7));
  const base = Math.max(curSt.km, curSt.planKm, prevSt.km) || 5;
  const km4 = km4Before(cur), longest = longestBefore(cur);
  const easy = easyPaceRange();
  const factors = [1.1, 1.1*1.1, 1.1*1.1*1.1, 1.1*1.1*0.95];
  const weeks = factors.map((f,i)=>{
    const mon = addDays(start,7*i), ph = RunRace.phaseOf(mon, goalOf()), fac = RunRace.VOLUME_FACTOR[ph.phase];
    let km = r05(base*f); if(fac) km = Math.min(km, r05(base*fac));        // 調整期・レース週は距離を減らす
    return {mon, ph, items: buildWeek(mon, km, {km4, longest: longest + 2*Math.min(i,2), easy, easyOnly:RunRace.EASY_ONLY.has(ph.phase)})};
  });
  const items = weeks.flatMap(w=>w.items);
  let html = `<div class="decl">${esc(declOf(start))}</div>
    <p class="small">今週の基準${r1(base)}kmから、週+10%以内で3週伸ばし、4週目は回復週として少し落とします。${km4<60?"直近4週が60km未満なので、ポイント練習は週1回まで（量が少ないうちはイージーのみ）です。":""}</p><div class="card">`;
  const weekDays = mon => Array.from({length:7},(_,i)=>addDays(mon,i));
  const existN = mon => weekDays(mon).filter(d=>DB.plans[d] && DB.plans[d].type!=="rest").length;
  weeks.forEach((w,i)=>{ const km = w.items.reduce((a,x)=>a+x.distanceKm,0), n = existN(w.mon); html += `<div class="flabel num" style="margin-top:4px">${md(w.mon)}週　計 ${r1(km)} km${goalOf()?`　${esc(w.ph.phase)}`:""}</div>`;
    w.items.forEach(p=>{ const t = TYPES[p.type]; html += `<div class="row"><span class="num" style="width:62px;font-weight:700">${mdw(p.date)}</span><span class="tag ${t.cls}">${t.label}</span><span class="num small">${p.distanceKm}km ${esc(p.pace)}</span></div>`; });
    html += `<div class="btns"><button class="btn ghost" data-p4w="${i}" id="p4w${i}">この週をカレンダーに追加</button></div><div class="small muted" id="p4n${i}">${n?`この週の今ある予定${n}件は、この案に置き換わります。`:"この週にはまだ予定がありません。"}</div>`; });
  html += `</div><p class="small muted">週ごとに追加できます。後の週ほど、前の週を走った前提の距離です。ペースは記録が少ないうちは推定です。</p><div class="btns"><button class="btn primary" id="p4apply">4週すべてを追加</button><button class="btn ghost" id="p4close">閉じる</button></div>`;
  openSheet(`<h3>4週間の予定案</h3>${html}`, ()=>{
    $("p4close").onclick = closeSheet;
    const putWeek = w => { weekDays(w.mon).forEach(d=>delete DB.plans[d]);
      w.items.forEach(p=>DB.plans[p.date] = {date:p.date,type:p.type,distanceKm:p.distanceKm,durationMin:null,pace:p.pace,note:p.note,source:"auto",updatedAt:jstNowText()}); };
    document.querySelectorAll("[data-p4w]").forEach(b=>{ b.onclick = ()=>{
      const i = +b.dataset.p4w; putWeek(weeks[i]); persist();
      b.disabled = true; b.textContent = "追加しました"; const n = $("p4n"+i); if(n) n.textContent = "カレンダーに入れました。ほかの週も続けて追加できます。";
      const f = fromKey(weeks[i].mon); S.view={y:f.getUTCFullYear(),m:f.getUTCMonth()}; S.sel=weeks[i].mon; render(); toast(md(weeks[i].mon)+"週を追加しました");
    }; });
    $("p4apply").onclick = ()=>{
      weeks.forEach(putWeek);
      persist(); closeSheet(); S.tab="cal"; const f = fromKey(start); S.view={y:f.getUTCFullYear(),m:f.getUTCMonth()}; S.sel=start; render(); toast("4週間の予定を追加しました");
    };
  });
}

/* ---------- consult with any AI (Claude / Gemini / ChatGPT) ---------- */
const DEFAULT_PROFILE = `20代。故障・痛みなし、持病なし。
目標：健康のためのランニング。いずれハーフマラソン1:40:00、4:00〜4:30/kmで10km〜ハーフを走れるようになりたい。レース日は未定。
練習環境：週4日程度走れる。平日60分・週末90分まで。夜23〜24時に走り始める。起伏の少ない道路。
計測：Xiaomi Smart Band 10（手首の光学式心拍）、アプリはMi Fitness。
自己ベスト：なし（中学時代の1500m 5:08）。`;
const getProfile = () => DB.profile || DEFAULT_PROFILE;
/* 目標レース（プロフィールの1行）と今の時期。計算は race.js */
const goalOf = () => RunRace.parseGoal(getProfile());
const declOf = day => { const ph = RunRace.phaseOf(day, goalOf()); return `今週：【${ph.phase}／週4日型／レースまで残り${ph.weeksLeft!=null?ph.weeksLeft+"週":"：未定"}】`; };
function raceContextText(day){
  const g = goalOf(), ph = RunRace.phaseOf(day, g), pbs = RunRace.bestEfforts(DB.runs);
  const lines = [];
  if(g && ph.hasGoal) lines.push(`目標：${g.date} ${g.distLabel} ${RunRace.fmtTime(g.goalSec)}（目標ペース ${RunRace.fmtPace(g.goalSec/g.distKm)}/km）${g.name?`「${g.name}」`:""}`);
  lines.push(`今の時期：${ph.phase}${ph.weeksLeft!=null?`（レースまで残り${ph.weeksLeft}週）`:ph.phase==="回復期"?"（レース後2週）":"（レース日は未定）"}。${ph.note}`);
  if(pbs.length) lines.push(`記録から自動で拾った最速（全力で走った記録とは限りません）：${pbs.map(x=>`${x.label} ${RunRace.fmtTime(x.sec)}`).join("／")}`);
  return `【目標レースと今の時期】\n${lines.join("\n")}`;
}

function runDetail(r){
  const p = DB.plans[r.date];
  const z = r.hrZones, zTot = z ? ZONES.reduce((a,[k])=>a+(z[k]||0),0) : 0;
  const missing = RunViz.hasRadar(r) ? RunViz.AXES.filter(a=>r[a.key]==null).map(a=>a.label) : [];
  return [
    `■ ${mdw(r.date)} ${String(r.startAt||"").slice(11,16)}開始　種類：${TYPES[runTypeOf(r)].label}（予定：${p?(TYPES[p.type]||TYPES.easy).label+(p.distanceKm?" "+p.distanceKm+"km":"")+(p.pace?" "+p.pace+"/km":""):"なし"}）`,
    `距離 ${r.distanceKm??"?"}km／時間 ${fmtDur(r.durationSec)}／平均ペース ${fmtPace(r.paceSec)}/km${r.bestPaceSec?`／最高ペース ${fmtPace(r.bestPaceSec)}/km`:""}`,
    `心拍 平均${r.avgHr??"?"}・最大${r.maxHr??"?"}${r.hrExclude?"（本人が集計から外した）":hrSuspicious(r)?"（手首計測の誤差の可能性あり）":""}／ケイデンス ${r.cadence??"?"}／ストライド ${r.strideCm??"?"}cm`,
    (r.splits||[]).length ? `km毎ペース：${r.splits.map(fmtPace).join(" ")}` : "",
    zTot ? `心拍ゾーン（Mi Fitness）：${ZONES.map(([k,l])=>`${l} ${fmtDur(z[k]||0)}（${Math.round((z[k]||0)/zTot*100)}%）`).join("、")}` : "",
    [...effectBits(r), r.calories?`活動 ${r.calories}kcal`:""].filter(Boolean).join("／"),
    missing.length ? `記録なし：${missing.join("・")}（推測で埋めないでください）` : "",
    `体感強度 ${r.rpe??"未入力"}/10／疲労度 ${r.fatigue??"未入力"}/5／痛み・違和感 ${hasPain(r)?`あり${r.painPart?`（${r.painPart}）`:""}`:"なし"}${r.memo?`／メモ：${r.memo}`:""}`,
    extraBits(r).length ? `条件：${extraBits(r).join("／")}（気温は本人が測った値。時計の気温は使わない）` : ""
  ].filter(Boolean).join("\n");
}
function planList(days){
  return days.map(d=>{ const p = DB.plans[d]; return `${d}（${WD[dow(d)]}） ${p ? `${(TYPES[p.type]||TYPES.easy).label}${p.distanceKm?" "+p.distanceKm+"km":""}${p.durationMin?" "+p.durationMin+"分":""}${p.pace?" "+p.pace+"/km":""}${p.note?"（"+p.note+"）":""}` : "予定なし"}`; }).join("\n");
}

/* ---------- AIに相談（Issue #2）----------
   対象（scope）：run＝1回／week＝1週間／period＝期間／multi＝選んだ記録
   目的（purpose）：review＝振り返り／next＝次回の練習目標／week＝来週の予定の見直し／plan4＝4週間の目標・予定案／growth＝成長の具合
   文章はこの端末の中だけで作る。AIのAPIや外部のサーバーは使わない */
const SCOPES = [["run","1回の記録"],["week","1週間"],["period","期間を指定"],["multi","選んだ記録"]];
const PURPOSES = [["review","振り返り"],["next","次回の練習目標"],["week","来週の予定の見直し"],["plan4","4週間の目標・予定案"],["growth","成長の具合（比較・推移）"]];
const SAFETY_RULES = `・医療的な診断はしない。痛み・違和感の記録があれば、走るメニューより先に休むことを提案し、続くなら受診を勧める
・週間走行距離は前週の実績から+10%以内。ロング走は直近の最長+2kmまで。3週伸ばしたら1週落とす
・直近4週の合計が60km未満のうちは、ポイント練習（閾値走・インターバル・レースペース走・ロング）は週1回まで
・距離とペースを同じ週に同時に上げない。ペースを上げるのは、設定より速く楽に走れた回が2〜3回続いたときだけ
・イージーは会話できる速さ。イージーなのに心拍や体感強度が高ければ指摘する
・手首の光学式心拍は誤作動することがある。明らかにおかしい値は除外して、除外したと書く
・安静時心拍が普段より5以上高い日や、睡眠が6時間未満の日が続いていれば、疲労のサインとして負荷を上げない理由に使う
・体重の増減を理由に食事制限や減量を勧めない
・食事の記録は写真などからの推定値で、誤差が大きい。数値を理由に食事を減らす・控えるよう勧めない。朝・昼・夕がそろわない日の合計は少なく出る
・書かれていない項目や「記録なし」の項目は、無いものとして扱い、推測で埋めない
・回復時間は「大きいほど回復に時間がかかる」という意味で、大きいほど良いわけではない
・指摘は3つまで。数値の根拠をつける`;
const daysBetween = (from, to) => { const out = []; for(let d=from; d<=to && out.length<400; d=addDays(d,1)) out.push(d); return out; };
const runsBetween = (from, to) => Object.entries(DB.runs).filter(([,r])=>r.date>=from && r.date<=to).sort((a,b)=>String(a[1].date+a[1].startAt).localeCompare(String(b[1].date+b[1].startAt)));
// 対象の記録と、その期間
function consultTarget(o){
  let entries = [], from, to, title;
  if(o.scope==="run"){ const r = DB.runs[o.id]; if(r){ entries = [[o.id, r]]; from = to = r.date; } title = r ? `${mdw(r.date)}の1回` : "（記録が見つかりません）"; }
  else if(o.scope==="week"){ from = o.mon; to = addDays(o.mon, 6); entries = runsBetween(from, to); title = `${md(from)}〜${md(to)}の1週間${o.mon===mondayOf(logicalToday())?"（まだ途中）":""}`; }
  else if(o.scope==="period"){ from = o.from <= o.to ? o.from : o.to; to = o.from <= o.to ? o.to : o.from; entries = runsBetween(from, to); title = `${from}〜${to}`; }
  else { entries = (o.ids||[]).map(id=>[id, DB.runs[id]]).filter(([,r])=>r).sort((a,b)=>String(a[1].date+a[1].startAt).localeCompare(String(b[1].date+b[1].startAt)));
    if(entries.length){ from = entries[0][1].date; to = entries[entries.length-1][1].date; }
    title = o.similar ? `距離 ${r1(o.similar.km)}km の ±${o.similar.pct}% に入るラン ${entries.length}回` : `選んだ記録 ${entries.length}回`; }
  return {entries, from, to, title};
}
// 体の記録（ヘルスケア）を、期間に合わせて。長い期間は毎日の行を出さず平均だけにする
function bodyConsultRange(from, to){
  if(!from) return "記録なし";
  const days = daysBetween(from, to).filter(d=>DB.body[d]);
  const avgOf = list => { const f = k => { const v = list.map(b=>b[k]).filter(x=>x!=null); return v.length ? v.reduce((a,b)=>a+b,0)/v.length : null; };
    return [f("restingHr")!=null?`安静時心拍 ${Math.round(f("restingHr"))}`:"", f("sleepMin")!=null?`睡眠 ${fmtSleep(f("sleepMin"))}`:"",
      ...RunBody.FIELDS.filter(x=>f(x.key)!=null).map(x=>`${x.label} ${RunBody.fmtVal(x.key, f(x.key))}`)].filter(Boolean).join("／"); };
  const before = daysBetween(addDays(from,-28), addDays(from,-1)).map(d=>DB.body[d]).filter(Boolean);
  const lines = days.length <= 14 ? days.map(d=>`${md(d)}（${WD[dow(d)]}） ${bodyBits(DB.body[d]).join("／")}`) : (days.length ? [`この期間の平均（${days.length}日分）：${avgOf(days.map(d=>DB.body[d]))}`] : []);
  if(!lines.length && !before.length) return "記録なし";
  return [...lines, before.length ? `その前の4週の平均：${avgOf(before)}` : ""].filter(Boolean).join("\n") || "記録なし";
}
// 1週ごとの推移（距離・平均ペース・平均心拍）
function weeklyTrend(from, to){
  let start = mondayOf(from), end = mondayOf(to);
  if(addDays(start, 7*7) > end) start = addDays(end, -7*7);   // 短い期間でも8週分は見せる
  const out = [];
  for(let m=start; m<=end; m=addDays(m,7)){ const s = weekStats(m); out.push(`${md(m)}〜：${r1(s.km)}km／${s.runs.length}回／平均ペース ${fmtPace(s.avgPace)}/km／平均心拍 ${s.avgHr?Math.round(s.avgHr):"—"}`); }
  return out.join("\n");
}
// 選んだ記録を1行ずつ並べた比較表
function compareLines(entries){
  const v = (x, f) => x==null ? "記録なし" : (f ? f(x) : x);
  return entries.map(([,r])=>`${r.date} ${v(r.distanceKm)}km／${fmtPace(r.paceSec)}/km／平均心拍 ${v(r.avgHr)}／最大心拍 ${v(r.maxHr)}／有酸素 ${v(r.trainingEffect)}${r.trainingEffectStatus?`（${r.trainingEffectStatus}）`:""}／無酸素 ${v(r.trainingEffectAnaerobic)}／VO2max ${v(r.vo2max)}／負荷 ${v(r.trainingLoad)}／回復 ${v(r.recoveryHours, x=>x+"時間")}／活力 ${v(r.vitality)}`).join("\n");
}
// 予定を書いてもらう日
function consultPlanDays(o, t){
  const today = logicalToday();
  if(o.purpose==="plan4"){ const m = addDays(mondayOf(today), 7); return daysBetween(m, addDays(m, 27)); }
  if(o.purpose==="week"){ const m = o.scope==="week" ? addDays(o.mon, 7) : addDays(mondayOf(today), 7); return daysBetween(m, addDays(m, 6)); }
  if(o.purpose==="next"){ const s = addDays(today, 1); return daysBetween(s, addDays(s, 6)); }
  return [];
}
function buildConsult(o){
  const t = consultTarget(o);
  const ask = {
    review: "この記録の振り返りをしてください。心拍ゾーンの分布やトレーニング効果も見て、この練習がどういう内容だったかと、次への示唆をください。",
    next: "この記録をもとに、次回の練習目標（種類・距離・ペースの目安・心拍の目安）を考えてください。",
    week: "この記録の振り返りと、来週の予定の見直しをしてください。",
    plan4: "この記録をもとに、これから4週間の目標と予定案を考えてください。",
    growth: "比較と推移から、成長の具合（同じペースでの心拍・同じ心拍でのペースの変化）と、今後の練習目標を考えてください。",
  }[o.purpose];
  const today = logicalToday();
  const ctxFrom = t.from || today, ctxTo = t.to || today;
  const hist = [1,2,3,4].map(i=>{ const m = addDays(mondayOf(ctxTo),-7*i); const s = weekStats(m); return `${md(m)}〜${md(addDays(m,6))}：${r1(s.km)}km／${s.runs.length}回／最長${r1(s.longest)}km／体感強度平均${s.avgRpe?r1(s.avgRpe):"—"}／疲労度最大${s.maxFatigue??"—"}`; }).join("\n");
  const planDays = consultPlanDays(o, t);
  const parts = [`あなたは市民ランナーのランニングコーチです。下のデータをもとに答えてください。${ask}`,
    `【ランナー】\n${getProfile()}`,
    `【守ってほしいルール】\n${SAFETY_RULES}`, raceContextText(ctxTo)];
  let head = `【対象】${t.title}`;
  if(o.scope==="week"){ const st = weekStats(o.mon); head += `\n合計 ${r1(st.km)}km／${st.runs.length}回／平均ペース ${fmtPace(st.avgPace)}/km／平均心拍 ${st.avgHr?Math.round(st.avgHr):"—"}\n予定 ${r1(st.planKm)}km、予定日の実施 ${st.doneDays}/${st.planRuns}回\n\n【この週の予定】\n${planList(st.days)}`; }
  else if(t.entries.length > 1){ const km = t.entries.reduce((a,[,r])=>a+(r.distanceKm||0),0); head += `\n${t.entries.length}回／合計 ${r1(km)}km`; }
  parts.push(head + "\n日付は朝5時区切り（5時より前に走った分は前日扱い）。");
  parts.push(`【対象のラン】\n${t.entries.map(([,r])=>runDetail(r)).join("\n\n") || "走っていません"}`);
  if(t.entries.length >= 2 && (o.scope==="multi" || o.purpose==="growth")) parts.push(`【比較（古い順）】\n${compareLines(t.entries)}`);
  if(o.purpose==="growth" || o.scope==="period") parts.push(`【1週ごとの推移（距離・平均ペース・平均心拍）】\n${weeklyTrend(ctxFrom, ctxTo)}`);
  parts.push(`【体の記録（ヘルスケア・体重計から。体重は1日ごとに水分や食事で上下するので、数週間の傾向で見てください）】\n${bodyConsultRange(t.from, t.to)}`);
  { const ml = mealConsultRange(ctxFrom, ctxTo); if(ml) parts.push(`【食事の記録（本人が入れた推定値。誤差が大きい）】\n${ml}`); }
  parts.push(`【直近4週の要約（${md(mondayOf(ctxTo))}の週より前）】\n${hist}`);
  if(planDays.length) parts.push(`【${planDays.length===28?"これから4週間":planDays.length===7&&o.purpose==="next"?"これから1週間":"来週"}の今の予定】\n${planList(planDays)}`);
  if(o.scope==="week" && DB.weeks[o.mon]){ const w = DB.weeks[o.mon]; parts.push(`【アプリの自動判定（参考）】\n${w.headline}／${w.proposalReason}`); }
  const fmt = {
    review: "1. 振り返り（良かった点・気になる点）\n2. 心拍ゾーンとトレーニング効果から見た、この練習の位置づけ\n3. 次への示唆",
    next: "1. 振り返りの要点（短く）\n2. 次回の練習目標（種類・距離・ペースの目安・心拍の目安）\n3. その理由",
    week: "1. 振り返り（良かった点・次に変える点）\n2. 来週の予定の見直し案と、その理由",
    plan4: "1. 4週間の目標（距離・ペース・心拍のめやす）\n2. 週ごとの方針と、その理由",
    growth: "1. 成長の具合（同じペースでの心拍・同じ心拍でのペースの変化を、数値の根拠つきで）\n2. 気温・体調など、ほかの理由で説明できる可能性\n3. 今後の練習目標",
  }[o.purpose];
  let block = "";
  if(planDays.length){
    const all = o.purpose!=="next";
    block = `\n${fmt.split("\n").length+1}. 最後に、予定を次の形式だけで書いた「予定変更」ブロック。このブロックは、そのままコピーして手帳アプリに貼り付けると予定に入ります。コードブロック（\`\`\`）の中に、1日1行で、説明・記号・太字を足さずに書いてください。${all?`${planDays[0]}〜${planDays[planDays.length-1]}の${planDays.length}日分を、変更しない日も含めてすべて書く。`:"次回の練習の日の分だけ書く。"}種類は イージー／リカバリー／ロング／閾値走／インターバル／レースペース／休み のどれか。
\`\`\`
予定変更
YYYY-MM-DD 種類 距離km ペース メモ
\`\`\`
例：
\`\`\`
予定変更
${planDays[0]} 休み
${planDays[Math.min(2, planDays.length-1)]} イージー 3km 6:50-7:20 会話できる速さで
\`\`\``;
  }
  if(o.purpose==="growth"){
    const n = fmt.split("\n").length + (block ? 2 : 1);
    const pf = t.from || addDays(today,-27), pt = t.to || today;
    block += `\n${n}. 最後に、成長の具合を次の形式だけで書いた「成長メモ」ブロック。このブロックは、そのままコピーして手帳アプリに貼り付けると、表と図で記録できます。コードブロック（\`\`\`）の中に、説明・記号・太字を足さずに書いてください。
・1行に「項目 | 前の値 → 今の値 単位 | 評価」。評価は 良くなった／変わらない／悪くなった／判断できない のどれか
・項目は、同じペースでの心拍・同じ心拍でのペース・週間距離・最長距離・最大酸素摂取量 など、データから言えるものだけ。値が分からない項目は書かない（推測で埋めない）
・「総合 | 5段階の点/5 | ひとこと」と「目標 | 次に目指すこと」（目標は1〜3行）
\`\`\`
成長メモ
期間 ${pf}〜${pt}
同じペースでの心拍 | 158 → 151 bpm | 良くなった
同じ心拍でのペース | 5:40 → 5:25 /km | 良くなった
週間距離 | 18 → 22 km | 良くなった
総合 | 4/5 | ひとこと
目標 | 次に目指すこと
\`\`\`
（上の数値は書き方の例です。実際のデータから書いてください）`;
  }
  parts.push(`【回答の形式】\n${fmt}${block}`);
  return {text: parts.join("\n\n"), planDays, count: t.entries.length};
}
// 互換：週の相談文（以前の関数名）
const buildConsultText = mon => buildConsult({scope:"week", mon, purpose:"week"}).text;

const CHATGPT_MAX = 20000; // これより長い文章は URL に入れず、コピーだけにする
function copyText(text){
  if(navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(()=>true).catch(()=>false);
  return Promise.resolve(false);
}
/* 相談の画面。o：{scope, purpose, id, mon, from, to, ids, similar} */
function openConsult(o0){
  const o = {...o0};
  const today = logicalToday();
  const recent = Object.entries(DB.runs).sort((a,b)=>String(b[1].date+b[1].startAt).localeCompare(String(a[1].date+a[1].startAt)));
  if(!o.id && recent.length) o.id = recent[0][0];
  if(!o.mon) o.mon = mondayOf(today);
  if(!o.from){ o.to = today; o.from = addDays(today, -27); }
  const weeks = [...Array(12)].map((_,i)=>addDays(mondayOf(today), -7*i));
  const body = o.kind==="body";
  if(body && !BODY_PURPOSES.some(([k])=>k===o.purpose)) o.purpose = "review";
  const gem = !!(window.RunGemini && RunGemini.status().configured);
  const draw = () => {
    const c = body ? buildBodyConsult(o) : buildConsult(o);
    const long = encodeURIComponent(c.text).length > CHATGPT_MAX;
    openSheet(`<div class="row between"><h3>AIに相談する</h3><button class="btn ghost sm" data-close-sheet="1">閉じる</button></div>
      <div class="card">
        ${body ? `<div class="small"><b>体の記録</b>について相談します</div>` : `<div class="field"><label for="cScope">何について相談するか</label><select id="cScope">${SCOPES.filter(([k])=>k!=="multi" || (o.ids||[]).length).map(([k,l])=>`<option value="${k}"${k===o.scope?" selected":""}>${l}</option>`).join("")}</select></div>`}
        ${o.scope==="run" ? `<div class="field"><label for="cRun">記録</label><select id="cRun">${recent.slice(0,60).map(([id,r])=>`<option value="${esc(id)}"${id===o.id?" selected":""}>${r.date} ${r.distanceKm!=null?r1(r.distanceKm)+"km":""} ${fmtPace(r.paceSec)}</option>`).join("")}</select></div>` : ""}
        ${o.scope==="week" ? `<div class="field"><label for="cWeek">週</label><select id="cWeek">${(weeks.includes(o.mon)?weeks:[o.mon,...weeks]).map(m=>`<option value="${m}"${m===o.mon?" selected":""}>${md(m)}〜${md(addDays(m,6))}${m===mondayOf(today)?"（今週）":""}</option>`).join("")}</select></div>` : ""}
        ${o.scope==="period" ? `<div class="btns seg flexwrap">${[[7,"1週間"],[28,"4週間"],[90,"3か月"]].map(([d,l])=>`<button class="btn ghost sm" data-cq="${d}">直近${l}</button>`).join("")}</div><div class="grid2"><div class="field"><label for="cFrom">開始日</label><input type="date" id="cFrom" value="${o.from}"></div><div class="field"><label for="cTo">終了日</label><input type="date" id="cTo" value="${o.to}"></div></div>` : ""}
        <div class="field"><label for="cPurpose">聞きたいこと</label><select id="cPurpose">${(body?BODY_PURPOSES:PURPOSES).map(([k,l])=>`<option value="${k}"${k===o.purpose?" selected":""}>${l}</option>`).join("")}</select></div>
        <div class="small muted">${body?`体の記録 ${c.count}日分`:`記録 ${c.count}回分`}が入ります。${c.count?"":"この範囲に記録がありません。"}</div>
      </div>
      ${gem ? `<button class="btn primary" id="cAsk">このサイトでGeminiに聞く</button><div class="small muted">アプリを移らずに、ここで回答を読めます（モデル：${esc(RunGemini.status().model)}）。</div>` : `<div class="small muted">設定で Gemini の API キーを入れると、アプリを移らずにこのサイトの中で聞けます。</div>`}
      <div class="btns"><button class="btn ${gem?"ghost":"primary"}" id="cGpt">ChatGPTで開く</button><button class="btn ${gem?"ghost":"primary"}" id="cGem">Geminiで開く</button></div>
      <div class="btns"><button class="btn ghost" id="cCopy">コピー</button>${navigator.share?`<button class="btn ghost" id="cShare">共有</button>`:""}${body?"":`<button class="btn ghost" id="cPaste">AIの回答を貼り付ける</button>`}</div>
      ${body?"":`<div class="small muted">AIの回答が来たら、回答をコピーして「AIの回答を貼り付ける」へ。予定の案は直してからカレンダーに入れられ、成長メモは表と図で残せます。</div>`}
      <div class="small muted">ChatGPTは文章が入った状態で開きます${long?"（今回は文章が長いので、コピーだけします。開いた画面に貼り付けてください）":""}。Geminiは文章をコピーしてから開くので、入力欄に貼り付けて送ってください。どちらも、開けなかったときはコピー済みの文章を貼り付けて使えます。</div>
      <div class="field"><label for="askTxt">相談用の文章</label><textarea id="askTxt" rows="10" readonly>${esc(c.text)}</textarea></div>`, ()=>{
      const re = (k, v) => { o[k] = v; draw(); };
      if($("cScope")) $("cScope").onchange = e=>re("scope", e.target.value);
      document.querySelectorAll("[data-cq]").forEach(b=>b.onclick = ()=>{ o.to = logicalToday(); o.from = addDays(o.to, -(+b.dataset.cq-1)); draw(); });
      $("cPurpose").onchange = e=>re("purpose", e.target.value);
      if($("cRun")) $("cRun").onchange = e=>re("id", e.target.value);
      if($("cWeek")) $("cWeek").onchange = e=>re("mon", e.target.value);
      if($("cFrom")) $("cFrom").onchange = e=>{ if(e.target.value) re("from", e.target.value); };
      if($("cTo")) $("cTo").onchange = e=>{ if(e.target.value) re("to", e.target.value); };
      const selectAll = () => { const t = $("askTxt"); t.focus(); t.select(); };
      if($("cAsk")) $("cAsk").onclick = ()=>openGeminiChat(c.text, {planDays: c.planDays, mon: o.scope==="week" ? o.mon : null, body, back: ()=>draw()});
      // 開く処理は押した直後に同じ流れで行う（iPhoneで新しいタブが止められないように）。コピーは待たない
      $("cGpt").onclick = ()=>{
        copyText(c.text).then(ok=>{ if(!ok) selectAll(); });
        if(long){ toast("文章が長いのでコピーしました。ChatGPTに貼り付けてください"); window.open("https://chatgpt.com/", "_blank"); }
        else { window.open("https://chatgpt.com/?q=" + encodeURIComponent(c.text), "_blank"); toast("ChatGPTを開きました（文章はコピーもしてあります）"); }
      };
      $("cGem").onclick = ()=>{
        copyText(c.text).then(ok=>{ if(!ok){ selectAll(); toast("文章を選択しました。コピーしてからGeminiに貼り付けてください"); } });
        window.open("https://gemini.google.com/app", "_blank");
        toast("コピーしました。Geminiの入力欄に貼り付けてください");
      };
      $("cCopy").onclick = ()=>copyText(c.text).then(ok=>{ if(ok) toast("コピーしました"); else { selectAll(); toast("文章を選択しました。コピーしてください"); } });
      const sh = $("cShare"); if(sh) sh.onclick = ()=>navigator.share({text:c.text}).catch(()=>{});
      const pa = $("cPaste"); if(pa) pa.onclick = ()=>openPasteDays(c.planDays, o.scope==="week" ? o.mon : null);
    });
  };
  draw();
}
const openAsk = mon => openConsult({scope:"week", mon, purpose:"week"});
/* Gemini とのやりとり（このサイトの中）。最初の質問は相談文。続けて質問するときは、それまでのやりとりも送る。
   やりとりは保存しない（予定・成長メモは「取り込む」で手帳に入れる） */
function openGeminiChat(firstText, ctx){
  const hist = [{role:"user", text:firstText}];
  let busy = false, err = "", sheetId = "gem" + Date.now();
  const draw = () => {
    const turns = hist.map((h,i)=> i===0
      ? `<details class="small"><summary>送った相談文</summary><pre class="small" style="white-space:pre-wrap">${esc(h.text)}</pre></details>`
      : h.role==="user" ? `<div class="ai-q">${esc(h.text)}</div>` : `<div class="card ai-a">${RunGemini.answerHtml(h.text)}${h.cut?`<div class="small muted">（回答が長いため途中で切れています。「続きを書いて」と聞くと続きが読めます）</div>`:""}</div>`).join("");
    const last = [...hist].reverse().find(h=>h.role==="model");
    openSheet(`<div class="row between" id="${sheetId}"><h3>Geminiの回答</h3><button class="btn ghost sm" data-close-sheet="1">閉じる</button></div>
      ${turns}
      ${busy?`<div class="banner"><span class="spin"></span><span>Gemini が考えています…（10〜30秒ほど）</span></div>`:""}
      ${err?`${gemErrHtml(err)}<button class="btn ghost" id="gRetry">もう一度送る</button>`:""}
      ${last && !busy ? `<div class="btns">${ctx.body?"":`<button class="btn primary" id="gImport">予定・成長メモに取り込む</button>`}<button class="btn ghost" id="gCopy">回答をコピー</button></div>
        ${ctx.body?"":`<div class="small muted">回答に「予定変更」や「成長メモ」があれば、取り込む画面で直してからカレンダーや記録に入れられます。</div>`}` : ""}
      ${!busy ? `<div class="field"><label for="gFollow">続けて質問する</label><textarea id="gFollow" rows="2" placeholder="例：来週は火曜が走れません。予定を組み直して"></textarea></div>
        <button class="btn ghost" id="gSend">送る</button>` : ""}
      <button class="btn ghost sm" id="gBack">相談の画面に戻る</button>
      <div class="small muted">回答は Gemini の考えで、まちがうこともあります。痛みや体調の不安があるときは、回答より休むことと受診を優先してください。</div>`, ()=>{
      $("gBack").onclick = ()=>ctx.back();
      if($("gRetry")) $("gRetry").onclick = ()=>send();
      if($("gCopy")) $("gCopy").onclick = ()=>copyText(last.text).then(ok=>toast(ok ? "回答をコピーしました" : "コピーできませんでした"));
      // 取り込むのは、予定変更・成長メモがある回答のうちいちばん新しいもの（続けて質問して予定を直してもらったときは、直した後の案）
      if($("gImport")) $("gImport").onclick = ()=>{ const src = [...hist].reverse().find(h=>h.role==="model" && (parsePlanBlock(h.text).length || RunAI.parseGrowthBlock(h.text))) || last; openPasteDays(ctx.planDays||[], ctx.mon, src.text, "Gemini"); };
      if($("gSend")) $("gSend").onclick = ()=>{ const t = $("gFollow").value.trim(); if(!t){ toast("質問を入れてください"); return; } hist.push({role:"user", text:t}); send(); };
      const el = document.querySelector(".ai-a:last-of-type"); if(el && !busy) el.scrollIntoView({block:"start"});
    });
  };
  async function send(){
    busy = true; err = ""; draw();
    try{ const r = await RunGemini.ask(hist); hist.push({role:"model", text:r.text, cut:r.cut}); if(r.switchedTo) toast(`モデルを ${r.switchedTo} に切り替えました`); }
    catch(e){ err = e || new Error("うまくいきませんでした。"); }
    busy = false;
    if(document.getElementById(sheetId)) draw(); // 閉じたあとに回答が来たときは、画面を出し直さない
  }
  send();
}

const TYPE_BY_LABEL = {"イージー":"easy","ジョグ":"easy","リカバリー":"recovery","ロング":"long","ロング走":"long","閾値":"threshold","閾値走":"threshold","テンポ走":"threshold","ペース走":"threshold","インターバル":"interval","レースペース":"race","レースペース走":"race","休み":"rest","休養":"rest","完全休養":"rest"};
function parsePlanBlock(text){
  const out = [];
  const t = RunOcr.normalizeOcr(text).replace(/[ 　\t]+/g," ");
  t.split(/\n/).forEach(line=>{
    const m = line.match(/(20\d\d)[-\/.](\d{1,2})[-\/.](\d{1,2})\s*(?:\([^)]*\)|（[^）]*）)?\s*(\S+)(.*)$/);
    if(!m) return;
    const date = `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
    const type = TYPE_BY_LABEL[m[4].replace(/[：:]/g,"")];
    if(!type) return;
    let rest = m[5].trim();
    const km = rest.match(/(\d+(?:\.\d+)?)\s*km/i); if(km) rest = rest.replace(km[0],"").trim();
    const min = rest.match(/(\d+)\s*分/); if(min) rest = rest.replace(min[0],"").trim();
    const pace = rest.match(/\d{1,2}[:'’]\d{2}(?:\s*[-〜~]\s*\d{1,2}[:'’]\d{2})?(?:\s*\/\s*km)?/); if(pace) rest = rest.replace(pace[0],"").trim();
    out.push({date, type, distanceKm: km?+km[1]:null, durationMin: min?+min[1]:null, pace: pace?pace[0].replace(/\s*\/\s*km/i,"").replace(/[’']/g,":").replace(/[〜~]/,"-").replace(/\s+/g,""):"", note: rest.replace(/^[-・:：\s]+/,"").slice(0,40)});
  });
  return out;
}

function openPaste(mon){ openPasteDays([...Array(7)].map((_,i)=>addDays(mon,7+i)), mon); }
/* AIの回答を貼り付けて取り込む。
   ・「予定変更」の行 → 予定の案として表に出し、日付・種類・距離・ペース・メモを自分で直してから予定に入れる
   ・「成長メモ」ブロック → 表と図で見せ、保存すると記録タブの「AIの成長メモ」に残る
   days：相談した範囲の日付（範囲外の日付があれば知らせる）、mon：週の相談のときその週 */
const TYPE_KEYS = ["easy","recovery","long","threshold","interval","race","rest"];
function openPasteDays(days, mon, text, ai){
  const range = new Set(days||[]);
  openSheet(`<div class="row between"><h3>AIの回答を取り込む</h3><button class="btn ghost sm" data-close-sheet="1">閉じる</button></div>
    <div class="small muted">AIの回答をまるごと貼り付けてください。「予定変更」の行は予定の案に、「成長メモ」は表と図にします。予定はカレンダーに入れる前に、ここで直せます。</div>
    <div class="field"><label for="pasteTxt">回答</label><textarea id="pasteTxt" rows="7" placeholder="予定変更&#10;${days&&days[0]||logicalToday()} イージー 5km 6:30-6:50 会話できる速さで"></textarea></div>
    <div class="btns"><button class="btn ghost" id="pasteClip">コピーした回答を貼り付ける</button><button class="btn primary" id="pasteRead">読み取る</button></div>
    <div id="pastePrev"></div>`, ()=>{
    const clip = $("pasteClip");
    if(!(navigator.clipboard && navigator.clipboard.readText)) clip.hidden = true;
    clip.onclick = async()=>{ try{ $("pasteTxt").value = await navigator.clipboard.readText(); read(); }catch(e){ toast("貼り付けできませんでした。入力欄を長押しして貼り付けてください"); } };
    $("pasteRead").onclick = ()=>read();
    if(text){ $("pasteTxt").value = text; setTimeout(read, 0); }
    function read(){
      const text = $("pasteTxt").value;
      const items = parsePlanBlock(text), growth = RunAI.parseGrowthBlock(text);
      const area = $("pastePrev");
      if(!items.length && !growth){ area.innerHTML = `<div class="note">「予定変更」の行も「成長メモ」も見つかりませんでした。「2026-11-04 イージー 3km 6:50-7:20」のような行か、「成長メモ」で始まるまとまりが入っているか確認してください。</div>`; return; }
      let html = "";
      if(items.length){
        const outside = range.size ? items.filter(p=>!range.has(p.date)).length : 0;
        html += `<div class="sec-h"><h2>予定の案</h2><span class="sub">${items.length}日分・直してから入れられます</span></div>
          <div class="card" id="planEdit">${items.map((p,i)=>planRowHtml(p,i)).join("")}
          <button class="btn ghost sm" id="planAdd">行を足す</button></div>
          ${outside?`<div class="note small">相談した範囲（${md(days[0])}〜${md(days[days.length-1])}）以外の日付が${outside}件あります。</div>`:""}
          <button class="btn primary" id="pasteApply">この内容で予定に入れる</button>`;
      }
      if(growth){
        html += `<div class="sec-h" style="margin-top:8px"><h2>成長メモ</h2></div><div class="card">${RunAI.growthCardHtml(growth)}
          <div class="field"><label for="gAi">使ったAI</label><select id="gAi">${["ChatGPT","Gemini","その他"].map(a=>`<option${a===ai?" selected":""}>${a}</option>`).join("")}</select></div>
          <button class="btn primary" id="gSave">成長メモとして保存</button></div>`;
      }
      area.innerHTML = html;
      if(items.length){
        let n = items.length;
        $("planAdd").onclick = ()=>{ const last = [...document.querySelectorAll("#planEdit .planrow input[type=date]")].map(x=>x.value).sort().pop() || logicalToday(); $("planAdd").insertAdjacentHTML("beforebegin", planRowHtml({date:addDays(last,1), type:"easy", distanceKm:null, pace:"", note:""}, n++)); };
        $("planEdit").addEventListener("click", e=>{ const d = e.target.closest("[data-row-del]"); if(d) d.closest(".planrow").remove(); });
        $("planEdit").addEventListener("change", e=>{ if(e.target.matches("input[type=date]")){ const row = e.target.closest(".planrow"); row.querySelector(".cur").innerHTML = curPlanTxt(e.target.value); } });
        $("pasteApply").onclick = ()=>{
          const rows = [...document.querySelectorAll("#planEdit .planrow")].map(row=>({
            date: row.querySelector("input[type=date]").value, type: row.querySelector("select").value,
            distanceKm: num(row.querySelector(".pkm").value), pace: row.querySelector(".ppace").value.trim().replace(/[’']/g,":").replace(/[〜~]/,"-"), note: row.querySelector(".pnote").value.trim().slice(0,40)
          })).filter(r=>/^\d{4}-\d\d-\d\d$/.test(r.date));
          if(!rows.length){ toast("入れる予定がありません"); return; }
          rows.forEach(p=>{ if(p.type==="rest") delete DB.plans[p.date]; else DB.plans[p.date] = {date:p.date,type:p.type,distanceKm:p.distanceKm,durationMin:null,pace:p.pace,note:p.note,source:"ai",updatedAt:jstNowText()}; });
          if(mon && DB.weeks[mon]) DB.weeks[mon].proposalStatus = "dismissed";
          persist(); closeSheet(); S.tab="cal"; const first = rows.map(r=>r.date).sort()[0]; const f = fromKey(first); S.view={y:f.getUTCFullYear(),m:f.getUTCMonth()}; S.sel=first; render(); toast(`予定に入れました（${rows.length}日分）`);
        };
      }
      if(growth) $("gSave").onclick = ()=>{
        let id = jstNowText().replace(" ","T"); // 同じ分に2つ保存しても上書きしないよう、重なったら番号を足す
        for(let n=2; DB.insights[id]; n++) id = `${jstNowText().replace(" ","T")}-${n}`;
        DB.insights[id] = {...growth, savedAt: jstNowText(), ai: $("gAi").value};
        persist(); closeSheet(); S.tab = "log"; render(); toast("成長メモを保存しました");
        const el = $("insightSec"); if(el) el.scrollIntoView({block:"start"});
      };
    }
  });
}
const curPlanTxt = d => { const cur = DB.plans[d]; return `今：${cur?(TYPES[cur.type]||TYPES.easy).label+(cur.distanceKm?" "+cur.distanceKm+"km":""):"予定なし"}`; };
function planRowHtml(p, i){
  return `<div class="planrow">
    <div class="row between" style="gap:8px"><input type="date" value="${esc(p.date)}" aria-label="日付"><span class="small muted cur">${curPlanTxt(p.date)}</span><button class="btn ghost sm" data-row-del="${i}" aria-label="この行を消す">消す</button></div>
    <div class="planrow-g">
      <select aria-label="種類">${TYPE_KEYS.map(k=>`<option value="${k}"${k===p.type?" selected":""}>${TYPES[k].label}</option>`).join("")}</select>
      <input class="pkm" inputmode="decimal" placeholder="km" value="${p.distanceKm??""}" aria-label="距離km">
      <input class="ppace" placeholder="ペース 6:30-6:50" value="${esc(p.pace||"")}" aria-label="ペース">
    </div>
    <input class="pnote" placeholder="メモ" value="${esc(p.note||"")}" aria-label="メモ">
  </div>`;
}

/* ---------- backup ---------- */
function exportData(){
  const blob = new Blob([JSON.stringify(DB,null,1)], {type:"application/json"});
  const name = `runbook-${logicalToday()}.json`;
  const file = new File([blob], name, {type:"application/json"});
  if(navigator.canShare && navigator.canShare({files:[file]})){ navigator.share({files:[file], title:name}).catch(()=>{}); return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
const standalone = (window.navigator.standalone === true) || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
function mergeData(d){
  if(!d || typeof d.runs!=="object" || typeof d.plans!=="object") throw 0;
  const before = Object.keys(DB.runs).length;
  Object.assign(DB.runs, d.runs);
  for(const [k,v] of Object.entries(d.plans)){ const cur = DB.plans[k]; if(!cur || String(v.updatedAt||"") >= String(cur.updatedAt||"")) DB.plans[k] = v; }
  for(const [k,v] of Object.entries(d.weeks||{})){ if(!DB.weeks[k]) DB.weeks[k] = v; }
  for(const [k,v] of Object.entries(d.body||{})) DB.body[k] = {...(DB.body[k]||{}), ...v};
  for(const [k,v] of Object.entries(d.insights||{})) if(!DB.insights[k]) DB.insights[k] = v;
  for(const [k,v] of Object.entries(d.shoes||{})) if(!DB.shoes[k]) DB.shoes[k] = v;
  for(const [k,v] of Object.entries(d.meals||{})) if(!DB.meals[k]) DB.meals[k] = v;
  if(d.profile && !DB.profile) DB.profile = d.profile;
  persist(); render();
  return Object.keys(DB.runs).length - before;
}
function importData(file){
  const fr = new FileReader();
  fr.onload = ()=>{ try{ const d = JSON.parse(fr.result); if(!d || typeof d.runs!=="object" || typeof d.plans!=="object") throw 0;
    DB = {runs:d.runs, plans:d.plans, weeks:d.weeks||{}, body:d.body||{}, insights:d.insights||{}, shoes:d.shoes||{}, meals:d.meals||{}, deleted:d.deleted||{}, profile:d.profile||null, profileMtime:d.profileMtime??null, healthImportedAt:d.healthImportedAt||null, createdAt:d.createdAt||jstNowText()};
    // 同期中は「読み込んだファイルにない記録」を削除扱いにしない（ほかの端末の記録を消さないため）。読み込んだ内容は送る
    if(window.RunSync) RunSync.adopt(DB);
    persist(true); render(); toast("データを読み込みました"); }
    catch(e){ toast("このファイルは読み込めません"); } };
  fr.readAsText(file);
}

/* ---------- iPhoneのヘルスケアから取り込む ---------- */
const startMsOf = startAt => { const m = String(startAt||"").match(/(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/); return m ? Date.UTC(+m[1],m[2]-1,+m[3],+m[4],+m[5]) - 9*3600e3 : null; };
const FILL = ["startAt","distanceKm","durationSec","paceSec","avgHr","maxHr","calories","cadence"];
function planHealth(res){
  const out = {add:[], fill:[], same:0, body:0};
  const used = new Set();
  for(const h of res.runs){
    const date = logicalDateOf(h.startAt);
    let id = Object.keys(DB.runs).find(i=>DB.runs[i].healthId===h.healthId);
    if(!id){
      id = runsOn(date).map(([i])=>i).find(i=>{
        if(used.has(i) || DB.runs[i].healthId) return false;
        const r = DB.runs[i], t = startMsOf(r.startAt);
        if(t!=null) return Math.abs(t - h.startMs) <= 20*60e3;
        return !r.distanceKm || !h.distanceKm || Math.abs(r.distanceKm - h.distanceKm) <= Math.max(0.3, h.distanceKm*0.15);
      });
    }
    if(id){
      used.add(id);
      const r = DB.runs[id];
      const fields = FILL.filter(f=>(r[f]==null || r[f]==="") && h[f]!=null);
      if(fields.length || !r.healthId) out.fill.push({id, h, fields}); else out.same++;
    } else out.add.push({date, h});
  }
  for(const [k,v] of Object.entries(res.body)){
    const cur = DB.body[k] || {};
    if(Object.entries(v).some(([f,x])=>x!=null && cur[f]!==x)) out.body++;
  }
  return out;
}
function applyHealth(res, plan){
  plan.fill.forEach(({id,h,fields})=>{ const r = {...DB.runs[id], healthId:h.healthId}; fields.forEach(f=>r[f]=h[f]); DB.runs[id] = r; });
  plan.add.forEach(({date,h})=>{
    DB.runs[`${date.replace(/-/g,"")}-${h.healthId}`] = {
      date, startAt:h.startAt, distanceKm:h.distanceKm, durationSec:h.durationSec, paceSec:h.paceSec,
      avgHr:h.avgHr, maxHr:h.maxHr, cadence:h.cadence, strideCm:null, calories:h.calories, splits:[], hrZones:null,
      type:null, rpe:null, fatigue:null, pain:false, memo:h.indoor?"屋内（トレッドミル）":"", healthId:h.healthId, source:"health", createdAt:jstNowText()
    };
  });
  for(const [k,v] of Object.entries(res.body)){ const c = {}; for(const f in v) if(v[f]!=null) c[f] = v[f]; DB.body[k] = {...(DB.body[k]||{}), ...c}; }
  DB.healthImportedAt = jstNowText();
  persist();
}
async function healthImport(file, days){
  const since = days ? addDays(logicalToday(), -days) : null;
  openSheet(`<h3>ヘルスケアから取り込む</h3>
    <div class="banner"><span class="spin"></span><span id="hkTxt">ファイルを読んでいます…</span></div>
    <div class="bar" aria-hidden="true"><i id="hkBar" style="width:0%"></i></div>
    <div class="small muted">${(file.size/1048576).toFixed(0)}MBのファイルです。大きいと1〜2分かかります。画面を閉じずに待ってください。</div>`);
  let res;
  try{
    res = await HealthImport.readHealthExport(file, {since}, p=>{ const b = $("hkBar"), t = $("hkTxt"); if(b) b.style.width = `${Math.round(p*100)}%`; if(t) t.textContent = `読んでいます ${Math.round(p*100)}%`; });
  }catch(e){
    const msg = e && e.message==="nothealth" ? "ヘルスケアの書き出しファイルではないようです。「書き出したデータ.zip」か、その中の「書き出したデータ.xml」を選んでください。"
      : e && e.message==="load" ? "読み込みに必要な部品を取得できませんでした（初回は通信が必要です）。電波のよいところでもう一度試してください。"
      : e && e.message==="noxml" ? "zipの中にヘルスケアのデータが見つかりませんでした。"
      : "ファイルを読めませんでした。ファイルアプリでzipをタップして解凍し、中の「書き出したデータ.xml」を選ぶと読めることがあります。";
    openSheet(`<h3>ヘルスケアから取り込む</h3><div class="note bad">${msg}</div><button class="btn ghost" onclick="closeSheet()">閉じる</button>`);
    return;
  }
  const plan = planHealth(res);
  const row = (date,h,extra) => `<div class="prop"><b class="num">${mdw(date)}</b><div><div class="num">${h.distanceKm!=null?r1(h.distanceKm)+"km":"—"} ・ ${fmtDur(h.durationSec)} ・ ${fmtPace(h.paceSec)}/km${h.avgHr?` ・ ${h.avgHr}bpm`:""}</div><div class="small muted">${esc(h.startAt.slice(11))} スタート${extra?" ・ "+extra:""}</div></div></div>`;
  const FN = {startAt:"開始時刻",distanceKm:"距離",durationSec:"時間",paceSec:"ペース",avgHr:"平均心拍",maxHr:"最大心拍",calories:"kcal",cadence:"ケイデンス"};
  const nothing = !plan.add.length && !plan.fill.length && !plan.body;
  openSheet(`<h3>取り込む内容の確認</h3>
    <div class="small muted">${since?`${md(since)}以降`:"すべての期間"}のデータを読みました。</div>
    ${nothing?`<div class="note ok">新しく取り込むデータはありませんでした。${plan.same?`ラン${plan.same}件は取り込み済みです。`:""}${!res.runs.length?"この期間にランニングのワークアウトはありませんでした。":""}</div>`:""}
    ${plan.add.length?`<div><div class="flabel">新しく追加するラン（${plan.add.length}件）</div>${plan.add.slice(-5).reverse().map(({date,h})=>row(date,h,h.indoor?"屋内":"")).join("")}${plan.add.length>5?`<div class="small muted">ほか${plan.add.length-5}件（${mdw(plan.add[0].date)}〜）</div>`:""}</div>`:""}
    ${plan.fill.length?`<div><div class="flabel">今の記録の空欄を埋めるラン（${plan.fill.length}件）</div><div class="small muted">入力済みの値は変えません。</div>${plan.fill.map(({id,h,fields})=>row(DB.runs[id].date,h,fields.length?fields.map(f=>FN[f]).join("・")+"を追加":"ヘルスケアの記録と対応づけ")).join("")}</div>`:""}
    ${plan.body?`<div class="note ok small">体重・安静時心拍・睡眠：${plan.body}日分を更新します。</div>`:""}
    ${plan.add.length?`<div class="small muted">追加したランの体感強度と疲労度は、記録をタップして入れてください。</div>`:""}
    <div class="btns">${nothing?"":`<button class="btn primary" id="hkApply">取り込む</button>`}<button class="btn ghost" id="hkCancel">${nothing?"閉じる":"やめる"}</button></div>`, ()=>{
    $("hkCancel").onclick = closeSheet;
    const ap = $("hkApply");
    if(ap) ap.onclick = ()=>{
      applyHealth(res, plan); closeSheet(); render();
      toast(storageOK ? `取り込みました（ラン追加${plan.add.length}・更新${plan.fill.length}・体の記録${plan.body}日）` : "この端末に保存できませんでした");
    };
  });
}

/* ---------- events ---------- */
let swiped = 0; // スワイプ直後の「押した」扱いを無視する（日付が選ばれてしまわないように）
document.addEventListener("click", e=>{
  if(Date.now() - swiped < 400 && e.target.closest && e.target.closest(".cal")){ e.preventDefault(); return; }
  if(e.target.id==="exportBtn"){ exportData(); return; }
  if(e.target.id==="syncSave"){
    const err = RunSync.configure($("syncRepo").value, $("syncToken").value);
    if(err){ toast(err); return; }
    $("syncToken").value = ""; toast("同期しています…");
    RunSync.syncNow().then(r=>{ render(); toast(r.ok ? "同期しました" : RunSync.status().error.msg); });
    return;
  }
  if(e.target.id==="gemSave"){
    const err = RunGemini.configure($("gemKey").value, $("gemModel").value);
    if(err){ $("gemMsg").innerHTML = `<div class="note bad small">${esc(err)}</div>`; return; }
    render(); toast("Gemini の設定を保存しました");
    // 使えるモデルを確かめ、選んだモデルが無ければ、いちばん使いやすいもの（flash）に替える
    RunGemini.listModels().then(ms=>{ if(!ms.length) return; S.gemModels = ms; if(!ms.includes(RunGemini.status().model)){ RunGemini.configure(null, ms[0]); toast(`モデルを ${ms[0]} にしました`); } if(S.tab==="set") render(); })
      .catch(err=>{ const m = $("gemMsg"); if(m) m.innerHTML = gemErrHtml(err); });
    return;
  }
  if(e.target.id==="gemModels"){
    $("gemMsg").innerHTML = `<div class="small muted">読み込んでいます…</div>`;
    RunGemini.listModels().then(ms=>{ if(!ms.length) throw new Error("使えるモデルが見つかりませんでした。"); S.gemModels = ms; render(); const el = $("gemSection"); if(el) el.scrollIntoView({block:"start"}); toast(`${ms.length}個のモデルを読み込みました。選んで「保存」を押してください`); })
      .catch(err=>{ const m = $("gemMsg"); if(m) m.innerHTML = gemErrHtml(err); });
    return;
  }
  if(e.target.id==="gemTest"){
    $("gemMsg").innerHTML = `<div class="small muted">聞いています…</div>`;
    RunGemini.ask([{role:"user", text:"接続の確認です。「つながりました」とだけ日本語で返してください。"}])
      .then(r=>{ if(r.switchedTo){ render(); toast(`モデルを ${r.switchedTo} に切り替えました`); } const m = $("gemMsg"); if(m) m.innerHTML = `<div class="note ok small">Gemini の回答：${esc(r.text.trim().slice(0,60))}${r.switchedTo?`<br>（使えるモデル ${esc(r.switchedTo)} に切り替えました）`:""}</div>`; })
      .catch(err=>{ const m = $("gemMsg"); if(m) m.innerHTML = gemErrHtml(err); });
    return;
  }
  if(e.target.id==="gemOff"){ RunGemini.clear(); S.gemModels = null; render(); toast("この端末から API キーを消しました"); return; }
  if(e.target.id==="syncNowBtn"){
    toast("同期しています…");
    RunSync.syncNow({manual:true}).then(r=>{ render(); toast(r.ok ? "同期しました" : RunSync.status().error.msg); });
    return;
  }
  if(e.target.id==="syncOff"){
    openSheet(`<h3>この端末で同期をやめますか？</h3>
      <div class="small">この端末からトークンを消し、GitHub との同期を止めます。この端末の記録と、GitHub に保存済みのデータはどちらも消えません。もう一度使うときは、トークンを入れ直してください。</div>
      <div class="btns"><button class="btn danger" id="syncOffYes">同期をやめる</button><button class="btn ghost" id="syncOffNo">戻る</button></div>`, ()=>{
      $("syncOffNo").onclick = closeSheet;
      $("syncOffYes").onclick = ()=>{ RunSync.disconnect(); closeSheet(); render(); toast("この端末での同期をやめました"); };
    });
    return;
  }
  if(e.target.id==="syncBar"){ S.tab = "set"; render(); const el = $("syncSection"); if(el) el.scrollIntoView({block:"start"}); return; }
  if(e.target.id==="moveCopy"){ const t = JSON.stringify(DB); navigator.clipboard.writeText(t).then(()=>toast("コピーしました。移す先で貼り付けてください")).catch(()=>{ const a=$("moveTxt"); a.value=t; a.focus(); a.select(); toast("文字を選択しました。コピーしてください"); }); return; }
  if(e.target.id==="moveIn"){ try{ const n = mergeData(JSON.parse($("moveTxt").value.trim())); toast(`取り込みました（記録 +${n}件）`); }catch(err){ toast("貼り付けた内容を読み取れませんでした"); } return; }
  { const mb = e.target.closest("[data-meal],[data-new-meal],[data-old-mweeks]");
    if(mb){
      if(mb.dataset.meal){ const m = DB.meals[mb.dataset.meal]; if(m) openMeal(m.date, mb.dataset.meal); }
      else if(mb.dataset.newMeal) openMeal(mb.dataset.newMeal);
      else { S.oldMealWeeks = !S.oldMealWeeks; render(); }
      return;
    } }
  if(e.target.id==="raceSave"){
    const date = $("raceDate").value, sec = RunRace.parseTime($("raceTime").value);
    if(!RunRace.validDate(date)){ toast("レースの日を入れてください"); return; }
    if(sec==null){ toast("目標タイムを「1:40:00」のように入れてください"); return; }
    DB.profile = RunRace.setGoalLine(getProfile(), {date, distLabel:$("raceDist").value, goalSec:sec, name:$("raceName").value.trim()});
    persist(); render(); toast("目標レースを保存しました"); return;
  }
  if(e.target.id==="raceClear"){ DB.profile = RunRace.setGoalLine(getProfile(), null) || null; persist(); render(); toast("目標レースを消しました"); return; }
  if(e.target.id==="shoeAdd"){
    const name = $("shoeName").value.trim(); if(!name){ toast("シューズの名前を入れてください"); return; }
    const id = `${logicalToday().replace(/-/g,"")}-${Date.now().toString(36)}`;
    DB.shoes[id] = {name, startKm: num($("shoeStart").value) || 0, retired:false, addedAt: logicalToday()};
    persist(); render(); toast("シューズを追加しました"); return;
  }
  { const b = e.target.closest("[data-shoe-retire],[data-shoe-del]");
    if(b){
      if(b.dataset.shoeRetire){ const sh = DB.shoes[b.dataset.shoeRetire]; if(sh){ sh.retired = !sh.retired; persist(); render(); } return; }
      const id = b.dataset.shoeDel;
      if(b.dataset.armed){ delete DB.shoes[id]; persist(); render(); toast("シューズを消しました（記録は残ります）"); }
      else { b.dataset.armed = "1"; b.textContent = "もう一度押すと消えます"; }
      return;
    } }
  if(e.target.id==="profSave"){ DB.profile = $("profTxt").value.trim() || null; persist(); toast("プロフィールを保存しました"); return; }
  const t = e.target.closest("[data-fold],[data-old-weeks],[data-day],[data-edit-plan],[data-new-run],[data-run],[data-gen],[data-apply],[data-dismiss],[data-plan4],[data-goto-weeks],[data-ask],[data-paste],[data-cmp-toggle],[data-cmp-go],[data-similar],[data-close-sheet],[data-consult],[data-consult-run],[data-answer-paste],[data-insight-del],[data-body-day],[data-goto-bodyimport],[data-period],[data-consult-period],[data-consult-bweek],[data-old-bweeks],[data-page],[data-changes],.tab");
  if(!t) return;
  if(t.dataset.bodyDay){ openBody(t.dataset.bodyDay); return; }
  if(t.dataset.changes){ openChanges(); return; }
  if(t.dataset.page){ S.page = t.dataset.page==="body" ? "body" : t.dataset.page==="meal" ? "meal" : "run"; UI.page = S.page; saveUI(); S.cmp = null; render(); window.scrollTo(0,0); return; }
  if(t.dataset.period){ const [pref, mode] = t.dataset.period.split(":"); UI[pref+"Period"] = mode; saveUI(); render(); return; }
  if(t.dataset.consultPeriod){ const pref = t.dataset.consultPeriod, p = periodOf(pref); openConsult(pref==="body" ? {kind:"body", scope:"period", from:p.from, to:p.to, purpose:"review"} : {scope:"period", from:p.from, to:p.to, purpose:"growth"}); return; }
  if(t.dataset.consultBweek){ const m = t.dataset.consultBweek; openConsult({kind:"body", scope:"period", from:m, to:addDays(m,6), purpose:"review"}); return; }
  if(t.dataset.oldBweeks){ S.oldBodyWeeks = !S.oldBodyWeeks; render(); return; }
  if(t.dataset.gotoBodyimport){ S.tab = "set"; render(); const el = $("bodyImportSec"); if(el) el.scrollIntoView({block:"start"}); return; }
  if(t.dataset.cmpToggle){ S.cmp = S.cmp ? null : []; render(); return; }
  if(t.dataset.cmpGo){ if(S.cmp && S.cmp.length>=2) openCompare(S.cmp); return; }
  if(t.dataset.similar){ openSimilar(t.dataset.similar); return; }
  if(t.dataset.closeSheet){ closeSheet(); return; }
  if(t.dataset.consult){ if(consultCtx) openConsult(consultCtx); return; }
  if(t.dataset.answerPaste){ openPasteDays([], null); return; }
  if(t.dataset.insightDel){ const b = t; if(b.dataset.armed){ delete DB.insights[b.dataset.insightDel]; persist(); render(); toast("成長メモを消しました"); } else { b.dataset.armed = "1"; b.textContent = "もう一度押すと消す"; } return; }
  if(t.dataset.consultRun){ openConsult({scope:"run", id:t.dataset.consultRun, purpose:"review"}); return; }
  if(t.dataset.run && S.cmp && S.tab==="log"){
    const i = S.cmp.indexOf(t.dataset.run);
    if(i>=0) S.cmp.splice(i,1); else if(S.cmp.length < RunViz.MAX_SERIES) S.cmp.push(t.dataset.run); else { toast(`比べられるのは${RunViz.MAX_SERIES}件までです`); return; }
    render(); return;
  }
  if(t.classList.contains("tab")){ S.tab = t.dataset.tab; S.cmp = null; render(); window.scrollTo(0,0); return; }
  if(t.dataset.day){ S.sel = t.dataset.day; render(); return; }
  if(t.dataset.editPlan){ openPlan(t.dataset.editPlan); return; }
  if(t.dataset.newRun){ openNewRun(t.dataset.newRun); return; }
  if(t.dataset.run){ openRun(t.dataset.run); return; }
  if(t.dataset.gen){ generateWeek(t.dataset.gen, false); toast("まとめを作りました"); return; }
  if(t.dataset.apply){ applyProposals(t.dataset.apply); return; }
  if(t.dataset.dismiss){ DB.weeks[t.dataset.dismiss].proposalStatus = "dismissed"; persist(); render(); return; }
  if(t.dataset.plan4){ plan4(); return; }
  if(t.dataset.ask){ openAsk(t.dataset.ask); return; }
  if(t.dataset.paste){ openPaste(t.dataset.paste); return; }
  if(t.dataset.oldWeeks){ S.oldWeeks = !S.oldWeeks; render(); return; }
  if(t.dataset.fold){ const k = t.dataset.fold; if(UI.folded[k]) delete UI.folded[k]; else UI.folded[k] = 1; saveUI(); render(); return; }
  if(t.dataset.gotoWeeks){ S.tab="weeks"; render(); window.scrollTo(0,0); return; }
});
document.addEventListener("change", e=>{
  if(e.target.dataset && (e.target.dataset.pfrom || e.target.dataset.pto)){ const pref = e.target.dataset.pfrom || e.target.dataset.pto; if(e.target.value){ UI[pref+(e.target.dataset.pfrom?"From":"To")] = e.target.value; saveUI(); render(); } return; }
  if(e.target.id==="bodyField"){ UI.bodyField = e.target.value; saveUI(); render(); return; }
  if(e.target.classList && e.target.classList.contains("bodyShotIn") && e.target.files.length){ const fs = [...e.target.files]; e.target.value = ""; bodyShotImport(fs); return; }
  if(e.target.id==="biShot" && e.target.files.length){ const fs = [...e.target.files]; e.target.value = ""; bodyShotImport(fs); return; }
  if(e.target.id==="biFile" && e.target.files[0]){ const f = e.target.files[0]; e.target.value = ""; bodyImport(f); return; }
  if(e.target.id==="logSort"){ UI.logSort = e.target.value; saveUI(); render(); return; }
  if(e.target.id==="simPct"){ UI.simPct = +e.target.value; saveUI(); openSimilar(e.target.dataset.sim); return; }
  if(e.target.id==="importFile" && e.target.files[0]) importData(e.target.files[0]);
  if(e.target.id==="hkFile" && e.target.files[0]){ const f = e.target.files[0]; e.target.value = ""; healthImport(f, +$("hkSince").value); }
});
/* 下のほうまでスクロールしたら、上に戻るボタンを出す */
const toTop = $("toTop");
const onScroll = () => { toTop.hidden = window.scrollY < 600 || !!S.cmp; };
window.addEventListener("scroll", onScroll, {passive:true});
toTop.onclick = () => window.scrollTo({top:0, behavior:"smooth"});
$("fab").onclick = ()=>{ const k = S.tab==="cal" ? S.sel : logicalToday(); if(isBody()) openBody(k); else if(isMeal()) openMeal(k); else openNewRun(k); };
// 月を移す。dir：-1 で前の月、+1 で次の月。スワイプのときは、動いた向きから新しい月がすべり込むように見せる
function goMonth(dir, slide){
  S.view.m += dir; if(S.view.m<0){S.view.m=11;S.view.y--;} if(S.view.m>11){S.view.m=0;S.view.y++;}
  render();
  const cal = document.querySelector(".cal");
  if(slide && cal && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)){ cal.classList.add(dir>0?"slide-next":"slide-prev"); }
}
$("prev").onclick = ()=>goMonth(-1);
$("verLabel").onclick = openChanges;
$("next").onclick = ()=>goMonth(1);
/* カレンダーを左右にスワイプして月を移す（月のマス目の上から始めたときだけ。縦のスクロールとは、横の動きが縦の1.5倍以上あるかで見分ける） */
{
  let sx = null, sy = 0, st = 0;
  $("main").addEventListener("touchstart", e=>{
    if(S.tab!=="cal" || e.touches.length!==1 || !e.target.closest(".cal")){ sx = null; return; }
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now();
  }, {passive:true});
  $("main").addEventListener("touchend", e=>{
    if(sx==null) return;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null;
    if(Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy)*1.5 && Date.now()-st < 800){
      swiped = Date.now();
      goMonth(dx < 0 ? 1 : -1, true);   // 左へスワイプ → 次の月、右へ → 前の月
    }
  }, {passive:true});
}
$("todayBtn").onclick = ()=>{ const t = fromKey(logicalToday()); S.view={y:t.getUTCFullYear(),m:t.getUTCMonth()}; S.sel=logicalToday(); render(); };
document.addEventListener("keydown", e=>{ if(e.key==="Escape") closeSheet(); });
/* 起動時・画面に戻ったときは、先にほかの端末の変更を取り込んでから週のまとめを作る（同じ週のまとめを二重に作らないため） */
function refresh(){
  const go = ()=>{ maybeAuto(); render(); };
  if(window.RunSync && RunSync.status().configured && !RunSync.status().stopped) RunSync.syncNow().finally(go); else go();
}
document.addEventListener("visibilitychange", ()=>{ if(!document.hidden) refresh(); });
window.addEventListener("online", ()=>{ if(window.RunSync) RunSync.schedule(0); });

/* 画面の上で下に引っぱると更新 */
(()=>{
  const el = $("ptr"); let y0 = null, dist = 0, busy = false;
  const TH = 80;
  const show = d => { const t = Math.min(d, 120); el.style.transform = `translateY(${t-60}px) rotate(${t*3}deg)`; el.style.opacity = Math.min(1, t/TH); };
  document.addEventListener("touchstart", e=>{ if(busy || $("sheetRoot").firstChild || window.scrollY>0 || e.touches.length!==1){ y0=null; return; } y0 = e.touches[0].clientY; dist = 0; el.style.transition = "none"; }, {passive:true});
  document.addEventListener("touchmove", e=>{ if(y0==null) return; dist = (e.touches[0].clientY - y0) * 0.55; if(dist<=0 || window.scrollY>0){ el.style.opacity = 0; return; } show(dist); }, {passive:true});
  document.addEventListener("touchend", async()=>{
    if(y0==null) return; y0 = null;
    el.style.transition = "transform .2s, opacity .2s";
    if(dist >= TH){
      busy = true; el.classList.add("spinning"); el.style.transform = "translateY(20px)"; el.style.opacity = 1;
      try{ const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); }catch(e){}
      setTimeout(()=>location.reload(), 300);
    } else { el.style.transform = "translateY(-70px)"; el.style.opacity = 0; }
  });
})();

render();
refresh();
if("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(()=>{});
if(typeof module!=="undefined") module.exports = {analyzeWeek, buildWeek, logicalDateOf, buildConsultText, parsePlanBlock, planHealth, applyHealth};
