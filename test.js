import assert from 'node:assert/strict';
import { build, root, prove, verify, proofBytes, findChange, leafHash } from './merkle.js';

let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok  ', name); };
const items = (c) => Array.from({ length: c }, (_, i) => `item-${i}`);

t('every item in a tree of many sizes verifies against the root', () => {
  for (const c of [1, 2, 3, 5, 8, 13, 100, 257]) {
    const lv = build(items(c)), r = root(lv);
    for (let i = 0; i < c; i++) assert.ok(verify(`item-${i}`, prove(lv, i), r), `size ${c}, item ${i}`);
  }
});
t('a wrong item fails', () => {
  const lv = build(items(100));
  assert.equal(verify('item-8', prove(lv, 7), root(lv)), false);
});
t('flipping a single bit in one item changes the root', () => {
  const a = items(1000), b = [...a];
  const buf = Buffer.from(b[417]); buf[0] ^= 1; b[417] = buf;
  assert.ok(!root(build(a)).equals(root(build(b))));
});
t('a tampered proof fails', () => {
  const lv = build(items(64)), p = prove(lv, 5);
  p[2] = { ...p[2], hash: Buffer.alloc(32, 7) };
  assert.equal(verify('item-5', p, root(lv)), false);
});
t('a proof from another tree fails', () => {
  const a = build(items(64)), b = build(items(64).map((x) => x + '!'));
  assert.equal(verify('item-5', prove(a, 5), root(b)), false);
});
t('proof length is log2 of the size (2^20 leaves -> 20 hashes = 640 bytes)', () => {
  const lv = build(items(1 << 12));
  assert.equal(prove(lv, 99).length, 12);
  assert.equal(proofBytes(prove(lv, 99)), 12 * 32);
});
t('an inner node cannot be passed off as a leaf', () => {
  const lv = build(items(4));
  // pretend the two-leaf node on the left is one "item": its raw 64 bytes as data
  const fake = Buffer.concat([lv[0][0], lv[0][1]]);
  assert.ok(!leafHash(fake).equals(lv[1][0]));
});
t('findChange locates the changed item by comparing only log2(n) hashes', () => {
  const a = items(1 << 10), b = [...a];
  b[613] = 'item-613 (edited)';
  const r = findChange(build(a), build(b));
  assert.equal(r.index, 613);
  assert.equal(r.hashesCompared, 10);
});
t('empty input is rejected', () => assert.throws(() => build([])));

console.log(`\n${n} tests passed`);
