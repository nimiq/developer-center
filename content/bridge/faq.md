---
title: Bridge FAQ
description: Short answers about the bridge devnet, transfers, trust and taking part.
icon: i-tabler-help-circle
navigation:
  title: FAQ
  order: 7
---

# Frequently asked questions

## General

### What is the bridge devnet?

The bridge devnet is a separate Nimiq test network for the bridge. Nimiq runs bridges from it to Ethereum Sepolia and Polygon Amoy. It runs the bridge code before the public Nimiq testnet does, so expect it to change as it is tested. Nimiq runs its [relayers](/protocol/glossary#relayer), the programs that carry data between Nimiq and each EVM network. [How it works](/bridge/how-it-works/the-round-trip) explains how a transfer travels.

### Can I bridge real NIM?

No. The bridge devnet uses test NIM, which has no value, and it is not connected to the Nimiq mainnet. The NIM you bridge to Sepolia or Amoy is test NIM as well.

### Is NIM on Ethereum or Polygon a different token? What is `wNIM`?

It is the same NIM, not a second coin. On an EVM network, NIM is an ERC-20 token with the symbol `wNIM` and the name `WrappedNIM`. Each one is backed by one NIM locked in the bridge contract on Nimiq, as long as the bridge's [owners are honest](/bridge/security-and-trust#trusted-roles). Burning it lets you release that NIM on Nimiq. [The wrapped token](/bridge#the-wrapped-token) covers it in full.

## Getting started

### What do I need to start?

You need test NIM on the bridge devnet, and Sepolia ETH or Amoy POL to pay gas on the EVM network. You can bridge in the [bridge app](https://lets.bridge.nimiq-devnet.com). Or you can use the command line, following [send a transfer](/bridge/operating/send-a-transfer), which lists the bridges Nimiq runs.

### Where do I get test NIM, Sepolia ETH and Amoy POL?

Test NIM for the bridge devnet comes from its faucet, 110,000 NIM per address every 24 hours. [Send a transfer](/bridge/operating/send-a-transfer#_2-prepare-a-nimiq-account) has the command. Sepolia ETH comes from the [Google Cloud Sepolia faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia), and Amoy POL from the [Polygon support Discord](https://discord.gg/polygon-support-635865020172861441).

### Do I need to run my own node?

Not to use the [bridge app](https://lets.bridge.nimiq-devnet.com). The command-line steps need your own Nimiq node on the bridge devnet. [Set up](/bridge/operating/set-up) says how to set it up. The bridge devnet has no block explorer, so your node is also how you look up Nimiq transactions.

## Using the bridge

### How long does a transfer take?

Toward the EVM network, a transfer waits for the next Nimiq block header the bridge stores there. How often that happens is set for each bridge: about once an hour on the Polygon Amoy bridge, and about every 12 hours, at each election block, on the Ethereum Sepolia bridge. Back to Nimiq, a transfer waits until the EVM network makes the burn final, which takes about half a minute on Polygon Amoy and about 15 to 20 minutes on Ethereum Sepolia.

### Can I bridge to someone else's address or to an exchange?

No. The receiving address has to authorize the mint or the release, so bridge to an address you control, then send the NIM normally on the network it arrived on. An exchange deposit address cannot authorize a mint, so NIM locked for one can never be minted. [What the user is responsible for](/bridge/security-and-trust#what-the-user-is-responsible-for) lists the other rules.

### What happens if I redeem late?

A transfer can usually still be redeemed long after the lock or the burn, because its proof [does not expire](/bridge/how-it-works/oracles#proofs-grow-and-nothing-is-discarded). A late mint can cost more gas, because its proof grows over time. Redeeming soon is still safer. If the operator replaces the EVM oracle or withdraws the Nimiq oracle in the meantime, a transfer that was not yet redeemed may no longer be redeemable. [If the relayer or an owner stops](/bridge/security-and-trust#if-the-relayer-or-an-owner-stops) explains when.

### What happens if the relayer stops?

Transfers wait. Locks and burns are still accepted, and they complete once the relayer catches up. After a very long stop, the bridge can need a new oracle, and some locks and burns that were not yet redeemed may then never be. [If the relayer or an owner stops](/bridge/security-and-trust#if-the-relayer-or-an-owner-stops) explains why.

## Trust and safety

### Who do I have to trust, and how can I check them?

You trust the oracle owners to attest real Nimiq headers and honest roots of forwarded records, and the owner of the EVM bridge contract to configure it correctly. The relayer signs with both oracle owner keys, so whoever runs it has the oracle owners' powers. Every value an oracle owner attests can be recomputed from public chain data, and the [oracle verifier](/bridge/operating/oracle-verifier) does that for you. [Trusted roles](/bridge/security-and-trust#trusted-roles) lists each role and the worst it could do.

### Has the bridge been audited? Is there a bug bounty?

No. Findings on the bridge devnet are not part of a bug bounty program.

## Taking part

### How do I report a bug or a problem in the docs?

Report a security vulnerability privately to [security@nimiq.com](mailto:security@nimiq.com), not in a public issue. For anything else, open a GitHub issue: code issues in [bridge](https://github.com/nimiq/bridge) or [core-rs-albatross](https://github.com/nimiq/core-rs-albatross), and docs issues in [developer-center](https://github.com/nimiq/developer-center). Include the network, the transaction hashes and the step where it went wrong.

### Can I build on the bridge?

Yes. `wNIM` is an ordinary ERC-20 token, and wallets and explorers can follow burns through the bridge contract's `TokensBurned` event. Any contract on the EVM network can use the EVM oracle to [prove a Nimiq transaction](/bridge/how-it-works/oracles#beyond-the-bridge), and the relayer [serves the proofs](/bridge/reference/relayer#api) a release needs. On the bridge devnet, contracts and interfaces can still change.

### What comes after the bridge devnet?

The bridge moves to the public Nimiq testnet next, and then to mainnet with a Nimiq protocol upgrade. Follow the [Nimiq blog](https://www.nimiq.com/blog/), [X](https://x.com/nimiq) and [Telegram](https://t.me/nimiq) for updates.
