---
title: The round trip
description: How the parts connect, and how a transfer travels in each direction.
icon: i-tabler-refresh
navigation:
  title: The round trip
  order: 1
---

# The round trip

NIM does not move between networks. It is locked on Nimiq and represented on the EVM network, and the representation is destroyed to get the original back. A full round trip is four operations across two networks.

![The relayer copies Nimiq macro block headers to the EVM network and, after a burn, writes a root to Nimiq](/assets/images/bridge/bridge-components.png)

## How the parts connect

Each network holds a [bridge contract and an oracle contract](/bridge#the-two-contracts), and a relayer runs off-chain between them. Neither network can read the other's state, and the bridge exists to work around that. On the EVM network, the bridge contract is also [the token](/bridge#the-wrapped-token) for NIM, so minting and burning happen on the contract that verifies the proofs.

**A bridge contract reads the oracle on its own network.** On a mint or a release, it reads the value the proof names from the [oracle](/bridge/how-it-works/oracles) beside it and verifies the proof against it. It never reads the oracle on the other network.

On the EVM network, the bridge contract also needs a **lock parser**, a small contract that reads a Nimiq lock out of the proven transaction. Each Nimiq protocol version has one registered, so a Nimiq upgrade needs a parser registered for it, not a new bridge.

**The EVM bridge contract also writes to its own oracle.** Nimiq cannot see a burn on the EVM network, so the burn is announced through the oracle's **forwarder**, where the relayer listens. Any contract can hand the forwarder a message, and the forwarder emits it as an event tagged with the caller's address. The network sets that tag, so nothing can claim to come from the bridge unless it does. The oracle keeps no copy and never reads the message. The receiving side decides which messages matter.

**The relayer reads from one network and writes to the other.** It reads Nimiq and writes to the EVM oracle, and it reads the EVM oracle's events and writes to the Nimiq oracle. It holds no funds and never sends a bridge transaction, but it writes to both oracles with their owners' keys. Whoever runs it can therefore write false entries, which would let NIM be minted or released with nothing behind it. If it stops, transfers wait. What the bridge trusts it for is covered in [security and trust](/bridge/security-and-trust#trusted-roles).

### The relayer works differently in each direction

Toward the EVM network, the relayer copies Nimiq macro block headers to the EVM oracle, in order, whether or not anyone is bridging. It submits them at the oracle's [header interval](/bridge/how-it-works/oracles#the-evm-oracle), set when the oracle is deployed.

Toward Nimiq, there are no headers to copy, because Nimiq cannot check an EVM block header. The relayer builds its own record instead. It collects the burns announced through the forwarder into a Merkle tree, and writes the tree's root to the Nimiq oracle whenever a new burn is finalized.

For example, Alice locks 10 NIM on Nimiq, on a bridge whose EVM oracle stores every macro block. Nothing is sent for her lock in particular. About a minute later, the relayer submits the next macro block header, and Alice can mint. Later, Bob burns 5 NIM on the EVM network. This time the burn is what makes the relayer act. Once the EVM network finalizes the burn's block, the relayer adds the burn to its tree and writes the new root to the Nimiq oracle, and Bob can release.

| | **Toward the EVM network** | **Toward Nimiq** |
| --- | --- | --- |
| **What the relayer writes** | Nimiq macro block headers | The root of a Merkle tree over all burns |
| **When** | At the oracle's header interval, always | When a new burn is finalized |
| **What a transfer waits for** | The first stored header at or after its lock | A root that covers its burn |

This difference is behind most of what else differs between [lock and mint](/bridge/how-it-works/lock-and-mint) and [burn and release](/bridge/how-it-works/burn-and-release), including [what has to be trusted](/bridge/security-and-trust).

## What a proof is here

Both directions rely on Merkle proofs. A [Merkle tree](/protocol/storage/merkle-trees) condenses a whole set of accounts or transactions into a single value, its root. An oracle therefore holds one small value per write, and a proof against it still shows that one transaction is part of the larger set. Without this, each network would have to store the other's transactions.

Both directions also end the same way. An oracle slot holds a hash of everything ever written to it, not only the latest value, so the last part of every proof walks from the committed value to what the slot holds now.

## Nimiq to the EVM network

The user sends NIM to the bridge contract on Nimiq, naming the EVM address that receives it, the **destination**. That NIM stays locked. Once the lock is final, a macro block header covering it reaches the EVM oracle through the header feed, and NIM can be minted to the destination against a proof of the lock. The destination authorizes the mint, by sending it or by signing it. From then on, the same amount is spendable on the EVM network and no longer on Nimiq. [Lock and mint](/bridge/how-it-works/lock-and-mint) covers this in full.

## The EVM network to Nimiq

To get the NIM back, the user burns it on the EVM network, naming the Nimiq address that receives it, the **target**. Once the EVM network finalizes the burn's block, the relayer adds the burn to its tree and writes the root to the Nimiq oracle, signed with the oracle owner's key. The locked NIM is then released against a proof of the burn, and the target authorizes the release by signing it. [Burn and release](/bridge/how-it-works/burn-and-release) covers this in full.

## What holds throughout

At every point in a round trip, NIM in circulation on the EVM network is backed 1:1 by NIM locked in the bridge contract, as long as the oracle owners write only true entries and the owner of the EVM bridge contract keeps it connected to the right oracle, lock parser and Nimiq bridge contract. A mint needs proof of a finalized lock, and a release needs proof of a burn, so neither side can run ahead of the other. The checks behind this are listed on [lock and mint](/bridge/how-it-works/lock-and-mint#what-the-contract-checks) and [burn and release](/bridge/how-it-works/burn-and-release#what-the-contract-checks), and [security and trust](/bridge/security-and-trust) covers what anyone can verify independently.
