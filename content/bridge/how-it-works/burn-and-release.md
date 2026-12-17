---
title: Burn and release
description: How NIM burned on an EVM network releases the NIM locked on Nimiq.
icon: i-tabler-arrow-left
navigation:
  title: Burn and release
  order: 4
---

# Burn and release

Moving NIM back to Nimiq takes four steps. [NIM on the EVM network](/bridge#the-wrapped-token) is destroyed, the burn's block becomes final, the relayer commits a record of the burn to the oracle on Nimiq, and the locked NIM is released against a proof of the burn.

The shape is the same as [lock and mint](/bridge/how-it-works/lock-and-mint), but it is not the same process in reverse. The wait follows the EVM network's finality, the relayer commits a tree it builds itself, and the fee comes out of the burned amount.

![Burn and release in four steps, with the release signed by the target](/assets/images/bridge/bridge-burn-and-release.png)

## 1. Burn NIM on the EVM network

The user calls `burn` with three arguments: the **target**, the 20-byte Nimiq address that receives the NIM; the target's nonce on Nimiq; and the amount to destroy, which must be greater than zero. The contract destroys the caller's own tokens, so no approval is involved.

Only the target can sign the release, so the target has to be a Nimiq address the user holds the key for. A burn to any other address, such as an exchange deposit address or a mistyped one, is lost to the user.

`burn` checks only that the nonce is between 1 and 2^64 - 1. The counter it has to match lives on Nimiq, which the EVM network cannot read, so the rest of the check happens at release.

A burn emits three events:

- **`Transfer`** to the zero address, the standard ERC-20 event that marks the burn itself.
- **`DataForwarded`**, from the oracle. The contract packs the burn into 136 bytes, with the target, the nonce, the amount, the EVM chain id and the Nimiq bridge account allowed to release it, and passes them to the oracle's `forward`. The oracle emits them tagged with the bridge contract's address. This is what the relayer reads.
- **`TokensBurned`**, from the bridge contract, with the same target, nonce, amount and chain id. Nothing in the bridge reads it. It is the event for wallets and explorers to watch. The target is indexed, so a wallet can filter for one user, and the event stays on the bridge contract's address if the bridge is later pointed at a new oracle.

### The nonce has to be right

A release is accepted only if its nonce is exactly one above the last nonce released to that target. Nothing checks this earlier, so a burn with the wrong nonce is accepted and destroys the NIM on the EVM network. A burn whose nonce was already released can never be released. A burn whose nonce skips ahead waits until burns with the missing nonces are made and released, and every later release to that target waits behind it.

The nonce to use is the target's stored nonce plus one, plus the burns to that target that are made but not yet released. Any Nimiq node returns the stored nonce with `getBridgeNonce`, and the first release to an address carries nonce 1. Whoever builds the burn keeps track of the ones in flight.

::callout{icon="i-tabler-alert-triangle" color="warning"}
The stored nonce advances when a release is processed, not when a burn is made, so two burns built before the first release read the same value. Of two burns to the same target with the same nonce, only one can ever be released, and the NIM behind the other stays locked.
::

## 2. Wait for finality

The relayer treats a burn as settled once the EVM node marks the burn's block as `finalized`. The wait is not a setting. It follows the network's own finality, which takes seconds on Polygon and about 15 to 20 minutes on Ethereum. If the network stops finalizing blocks, burns wait until it starts again, and can then be released.

The wait prevents one failure. If a burn were released and then removed by a reorganization, the NIM on the EVM network would exist again while the NIM behind it was already paid out. Waiting for finality means only a failure of the network's finality can cause this.

## 3. The burn is committed to the Nimiq oracle

An EVM network publishes no structure that Nimiq can verify a single burn against, so **the relayer builds one**. It collects the `DataForwarded` events into a Merkle tree and commits the tree's root to the oracle on Nimiq.

Each leaf is a **record**, the forwarding contract's address followed by the forwarded bytes, hashed twice with Blake2b. A single hash would let anyone forward a 64-byte record whose second half is the hash of an invented record, and the invented record would then prove as a leaf of the tree.

Leaves are ordered by block, and then by log index within the block. The tree covers every record the relayer has ever seen, so each root commits to all the earlier records again, and an old burn can always get a fresh proof.

The relayer commits every forwarded record without inspecting it. The bridge contract on Nimiq releases only records whose source address is the one contract it was configured to accept, and the source is part of what the proof commits to.

The root is built by the relayer, not published by the EVM network, so a Nimiq node cannot produce the proof. It comes from the relayer, which [serves the proofs it builds](/bridge/reference/relayer#api), or from rebuilding the same tree from the `DataForwarded` events.

Only the oracle's owner can write to it, and this is the point of trust in this direction. The oracle cannot check that a root reflects real burns, so the bridge relies on the owner to commit honest ones. Anyone can rebuild the tree and compare its root with the one committed, as [security and trust](/bridge/security-and-trust#what-anyone-can-verify) explains.

## 4. Release the NIM on Nimiq

The release is a transaction sent from the bridge contract on Nimiq. Its sender data carries the record, a Merkle proof, the oracle index the proof is checked against, and the target's signature.

### Only the target can authorize it

No proof replaces the target's signature, so the target has to be an ordinary key-controlled Nimiq account. The reason is the nonce, as for the destination in [lock and mint](/bridge/how-it-works/lock-and-mint#the-destination-must-be-an-address-the-user-controls). A release consumes the target's nonce, a single sequence per address, so a third party who could choose when to spend it could block every later release to that address.

Anyone can submit a signed release, because it is an ordinary transaction. The target does not have to be online at the right moment or depend on the relayer to deliver it.

### The fee comes out of the burned amount

The target does not need to hold any NIM to receive a release. Even an address never used on Nimiq can receive one. The fee is subtracted from the burned amount, and the target chooses the split when signing. The amount received plus the fee must equal the burned amount exactly, so the fee is always smaller than the amount burned.

### What the contract checks

The contract rejects the transaction if any of these checks fails:

| **Check** | **What it prevents** |
| --- | --- |
| The record parses under the bridge's chain configuration | Accepting a payload the bridge was not configured to read |
| The release is signed by the target named in the record | Anyone else spending the target's nonce |
| The transaction value and fee add up to the burned amount | Releasing another amount than the one destroyed |
| The transaction recipient is the target | Redirecting a release to someone else |
| The record's source is the contract this bridge accepts | Releasing a record forwarded by another contract |
| The burn came from the chain this bridge serves | Releasing a burn made on another network |
| The record names this bridge account | A second bridge with the same source contract, whose nonce counters start empty, releasing every past burn again |
| The nonce is exactly one above the last one released to the target | Replaying a burn, or releasing a target's burns out of order |
| The bridge's oracle exists and has not been withdrawn | Releasing against an oracle its owner has closed |
| The record-tree part of the proof is no deeper than the configured maximum. Levels added as the oracle reuses its slots do not count | Forcing unbounded verification work with an artificially deep proof |
| The proof rebuilds the current value of the oracle slot the root was written to | Releasing a burn the oracle never committed to |
| The contract's balance covers the burned amount | Releasing more NIM than the contract holds |

The contract then reduces its balance by the whole burned amount, records the nonce against the target, and logs the release.

### A release either succeeds or is invalid

Nimiq normally includes a failing transaction as a failed transaction, charging its fee and recording it in the history. A release is never handled that way. If any check fails, the transaction is invalid, and so is a block that contains it.

An invalid release therefore costs nothing. The bridge is not debited, nobody pays a fee, and nothing is recorded. The burn is untouched, and the release can be corrected and submitted again.

Either alternative could be exploited. If the bridge paid the fee of an included invalid release, a target could sign many releases of one burn and drain the bridge through fees alone. If an invalid release were included with no fee, blocks could be filled with them for free.

## Proofs, and how long one lasts

A release proof runs from the leaf up through the relayer's record tree to the committed root, then through each value written to that oracle slot since, as described in [oracles](/bridge/how-it-works/oracles#proofs-grow-and-nothing-is-discarded). The contract caps only the record-tree levels. The levels added as the oracle reuses its slots do not count, so the cap does not make a proof expire.

A built proof goes out of date once its slot is written again, but the burn stays provable. Each new root commits to every earlier record, so a release should be built against the newest root.

In practice, a shorter limit applies first. A signed release is an ordinary Nimiq transaction, so it expires with the transaction validity window, after about two hours. Its proof also goes out of date if the slot is written again first. Either way, the release is rebuilt and signed again, which refreshes the proof as well.
