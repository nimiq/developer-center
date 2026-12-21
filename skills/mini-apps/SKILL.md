---
name: mini-apps
description: Build, scaffold, convert, validate, audit, or ship a Nimiq Pay mini app. Covers the Nimiq provider (@nimiq/mini-app-sdk) and the Ethereum provider (window.ethereum), ERC-20 tokens (USDT, USDC), supported EVM chains (Polygon, Arbitrum, Base, Optimism, BNB, Sepolia), NIM payments, staking, message signing, and project setup. Use when the user wants to build, create, start, bootstrap, or scaffold a mini app; convert, port, migrate, or adapt an existing web app to run inside Nimiq Pay; add NIM, USDT, or ERC-20 token support; integrate Nimiq Pay wallet features; replace Stripe, PayPal, or MetaMask with Nimiq Pay providers; check, review, validate, or audit a mini app before shipping; or mentions window.ethereum, @nimiq/mini-app-sdk, listAccounts, sendBasicTransaction, wallet_switchEthereumChain, eth_sendTransaction, eth_signTypedData_v4, or balanceOf in a Nimiq context.
---

# Nimiq Mini Apps

A mini app is a web application that runs inside Nimiq Pay in a mobile WebView. It communicates with the wallet through injected providers. The app runs in a sandbox with no access to private keys. Every sensitive action requires user approval through native dialogs.

## How to proceed

If the developer's request already implies a path, route directly:

- Wants to build, create, start, or scaffold something new → read and follow [references/scaffold.md](references/scaffold.md)
- Has existing code to convert, port, migrate, or adapt → read and follow [references/convert.md](references/convert.md)
- Wants to check, review, validate, or audit before shipping → read and follow [references/checklist.md](references/checklist.md)
- Already building, asks a specific question → continue with the rules below, consult API references as needed

If invoked without context or the intent is unclear, present these options and ask the developer to choose:

1. **Start from scratch** — I have an idea and no project yet
2. **Convert an existing app** — I have a web app I want to run inside Nimiq Pay
3. **Check if my app is ready** — I want to validate my mini app before shipping
4. **Just build** — I'm already building, I just need the rules and API context

Do not guess. Do not load a reference until you understand what the developer needs.

After completing the scaffold or convert flow, always run the checklist ([references/checklist.md](references/checklist.md)) as the final step. When the developer says the app is done, ready, or complete during any flow, run the checklist.

## Providers

Two providers are available. Use one or both depending on the app's needs.

### Nimiq provider

For NIM payments, message signing, staking, and blockchain state queries. Access exclusively through the Mini App SDK `init()` helper. Never access it any other way.

```ts
import { init } from '@nimiq/mini-app-sdk'

const nimiq = await init()
```

Available capabilities:
- **Account access**: list the user's Nimiq addresses. Requires user confirmation.
- **Message signing**: sign arbitrary messages with the user's Nimiq key. Requires user confirmation.
- **Consensus and block state**: check if the wallet has network consensus, get the current block height. No confirmation needed.
- **NIM payments**: send basic NIM transactions, with or without attached text data. Requires user confirmation. Amounts are in Luna (1 NIM = 100,000 Luna). Methods: `sendBasicTransaction`, `sendBasicTransactionWithData`.
- **Staking**: all require user confirmation. Capability to method: create a new staker (`sendNewStakerTransaction`), add stake (`sendStakeTransaction`), set active stake (`sendSetActiveStakeTransaction`), update delegation (`sendUpdateStakerTransaction`), retire stake (`sendRetireStakeTransaction`), remove stake (`sendRemoveStakeTransaction`).

For exact method signatures, parameters, and return types, see [references/nimiq-provider-api.md](references/nimiq-provider-api.md).

### Ethereum provider

For EVM chain interaction, ERC-20 tokens, message signing, and contract calls. Access via `window.ethereum`. This is a standard EIP-1193 provider. No SDK needed.

Available capabilities:
- **Account access**: request the user's Ethereum addresses. Same address works across all EVM chains. Requires user confirmation.
- **Message signing**: for typed structured data (permits, order approvals, login challenges) prefer `eth_signTypedData_v4` (EIP-712). It presents the user with a readable breakdown of what they're signing instead of an opaque hash. Use `personal_sign` only for plain text messages that have no structure worth showing. Both require user confirmation.
- **Transactions**: send native token transfers or contract calls (`eth_sendTransaction`). Requires user confirmation.
- **Chain management**: switch the active EVM chain (`wallet_switchEthereumChain`) or add a new one (`wallet_addEthereumChain`). Requires user confirmation.
- **Read-only queries**: get balances, call contracts, estimate gas, read blocks and logs, get transaction receipts. No confirmation needed. Routed through RPC.
- **Arbitrary RPC**: `rpcCall` proxies a JSON-RPC request through the host for methods not in the standard list. Use sparingly; prefer the typed methods above.
- **Discovery**: Nimiq Pay implements EIP-6963, so wallet-discovery libraries (wagmi, RainbowKit, etc.) detect it automatically. You don't need to announce the provider manually.

For exact method signatures, parameters, and return types, see [references/ethereum-provider-api.md](references/ethereum-provider-api.md).

## Supported EVM chains

These are the chains currently exposed in Nimiq Pay. Custom chains can be added using `wallet_addEthereumChain`. Sepolia is for development and testing only. Do not ship mini apps that transact on Sepolia to real users.

For chain IDs, token addresses, and decimals, see [references/chains-and-tokens.md](references/chains-and-tokens.md).

## ERC-20 token rules

Any ERC-20 token on any supported chain is accessible through `window.ethereum`. No custom provider or extra setup is needed.

The pattern is always:
1. Switch to the correct chain with `wallet_switchEthereumChain`
2. Call the token contract using `eth_call` (for reads like `balanceOf`) or `eth_sendTransaction` (for writes like `transfer`)

Use an EVM library (viem, ethers.js, or wagmi) for ABI encoding. Do not manually encode contract calls.

USDT and USDC use 6 decimal places, not the 18 used by most ERC-20 tokens. Always use the token's actual `decimals` value when parsing or formatting amounts. A 1 USDT balance displayed with 18 decimals would show as `0.000000000001` instead of `1.0`.

## Mobile-first

Mini apps run inside Nimiq Pay on mobile devices. Every UI decision must account for this:

- Design for small screens first. No desktop-only layouts.
- Use touch-friendly tap targets (minimum 44px).
- Avoid horizontal scrolling.
- Test on actual devices or device emulation, not just desktop browsers.

## User language

Nimiq Pay exposes the user's selected language at `window.nimiqPay.language`. The value is an ISO 639-1 two-letter code (e.g. `'en'`, `'de'`), injected before page scripts run, read-only, static per session. When building anything with localization or i18n, use this value to match the user's Nimiq Pay language setting.

## Nimiq network

Nimiq Pay exposes the Nimiq network it runs on at `window.nimiqPay.network` (`'mainnet'` or `'testnet'`), also available as `getHostNetwork()` from `@nimiq/mini-app-sdk` 0.2.4+. Injected before page scripts run, read-only, static per session. It is `undefined` outside Nimiq Pay and on older Nimiq Pay versions, so fall back to `'mainnet'`. When the mini app uses network-specific endpoints, explorer links, or addresses, choose them from this value.

## Fullscreen

If a Mini App needs fullscreen, offer a clear user control such as **Go Fullscreen** and call `window.nimiqPay.requestFullscreen()` when the user selects it. `@nimiq/mini-app-sdk` 0.2.3 and later exports matching `requestFullscreen()`, `exitFullscreen()`, `getFullscreen()`, and `onFullscreenChange()` helpers. Nimiq Pay adds no approval prompt. Track native exits, check host availability, and handle rejected calls.

## Widgets

My Apps and its widgets are an Experimental feature: users turn them on in **Settings > Experimental > My Apps**. A Mini App declares its widgets in `nimiq-pay-widgets.json` next to its `index.html`, and calls `window.nimiqPay.widgets` (`add`, `update`, `setToken`, `remove`, `list`). Each widget lists the shapes it supports in `sizes`, written `<columns>x<rows>` on My Apps' four-column grid (`2x1`, `3x1`, `4x1`, `2x2`, `3x2`, `4x2`, `2x3`, `4x3`, `2x4`, `4x4`): the first shape is the widget's default, and the first widget in the file is the Mini App's default widget. Users find a Mini App's widgets by pressing and holding it in My Apps and tapping **Widgets**. My Apps holds at most 10 widgets (`MY_APPS_FULL`) and one site at most 6 (`MINI_APP_LIMIT`). `@nimiq/mini-app-sdk` has no widget functions. Check for `window.nimiqPay?.widgets` before offering **Add to My Apps**, and show rejections (`{ code, message, type }`) on the page. Nimiq Pay fetches the widget file, the widget images and the refresh URLs from its own web view, so they must be on the Mini App's origin (same scheme, host and port; https for a public site) and send `Access-Control-Allow-Origin: *`, not the Mini App's origin, on every answer, 404s included. The widget icon (the page's `apple-touch-icon` or icon link, or `/favicon.ico`) needs `Access-Control-Allow-Origin` on every answer too. A refresh with a token or the user's addresses comes after a CORS preflight: answer the `OPTIONS` request with a 2xx status, `Access-Control-Allow-Origin` and `Access-Control-Allow-Headers: Authorization, Nimiq-Pay-Addresses`, or those refreshes fail. A widget image with `sendToken` is requested with `Authorization: Bearer <token>`, so it comes after a preflight too: answer it with a 2xx status, `Access-Control-Allow-Origin` and `Access-Control-Allow-Headers: Authorization`. To test widgets from a local dev server, turn on **Allow local Mini Apps** in Nimiq Pay's developer menu, make the dev server send `Access-Control-Allow-Origin: *` (Vite: `server.cors: true`, since Vite's default answers only `http` and `https` pages on `localhost`, and Nimiq Pay's page on iOS isn't one), and open it at `http://localhost:<port>`, through `adb reverse tcp:<port> tcp:<port>` on Android or in the iOS Simulator. Android blocks Nimiq Pay's plain-http widget requests to a LAN address as mixed content; `localhost` is normally exempt, so this should work. If widgets still don't load, serve the Mini App over https.

## External APIs and backends

Mini apps can and should call external APIs and use server-side backends. This makes mini apps richer. The only constraint is that wallet operations (payments, signing, account access) must go through the injected providers.

When the mini app calls a backend the developer controls, the backend must include the mini app's origin in its `Access-Control-Allow-Origin` response header. The origin is the URL Nimiq Pay loaded the mini app from. Widget requests are the exception: Nimiq Pay sends the requests for the widget file, widget images and refresh URLs from its own web view, not from the mini app, so those answers need `Access-Control-Allow-Origin: *`. The mini app's origin there makes every widget request fail.

In dev, Nimiq Pay opens a plain-http dev server only while **Allow local Mini Apps** is on in its developer menu (open the menu on Home, press and hold **Settings** for 3 seconds). It covers `localhost`, `.local` hosts and private IPv4 addresses. The Mini App runs in Nimiq Pay on a phone, so `localhost` from inside the WebView resolves to the phone, not the dev machine, unless the port is forwarded with `adb reverse tcp:<port> tcp:<port>`. If the backend also runs locally during dev, point `fetch` URLs at the dev machine's LAN IP (e.g. `http://192.168.x.x:3000`), not `localhost`, or forward the backend's port too.

## Approval dialog UX

Do not fire multiple provider calls that require user confirmation in rapid sequence. Each confirmation triggers a native dialog that the user must respond to. Queuing several creates a confusing experience. Batch read-only calls freely, but sequence confirmation-requiring calls with clear user intent between them.

## Testing on testnet

Nimiq Pay has a hidden developer menu with a network switch. Open the menu on Home and press and hold **Settings** for 3 seconds to reveal it. Options: Default, Mainnet, Testnet.

The testnet switch only affects Nimiq provider operations. EVM operations continue running against mainnet chains. For EVM testing, developers can add custom chains (e.g. Sepolia) using `wallet_addEthereumChain`.

When suggesting test flows that involve payments or staking, recommend testnet to avoid using real funds. The exception is `payLightningInvoice()`, which doesn't work on testnet, so Lightning flows need a small mainnet invoice.

On testnet, the "Get free NIM" button credits the account with 110'000 NIM per request. It appears on the home empty state and inside the Top Up modal.

## Anti-patterns

Do not do any of the following:

- **Do not access private keys.** The app runs in a sandbox. Keys never leave the wallet. All signing goes through the approval dialog.
- **Do not bypass the approval dialog.** Every sensitive action (account access, signing, transactions) requires explicit user confirmation through native Nimiq Pay dialogs.
- **Do not use third-party payment providers** (Stripe, PayPal, etc.) for payments. Use the Nimiq and Ethereum providers exclusively.

## Reference

Documentation:

- [Mini Apps Overview](https://nimiq.dev/raw/mini-apps/index.md)
- [Build Your First Mini App](https://nimiq.dev/raw/mini-apps/tutorials/mini-app-tutorial.md)
- [Build a Dual-Chain Mini App](https://nimiq.dev/raw/mini-apps/tutorials/dual-chain-mini-app-tutorial.md)
- [Load a Local Mini App](https://nimiq.dev/raw/mini-apps/development/load-local-mini-app.md)
- [Using EVM Tokens in Mini Apps](https://nimiq.dev/raw/mini-apps/features/evm-tokens.md)
- [Fullscreen in Mini Apps](https://nimiq.dev/raw/mini-apps/features/fullscreen.md)
- [Widgets for Mini Apps](https://nimiq.dev/raw/mini-apps/widgets/index.md)
- [Widgets JavaScript API](https://nimiq.dev/raw/mini-apps/widgets/javascript-api.md)
- [Nimiq Provider API](https://nimiq.dev/raw/mini-apps/api-reference/nimiq-provider.md)
- [Ethereum Provider API](https://nimiq.dev/raw/mini-apps/api-reference/ethereum-provider.md)

Reference implementations:

- [evm-mini-wallet](https://github.com/Albermonte/evm-mini-wallet) — full EVM wallet mini app with token sends, receives, and balance tracking across all supported chains
- [nimiq-mini-app-demo](https://github.com/Eligioo/nimiq-mini-app-demo) — demo of all supported Nimiq and Ethereum provider methods

Nimiq visual assets:

- [Nimiq Design Kit](https://nimiq.dev/raw/design-kit/index.md)
