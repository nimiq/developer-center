---
title: Run a relayer
description: Start the relayer that connects the two sides of a bridge, and check that it relays.
icon: i-tabler-server
navigation:
  title: Run a relayer
  order: 4
---

# Run a relayer

::callout{icon="i-tabler-flask" color="warning"}
The bridge runs on the bridge devnet, a Nimiq test network where Nimiq runs bridges to Ethereum Sepolia and Polygon Amoy. Use test funds only. The bridge is still in development and can change significantly.
::

The relayer submits Nimiq block headers to the EVM oracle and writes the root of the burns on the EVM network to the Nimiq oracle. Without it, nothing crosses the bridge. [Oracles](/bridge/how-it-works/oracles) explains what it can and cannot do.

## Before you start

- **The contracts are deployed.** Every step of [deploy a bridge](/bridge/operating/deploy-a-bridge) is done, and `~/nimiq-bridge/bridge.env` holds their values.
- **The node is running** in the node terminal. The relayer uses the same node as the deployment.
- **The relayer starts in time.** With a header interval shorter than an epoch, start it while the node still holds every macro block after the anchor, as the [callout in step 2 of the deployment](/bridge/operating/deploy-a-bridge#_2-deploy-the-evm-oracle) explains.
- **The EVM relayer key has gas.** It pays for every header the relayer submits, for as long as it runs. [Fund the keys](/bridge/operating/deploy-a-bridge#fund-the-keys) shows how to check its balance.

## 1. Build the relayer

Open the **relayer terminal**, a third terminal. The relayer is `evm-relayer`, in the bridge repository cloned for the deployment:

```bash
cd ~/nimiq-bridge/bridge/evm-relayer
cargo build --release
```

## 2. Write the configuration

In the relayer terminal, write the relayer's configuration file from `bridge.env`:

```bash
source ~/nimiq-bridge/bridge.env
cat > ~/nimiq-bridge/relayer.toml <<EOF
database_path = "$HOME/nimiq-bridge/relayer-db"
evm_rpc_url = "$EVM_RPC_URL"
nimiq_rpc_url = "ws://127.0.0.1:8648/ws"
evm_bridge_address = "$EVM_BRIDGE"
nimiq_oracle_address = "$NIMIQ_ORACLE"
api_bind_address = "127.0.0.1"
api_port = 8080

[evm_to_nimiq]
enabled = true
nimiq_oracle_private_key = "$NIMIQ_OPERATOR_KEY"
evm_oracle_address = "$EVM_ORACLE"
network = "dev-albatross"
start_block = $EVM_START_BLOCK

[nimiq_to_evm]
enabled = true
evm_oracle_address = "$EVM_ORACLE"
evm_private_key = "$EVM_RELAYER_KEY"

[oracle_verifier]
nimiq_bridge_address = "$NIMIQ_BRIDGE"
EOF
cat ~/nimiq-bridge/relayer.toml
```

The last command shows the file. Every value must be filled in. An empty `""` means a value is missing from `bridge.env`.

The file holds two private keys, so keep it private. `nimiq_oracle_private_key` must be the Nimiq oracle's owner, and `evm_private_key` the EVM oracle's owner, or the relayer refuses to start. Every setting is described in the [relayer reference](/bridge/reference/relayer#configuration).

## 3. Start the relayer

In the relayer terminal, start the relayer and leave it running:

```bash
cargo run --release --bin evm-relayer -- --config ~/nimiq-bridge/relayer.toml
```

On startup, the relayer checks that the EVM oracle matches the node's network and that its key owns the oracle. If a check fails, it exits with a message that names the check. Once running, it logs each header it submits, for example `Submitted Nimiq macro headers to the EVM oracle headers=1 submitted_height=...`.

If it exits because the node no longer has a macro block, follow [restarts](#restarts).

## 4. Check the relay

In the **commands terminal**, read the relay's progress:

```bash
curl -s http://127.0.0.1:8080/relay-status | jq
```

```json
{
  "backlog": 0,
  "deep_reorg_alarms": [],
  "evm_final_block": 53354206,
  "evm_finality_lag": 2,
  "evm_finality_read_at": 1796636148,
  "evm_finality_stalled": false,
  "evm_latest_block": 53354208,
  "evm_scanned_block": 53354206,
  "header_interval": 60,
  "nimiq_macro_height": 195480,
  "submitted_height": 195480
}
```

Right after startup, the relayer catches up from the anchor. The relay is current once `backlog`, the number of headers still to submit, stays at 0.

Watch two fields. If `evm_finality_stalled` is `true`, the EVM network has stopped finalizing blocks, and burns wait until it starts again. `deep_reorg_alarms` must stay empty. An entry means a finalized EVM block was replaced after the relayer had read it. On Ethereum networks, an `evm_finality_lag` of 64 to 96 blocks is normal, because Ethereum finalizes blocks in groups of 32. The [relayer reference](/bridge/reference/relayer#get-relay-status) describes every field.

The relayer now runs the bridge. To check it end to end, [send a transfer](/bridge/operating/send-a-transfer) in both directions.

## Restarts

The relayer keeps its progress in its [database](/bridge/reference/relayer#state). To restart it, run the command of [step 3](#_3-start-the-relayer) again. It resumes where it stopped and submits the headers it missed.

If the node no longer holds those headers, the relayer exits. Set `nimiq_rpc_url` to another node that still holds them and start the relayer again. If no node does, the bridge needs the [recovery in operator actions](/bridge/operating/operator-actions#recover-a-relayer-that-stopped-for-too-long).
