/* 更新の内容（app.js の CHANGELOG）のテスト。実行：node --test */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");

test("更新の内容：今のバージョンが CHANGELOG の先頭にある", () => {
  const src = require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "app.js"), "utf8");
  const ver = src.match(/const APP_VERSION = "([\d.]+)"/)[1];
  const first = src.match(/const CHANGELOG = \[\s*\["([\d.]+)"/)[1];
  assert.equal(first, ver);
});
