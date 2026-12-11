---
icon: i-tabler:grid-dots
changelog: false
secondarySidebar: false
pageFooterLeftText: 'Page inspired by [DovAzencot](https://www.nimiqhub.com/docs/rpc)'
---

# RPC Methods

Explore all available JSON-RPC methods for interacting with the Nimiq blockchain. Each method provides full documentation, parameters, return types, and interactive examples.

Methods that take a wallet address, such as `createBasicTransaction` or `sendStakeTransaction`, sign the transaction inside the node. Import the key with `importRawKey` and unlock it with `unlockAccount` first, or the call fails with `No unlocked wallet with address`. Every wallet address a method takes must be unlocked.

::rpc-methods-grid
::
