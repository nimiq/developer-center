---
title: Relayer
description: What the relayer does, what it holds, and what it exposes.
icon: i-tabler-transfer
navigation:
  title: Relayer
  order: 3
---

# Relayer

The relayer is `evm-bridge-monitor`, one process that runs two workers and an HTTP API. One worker carries Nimiq macro block headers to the EVM oracle, and the other carries burn records from the EVM oracle to the Nimiq oracle. The relayer never mints or releases, and its keys cannot redeem a transfer. It only writes the values that mints and releases are proven against. Why that makes it a trusted role, and what it could do if dishonest, is explained in [oracles](/bridge/how-it-works/oracles).

Running one is covered in [run a relayer](/bridge/operating/run-a-relayer).

## The two directions

### Nimiq to EVM: headers

The EVM oracle accepts only the header one [header interval](/bridge/reference/evm/oracle-contract#state) after the last one it holds: the next macro block, or the next election block for an oracle that stores only those. Every `polling_interval` seconds, the worker reads the height the EVM oracle holds and the node's newest block of those the oracle stores, fetches every newer header with `getRawMacroHeader`, and submits them in order. One header goes with `submit`. A backlog, after a stop, goes with `submitMany` in batches of up to `max_headers_per_submit`.

- A rejected submission stores nothing, so the next round retries from the same height. When the oracle rejects one header in a batch, the headers before it still go in.
- A submission not mined within two minutes is sent again, with a higher fee if the network's fees have risen past it.
- On startup, the worker checks that the EVM oracle stores headers of the node's network, with the node's epoch length, a header interval that is a whole number of the node's batches, and an anchor that is an election block. On a mismatch it stops.

The node must still hold every header the oracle has yet to receive. A node keeps every election block, but the other macro blocks only for `max_epochs_stored` epochs, about 12 hours each. For an oracle that stores every macro block, that setting decides how long the relayer can be stopped and still catch up. An oracle that stores only election blocks has no such limit.

### EVM to Nimiq: burn records

Every `polling_interval` seconds, the worker reads the EVM oracle's `DataForwarded` logs up to the newest block the EVM node tags as `finalized`, so that only a failure of the EVM network's finality can remove a burn after its root was published. It runs only on the networks the bridge supports, recognized by chain id: Ethereum, Ethereum Sepolia, Polygon and Polygon Amoy. For each log it:

1. Stores the record, `source ++ data`, once per transaction hash and log index.
2. Rebuilds the record tree over every stored record, in block-then-log order, with `blake2b(blake2b(record))` leaves.
3. Writes a changed root to the Nimiq oracle in an update signed by the oracle owner's key.
4. Waits until a macro block has made the update final, and records the root with its oracle index.

An update that is not yet in a block is sent again every 30 seconds, up to `oracle_transaction_retry_count` times. The wait for a macro block is bounded at `oracle_transaction_wait_secs` per allowed attempt, 10 minutes by default. After that the worker retries the same EVM blocks, and first checks whether the root landed anyway.

## Keys

| Key | Setting | Owns | Signs and pays for |
| --- | --- | --- | --- |
| Nimiq oracle owner key | `evm_to_nimiq.nimiq_oracle_private_key` | The Nimiq oracle | Every root update. Updates are sent with a fee of 0 |
| EVM oracle owner key | `nimiq_to_evm.evm_private_key` | The EVM oracle | Every header submission, and its gas |

Both are stored in the configuration file in plain text. The relayer keeps them out of its logs. How the operator holds and changes them is covered in [operator actions](/bridge/operating/operator-actions#how-the-keys-are-held).

## Configuration

The relayer reads one TOML file, passed with `--config`. The settings at the top level are shared by both workers.

| Setting | Default | Meaning |
| --- | --- | --- |
| `database_path` | `./bridge-monitor-db` | The folder of the relayer's [database](#state). Created if it does not exist |
| `evm_rpc_url` | Required | The EVM network's RPC endpoint. It must support the `finalized` block tag and point at one node, or at a pool that drops backends that fall behind. The relayer reads the newest block, the finalized block and the logs in separate calls, and a pool's backends can lag one another. It reads each of the newest 128 blocks on its own to catch a backend that lags, but not one more than 128 blocks behind |
| `nimiq_rpc_url` | Required | The Nimiq node's RPC endpoint |
| `evm_bridge_address` | None | `EvmBridge`. Checked at [startup](#when-it-stops) and served by [`GET /info`](#get-info). The oracle verifier also reads it. Neither worker uses it |
| `nimiq_oracle_address` | Required by the burn direction | The Nimiq oracle, in its `NQ` form |
| `log_level` | `info` | The log filter, for example `debug` or `evm_bridge_monitor=debug,hyper=info` |
| `api_bind_address` | `0.0.0.0` | The address the [API](#api) listens on |
| `api_port` | `8080` | The port the API listens on |
| `api_username`, `api_password` | None | Basic authentication for the API. Both must be set to turn it on. With only one set, the relayer refuses to start |
| `api_cors_origins` | Any origin | The origins allowed to call the API from a browser, comma separated |

### `[evm_to_nimiq]`

The burn direction.

| Setting | Default | Meaning |
| --- | --- | --- |
| `enabled` | `true` | Whether this worker runs |
| `nimiq_oracle_private_key` | Required | The Nimiq oracle owner's private key |
| `network` | Required | The Nimiq network, for example `test-albatross` |
| `evm_oracle_address` | `nimiq_to_evm.evm_oracle_address` | The EVM oracle whose `DataForwarded` logs are read |
| `start_block` | The latest block | The EVM block to start reading at on the first run. Ignored once the database holds a cursor |
| `polling_interval` | `12` | Seconds between checks for new EVM blocks |
| `oracle_transaction_retry_count` | `1` | How many times an update not yet in a block is sent again |
| `oracle_transaction_wait_secs` | `600` | Seconds an update is given per allowed attempt to be made final by a macro block. At least 60, at most 86,400 |

| `reconciled_deep_reorgs` | None | The `current_hash` of each deep reorganization alarm an operator has reconciled. Those alarms are cleared at startup and not raised again |

`oracle_transaction_retry_count` and `oracle_transaction_wait_secs` can also be set at the top level of the file. A value there takes precedence over the one in `[evm_to_nimiq]`.

No setting changes how long a burn waits. The worker publishes a burn's root once the EVM node tags its block as `finalized`, so the node must support the `finalized` block tag.

### `[nimiq_to_evm]`

The header direction.

| Setting | Default | Meaning |
| --- | --- | --- |
| `enabled` | `false` | Whether this worker runs. A bridge needs it, so set it to `true` |
| `evm_oracle_address` | Required | The EVM oracle headers are submitted to |
| `evm_private_key` | Required | The EVM oracle owner's private key |
| `polling_interval` | `5` | Seconds between checks for new macro blocks |
| `max_headers_per_submit` | `32` | The most headers one `submitMany` carries when catching up, at most 128 |
| `nimiq_bridge_address` | None | The configured Nimiq bridge of [`GET /info`](#get-info), like `oracle_verifier.nimiq_bridge_address`. If both are set, they must name the same bridge |

### `[oracle_verifier]`

Settings of the [oracle verifier](/bridge/operating/oracle-verifier), a separate auditing tool that reads the same file. The relayer uses only `nimiq_bridge_address`, as the configured Nimiq bridge of [`GET /info`](#get-info).

## State

The database keeps everything the relayer needs to resume after a restart.

| Table | Holds |
| --- | --- |
| `ForwardedRecords` | Every record read from the EVM oracle, with its transaction hash, block and log index |
| `MerkleRoot` | Every root a macro block has made final, by oracle index, with the number of records it covers and the slot value it overwrote |
| `EvmBlockCursor` | The last EVM block fully processed |
| `EvmFinalityAnchor` | That block's hash, read again later to detect a reorganization of a finalized block |
| `EvmFinalityProgress` | The EVM network's newest block and newest finalized block, at the last check |
| `RecordLeaves` | Each record's leaf, by its position in the record tree |
| `TransactionRecords` | Each record by the EVM transaction that forwarded it, so `/proof` finds a transaction's records directly |
| `BurnRelayTarget` | The EVM chain and oracle, and the Nimiq network and oracle, the database was first written for |
| `DeepReorgAlarms` | The deep reorganization alarms not yet reconciled |
| `NimiqHeaderRelayProgress` | The header direction's progress and the oracle and network it checked |
| `NimiqHeaderSubmissions` | Header submissions not yet seen mined, so a restarted relayer recognizes its own |

A stopped relayer started again with the same database resumes where it stopped, and `start_block` is ignored:

```
INFO evm_bridge_monitor::evm_to_nimiq: Resuming EVM->Nimiq monitoring from persisted cursor resume_block=76 blocks_behind_tip=157
```

Deleting the database makes it start again from `start_block`.

## API

The API reads the database and serves whichever workers run. `GET /info` also reads the bridge's contracts on the EVM network. With `api_username` and `api_password` set, every request needs Basic authentication. A request without it, or with wrong credentials, gets `401`:

```bash
curl -u operator:secret http://127.0.0.1:8080/root
```

Browsers send a preflight request without credentials before calling an API that needs them. With authentication on, the relayer answers that preflight with `401` too, so a browser page cannot call it directly.

### `GET /relay-status`

The progress of both directions, and the deep reorganization alarms not yet reconciled.

| Field | Meaning |
| --- | --- |
| `submitted_height` | The last header the EVM oracle holds |
| `nimiq_macro_height` | The node's newest block of those the EVM oracle stores. It trails the Nimiq head by up to one header interval, 12 hours on testnet for an oracle that stores only election blocks |
| `backlog` | The headers between the two, not yet submitted |
| `header_interval` | The EVM oracle's header interval |
| `evm_scanned_block` | The last EVM block the burn direction has fully read |
| `evm_latest_block` | The EVM network's newest block, at the last check |
| `evm_final_block` | The newest block the EVM node tags as `finalized`, at the last check |
| `evm_finality_lag` | The blocks between `evm_final_block` and `evm_latest_block` |
| `evm_finality_stalled` | `true` when that lag shows the network has stopped finalizing blocks. Burns then wait, and are not lost |
| `evm_finality_read_at` | When the last check read these values, in seconds since the Unix epoch. If it falls behind, the relayer cannot reach the EVM node |
| `deep_reorg_alarms` | Each finalized EVM block that was replaced after the relayer read it, with the hash it had then and the hash it has now. Burns relayed from it may no longer exist |

The header direction's fields are `null` before its first check, and the burn direction's before its first. An alarm stays listed, across restarts, until an operator has checked the released NIM against the current chain and added the alarm's `current_hash` to `reconciled_deep_reorgs`.

```json
{
  "backlog": 0,
  "deep_reorg_alarms": [],
  "evm_final_block": 166,
  "evm_finality_lag": 2,
  "evm_finality_read_at": 1796636110,
  "evm_finality_stalled": false,
  "evm_latest_block": 168,
  "evm_scanned_block": 166,
  "header_interval": 32,
  "nimiq_macro_height": 264,
  "submitted_height": 264
}
```

### `GET /root`

The newest root published to the Nimiq oracle.

| Field | Meaning |
| --- | --- |
| `merkle_root` | The root. `null` before the first one |
| `record_count` | The number of records it covers |
| `oracle_index` | The Nimiq oracle index it was written at. `null` before the first one |

```json
{ "merkle_root": "09e511da638c4bb5cbc2610db00d99f784ddbadf5774dd4aab7d4ab0876e5e67", "record_count": 1, "oracle_index": 0 }
```

### `GET /proof/:tx_hash`

The release proofs for the burns in an EVM transaction, one entry per log, against the newest published root. `tx_hash` takes the hash with or without `0x`. Until a published root covers the transaction, which takes at least until the EVM network has finalized the burn's block, it returns `404`. The message is `Forwarded record not found` while the relayer has not stored the burn yet, and `Forwarded record not yet published to the oracle` once it has stored it but no published root covers it.

An answer holds at most 64 entries, in log order. A transaction with more burns is read in pages. `?from_log_index=` sets the first log index the answer may hold, so the next page starts at the log index after the last entry of the previous one. An answer past the transaction's last record is empty.

| Field | Meaning |
| --- | --- |
| `record.record` | The record, `source ++ data`, hex encoded. A release's `burnTransactionData` |
| `record.leaf` | `blake2b(blake2b(record))` |
| `record.tx_hash`, `record.block_number`, `record.log_index` | Where the record was emitted |
| `merkle_path` | The path from the leaf to the current value of the oracle slot, as `{"hash", "left"}` nodes. The tree levels come first, then the slot's previous value |
| `merkle_root` | The root the path passes through |
| `oracle_index` | The Nimiq oracle index the release is proven against |

```json
[
  {
    "record": {
      "tx_hash": "80aed3ee6006be91e99f055c0789d4575fa971256d0377b205f5d8baac4702b8",
      "block_number": 53291906,
      "log_index": 1,
      "record": "1eb1b67484a14e0d445dfbac3cc7578c7711b28a1f61cbda…6396e91af",
      "leaf": "09e511da638c4bb5cbc2610db00d99f784ddbadf5774dd4aab7d4ab0876e5e67"
    },
    "merkle_path": [
      { "hash": "0000000000000000000000000000000000000000000000000000000000000000", "left": true }
    ],
    "merkle_root": "09e511da638c4bb5cbc2610db00d99f784ddbadf5774dd4aab7d4ab0876e5e67",
    "oracle_index": 0
  }
]
```

How the proof becomes the release's `merkleProof` is described in [build a release proof](/bridge/reference/rpc#build-a-release-proof).

### `GET /info`

The bridge the relayer serves, so that users and apps can find its contracts. EVM addresses are checksummed, and Nimiq addresses are in their `NQ` form.

| Field | Meaning |
| --- | --- |
| `evm.chain_id` | The EVM network's chain id, as its node reports it |
| `evm.bridge` | `EvmBridge`, the wNIM token. `null` without `evm_bridge_address` |
| `evm.oracle` | The EVM oracle the header direction submits to, or without it, the one the burn direction reads |
| `evm.header_interval` | The EVM oracle's header interval. A lock can be minted once the oracle stores the first header at or after it. `null` for an oracle without `headerInterval` |
| `nimiq.network` | The Nimiq network the EVM oracle stores headers of |
| `nimiq.bridge` | The Nimiq bridge that `EvmBridge` names, or without `evm_bridge_address`, the configured one. `null` if there is neither |
| `nimiq.oracle` | `nimiq_oracle_address`, or `null` |

```json
{
  "evm": {
    "chain_id": 11155111,
    "bridge": "0x1eb1b67484a14E0d445DFBac3cC7578c7711B28A",
    "oracle": "0xb8fd24458da759EA41c41c6430AD7C6724342C05",
    "header_interval": 43200
  },
  "nimiq": {
    "network": "TestAlbatross",
    "bridge": "NQ95 SX3Y PXNF G6KN BE11 E5JJ NL28 1U5N CM3R",
    "oracle": "NQ34 S5A4 KAR8 4D36 RYA0 7BN5 9BCM DJPM QFGM"
  }
}
```

The chain id and the oracle's network and header interval are read at startup. The owner of `EvmBridge` can change its oracle, Nimiq bridge and network while the relayer runs, so the relayer reads them again every polling interval. While they are set in a way the relayer would refuse at startup, `/info` answers `503` with the reason, and both workers keep running.

## When it stops

The relayer refuses to start when:

- Only one of `api_username` and `api_password` is set.
- The configuration still sets `confirmation_blocks`.
- The EVM network is not one the bridge runs on: Ethereum (1), Ethereum Sepolia (11155111), Polygon (137) or Polygon Amoy (80002).
- A configured EVM address holds no contract, or the EVM oracle address holds no EVM oracle.
- The burn direction runs, and its `network` is not the network the EVM oracle stores headers of.
- `evm_bridge_address` is set, and `EvmBridge` names no Nimiq bridge, uses another EVM oracle than a running worker, or bridges to another Nimiq network than the EVM oracle's or another Nimiq bridge than the configured one.

These checks cover the EVM network only. Nothing checks that the Nimiq bridge exists, or that it uses `nimiq_oracle_address`.

The burn direction also waits to start until the EVM node marks a block as finalized.

Once running, the workers retry whatever retrying can fix: an unreachable node, a lost connection, a rejected or unmined transaction. A worker stops, and the relayer exits with code 1, in the cases below.

The header direction stops when:

- The EVM oracle stores headers of another network or epoch length than the node's, has a header interval that is not a whole number of the node's batches, or has an anchor that is not an election block.
- The database was written for another chain.
- The configured EVM oracle address holds no EVM oracle.
- The EVM oracle owner key does not own the EVM oracle, or ownership moved while it ran.
- The node no longer holds the next macro block the EVM oracle needs.

The burn direction stops when:

- The configured Nimiq oracle address holds no Nimiq oracle.
- `nimiq_oracle_private_key` does not own the Nimiq oracle.
- The database was written for another EVM chain or oracle, or another Nimiq network or oracle.

Either direction stops when a write fails after its oracle has changed owner.

The log names the reason, for example:

```
ERROR evm_bridge_monitor: Error error="The configured EVM oracle address holds no EvmOracle: 0x1eb1b67484a14e0d445dfbac3cc7578c7711b28a does not answer the EVM oracle's network ID: Contract call reverted with data: 0x"
```

Because it exits instead of waiting, run it under a supervisor that restarts it or reports the exit.

## Running more than one

A bridge needs one relayer. A second one with the same keys cannot cause a wrong release. Every root either one writes covers real records, and a release is accepted once per nonce. It does waste resources. Most roots land twice, so the Nimiq oracle's slots are reused up to twice as fast, and the two relayers compete for the EVM oracle owner's transaction nonces, so the loser's submissions fail at the owner's expense.
