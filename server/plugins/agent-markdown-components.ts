import type { OpenrpcDocument } from '@open-rpc/meta-schema'
import type { NimiqRpcMethod } from '~~/app/utils/rpc'
import { defineNitroPlugin } from 'nitropack/runtime'
import { loadMethods } from '~~/app/utils/rpc'
import openRpcDocument from '~~/data/openrpc-document.json'

type MinimarkNode = string | [string, Record<string, unknown>, ...MinimarkNode[]]

type Network = 'mainnet' | 'testnet'
type ByNetwork<T> = Record<Network, T[]>

interface RpcServer {
  name: string
  endpoint: string
  maintainer: string
}

interface Explorer {
  name: string
  link: string
  description?: string
  developer: string | null
}

const NETWORKS: { key: Network, label: string }[] = [
  { key: 'mainnet', label: 'Mainnet' },
  { key: 'testnet', label: 'Testnet' },
]

// Some MDC components in `content/` are Vue components that load their data at
// runtime, so the markdown served to agents (`/raw/**.md`, `llms-full.txt`, the
// MCP `get-page` tool) would only contain the empty component tag. Each
// renderer here writes the same data as plain markdown in its place.
const renderers: Record<string, () => Promise<MinimarkNode[]>> = {
  'rpc-methods-grid': renderRpcMethods,
  'rpc-open-servers': renderRpcOpenServers,
  'blockchain-explorers': renderBlockchainExplorers,
}

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('agent-discovery:document', async (_event, page) => {
    const nodes = page?.body?.value as MinimarkNode[] | undefined
    if (!Array.isArray(nodes))
      return

    for (let i = nodes.length - 1; i >= 0; i--) {
      const node = nodes[i]
      const render = Array.isArray(node) ? renderers[node[0]] : undefined
      if (render)
        nodes.splice(i, 1, ...await render())
    }
  })
})

let rpcMethodNodes: Promise<MinimarkNode[]> | undefined

function renderRpcMethods(): Promise<MinimarkNode[]> {
  rpcMethodNodes ||= loadMethods(openRpcDocument as OpenrpcDocument).then(groups => groups
    .filter(group => group.methods.length > 0)
    .flatMap(group => [
      ['h2', {}, group.text],
      ['ul', {}, ...group.methods.map(renderRpcMethod)],
    ] satisfies MinimarkNode[]))
  return rpcMethodNodes
}

function renderRpcMethod(method: NimiqRpcMethod): MinimarkNode {
  const item: MinimarkNode = [
    'li',
    {},
    ['a', { href: method.link }, ['code', {}, method.name]],
    ` — ${withFinalPeriod(method.description)}`,
  ]

  if (method.input.length > 0) {
    item.push(
      ' Parameters: ',
      ...method.input.flatMap((param, i): MinimarkNode[] => [
        ...(i > 0 ? [', '] : []),
        ['code', {}, `${param.key}${param.required ? '' : '?'}: ${param.type}`],
      ]),
      '.',
    )
  }

  return item
}

// Same data as `RpcOpenServers.vue`, via the cached API route. A list rather
// than a table: tables stringify as verbose HTML.
async function renderRpcOpenServers(): Promise<MinimarkNode[]> {
  const servers = await fetchByNetwork<RpcServer>('/api/rpc-servers')
  if (!servers)
    return [unavailable('The list of open RPC servers')]

  return NETWORKS.flatMap(({ key, label }): MinimarkNode[] => [
    ['h2', {}, label],
    servers[key]?.length
      ? ['ul', {}, ...servers[key].map((server): MinimarkNode => [
          'li',
          {},
          ['strong', {}, server.name],
          ': ',
          ['code', {}, server.endpoint],
          ` — maintained by ${server.maintainer}`,
        ])]
      : ['p', {}, `No public ${label.toLowerCase()} servers are listed.`],
  ])
}

// Same data as `BlockchainExplorers.vue`, via the cached API route
async function renderBlockchainExplorers(): Promise<MinimarkNode[]> {
  const explorers = await fetchByNetwork<Explorer>('/api/blockchain-explorers')
  if (!explorers)
    return [unavailable('The list of blockchain explorers')]

  return NETWORKS.flatMap(({ key, label }): MinimarkNode[] => [
    ['h2', {}, label],
    explorers[key]?.length
      ? ['ul', {}, ...explorers[key].map((explorer): MinimarkNode => [
          'li',
          {},
          ['a', { href: explorer.link }, explorer.name.replace(' Testnet', '')],
          ` — ${explorer.developer ? `by ${explorer.developer}` : 'community'}`,
          ...(explorer.description ? [`. ${withFinalPeriod(explorer.description)}`] : []),
        ])]
      : ['p', {}, `No ${label.toLowerCase()} explorers are listed.`],
  ])
}

async function fetchByNetwork<T>(route: string): Promise<ByNetwork<T> | null> {
  try {
    return await $fetch<ByNetwork<T>>(route)
  }
  catch (error) {
    console.error(`[agent-markdown] Failed to load ${route}:`, error)
    return null
  }
}

function unavailable(what: string): MinimarkNode {
  return ['p', {}, `${what} could not be loaded. See the HTML version of this page.`]
}

function withFinalPeriod(text = '') {
  const trimmed = text.trim()
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`
}
