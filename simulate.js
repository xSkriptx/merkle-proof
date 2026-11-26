// Measures a real Merkle tree: proof size vs the whole list, and how fast a one-item change is found.
import fs from 'node:fs';
import { build, root, prove, verify, proofBytes, findChange } from './merkle.js';

const ITEM_BYTES = 100;                     // assumed size of one item (a small record)
const SIZES = [1 << 10, 1 << 14, 1 << 17, 1 << 20];
const rows = [];
let big;

for (const n of SIZES) {
  const list = Array.from({ length: n }, (_, i) => `record-${i}`.padEnd(ITEM_BYTES, '.'));
  const t0 = performance.now();
  const lv = build(list);
  const buildMs = performance.now() - t0;
  const r = root(lv), idx = Math.floor(n * 0.37);
  const proof = prove(lv, idx);
  const t1 = performance.now();
  const ok = verify(list[idx], proof, r);
  const verifyMs = performance.now() - t1;
  rows.push({ items: n, listBytes: n * ITEM_BYTES, proofHashes: proof.length, proofBytes: proofBytes(proof), buildMs: +buildMs.toFixed(0), verifyMs: +verifyMs.toFixed(3), ok });
  if (n === 1 << 20) big = { list, lv };
}

// One flipped bit in the biggest list: found by comparing log2(n) hashes instead of all n items
const b = [...big.list];
const target = 777777;
const buf = Buffer.from(b[target]); buf[10] ^= 1; b[target] = buf.toString('latin1');
const t2 = performance.now();
const lv2 = build(b);
const rebuildMs = performance.now() - t2;
const found = findChange(big.lv, lv2);
const changedRoot = !root(big.lv).equals(root(lv2));

console.log('items        list size     proof            build     verify');
for (const r of rows) console.log(`${String(r.items).padStart(9)}  ${(r.listBytes / 1e6).toFixed(1).padStart(8)} MB  ${String(r.proofHashes).padStart(2)} hashes ${String(r.proofBytes).padStart(4)} B  ${String(r.buildMs).padStart(6)} ms  ${r.verifyMs} ms  ${r.ok ? 'valid' : 'INVALID'}`);
console.log(`\nOne bit flipped in item ${target} of ${big.list.length}: root changed = ${changedRoot}; located item ${found.index} by comparing ${found.hashesCompared} hashes.`);

fs.writeFileSync(new URL('./results.json', import.meta.url), JSON.stringify({ itemBytes: ITEM_BYTES, rows, flip: { target, found, changedRoot, rebuildMs: +rebuildMs.toFixed(0) } }, null, 2));
