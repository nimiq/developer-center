---
icon: i-tabler:gift
navigation:
  title: Rewards
  order: 1
---

# Rewards

Validators lock a fixed deposit of 100'000 NIM to participate in block production. Following consensus rules yields rewards; failing to do so results in [punishments](/protocol/consensus/punishments) and loss of rewards.

Validators receive rewards under these conditions:

- Producing a micro block on time
- Avoiding creating or building on forks
- Voting once per slot for each Tendermint proposal

Validators receive rewards proportional to their total stake. Validators with a higher total stake earn higher rewards. Users who cannot become validators can delegate their NIM to a validator, increasing the validator's total stake and potential rewards. While validators receive their rewards on-chain, they distribute rewards to stakers off-chain. Validators handle the distribution of these rewards according to their arrangements with their stakers.

### Reward distribution

Validators receive rewards to their reward address every batch. However, the distribution of rewards for a batch occurs at the end of the following batch. This delay is necessary to prevent malicious validators from attempting an offense in the last block of a batch. With this delay, there is sufficient time to submit an equivocation proof on the malicious validator.

Rewards can only be paid to a basic account. If a validator's reward address is a vesting contract, an HTLC or the staking contract, its reward is burned.

For minor offenses, such as delaying block production, validators lose the rewards for the affected slot. For severe misbehavior, like equivocations, the rewards for all slots are burned. This also affects stakers, as the validator does not receive rewards for at least 8 epochs if jailed, regardless of any arrangements made with their stakers.

The reward distribution is proportional to the total stake and is evenly distributed per slot. This means a validator with 15 slots receives fewer rewards than one with 50 slots. Also, if a validator with 15 slots delays block production, it will only receive rewards for 14 of its 15 slots, but if it attempts to broadcast a double proposal, it does not receive any rewards for at least 8 epochs.

### Reward calculation

The rewards comprise the coinbase and transaction fees. The coinbase represents the coins printed at the end of each batch, while transaction fees encompass the total fees from transactions within the batch.

In Albatross, both the coinbase and transaction fees fluctuate. In contrast to Bitcoin's fixed coinbase, which decreases by around 50% every four years, our coinbase varies over time as new coins are printed per batch rather than per block.

To calculate the coinbase, we have a formula that predicts the supply at any given time, given three parameters:

- **Genesis supply**: the supply at the genesis block, denoted by *S₀*
- **Total supply**: the final supply of 21 billion NIM, denoted by *S∞*
- **Decay**: a constant that sets how fast the remaining supply is issued, denoted by *d*

The supply formula is the following:

$S(t)=S_\infty-(S_\infty-S_0)\cdot d^{t}$

Additionally, t is the time in milliseconds elapsed since the genesis block. The formula is hard-coded and returns the total supply at that time, in Lunas (1 NIM = 100'000 Lunas).

Essentially, the coinbase is the supply at the timestamp of this macro block minus the supply at the timestamp of the previous macro block. If the batch takes longer than its target of 60 seconds, this amount is reduced, by up to half.
