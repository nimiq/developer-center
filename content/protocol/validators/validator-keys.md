---
icon: i-tabler:key
navigation:
  title: Validator Keys
  order: 4
---

# Validator Keys

Validators hold a set of keys in order to participate in the consensus. Besides a validator address, which serves as the validator’s identifier, validators hold three key pairs: a cold, a warm, and a hot key pair. These keys enable validators to sign several transactions.

A key pair consists of public and private keys, mathematically linked. The private key is used for authentication by the validator, while the corresponding public key is used to validate the authenticity of the validator. Validators use their private key to sign transactions. Then anyone can verify the validity of such a transaction by using the validator's corresponding public key.

For a node to become a validator, it must generate an address and a set of keypairs. Validators also own a fee key from a basic account, which has the sole purpose of paying `automatic_reactivate` transaction fees. To learn how to generate these keys, click [here](/nodes/validators/becoming-a-validator#generating-your-validator-address-and-keys).

The [Schnorr](https://en.wikipedia.org/wiki/Schnorr_signature) signature scheme is used for generating the cold and warm key pairs, providing simplicity and short signatures. The [BLS](https://en.wikipedia.org/wiki/BLS_digital_signature) signature scheme is used for the hot key for signature aggregation and voting efficiency.

## Cold Key

- The validator’s address is derived from the cold public key
- The cold private key is used for the validator to sign create, update, retire and delete transactions

## Warm Key

- The warm public key is stored in the validator as the `signing_key`
- The warm private key is used for the validator to sign reactivate, deactivate and set signal data transactions
- The warm private key is also used for the validator to sign micro blocks, macro block proposals and generate random seeds

## Hot Key

- The hot public key is stored in the validator as the `voting_key`
- The hot private key is used for the validator to vote for macro block proposals and skip blocks

### Why So Many Keys?

Having 3 key pairs for validators adds layers of security and reduces the chance of compromising each key. Validators use their keys to sign blocks, vote for block proposals, and send staking contract transactions.

The terminology of hot, warm, and cold keys outlines how exposed each key is. The hot and warm keys are both loaded by the running validator node and used regularly. On the other hand, the cold key is meant to be kept offline and used less often, making it less susceptible to potential attacks.

The `update` transaction allows the validator to update its keys in case they are compromised. However, the cold key is immutable, and, by extension, so is the validator’s address. A changed signing key or voting key applies only from the next epoch, because the keys of an epoch's validators are fixed at its election. Until then, the node must keep using the old keys.
