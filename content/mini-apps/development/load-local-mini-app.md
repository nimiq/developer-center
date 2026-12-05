---
title: Load a Local Mini App
description: Load a local mini app into Nimiq Pay from your development machine
icon: i-tabler:device-mobile-code
navigation:
  title: Load a Local Mini App
  order: 1
---

# Load a Local Mini App in Nimiq Pay

Use this guide to load any locally running web app inside Nimiq Pay.

## Prerequisites

- **Node.js** (version 22+, only if your mini app uses Node.js; the examples in this guide use it)
- **Nimiq Pay** app installed on a mobile device (or emulator)
- Phone and development machine on the same Wi-Fi network

## Start your local app

The commands below assume you're using a Node.js mini app.

Go to your project directory.

```bash
cd my-mini-app
```

Install dependencies.

```bash
npm install
```

Start the dev server with network access enabled.

```bash
npm run dev -- --host
```

Note the **Network** URL in the terminal output, for example `http://192.168.1.42:5173`.

::callout{color="info" title="HMR over LAN with Docker"}

If you're running the Vite dev server inside Docker, hot module reload (HMR) may fail silently when the app is opened on your phone. The HMR client tries to connect through container-internal addresses the phone cannot reach.

To fix it, set `VITE_HMR_HOST` to your host machine's LAN IP and add an `hmr` block to your `vite.config`:

```ts
const hmrHost = process.env.VITE_HMR_HOST

export default defineConfig({
  server: {
    host: true,
    port: 5173,
    hmr: hmrHost ? { host: hmrHost, protocol: 'ws', clientPort: 5173 } : undefined,
  },
})
```

Then run with the env variable set: `VITE_HMR_HOST=<your-LAN-IP> npm run dev -- --host`. Outside Docker, the default Vite config works without this.
::

## Allow local Mini Apps

Nimiq Pay opens Mini Apps over https. To open your dev server over plain http, first turn on a setting in Nimiq Pay's hidden developer menu:

1. Open **Nimiq Pay** on your phone, and open the menu on Home.
2. Press and hold **Settings** for 3 seconds. The developer menu opens.
3. Under **Local Mini Apps**, turn on **Allow local Mini Apps**.

Nimiq Pay then opens Mini Apps from `localhost`, from private IPv4 addresses such as `192.168.1.42` and from `.local` hosts, over http too, both from the Mini Apps search and from deep links. A deep link to such an address always asks first, with the sheet "Open this mini app?". The search still refuses any other `http://` address, and every local one while the setting is off, with "Enter a valid app URL". A deep link to one of them opens nothing.

::callout{icon="i-tabler-alert-triangle" color="warning" title="Keep it off when you don't need it"}
Anyone on your network can tamper with a page served over plain http. The developer menu says so next to the setting, which is meant for testing your own Mini App.
::

## Open your local app in Nimiq Pay

1. Open **Nimiq Pay** on your phone.
2. Go to **Mini Apps**.
3. Enter your network URL in the **Search or enter App URL** field: `http://<your-ip>:5173`.

Nimiq Pay adds `http://` to an IPv4 address or `localhost` typed without it. For a `.local` host, type `http://` yourself.

::callout{color="neutral" title="Secure-Context APIs"}

`http://<your-ip>:5173` is not HTTPS, so secure-context-only Web APIs may be unavailable. For example, `crypto.randomUUID()` may work on `localhost` in a desktop browser but fail when the same app is opened from your phone inside a WebView.

If your app uses one of these APIs, feature-detect it and add a fallback. For ID generation, use `crypto.getRandomValues()` or a UUID helper that falls back to it. If no fallback is practical, test over local HTTPS.
::

Your app should load inside Nimiq Pay. You can also test [this demo](https://github.com/Eligioo/nimiq-mini-app-demo) to see a working mini app.

Android doesn't load widgets from a plain-http address on your network. To test widgets from your dev server, open it on `localhost` instead, which should work, or serve it over https if they still don't load. [Test with a local dev server](/mini-apps/widgets/testing#test-with-a-local-dev-server) explains how.

## Test on testnet

Nimiq Pay's hidden developer menu also has a network switch for testing without real funds.

To access it: open the menu on Home and press and hold **Settings** for 3 seconds. The developer menu opens, with three network options under **Network**:

- **Default**: follows the build type (dev builds use testnet, production builds use mainnet)
- **Mainnet**: force mainnet regardless of build type
- **Testnet**: force testnet regardless of build type

Switching clears transaction history and reloads the app.

::callout{icon="i-tabler-info-circle" color="info" title="Testnet applies to Nimiq only"}
The testnet switch only affects Nimiq provider operations (NIM payments, signing, staking). EVM mini apps continue running against mainnet chains. To add custom EVM chains for development, use [`wallet_addEthereumChain`](https://docs.metamask.io/metamask-connect/evm/reference/json-rpc-api/wallet_addEthereumChain/).
::

### Get testnet NIM

To test mini app flows that involve real transactions (payments, signing, staking), a testnet account can claim free NIM directly inside Nimiq Pay.

After switching to testnet, the empty-state home screen shows a **Get free NIM** button. Tapping it credits the account with 110'000 testnet NIM per request. The same button is also available inside the **Top Up** modal.

## Tutorials

- Build a first mini app: [Mini app tutorial](/mini-apps/tutorials/mini-app-tutorial)
- Build a dual-chain mini app: [Build a Dual-Chain Mini App with Nimiq Pay](/mini-apps/tutorials/dual-chain-mini-app-tutorial)
