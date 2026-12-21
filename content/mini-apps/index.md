---
description: High-level overview of Nimiq Pay mini apps, capabilities, and architecture
icon: i-tabler:layout-grid
navigation:
  title: Overview
  order: 1
---

# Mini Apps

Build mini apps that run inside Nimiq Pay, with optional access to Nimiq and Ethereum wallet features.

## What are Mini Apps?

Mini apps are web applications that run inside the Nimiq Pay app. They can support a wide range of in-app experiences, from general web tools to apps that interact with Nimiq and Ethereum wallets.

Think of it like a specialized web browser embedded within Nimiq Pay. Your mini app loads in the Nimiq Pay app and, when needed, can request wallet operations like listing accounts, signing messages, or sending payments, all while the user stays within the Nimiq Pay app. The wallet handles all the cryptographic operations securely, and users approve every sensitive action through native confirmation dialogs.

## How It Works

Mini apps run in a WebView and talk to Nimiq Pay through injected providers.

For Nimiq provider access, the recommended pattern is to use the Mini App SDK `init()` helper to wait until the provider is ready:

```javascript
import { init } from '@nimiq/mini-app-sdk'

const nimiq = await init()

const [accounts, consensus, blockNumber] = await Promise.all([
  nimiq.listAccounts(),
  nimiq.isConsensusEstablished(),
  nimiq.getBlockNumber(),
])
```

### Components

| Component | Lives in | What it does |
|---|---|---|
| Injected Provider (`window.ethereum`, Nimiq provider) | WebView (injected by Nimiq Pay) | Exposes wallet APIs and sends requests to the host |
| Host-side API | Nimiq Pay (native) | Receives requests, validates them, shows approval dialogs, executes actions |
| Mini App SDK | WebView (your app or injected) | Waits for the Nimiq provider, adds typed access for TypeScript, and exposes Nimiq-native APIs |

Your mini app uses standard Web3 APIs via `window.ethereum` and Nimiq-specific APIs via the Mini App SDK `init()` helper.

### Request lifecycle

1. Your mini app calls a provider method (for example, request accounts or sign a message)
2. The injected provider forwards a message to the Nimiq Pay app
3. The Nimiq Pay app validates the request and shows a native confirmation dialog (when required)
4. If approved, Nimiq Pay executes the wallet operation (keys never leave the wallet)
5. The result is returned to your mini app through the provider

## Supported Networks

The framework supports two blockchain ecosystems:

**Nimiq**

- Native support for NIM payments, message signing, and consensus checks
- Direct integration with Nimiq Pay's core wallet features

**Ethereum + Layer 2 networks** (EVM-compatible)

- Ethereum Mainnet
- [Polygon](/mini-apps/features/evm-tokens)
- Arbitrum One
- Optimism
- Base
- BNB Smart Chain (formerly Binance Smart Chain)
- Sepolia (testnet for developers)

ERC-20 tokens on any listed chain — including USDT on Polygon — are accessible through `window.ethereum` with no additional setup. See [Using EVM Tokens in Mini Apps](/mini-apps/features/evm-tokens) for a worked example.

Mini Apps can also request a [Bitcoin Lightning payment](/mini-apps/features/bitcoin-lightning-payments) through the Nimiq provider. Nimiq Pay lets the user pay the invoice with NIM or USDT and sends BTC to the merchant through an atomic swap.

Any EVM-compatible chain supported by our RPC provider can be added; the list above reflects what we currently expose in Nimiq Pay. Additional EVM networks can be added over time via configuration updates.

## User Language

Nimiq Pay exposes the user's selected language to mini apps via `window.nimiqPay.language`. The value is a read-only ISO 639-1 two-letter code (e.g. `'en'`, `'de'`, `'es'`) that mirrors the user's Nimiq Pay language setting. It is injected before page scripts run, so it is safe to read during app initialization. The value is static for the lifetime of the session. If the user changes their language in Nimiq Pay, the mini app picks it up the next time it opens.

```javascript
const language = window.nimiqPay?.language // e.g. 'en'
```

Use this instead of `navigator.language`, which returns the device locale and may not match the language the user selected in Nimiq Pay. For fallback patterns, translations setup, and framework examples, see [Localization in Mini Apps](/mini-apps/features/localization).

## Nimiq Network

Nimiq Pay exposes the Nimiq network it runs on via `window.nimiqPay.network`. The value is `'mainnet'` or `'testnet'`. Like the language, it is injected before page scripts run and stays the same for the whole session. Use it to pick endpoints, explorer links, or contract addresses that match the network your users' NIM lives on.

```ts
import { getHostNetwork } from '@nimiq/mini-app-sdk'

const network = getHostNetwork() ?? 'mainnet' // 'mainnet' | 'testnet'
```

`getHostNetwork()` returns `undefined` outside Nimiq Pay and on Nimiq Pay versions released before this field existed. Without the SDK, read `window.nimiqPay?.network` directly. The helper and the `Network` type are available in `@nimiq/mini-app-sdk` 0.2.4 and later.

## Fullscreen

A Mini App can enter fullscreen from its own user control, such as a **Go Fullscreen** button. Call `window.nimiqPay.requestFullscreen()` or the `requestFullscreen()` helper from `@nimiq/mini-app-sdk` 0.2.3 or later. Nimiq Pay adds no separate approval prompt. Users can leave through the native exit button or Android Back.

Use `getFullscreen()` and `onFullscreenChange()` to keep your UI in sync with native exits. See [Fullscreen in Mini Apps](/mini-apps/features/fullscreen) for the full API and error handling.

## Device Identifier

Nimiq Pay can issue a pseudonymous per-device identifier to mini apps that need a stable handle, for example for leaderboards, anti-spam, or save slots. The identifier is a 64-character hex SHA-256 string scoped to your mini app's origin. It identifies the device, not the user: a shared device returns the same value to every user, and the same user on two devices receives two different identifiers.

```ts
import { requestDeviceIdentifier } from '@nimiq/mini-app-sdk'

const id = await requestDeviceIdentifier({ reason: 'Leaderboard ranking' })
```

The first call per origin prompts the user with the `reason` you provide; subsequent calls resolve silently. For privacy properties, error handling, and TypeScript types, see [Device Identifier in Mini Apps](/mini-apps/features/device-identifier).

## Widgets

A Mini App can put live cards in Nimiq Pay's My Apps, the pages one swipe from Home, such as an order on its way or a points balance. Nimiq Pay draws each card from JSON your Mini App sends, and can keep it current after your Mini App closes. My Apps and its widgets are an Experimental feature: users turn them on in Nimiq Pay under **Settings > Experimental > My Apps**.

See [Widgets for Mini Apps](/mini-apps/widgets) for how they work, or follow [Add Your First Widget](/mini-apps/widgets/quickstart) to put your first widget in My Apps.

## Security and Permissions

Every sensitive action requires explicit user approval through native dialogs that mini apps cannot bypass. Your app runs in a secure sandbox with no direct access to private keys. The Nimiq Pay app mediates all wallet operations.

Here's how security works:

- **User consent is always required**: Viewing accounts, signing messages, and sending NIM payments trigger native confirmation dialogs
- **Sandboxed execution**: Mini apps run in an isolated WebView with no access to the wallet's internal state or private keys
- **Host app controls everything**: Your app can only *request* actions. The Nimiq Pay app decides whether to fulfill them, always with user approval
- **Wallet requests are mediated**: Nimiq Pay handles wallet-related provider requests, while other RPC calls use the configured endpoint or your mini app's own RPC

## Sharing Your Mini App

Once your mini app is published, you can share it using a deeplink that opens it directly inside Nimiq Pay. Two link formats are available:

**Custom scheme**

```
nimiqpay://miniapp?url=your-app.com
```

When a user taps this link on their phone, Nimiq Pay opens and loads your mini app with full provider access. If the URL is not in the Nimiq Pay mini app list, has never been accessed before or points to a local dev server, Nimiq Pay displays a warning before proceeding.

**HTTPS link**

```
https://nimpay.app/miniapps/open/your-app.com
```

Tapping this link opens the mini app the same way. It works with any public domain. A link to a local dev server opens only while **Allow local Mini Apps** is on ([Load a Local Mini App](/mini-apps/development/load-local-mini-app#allow-local-mini-apps)).
