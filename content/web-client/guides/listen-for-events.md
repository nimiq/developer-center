---
title: Listen for Events
icon: i-nimiq:bolt
navigation:
  title: Listen for Events
  order: 2
description: Subscribe to new blocks, track transactions for specific addresses, and monitor consensus and peer changes in real time.
---

# Listen for Events

The Web Client can notify your application when things happen on the blockchain: new blocks, incoming transactions, peer changes, and consensus state transitions. All listeners are asynchronous and return a numeric handle you can use to unsubscribe later.

The examples below assume you have a connected `client` instance. See [Getting Started](/web-client/getting-started) if you have not set one up yet.

## Listen for new blocks

`addHeadChangedListener` fires on every blockchain event: a block extends the chain, a macro block is finalized, the chain is rebranched, a fork block is stored without being adopted (reason `stored`, with an empty adopted list), or the protocol is upgraded (reason `protocol-upgrade`). A macro block fires more than once: first as `extended` (or `rebranched`), then as `finalized` or `epoch-finalized`. An election block that upgrades the protocol also fires `protocol-upgrade` in between. The callback receives the block hash, the reason, and arrays of reverted and adopted blocks (relevant during chain reorganizations).

```js
const handle = await client.addHeadChangedListener((hash, reason, revertedBlocks, adoptedBlocks) => {
  console.log('New head:', hash, 'reason:', reason)
  console.log('Adopted:', adoptedBlocks.length, 'Reverted:', revertedBlocks.length)
})
```

This is useful for updating UI state, refreshing balances, or triggering background work whenever the chain advances.

## Track transactions for an address

`addTransactionListener` fires when a transaction involving any of the provided addresses is included in the blockchain. The callback receives the full transaction details.

```js
const handle = await client.addTransactionListener(
  (transaction) => {
    console.log('Transaction:', transaction.sender, '→', transaction.recipient)
    console.log('Value:', transaction.value, 'luna')
  },
  ['NQ07 0000 0000 0000 0000 0000 0000 0000 0000'], // addresses to watch
)
```

You can watch multiple addresses at once by passing them all in the array. The listener fires for both incoming and outgoing transactions.

## Monitor consensus state

`addConsensusChangedListener` fires when consensus is established or lost. While there is no consensus, it also fires each time a peer joins or leaves: `syncing` when the client has peers, `connecting` when it has none. Use this to show connection status in your UI or to pause operations that depend on an up-to-date chain view. The listener receives `connecting`, `syncing`, or `established`.

```js
const handle = await client.addConsensusChangedListener((state) => {
  console.log('Consensus state:', state)
})
```

See [How the Light Client Works](/web-client/concepts/how-the-light-client-works#consensus) for what "consensus established" means for a light client.

## Track peer changes

`addPeerChangedListener` fires when peers connect or disconnect. Useful for monitoring network health.

```js
const handle = await client.addPeerChangedListener((peerId, reason, peerCount, peerInfo) => {
  console.log('Peer', peerId, reason, 'total peers:', peerCount)
})
```

## Remove a listener

Every `add*Listener` method returns a numeric handle. Pass it to `removeListener()` to unsubscribe:

```js
const handle = await client.addHeadChangedListener((hash) => {
  console.log('New head:', hash)
})

// Later, when you no longer need the listener:
await client.removeListener(handle)
```

## Next steps

- [Create and Manage Wallets](/web-client/guides/wallets): generate keys to start signing transactions
- [Send Transactions](/web-client/guides/send-transactions): build and broadcast NIM transfers
- [API Reference](/web-client/reference): full callback signatures and return types
