---
title: Nimiq Proof-of-Stake
description: How Albatross, Nimiq's Proof-of-Stake consensus protocol, produces and finalizes blocks
icon: i-tabler:home
navigation:
  title: Home
  order: 1
---

# Nimiq Proof-of-Stake

Nimiq's Proof-of-Stake blockchain reaches agreement through Albatross, its consensus protocol. Start with its main parts:

:::u-page-grid
  ::::u-page-card
  ---
  title: Blockchain Structure
  description: Everything about micro and macro blocks
  icon: i-nimiq:cubes
  to: /protocol/consensus/block-format
  variant: outline
  ---
  ::::

  ::::u-page-card
  ---
  title: Staking Contract
  description: The repository of data for validators, stakers, and staking
  icon: i-tabler:settings
  to: /protocol/validators/staking-contract
  variant: outline
  ---
  ::::

  ::::u-page-card
  ---
  title: Validators
  description: Explore the pillars of Albatross PoS
  icon: i-nimiq:verified
  to: /protocol/validators/validators
  variant: outline
  ---
  ::::

  ::::u-page-card
  ---
  title: Slots
  description: Learn how slots are assigned to validators
  icon: i-tabler:settings
  to: /protocol/validators/slots
  variant: outline
  ---
  ::::

  ::::u-page-card
  ---
  title: Stakers
  description: Learn about delegation and staking participation
  icon: i-lucide-users
  to: /protocol/validators/stakers
  variant: outline
  ---
  ::::
:::

## What is Albatross?

Albatross is Nimiq's Proof-of-Stake consensus algorithm. It combines single-producer micro blocks, which have probabilistic finality, with macro blocks agreed through Tendermint, a Byzantine fault tolerant (BFT) protocol, which have deterministic finality.

:::u-page-grid
  ::::u-page-card
  ---
  title: 1-Second Blocks
  description: Micro blocks are produced with a target separation of 1 second
  icon: i-nimiq:bolt
  variant: outline
  ---
  ::::

  ::::u-page-card
  ---
  title: Energy Efficient
  description: Reduced power consumption compared to traditional Proof-of-Work blockchain systems
  icon: i-nimiq:eco
  variant: outline
  ---
  ::::

  ::::u-page-card
  ---
  title: Secure
  description: Byzantine fault tolerance under the 3f+1 assumption
  icon: i-nimiq:verified
  variant: outline
  ---
  ::::

  ::::u-page-card
  ---
  title: Scalable
  description: Dynamic validator set with periodic rotation maintains active validator participation
  icon: i-nimiq:cycle
  variant: outline
  ---
  ::::
:::

## Validators and Stakers

[Validators](/protocol/validators/validators) produce the blocks in the Proof-of-Stake consensus mechanism. Albatross assumes that out of 3*f*+1 validators, at most *f* are malicious. This assumption ensures valid and accurate performance of the blockchain, even if up to *f* validators fail to respond or act maliciously. Validators signal their participation by allocating stake, which increases their chances of being elected. The stake amount influences the number of slots assigned to a validator. [Slots](/protocol/validators/slots) determine block producers, with random selection ensuring fairness.

Any node in Nimiq's network can propose to become a validator by staking coins as a deposit. The higher the stake a node has, the higher the chances of being selected to produce blocks and joining the validator list. Validators are selected according to the validator selection rules. Each epoch has 512 slots to produce blocks.

Participants lacking the resources or expertise to become validators can delegate funds as [stakers](/protocol/validators/stakers). Validators produce and validate blocks on behalf of stakers. Validator rewards for stakers are processed off-chain. Stakers do not lose stake when their validator misbehaves. While the validator is deactivated, the delegated stake wins no slots, and while it is jailed, inactive stake cannot be released.

## Blockchain Structure

### Epochs and Batches

The Nimiq PoS blockchain is organized into [epochs and batches](/protocol/consensus/block-format#blockchain-format). An epoch, comprising multiple batches, ends with a closing election macro block. While validators remain constant within an epoch, the election macro block selects new validators for the next epoch.

### Micro Blocks

Produced by selected validators, [micro blocks](/protocol/consensus/block-format#micro-blocks) contain user transactions. A [skip block](/protocol/validators/skip-blocks) may replace a delayed micro block, signed by 2*f*+1 slots in the current epoch.

### Macro Blocks

After a set number of micro blocks, a [macro block](/protocol/consensus/block-format#macro-blocks) finalizes the batch. Randomly proposed by a leader, macro blocks undergo a two-step voting process. Election blocks provide periodic finality, renewing the validator set, while checkpoint blocks retain the validator set.

## Consensus Mechanism

### Tendermint Integration

Albatross uses Tendermint for macro block consensus, ensuring Byzantine fault tolerance. The process involves:

1. **Proposal Phase**: A leader validator proposes a macro block
2. **Pre-vote Phase**: Validators vote on the proposal
3. **Pre-commit Phase**: Validators commit to the final decision
4. **Finality**: 2*f*+1 of the 512 slots must agree for consensus

If a round does not reach agreement, Tendermint starts a new round. The first round has a timeout of 4 seconds, and each following round adds 1 second, giving validators more time to agree.

### Skip Block Protocol

When a validator fails to produce a micro block on time, any validator can produce a skip block. This ensures network continuity and prevents malicious validators from halting the network.

## Dealing with Malicious Behavior

Validators earn rewards for contributions and face [punishments](/protocol/consensus/punishments) for consensus violations, with severity varying by offense type. Minor offenses lead to burned rewards for the late slot and deactivation of the validator. Severe offenses result in a [jail](/protocol/consensus/punishments#jail) state, where the validator, including all slots, is locked for an extended period, with burned rewards and an inability to be re-elected. The jailing period also affects stakers, as they cannot release their inactive stake for the duration of the jailing period.

### Punishment Types

| Offense Type | Consequence | Duration | Validator Status |
|----------------|-------------|----------|------------------|
| **Block Delay** | Slot rewards burned + validator deactivated | Until reactivation | Inactive |
| **Equivocation** | Jail state + all rewards burned | 8 epochs | Fully locked |

## Network Security

:::u-page-grid
  ::::u-page-card
  ---
  title: Liveness
  description: Network continues operating even with f faulty validators
  icon: i-nimiq:nodes
  variant: outline
  ---
  ::::

  ::::u-page-card
  ---
  title: Safety
  description: Consensus cannot be reached on conflicting blocks
  icon: i-nimiq:verified
  variant: outline
  ---
  ::::

  ::::u-page-card
  ---
  title: Finality
  description: Once consensus is reached, it cannot be reversed
  icon: i-tabler:lock
  variant: outline
  ---
  ::::
:::

## Getting Started

Read more about these parts of the protocol:

- **[Block Format](/protocol/consensus/block-format)**: Understand how blocks are structured
- **[Validators](/protocol/validators/validators)**: Learn about becoming a validator
- **[Staking Contract](/protocol/validators/staking-contract)**: The central hub for validator and staker data
- **[Network Sync](/protocol/node-sync)**: Learn about different synchronization methods

## Technical Resources

- **[RPC](/rpc)**: Integrate with the blockchain
- **[Web Client](/web-client)**: Build browser-based applications
