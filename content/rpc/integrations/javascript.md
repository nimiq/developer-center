---
icon: i-logos:javascript
navigation:
  title: JavaScript Native
  order: 4
---

# Nimiq RPC with JavaScript

Pure JavaScript using fetch API and WebSocket - runtime agnostic.

Use standard JavaScript APIs for RPC calls without additional dependencies.

::callout{icon="i-tabler-info-circle" color="info"}
**Using Open RPC Servers**

The basic request below uses `rpc.nimiqwatch.com`, an open RPC server for testing and development. [Learn more about available open servers and their limitations](/rpc/open-servers).
::

---

## Basic Request

```javascript
const response = await fetch('https://rpc.nimiqwatch.com', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    jsonrpc: '2.0',
    method: 'getAccountByAddress',
    params: ['NQ07 0000 0000 0000 0000 0000 0000 0000 0000'],
    id: 1
  })
})

const { result } = await response.json()
console.log('Balance in Luna:', result.data.balance)
```

---

## WebSocket Subscription

The open servers do not accept WebSocket connections, so this example connects to your own node at its default address. See [RPC node setup](/rpc/rpc-node-setup).

```javascript
const ws = new WebSocket('ws://127.0.0.1:8648/ws?frame=text')

ws.onopen = () => {
  ws.send(JSON.stringify({
    jsonrpc: '2.0',
    method: 'subscribeForLogsByAddressesAndTypes',
    params: [['NQ07 0000 0000 0000 0000 0000 0000 0000 0000'], []],
    id: 1
  }))
}

ws.onmessage = (event) => {
  const data = JSON.parse(event.data)
  if (data.params) {
    console.log('New block log:', data.params.result.data)
  }
}
```

`?frame=text` makes the node send notifications as text; without it they arrive as binary frames. The second list filters by log type, such as `transfer` or `pay-fee`. An empty list matches every type.

The first message is the response with the subscription ID. Each later message holds the logs of one block, with `type` set to `applied-block` or `reverted-block`, so the client also learns about reverted blocks.

The WebSocket API cannot set an `Authorization` header, so this example assumes a node without `username` and `password`. From a browser page, also add the page's origin to `cors_domains` in `client.toml`. The node rejects WebSocket connections from origins not on that list.
