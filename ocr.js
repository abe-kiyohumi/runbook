/* ランニング手帳 — Mi Fitnessのスクリーンショットの読み取り（端末内のOCR）と、読み取った値の整合性チェック。
   画面（app.js）から切り出したもの。ブラウザでは window.RunOcr、Node では require("./ocr.js") で使う。
   画像の処理（prepImage など）はブラウザでだけ動く。文字の解析とチェックは Node でも動く。 */
"use strict";
(function(root){

const pad = n => String(n).padStart(2,"0");
// 読み取りの設定。測定ページから切り替えて比べられるようにしてある（既定値は v2.3 と同じ）
const DEFAULTS = {langs:["jpn","eng"], psmBody:"3", psmBar:"7"};

let tessLoad = null;
function loadTesseract(){
  if(root.Tesseract) return Promise.resolve();
  if(!tessLoad) tessLoad = new Promise((res,rej)=>{ const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js"; s.onload = res; s.onerror = ()=>{ tessLoad = null; rej(new Error("load")); }; document.head.appendChild(s); });
  return tessLoad;
}
async function prepImage(file){
  const bmp = await createImageBitmap(file);
  const scale = bmp.width < 1000 ? 1100/bmp.width : (bmp.width > 1400 ? 1300/bmp.width : 1);
  const W = Math.round(bmp.width*scale), H = Math.round(bmp.height*scale);
  // 縦に長い画像はカードの間の余白で区切って分割する（iPhoneのキャンバス上限と読み取り精度のため）
  const probe = document.createElement("canvas"); probe.width = W; probe.height = 1;
  const pg = probe.getContext("2d", {willReadFrequently:true});
  const rowBlank = y => { if(y<=0||y>=H) return false; pg.clearRect(0,0,W,1); pg.drawImage(bmp, 0, y/scale, bmp.width, Math.max(1,1/scale), 0, 0, W, 1); const d = pg.getImageData(0,0,W,1).data; let mn=255, mx=0; for(let x=0;x<d.length;x+=16){ const v=(d[x]+d[x+1]+d[x+2])/3; if(v<mn)mn=v; if(v>mx)mx=v; } return mx-mn < 14; };
  const piece = 2400, cuts = [0];
  while(H - cuts[cuts.length-1] > piece*1.3){
    const target = cuts[cuts.length-1] + piece; let cut = target;
    for(let o=0;o<600;o+=3){ if(rowBlank(target+o)){ cut = target+o; break; } if(rowBlank(target-o)){ cut = target-o; break; } }
    cuts.push(cut);
  }
  cuts.push(H);
  const pieces = [], bars = [];
  for(let i=0;i<cuts.length-1;i++){
    const c = document.createElement("canvas"); c.width = W; c.height = cuts[i+1]-cuts[i];
    const g = c.getContext("2d", {willReadFrequently:true}); g.fillStyle = "#fff"; g.fillRect(0,0,W,c.height);
    g.drawImage(bmp, 0, cuts[i]/scale, bmp.width, c.height/scale, 0, 0, W, c.height);
    const img = g.getImageData(0,0,W,c.height), d = img.data, Hc = c.height;
    // 行ごとに、色の付いた横長の帯（km毎ペースの緑のバー）があるかを調べる
    const info = new Array(Hc);
    for(let y=0;y<Hc;y++){
      const row = y*W*4; let b0=-1, b1=-1, run0=-1, last=-99, sum=0, n=0;
      for(let x=0;x<W;x++){
        const k=row+x*4, mx=Math.max(d[k],d[k+1],d[k+2]), mn=Math.min(d[k],d[k+1],d[k+2]);
        if(mx-mn>60){ if(run0<0 || x-last>40) run0=x; last=x; if(last-run0 > b1-b0){ b0=run0; b1=last; } sum += d[k]*0.299+d[k+1]*0.587+d[k+2]*0.114; n++; }
      }
      info[y] = (b1-b0 > W*0.3) ? {b0, b1, th:(sum/n+255)/2} : null;
    }
    // 連続した帯の行をまとめ、バーらしい高さのものだけ切り出す（グラフの塗りつぶしのような背の高いものは除く）
    for(let y=0;y<Hc;){
      if(!info[y]){ y++; continue; }
      let y2 = y; while(y2+1<Hc && info[y2+1]) y2++;
      const h = y2-y+1;
      if(h >= W*0.022 && h <= W*0.16){
        const x0 = Math.min(...info.slice(y,y2+1).map(o=>o.b0)), th = info[Math.floor((y+y2)/2)].th;
        const cw = Math.round(W*0.32), S = 3;
        const bc = document.createElement("canvas"); bc.width = cw*S; bc.height = h*S + 40;
        const bg = bc.getContext("2d"); bg.fillStyle="#fff"; bg.fillRect(0,0,bc.width,bc.height);
        const bi = bg.createImageData(cw, h), bd = bi.data;
        for(let yy=0; yy<h; yy++) for(let xx=0; xx<cw; xx++){
          const sk = ((y+yy)*W + Math.min(W-1, x0+xx))*4, tk = (yy*cw+xx)*4;
          const lum = d[sk]*0.299+d[sk+1]*0.587+d[sk+2]*0.114;
          const v = lum > th ? 0 : 255; bd[tk]=bd[tk+1]=bd[tk+2]=v; bd[tk+3]=255;
        }
        const tmp = document.createElement("canvas"); tmp.width=cw; tmp.height=h; tmp.getContext("2d").putImageData(bi,0,0);
        bg.imageSmoothingEnabled = true; bg.drawImage(tmp, 0, 20, cw*S, h*S);
        bars.push(bc);
      }
      y = y2+1;
    }
    // 本文はふつうの白黒で読む
    for(let k=0;k<d.length;k+=4){ const v = d[k]*0.299+d[k+1]*0.587+d[k+2]*0.114; d[k]=d[k+1]=d[k+2]=v; }
    g.putImageData(img,0,0);
    pieces.push(c);
  }
  return {pieces, bars};
}
// バーの文字（例 5'28"）を秒に。「'」が「1」や「7」と読まれることがあるので補正する
function barPace(t){
  const ok = (m,x) => (+x<60 && m*60 + +x >= 150 && m*60 + +x <= 900) ? m*60 + +x : null;
  const e = t.match(/(\d{1,2})['’:](\d{2})/); if(e){ const v = ok(+e[1], e[2]); if(v) return v; }
  const d = (t.match(/\d+/g)||[]).join("").slice(0,5);
  if(d.length===3) return ok(+d[0], d.slice(1,3));
  if(d.length===4) return (/[17]/.test(d[1]) && ok(+d[0], d.slice(2,4))) || ok(+d.slice(0,2), d.slice(2,4));
  if(d.length===5) return ok(+d.slice(0,2), d.slice(3,5)) || ok(+d[0], d.slice(2,4));
  return null;
}
async function ocrOne(worker, file, setDone, opts){
  const o = {...DEFAULTS, ...(opts||{})};
  const {pieces, bars} = await prepImage(file);
  setDone(pieces.length + (bars.length ? 1 : 0));
  await worker.setParameters({tessedit_pageseg_mode: o.psmBody});
  let text = "";
  for(const c of pieces){ const { data } = await worker.recognize(c); text += data.text + "\n"; setDone(); }
  const out = parseMiFitness(text);
  // km毎ペース：バーの中の文字を1本ずつ読む
  let barText = "";
  if(bars.length){
    await worker.setParameters({tessedit_pageseg_mode: o.psmBar});
    const sp = [];
    for(const bc of bars){
      const { data } = await worker.recognize(bc); const t = normalizeOcr(data.text).replace(/\s+/g,"");
      barText += t + "\n";
      const v = barPace(t); if(v) sp.push(v);
    }
    if(sp.length>=2) out._barSplits = sp;
    setDone();
  }
  return {out, text: text + (barText ? "\n--- km毎のバー ---\n" + barText : "")};
}
// 複数の画像（全体のスクショ＋拡大したスクショ）を読み、項目ごとにまとめる
// opts は測定用（言語・ページ分割モードの切り替え）。省略時は今までと同じ設定
async function ocrScreenshots(files, onProgress, opts){
  const o = {...DEFAULTS, ...(opts||{})};
  // 前回の結果を残さない（今回失敗したときに、前回の文字を今回のものとして見せないため）
  api.lastText = ""; api.lastResults = [];
  await loadTesseract();
  let unitsDone = 0, unitsAll = 1, fileIdx = 0;
  const progress = onProgress || (()=>{});
  const worker = await root.Tesseract.createWorker(o.langs, 1, {logger: m => { if(m.status==="recognizing text") progress(fileIdx, Math.round((unitsDone + m.progress)/unitsAll*100)); }});
  const results = [];
  try{
    for(fileIdx=0; fileIdx<files.length; fileIdx++){
      unitsDone = 0; unitsAll = 1;
      const t0 = Date.now();
      const r = await ocrOne(worker, files[fileIdx], n => { if(n!=null){ unitsAll = n; } else unitsDone++; }, o);
      r.ms = Date.now() - t0;
      results.push(r);
    }
  } finally { worker.terminate(); }
  api.lastText = results.map((r,i)=>`=== 画像${i+1} ===\n${r.text}`).join("\n");
  api.lastResults = results;
  return mergeOcr(results.map(r=>r.out));
}
// 画像ごとの読み取り結果を、項目ごとに1つにまとめる
function mergeOcr(outs){
  // いちばん多く読めた画像を基準にし、足りない項目をほかの画像で埋める
  const count = o => Object.keys(o).filter(k=>!k.startsWith("_")).length;
  const order = outs.slice().sort((a,b)=>count(b)-count(a));
  const merged = {};
  for(const o of order) for(const [k,v] of Object.entries(o)) if(!k.startsWith("_") && k!=="splits" && v!=null && merged[k]==null) merged[k] = v;
  // km毎ペースは、いちばん本数の多いもの（距離から見てありえる本数まで）
  const maxN = merged.distanceKm ? Math.ceil(merged.distanceKm)+1 : 99;
  const cands = order.flatMap(o=>[o._barSplits, o.splits]).filter(x=>x && x.length>=2 && x.length<=maxN);
  if(cands.length) merged.splits = cands.sort((a,b)=>b.length-a.length)[0];
  if(merged.distanceKm==null && merged.durationSec && merged.paceSec) merged.distanceKm = Math.round(merged.durationSec/merged.paceSec*100)/100;
  return merged;
}
// アプリの「読み取った文字をコピー」で写した文字から、読み取り直後と同じ結果を作る（測定用）
function parseRawText(raw){
  const parts = String(raw||"").split(/^=== 画像\d+ ===\s*$/m).filter(p=>p.trim());
  const outs = parts.map(p=>{
    const [body, bar] = p.split(/^--- km毎のバー ---\s*$/m);
    const out = parseMiFitness(body);
    if(bar){ const sp = bar.split(/\n/).map(l=>l.trim()).filter(Boolean).map(barPace).filter(Boolean); if(sp.length>=2) out._barSplits = sp; }
    return out;
  });
  return mergeOcr(outs.length ? outs : [parseMiFitness(raw)]);
}
function normalizeOcr(t){
  const circ="⓪①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳";
  t=t.replace(/[⓪①-⑳]/g,c=>String(circ.indexOf(c)));
  t=t.replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0));
  t=t.replace(/[：]/g,":").replace(/[．。・]/g,".").replace(/[’′‘`´°]/g,"'").replace(/[”″“]/g,'"');
  // digits split by single spaces inside numbers like "1 6 4" are rare; join digit-space-digit only when both sides are single digits
  return t;
}
function parseMiFitness(raw){
  const lines=normalizeOcr(raw).split(/\n/).map(l=>l.trim()).filter(Boolean);
  const C=lines.map(l=>l.replace(/\s+/g,""));
  const out={};
  const ints=l=>(l.match(/\d+/g)||[]).map(Number);
  const T=/(\d{1,2})\s*[:.]\s*(\d{2})\s*[:.]\s*(\d{2})/;
  const P=/(\d{1,2})\s*'\s*(\d{2})\s*"?/;
  const sec=m=>+m[1]*3600+ +m[2]*60+ +m[3];
  // date & start
  for(const l of [...lines, ...C]){ const m = l.match(/(20[2-3]\d)\s*[\/.\-年1l|]\s*(1[0-2]|0?[1-9])\s*[\/.\-月1l|]\s*(3[01]|[12]\d|0?[1-9])\s*日?\s*([01]?\d|2[0-3])\s*[:;.]\s*([0-5]\d)/); if(m){ out.startAt=`${m[1]}-${pad(m[2])}-${pad(m[3])} ${pad(m[4])}:${m[5]}`; break; } }
  // workout time = first h:mm:ss
  let di=lines.findIndex(l=>T.test(l));
  if(di>=0){
    const m=lines[di].match(T); out.durationSec=sec(m);
    const after=ints(lines[di].slice(lines[di].indexOf(m[0])+m[0].length)).filter(n=>n>=20&&n<=3000);
    if(after.length) out.calories=after[0];
    // distance: look upward for d.dd (or ddd followed by km)
    for(let i=di;i>=0&&i>=di-10;i--){
      let src=i===di?lines[i].slice(0,lines[i].indexOf(m[0])):lines[i];
      if(/20\d\d[\/.\-]/.test(src)) src=src.replace(/20\d\d[\/.\-]\d{1,2}[\/.\-]\d{1,2}\d{0,2}:?\d{0,2}/,"");
      let d=src.match(/(?<![\d.])(\d{1,2})[.,](\d{1,2})(?![\d:])/);
      if(!d){const k=src.match(/(?<!\d)(\d)(\d{2})k?m/i); if(k) d=[k[0],k[1],k[2]];}
      if(d){const v=+(d[1]+"."+d[2].padEnd(2,"0")); if(v>0.2&&v<60){out.distanceKm=v;break;}}
    }
  } else di=0;
  // after workout time: sequential structure
  let i=di+1;
  const find=(from,fn,limit=40)=>{for(let k=from;k<Math.min(lines.length,from+limit);k++){const r=fn(lines[k],C[k],k); if(r) return {k,r};} return null;};
  const pace=find(i,(l)=>{const m=l.match(P); if(!m) return null; const rest=ints(l.slice(l.indexOf(m[0])+m[0].length)); return {pace:+m[1]*60+ +m[2],hr:rest.find(n=>n>=60&&n<=230),steps:rest.find(n=>n>=300)};},8);
  if(pace){out.paceSec=pace.r.pace; if(pace.r.hr) out.avgHr=pace.r.hr; if(pace.r.steps) out.steps=pace.r.steps; i=pace.k+1;}
  // heart card: first line after pace with 2 ints in HR range and nothing like time/pace
  const hr=find(i,(l)=>{ if(T.test(l)||P.test(l)) return null; const n=ints(l).filter(x=>x>=60&&x<=230); return n.length>=2&&ints(l).length<=3? n:null;},12);
  if(hr){ out.avgHr=out.avgHr||hr.r[0]; out.maxHr=hr.r[1]; i=hr.k+1; }
  // zones: next 5 time strings
  const zt=[];let k=i;
  for(;k<lines.length&&zt.length<5;k++){ if(P.test(lines[k])&&zt.length) break; const m=lines[k].match(/(\d{2})\s*[:.\s]\s*(\d{2})\s*[:.\s]\s*(\d{2})/); if(m) zt.push(+m[2]<60&&+m[3]<60 ? sec(m) : null); }
  if(zt.length===5){ const [warmup,intensive,aerobic,anaerobic,vo2max]=zt; out.hrZones={warmup,intensive,aerobic,anaerobic,vo2max}; i=k; }
  // pace card (avg / best) then splits
  const pc=find(i,l=>(l.match(/\d{1,2}\s*'\s*\d{2}/g)||[]).length>=2?1:null,10); if(pc) i=pc.k+1;
  // km毎ペース：「1 5'28"」「2 5'40"」…と番号が1から続く行を探す
  const scanSplits = (from, to) => {
    const sp=[]; let end=from;
    for(let q=from;q<to;q++){
      if(/ケイデンス|時間|km\|/.test(C[q])&&sp.length) break;
      const c = C[q].replace(/"/g,"");
      const m = c.match(/(\d{1,3})'(\d{2})/); if(!m) continue;
      const idx = sp.length+1, pre = c.slice(0, m.index), pd = (pre.match(/\d+/g)||[]).pop();
      let mins;
      if(pd!=null && +pd===idx) mins = +m[1];                                           // 「1 5'28」
      else if(pd==null && m[1].length>=2 && m[1].startsWith(String(idx))) mins = +m[1].slice(String(idx).length); // 「15'28」
      else continue;                                                                       // 番号のないペース（グラフの目盛りなど）は使わない
      const v = mins*60 + +m[2];
      if(v>=150 && v<=900){ sp.push(v); end=q+1; }
    }
    return {sp, end};
  };
  let spr = scanSplits(i, Math.min(lines.length, i+25));
  if(spr.sp.length<2) spr = scanSplits(0, lines.length);
  if(spr.sp.length>=2){ out.splits = spr.sp; if(spr.end>i) i = spr.end; }
  const notVo = l => !/m[il1|]\s*[\/|]|kg|ml/i.test(l);
  // cadence: 2 ints in 100-260 (average ≤ max)
  const cad=find(i,(l)=>{ if(T.test(l)||!notVo(l)) return null; const n=ints(l); const c=n.filter(x=>x>=100&&x<=260); return c.length>=2&&n.length<=3&&c[0]<=c[1]&&c[1]-c[0]<=80?c:null;},300);
  if(cad){ out.cadence=cad.r[0]; out.maxCadence=cad.r[1]; i=cad.k+1; }
  // stride: 2 ints 40-200 right after cadence (average ≤ max, close together)
  const st=find(i,(l)=>{ if(T.test(l)||!notVo(l)) return null; const n=ints(l); const c=n.filter(x=>x>=40&&x<=200); return c.length>=2&&n.length<=3&&c[0]<=c[1]&&c[1]-c[0]<=40?c:null;},60);
  if(st){ out.strideCm=st.r[0]; i=st.k+1; }
  // vo2max + load: the "ml/kg/min" line
  const vo=find(cad?cad.k+1:i,(l)=>{ const m=l.match(/(\d{2})\s*(?:m[il1|]|ml)/i); if(!m) return null; const n=ints(l.slice(l.indexOf(m[0])+m[0].length)); const load=n.filter(x=>x>=1&&x<=1000).pop(); return {v:+m[1],load};},300);
  if(vo){ if(+vo.r.v>=20 && +vo.r.v<=90) out.vo2max=vo.r.v; if(vo.r.load!=null) out.trainingLoad=vo.r.load; }
  // effect value: a lone d.d between stride and the VO2 line
  const teFrom = st ? st.k+1 : (cad ? cad.k+1 : i), teTo = vo ? vo.k : lines.length;
  for(let q=teFrom;q<teTo;q++){ const m=C[q].match(/^[^\d]{0,4}([0-5])[.,](\d)[^\d]{0,4}$/); if(m){ out.trainingEffect=+(m[1]+"."+m[2]); break; } }
  // recovery hours + vitality: "27 時間 +28"
  const rec=find(vo?vo.k+1:teFrom,(l)=>{const m=l.match(/^\D{0,3}(\d{1,3})\s*\D{0,6}\s*([+\-])\s*(\d{1,3})(?!\d)/)||l.match(/(\d{1,3})\s*時間/); return m&&+m[1]<=200?m:null;},30);
  if(rec){ out.recoveryHours=+rec.r[1]; if(rec.r[3]!=null) out.vitality=(rec.r[2]==="-"?-1:1)*+rec.r[3]; }
  // fallbacks
  if(out.distanceKm==null&&out.durationSec&&out.paceSec) out.distanceKm=Math.round(out.durationSec/out.paceSec*100)/100;
  if(out.paceSec==null&&out.distanceKm&&out.durationSec) out.paceSec=Math.round(out.durationSec/out.distanceKm);
  if(out.splits&&out.distanceKm&&out.splits.length>Math.ceil(out.distanceKm)+1) delete out.splits;
  return out;
}


/* ---------- 整合性チェック ----------
   読み取った値どうしを照らし合わせて、誤読の疑いがある項目を見つける。
   値は勝手に直さない。保存前の画面で「要確認」として見せるだけ。
   戻り値：{issues:[{fields:[項目名...], msg}], fields:{項目名:[msg...]}} */
function checkRun(r){
  r = r || {};
  const issues = [];
  const add = (fields, msg) => issues.push({fields, msg});
  const n = v => typeof v === "number" && isFinite(v);
  const mmss = s => { const t = Math.round(s); return `${Math.floor(t/60)}'${pad(t%60)}"`; }; // 先に丸める（5'60" にしない）
  const dist = n(r.distanceKm) && r.distanceKm > 0 ? r.distanceKm : null;
  const dur = n(r.durationSec) && r.durationSec > 0 ? r.durationSec : null;
  // 1. ペース ≒ 時間 ÷ 距離（差が3秒/km超、または1%超）
  if(dist && dur && n(r.paceSec) && r.paceSec > 0){
    const calc = dur/dist, diff = Math.abs(r.paceSec - calc);
    if(diff > 3 || diff/r.paceSec > 0.01)
      add(["paceSec","distanceKm","durationSec"], `平均ペース ${mmss(r.paceSec)} が、時間÷距離（${mmss(calc)}）と合いません。距離・時間・ペースのどれかが読み違いかもしれません。`);
  }
  // 2. 心拍ゾーン5つの合計 ≒ 運動時間（差が30秒超、かつ2%超）
  const z = r.hrZones;
  if(z && dur){
    const vals = ["warmup","intensive","aerobic","anaerobic","vo2max"].map(k=>z[k]);
    if(vals.every(n)){
      const sum = vals.reduce((a,b)=>a+b,0), diff = Math.abs(sum - dur);
      if(diff > 30 && diff/dur > 0.02) add(["hrZones","durationSec"], `心拍ゾーンの合計（${Math.round(sum/60)}分）が運動時間（${Math.round(dur/60)}分）と合いません。`);
    }
  }
  // 3. km毎のペース：本数と合計
  const sp = Array.isArray(r.splits) ? r.splits.filter(n) : [];
  if(sp.length && dist){
    const full = Math.floor(dist + 1e-9), frac = dist - full;
    if(sp.length > Math.ceil(dist) + 1) add(["splits","distanceKm"], `km毎のペースが${sp.length}本あり、距離${dist}kmより多すぎます。`);
    else if(sp.length < full) add(["splits"], `km毎のペースが${sp.length}本しか読めていません（${dist}kmなら${full}本以上あるはず）。`);
    else if(dur && full >= 1){
      const sumFull = sp.slice(0, full).reduce((a,b)=>a+b,0);
      const lastPace = sp.length > full ? sp[full] : (n(r.paceSec) ? r.paceSec : sumFull/full);
      const expected = sumFull + (frac > 0.01 ? frac*lastPace : 0), diff = Math.abs(expected - dur);
      if(diff > 30 && diff/dur > 0.03) add(["splits","durationSec"], `km毎のペースから計算した時間（約${Math.round(expected/60)}分）が、運動時間（${Math.round(dur/60)}分）と合いません。`);
    }
  }
  // 4. 平均 ≦ 最大
  if(n(r.avgHr) && n(r.maxHr) && r.avgHr > r.maxHr) add(["avgHr","maxHr"], `平均心拍（${r.avgHr}）が最大心拍（${r.maxHr}）より大きくなっています。`);
  if(n(r.cadence) && n(r.maxCadence) && r.cadence > r.maxCadence) add(["cadence","maxCadence"], `平均ケイデンス（${r.cadence}）が最大（${r.maxCadence}）より大きくなっています。`);
  // 5. 歩幅(m) × ケイデンス(歩/分) ÷ 60 ≒ 平均の速さ(m/秒)（15%超のズレ）
  if(n(r.strideCm) && n(r.cadence) && dist && dur){
    const speed = dist*1000/dur, est = r.strideCm/100 * r.cadence/60;
    if(Math.abs(est - speed)/speed > 0.15) add(["strideCm","cadence"], `ストライド${r.strideCm}cm×ケイデンス${r.cadence}から計算した速さが、距離÷時間と合いません。`);
  }
  // 6. 歩数 ≒ ケイデンス × 時間(分)（10%超のズレ）
  if(n(r.steps) && n(r.cadence) && dur){
    const est = r.cadence * dur/60;
    if(est > 0 && Math.abs(r.steps - est)/est > 0.10) add(["steps","cadence"], `歩数${r.steps}が、ケイデンス×時間（約${Math.round(est)}歩）と合いません。`);
  }
  const fields = {};
  issues.forEach(i=>i.fields.forEach(f=>(fields[f] = fields[f] || []).push(i.msg)));
  return {issues, fields};
}

const api = {DEFAULTS, loadTesseract, prepImage, barPace, ocrOne, ocrScreenshots, mergeOcr, parseRawText, normalizeOcr, parseMiFitness, checkRun, lastText:"", lastResults:[]};
root.RunOcr = api;
if(typeof module!=="undefined") module.exports = api;
})(typeof window!=="undefined" ? window : globalThis);
