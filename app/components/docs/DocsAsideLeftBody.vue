<script setup lang="ts">
import type { ContentNavigationItem } from '@nuxt/content'
import type { OpenrpcDocument } from '@open-rpc/meta-schema'
import openRpcDocument from '../../../data/openrpc-document.json'
import { loadMethods } from '../../utils/rpc'

const navigation = inject<Ref<ContentNavigationItem[]>>('navigation')
const route = useRoute()

const currentModule = computed(() => route.path.split('/').filter(Boolean)[0] || '')
const isRpcMethodsPage = computed(() => {
  return route.path === '/rpc/methods'
    || route.path === '/rpc/methods/'
    || route.path.startsWith('/rpc/methods/')
})

const filteredNavigation = computed<ContentNavigationItem[]>(() => {
  if (!navigation?.value) {
    return []
  }

  if (!currentModule.value) {
    return navigation.value
  }

  const moduleNavigation = navigation.value.find((item) => {
    const itemSegment = item.path?.split('/').filter(Boolean)[0] || ''
    return itemSegment === currentModule.value
  })

  if (moduleNavigation?.children?.length) {
    return moduleNavigation.children
  }

  return moduleNavigation ? [moduleNavigation] : navigation.value
})

const { data: rpcMethodGroups } = await useAsyncData('rpc-sidebar-method-groups', () => loadMethods(openRpcDocument as OpenrpcDocument))

type SidebarNavigationItem = ContentNavigationItem & {
  class?: string
  defaultOpen?: boolean
  icon?: string
  target?: string
}

const protocolNavigationOrder = [
  '',
  'accounts',
  'transactions',
  'consensus',
  'validators',
  'economics',
  'node-sync',
  'storage',
  'glossary',
] as const

const protocolNavigationRank = new Map<string, number>(
  protocolNavigationOrder.map((segment, index) => [segment, index]),
)

const miniAppsNavigationOrder = [
  '',
  'ideas',
  'tutorials',
  'development',
  'features',
  'api-reference',
  'faq',
] as const

const miniAppsNavigationRank = new Map<string, number>(
  miniAppsNavigationOrder.map((segment, index) => [segment, index]),
)

// Within-folder order for mini-apps sections, keyed by folder segment then leaf
// slug. Nuxt Content sorts children alphabetically by default, so each folder
// whose order matters is listed explicitly here ('' is the folder's index page).
const miniAppsChildOrder: Record<string, readonly string[]> = {
  'tutorials': ['mini-app-tutorial', 'dual-chain-mini-app-tutorial'],
  'development': ['load-local-mini-app', 'build-with-ai'],
  'features': ['evm-tokens', 'localization', 'device-identifier', 'fullscreen'],
  'api-reference': ['', 'nimiq-provider', 'ethereum-provider'],
}

const bridgeNavigationOrder = [
  '',
  'how-it-works',
  'security-and-trust',
  'operating',
  'reference',
  'faq',
] as const

const bridgeNavigationRank = new Map<string, number>(
  bridgeNavigationOrder.map((segment, index) => [segment, index]),
)

// The bridge app, listed after the bridge overview. It opens in a new tab.
const bridgeAppLink: SidebarNavigationItem = {
  title: 'Bridge app',
  path: 'https://lets.bridge.nimiq-devnet.com',
  target: '_blank',
  icon: 'i-tabler-world',
}

// Within-folder order for bridge sections, same reason as mini-apps above.
// Nested folders are keyed by their path below /bridge, e.g. 'reference/nimiq'.
const bridgeChildOrder: Record<string, readonly string[]> = {
  'how-it-works': ['the-round-trip', 'oracles', 'lock-and-mint', 'burn-and-release'],
  'reference': ['nimiq', 'evm', 'relayer', 'rpc'],
  'reference/nimiq': ['bridge-contract', 'oracle-contract', 'chain-config'],
  'reference/evm': ['bridge-contract', 'oracle-contract'],
  'operating': ['set-up', 'send-a-transfer', 'deploy-a-bridge', 'run-a-relayer', 'operator-actions', 'oracle-verifier'],
}

// Folders without an index page are labeled from their folder name, which turns 'evm' into
// 'Evm'. These labels replace it.
const bridgeFolderTitles: Record<string, string> = {
  '/bridge/reference/evm': 'EVM',
}

// Fixes bridge folder labels, and keeps the Reference section collapsed unless the current
// page is in it.
function adjustBridgeItem(item: SidebarNavigationItem): SidebarNavigationItem {
  const path = normalizePath(item.path || '')
  const adjusted: SidebarNavigationItem = {
    ...item,
    title: bridgeFolderTitles[path] ?? item.title,
    children: item.children?.map(adjustBridgeItem),
  }
  if (path === '/bridge/reference') {
    adjusted.defaultOpen = normalizePath(route.path).startsWith('/bridge/reference/')
  }
  return adjusted
}

const sidebarNavigation = computed<SidebarNavigationItem[]>(() => {
  if (!isRpcMethodsPage.value) {
    if (currentModule.value === 'protocol') {
      return sortProtocolNavigation(filteredNavigation.value)
    }

    if (currentModule.value === 'mini-apps') {
      return sortMiniAppsNavigation(filteredNavigation.value)
    }

    if (currentModule.value === 'bridge') {
      const [overview, ...rest] = sortBridgeNavigation(filteredNavigation.value).map(adjustBridgeItem)
      return overview ? [overview, bridgeAppLink, ...rest] : rest
    }

    return filteredNavigation.value
  }

  const activePath = normalizePath(route.path)

  return filteredNavigation.value.map((item) => {
    if (normalizePath(item.path || '') !== '/rpc/methods') {
      return item
    }

    return {
      ...item,
      defaultOpen: true,
      children: [
        {
          title: 'All',
          path: '/rpc/methods/',
          icon: 'i-tabler:grid-dots',
        },
        ...(rpcMethodGroups.value || []).filter(group => group.methods.length > 0).map(group => ({
          title: group.text,
          icon: group.icon,
          path: `/rpc/methods/_group/${group.text.toLowerCase().replace(/\s+/g, '-')}`,
          defaultOpen: group.methods.some(method => normalizePath(method.link) === activePath),
          children: group.methods.map(method => ({
            title: method.name,
            path: method.link,
            class: 'font-mono text-sm',
          })),
        })),
      ],
    }
  })
})

function normalizePath(path: string) {
  return path.replace(/\/+$/, '') || '/'
}

function sortProtocolNavigation(items: SidebarNavigationItem[]) {
  return [...items].sort((a, b) => {
    const rankA = getProtocolNavigationRank(a)
    const rankB = getProtocolNavigationRank(b)

    if (rankA !== rankB) {
      return rankA - rankB
    }

    return (a.title || '').localeCompare(b.title || '')
  })
}

function getProtocolNavigationRank(item: SidebarNavigationItem) {
  const segment = getProtocolSegment(item)
  return protocolNavigationRank.get(segment) ?? Number.MAX_SAFE_INTEGER
}

function getProtocolSegment(item: SidebarNavigationItem) {
  const candidatePath = item.path || item.children?.[0]?.path || ''
  const segments = normalizePath(candidatePath).split('/').filter(Boolean)

  if (segments[0] !== 'protocol') {
    return ''
  }

  return segments[1] || ''
}

function sortMiniAppsNavigation(items: SidebarNavigationItem[]) {
  return [...items]
    .sort((a, b) => {
      const rankA = getMiniAppsNavigationRank(a)
      const rankB = getMiniAppsNavigationRank(b)

      if (rankA !== rankB) {
        return rankA - rankB
      }

      return (a.title || '').localeCompare(b.title || '')
    })
    .map((item) => {
      const segment = getMiniAppsSegment(item)
      if (segment && item.children?.length && miniAppsChildOrder[segment]) {
        return { ...item, children: sortMiniAppsChildren(item.children, segment) }
      }
      return item
    })
}

function sortMiniAppsChildren(items: SidebarNavigationItem[], parentSegment: string) {
  const order = miniAppsChildOrder[parentSegment] ?? []
  const rank = new Map<string, number>(order.map((segment, index) => [segment, index]))

  return [...items].sort((a, b) => {
    const rankA = rank.get(getMiniAppsChildSegment(a)) ?? Number.MAX_SAFE_INTEGER
    const rankB = rank.get(getMiniAppsChildSegment(b)) ?? Number.MAX_SAFE_INTEGER

    if (rankA !== rankB) {
      return rankA - rankB
    }

    return (a.title || '').localeCompare(b.title || '')
  })
}

function getMiniAppsSegment(item: SidebarNavigationItem) {
  const candidatePath = item.path || item.children?.[0]?.path || ''
  const segments = normalizePath(candidatePath).split('/').filter(Boolean)

  if (segments[0] !== 'mini-apps') {
    return null
  }

  return segments[1] || ''
}

function getMiniAppsNavigationRank(item: SidebarNavigationItem) {
  const segment = getMiniAppsSegment(item)

  if (segment === null) {
    return Number.MAX_SAFE_INTEGER
  }

  return miniAppsNavigationRank.get(segment) ?? Number.MAX_SAFE_INTEGER
}

function getMiniAppsChildSegment(item: SidebarNavigationItem) {
  const candidatePath = item.path || ''
  const segments = normalizePath(candidatePath).split('/').filter(Boolean)
  return segments[2] || ''
}

function sortBridgeNavigation(items: SidebarNavigationItem[]) {
  return [...items]
    .sort((a, b) => {
      const rankA = getBridgeNavigationRank(a)
      const rankB = getBridgeNavigationRank(b)

      if (rankA !== rankB) {
        return rankA - rankB
      }

      return (a.title || '').localeCompare(b.title || '')
    })
    .map((item) => {
      const segment = getBridgeSegment(item)
      if (segment && item.children?.length && bridgeChildOrder[segment]) {
        return { ...item, children: sortBridgeChildren(item.children, segment) }
      }
      return item
    })
}

function sortBridgeChildren(items: SidebarNavigationItem[], parentKey: string): SidebarNavigationItem[] {
  const order = bridgeChildOrder[parentKey] ?? []
  const rank = new Map<string, number>(order.map((segment, index) => [segment, index]))
  // Path segment index of the children: 0 is 'bridge', then one per level of parentKey.
  const depth = parentKey.split('/').length + 1

  return [...items]
    .sort((a, b) => {
      const rankA = rank.get(getBridgeChildSegment(a, depth)) ?? Number.MAX_SAFE_INTEGER
      const rankB = rank.get(getBridgeChildSegment(b, depth)) ?? Number.MAX_SAFE_INTEGER

      if (rankA !== rankB) {
        return rankA - rankB
      }

      return (a.title || '').localeCompare(b.title || '')
    })
    .map((item) => {
      const childKey = `${parentKey}/${getBridgeChildSegment(item, depth)}`
      if (item.children?.length && bridgeChildOrder[childKey]) {
        return { ...item, children: sortBridgeChildren(item.children, childKey) }
      }
      return item
    })
}

function getBridgeSegment(item: SidebarNavigationItem) {
  const candidatePath = item.path || item.children?.[0]?.path || ''
  const segments = normalizePath(candidatePath).split('/').filter(Boolean)

  if (segments[0] !== 'bridge') {
    return null
  }

  return segments[1] || ''
}

function getBridgeNavigationRank(item: SidebarNavigationItem) {
  const segment = getBridgeSegment(item)

  if (segment === null) {
    return Number.MAX_SAFE_INTEGER
  }

  return bridgeNavigationRank.get(segment) ?? Number.MAX_SAFE_INTEGER
}

function getBridgeChildSegment(item: SidebarNavigationItem, depth: number) {
  const candidatePath = item.path || item.children?.[0]?.path || ''
  const segments = normalizePath(candidatePath).split('/').filter(Boolean)
  return segments[depth] || ''
}
</script>

<template>
  <UContentNavigation
    highlight
    :navigation="sidebarNavigation"
  />
</template>
