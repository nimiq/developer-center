---
icon: i-tabler:calendar
navigation:
  title: Slots
  order: 1
---

# Slots

Validators are selected from the validator set to integrate the following validator list based on their total stake. Validators with a higher total stake increase their chances of being selected for the upcoming epoch. At the end of an epoch, the block leader proposes a new validator list in the election macro block, including the group of validators eligible to participate in the consensus.

Upon selection, validators are assigned a certain number of slots, which serve as the means to produce blocks. The allocation of slots to a validator depends on its total stake: its deposit plus the active stake that stakers delegate to it. Validators participate in the consensus process by producing micro blocks, proposing and voting for macro blocks, attesting to malicious behavior from other validators, and thus ensuring an agreement on the current blockchain state.

Validators use their slots in the following way:

- One slot is used to produce one micro block
- One slot is used to propose a macro block
- All validators’ slots are used to vote for a macro block proposal or a [skip block](/protocol/validators/skip-blocks)

| Validator address | Validator keys | Range of slots (end excluded) |
| --- | --- | --- |
| Validator 1 | keys 1 | (0, 25) |
| Validator 2 | keys 2 | (25, 85) |
| Validator 3 | keys 3 | (85, 150) |
| Validator 4 | keys 4 | (150, 255) |
| Validator 5 | keys 5 | (255, 305) |
| Validator 6 | keys 6 | (305, 322) |
| Validator 7 | keys 7 | (322, 362) |
| Validator 8 | keys 8 | (362, 437) |
| Validator 9 | keys 9 | (437, 482) |
| Validator 10 | keys 10 | (482, 512) |

The slot ranges stay fixed for the whole epoch. Which slot produces each block is drawn using the VRF entropy of the previous block, so nobody can know the producer of the next block before the previous block exists. The same validator may end up producing three consecutive blocks if the range is extensive. For instance, based on the above figure, if slots 151, 170, and 237 were chosen to produce the following three blocks, the resulting range would correspond to validator 4.

Note that whether a validator signs a block with slot x or y, it uses its validator key. Validators do not have keys per slot but keys per validator.

## Validators List Selection

The list of validators for the next epoch is initially chosen in the election block that closes the previous epoch. The block leader generates this list using entropy from the VRF seed of the election block itself. The new list contains the validators for the new epoch, along with the distribution of slots for each validator, given a range.

## Slot Owner Selection

Subsequently, to select the producer of each micro block, the entropy of the VRF seed of the previous block is used to draw one of the slots that are not punished. The owner of that slot in the epoch's validator list produces the block.

## Random Seed Generation

The VRF seed serves two purposes for validator selection: providing the randomness needed to select validators based on their stake and determining the slot owners for block production. The initial random seed is generated from an external source at the genesis block. Subsequently, for generating random seeds for subsequent blocks, the protocol relies on the [VXEDdSA](https://www.signal.org/docs/specifications/xeddsa/#vxeddsa) algorithm implemented as a verifiable random function. In addition to producing and proposing blocks, validators are also responsible for generating the random seed included in every block. The random seed from the election macro block is used to generate the validator list for the epoch, while the random seed from the previous block is used to select the slot that produces each micro block.
