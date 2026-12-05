---
title: FAQ
description: Answers to common questions about building mini apps for Nimiq Pay
icon: i-tabler:help
navigation:
  title: FAQ
  order: 7
---

# Mini Apps FAQ

Mini apps are web apps that run inside Nimiq Pay and connect to the user's Nimiq or Ethereum wallet through injected providers. This FAQ covers the questions developers most often ask, from what counts as a mini app to how to test, secure, and ship one.

## The basics

### What is a mini app?

A mini app is a web application that runs inside Nimiq Pay. It uses injected providers to interact with the user's Nimiq or Ethereum wallet without ever accessing private keys directly. The wallet handles all cryptographic operations, and users approve every sensitive action through native confirmation dialogs.

### What's the difference between a mini app and a regular web app?

The provider integration. A mini app must use the Nimiq provider, the Ethereum provider, or both to interact with the user's wallet. Without at least one provider connection, your app runs in Nimiq Pay's WebView, but it's not a mini app in any meaningful sense. The wallet integration is what defines a mini app.

### Does my mini app have to be about payments or crypto?

No. Mini apps can be games, calculators, to-do lists, social tools, tipping jars, or productivity utilities. Almost anything. The requirement is that the mini app connects to at least one provider. That connection is what anchors it to the Nimiq Pay ecosystem. If you're looking for inspiration, check our [Mini App Ideas](/mini-apps/ideas) page.

### I have no idea what to build. Where do I start?

The [Mini App Ideas](/mini-apps/ideas) page has a categorized list of mini app concepts, each with a description, which providers it needs, and any external APIs that could power it. Pick one, adapt it, or use it as a starting point for something entirely different.

### Do I need a Nimiq Pay account to use my mini app?

Yes. Mini apps run inside Nimiq Pay, so users need the app installed. When your mini app requests wallet access, Nimiq Pay handles authentication and user approval natively.

### Which networks and tokens can my mini app use?

Mini apps support NIM natively and all EVM-compatible chains available in Nimiq Pay, including Ethereum mainnet, Polygon, Arbitrum One, Optimism, Base, and BNB Smart Chain, as well as Sepolia for testing. ERC-20 tokens on any supported chain, including USDT on Polygon, are accessible through `window.ethereum` with no extra setup.

## Building

### Do I need to know blockchain development to build a mini app?

Not deeply. The Mini Apps Framework abstracts most of the complexity. If you know basic web development, you can build a mini app. For Nimiq provider access, a single `init()` call sets up the connection. For Ethereum, you use standard Web3 patterns via `window.ethereum`. Blockchain knowledge helps when you want to go deeper, but it's not a prerequisite to get started.

### Can I use any frontend framework?

Yes. Currently, our tutorials use Vue, React, and Svelte, but those are examples, not requirements. Any framework that runs in a WebView works. The Mini Apps Framework is framework-agnostic. If you're comfortable with a different stack, use it.

### Can my mini app have a backend or server?

Yes. The Mini Apps Framework only governs how your app talks to the wallet, through the providers. Beyond that connection, you have full freedom over your stack: backend services, databases, APIs, authentication, business logic.

### Can I use external APIs and services?

Yes. Your mini app can call any external API using `fetch()` or your HTTP client of choice. The [Mini App Ideas](/mini-apps/ideas) page lists some external APIs that pair well with mini apps, like CoinGecko for prices or OpenWeatherMap for weather data, but you're free to use any API you want. If it needs a secret key, keep it on your own backend rather than in the mini app bundle.

### Can mini apps integrate external payment processors or fiat payment flows?

Yes. Mini apps can integrate third-party payment services such as Stripe, fiat on-ramps, or other card payment providers. However, native Google Pay API payments can't be triggered from within a mini app. To qualify for the competition, your mini app must still meaningfully integrate with the Mini Apps Framework and supported providers.

### Can I use open-source libraries and templates?

Yes. You can use any npm package, open-source template, or starter kit you like. Just respect the licenses of anything you depend on.

### Do I need to build a mini app from scratch, or can I reuse a project of mine?

You don't have to start from scratch. If you already have a web app, you can adapt it. The main change is adding provider integration: connecting to the Nimiq or Ethereum provider and using it for at least one interaction. The `mini-apps` [AI skill](/mini-apps/development/build-with-ai) can audit your codebase, map your existing functionality to Nimiq Pay's providers, assess feasibility, and plan the conversion before making any changes. If you don't want to use AI, install the [Mini App SDK](https://www.npmjs.com/package/@nimiq/mini-app-sdk) for Nimiq provider access or call `window.ethereum` directly for Ethereum, and wire up the interactions that make sense for your app.

### Do I need to use AI tools to build a mini app?

No. AI tools are entirely optional. The [Build with AI](/mini-apps/development/build-with-ai) page documents a skill that gives AI coding tools accurate context about the framework, which helps them generate working code. If you prefer to build without AI, the tutorials and API reference have everything you need.

## Testing, security, and deployment

### How do I test my mini app during development?

Run your dev server with network access enabled, then open Nimiq Pay on a phone connected to the same Wi-Fi network. Turn on **Allow local Mini Apps** in Nimiq Pay's hidden developer menu, as [Load a Local Mini App](/mini-apps/development/load-local-mini-app#allow-local-mini-apps) shows. Then go to Mini Apps and enter your local network URL in the **Search or enter App URL** field. The same developer menu lets you switch to testnet: open the menu on Home and press and hold **Settings** for 3 seconds.

### How do I test my mini app with NIM?

You can claim free testnet NIM directly inside Nimiq Pay, which lets you test flows that involve real transactions like payments, signing, and staking. Switch your account to [testnet](#how-do-i-test-my-mini-app-during-development), and the empty-state home screen will show a **Get free NIM** button. Tapping it credits your account with 110'000 testnet NIM per request. The same button is also available inside the **Top Up** modal.

### Can I submit a mini app running on testnet?

No. Testnet is for development: use it to test payment flows, signing, and how your mini app behaves. To qualify for the Mini Apps Competition, your mini app must be deployed and live on mainnet.

### Can I read the NIM balance of any address?

Yes. With SDK `0.2.1` or later and a supported Nimiq Pay version, call [`getBalance(address)`](/mini-apps/api-reference/nimiq-provider#getbalance) on the provider returned by `init()`. It reads any valid address on Nimiq Pay's active network without account approval. The result is in Luna (1 NIM = 100,000 Luna); contract balances may have spending restrictions. Check method availability on older hosts, and handle lookup errors separately from a successful zero balance.

### How do I show the user's NIM balance?

Nimiq Pay always holds a user's spendable NIM in an HTLC, which gives payments instant settlement and finality, so call `getBalance()` with the HTLC address from `listAccounts()`, not the wallet address. See [wallet balance](/mini-apps/api-reference/nimiq-provider#wallet-balance).

### How do I handle errors and edge cases when calling the provider?

In SDK `0.2.0`, Nimiq wallet methods called through the provider returned by `init()` reject with `NimiqProviderError`. Inspect the normalized error's `type`, `message`, and optional numeric `code`; see [wallet errors](/mini-apps/api-reference/nimiq-provider#wallet-errors) for an example. Status calls and external RPC queries keep their own error behavior. Ethereum uses EIP-1193 error codes, including `4001` for user rejection. Treat cancellation as a normal outcome and leave the user free to retry.

### Can I choose which Nimiq address signs or pays?

Nimiq Pay selects the account. The Nimiq API has no address parameter for signing or sender parameter for payments. See [accounts and signing](/mini-apps/api-reference/nimiq-provider#accounts-and-signing).

### Does disconnecting revoke wallet access?

`disconnect()` clears the provider's cached addresses and emits a local event. It does not revoke host permissions or log the user out of your backend. See [`disconnect()`](/mini-apps/api-reference/nimiq-provider#disconnect) for the distinction.

### How do I check whether a NIM payment succeeded?

A returned transaction hash alone does not confirm payment. Verify the payment on your backend before granting access, including its details, execution result, and finality. See the [RPC methods](/rpc/methods) for transaction queries.

### How do I keep API keys and secrets secure?

Anything you ship in your mini app's frontend bundle is visible to anyone who opens the app. Treat the WebView like any other browser: never embed private API keys, signing secrets, or credentials directly in client code. If your mini app needs to call a third-party API that requires a secret, route the call through your own backend, which holds the key server-side and forwards the response to your mini app.

### How do I deploy my mini app?

Anywhere a web app can be hosted. Vercel, Netlify, Cloudflare Pages, or your own server. Once your mini app is reachable over HTTPS, type the URL into the **Search or enter App URL** field on Nimiq Pay's Mini Apps screen to load it for testing, or submit it for listing in Nimiq Pay.
