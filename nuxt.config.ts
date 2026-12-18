import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, relative } from 'node:path'
import { cwd, env } from 'node:process'
import { defineNuxtConfig } from 'nuxt/config'
import topLevelAwait from 'vite-plugin-top-level-await'
import wasm from 'vite-plugin-wasm'

const nimiqIcons = createRequire(import.meta.url)('nimiq-icons/icons.json')

const baseURL = '/'
const contentRoot = join(cwd(), 'content')
const cloudflareAccountId = env.CLOUDFLARE_ACCOUNT_ID ?? 'cf9baad7d68d7ee717f3339731e81dfb'

// Every deployment imports its own content into the database it uses, so previews
// must not share the production one. Workers Builds sets WORKERS_CI_BRANCH.
const contentDatabases = {
  production: { name: 'developer-center-dev-content', id: '8f747fba-1896-4e11-8081-5118f7a6f39f' },
  preview: { name: 'developer-center-preview-content', id: '334b5f35-3c90-4c11-9676-f437f1369751' },
}
const isPreviewBuild = !!env.WORKERS_CI_BRANCH && env.WORKERS_CI_BRANCH !== 'main'
const contentDatabase = isPreviewBuild ? contentDatabases.preview : contentDatabases.production
const cloudflareContentDbId = env.CLOUDFLARE_CONTENT_DB_ID ?? contentDatabase.id

function slugify(value: string) {
  return value.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

function getFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(dir, entry.name)
    if (entry.isDirectory()) {
      return getFiles(fullPath)
    }

    return entry.isFile() ? [fullPath] : []
  })
}

function isPublicDocFile(filePath: string) {
  const relativePath = relative(contentRoot, filePath).replace(/\\/g, '/')
  if (!relativePath.endsWith('.md')) {
    return false
  }

  if (['README.md', 'LICENSE.md', 'rpc/methods/[method].md'].includes(relativePath)) {
    return false
  }

  return !relativePath.split('/').some(segment => segment.startsWith('_'))
}

function contentFileToRoute(filePath: string) {
  const relativePath = relative(contentRoot, filePath).replace(/\\/g, '/')
  const withoutExtension = relativePath.replace(/\.md$/, '')
  const normalized = withoutExtension.toLowerCase()

  if (normalized === 'index') {
    return '/'
  }

  if (normalized.endsWith('/index')) {
    return `/${normalized.slice(0, -'/index'.length)}`
  }

  return `/${normalized}`
}

const contentRoutes = getFiles(contentRoot)
  .filter(isPublicDocFile)
  .map(contentFileToRoute)

const openRpcDocument = JSON.parse(readFileSync(join(cwd(), 'data/openrpc-document.json'), 'utf8')) as { methods?: Array<{ name: string }> }
const rpcMethodRoutes = (openRpcDocument.methods || []).map(method => `/rpc/methods/${slugify(method.name)}`)
// Prerender every page: a page rendered at runtime depends on the D1 content
// database, and 404s whenever its import is incomplete.
const prerenderRoutes = Array.from(new Set([...contentRoutes, ...rpcMethodRoutes]))

export default defineNuxtConfig({
  extends: ['docus'],
  modules: ['@nuxt/eslint'],
  ssr: true,
  devtools: {
    enabled: true,
  },
  eslint: {
    config: {
      standalone: false,
    },
  },
  app: {
    baseURL,
    head: {
      meta: [
        { name: 'theme-color', content: '#f6b221' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { property: 'og:title', content: 'Nimiq Developer Center' },
        { property: 'og:description', content: 'Guides, resources and tips on how to create with Nimiq. Start building the future now!' },
        { property: 'og:url', content: 'https://nimiq.com/developers' },
        { property: 'og:image', content: `${baseURL.replace(/\/$/, '')}/og-image.png` },
        { property: 'og:site_name', content: 'Nimiq Developer Center' },
        { property: 'og:type', content: 'website' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:site', content: '@nimiq' },
        { name: 'twitter:creator', content: '@nimiq' },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: 'anonymous' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Mulish:wght@400;500;600;700;800&family=Fira+Code:wght@400;500;600;700&display=swap',
        },
        { rel: 'apple-touch-icon', sizes: '180x180', href: `${baseURL}favicons/apple-touch-icon.png` },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: `${baseURL}favicons/favicon-32x32.png` },
        { rel: 'icon', type: 'image/png', sizes: '16x16', href: `${baseURL}favicons/favicon-16x16.png` },
        { rel: 'mask-icon', href: `${baseURL}favicons/safari-pinned-tab.svg`, color: '#eaaf0c' },
        { rel: 'shortcut icon', href: `${baseURL}favicons/favicon.ico` },
      ],
    },
  },
  css: ['~/assets/css/main.css', 'katex/dist/katex.min.css'],
  compatibilityDate: '2025-07-22',
  future: {
    compatibilityVersion: 4,
  },
  nitro: {
    cloudflare: {
      deployConfig: true,
      wrangler: {
        account_id: cloudflareAccountId,
        d1_databases: [
          {
            binding: 'DB',
            database_name: contentDatabase.name,
            database_id: cloudflareContentDbId,
            preview_database_id: contentDatabases.preview.id,
          },
        ],
        name: 'developer-center-dev-worker',
        observability: { logs: { enabled: true, invocation_logs: true } },
      },
    },
    preset: 'cloudflare_module',
    prerender: {
      crawlLinks: true,
      failOnError: true,
      // Nuxt defaults to 4 per CPU core. OG images render one at a time, so a
      // larger batch of pages queues them past their 15s render timeout.
      concurrency: 8,
      autoSubfolderIndex: false,
      // Never prerender the trailing-slash form of a route. It emits
      // <route>/index.html next to <route>.html, and both share a single
      // <route>/_payload.json whose entry is keyed by kebabCase(route.path) —
      // '-mini-apps-' vs '-mini-apps'. Only the form that wrote the payload
      // hydrates; the other renders correct HTML and then swaps itself for the
      // not-found page. With only <route>.html present, Cloudflare's
      // auto-trailing-slash handling redirects '/route/' to '/route' instead.
      ignore: [(route: string) => route.length > 1 && route.endsWith('/')],
      routes: prerenderRoutes,
    },
    routeRules: {
      '/__og-image__/**': { prerender: false },
      '/api/**': { cors: true },
      // Redirects for mini-apps pages moved into tutorials/development/features sections
      '/mini-apps/build-with-ai': { redirect: '/mini-apps/development/build-with-ai' },
      '/mini-apps/load-local-mini-app': { redirect: '/mini-apps/development/load-local-mini-app' },
      '/mini-apps/device-identifier': { redirect: '/mini-apps/features/device-identifier' },
      '/mini-apps/evm-tokens': { redirect: '/mini-apps/features/evm-tokens' },
      '/mini-apps/localization': { redirect: '/mini-apps/features/localization' },
      '/mini-apps/dual-chain-mini-app-tutorial': { redirect: '/mini-apps/tutorials/dual-chain-mini-app-tutorial' },
      '/mini-apps/mini-app-tutorial': { redirect: '/mini-apps/tutorials/mini-app-tutorial' },
      // Matching redirects for the raw markdown routes (consumed by llms.txt, MCP, and the "view as markdown" links)
      '/raw/mini-apps/build-with-ai.md': { redirect: '/raw/mini-apps/development/build-with-ai.md' },
      '/raw/mini-apps/load-local-mini-app.md': { redirect: '/raw/mini-apps/development/load-local-mini-app.md' },
      '/raw/mini-apps/device-identifier.md': { redirect: '/raw/mini-apps/features/device-identifier.md' },
      '/raw/mini-apps/evm-tokens.md': { redirect: '/raw/mini-apps/features/evm-tokens.md' },
      '/raw/mini-apps/localization.md': { redirect: '/raw/mini-apps/features/localization.md' },
      '/raw/mini-apps/dual-chain-mini-app-tutorial.md': { redirect: '/raw/mini-apps/tutorials/dual-chain-mini-app-tutorial.md' },
      '/raw/mini-apps/mini-app-tutorial.md': { redirect: '/raw/mini-apps/tutorials/mini-app-tutorial.md' },
    },
  },
  site: {
    url: 'https://nimiq.dev',
    name: 'Nimiq Developer Center',
  },
  robots: {
    robotsTxt: false,
  },
  sitemap: {
    // Generate sitemap.xml at build time, like sitemap.md and llms.txt
    zeroRuntime: true,
  },
  llms: {
    domain: 'https://nimiq.dev',
    title: 'Nimiq Developer Center',
    description: 'Guides, resources and tips on how to create with Nimiq. Start building the future now!',
    full: {
      title: 'Full Documentation',
      description: 'Full documentation of the Nimiq Developer Center.',
    },
  },
  icon: {
    provider: 'iconify',
    customCollections: [
      {
        prefix: 'custom',
        dir: './app/assets/icons',
      },
      nimiqIcons,
    ],
    clientBundle: {
      scan: true,
      includeCustomCollections: true,
      sizeLimitKb: 512,
    },
  },
  content: {
    experimental: {
      sqliteConnector: 'native',
    },
    build: {
      markdown: {
        contentHeading: false,
        highlight: {
          langs: ['bash', 'diff', 'json', 'js', 'jsx', 'ts', 'tsx', 'html', 'css', 'vue', 'svelte', 'shell', 'sh', 'md', 'yaml', 'rust', 'toml', 'python', 'solidity'],
        },
        remarkPlugins: { 'remark-math': {}, [join(cwd(), 'remark-extract-title.mjs')]: {}, [join(cwd(), 'remark-reference-links.mjs')]: {} },
        rehypePlugins: { 'rehype-katex': {} },
      },
    },
  },
  ui: {
    fonts: false,
    colorMode: true,
    content: false,
    mdc: true,
    theme: {
      colors: ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral'],
    },
  },
  vite: {
    plugins: [wasm(), topLevelAwait()],
  },
  mcp: {
    enabled: true,
  },
} as any)
