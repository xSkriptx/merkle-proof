# merkle-proof

Day 8. How do you prove one item is in a huge list without sending the whole list? A **Merkle tree**: hash every item, hash the hashes in pairs, repeat until one hash (the root) is left. Zero dependencies, Node 22+ (`node:crypto` only).

## What it does

- `build(items)` makes the tree. `root(levels)` is 32 bytes for the whole list.
- `prove(levels, i)` gives the sibling hashes on the path from item `i` to the root.
- `verify(item, proof, root)` checks an item using only the proof and the root.
- `findChange(a, b)` finds which item differs between two trees by comparing about log2(n) hashes.

Leaves and inner nodes are hashed with different prefixes (`0x00` / `0x01`), so an inner node can never be passed off as a leaf.

## Measured results (`npm run simulate`)

Items are assumed to be 100 bytes each. Timings are from one laptop and will vary.

| Items | List size | Proof | Verify |
|------:|----------:|------:|-------:|
| 1,024 | 0.1 MB | 10 hashes, 320 B | 0.2 ms |
| 16,384 | 1.6 MB | 14 hashes, 448 B | 0.05 ms |
| 131,072 | 13.1 MB | 17 hashes, 544 B | 0.09 ms |
| 1,048,576 | 104.9 MB | 20 hashes, 640 B | 0.3 ms |

For about a million items the proof is roughly 160,000 times smaller than the list. Flipping one bit in one item changes the root, and `findChange` located it by comparing 20 hashes.

## Honest limits

- A proof shows an item is in the list that has this root. You still need to get the root from someone you trust.
- Building the tree needs every item once (about 23 s for a million items here, unoptimized).
- Real systems differ in details (hash function, how odd nodes are handled, leaf encoding). This is a learning version, not a production library.

## Run

```
npm test
npm run simulate
```

MIT
