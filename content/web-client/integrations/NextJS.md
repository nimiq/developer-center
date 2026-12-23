---
title: Nimiq Web Client Next.js Integration
icon: i-logos:nextjs-icon
description: Set up the Nimiq Web Client with Next.js.
pageFooterLeftText: 'Page inspired by [DovAzencot](https://github.com/DovAzencot/nimiq-nextjs/)'
navigation:
  title: Next.js
  order: 3
---

# Nimiq Web Client Next.js Integration

Integrate the Nimiq Web Client with Next.js.

## Quick Start with Template

Get started instantly with our pre-configured Next.js starter:

```bash
npx degit onmax/nimiq-starter/starters/nextjs-webpack my-nimiq-app
cd my-nimiq-app && pnpm install && pnpm dev
```

::callout{icon="i-tabler-info-circle" color="info" title="Community Contribution"}

The Next.js starter is based on the original implementation by [DovAzencot](https://github.com/DovAzencot/nimiq-nextjs/).
::

## Installation

### Quick Start

Install the Nimiq Web Client package:

::code-group

```bash [pnpm]
pnpm add @nimiq/core
```

```bash [npm]
npm install @nimiq/core
```

```bash [yarn]
yarn add @nimiq/core
```

```bash [bun]
bun add @nimiq/core
```

::

## Configuration & Usage

Next.js builds with Turbopack by default. The configuration below sets up webpack, so run the dev server and the build with the `--webpack` flag, as the starter does:

```json [package.json]
{
  "scripts": {
    "dev": "next dev --webpack",
    "build": "next build --webpack",
    "start": "next start"
  }
}
```

::code-group

```javascript [next.config.js]
import path from 'node:path'

/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config, { isServer }) => {
    config.experiments = {
      ...config.experiments,
      asyncWebAssembly: true,
      topLevelAwait: true,
    }

    config.module.rules.push({
      test: /\.wasm$/,
      type: 'webassembly/async',
    })

    config.resolve = {
      ...config.resolve,
      alias: {
        ...config.resolve?.alias,
        '@nimiq/core': path.resolve('./node_modules/@nimiq/core/bundler/index.js'),
      },
      fallback: {
        ...config.resolve?.fallback,
        path: false,
        fs: false,
      },
      extensions: [...(config.resolve?.extensions || []), '.js', '.mjs'],
    }

    if (!isServer) {
      config.optimization = {
        ...config.optimization,
        splitChunks: {
          ...config.optimization?.splitChunks,
          cacheGroups: {
            ...(config.optimization?.splitChunks)?.cacheGroups,
            nimiq: {
              test: /@nimiq/,
              name: 'nimiq',
              chunks: 'all',
              priority: 10,
            },
          },
        },
      }
    }

    return config
  },
}

export default nextConfig
```

```tsx [hooks/useNimiq.ts]
import { Client, ClientConfiguration } from '@nimiq/core'
import { useEffect, useState } from 'react'

export function useNimiq() {
  const [client, setClient] = useState<Client | null>(null)
  const [blockHeight, setBlockHeight] = useState(0)
  const [networkId, setNetworkId] = useState<number | null>(null)
  const [isConnecting, setIsConnecting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true

    async function init() {
      setIsConnecting(true)
      try {
        const config = new ClientConfiguration()
        const nimiqClient = await Client.create(config.build())
        await nimiqClient.waitForConsensusEstablished()

        if (mounted) {
          // Wrapped in a function: React would call the client proxy as an updater
          setClient(() => nimiqClient)
          setBlockHeight(await nimiqClient.getHeadHeight())
          setNetworkId(await nimiqClient.getNetworkId())
        }
      }
      catch (err) {
        if (mounted)
          setError(err instanceof Error ? err.message : 'Failed to connect')
      }
      finally {
        if (mounted)
          setIsConnecting(false)
      }
    }

    init()
    return () => {
      mounted = false
    }
  }, [])

  return { client, blockHeight, networkId, isConnecting, error }
}
```

```tsx [pages/wallet.tsx]
import { useNimiq } from '../hooks/useNimiq'

export default function Wallet() {
  const { blockHeight, networkId, isConnecting, error } = useNimiq()

  if (isConnecting)
    return <p>Connecting to blockchain...</p>
  if (error) {
    return (
      <p>
        Error:
        {error}
      </p>
    )
  }

  return (
    <div>
      <h1>Nimiq Wallet</h1>
      <p>
        Block Height:
        {blockHeight.toLocaleString()}
      </p>
      <p>
        Network ID:
        {networkId}
      </p>
    </div>
  )
}
```

::

## Next steps

Once your client is connected, see the [guides](/web-client/guides/query-the-blockchain) to start building. For other integration options, see [Vite](/web-client/integrations/vite), [Nuxt](/web-client/integrations/nuxt), [ESM](/web-client/integrations/esm), or [CommonJS](/web-client/integrations/commonjs).
