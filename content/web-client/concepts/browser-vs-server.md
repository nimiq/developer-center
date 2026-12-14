---
title: Using the Nimiq Web Client Across JavaScript Runtimes
icon: i-tabler:device-desktop
description: How to use the Nimiq Web Client in browsers, with bundlers, and in Node.js.
navigation:
  title: Browser vs Server
  order: 1
---

# Using the Nimiq Web Client Across JavaScript Runtimes

Learn how to integrate the Nimiq Albatross light client in browsers, with bundlers, and in Node.js.

## Overview

The Nimiq Albatross light client is distributed as `@nimiq/core` on npm and comes with three optimized WebAssembly builds, each tailored for different JavaScript environments:

| Build Target | Import Path | Best For | Key Features |
|-------------|-------------|----------|--------------|
| **`bundler`** | `@nimiq/core` | Webpack, Vite | WebAssembly loaded through the bundler (Vite plugin, or async import in Webpack) |
| **`web`** | `@nimiq/core/web` | Vanilla browsers | Manual initialization with `init()` |
| **`nodejs`** | `@nimiq/core` | Node.js | Synchronous loading, no initialization needed |

The package supports web browsers and Node.js only, not WASI or other worker-enabled runtimes.

> **Why multiple builds?** Each JavaScript runtime handles WebAssembly differently. These builds ensure optimal loading and performance for your specific environment.

---

The package includes the WebAssembly binaries and TypeScript declarations.

## Browser Environments

### Vanilla JavaScript (ES Modules)

For direct browser usage without a bundler, use the `/web` export:

```html
<script type="module">
  import init, * as WebNimiq from '@nimiq/core/web';

  // Initialize the WebAssembly module
  await init();

  // Create and start the client
  const config = new WebNimiq.ClientConfiguration();
  config.logLevel('info');
  const client = await WebNimiq.Client.create(config.build());
  await client.waitForConsensusEstablished();

  console.log('Nimiq client is ready!');
</script>
```

::callout{icon="i-tabler-info-circle" color="info"}
The `await init()` call is mandatory with the web build.
::

### Hosting the WebAssembly File

When serving your application from a CDN, serve the package folder with its layout intact. The web build runs the client in a worker, and some crypto functions in a second worker that starts on first use. It loads their scripts, their WebAssembly files and its launcher files by paths relative to its entry file. Hosting only the main `.wasm` file breaks the client.

```js
// Automatic: loads from the package folder
await init()

// Manual: specify the URL of the main module's binary
await init({ module_or_path: '/cdn/path/to/web/main-wasm/index_bg.wasm' })
```

The URL only moves the main module. The workers still load their files relative to the entry file. Modern browsers cache WebAssembly binaries, so these requests only happen on first load.

## Bundler Integration

### Bundlers

Bundlers need a little setup. For Vite, add the `@nimiq/core/vite` plugin. For Webpack, import the package asynchronously. See the [Vite](/web-client/integrations/vite) and [Next.js](/web-client/integrations/nextjs) guides.

```js
import * as Nimiq from '@nimiq/core'

const config = new Nimiq.ClientConfiguration().build()
const client = await Nimiq.Client.create(config)
```

## Server Environments

### Node.js

Node.js uses the synchronous build – no initialization needed:

```js
import * as Nimiq from '@nimiq/core'

const config = new Nimiq.ClientConfiguration().build()
const client = await Nimiq.Client.create(config)
```

::callout{icon="i-tabler-info-circle" color="info"}
**Why no `init()`?**

The Node.js build reads the WebAssembly file directly from disk synchronously.
::

::callout{icon="i-tabler:help-circle" to="https://github.com/nimiq/developer-center/issues"}
**Need help with a different environment?** We are here to help you integrate Nimiq with any JavaScript runtime or deployment platform.
::

<!-- TODO: Bun, Cloudflare Workers, Deno, and TypeScript integration sections below are
     untested drafts (as of Oct 2025). Kept as a starting point if demand arises. -->

<!-- ### Bun Runtime

Bun supports both approaches:

```js
// Option 1: Synchronous (like Node.js)
import * as BunNimiq from '@nimiq/core'

// Option 2: Explicit web build
import init, * as BunNimiqWeb from '@nimiq/core/web'

await init()
```

Choose the approach that best fits your application architecture.

## Edge Runtime Environments

### Cloudflare Workers

Workers pre-compile WebAssembly modules. Configure your `wrangler.toml`:

```toml
[build.upload.wasm_modules]
nimiq = "./node_modules/@nimiq/core/web/nimiq_core_bg.wasm"
```

Then use the pre-compiled module:

```js
import init, * as WorkerNimiq from '@nimiq/core/web'
import nimiqWasm from 'nimiq' // Matches wrangler.toml name

export default {
  async fetch(request, env, ctx) {
    // Initialize with pre-compiled module
    await init(nimiqWasm)

    const client = await WorkerNimiq.Client.create(
      new WorkerNimiq.ClientConfiguration().build()
    )

    return new Response('Nimiq client ready')
  }
}
```

### Deno

Use the web build with Deno's fetch-style loading:

```js
import init, * as DenoNimiq from '@nimiq/core/web'

await init()
const client = await DenoNimiq.Client.create(
  new DenoNimiq.ClientConfiguration().build()
)
```

## TypeScript Integration

The package includes complete TypeScript definitions. For advanced usage with the web build:

```jsonc
{
  "compilerOptions": {
    "types": ["@nimiq/core/web"] // Adds init() and wasm-bindgen types
  }
}
```

This enables proper typing for the `init()` function and WebAssembly loader utilities. -->

## Additional Resources

- [Nimiq Core Package on npm](https://www.npmjs.com/package/@nimiq/core)
- [wasm-bindgen deployment targets](https://wasm-bindgen.github.io/wasm-bindgen/reference/deployment.html)
