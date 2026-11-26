/**
 * Checks on trade/ (run with `npm test`): every manifest's files exist with the stated size, SHA-256 and row count,
 * every shard row is a commodity of its chapter with an official source, and agreements cite their sources.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const ROOT = new URL("../trade/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const sets = existsSync(ROOT)
  ? readdirSync(ROOT)
      .filter((t) => statSync(join(ROOT, t)).isDirectory())
      .flatMap((t) => readdirSync(join(ROOT, t)).map((d) => join(ROOT, t, d)))
      .filter((d) => existsSync(join(d, "manifest.json")))
  : [];
// Official publishers: the UK government (gov.uk), the EU institutions (europa.eu: TARIC, CIRCABC, EUR-Lex, TEDB) and
// the Government of India (gov.in, nic.in) and the US Government (usitc.gov, federalregister.gov, ecfr.gov: .gov).
const OFFICIAL = /^https:\/\/([a-z0-9-]+\.)*(gov\.uk|europa\.eu|gov\.in|nic\.in|usitc\.gov|federalregister\.gov|ecfr\.gov)\//;

test("every trade folder has a manifest", () => {
  assert.ok(sets.length >= 1, "no trade/<tariff>/<date>/manifest.json found");
});

for (const dir of sets) {
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  test(`${dir}: files match the manifest (size, SHA-256, rows)`, () => {
    assert.equal(manifest.schema, "calcbloc-trade-manifest/1");
    const listed = new Set(manifest.files.map((f) => f.path));
    for (const f of readdirSync(dir)) if (f !== "manifest.json") assert.ok(listed.has(f), `${f} is not in the manifest`);
    let codes = 0;
    for (const f of manifest.files) {
      const body = readFileSync(join(dir, f.path));
      assert.equal(body.length, f.bytes, `${f.path} size`);
      assert.equal(createHash("sha256").update(body).digest("hex"), f.sha256, `${f.path} sha256`);
      if (f.kind !== "tariff") continue;
      const rows = gunzipSync(body).toString("utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
      assert.equal(rows.length, f.rows, `${f.path} rows`);
      codes += rows.length;
      for (const r of rows) {
        // 10-digit commodity codes (UK, EU TARIC, US statistical numbers) or 8-digit tariff items (India, US subheadings
        // and chapter 99 headings).
        assert.match(r.code, /^\d{8}(\d{2})?$/);
        assert.equal(r.code.slice(0, 2), f.chapter, `${r.code} in ${f.path}`);
        assert.match(r.source, OFFICIAL, `${r.code} source`);
        assert.match(r.page, OFFICIAL, `${r.code} page`);
      }
    }
    // US: chapter 99 headings are rows too, counted apart from commodity codes.
    assert.equal(codes, manifest.counts.commodity_codes + (manifest.counts.chapter_99_headings ?? 0));
  });
  test(`${dir}: agreements cite known, official sources`, () => {
    const a = JSON.parse(readFileSync(join(dir, "agreements.json"), "utf8"));
    const ids = new Map(a.sources.map((s) => [s.id, s]));
    for (const s of a.sources) assert.match(s.url, OFFICIAL, s.url);
    for (const g of a.agreements) for (const id of [...g.sources, g.rulesOfOrigin.source]) assert.ok(ids.has(id), `${g.id} cites ${id}`);
    assert.equal(a.agreements.length, manifest.counts.agreements);
  });
}
