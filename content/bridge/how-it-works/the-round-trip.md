---
title: The round trip
description: How the parts connect, and how a transfer travels in each direction.
icon: i-tabler-refresh
navigation:
  title: The round trip
  order: 1
---

# The round trip

NIM does not move between networks. It is locked on one side and represented on the other, and the representation is destroyed to get the original back. A full round trip is four operations across two networks, and the NIM involved never leaves Nimiq at any point.

This section covers how these operations work: how the parts connect, what a proof is here, and how a transfer travels in each direction.

[IMAGE PLACEHOLDER: bridge-components.png. Both networks with their two contracts and the relayer between them, drawn so that the continuous header feed in one direction and the single triggered hop in the other are visibly different.]

## How the parts connect

Each network holds a [bridge contract and an oracle contract](/bridge#the-two-contracts). A relayer runs off-chain between the two.

On the EVM network the bridge contract is also [the token](/bridge#the-wrapped-token) for NIM on that network, so minting and burning act on the same contract that verifies proofs. Neither network can read the other's state, and the bridge exists to work around that.

The relayer holds no funds and can move none, despite being the only component that crosses between networks. It never sends a bridge transaction at all, so it cannot complete a transfer on anyone's behalf and cannot forge one. It can, however, stop. Mints and releases need the oracle updates it writes, so while it is stopped, transfers wait. Locks and burns are still accepted. When the relayer restarts, it catches up, and nothing is lost, as long as the Nimiq node still holds the headers it missed. A node keeps every election block, but the other macro blocks only for a limited number of epochs. So for an oracle that stores every macro block, a longer stop needs the [recovery in operator actions](/bridge/operating/operator-actions#recover-a-relayer-that-stopped-for-too-long), and locks made before it that are not yet minted may never be minted. That makes it liveness infrastructure, something the bridge needs in order to make progress. What it is trusted for, and what the oracle keys it holds could do, is covered in [security and trust model](/bridge/security-and-trust).

**A bridge contract reads the oracle on its own network.** On a mint or a release, it retrieves the value the proof names from the [oracle](/bridge/how-it-works/oracles) beside it and verifies the proof against it. Nothing sits between them, and a bridge contract never reads the oracle across the gap.

On the EVM network, the bridge contract also needs a **lock parser**, a small contract that reads a Nimiq lock out of the proven transaction. Each Nimiq protocol version has one registered, so a Nimiq upgrade needs a parser registered for it, not a new bridge.

**The EVM bridge contract also writes to its own oracle.** Burning NIM on the EVM network changes the bridge contract's own state, and Nimiq cannot see that state. The burn has to be announced instead, somewhere the relayer is listening, and the oracle's **forwarder** is where announcements are made.

Any contract can hand the forwarder a message, and it emits that message as an event tagged with the address of whoever handed it over. The tag is set by the network rather than chosen by the sender, so nothing can claim to come from the bridge unless it does. The oracle keeps no copy and never reads what it is given, so the same forwarder serves anything that needs to speak to Nimiq rather than only the bridge. Deciding which announcements matter is left to the far end.

**The relayer reads from one network and writes to the other.** It reads Nimiq and writes to the EVM oracle, and it reads the EVM oracle's events and writes to the Nimiq oracle. Each oracle receives what its own network cannot see.

### The relayer works differently in each direction

Toward the EVM network, the relayer copies Nimiq macro block headers to the EVM oracle. Nimiq produces a macro block about every minute, and an election block about every 12 hours. The relayer submits headers in order, whether or not anyone is bridging: every macro block header, or only election block headers on networks where gas costs most, such as Ethereum. The interval is set when the oracle is deployed, and it can also fall between the two.

Toward Nimiq, there are no headers to copy, because Nimiq cannot check an EVM block header. The relayer builds its own record instead. It collects the burns announced through the forwarder into a Merkle tree and writes the tree's root to the Nimiq oracle. It does this only when something new is announced, such as a burn.

For example, Alice locks 10 NIM on Nimiq. Nothing is sent for her lock in particular. About a minute later, Nimiq produces its next macro block, the relayer submits its header as it does every minute on Polygon, and Alice can mint. On Ethereum, where the oracle stores only election blocks, she would wait for the election block that closes her lock's epoch, up to 12 hours. Later, Bob burns 5 NIM on Polygon. This time the burn is what makes the relayer act. Once Polygon finalizes the burn's block, the relayer adds the burn to its tree and writes the new root to the Nimiq oracle, and Bob can release.

| | **Toward the EVM network** | **Toward Nimiq** |
| --- | --- | --- |
| **What the relayer writes** | Nimiq macro block headers: every one, or only election blocks | The root of a Merkle tree over all burns |
| **When** | At a fixed interval, always: about once a minute, or about every 12 hours | When a new burn is finalized |
| **What a transfer waits for** | The next stored header after its lock | A root that covers its burn |

That difference is the source of most of what else differs between [lock and mint](/bridge/how-it-works/lock-and-mint) and [burn and release](/bridge/how-it-works/burn-and-release), including what has to be trusted. [Security and trust model](/bridge/security-and-trust) covers that.

## What a proof is here

The proofs both directions rely on are Merkle proofs. A [Merkle tree](/protocol/storage/merkle-trees) is a tree-like structure that stores accounts and transactions, condensing a whole set of them into a single value called a root.

That property is what makes this design possible. An oracle has to hold only one small value per write, and a proof against it can still show that one specific transaction was part of the much larger set that value summarizes. Without it, each network would have to store the other's transactions to check anything.

Both directions also finish the same way. An oracle slot does not hold only the value written to it; it holds a hash of everything ever written to that slot. So the last leg of every proof walks from the committed value to what the slot holds now.

## Nimiq to the EVM network

The user sends NIM to the bridge contract on Nimiq, naming the EVM address that should receive the NIM on the EVM network, the **destination**. That NIM is now locked and stays locked.

Once the transaction is final, a macro block header covering it reaches the oracle on the EVM network through the ongoing feed. NIM can then be minted there against a proof that the lock happened, and it is minted to the destination named in the original transaction.

The destination has to authorize the mint, either by sending it or by signing it. For the holder this is the point where the NIM moves to the EVM network in every practical sense: the same amount, no longer spendable on Nimiq, now spendable on the EVM network. [Lock and mint](/bridge/how-it-works/lock-and-mint) covers this in full.

## The EVM network to Nimiq

To get the NIM back, the user burns their NIM on the EVM network, naming the Nimiq address that should receive it, the **target**. Burning destroys it there and makes the locked NIM available again.

Once the EVM network has finalized the burn's block, the relayer adds the burn to its Merkle tree of burns and writes the tree's root to the oracle on Nimiq, in a transaction signed with the oracle owner's key. The locked NIM is then released against a proof that the burn happened, and the target has to authorize the release by signing it. [Burn and release](/bridge/how-it-works/burn-and-release) covers this in full.

## What holds throughout

At every point in a round trip, NIM in circulation on the EVM network is backed 1:1 by NIM locked in the bridge contract. Minting requires proof of a lock that has already been finalized, and release requires proof of a burn that has already happened. Neither side can run ahead of the other.

The checks that maintain this are listed on [lock and mint](/bridge/how-it-works/lock-and-mint#what-the-contract-checks) and [burn and release](/bridge/how-it-works/burn-and-release#what-the-contract-checks). What it means for the guarantees the bridge offers, and how anyone can confirm it independently, is covered in [security and trust model](/bridge/security-and-trust).
