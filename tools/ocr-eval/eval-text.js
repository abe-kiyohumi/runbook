#!/usr/bin/env node
/* 読み取った文字（OCRの生テキスト）から、今の解析・マージ・整合性チェックの精度を測る。
   画像の読み取り（Tesseract）は行わないので、解析処理（parseMiFitness など）を直したときの比較に使う。
   使い方：node tools/ocr-eval/eval-text.js <素材フォルダ> [--title 見出し] [--detail]
   素材の置き方は tools/ocr-eval/README.md を参照。素材はリポジトリに入れない。 */
"use strict";
const fs = require("fs"), path = require("path");
const ocr = require("../../ocr.js");
const score = require("./score.js");

const args = process.argv.slice(2);
const dir = args.find(a=>!a.startsWith("--"));
const title = (args[args.indexOf("--title")+1] && args.includes("--title")) ? args[args.indexOf("--title")+1] : "解析の精度（読み取った文字から）";
const detail = args.includes("--detail");
if(!dir || !fs.existsSync(dir)){ console.error("使い方：node tools/ocr-eval/eval-text.js <素材フォルダ> [--title 見出し] [--detail]"); process.exit(2); }

let bundle = {};
const bundlePath = path.join(dir, "ocr-texts.json");
if(fs.existsSync(bundlePath)) bundle = JSON.parse(fs.readFileSync(bundlePath, "utf8")).texts || {};

const truths = fs.readdirSync(dir).filter(f=>/\.json$/i.test(f) && f!=="ocr-texts.json").sort();
const cases = [], skipped = [];
for(const f of truths){
  const name = f.replace(/\.json$/i, "");
  const txtPath = path.join(dir, name + ".txt");
  const raw = fs.existsSync(txtPath) ? fs.readFileSync(txtPath, "utf8") : bundle[name];
  if(raw==null){ skipped.push(name); continue; }
  const truth = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  const pred = ocr.parseRawText(raw);
  const res = score.scoreCase(pred, truth, ocr.checkRun(pred));
  cases.push(res);
  if(detail){ // 手元の確認用。値は出さず、項目ごとの判定だけ出す
    const bad = Object.entries(res).filter(([,r])=>r.status!=="ok").map(([k,r])=>`${k}:${r.status}${r.flagged?"(要確認)":""}`);
    console.error(`${name}: ${bad.length ? bad.join(" ") : "すべて一致"}`);
  }
}
if(skipped.length) console.error(`読み取った文字が見つからず飛ばした素材：${skipped.length}件`);
if(!cases.length){ console.error("採点できる素材がありません。"); process.exit(1); }
console.log(score.toMarkdown(score.summarize(cases), title));
