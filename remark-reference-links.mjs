import { posix } from 'node:path'

const REFERENCE_DIR = '/content/web-client/reference/'

// Remark plugin: the web-client reference (Typedoc output and its index) links
// between files by relative, case-sensitive path (`../classes/PublicKey.md`).
// Pages are served in lowercase and without extension, so point the links at the
// routes.
export default function remarkReferenceLinks() {
  return (tree, file) => {
    const path = (file.path || '').replace(/\\/g, '/')
    const start = path.indexOf(REFERENCE_DIR)
    if (start === -1)
      return

    const dir = posix.dirname(path.slice(start + '/content'.length))
    rewriteLinks(tree, dir)
  }
}

function rewriteLinks(node, dir) {
  if (node.type === 'link' || node.type === 'definition')
    node.url = toRoute(node.url, dir)
  node.children?.forEach(child => rewriteLinks(child, dir))
}

function toRoute(url, dir) {
  const match = /^(?![a-z]+:|\/)([^#]+?)(?:\.md)?(#.*)?$/i.exec(url)
  if (!match)
    return url
  const route = posix.join(dir, match[1]).toLowerCase().replace(/\/index$/, '')
  return `${route}${match[2] || ''}`
}
