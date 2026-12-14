---
title: Faucet
icon: i-tabler:droplet
outline: deep
description: Get free NIM for development and testing on Nimiq Testnet.
navigation:
  title: Faucet
  order: 3
---

# Faucet

The Nimiq Faucet provides **testnet NIM only** and is intended for development and testing purposes.

Accessible via a web interface or a simple API, it gives you test NIM to try transactions without spending real funds.

## Interactive Playground

Paste a **testnet** Nimiq address in the interface below to request funds.

::faucet-playground
::

## Network Details

The faucet supports the Nimiq Testnet. It sends a fixed amount per request and limits how often each address and IP address can request funds.

| Feature | Testnet |
| :--- | :--- |
| **URL** | `https://faucet.pos.nimiq-testnet.com` |
| **Amount per request** | 110,000 NIM |
| **Rate Limit** | Per address and per IP address |
| **Intended Use** | Development and testing |

## API Reference

Developers can interact with the faucet programmatically via HTTP requests. This is particularly useful for automated testing pipelines.

**Endpoint:** `POST https://faucet.pos.nimiq-testnet.com/tapit`

### Parameters

The endpoint accepts a form-urlencoded or JSON body with one parameter:

| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `address` | `string` | **Yes** | The recipient's Nimiq address in User-Friendly format (e.g., `NQ...`). |

### Response

The API returns a JSON object indicating the result of the operation. A successful request returns:

```json
{
  "success": true,
  "msg": "Your NIM are on it's way!",
  "expectedBlocks": 1
}
```

A failed request returns `success: false`, an `error` code and a message:

```json
{
  "success": false,
  "error": "RATE_LIMIT",
  "wait": 3600,
  "msg": "..."
}
```

| Error | Meaning |
| :--- | :--- |
| `INVALID_ADDRESS` | The address is not a valid Nimiq address. |
| `RATE_LIMIT` | The address or IP address requested funds too recently. `wait` is the number of seconds until the next request. |
| `GEOBLOCKED` | The faucet is not available in the requester's region. |
| `OUT_OF_FUNDS` | The faucet's balance is too low. |
| `TRANSACTION_FAILED` | The faucet could not send the transaction. Try again. |

## Integration Examples

Implement the faucet in your application or scripts using standard HTTP clients.

::code-group

```ts [TypeScript]
interface FaucetResponse {
  success: boolean
  msg: string
  error?: string
  wait?: number
  expectedBlocks?: number
}

async function requestFunds(address: string): Promise<FaucetResponse> {
  const params = new URLSearchParams({ address })

  const response = await fetch('https://faucet.pos.nimiq-testnet.com/tapit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params
  })

  return await response.json()
}

// Usage
const result = await requestFunds('NQ07 0000 0000 0000 0000 0000 0000 0000 0000')
console.log(result)
```

```js [JavaScript]
async function requestFunds(address) {
  const params = new URLSearchParams({ address })

  const response = await fetch('https://faucet.pos.nimiq-testnet.com/tapit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params
  })

  return await response.json()
}

// Usage
const result = await requestFunds('NQ07 0000 0000 0000 0000 0000 0000 0000 0000')
console.log(result)
```

```python [Python]
import requests

def request_funds(address):
    url = "https://faucet.pos.nimiq-testnet.com/tapit"
    data = {"address": address}
    response = requests.post(url, data=data)
    return response.json()

# Usage
result = request_funds("NQ07 0000 0000 0000 0000 0000 0000 0000 0000")
print(result)
```

```sh [curl]
curl -X POST https://faucet.pos.nimiq-testnet.com/tapit \
     -d "address=NQ07 0000 0000 0000 0000 0000 0000 0000 0000"
```

::

### Faucet Status

You can query the faucet's current status, including its balance and the amount it sends per request.

**Endpoint:** `GET https://faucet.pos.nimiq-testnet.com/info`

::code-group

```ts [TypeScript]
async function getFaucetInfo() {
  const response = await fetch('https://faucet.pos.nimiq-testnet.com/info')
  return await response.json()
}

// Usage
const info = await getFaucetInfo()
console.log(info)
```

```js [JavaScript]
async function getFaucetInfo() {
  const response = await fetch('https://faucet.pos.nimiq-testnet.com/info')
  return await response.json()
}

// Usage
const info = await getFaucetInfo()
console.log(info)
```

```python [Python]
import requests

def get_faucet_info():
    url = "https://faucet.pos.nimiq-testnet.com/info"
    response = requests.get(url)
    return response.json()

# Usage
info = get_faucet_info()
print(info)
```

```sh [curl]
curl -s https://faucet.pos.nimiq-testnet.com/info
```

::

### Response Data

| Field | Type | Description |
| :--- | :--- | :--- |
| `network` | `string` | The network identifier (e.g., `test`). |
| `address` | `string` | The Nimiq address of the faucet itself. |
| `balance` | `number` | The current NIM balance available in the faucet. |
| `dispenseAmount` | `number` | The amount the faucet sends per request, in NIM. |
| `dispensesRemaining` | `number` | Estimated number of dispenses remaining based on current balance. |
| `availableInRegion` | `boolean` | Whether the faucet is available in the requester's geographical region. |

**Example Response:**

```json
{
  "network": "test",
  "address": "NQ...",
  "balance": 123456.78,
  "dispenseAmount": 110000,
  "dispensesRemaining": 1122,
  "availableInRegion": true
}
```
