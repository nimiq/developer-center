---
title: Bridge
description: How NIM moves between Nimiq and EVM networks.
icon: i-tabler-building-bridge
navigation:
  title: Home
  order: 1
---

# Bridge

::callout{icon="i-tabler-flask" color="warning"}
The bridge runs on the bridge devnet, a Nimiq test network where Nimiq runs bridges to Ethereum Sepolia and Polygon Amoy. Use test funds only. The bridge is still in development and can change significantly.
::

A bridge connects two blockchain networks that have no way of communicating with each other, so that an asset held on one can be used on the other. The Nimiq bridge does this for NIM, connecting Nimiq to EVM networks, the networks that run the Ethereum Virtual Machine. It currently supports Ethereum and Polygon. [Choose your EVM network](/bridge/operating/deploy-a-bridge#choose-your-evm-network) lists what another network needs.

NIM is locked on Nimiq, and the same amount is minted as a token on the EVM network. Burning that token lets the NIM be released on Nimiq again. The NIM itself never leaves Nimiq.

## Why bridge rather than convert

Converting means selling NIM and buying something else, through an exchange or another counterparty. Bridging keeps the NIM: the same amount of the same asset, now usable on a network where it was not usable before. Bridging back returns it.

The locked NIM sit in the bridge contract on Nimiq, and the contract's rules decide when NIM leave it. A release needs proof of a burn and the signature of the address the burn names. [Security and trust](/bridge/security-and-trust) covers what has to be trusted for that.

::callout{icon="i-tabler-info-circle" color="info"}
**NIM on an EVM network is NIM, held somewhere else.** The same asset in a different place, not a second coin. When the network is named, it is NIM on Ethereum or NIM on Polygon. The bridge contract declares the symbol `wNIM`, which is the name a wallet or a block explorer shows, so the reference and the operating guides call it `wNIM` to match the code.
::

## The two contracts

Neither network can read the other's state. A contract on Nimiq cannot see what happened on an EVM network, and a contract on an EVM network cannot see what happened on Nimiq. The bridge closes the gap with two kinds of contracts, one of each on every network it connects.

A **bridge contract** holds the assets and enforces the rules of a transfer. An **oracle contract** holds a record of what happened on the other network, so that contracts on its own network can read it. The oracle on the EVM network also carries messages in the other direction, as [oracles](/bridge/how-it-works/oracles#the-outbound-forwarder) explains.

| | **Bridge contract** | **Oracle contract** |
| --- | --- | --- |
| **What it holds** | The locked NIM | Hashes of the other network's data: Nimiq block hashes on the EVM network, roots of forwarded records on Nimiq |
| **What it does** | Locks, releases, mints and burns | Records what happened on the other network |
| **Who writes to it** | Users, by sending it a transaction | Its owner. Anyone can call the EVM oracle's forwarder, which stores nothing |
| **What it reads** | The oracle contract on its own network | Nothing |

**The bridge** is the whole system, while **the bridge contract** is one specific contract inside it.

Carrying information across the gap is the job of a third piece, the **relayer**. It is an off-chain process that watches both networks and writes into the oracle contracts. It holds no funds, but it writes to both oracles with their owners' keys. Whoever runs it can therefore write false entries, which would let NIM be minted or released with nothing behind it. If it stops, transfers wait. [Trusted roles](/bridge/security-and-trust#trusted-roles) covers what that means, and [the round trip](/bridge/how-it-works/the-round-trip) how all of this is wired together.

## Lock, mint, burn, release

The bridge works on four operations, two in each direction.

**Lock and mint** makes NIM usable on the EVM network. A user locks NIM in the bridge contract on Nimiq, then mints the same amount on the EVM network.

**Burn and release** makes it usable on Nimiq again. A user burns NIM on the EVM network, then releases the NIM from the bridge contract on Nimiq.

The second step of each direction needs proof of the first. That proof is what the oracle contracts exist to make possible.

**A transfer goes from the user's own Nimiq address to the user's own EVM address, or back.** Both directions require the address receiving the funds to authorize the final step, and the ordering rules assume that whoever starts a transfer is the one who completes it, so sending to somebody else through the bridge is not a supported use. Naming an address the user does not control, such as an exchange deposit address, leaves the transfer stuck and the funds unrecoverable.

## The wrapped token

An EVM network has no concept of NIM, so the bridge creates a token that is native to the EVM network, following the same ERC-20 standard as any other asset there, and backs it with NIM locked on Nimiq.

The token is not a separate contract. The bridge contract on the EVM network is itself the token, with the ERC-20 name `WrappedNIM` and the symbol `wNIM`. Every NIM in circulation on the EVM network corresponds to one NIM held in a bridge contract on Nimiq, as long as the oracle owners write only true entries and the owner of the EVM bridge contract keeps it connected to the right oracle, lock parser and Nimiq bridge contract. Minting creates a new token, but not new value, in the way that a cloakroom ticket is newly issued while the coat it stands for is merely being held.

Once minted, it works like any other ERC-20 token. The main difference is that burning it lets the NIM behind it be released.

## Bridge instances

Each bridge is set up for one EVM network when its contracts are created. The Nimiq bridge contract records that network's chain id and how to read its burns, and none of this can change afterward.

Several bridges can exist at once, to different networks or to the same one. Anyone can deploy their own, and bridges deployed by different operators have no connection to each other. Each holds its own locked NIM and issues its own token.

## Where to go next

- [The round trip](/bridge/how-it-works/the-round-trip): how the parts connect, what a proof is here, and how a transfer travels in each direction.
- [Security and trust model](/bridge/security-and-trust): what the bridge assumes, who is trusted for what, and what anyone can check independently.
- [Bridge app](https://lets.bridge.nimiq-devnet.com): bridge NIM in the browser, on the bridges Nimiq runs.
- [Send a transfer](/bridge/operating/send-a-transfer): bridge NIM from the command line, with the bridges Nimiq runs.
- [Deploy a bridge](/bridge/operating/deploy-a-bridge): create and run a new bridge.
- [FAQ](/bridge/faq): short answers about the bridge devnet, transfers and trust.
