---
icon: i-tabler:terminal-2
navigation:
  title: Raw Requests
  order: 1
---

# Nimiq RPC Raw HTTP/WebSocket Requests

Direct calls using curl, wget, or any HTTP client - no dependencies required.

Useful for quick testing, shell scripts, or integrating with any programming language that supports HTTP requests.

For a friendlier command-line experience, we recommend [ARPL](/rpc/integrations/arpl), a tool to interact with Nimiq RPC servers from the command line.

::callout{icon="i-tabler-info-circle" color="info"}
**Using Open RPC Servers**

The request below uses `rpc.nimiqwatch.com`, an open RPC server for testing and development. [Learn more about available open servers and their limitations](/rpc/open-servers).
::

## Request

```bash
curl -X POST https://rpc.nimiqwatch.com \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "getTransactionsByAddress",
    "params": ["NQ07 0000 0000 0000 0000 0000 0000 0000 0000", 500, null],
    "id": 1
  }'
```

An address can be written with or without spaces, or as 40 hex characters. Every parameter needs a place in the list; use `null` for an optional one you leave out.

---

## WebSocket Subscription

The open servers do not accept WebSocket connections, so this example connects to your own node at its default address. See [RPC node setup](/rpc/rpc-node-setup). It uses [websocat](https://github.com/vi/websocat), which you can install with `brew install websocat`.

```bash
websocat 'ws://127.0.0.1:8648/ws?frame=text'
```

Then paste this request and press Enter. The node answers with the subscription ID, then sends the hash of each new block.

```json
{ "jsonrpc": "2.0", "method": "subscribeForHeadBlockHash", "params": [], "id": 1 }
```

This works with a node that has no `username` and `password` set.
