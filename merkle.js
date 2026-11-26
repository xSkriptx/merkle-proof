// Merkle tree with inclusion proofs. Zero dependencies (node:crypto only).
// Leaves and inner nodes are hashed with different prefixes (0x00 / 0x01) so an inner node can never be passed off as a leaf.
import { createHash } from 'node:crypto';

const sha = (...parts) => { const h = createHash('sha256'); for (const p of parts) h.update(p); return h.digest(); };
export const leafHash = (data) => sha(Buffer.from([0x00]), data);
const nodeHash = (l, r) => sha(Buffer.from([0x01]), l, r);

// levels[0] = leaf hashes, last level = [root]. An odd node at the end is promoted unchanged (not duplicated).
export function build(items) {
  if (items.length === 0) throw new Error('need at least one item');
  let level = items.map((x) => leafHash(Buffer.from(x)));
  const levels = [level];
  while (level.length > 1) {
    const next = [];
    for (let i = 0; i < level.length; i += 2) next.push(i + 1 < level.length ? nodeHash(level[i], level[i + 1]) : level[i]);
    levels.push(next); level = next;
  }
  return levels;
}
export const root = (levels) => levels[levels.length - 1][0];

// The proof for item `index`: the sibling hash at each level (and which side it is on).
export function prove(levels, index) {
  const proof = [];
  let i = index;
  for (let lv = 0; lv < levels.length - 1; lv++) {
    const sib = i ^ 1;
    if (sib < levels[lv].length) proof.push({ hash: levels[lv][sib], left: sib < i });
    i >>= 1;
  }
  return proof;
}

// Anyone holding only the root can check the item with the proof.
export function verify(item, proof, expectedRoot) {
  let h = leafHash(Buffer.from(item));
  for (const s of proof) h = s.left ? nodeHash(s.hash, h) : nodeHash(h, s.hash);
  return h.equals(expectedRoot);
}

export const proofBytes = (proof) => proof.length * 32;

// Find which item differs between two lists by walking down the two trees, comparing only hashes that differ.
// Returns { index, hashesCompared }. Assumes both lists have the same length.
export function findChange(a, b) {
  let i = 0, compared = 0;
  for (let lv = a.length - 1; lv > 0; lv--) {
    const l = i * 2, r = i * 2 + 1;
    compared += 1;
    if (!a[lv - 1][l].equals(b[lv - 1][l])) i = l; else i = r;
  }
  return { index: i, hashesCompared: compared };
}
