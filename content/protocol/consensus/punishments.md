---
icon: i-tabler:alert-triangle
navigation:
  title: Punishments
  order: 4
---

# Punishments

Validators are responsible for ensuring the security and stability of a blockchain network. They are rewarded for participating and punished if they fail to contribute according to the consensus. Misbehaving always results in either losing the rewards or going to jail, where the validator gets locked up for a period and loses the rewards. The types of punishment are divided based on the severity of the misbehavior.

The blockchain deals with misbehavior based on the nature of the offense:

- A delay in block production constitutes a minor offense. In such cases, the rewards of the late slot are burned, and the validator is deactivated unless it reactivates.
- For more severe offenses like forking, double voting, or double proposals, the validator is jailed. All validator slots are deactivated for a set period, and rewards for these slots are burned.

::callout{icon="i-tabler-info-circle" color="info"}
Burned rewards are sent to the burned address: `NQ07 0000 0000 0000 0000 0000 0000 0000 0000`. Note that no one can or will use the funds sent to this address.
::

## Block production delay

A delay in block production is categorized as a minor offense. Such delays can occur due to intentional or unintentional circumstances, such as unexpected internet connectivity issues. Determining the intent behind the delay can be challenging.

Validators hold multiple slots and produce micro blocks with one slot at a time. As a consequence of delaying the block production, rewards for the corresponding slot are burned for the batch. The slot is added to the `punished_slots` set. At the end of each batch, the set is also stored as the previous batch's set, which decides the reward distribution. The slot stays punished, and cannot produce blocks, until its validator is active again at a macro block or the epoch ends.

The penalty also deactivates the validator, starting at the next election block. To keep participating, the validator must send a [reactivate](/protocol/validators/validators#reactivate) transaction, or have `automatic_reactivate` enabled. While delaying block production is not considered a severe misbehavior due to replacing the missing block with a skip block, the rewards for the late slot are burned regardless as a penalty.

A validator is also deactivated, without any offense, when an election block raises the protocol version and the validator did not signal support for the new version. To keep participating, it must send a [reactivate](/protocol/validators/validators#reactivate) transaction.

## Jail

When a validator acts maliciously on purpose, it gets jailed. Getting jailed can happen for a variety of malicious behaviors, including:

- Creating a fork or continuing to produce on a fork
- Making a double proposal on Tendermint
- Casting more than one vote per slot on Tendermint proposals

Any rational validator that witnesses one of these behaviors can report it by including a proof in a micro block. Once the proof that attests to the misbehavior is submitted, the validator is immediately jailed.

As these are more severe offenses that interfere with the blockchain, the consequences are also more severe. When a validator is jailed:

- It is immediately removed from the `active_validators` set, and all its slots are marked as punished in the `punished_slots` set in the staking contract.
- It gets locked for 8 epochs. However, it is required to continue block production until the end of the current batch and vote for Tendermint blocks until the end of the epoch; from thereafter, it is not considered for block production until the locking period ends. The withdrawal lock takes effect immediately upon getting jailed.
- It loses its rewards for the jail period.

The `active_validators` and `punished_slots` sets are updated at every block in the [staking contract](/protocol/validators/staking-contract). However, if a validator is jailed, it is required to produce blocks until the current batch concludes, as it remains included in the validator slot list for that batch. Its slots are no longer considered to produce blocks starting at the next macro block. A validator that deactivates itself with a transaction keeps its slots until the epoch ends, and a validator deactivated by a skip block loses only the penalized slot.

In the context of Tendermint votes, a validator that shifts to inactive or jailed mid-epoch must vote until the end of the epoch. This is because there are no mid-epoch elections to replace the slots of the inactive or jailed validator. Thus, it must participate in the entire epoch's voting process to maintain the necessary validator count for consensus.

Once the validator is out of jail, it moves to the inactive state. Validators with the `automatic_reactivate` feature set to `true` within their configuration will reactivate upon release. Furthermore, even if the validator activates itself right after being released, it will only be considered again to participate in the consensus at the next epoch upon election.

If a validator wants to withdraw its deposit after being released, it must first retire (a separate transaction that cannot be undone) and then delete the validator. The delete is accepted once the validator is not jailed and one epoch has passed since it became inactive. If the validator becomes active again, it must be inactive for a predetermined time to account for possible new misbehaviors.

### Reporting window

There is a reporting window for when validators can submit such proofs: from the block after the offense up to 7'200 blocks (120 batches, about 2 hours) after it. The window is bounded by the transaction validity window.

The reporting window is shorter than the lock-up period, which is the time a deactivated validator must stay inactive before it can delete its account and withdraw its funds. The lock-up period lasts one epoch, counted from the election block at which the validator becomes inactive. This ensures that funds are still locked while an offense can be reported.

### Impact on stakers

Punishments also affect the validator's stakers, as the locking period for the staker's stake aligns with the validator's locking period. Stakers can either maintain their stake with their validator or remove it once the jail period ends if their stake remains inactive.
