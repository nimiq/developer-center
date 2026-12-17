---
title: Send a transfer
description: Bridge NIM to the EVM network and back from the command line, on the bridges Nimiq runs or on your own.
icon: i-tabler-arrows-exchange
navigation:
  title: Send a transfer
  order: 2
---

# Send a transfer

::callout{icon="i-tabler-flask" color="warning"}
The bridge runs on the bridge devnet, a Nimiq test network where Nimiq runs bridges to Ethereum Sepolia and Polygon Amoy. Use test funds only. The bridge is still in development and can change significantly.
::

This guide locks 1 NIM on Nimiq and mints it as `wNIM` on the EVM network, then burns 0.5 `wNIM` and releases 0.5 NIM on Nimiq, with [bridge-tool](https://github.com/nimiq/bridge/tree/main/python-bridge-tool). It works on the bridges Nimiq runs on the bridge devnet, and on a bridge you deployed with [deploy a bridge](/bridge/operating/deploy-a-bridge) and [run a relayer](/bridge/operating/run-a-relayer). [Lock and mint](/bridge/how-it-works/lock-and-mint) and [burn and release](/bridge/how-it-works/burn-and-release) explain each step.

To bridge on the bridges Nimiq runs without the command line, use the [bridge app](https://lets.bridge.nimiq-devnet.com).

## Before you start

- **Your node runs and bridge-tool is installed**, as in [set up](/bridge/operating/set-up). Keep the node running from before the lock until the mint. The mint's proof comes from it, and it serves the proof only for the epochs it stores.
- **Every command runs in the commands terminal**, in `~/nimiq-bridge/core-rs-albatross`.

## 1. Create the keys

The Nimiq key sends the lock and signs the release. On your own bridge, use the operator key, which already holds NIM, and skip to the EVM key. Otherwise, create the Nimiq key:

```bash
cargo run --release --bin nimiq-address
```

```
Address:       NQ09 ADRA 84LQ 1S01 KTX1 PEA8 KMG2 RBHP XEYR
Address (raw): 5372a412980e8019efc1bb9489d602cae37f3bf9
Public Key:    54188dc0e1a625382a6507e6e1e2ad6bb74608bd2f7ff590dcbd31e65ed9421a
Private Key:   f978c4c0b4580139b041e23cf4b875ceeb4663a20f508194e6077829ee228347
```

Request test NIM for its address from the bridge devnet faucet, with your address in place of the example. One request gives 110,000 NIM, and the faucet refuses a second request for the same address within 24 hours:

```bash
curl -s -X POST https://faucet.bridge.nimiq-devnet.com/tapit --data-urlencode "address=NQ09 ADRA 84LQ 1S01 KTX1 PEA8 KMG2 RBHP XEYR"
```

```json
{ "success": true, "msg": "Your NIM are on it's way!", "expectedBlocks": 1 }
```

The EVM key receives the `wNIM`, and sends the mint and the burn. Create it:

```bash
cast wallet new
```

```
Successfully created new keypair.
Address:     0x3AfCb670BE81f0AD85871E436ED809119128B1CE
Private key: 0x9c11d896ebf1270366e0a6528c3ada29d74b0d06b4f12f0b6f603fd9310c1201
```

Request test gas for its address: about 0.01 ETH from the [Google Cloud Sepolia faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia), or about 1 POL from the [Polygon support Discord](https://discord.gg/polygon-support-635865020172861441). That covers the mint and the burn.

## 2. Write the configuration

bridge-tool reads the bridge's values and your keys from `~/nimiq-bridge/transfer.toml`. The file holds private keys, so keep it private.

### The bridges Nimiq runs

On the bridge devnet, Nimiq runs these bridges:

| | Ethereum Sepolia bridge | Polygon Amoy bridge |
| --- | --- | --- |
| Nimiq bridge contract | [TODO:Nimiq bridge contract address, Sepolia bridge] | [TODO:Nimiq bridge contract address, Amoy bridge] |
| Nimiq oracle contract | [TODO:Nimiq oracle address, Sepolia bridge] | [TODO:Nimiq oracle address, Amoy bridge] |
| `EvmBridge`, the `wNIM` token | [TODO:EvmBridge address on Sepolia] | [TODO:EvmBridge address on Amoy] |
| `EvmOracle` | [TODO:EvmOracle address on Sepolia] | [TODO:EvmOracle address on Amoy] |
| EVM block the contracts were deployed at | [TODO:Sepolia deployment block] | [TODO:Amoy deployment block] |
| Relayer API | [TODO:Sepolia relayer API URL] | [TODO:Amoy relayer API URL] |

With these values, anyone can also check both bridges with the [oracle verifier](/bridge/operating/oracle-verifier). Create the file for the network you bridge to, with your two private keys in place of the examples:

::code-group

```bash [Ethereum Sepolia]
cat > ~/nimiq-bridge/transfer.toml <<'EOF'
[network]
nimiq_rpc_url = "ws://127.0.0.1:8648/ws"
evm_rpc_url = "https://ethereum-sepolia-rpc.publicnode.com"
bridge_monitor_url = "[TODO:Sepolia relayer API URL]"
network_id = "[TODO:bridge-tool network name for the bridge devnet]"
evm_chain = "ethereum-sepolia"

[keys]
nimiq_private_key = "f978c4c0b4580139b041e23cf4b875ceeb4663a20f508194e6077829ee228347"
evm_private_key = "0x9c11d896ebf1270366e0a6528c3ada29d74b0d06b4f12f0b6f603fd9310c1201"

[contracts]
nimiq_oracle_address = "[TODO:Nimiq oracle address, Sepolia bridge]"
nimiq_bridge_address = "[TODO:Nimiq bridge contract address, Sepolia bridge]"
evm_oracle_address = "[TODO:EvmOracle address on Sepolia]"
evm_bridge_address = "[TODO:EvmBridge address on Sepolia]"
evm_bridge_start_block = [TODO:Sepolia deployment block]
evm_oracle_start_block = [TODO:Sepolia deployment block]
EOF
```

```bash [Polygon Amoy]
cat > ~/nimiq-bridge/transfer.toml <<'EOF'
[network]
nimiq_rpc_url = "ws://127.0.0.1:8648/ws"
evm_rpc_url = "https://polygon-amoy-bor-rpc.publicnode.com"
bridge_monitor_url = "[TODO:Amoy relayer API URL]"
network_id = "[TODO:bridge-tool network name for the bridge devnet]"
evm_chain = "polygon-amoy"

[keys]
nimiq_private_key = "f978c4c0b4580139b041e23cf4b875ceeb4663a20f508194e6077829ee228347"
evm_private_key = "0x9c11d896ebf1270366e0a6528c3ada29d74b0d06b4f12f0b6f603fd9310c1201"

[contracts]
nimiq_oracle_address = "[TODO:Nimiq oracle address, Amoy bridge]"
nimiq_bridge_address = "[TODO:Nimiq bridge contract address, Amoy bridge]"
evm_oracle_address = "[TODO:EvmOracle address on Amoy]"
evm_bridge_address = "[TODO:EvmBridge address on Amoy]"
evm_bridge_start_block = [TODO:Amoy deployment block]
evm_oracle_start_block = [TODO:Amoy deployment block]
EOF
```

::

### Your own bridge

Create the file from `bridge.env`, with your EVM private key in place of the example. The Nimiq key is the operator key:

```bash
source ~/nimiq-bridge/bridge.env
cat > ~/nimiq-bridge/transfer.toml <<EOF
[network]
nimiq_rpc_url = "ws://127.0.0.1:8648/ws"
evm_rpc_url = "$EVM_RPC_URL"
bridge_monitor_url = "http://127.0.0.1:8080"
network_id = "[TODO:bridge-tool network name for the bridge devnet]"
evm_chain = "$EVM_CHAIN"

[keys]
nimiq_private_key = "$NIMIQ_OPERATOR_KEY"
evm_private_key = "0x9c11d896ebf1270366e0a6528c3ada29d74b0d06b4f12f0b6f603fd9310c1201"

[contracts]
nimiq_oracle_address = "$NIMIQ_ORACLE"
nimiq_bridge_address = "$NIMIQ_BRIDGE"
evm_oracle_address = "$EVM_ORACLE"
evm_bridge_address = "$EVM_BRIDGE"
evm_bridge_start_block = $EVM_START_BLOCK
evm_oracle_start_block = $EVM_START_BLOCK
EOF
```

## 3. Lock

Lock 1 NIM for your EVM address, with your address in place of the example:

```bash
source ~/nimiq-bridge/venv/bin/activate
bridge-tool --config ~/nimiq-bridge/transfer.toml lock 0x3AfCb670BE81f0AD85871E436ED809119128B1CE 1
```

bridge-tool checks that the bridge is configured to mint the lock, sends it, and waits for the macro block that makes it final, about a minute. Among its log lines, it prints:

```
  Lock sent: c8c7623383d42619f9f1ae2b916b5413bbce7a526ac9f5ad046d36207a6ff596
✓ Lock final
  nimiq_tx_hash       c8c7623383d42619f9f1ae2b916b5413bbce7a526ac9f5ad046d36207a6ff596
  destination         0x3AfCb670BE81f0AD85871E436ED809119128B1CE
  nonce               1
  value_luna          100000
  fee_luna            0
  status              final
  macro_block_number  195600
  mintable_at_block   195600

Next: bridge-tool mint c8c7623383d42619f9f1ae2b916b5413bbce7a526ac9f5ad046d36207a6ff596
```

The lock costs exactly 1 NIM, because bridge-tool sends it with a fee of 0 unless `--fee` sets one, in luna. Where the EVM oracle stores only some macro blocks, such as only the election blocks, it also prints when the lock can be minted.

Lock once, and mint before you lock to the same EVM address again. A second lock reads the same nonce, and only one of the two can be minted. If the command stops after `Lock sent`, do not lock again: mint the lock with that hash once it is final. [The nonce is sequential](/bridge/how-it-works/lock-and-mint#the-nonce-is-sequential) explains why.

## 4. Mint

Run the command that follows `Next:`:

```bash
source ~/nimiq-bridge/venv/bin/activate
bridge-tool --config ~/nimiq-bridge/transfer.toml mint c8c7623383d42619f9f1ae2b916b5413bbce7a526ac9f5ad046d36207a6ff596
```

bridge-tool reads the lock's proof from your node, checks the lock, waits until the EVM oracle stores the header the lock is proven against, and mints from your EVM key. It prints `✓ Minted` with the mint's transaction hash.

If that header is more than about ten minutes away, it stops with `Not mintable yet` and says when to run the command again. A failed mint names the check that failed. The [EVM bridge contract reference](/bridge/reference/evm/bridge-contract#revert-messages) lists the revert messages.

## 5. Burn and release

Burn 0.5 `wNIM` and release it to your Nimiq address, with your address in place of the example. It must be the address of your Nimiq key, which signs the release:

```bash
source ~/nimiq-bridge/venv/bin/activate
bridge-tool --config ~/nimiq-bridge/transfer.toml burn "NQ09 ADRA 84LQ 1S01 KTX1 PEA8 KMG2 RBHP XEYR" 0.5
```

bridge-tool burns, waits for the relayer to serve the release's proof, and releases. The proof is served once the EVM network makes the burn's block final and the root covering it is in the Nimiq oracle: after about half a minute on Amoy, and about 15 to 20 minutes on Sepolia, longer when Sepolia pauses finalizing blocks. It ends with:

```
✓ Burned and released
  EVM Burn TX:      0xafa3787539b39e7e2db554da44db17cac4bce8b2630c0b4e4dddd4378b788536
  EVM Block:        9847213
  Release Nonce:    1
  Nimiq Release TX: 5b2e9c4f0a7d13e86c4b9f20a1d3e75c8f6b0e2d4a9c71f3b5e8d02c6a4f19e7
  Nimiq Block:      195843
  Oracle Index:     12
  Target:           NQ09 ADRA 84LQ 1S01 KTX1 PEA8 KMG2 RBHP XEYR
  Value:            50000 luna (fee 0)
  Proof Source:     bridge-monitor
```

Burn once. If the command stops after `Burn sent`, for example because the relayer has not served the proof yet, do not burn again. A second burn reads the same nonce, and only one of the two can be released. Finish the release later with the burn's hash:

```bash
source ~/nimiq-bridge/venv/bin/activate
bridge-tool --config ~/nimiq-bridge/transfer.toml release 0xafa3787539b39e7e2db554da44db17cac4bce8b2630c0b4e4dddd4378b788536
```

[The nonce has to be right](/bridge/how-it-works/burn-and-release#the-nonce-has-to-be-right) explains why.
