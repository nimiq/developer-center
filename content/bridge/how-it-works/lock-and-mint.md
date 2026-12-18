---
title: Lock and mint
description: How NIM locked on Nimiq becomes NIM on an EVM network.
icon: i-tabler-arrow-right
navigation:
  title: Lock and mint
  order: 3
---

# Lock and mint

Moving NIM to an EVM network takes four steps. The NIM is locked in the bridge contract on Nimiq, the lock becomes final, a macro block header covering it reaches the oracle on the EVM network, and [NIM on the EVM network](/bridge#the-wrapped-token) is minted against a proof of the lock. The locked NIM stays on Nimiq for as long as its counterpart exists on the EVM network.

The header feed runs continuously. The relayer submits Nimiq macro block headers to the oracle in order, at a **header interval** set when the oracle is deployed. The interval can range from every macro block, about one a minute, to every election block, about one every 12 hours, including intervals in between such as 15 minutes or one hour, as long as they divide the epoch evenly. This lets each deployment balance transaction costs against how long a transfer waits. Headers are submitted whether or not anyone is bridging, and nothing is sent for a lock in particular. A lock can be minted once the oracle stores the first header at or after the lock's block, at most one interval later.

If the relayer goes offline, locks are still accepted on Nimiq, but they cannot be minted until a header covering them reaches the oracle. The oracle accepts only the next header in its sequence, so when the relayer returns, it submits the headers it missed, in order. How long an outage the bridge recovers from on its own is covered in [security and trust](/bridge/security-and-trust#if-the-relayer-or-an-owner-stops).

![Lock and mint in four steps, with the header feed running throughout](/assets/images/bridge/bridge-lock-and-mint.png)

## 1. Lock NIM on Nimiq

The user sends NIM to the bridge contract. The transaction's `value` is the amount to lock, and its `recipient_data` holds 56 bytes:

| **Bytes** | **Field** | **Description** |
| --- | --- | --- |
| 0 to 7 | Nonce | 8 bytes, big-endian. The destination's next mint nonce |
| 8 to 27 | Destination | The 20-byte EVM address that receives the NIM on the EVM network |
| 28 to 35 | EVM chain id | 8 bytes, big-endian. The EVM network this lock is for |
| 36 to 55 | EVM bridge address | The 20-byte bridge contract that may mint this lock |

The chain id and the bridge address bind the lock to one bridge on one EVM network, so no other network or bridge can mint it.

::callout{icon="i-tabler-alert-triangle" color="warning"}
Nimiq [refuses a lock that could never be minted](/bridge/reference/nimiq/bridge-contract#locks): data that is not 56 bytes long, a nonce of 0, the zero address as destination, or another EVM network or bridge contract than the one the bridge contract serves. The sender keeps the NIM. Nimiq cannot check whether the nonce is the destination's next one, or whether the destination can consent to the mint. A lock that gets either wrong is accepted, and its NIM can stay locked for good.
::

The bridge contract adds the value to its balance, increments its transaction counter and logs the deposit. The balance is the total NIM locked by every user, not a per-user record. A mint is tied to its lock by the lock transaction itself.

### The nonce is sequential

Each EVM address has its own mint nonce on the bridge contract, readable as `mintNonces`. A mint is accepted only if its lock carries exactly the next one, so the first mint to an address carries nonce 1. A lock whose nonce skips ahead waits until the missing nonces are minted, and every later lock to that address waits behind it. A lock whose nonce was already used can never be minted.

The nonce to put in a lock is `mintNonces` plus one, plus the locks to the same destination that are made but not yet minted. Whoever builds the lock keeps track of those.

For example, `mintNonces` returns 2 for Alice's address.

1. Alice locks NIM with nonce 3. Before it is minted, she locks more with nonce 4.
2. She mints the first lock. `mintNonces` is now 3.
3. She mints the second lock. `mintNonces` is now 4.

A lock with nonce 6 would wait until a lock with nonce 5 is minted. A lock with nonce 4 or lower can never be minted.

::callout{icon="i-tabler-alert-triangle" color="warning"}
`mintNonces` advances when a mint happens, not when a lock is made, so two locks built before the first mint read the same value. Of two locks to the same destination with the same nonce, only one can ever be minted.

To retry a lock, resend the **same signed bytes**. Nimiq treats only byte-identical transactions as duplicates, so a rebuilt lock is a second lock with the same nonce.
::

This mint nonce is not the account nonce an EVM network uses to order an account's transactions. Nimiq protects ordinary transactions from replay with the [validity window](/protocol/storage/history-store#validity-store-and-validity-window) instead.

### The destination must be an address the user controls

The destination has to consent to the mint, so it has to be an address whose owner can give that consent. An exchange deposit address cannot. The exchange has no reason, and generally no mechanism, to authorize a mint for an incoming bridge transfer, so a lock naming one can never be minted.

## 2. Wait for the next macro block

The lock is included in a micro block, but the transfer waits for the next [macro block](/protocol/consensus/block-format), which finalizes the batch and makes the lock irreversible. The EVM network never mints against a lock that could still be reverted, which would leave NIM there with nothing locked behind it.

## 3. A header covering the lock is committed

The relayer submits each header with `submit`, at the oracle's header interval, so this step needs nothing from the user. The oracle [checks each header against the one before it](/bridge/how-it-works/oracles#what-it-stores-and-what-it-checks) and stores its block hash. Only the oracle's owner can submit, so this step is performed by whoever operates the bridge, and anyone can verify it.

::callout{icon="i-tabler-info-circle" color="info"}
A header commits the history of its own epoch up to its own block. A lock can therefore be proved against any header from its epoch at or after the lock's block, and a proof can be rebuilt against a later one. Whatever its interval, the oracle stores the election block that closes every epoch, so every lock made after the oracle's anchor has a header to be proved against.
::

## 4. Mint on the EVM network

Minting is a call to `mint` with five arguments:

| **Argument** | **What it is** |
| --- | --- |
| `historicTx` | The lock transaction, serialized exactly as it appears as a leaf of Nimiq's history tree |
| `mmrProof` | The [history tree proof](/protocol/storage/merkle-trees#merkle-mountain-range) that this leaf is covered by the header's history root |
| `header` | The content serialization of a macro header from the lock's epoch, at or after the lock's block |
| `index` | The oracle index that header's block hash was written at |
| `ring` | The oracle slot's value before that index, followed by every block hash written to the slot since |

A Nimiq node supplies the first three, with `getTransactionHistoryProof` and `getRawMacroHeader`. The last two come from the oracle on the EVM network, and `ring` is assembled from its `Submitted` events.

For example, the header covering Bob's lock was written at index 1500, into slot 476. The ring starts with the value written at index 476. If Bob mints before index 2524 is written, that value is the whole ring. If he mints later, the ring also carries the block hash written at index 2524, and one more for each later rotation. On a new oracle with fewer than 1,024 headers, the starting value is zero.

### Who can call it, and who pays

The destination sends `mint` itself. The contract checks the proof, so the sender does not have to be trusted. With `mintWithSignature`, anyone can submit the same five arguments plus the destination's authorization of that one lock, an EIP-712 signature over the lock's history tree leaf described on the [EVM bridge contract reference](/bridge/reference/evm/bridge-contract#the-mint-authorization). Either way, the NIM goes to the destination. A contract wallet can consent as well, by calling `mint` or by signing under EIP-1271.

**The relayer does not mint.** It never sends a bridge transaction, so no transfer completes on the user's behalf by default. Whoever submits the mint pays its gas, so a destination that calls `mint` needs the EVM network's gas token. The signature path makes gas abstraction possible. A sponsor can submit a mint the destination has authorized, and the destination needs no gas.

::callout{icon="i-tabler-alert-triangle" color="warning"}
Never sign a mint authorization for a lock made by somebody else. An attacker can lock a small amount naming the destination and its next nonce, then ask for an authorization of that lock. Signing it spends the nonce on the attacker's lock, and the destination's own pending lock can never be minted. An authorization covers one lock and does not expire, so authorize only locks there is a record of creating, and check the lock's transaction and amount before signing.
::

### How the proof resolves

The proof has three segments, and only one of them changes over time:

| **Segment** | **Proves** | **Over time** |
| --- | --- | --- |
| History tree | The lock is covered by the header's history root | Fixed. Fetched once from a Nimiq node |
| Header | The header hashes to a specific block hash | Fixed |
| Ring | That block hash is committed by the oracle slot at `index` | Grows by one value each time the slot is written again |

A late mint therefore costs more but stays possible. The ring is assembled at mint time, and [oracles](/bridge/how-it-works/oracles#proofs-grow-and-nothing-is-discarded) covers how far it can grow.

### What the contract checks

The contract runs these checks before it mints:

| **Check** | **What it prevents** |
| --- | --- |
| The oracle, the Nimiq bridge address and the network id are all configured | Minting on a partially configured contract. Each is unset until the owner sets it |
| The history tree proof rebuilds the history root in the header | Minting a transaction the header does not cover |
| The ring rebuilds the oracle's current value for that slot | Minting against a header the oracle never stored |
| The leaf parses as a successful, non-creating lock with exactly 56 bytes of data | Minting anything that is not a completed transfer into the bridge |
| The transaction's recipient is the Nimiq bridge contract, and its sender is not | Minting any other transaction, including the bridge's own releases |
| The Nimiq network id matches in the header and in both places the record carries it | Replaying a deposit from another Nimiq network, where the same addresses exist |
| The lock names this EVM chain and this bridge contract | Minting a lock meant for another network or bridge |
| The nonce is exactly one above the destination's last mint | Replaying a lock, or minting an address's locks out of order |
| The caller is the destination, or carries its authorization | Minting without the destination's consent |

The lock's value is then minted to the destination, and the contract emits a `Minted` event.

### Locks are read by protocol version

How Nimiq serializes a history record can change with a protocol version, so the bridge contract does not fix one layout. Its owner registers a lock parser for each version with `setLockParser`, and the contract picks one with `lockParserFor`, by the protocol version the lock was written under. That is the version of the header the lock is proved against, except on the election block that activated a version, which closes an epoch of the previous one.

A Nimiq upgrade therefore needs a parser registered for its version, not a new bridge. An upgrade that keeps the encoding registers the same parser again, and one that changes it registers a new one. Locks made under older versions stay mintable, because their parsers stay registered.

## Units

Both sides count in luna, and NIM has five decimals on both, so 1 NIM is 100,000 luna on Nimiq and on the EVM network. A lock mints exactly its value, and a burn releases its amount minus the release fee, with no conversion.
