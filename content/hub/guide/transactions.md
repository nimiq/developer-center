---
icon: i-tabler:receipt
title: Transaction Methods
description: Request payments, sign transactions, and interact with the blockchain
navigation:
  title: Transactions
  order: 3
---

# Transaction Methods

The Hub API provides several methods for transaction-related operations, from simple payments to complex staking operations.

## checkout()

The `checkout()` method requests a payment from a user. It displays a payment UI, signs the transaction, and automatically broadcasts it to the network.

### Basic Usage

::code-group

```ts [checkout-payment.ts]
const result = await hubApi.checkout({
  appName: 'My Shop',
  recipient: 'NQ07 0000 0000 0000 0000 0000 0000 0000 0000',
  value: 1_000, // 0.01 NIM (in Luna: 1 NIM = 100,000 Luna)
})

console.log('Transaction hash:', result.hash)
console.log('Transaction sent!')
```

::

### Request Options

```ts
interface CheckoutRequest {
  // Required
  appName: string // Name shown to user (keep it short)
  recipient: string // NIM address (human-readable: NQ...)
  value: number // Amount in Luna (1 NIM = 100,000 Luna)

  // Optional
  sender?: string // Pre-select sender address
  forceSender?: boolean // Require specific sender (throws if insufficient balance)
  fee?: number // Transaction fee in Luna (default: 0)
  extraData?: string | Uint8Array // Extra data to include
  validityDuration?: number // Hub setting, 10 to 120 (default: 120). Lower values move the validity window earlier, so the transaction expires sooner
  shopLogoUrl?: string // Square logo, min 146x146px, same origin
  flags?: number // Transaction flags for contract creation
  recipientType?: number // Account type for contract creation
}
```

### Response

```ts
interface SignedTransaction {
  hash: string // Transaction hash (hex)
  serializedTx: string // Serialized signed transaction (hex)

  raw: {
    signerPublicKey: Uint8Array
    signature: Uint8Array
    sender: string // Human-readable address
    senderType: number
    recipient: string
    recipientType: number
    value: number // Luna
    fee: number // Luna
    validityStartHeight: number
    extraData: Uint8Array
    flags: number
    networkId: number
  }
}
```

### Example: E-commerce Checkout

::code-group

```ts [process-checkout.ts]
async function processCheckout(orderId: string, totalNim: number) {
  try {
    const result = await hubApi.checkout({
      appName: 'Acme Store',
      recipient: 'NQ07 ACME STOR E000 0000 0000 0000 0000 0000',
      value: totalNim * 100000, // Convert NIM to Luna
      extraData: `Order #${orderId}`, // Include order reference
      shopLogoUrl: `${window.location.origin}/logo-square.png`, // full URL on your own origin
    })

    // Transaction is already broadcast by Hub
    await confirmOrder(orderId, result.hash)
    showSuccessMessage('Payment complete!')

    return result
  }
  catch (error) {
    // Closing the popup rejects with a string, other failures with an Error
    const reason = typeof error === 'string' ? error : (error as Error).message
    if (reason === 'CANCELED' || reason === 'Connection was closed') {
      showMessage('Payment cancelled')
    }
    else {
      showError('Payment failed')
    }
    throw error
  }
}
```

::

### Setting Fees

::code-group

```ts [checkout-with-fee.ts]
// Standard transaction (no fee required on Nimiq)
await hubApi.checkout({
  appName: 'My App',
  recipient: recipientAddress,
  value: 1000000,
  fee: 0, // Default
})

// Custom fee (optional, for faster processing)
await hubApi.checkout({
  appName: 'My App',
  recipient: recipientAddress,
  value: 1000000,
  fee: 1380, // Small fee for prioritization
})
```

::

## signTransaction()

Unlike `checkout()`, the `signTransaction()` method signs a transaction but does **not** broadcast it. Use this when you want to submit the transaction yourself or sign offline.

### Differences from checkout()

- **Requires `sender` address** - Must specify who is sending
- **Requires `validityStartHeight`** - Must specify starting block height
- **Does not broadcast** - You handle submission to the network
- **Different UI** - Focused on signing, not payment flow

### Basic Usage

::code-group

```ts [sign-transaction.ts]
const currentHeight = await getCurrentBlockHeight() // Get from RPC or Web Client

const result = await hubApi.signTransaction({
  appName: 'My App',
  sender: 'NQ07 USER ADDR ESS0 0000 0000 0000 0000 0000',
  recipient: 'NQ07 DEST ADDR ESS0 0000 0000 0000 0000 0000',
  value: 1000000,
  validityStartHeight: currentHeight,
})

// Now broadcast it yourself
await client.sendTransaction(result.serializedTx)
```

::

### Request Options

```ts
interface SignTransactionRequest {
  // Required
  appName: string
  sender: string // Must specify sender address
  recipient: string
  value: number // Luna
  validityStartHeight: number // Current or future block height

  // Optional
  fee?: number
  extraData?: string | Uint8Array
  flags?: number
  recipientType?: number
}
```

::callout{icon="i-tabler-alert-triangle" color="warning"}
**Validity Window**

Transactions are valid from 60 blocks before `validityStartHeight` until 7,200 blocks after it (120 batches of 60 blocks). A transaction whose `validityStartHeight` is further in the future is rejected.
::

### Example: Offline Signing

::code-group

```ts [offline-signing.ts]
import { Client, ClientConfiguration } from '@nimiq/core'

// 1. Prepare transaction details offline
const txDetails = {
  appName: 'Offline Wallet',
  sender: userAddress,
  recipient: destinationAddress,
  value: 5000000,
  validityStartHeight: 123456, // Get from last known height
}

// 2. Sign with Hub (can be done offline if Hub is available locally)
const signedTx = await hubApi.signTransaction(txDetails)

// 3. Store or display serialized transaction
console.log('Signed transaction:', signedTx.serializedTx)
localStorage.setItem('pending-tx', signedTx.serializedTx)

// 4. Later, when online, broadcast it
const client = await Client.create(new ClientConfiguration().build())
await client.waitForConsensusEstablished()
await client.sendTransaction(signedTx.serializedTx)
```

::

> **Note:** This example uses the [Nimiq Web Client](/web-client) (`@nimiq/core`) to broadcast the signed transaction.

## signStaking()

`signStaking()` is a low-level helper: you prepare one or more staking transactions, the Hub has the user approve them,
and the Keyguard returns signed transactions. The method does **not** build transactions for you. Use
[`@nimiq/core`](/web-client)'s staking helpers or the [RPC client](/rpc) to assemble the unsigned transactions first.

```ts
interface SignStakingRequest extends BasicRequest {
  senderLabel?: string
  recipientLabel?: string
  transaction: Uint8Array | Uint8Array[]
  validatorAddress?: string // required for some types, for example add-stake, set-active-stake, retire-stake and remove-stake
  fromValidatorAddress?: string
  validatorImageUrl?: string
  fromValidatorImageUrl?: string
  amount?: number // required for set-active-stake, retire-stake and update-staker
}
```

Workflow:
1. Build the desired staking transaction(s) with [`@nimiq/core`](/web-client) (for example with
   `Nimiq.TransactionBuilder`, such as `newCreateStaker()` or `newAddStake()`).
2. Serialize each transaction to a `Uint8Array` via `.serialize()`.
3. Pass the bytes to `hubApi.signStaking({ appName, transaction, validatorAddress })`. A `newAddStake()` transaction
   identifies the staker but not the validator, so the Keyguard rejects it without `validatorAddress`.
4. Submit every signed transaction returned by the Hub to the network using your [JSON-RPC client](/rpc).

::code-group

```ts [sign-staking.ts]
const unsignedTx = buildStakeTransaction(/* staking payload */) // returns Uint8Array

const signed = await hubApi.signStaking({
  appName: 'Validator Console',
  transaction: unsignedTx,
  validatorAddress: 'NQ07 0000 0000 0000 0000 0000 0000 0000 0000', // the validator the user stakes with
})

for (const tx of signed) {
  await client.sendTransaction(tx.serializedTx)
}
```

::

Because staking operations can require multiple chained transactions, the Hub always returns an array. Many cases (like
simple stake/unstake) contain a single item.

## signMessage()

Sign arbitrary messages for authentication or proof-of-ownership.

### Basic Usage

::code-group

```ts [sign-message.ts]
const result = await hubApi.signMessage({
  appName: 'My App',
  message: 'Sign in to My App',
})

console.log('Signed by:', result.signer)
console.log('Signature:', result.signature)
console.log('Public key:', result.signerPublicKey)
```

::

### Request Options

```ts
interface SignMessageRequest {
  appName: string
  message: string | Uint8Array // UTF-8 string or binary data
  signer?: string // Pre-select address (optional)
}
```

### Response

```ts
interface SignedMessage {
  signer: string // Human-readable address
  signerPublicKey: Uint8Array // Public key of signer
  signature: Uint8Array // Signature bytes
}
```

### Message Prefixing

To prevent signing malicious transaction data, the Keyguard **automatically prefixes** all messages before signing:

```js
// What actually gets signed:
sign(sha256(`\x16Nimiq Signed Message:\n${byteLength}${message}`)) // byteLength: the message's length in bytes (UTF-8)
```

The prefix `\x16Nimiq Signed Message:\n` (23 bytes) and the message's byte length ensure the signed data cannot be mistaken for a valid transaction.

### Verifying Signatures

To verify a signed message using the [Nimiq Web Client](/web-client):

::code-group

```ts [verify-with-web-client.ts]
import { BufferUtils, Hash, PublicKey, Signature } from '@nimiq/core'

function verifySignedMessage(
  message: string,
  signature: Uint8Array,
  publicKey: Uint8Array,
): boolean {
  const sig = Signature.deserialize(signature)
  const pubKey = new PublicKey(publicKey)

  // Recreate the prefixed message; the length is in bytes, not characters
  const prefix = '\x16Nimiq Signed Message:\n'
  const byteLength = new TextEncoder().encode(message).length
  const dataBytes = BufferUtils.fromUtf8(prefix + byteLength + message)
  const hash = Hash.computeSha256(dataBytes)

  return pubKey.verify(sig, hash)
}
```

```ts [Custom Implementation]
import { sha256 } from '@noble/hashes/sha256'

function verifySignedMessage(
  message: string,
  signature: Uint8Array,
  publicKey: Uint8Array,
): boolean {
  const prefix = '\x16Nimiq Signed Message:\n'
  const encoder = new TextEncoder()
  // The length is in bytes, not characters
  const byteLength = encoder.encode(message).length
  const dataBytes = encoder.encode(prefix + byteLength + message)
  const hash = sha256(dataBytes)

  // Use your signature verification library
  return verifyEd25519Signature(signature, hash, publicKey)
}
```

::

### Example: Authentication Flow

A valid signature only proves that the sender holds the private key for the public key they sent. The server below adds two checks. It accepts only a challenge it issued, and only once, so an old signature cannot be replayed. It also derives the address from the public key instead of trusting an address sent by the client.

::code-group

```ts [sign-in-authentication.ts]
// 1. User clicks "Sign In"
async function signIn() {
  try {
    // Get a challenge from your server; not awaited, so the popup opens right away
    const challenge = fetch('/api/auth/challenge', { method: 'POST' })
      .then(response => response.json())
      .then(data => data.challenge as string)

    const result = await hubApi.signMessage(
      challenge.then(c => ({ appName: 'My App', message: `Sign in to My App\nChallenge: ${c}` })),
    )

    // 2. Send to server for verification
    const response = await fetch('/api/auth/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        signature: Array.from(result.signature),
        publicKey: Array.from(result.signerPublicKey),
        challenge: await challenge,
      }),
    })

    if (!response.ok)
      throw new Error('Verification failed')

    const { token } = await response.json()

    // 3. Store auth token
    localStorage.setItem('authToken', token)
    navigateTo('/dashboard')
  }
  catch (error) {
    showError('Sign in failed')
  }
}
```

```ts [auth-server.ts]
// Server-side verification (Node.js)
import { randomBytes } from 'node:crypto'
import { PublicKey } from '@nimiq/core'

const openChallenges = new Set<string>() // In production, store challenges with an expiry

app.post('/api/auth/challenge', (req, res) => {
  const challenge = randomBytes(32).toString('hex')
  openChallenges.add(challenge)
  res.json({ challenge })
})

app.post('/api/auth/verify', (req, res) => {
  const { signature, publicKey, challenge } = req.body

  // Accept only a challenge this server issued, and only once
  if (!openChallenges.delete(challenge))
    return res.status(401).json({ error: 'Unknown or used challenge' })

  const message = `Sign in to My App\nChallenge: ${challenge}`

  // verifySignedMessage() from Verifying Signatures above
  if (!verifySignedMessage(message, signature, publicKey))
    return res.status(401).json({ error: 'Invalid signature' })

  // The address comes from the key that signed, not from the request
  const address = new PublicKey(publicKey).toAddress().toUserFriendlyAddress()
  res.json({ token: generateJWT({ address }) })
})
```

::

## chooseAddress()

Let users select one of their addresses to provide to your app. **Not for authentication** (use `signMessage()` instead).

### Basic Usage

::code-group

```ts [choose-address.ts]
const result = await hubApi.chooseAddress({
  appName: 'My App',
})

console.log('Address:', result.address)
console.log('Label:', result.label)
```

::

### Request Options

```ts
interface ChooseAddressRequest {
  appName: string // Only required field
}
```

### Response

```ts
interface ChooseAddressResult {
  address: string // Human-readable address (NQ...)
  label: string // Address label/name
}
```

::callout{icon="i-tabler-alert-triangle" color="warning"}
**Not for Authentication**

`chooseAddress()` does **not** prove the user owns the address. Anyone can provide any address. For authentication, use `signMessage()` instead.
::

### Example: Receiving Address

::code-group

```ts [get-receiving-address.ts]
async function getReceivingAddress() {
  try {
    const result = await hubApi.chooseAddress({
      appName: 'My Exchange',
    })

    // Show deposit address to user
    showDepositAddress(result.address, result.label)

    return result.address
  }
  catch (error) {
    showError('No address selected')
  }
}
```

::

## Method Comparison

| Method | Broadcasts? | Requires Sender? | Requires Height? | Use Case |
|--------|------------|------------------|------------------|----------|
| `checkout()` | ✅ Yes | ❌ No | ❌ No | Simple payments, e-commerce |
| `signTransaction()` | ❌ No | ✅ Yes | ✅ Yes | Offline signing, custom submission |
| `signStaking()` | ❌ No | ✅ Yes | ✅ Yes | Validator operations |
| `signMessage()` | N/A | ❌ No | N/A | Authentication, proof-of-ownership |
| `chooseAddress()` | N/A | N/A | N/A | Get user's address (no proof) |

## Luna vs NIM

All transaction values in the Hub API are specified in **Luna** (the smallest unit):

::code-group

```ts [convert-currency.ts]
// Conversion helper
function nimToLuna(nim: number): number {
  return Math.round(nim * 100000)
}

function lunaToNim(luna: number): number {
  return luna / 100000
}

// Usage
await hubApi.checkout({
  appName: 'My App',
  recipient: address,
  value: nimToLuna(1.5), // 1.5 NIM = 150,000 Luna
})
```

::

## Next Steps

- Learn about [Account Management](/hub/guide/accounts)
- Explore [Advanced Features](/hub/guide/advanced) (Cashlinks, Swaps, Multi-chain)
- See [Starter Template](https://github.com/onmax/nimiq-starter/tree/main/starters/hub-api-ts)
- Check the complete [API Reference](/hub/api-reference)
