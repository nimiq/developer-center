---
title: Oracles
description: The record each network keeps of the other, and what every transfer is proved against.
icon: i-tabler-database
navigation:
  title: Oracles
  order: 2
---

# Oracles

Nimiq cannot read the state of an EVM network, and an EVM network cannot read the state of Nimiq. Each side therefore holds an **oracle contract**, a record of what happened on the other network. The relayer writes to it, and the bridge contract on the same network checks transfer proofs against it. An oracle stores hashes. It holds no funds and knows nothing about who is bridging what.

The two oracles share a storage construction and differ in everything else: what they hold, how often they are written, what their index means, and how much they understand of what they store.

## How an oracle works

Both oracles are a **ring buffer of Merkle nodes**. Each has a fixed number of slots and a **global index** that counts writes for the life of the contract. A write goes to the slot given by its index modulo the number of slots, so slots are reused in order and the index is never reset.

Writing does not replace what a slot holds. The new value is hashed together with the value already there:

```text
buffer[i mod n] = H(buffer[i mod n] ++ new value)
```

A slot therefore commits to every value ever written to it, not only the latest one.

### Proofs grow, and nothing is discarded

A proof against an old write still resolves, because the slot still commits to it. The proof ends at the value the slot holds now, so it carries one more node for each time the slot was written since.

![Oracle slots in a ring, where the writes at index 3, 11 and 19 all go to slot 3](/assets/images/bridge/bridge-oracle-ring.png)

A fixed number of slots usually means eviction, where old entries are dropped and proofs against them stop working. Here nothing is dropped, so a delay makes a proof longer and the mint more expensive, but the proof stays valid.

The EVM oracle has 1,024 slots, so how often it rotates depends on its header interval. An oracle that stores every macro block rotates in about 17 hours, and one that stores only election blocks in about 1.4 years. Each rotation adds one 32-byte node to the proof of an older lock.

For example, on a bridge to Polygon whose oracle stores every macro block, a transaction's size sets its cost:

- Alice mints right after her lock. Her proof carries no extra nodes.
- Bob mints three days after his lock. The buffer has rotated four times since, so his proof carries four extra nodes, which costs little.
- Charlie mints a year after his lock. His proof carries about 513 extra nodes and costs about 720,000 gas.

After about 7.9 years, a proof no longer fits in Polygon's 128 KB transaction limit. This affects only locks left unminted, and minting promptly avoids it.

### What the window bounds

Both contracts report the oldest index that can still be read back directly, and how far the writing has got. The range between them is the window. Inside it, a slot holds exactly the value written at that index. Outside it, the slot still commits to that value, but folded together with later writes. The window describes how much can be read back directly, not how long a proof stays usable. The two contracts count its upper end differently, as the sections below show.

## The Nimiq oracle

`OracleContract` is an account type on Nimiq, alongside the basic, HTLC, vesting and staking types. Its own code calls it "essentially a hash storage". It stores the values the relayer gives it and does not interpret them.

```rust
pub struct OracleContract {
    /// The owner of the contract, the only address that can interact with it.
    pub owner: Address,
    /// The creation deposit, at least `hash_count` times `Policy::ORACLE_SLOT_DEPOSIT`.
    pub balance: Coin,
    /// The number of slots, fixed at creation.
    pub hash_count: u16,
    /// The hash algorithm of every stored value, fixed at creation.
    pub hash_algorithm: HashType,
    /// The latest written global index. It never wraps.
    pub latest_index: Option<u64>,
}
```

The balance is the deposit, at least 1,000 NIM per slot. The oracle accepts no transfers and its updates carry no value, so the balance changes only when the owner withdraws. A withdrawal that leaves less than 1,000 NIM per slot closes the oracle for good, and the one that takes the rest removes it.

`hash_count`, the number of slots, is from 1 to 500 and fixed at creation. Each slot is stored on its own, apart from the account. `hash_algorithm` is fixed at creation too, so a contract that depends on the oracle, such as a bridge, can check which hash function it uses before anything is written. Every value an update carries has to match it.

A slot that has never been written holds the zero hash. The first value written has index 0, and `latest_index` is **the index of the last value written**, or `None` before the first write.

The window starts at `latest_index - hash_count + 1`, or at 0 while some slots have never been written, and `getEarliestIndex` returns it. A release proof for an older index needs one more step for each time its slot has been written since.

`getEntry` returns the current value of the slot an index was written to, for **any** index written so far, inside the window or not. Consensus checks a release proof against the same lookup.

**Writing** is done with a signaling transaction carrying an `Update`, which is rejected unless the owner signs it. An update may carry several values, up to `hash_count`, and one carrying none is accepted and changes nothing. A second operation, `ChangeOwner`, transfers ownership in a single step.

**Reading** is open to anyone, through RPC methods that each have a matching `nimiq-client` subcommand:

| Method | Returns |
| --- | --- |
| `getOwner` | The address currently allowed to write |
| `getLatestIndex` | The index of the last value written |
| `getEarliestIndex` | The oldest index still read back directly |
| `getWindowSize` | The number of slots, `hash_count` |
| `getLatestData` | The value of the slot written last |
| `getEntry` | The value of the slot a given index was written to |

## The EVM oracle

`EvmOracle` is a Solidity contract, deployed separately from the bridge contract, which reads it through the `IOracle` interface. Unlike the Nimiq oracle, it is built for one kind of data, **Nimiq macro block headers**, and checks each one before storing it. It stores them at a **header interval** fixed when it is deployed: any whole number of batches that divides the epoch, from every macro block to only the election blocks.

It knows Nimiq's header format and carries bytes outward for whoever calls it, but it knows nothing about transfers or tokens. The same pair of oracles could serve another pair of contracts without being changed.

### What it stores and what it checks

The relayer submits each header with `submit`, as the content serialization of a Nimiq macro block header. The contract stores the header's block hash, computed with Blake2b, in the ring buffer, and keeps the header's height alongside. That is why height-based lookups exist only on this side.

Before storing a header, it checks that:

- the Nimiq network id in the header is the one this oracle serves
- the height is exactly one header interval above the last stored header, so headers cannot be skipped, reordered or replayed
- the timestamp has not gone backwards
- the parent election hash matches the last election block the oracle saw
- the protocol version is either the current one, or one higher and on an election block
- a header format is on record for that version, and the header's length matches it exactly

The chain starts from an **anchor** election block, fixed when the contract is deployed. The anchor is not stored as a header. The first header's parent election hash has to be the anchor's hash. The anchor must be at or before the creation of the Nimiq bridge account it serves, because a lock in a block before the anchor can never be proved. The oracle refuses an anchor that is not an election block.

These checks catch a relayer that is broken, out of order or pointed at the wrong network. They do not verify the validators' signatures, so a stored header is [not proof that a block exists](/bridge/security-and-trust#oracle-owners).

### Header formats are per protocol version

A Nimiq macro header's layout can change with a protocol version, and the oracle reads fields out of it by byte offset. So the contract keeps a `HeaderFormat` for each version, giving the total length and the offset of each field the contract or its consumers read.

The owner sets the next version's format before that version activates on Nimiq, even when the layout does not change, because the oracle rejects a header of a version without one. Once the oracle has stored a header of a version, the fields it checked itself are fixed. The state root and the history root, which only consumers read, stay correctable.

`versionStart` gives the height of the first stored header of a version, so a consumer knows which format applies to a given block.

### Writing and reading

**Writing** is done with `submit(bytes header)`, which carries an `onlyOwner` modifier and takes one header at a time. `submitMany` takes several consecutive headers in one call, for a backlog after an outage, and stores none of them if any is rejected.

Ownership moves in two steps. The current owner nominates a successor with `transferOwnership`, and the successor takes over with `acceptOwnership`. A one-step transfer to an address that could not act would leave the oracle unable to accept new headers.

The number of slots is a constant, `WINDOW_SIZE`, 1024. `nextIndex` is **the index the next header will be written at**, which is also the number of headers written so far, so the last index is `nextIndex - 1`. The Nimiq oracle uses the opposite convention.

**Reading** is open to anyone, through view functions callable directly or from a block explorer:

| Function | Returns |
| --- | --- |
| `nextIndex` | The index the next header goes to, and the number written so far |
| `earliestIndex` | The oldest index still read back directly |
| `windowSize` | The number of slots, 1024 |
| `latestData` | The value of the slot written last |
| `latestHeight` | The height of the last header stored |
| `getEntry` | The height and current slot value for an index inside the window |
| `entryAt` | The current value of the slot an index was written to |
| `headerFormat` | The field layout of a protocol version |
| `versionStart` | The height a protocol version's first stored header had |

`getEntry` is bounded to the window and reverts with `EvmOracle: index too old` below it. `entryAt` reverts only for an index that has not been written yet, which makes it the one a mint proof resolves against.

`getDataForHeight`, which is on `EvmOracle` but not in `IOracle`, returns the index and slot value for a Nimiq height. Stored headers are exactly one header interval apart, so the index is computed from the height.

### The outbound forwarder

`forward` takes a byte string, emits it as a `DataForwarded` event tagged with the caller's address, and stores nothing. This is how the EVM network sends data toward Nimiq. The relayer reads these events and commits them to the Nimiq oracle.

The forwarder is **permissionless**. Any contract can call it, the owner is not involved, and only the length is capped. Neither the oracle nor the relayer inspects the data, so the filtering happens on Nimiq. The bridge contract there accepts a record only if its source address is the one contract that bridge was configured to accept. [Burn and release](/bridge/how-it-works/burn-and-release) covers how a burn travels this path.

### Beyond the bridge

The EVM oracle is not tied to the bridge. Each Nimiq macro header it holds commits to the history of Nimiq transactions, so any contract on the EVM network can prove that a given Nimiq transaction happened, the same way the bridge proves a lock. One use is a swap between NIM and a token on the EVM network, where the EVM contract pays out once the NIM payment is proven.

## Who can write

On both networks, **only the owner of an oracle can write to it**. On Nimiq, an `Update` not signed by the owner is rejected, and on the EVM network, `submit` carries `onlyOwner`. The forwarder is the one function anyone can call, and it writes nothing to the oracle's storage.

Reading is open to anyone on both networks, and what is needed to check an attestation is public on the source network. What this means for the bridge's guarantees is covered in [security and trust](/bridge/security-and-trust).
