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
  // 地図と、カードの外側を白く塗るため、最初のカードの上端と左右の範囲を探す
  // （地図の地名が雑音になり、カードの見出しが読めなくなるのを防ぐ。走った場所の地名を読み取りの文字に残さないためでもある）
  const card = findCard(bmp, scale, W, H, pg);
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
    if(card){
      g.fillStyle = "#fff";
      if(card.top > cuts[i]) g.fillRect(0, 0, W, Math.min(c.height, card.top - cuts[i]));
      g.fillRect(0, 0, Math.max(0, card.x0), c.height); g.fillRect(card.x1, 0, W - card.x1, c.height);
    }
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
        // 先に3倍に拡大してから白黒にする（白黒にしてから拡大すると、' と " の区別がつぶれやすい）
        const tmp = document.createElement("canvas"); tmp.width=cw; tmp.height=h;
        tmp.getContext("2d").putImageData(g.getImageData(x0, y, cw, h), 0, 0);
        bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = "high"; bg.drawImage(tmp, 0, 20, cw*S, h*S);
        const bi = bg.getImageData(0, 20, cw*S, h*S), bd = bi.data;
        for(let k=0; k<bd.length; k+=4){
          const lum = bd[k]*0.299+bd[k+1]*0.587+bd[k+2]*0.114;
          const v = lum > th ? 0 : 255; bd[k]=bd[k+1]=bd[k+2]=v; bd[k+3]=255;
        }
        bg.putImageData(bi, 0, 20);
        bc._x0 = x0; bc._y = y + cuts[i]; bc._h = h; // 左端・位置・高さ（km毎のバーだけを選ぶため）
        bars.push(bc);
      }
      y = y2+1;
    }
    // 本文はふつうの白黒で読む
    for(let k=0;k<d.length;k+=4){ const v = d[k]*0.299+d[k+1]*0.587+d[k+2]*0.114; d[k]=d[k+1]=d[k+2]=v; }
    g.putImageData(img,0,0);
    pieces.push(c);
  }
  return {pieces, bars, offsets: cuts.slice(0,-1), W, card};
}
// 上から1行ずつ見て、ほぼ真っ白な部分が横幅の85%以上続く最初の行を、カードの上端とする（地図の行にはない）
function findCard(bmp, scale, W, H, pg){
  const lim = Math.min(H, Math.round(W*3));
  for(let y=2; y<lim; y+=2){
    pg.clearRect(0,0,W,1); pg.drawImage(bmp, 0, y/scale, bmp.width, Math.max(1,1/scale), 0, 0, W, 1);
    const d = pg.getImageData(0,0,W,1).data;
    let run=0, best=0, bs=0, start=0;
    for(let x=0;x<W;x++){
      const k=x*4, white = d[k]>=246 && d[k+1]>=246 && d[k+2]>=246;
      if(white){ if(!run) start=x; run++; if(run>best){ best=run; bs=start; } } else run=0;
    }
    if(best >= W*0.85){
      if(y < 6) return null; // 一番上から白い（地図のないスクショ）なら塗らない
      return {top: y, x0: Math.max(0, bs-2), x1: Math.min(W, bs+best+2)};
    }
  }
  return null;
}
// バーの文字（例 5'28"）を秒に。「'」が「1」や「7」と読まれることがあるので補正する
function barPace(t){
  t = String(t||"").replace(/\//g, "7");   // 「7」を「/」と読み違えることがある
  const ok = (m,x) => (+x<60 && m*60 + +x >= 150 && m*60 + +x <= 900) ? m*60 + +x : null;
  const e = t.match(/(\d{1,2})['’:](\d{2})/); if(e){ const v = ok(+e[1], e[2]) || (e[2][0]==="6" && ok(+e[1], "5"+e[2][1])); if(v) return v; } // 「5'65"」は 5 を 6 と読み違えたものとみる
  const d = (t.match(/\d+/g)||[]).join("").slice(0,5);
  if(d.length===3) return ok(+d[0], d.slice(1,3));
  if(d.length===4) return (/[17]/.test(d[1]) && ok(+d[0], d.slice(2,4))) || ok(+d.slice(0,2), d.slice(2,4));
  if(d.length===5) return ok(+d.slice(0,2), d.slice(3,5)) || ok(+d[0], d.slice(2,4));
  return null;
}
async function ocrOne(worker, file, setDone, opts){
  const o = {...DEFAULTS, ...(opts||{})};
  const {pieces, bars, offsets, W} = await prepImage(file);
  setDone(pieces.length + (bars.length ? 1 : 0));
  await worker.setParameters({tessedit_pageseg_mode: o.psmBody, tessedit_char_whitelist: ""});
  let text = "";
  const words = [];
  for(let i=0;i<pieces.length;i++){
    // 薄い灰色の文字（日付・見出しなど）を濃くした写しで読む。元の画像はメーターの読み直しに使う
    const { data } = await worker.recognize(darken(pieces[i]));
    text += data.text + "\n";
    collectWords(data, offsets[i], words);
    setDone();
  }
  // 位置で読んだ値を優先し、従来の読み方は足りない項目の補いに使う
  const out = parseMiFitness(text);
  const lay = parseLayout(words, W);
  // トレーニング効果：見出しはあるのに数値が読めなかったら、メーターの部分を切り出して読み直す
  for(const te of lay._te || []){
    if(te.val!=null && te.status) continue;
    const g = await readGauge(worker, pieces, offsets, W, te.box, o);
    if(g.val!=null && te.val==null) te.val = g.val;
    if(g.status && !te.status) te.status = g.status;
  }
  for(const te of lay._te || []){
    const k = te.key==="aerobic" ? "trainingEffect" : "trainingEffectAnaerobic";
    if(te.val!=null) lay[k] = te.val;
    if(te.status) lay[k + "Status"] = te.status;
  }
  delete lay._te;
  if(lay.startDate && !out.startAt && !lay.startAt) out.startDate = lay.startDate;
  delete lay.startDate;
  for(const [k,v] of Object.entries(lay)) if(v!=null) out[k] = v;
  // km毎ペース：バーの中の文字を1本ずつ読む
  let barText = "";
  if(bars.length){
    // バーの中は数字と ' " だけ（「/」「.」などへの読み違いを防ぐ）
    await worker.setParameters({tessedit_pageseg_mode: o.psmBar, tessedit_char_whitelist: "0123456789'\""});
    const sp = [];
    // km毎のバーは同じ位置から始まる。左端がそろったいちばん多いまとまりだけを使う（上のカードの色の帯などを除く）
    const groups = [];
    for(const bc of bars){ const gr = groups.find(gq=>Math.abs(gq.x0 - bc._x0) <= 0.02*W); if(gr) gr.list.push(bc); else groups.push({x0: bc._x0, list: [bc]}); }
    const use = new Set((groups.sort((a,b)=>b.list.length - a.list.length)[0] || {list:[]}).list);
    for(const bc of bars){
      const { data } = await worker.recognize(bc); const t = normalizeOcr(data.text).replace(/\s+/g,"");
      barText += (use.has(bc) ? "" : "（使わない）") + t + "\n";
      // 読めなかったバーも、何本目かが分かるよう空のまま残す
      if(use.has(bc)) sp.push(barPace(t));
    }
    if(sp.filter(v=>v!=null).length>=2) out._barSplits = repairSplits(sp, subtotalsOf(text)).filter(v=>v!=null);
    setDone();
  }
  return {out, words, text: text + (barText ? "\n--- km毎のバー ---\n" + barText : "")};
}
// 薄い灰色を濃くする（白い背景はそのまま）。地図を白く塗ると画像全体が白っぽくなり、
// 灰色の小さな文字が背景と見なされて読まれなくなるため
function darken(src){
  const c = document.createElement("canvas"); c.width = src.width; c.height = src.height;
  const g = c.getContext("2d", {willReadFrequently:true}); g.drawImage(src, 0, 0);
  const img = g.getImageData(0,0,c.width,c.height), d = img.data;
  for(let k=0;k<d.length;k+=4){ const v = d[k] >= 232 ? 255 : Math.round(d[k]*0.45); d[k]=d[k+1]=d[k+2]=v; }
  g.putImageData(img,0,0);
  return c;
}
// 「5 km | 時間: 00:26:20」のような小計（それまでの合計時間）を読む。{5: 1580, 10: 3142}
function subtotalsOf(text){
  const out = {};
  for(const line of normalizeOcr(String(text||"")).split(/\n/)){
    const c = line.replace(/\s+/g,"");
    const m = c.match(/(\d{1,2})km[|｜lI1]?時.?間?[:：]?(\d{1,2})[:.](\d{2})[:.](\d{2})/);
    if(m && +m[3]<60 && +m[4]<60) out[+m[1]] = +m[2]*3600 + +m[3]*60 + +m[4];
  }
  return out;
}
/* km毎ペースの、読めなかった1本を小計から計算して埋める。
   splits：読めなかったところが null の配列、subtotals：{5: 5kmまでの合計秒, 10: …}
   小計どうしの間（1〜5本目、6〜10本目…）で読めなかったのが1本だけなら、小計から他の本数を引いて求める */
function repairSplits(splits, subtotals){
  const sp = splits.slice();
  let prevK = 0, prevT = 0;
  for(const k of Object.keys(subtotals||{}).map(Number).sort((a,b)=>a-b)){
    const t = subtotals[k];
    if(sp.length >= k && t > prevT){
      const idx = []; let sum = 0;
      for(let i=prevK; i<k; i++){ if(sp[i]==null) idx.push(i); else sum += sp[i]; }
      if(idx.length===1){ const v = t - prevT - sum; if(v>=150 && v<=900) sp[idx[0]] = v; }
    }
    prevK = k; prevT = t;
  }
  return sp;
}
// Tesseract の結果から、語と位置を集める（分けた画像の位置を足して、画像全体での位置にする）
function collectWords(data, dy, words){
  for(const b of (data && data.blocks) || []) for(const p of b.paragraphs || []) for(const l of p.lines || []) for(const w of l.words || []){
    if(!w.text || !w.text.trim()) continue;
    words.push({t:w.text, x0:w.bbox.x0, x1:w.bbox.x1, y0:w.bbox.y0 + dy, y1:w.bbox.y1 + dy});
  }
}
// メーター（見出しの上の丸い部分）を切り出し、拡大して読み直す
async function readGauge(worker, pieces, offsets, W, box, o){
  // 実際の画面では、数値は見出しの約0.19W上、言葉（向上など）は約0.13W上にある（W：画像の横幅）
  const cx = (box.x0+box.x1)/2, gw = Math.round(0.32*W), gh = Math.round(0.30*W);
  const gy = box.y0 - gh;                        // 画像全体での上端（見出しの上、メーターのあたり）
  let pi = offsets.length-1; while(pi>0 && offsets[pi] > gy) pi--;
  const src = pieces[pi], top = gy - offsets[pi];
  // 切り出して拡大し、明るさ th より暗い画素を黒、それ以外を白にする
  const crop = (x, y, w, h, th) => {
    const S = 2, c = document.createElement("canvas"); c.width = w*S; c.height = h*S;
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0,0,c.width,c.height);
    const sy = Math.max(0, y), sh = Math.max(1, Math.min(h - (sy - y), src.height - sy));
    g.drawImage(src, Math.max(0, x), sy, w, sh, 0, (sy - y)*S, w*S, sh*S);
    const img = g.getImageData(0,0,c.width,c.height), d = img.data;
    for(let k=0;k<d.length;k+=4){ const v = d[k] < th ? 0 : 255; d[k]=d[k+1]=d[k+2]=v; }
    g.putImageData(img,0,0);
    return c;
  };
  await worker.setParameters({tessedit_pageseg_mode: "6"});
  // 数値：メーター全体を、濃い文字だけ残して読む（色の輪は消える）
  const a = await worker.recognize(crop(cx - gw/2, top, gw, gh, 110));
  // 言葉（向上など）：輪に掛からない幅で切り出し、薄い灰色の文字も残して読む（数値の下端が入っても読めるよう、数行として読む）
  const sw = Math.round(0.16*W), b = await worker.recognize(crop(cx - sw/2, box.y0 - offsets[pi] - Math.round(0.17*W), sw, Math.round(0.085*W), 200));
  await worker.setParameters({tessedit_pageseg_mode: o.psmBody, tessedit_char_whitelist: ""});
  const va = parseGauge(a.data.text), vb = parseGauge(b.data.text);
  return {val: va.val, status: vb.status || va.status};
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
  if(merged.splits) merged.splits = trimPartial(merged.splits, merged.distanceKm);
  if(merged.distanceKm==null && merged.durationSec && merged.paceSec) merged.distanceKm = Math.round(merged.durationSec/merged.paceSec*100)/100;
  return merged;
}
/* 最後の1km未満の区間のバー（5.03kmなら最後の0.03km）は、km毎のペースに入れない。
   距離のkmの整数部分（0.05km未満の端数は切り上げ）より多い本数は落とす */
function trimPartial(splits, distanceKm){
  if(!distanceKm || !Array.isArray(splits)) return splits;
  const full = Math.floor(distanceKm + 0.05);
  return (full >= 1 && splits.length > full) ? splits.slice(0, full) : splits;
}
// アプリの「読み取った文字をコピー」で写した文字から、読み取り直後と同じ結果を作る（測定用）
function parseRawText(raw){
  const parts = String(raw||"").split(/^=== 画像\d+ ===\s*$/m).filter(p=>p.trim());
  const outs = parts.map(p=>{
    const [body, bar] = p.split(/^--- km毎のバー ---\s*$/m);
    const out = parseMiFitness(body);
    if(bar){
      let sp = bar.split(/\n/).map(l=>l.trim()).filter(l=>l && !l.startsWith("（使わない）")).map(barPace);
      while(sp.length && sp[0]==null) sp.shift();                 // 先頭・末尾の読めない行は、バー以外の帯の可能性があるので除く
      while(sp.length && sp[sp.length-1]==null) sp.pop();
      if(sp.filter(v=>v!=null).length>=2) out._barSplits = repairSplits(sp, subtotalsOf(body)).filter(v=>v!=null);
    }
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


/* ---------- 位置で読む解析（parseLayout） ----------
   Tesseract が返す「語」とその位置（x0,y0,x1,y1）から、見出しのすぐ上にある値を拾う。
   読み取られる文字の順番は画面の並びと一致しないことがあるため（縦長画像で特に）、順番ではなく位置を使う。
   words: [{t:文字, x0, y0, x1, y1}]（座標は画像全体での位置）、W: 画像の横幅 */
const STATUS_RE = /大幅な?向上|向上|維持|回復|僅少|過負荷|なし/;
const VO2_LEVEL_RE = /きわめて優秀|極めて優秀|優秀|良好|中程度|普通|やや低い|低い/;
const LOAD_LEVEL_RE = /非常に高|過度|高|適度|低/;
// 見出し。上から順に探し、見つけた部分は消してから次を探す（「最高ペース」の中の「ペース」を二重に拾わないため）
const LABELS = [
  ["durationSec", /ワ.{0,2}ク.{0,2}ア.{0,2}ウ.{0,2}ト時?間?|運動時間/, "time"],
  ["caloriesTotal", /合計k?c?a?l?/i, "kcal"],
  ["calories", /活動k?c?a?l?/i, "kcal"],
  ["bestPaceSec", /最[高速]ペ.?ス/, "pace"],
  ["paceSec", /ペ.?ス/, "pace"],
  ["maxHr", /最大心拍数?/, "hr"],
  ["avgHr", /平均心拍数?/, "hr"],
  ["steps", /歩数/, "steps"],
  ["maxCadence", /最大ケイ(?:デンス)?/, "cad"],
  ["cadence", /平均ケイ(?:デンス)?/, "cad"],
  ["maxStrideCm", /最大スト(?:ライド)?/, "stride"],
  ["strideCm", /平均スト(?:ライド)?/, "stride"],
  ["vitality", /活.?スコア/, "signed"],
  ["recoveryHours", /[回可]復/, "hours"],
  ["trainingLoad", /負荷/, "load"]
];
const KIND = {
  time: t => { const m = t.match(/(\d{1,2})[:.](\d{2})[:.](\d{2})/); return m && +m[2]<60 && +m[3]<60 ? +m[1]*3600 + +m[2]*60 + +m[3] : null; },
  pace: t => { const m = t.match(/(\d{1,2})['’](\d{2})/); if(!m) return null; const v = +m[1]*60 + +m[2]; return +m[2]<60 && v>=120 && v<=1200 ? v : null; },
  kcal: t => intIn(t, 1, 5000), hr: t => intIn(t, 40, 230), steps: t => intIn(t, 50, 100000),
  cad: t => intIn(t, 60, 260), stride: t => intIn(t, 30, 250), load: t => intIn(t, 0, 1000),
  hours: t => /^[+\-]/.test(t.trim()) ? null : intIn(t, 0, 200),
  signed: t => { if(/[:'’]/.test(t)) return null; const m = t.match(/([+\-]?)\s*(\d{1,3})(?!\d)/); return m ? (m[1]==="-"?-1:1) * +m[2] : null; }
};
function intIn(t, lo, hi){ if(/[:'’]|\d[.,]\d/.test(t)) return null; const m = t.match(/\d+/); if(!m) return null; const v = +m[0]; return v>=lo && v<=hi ? v : null; }
const compact = s => normalizeOcr(String(s||"")).replace(/\s+/g,"");

function groupLines(words){
  const ws = words.filter(w=>w && String(w.t||"").trim()).map(w=>({...w, t: normalizeOcr(String(w.t)).trim(), yc:(w.y0+w.y1)/2, h:Math.max(1, w.y1-w.y0)}));
  ws.sort((a,b)=>a.yc-b.yc);
  const lines = [];
  for(const w of ws){
    const L = lines[lines.length-1];
    if(L && Math.abs(w.yc - L.yc) <= Math.max(6, 0.5*Math.min(L.h, w.h))){ L.ws.push(w); L.yc = (L.yc*(L.ws.length-1) + w.yc)/L.ws.length; L.h = Math.max(L.h, w.h); }
    else lines.push({ws:[w], yc:w.yc, h:w.h});
  }
  for(const L of lines){
    L.ws.sort((a,b)=>a.x0-b.x0);
    L.y0 = Math.min(...L.ws.map(w=>w.y0)); L.y1 = Math.max(...L.ws.map(w=>w.y1));
    // 詰めた文字と、各文字がどの語から来たか
    L.c = ""; L.map = [];
    L.ws.forEach((w,i)=>{ const c = compact(w.t); L.c += c; for(let k=0;k<c.length;k++) L.map.push(i); });
    L.text = L.ws.map(w=>w.t).join(" ");
  }
  return lines;
}
// 詰めた文字の範囲 [a,b) に当たる語をまとめた枠
function spanBox(L, a, b){
  const idx = [...new Set(L.map.slice(a, b))], ws = idx.map(i=>L.ws[i]);
  return {x0:Math.min(...ws.map(w=>w.x0)), x1:Math.max(...ws.map(w=>w.x1)), y0:Math.min(...ws.map(w=>w.y0)), y1:Math.max(...ws.map(w=>w.y1)), ws};
}
const hasTime = L => /\d{1,2}[:.]\d{2}[:.]\d{2}/.test(L.c);

function parseLayout(words, W){
  const out = {}, lines = groupLines(words||[]);
  if(!lines.length) return out;
  W = W || Math.max(...lines.flatMap(L=>L.ws.map(w=>w.x1)));
  // 見出しの枠のすぐ上（縦に近く、横の位置がそろっている）にある語から、条件に合う値を探す
  const above = (box, kind, maxGap) => {
    const cx = (box.x0+box.x1)/2, lim = maxGap ?? 0.09*W;
    let best = null, bestGap = Infinity;
    for(const L of lines){
      for(const w of L.ws){
        if(w.y1 > box.y0 + 0.4*(box.y1-box.y0)) continue;
        const gap = box.y0 - w.y1; if(gap > lim) continue;
        const wc = (w.x0+w.x1)/2;
        const aligned = Math.abs(w.x0 - box.x0) < 0.06*W || (wc >= box.x0 - 0.05*W && wc <= box.x1 + 0.05*W);
        if(!aligned) continue;
        const v = KIND[kind](w.t);
        if(v!=null && gap < bestGap){ best = v; bestGap = gap; }
      }
    }
    return best;
  };
  // 見出しを順に探す
  for(const L of lines){
    if(hasTime(L) && !/ワ.{0,2}ク.{0,2}ア/.test(L.c)) continue; // 心拍ゾーンやグラフの目盛りの行は除く
    let c = L.c;
    for(const [key, re, kind] of LABELS){
      let m, guard = 0;
      const g = new RegExp(re.source, re.flags.replace("g","") + "g");
      while((m = g.exec(c)) && guard++ < 4){
        const a = m.index, b = a + m[0].length;
        c = c.slice(0,a) + "\u0000".repeat(b-a) + c.slice(b);
        if(out[key]!=null) continue;
        const v = above(spanBox(L, a, b), kind);
        if(v!=null) out[key] = v;
      }
    }
  }
  // 距離：画面でいちばん大きな文字。語の高さが全体の中ほどの値の1.8倍以上ある数字を、左から順につなげる
  const hs = lines.flatMap(L=>L.ws.map(w=>w.h)).sort((a,b)=>a-b), mh = hs[Math.floor(hs.length/2)] || 1;
  for(const L of lines){
    const big = L.ws.filter(w=>w.h >= 1.8*mh && /\d/.test(w.t) && !/[:'’\/]/.test(w.t));
    if(!big.length) continue;
    const t = big.map(w=>compact(w.t)).join(" ");
    let m = t.match(/(\d{1,2})\s*[.,。]\s*(\d{2})/), v = m ? +(m[1]+"."+m[2]) : null;
    if(v==null){ const d = t.replace(/\D/g,""); if(d.length===3||d.length===4) v = +(d.slice(0,-2)+"."+d.slice(-2)); }
    if(v!=null && v>0.1 && v<100){ out.distanceKm = v; }
    break;
  }
  // 予備：Mi Fitness の番号（9〜11桁）と同じ行の、その左の数字（例「4 27」「1 2 34」「6.18」）
  for(const L of out.distanceKm!=null ? [] : lines){
    const id = L.ws.findIndex(w=>/\d{9,11}/.test(compact(w.t)));
    const left = id>=0 ? L.ws.slice(0,id) : (/^\D{0,2}\d{1,2}[.,]\d{2}\.{0,3}\D{0,3}$/.test(L.c) ? L.ws : null);
    if(!left || !left.length) continue;
    const s = left.map(w=>compact(w.t)).join(" ");
    let m = s.match(/(\d{1,2})\s*[.,]\s*(\d{2})/) ;
    let v = m ? +(m[1]+"."+m[2]) : null;
    if(v==null){ const d = s.replace(/\D/g,""); if(d.length===3||d.length===4) v = +(d.slice(0,-2)+"."+d.slice(-2)); }
    if(v!=null && v>0.1 && v<100){ out.distanceKm = v; break; }
  }
  // 開始日時：「2026/10/20 0:21」の形。時刻が読めなければ日付だけ
  for(const L of lines){
    const m = L.c.match(/(20[2-3]\d)[\/.\-年](1[0-2]|0?[1-9])[\/.\-月](3[01]|[12]\d|0?[1-9])日?(?:([01]?\d|2[0-3])[:;.]([0-5]\d))?/);
    if(!m) continue;
    const d = `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
    if(m[4]!=null) out.startAt = `${d} ${pad(m[4])}:${m[5]}`;
    else {
      // 「:」が消えて「148」のようになった時刻（日付の次の語が数字3〜4桁）は 1:48 と読む
      const di = L.ws.findIndex(w=>/20[2-3]\d[\/.\-年]/.test(compact(w.t)));
      const nx = di>=0 && L.ws[di+1] ? compact(L.ws[di+1].t) : "";
      const t = nx.match(/^(\d{1,2})(\d{2})$/);
      if(t && +t[1]<24 && +t[2]<60) out.startAt = `${d} ${pad(t[1])}:${t[2]}`; else out.startDate = d;
    }
    break;
  }
  // 心拍ゾーン：「ウォームアップ」の行から、時間が1つだけある行を5つ
  const zi = lines.findIndex(L=>/ウォ.?ム|アップ/.test(L.c) && hasTime(L));
  if(zi>=0){
    const z = [];
    for(let k=zi; k<lines.length && z.length<5; k++){
      const ts = lines[k].c.match(/\d{1,2}[:.]\d{2}[:.]\d{2}/g) || [];
      if(ts.length===1) z.push(KIND.time(ts[0]));
      else if(ts.length>1) break;
    }
    if(z.length===5 && z.every(v=>v!=null)){ const [warmup,intensive,aerobic,anaerobic,vo2max] = z; out.hrZones = {warmup,intensive,aerobic,anaerobic,vo2max}; }
  }
  // 見出しが読めなかったとき：右端にそろった時間だけの行が5つ続くところを心拍ゾーンとみなす
  if(!out.hrZones){
    const cand = lines.map(L=>{
      const tw = L.ws.filter(w=>/\d{1,2}[:.]\d{2}[:.]\d{2}/.test(compact(w.t)));
      if(tw.length!==1 || tw[0].x0 < 0.6*W || /km|時間/.test(L.c)) return null;
      return {x: tw[0].x0, v: KIND.time(compact(tw[0].t))};
    });
    for(let a=0; a+5<=cand.length; a++){
      const run = cand.slice(a, a+5);
      if(run.every(c=>c && c.v!=null) && Math.max(...run.map(c=>c.x)) - Math.min(...run.map(c=>c.x)) < 0.04*W){
        const [warmup,intensive,aerobic,anaerobic,vo2max] = run.map(c=>c.v); out.hrZones = {warmup,intensive,aerobic,anaerobic,vo2max}; break;
      }
    }
  }
  // 最大酸素摂取量：「52 ml/kg/min」の形。同じ行の右の数字はトレーニング負荷
  for(const L of lines){
    // 「ml/kg/min」は「mi/kg/min」「mgmin」などと読まれることがある
    const m = L.c.match(/(\d{2})m.{0,3}g.{0,3}?n/i) || L.c.match(/(\d{2})m[il1|]\/?kg/i);
    if(!m) continue;
    if(+m[1]>=15 && +m[1]<=95) out.vo2max = +m[1];
    const rest = (L.c.slice(m.index + m[0].length).match(/\d{1,4}/) || [])[0];
    if(rest!=null && out.trainingLoad==null) out.trainingLoad = +rest;
    break;
  }
  // 評価と程度：「最大酸素摂取量 良好」「トレーニング負荷 適度」
  for(const L of lines){
    if(hasTime(L)) continue;
    const a = L.c.search(/最大酸素摂取量|酸素摂取量/);
    if(a>=0){ const m = L.c.slice(a).match(VO2_LEVEL_RE); if(m) out.vo2maxLevel = m[0].replace("極めて","きわめて"); }
    const b = L.c.search(/負荷/);
    if(b>=0){ const m = L.c.slice(b+2).match(LOAD_LEVEL_RE); if(m) out.trainingLoadLevel = m[0]; }
  }
  // 回復と活力：「41時間+15」の形
  for(const L of lines){
    if(/ワ.{0,2}ク|時間:|時間\d/.test(L.c) || hasTime(L)) continue;
    // 「時間」の「間」が別の字に読まれることがあるので、「時」の次の1文字は問わない
    const m = L.c.match(/(?:^|[^\d:])(\d{1,3})時.?([+\-]\d{1,3})?(?!\d)/);
    if(!m) continue;
    if(+m[1]<=200) out.recoveryHours = +m[1];
    if(m[2]!=null && out.vitality==null) out.vitality = +m[2];
    break;
  }
  // トレーニング効果：「有酸素」「無酸素」の見出しの上に、言葉（向上など）と数値（3.4）
  out._te = [];
  for(const L of lines){
    if(hasTime(L) || /ml|kg|摂取/.test(L.c)) continue;
    for(const [key, re] of [["aerobic", /有.?酸素/], ["anaerobic", /無.?酸素/]]){
      const m = L.c.match(re); if(!m) continue;
      const box = spanBox(L, m.index, m.index + m[0].length);
      if(out._te.some(t=>t.key===key)) continue;
      let val = null, status = null, vg = Infinity, sg = Infinity;
      const cx = (box.x0+box.x1)/2;
      for(const L2 of lines){
        if(L2.y1 > box.y0 + 2 || box.y0 - L2.y1 > 0.3*W) continue;
        // 同じ行で、この見出しの列にある語をつなげて調べる（「大幅 な 向上」のように分かれて読まれるため）
        const col = L2.ws.filter(w=>Math.abs((w.x0+w.x1)/2 - cx) <= 0.16*W);
        if(!col.length) continue;
        const gap = box.y0 - Math.max(...col.map(w=>w.y1));
        for(const w of col){
          const d = compact(w.t).match(/^\D{0,2}([0-5])[.,](\d)\D{0,2}$/);
          if(d && gap < vg){ val = +(d[1]+"."+d[2]); vg = gap; }
        }
        const sm = col.map(w=>compact(w.t)).join("").match(STATUS_RE);
        if(sm && gap < sg){ status = sm[0]; sg = gap; }
      }
      out._te.push({key, box, val, status: status && status.replace(/^大幅向上$/,"大幅な向上")});
    }
  }
  const te = k => out._te.find(t=>t.key===k);
  if(te("aerobic")){ if(te("aerobic").val!=null) out.trainingEffect = te("aerobic").val; if(te("aerobic").status) out.trainingEffectStatus = te("aerobic").status; }
  if(te("anaerobic")){ if(te("anaerobic").val!=null) out.trainingEffectAnaerobic = te("anaerobic").val; if(te("anaerobic").status) out.trainingEffectAnaerobicStatus = te("anaerobic").status; }
  return out;
}
/* メーターの部分を切り出して読み直した文字から、数値と言葉を取り出す */
function parseGauge(text){
  const t = compact(text);
  const d = t.match(/([0-5])[.,](\d)/), s = t.match(STATUS_RE);
  return {val: d ? +(d[1]+"."+d[2]) : null, status: s ? s[0].replace(/^大幅向上$/,"大幅な向上") : null};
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
  // 5. 歩幅(m) × ケイデンス(歩/分) ÷ 60 と、平均の速さ(m/秒) の比
  //    Mi Fitness のストライドで計算すると、実際の速さの7割台になる（本人の記録で確認）。
  //    そのため一致は求めず、6割〜115%の範囲を外れたら（どちらかの桁の読み違いなど）要確認にする
  if(n(r.strideCm) && n(r.cadence) && dist && dur){
    const speed = dist*1000/dur, est = r.strideCm/100 * r.cadence/60, ratio = est/speed;
    if(ratio < 0.6 || ratio > 1.15) add(["strideCm","cadence"], `ストライド${r.strideCm}cm×ケイデンス${r.cadence}から計算した速さが、距離÷時間と大きく合いません。`);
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

const api = {DEFAULTS, loadTesseract, prepImage, barPace, subtotalsOf, repairSplits, trimPartial, ocrOne, ocrScreenshots, mergeOcr, parseRawText, normalizeOcr, parseMiFitness, parseLayout, parseGauge, groupLines, checkRun, lastText:"", lastResults:[]};
root.RunOcr = api;
if(typeof module!=="undefined") module.exports = api;
})(typeof window!=="undefined" ? window : globalThis);
