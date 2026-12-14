---
title: Query the Blockchain
icon: i-nimiq:nodes
navigation:
  title: Query the Blockchain
  order: 1
description: Fetch account balances, look up blocks, check transaction status, and query validators, without keys or signing.
---

# Query the Blockchain

Once your client has [established consensus](/web-client/getting-started), you can query the blockchain for account data, blocks, and transactions. All operations in this guide are read-only and need no keys or signing.

The examples below assume you have a connected `client` instance. See [Getting Started](/web-client/getting-started) if you have not set one up yet.

## Fetch an account balance

Every Nimiq address has an associated account. Use `getAccount()` to fetch its current state, including the balance in luna (1 NIM = 100,000 luna).

```js
const account = await client.getAccount('NQ07 0000 0000 0000 0000 0000 0000 0000 0000')

console.log(account.type)    // 'basic', 'vesting', 'htlc', or 'staking'
console.log(account.balance) // balance in luna
```

To fetch multiple accounts in a single call:

```js
const addresses = [
  'NQ07 0000 0000 0000 0000 0000 0000 0000 0000',
  'NQ15 0000 0000 0000 0000 0000 0000 0000 0000',
]
const accounts = await client.getAccounts(addresses)

accounts.forEach((account, i) => {
  console.log(addresses[i], account.balance)
})
```

The accounts are returned in the same order as the addresses.

## Get the current head block

The head block is the most recent block the client knows about.

```js
// Just the height
const height = await client.getHeadHeight()

// Just the hash
const hash = await client.getHeadHash()

// The full block (header only; light clients do not have block bodies)
const block = await client.getHeadBlock()
console.log(block.height, block.hash, block.timestamp)
```

You can also fetch a specific block by hash or height, but only if the client has it in local memory. Light clients do not store historical blocks. See [How the Light Client Works](/web-client/concepts/how-the-light-client-works) for details.

```js
const block = await client.getBlockAt(12345) // throws if not available locally
```

## Look up a transaction

If you know a transaction hash, you can fetch its details:

```js
const tx = await client.getTransaction('abcdef1234567890...')

console.log(tx.sender, tx.recipient, tx.value, tx.state, tx.executionResult)
```

`state: 'confirmed'` means the transaction is finalized, not that it succeeded. Check `executionResult` before reporting the outcome. See [Check transaction status](/web-client/guides/send-transactions#check-transaction-status).

## Query transactions for an address

To get recent transactions involving a specific address:

```js
const transactions = await client.getTransactionsByAddress(
  'NQ07 0000 0000 0000 0000 0000 0000 0000 0000',
)

for (const tx of transactions) {
  console.log(tx.sender, '→', tx.recipient, tx.value, 'luna')
}
```

You can narrow the query with optional parameters:

```js
const transactions = await client.getTransactionsByAddress(
  'NQ07 0000 0000 0000 0000 0000 0000 0000 0000',
  50000,  // sinceBlockHeight: only return transactions from this block onward
  [],     // knownTransactionDetails: transactions you already have
  undefined, // startAt
  10,     // limit: maximum number of transactions to return
)
```

With `knownTransactionDetails`, confirmed transactions you already have are not fetched again. The client verifies included ones again, and re-broadcasts new or pending ones (or marks them expired).

For lightweight receipt data (not fully verified), use `getTransactionReceiptsByAddress()` instead.

## Query validators and stakers

If you are building around staking, you can look up validator and staker data:

```js
// Single validator
const validator = await client.getValidator('NQ07 0000 0000 0000 0000 0000 0000 0000 0000')

// Multiple validators at once
const validators = await client.getValidators([address1, address2])

// Single staker
const staker = await client.getStaker('NQ07 0000 0000 0000 0000 0000 0000 0000 0000')

// Multiple stakers at once
const stakers = await client.getStakers([address1, address2])
```

## Next steps

- [Listen for Events](/web-client/guides/listen-for-events): react to new blocks and transactions in real time
- [Create and Manage Wallets](/web-client/guides/wallets): generate keys to start sending transactions
- [API Reference](/web-client/reference): full method signatures and return types
