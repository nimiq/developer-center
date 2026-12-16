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

The bridge devnet is a separate Nimiq test network for the bridge, connected to Ethereum Sepolia and Polygon Amoy. It runs the bridge code before that code reaches the public Nimiq testnet, so expect it to change significantly as it is tested. Nimiq runs the [relayers](/protocol/glossary#relayer), the off-chain programs that carry data between Nimiq and each EVM network. [How it works](/bridge/how-it-works/the-round-trip) explains the parts and how a transfer travels.

### Can I bridge real NIM?

No. The bridge devnet uses test NIM, which has no value, and it is not connected to the Nimiq mainnet. The NIM you bridge to Sepolia or Amoy is test NIM as well.

### Is NIM on Ethereum or Polygon a different token? What is `wNIM`?

It is the same NIM, not a second coin. `wNIM` and `WrappedNIM` are the names the code uses for NIM on an EVM network. The bridge contract there is itself the token and declares them as its ERC-20 symbol and name, so wallets and explorers show `wNIM` too. Every `wNIM` is backed by one NIM locked in the bridge contract on Nimiq, and burning it releases that NIM. [The wrapped token](/bridge#the-wrapped-token) covers it in full.

## Getting started

### What do I need to start?

You need test NIM on the bridge devnet, and Sepolia ETH or Amoy POL to pay gas on the EVM network. You can bridge through the web interface, [LINK TO THE WEB INTERFACE]. Or you can use the command line, following the steps of [send a test transfer](/bridge/operating/run-a-relayer#_5-send-a-test-transfer) with the bridge devnet's contract addresses and relayer API, [CONTRACT ADDRESSES AND RELAYER API URL].

### Where do I get test NIM, Sepolia ETH and Amoy POL?

Test NIM for the bridge devnet comes from [LINK TO THE BRIDGE DEVNET FAUCET]. Sepolia ETH comes from the [Google Cloud Sepolia faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia), and Amoy POL from the [Polygon support Discord](https://discord.gg/polygon-support-635865020172861441).

### Do I need to run my own node?

Not to use the web interface, [LINK TO THE WEB INTERFACE]. The command-line steps need a Nimiq node on the bridge devnet, built from the `albatross-next-devnet` branch of [core-rs-albatross](https://github.com/nimiq/core-rs-albatross), with the network set to `dev-albatross` and the bridge devnet's seed nodes, [SEED NODE ADDRESSES]. [Configure the node](/bridge/operating/deploy-a-bridge#configure-the-node) shows the settings for the testnet, which differ only in these values.

## Using the bridge

### How long does a transfer take?

To Polygon, about a minute or two. To Ethereum, up to 12 hours, 6 on average, because, to save gas, the bridge updates Ethereum with Nimiq's latest block only about twice a day. Back to Nimiq, a transfer waits until the EVM network makes the burn final, which takes seconds on Polygon and about 15 to 20 minutes on Ethereum Sepolia. [Choose your EVM network](/bridge/operating/deploy-a-bridge#choose-your-evm-network) compares the two.

### Can I bridge to someone else's address or to an exchange?

No. The receiving address has to authorize the mint or the release, so bridge to an address you control, then send the NIM normally on the network it arrived on. An exchange deposit address cannot authorize a mint, so NIM locked for one can never be minted. [What the user is responsible for](/bridge/security-and-trust#what-the-user-is-responsible-for) lists the other rules.

### What happens if I redeem late?

Nothing is lost. A transfer can still be redeemed long after the lock or the burn, because its proof [never expires](/bridge/how-it-works/oracles#proofs-grow-and-nothing-is-discarded). The proof only grows longer, so the later you mint, the more gas it costs.

### What happens if the relayer stops?

Transfers wait. Locks and burns are still accepted, and they complete once the relayer catches up. After a long stop on an oracle that stores every macro block, as on Polygon, locks made before the stop that are not yet minted may never be minted. [If the relayer or an owner stops](/bridge/security-and-trust#if-the-relayer-or-an-owner-stops) explains why.

## Trust and safety

### Who do I have to trust, and how can I check them?

You trust the oracle owners to attest real Nimiq headers and honest roots of burns, and the owner of the EVM bridge contract to configure it correctly. The relayer is trusted only to keep running. Every value an oracle owner attests can be recomputed from public chain data, and the [oracle verifier](/bridge/operating/oracle-verifier) does that for you. [Trusted roles](/bridge/security-and-trust#trusted-roles) lists each role and the worst it could do.

### Has the bridge been audited? Is there a bug bounty?

No. The bridge devnet is where the bridge is tested and hardened, so use test funds only. An audit comes at a later step, and findings on the bridge devnet are not part of a bug bounty program.

## Taking part

### How do I report a bug or a problem in the docs?

Open a GitHub issue, [LINK TO THE ISSUE TEMPLATE]. Report code issues in [interoperability](https://github.com/nimiq/interoperability) or [core-rs-albatross](https://github.com/nimiq/core-rs-albatross), and docs issues in [developer-center](https://github.com/nimiq/developer-center). Include the network, the transaction hashes and the step where it went wrong.

### Can I build on the bridge?

Yes. `wNIM` is an ordinary ERC-20 token, and wallets and explorers can follow burns through the bridge contract's `TokensBurned` event. Any contract on the EVM network can use the EVM oracle to [prove a Nimiq transaction](/bridge/how-it-works/oracles#beyond-the-bridge), and the relayer [serves the proofs](/bridge/reference/relayer#api) a release needs. On the bridge devnet, contracts and interfaces can still change.

### What comes after the bridge devnet?

The bridge moves to the public Nimiq testnet next, and then to mainnet with a Nimiq protocol upgrade. Follow the [Nimiq blog](https://www.nimiq.com/blog/), [X](https://x.com/nimiq) and [Telegram](https://t.me/nimiq) for updates.
