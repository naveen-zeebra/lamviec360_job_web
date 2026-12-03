import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const en = JSON.parse(fs.readFileSync(path.join(root, "locales", "en.json"), "utf8"));
const vn = JSON.parse(fs.readFileSync(path.join(root, "locales", "vn.json"), "utf8"));

// 1. Key parity between en.json and vn.json
const enKeys = Object.keys(en);
const vnKeys = Object.keys(vn);
assert.deepEqual(
  enKeys.filter((k) => !(k in vn)),
  [],
  "All keys in locales/en.json must exist in locales/vn.json"
);
assert.deepEqual(
  vnKeys.filter((k) => !(k in en)),
  [],
  "All keys in locales/vn.json must exist in locales/en.json"
);

// 2. Verify every t(lang, "...") literal used inside components/container/*.jsx exists in both locales
const containerDir = path.join(root, "components", "container");
const containerFiles = fs.readdirSync(containerDir).filter((f) => f.endsWith(".jsx"));
assert.ok(containerFiles.includes("Header.jsx"));
assert.ok(containerFiles.includes("Footer.jsx"));
assert.ok(containerFiles.includes("PageHead.jsx"));
assert.ok(containerFiles.includes("PageContainer.jsx"));
assert.ok(containerFiles.includes("Container.jsx"));

const tCallRegex = /\bt\(\s*lang\s*,\s*"([^"]+)"\s*\)/g;
const checkedKeys = new Set();

for (const file of containerFiles) {
  const src = fs.readFileSync(path.join(containerDir, file), "utf8");
  for (const match of src.matchAll(tCallRegex)) {
    checkedKeys.add(match[1]);
  }
}

// Also verify Footer titleKey & link tuples exist in locales
const footerSrc = fs.readFileSync(path.join(containerDir, "Footer.jsx"), "utf8");
for (const m of footerSrc.matchAll(/titleKey:\s*"([^"]+)"/g)) {
  checkedKeys.add(m[1]);
}
for (const m of footerSrc.matchAll(/\[\s*"([^"]+)"\s*,/g)) {
  checkedKeys.add(m[1]);
}

for (const key of checkedKeys) {
  assert.ok(typeof en[key] === "string" && en[key].length > 0, `Missing/empty en.json key: ${key}`);
  assert.ok(typeof vn[key] === "string" && vn[key].length > 0, `Missing/empty vn.json key: ${key}`);
}

// 3. Verify components/layout directory has been removed cleanly
assert.equal(fs.existsSync(path.join(root, "components", "layout")), false);

console.log(`ALL LOCALES & CONTAINER TESTS PASSED (${enKeys.length} parity keys, ${checkedKeys.size} container translation keys).`);
