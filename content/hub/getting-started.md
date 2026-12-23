---
icon: i-tabler:rocket
title: Getting Started
description: Install the Nimiq Hub API, initialize it, and make your first request.
navigation:
  title: Getting Started
  order: 2
---

# Getting Started

Get started with the Nimiq Hub API in three steps: install the client, initialize it, and make your first request.

## Quick Start

**Try the live demo:** [hub-api-ts.vercel.app](https://hub-api-ts.vercel.app/)

Or clone the starter template:

```bash
npx degit onmax/nimiq-starter/starters/hub-api-ts my-nimiq-app
cd my-nimiq-app && pnpm install && pnpm dev
```

[View source on GitHub](https://github.com/onmax/nimiq-starter/tree/main/starters/hub-api-ts)

## Installation

### CDN (Recommended for Prototyping)

The fastest way to get started is using the CDN:

```html
<script src="https://cdn.jsdelivr.net/npm/@nimiq/hub-api@latest/dist/standalone/HubApi.standalone.umd.js"></script>
```

For production, pin to a specific version for stability:

```html
<script
  src="https://cdn.jsdelivr.net/npm/@nimiq/hub-api@VERSION/dist/standalone/HubApi.standalone.umd.js"
  integrity="sha256-HASH"
  crossorigin="anonymous">
</script>
```

Replace `VERSION` with the release you tested and `HASH` with the SHA-256 SRI hash of that file.

### NPM (Recommended for Production)

For modern JavaScript projects:

::code-group

```bash [pnpm]
pnpm add @nimiq/hub-api
```

```bash [npm]
npm install @nimiq/hub-api
```

```bash [yarn]
yarn add @nimiq/hub-api
```

::

Then import in your code:

```ts
// ES Module
import HubApi from '@nimiq/hub-api'

// CommonJS
const HubApi = require('@nimiq/hub-api')
```

## Initialization

Create a Hub API instance by specifying the Hub endpoint:

```ts
// For mainnet
const hubApi = new HubApi('https://hub.nimiq.com')

// For testnet
const hubApi = new HubApi('https://hub.nimiq-testnet.com')

// For local development
const hubApi = new HubApi('http://localhost:8080')
```

**Automatic endpoint selection:** If you do not provide an endpoint, the Hub API automatically selects based on your domain (`*.nimiq.com` → mainnet, `*.nimiq-testnet.com` → testnet, others → localhost).

## Making Your First Request

All Hub API methods are asynchronous and return promises. They must be called within a user action (like a click) to avoid popup blockers.

### Example: Request a Payment

```ts
document.getElementById('pay-button').addEventListener('click', async () => {
  try {
    const result = await hubApi.checkout({
      appName: 'My Shop',
      recipient: 'NQ07 0000 0000 0000 0000 0000 0000 0000 0000',
      value: 1_000, // 0.01 NIM (value in Luna, 1 NIM = 100,000 Luna)
    })

    console.log('Payment successful!')
    console.log('Transaction hash:', result.hash)
  }
  catch (error) {
    // Closing the popup rejects with a string, other failures with an Error
    const reason = typeof error === 'string' ? error : (error as Error).message
    if (reason === 'CANCELED' || reason === 'Connection was closed') {
      console.log('User cancelled the payment')
    }
    else {
      console.error('Payment failed:', error)
    }
  }
})
```

**Important:** Call Hub methods **synchronously** within user actions (clicks, touches) to avoid popup blockers. Do not call Hub methods after `await` or inside `setTimeout`.

```ts
// ✅ Good
button.addEventListener('click', async () => {
  const result = await hubApi.checkout(options)
})

// ❌ Bad - popup will be blocked
button.addEventListener('click', async () => {
  await someAsyncFunction()
  const result = await hubApi.checkout(options)
})
```

If the request depends on data you have to fetch first, such as the block height for `signTransaction()`, pass the promise instead of awaiting it. The popup opens immediately and the Hub waits for the promise.

```ts
button.addEventListener('click', async () => {
  const result = await hubApi.signTransaction(buildRequest()) // buildRequest() returns a promise
})
```

## COOP/COEP Headers

Do not set `Cross-Origin-Opener-Policy: same-origin` on the page that opens the Hub. It cuts the connection between your page and the Hub popup. `same-origin-allow-popups` keeps the connection, and `Cross-Origin-Embedder-Policy` alone does not affect the popup.

## Network Selection

The Hub API works on both **mainnet** and **testnet**:

::code-group

```ts [Mainnet]
const hubApi = new HubApi('https://hub.nimiq.com')
```

```ts [Testnet]
const hubApi = new HubApi('https://hub.nimiq-testnet.com')
```

::

For testing and development, use **testnet** to avoid spending real NIM.

## Common Request Options

Most Hub API methods accept an `appName` parameter to identify your application:

```ts
const options = {
  appName: 'My App', // Short, descriptive name shown to users
  // ... other method-specific options
}
```

The `appName` is displayed in the Hub UI so users know which application is requesting the action.

## Next Steps

Now that you have the Hub API installed and initialized:

- Learn about [Hub Architecture and Concepts](/hub/guide/concepts)
- Explore [Integration Patterns](/hub/guide/integration)
- See [Starter Template](https://github.com/onmax/nimiq-starter/tree/main/starters/hub-api-ts)
- Check the complete [API Reference](/hub/api-reference)

## Need Help?

- Review [common integration issues](/hub/guide/integration#_6-troubleshooting-checklist)
- Check out [starter template](https://github.com/onmax/nimiq-starter/tree/main/starters/hub-api-ts)
- Ask questions in the [Nimiq Community Forum](https://forum.nimiq.community/)
