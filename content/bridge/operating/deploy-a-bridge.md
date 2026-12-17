---
title: Deploy a bridge
description: Create the contracts of a bridge between the bridge devnet and an EVM network, and link them to each other.
icon: i-tabler-rocket
navigation:
  title: Deploy a bridge
  order: 3
---

# Deploy a bridge

::callout{icon="i-tabler-flask" color="warning"}
The bridge runs on the bridge devnet, a Nimiq test network where Nimiq runs bridges to Ethereum Sepolia and Polygon Amoy. Use test funds only. The bridge is still in development and can change significantly.
::

This guide creates the five contracts of a bridge and links them to each other: an oracle, the bridge contract and a lock parser on the EVM network, and an oracle and a bridge contract on the bridge devnet. [bridge-tool](https://github.com/nimiq/bridge/tree/main/python-bridge-tool) creates all five with one command. [The round trip](/bridge/how-it-works/the-round-trip) explains how they work together.

After this guide, [run a relayer](/bridge/operating/run-a-relayer) starts the relayer, and [send a transfer](/bridge/operating/send-a-transfer) checks the bridge end to end.

## Choose your EVM network

The bridge currently supports Polygon and Ethereum, and this guide deploys to their test networks, **Polygon Amoy or Ethereum Sepolia**. The relayer recognizes these four networks by chain id and stops on any other. Supporting another network takes a change to the relayer, and an EVM network with the Blake2b precompile (EIP-152) and the Cancun instruction set, which the contracts need.

The two networks differ in these ways:

| | Polygon Amoy | Ethereum Sepolia |
| --- | --- | --- |
| Gas is paid in | POL | ETH |
| Test gas from | The [Polygon support Discord](https://discord.gg/polygon-support-635865020172861441) | The [Google Cloud Sepolia faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia) |
| Funding for a short test | About 3 POL in total | About 0.05 ETH in total |
| A burn can be released after | About half a minute | About 15 to 20 minutes, sometimes longer |

You enter your choice once, when you create `bridge.env`. Every command after that is the same for both networks.

## Before you start

### Tools and node

Set up your node and bridge-tool first, as in [set up](/bridge/operating/set-up), and keep the node running. Besides those tools, make sure [Node.js](https://nodejs.org/en/download) with npm is installed and up to date. Use the latest LTS version.

### Terminals

Each step names the terminal it runs in.

| Terminal | Runs | Folder |
| --- | --- | --- |
| Node | The Nimiq node, for as long as the bridge runs | `~/nimiq-bridge/core-rs-albatross` |
| Commands | Every other command in this guide | `~/nimiq-bridge/core-rs-albatross` |
| Relayer | The relayer, from [run a relayer](/bridge/operating/run-a-relayer) | `~/nimiq-bridge/bridge/evm-relayer` |

### Access to the EVM network

Every EVM command reaches the network through the public endpoint that `bridge.env` sets. For anything beyond a test, use an endpoint from an RPC provider. It must support the `finalized` block tag, which the relayer reads.

### Compile the contracts

In the commands terminal, compile both contract projects in the bridge repository you cloned in set up, and come back:

```bash
cd ~/nimiq-bridge/bridge/evm/oracle && npm install && npx hardhat compile
cd ../bridge && npm install && npx hardhat compile
cd ~/nimiq-bridge/core-rs-albatross
```

The first time, Hardhat asks whether to share usage data, and the compile waits until you answer. Either answer works.

### Keep your values in bridge.env

The guides keep the bridge's values, such as keys and contract addresses, in a file, so every terminal can read them. Create it with the values already known:

```bash
cat > ~/nimiq-bridge/bridge.env <<'EOF'
export BRIDGE_REPO=$HOME/nimiq-bridge/bridge
export NIMIQ_NETWORK_ID=6
export GENESIS_BLOCK_NUMBER=21600
export BLOCKS_PER_BATCH=60
export BLOCKS_PER_EPOCH=43200
EOF
```

The four Nimiq values are fixed for the bridge devnet. `./target/release/nimiq-rpc policy-constants` shows the last three.

Now add the values of the EVM network you chose. Run the block for your network only:

::code-group

```bash [Polygon Amoy]
cat >> ~/nimiq-bridge/bridge.env <<'EOF'
export EVM_RPC_URL=https://polygon-amoy-bor-rpc.publicnode.com
export EVM_CHAIN=polygon-amoy
EOF
```

```bash [Ethereum Sepolia]
cat >> ~/nimiq-bridge/bridge.env <<'EOF'
export EVM_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
export EVM_CHAIN=ethereum-sepolia
EOF
```

::

Check that `source ~/nimiq-bridge/bridge.env && echo "$EVM_CHAIN"` prints your network.

Whenever a step says to add a line to `bridge.env`, add it at the end of the file in a text editor and save. Every command block that uses the file starts with `source ~/nimiq-bridge/bridge.env`, so it sees your latest values.

### Create the keys

A bridge uses three keys.

| Key | Role |
| --- | --- |
| Nimiq operator key | Creates both Nimiq contracts and owns the Nimiq oracle. The relayer signs its updates to the Nimiq oracle with it |
| EVM relayer key | Deploys and owns the EVM oracle. The relayer submits headers with it |
| EVM deployer key | Deploys and owns `EvmBridge`, and deploys `LockParser` |

Each key owns one of the contracts. Keep all three safe. [Where the keys are](/bridge/operating/operator-actions#where-the-keys-are) lists what each one owns and where it is stored.

In the commands terminal, create the Nimiq operator key:

```bash
cargo run --release --bin nimiq-address
```

```
Address:       NQ85 U236 LQHQ 0G26 09BK L003 NQYD 1RQK SUAL
Address (raw): e0866a62380404602573a0003b63ed0e713d7154
Public Key:    d5c9cddd05efd5713e749b20f03c0f8d1d550ab65a77a4427c809b6206e9af4c
Private Key:   7d0d96c41950eb6524216eab25ffa35988e60f61fc3321a48c4b3fbecd717732
```

Every run creates a new key, so use the values your run prints. Create the two EVM keys by running `cast wallet new` twice. Each run prints an address and a private key, for example:

```
Successfully created new keypair.
Address:     0x865B2Cc4cAe3F6C30b394011c5E763f2541B3D0a
Private key: 0x656773939cd24b0583d8a45b67380efdc13eb45d65895b4f0adf24094fe0b36d
```

The private key of the first run goes in `EVM_RELAYER_KEY`, and the private key of the second in `EVM_DEPLOYER_KEY`.

Add your keys to `bridge.env`. The `NQ` address needs quotes, because it contains spaces:

```bash
export NIMIQ_OPERATOR="NQ85 U236 LQHQ 0G26 09BK L003 NQYD 1RQK SUAL"   # Address
export NIMIQ_OPERATOR_KEY=7d0d96c41950...                              # Private Key
export EVM_RELAYER_KEY=0x...                                           # first cast wallet new
export EVM_DEPLOYER_KEY=0x...                                          # second cast wallet new
```

Check that `source ~/nimiq-bridge/bridge.env && echo "$NIMIQ_OPERATOR"` prints your `NQ` address. `bridge.env` now holds private keys, so keep it private.

### Fund the keys

- **The Nimiq operator key** pays both creation deposits, 10,010 NIM, plus 1 NIM for a test with [send a transfer](/bridge/operating/send-a-transfer). One request to the bridge devnet faucet gives 110,000 NIM. In the commands terminal, request it:

  ```bash
  source ~/nimiq-bridge/bridge.env
  curl -s -X POST https://faucet.bridge.nimiq-devnet.com/tapit --data-urlencode "address=$NIMIQ_OPERATOR"
  ```

  ```json
  { "success": true, "msg": "Your NIM are on it's way!", "expectedBlocks": 1 }
  ```

  The NIM arrive with the next block. The faucet refuses a second request for the same address within 24 hours.
- **Both EVM keys** pay gas. Request test gas for both addresses from your network's faucet, in [choose your EVM network](#choose-your-evm-network):

  | Key | Polygon Amoy | Ethereum Sepolia |
  | --- | --- | --- |
  | EVM relayer key | About 1 POL | About 0.03 ETH [TODO:recheck the Sepolia relayer key funding] |
  | EVM deployer key | About 1 POL | About 0.01 ETH |

The relayer key keeps spending for as long as the relayer runs, and more when the EVM oracle stores more headers. With every macro block stored on Amoy, plan on about 10 POL in total for longer testing. Check its balance from time to time, and top it up when it runs low:

```bash
source ~/nimiq-bridge/bridge.env
cast balance --ether --rpc-url "$EVM_RPC_URL" "$(cast wallet address "$EVM_RELAYER_KEY")"
```

If the key runs out, the relayer submits no headers until it is topped up, then catches up as after a [restart](/bridge/operating/run-a-relayer#restarts).

## 1. Choose the header interval

The EVM oracle stores Nimiq macro block headers at a [header interval](/bridge/how-it-works/lock-and-mint) you choose, and it cannot be changed later. A shorter interval makes locks wait less to be minted, and costs the relayer key more gas. Add your choice to `bridge.env` as one of these:

| Value | The EVM oracle stores |
| --- | --- |
| `export HEADERS=macro` | Every macro block |
| `export HEADERS=election` | Only the election blocks |
| `export HEADERS=` followed by a number of batches, for example `export HEADERS=15` | One macro block in that many batches. The number must divide the epoch's 720 batches |

## 2. Check the node's macro blocks

The EVM oracle starts from an **anchor**, the latest [election block](/protocol/glossary#election-block) when you deploy. Locks before the anchor can never be minted.

If the EVM oracle stores more than the election blocks, the relayer needs every macro block after the anchor from your node. A node that synced after the anchor, or was offline since, is missing some, because syncing fetches only the election blocks and the latest macro block. With `HEADERS=election`, skip to step 3.

In the commands terminal, check every macro block from the latest election block to the current block:

```bash
source ~/nimiq-bridge/bridge.env
rpc() {
  curl -s http://127.0.0.1:8648 -H 'Content-Type: application/json' \
    --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"$1\",\"params\":$2}"
}
HEAD=$(rpc getBlockNumber '[]' | jq -r .result.data)
ANCHOR=$(( GENESIS_BLOCK_NUMBER + (HEAD - GENESIS_BLOCK_NUMBER) / BLOCKS_PER_EPOCH * BLOCKS_PER_EPOCH ))
for (( H = ANCHOR + BLOCKS_PER_BATCH; H <= HEAD; H += BLOCKS_PER_BATCH )); do
  rpc getRawMacroHeader "[$H]" | jq -e .result.data > /dev/null || { echo "missing $H"; break; }
done
```

It prints nothing if the node holds them all. If it prints `missing` and a block number, keep the node running, wait for the next election block, at most 12 hours later, and run this step again.

## 3. Deploy the contracts

In the commands terminal, write bridge-tool's configuration from `bridge.env`, and deploy:

```bash
source ~/nimiq-bridge/bridge.env
source ~/nimiq-bridge/venv/bin/activate
cat > ~/nimiq-bridge/deploy.toml <<EOF
[network]
nimiq_rpc_url = "ws://127.0.0.1:8648/ws"
evm_rpc_url = "$EVM_RPC_URL"
bridge_monitor_url = "http://127.0.0.1:8080"
network_id = "[TODO:bridge-tool network name for the bridge devnet]"
evm_chain = "$EVM_CHAIN"

[keys]
nimiq_private_key = "$NIMIQ_OPERATOR_KEY"
evm_private_key = "$EVM_DEPLOYER_KEY"
EOF
bridge-tool --config ~/nimiq-bridge/deploy.toml deploy --repo "$BRIDGE_REPO" --oracle-owner-key-env EVM_RELAYER_KEY --hash-count 10 --headers "$HEADERS"
```

The keys sign as in [create the keys](#create-the-keys): the operator key creates both Nimiq contracts, the relayer key deploys the EVM oracle, and the deployer key deploys `EvmBridge` and the lock parser and links them. bridge-tool signs every transaction itself, so no key goes into the node.

| Option | Meaning |
| --- | --- |
| `--repo` | The clone whose compiled contracts are deployed |
| `--oracle-owner-key-env` | The variable holding the key that deploys and owns the EVM oracle, the relayer's |
| `--hash-count` | The Nimiq oracle's [slots](/bridge/reference/nimiq/oracle-contract#indices-and-slots), at most 500, with a deposit of 1,000 NIM each. It cannot be changed later. The owner can [withdraw the deposit](/bridge/operating/operator-actions#withdraw-the-nimiq-oracle), which closes the oracle |
| `--headers` | What the EVM oracle stores, your choice from step 1 |

Before it deploys anything, bridge-tool checks that each key can pay for its part. After linking, it reads every `EvmBridge` setting back. If a check fails, it names the check and lists the contracts it deployed before stopping.

It logs each contract as it deploys it, then prints the addresses, for example:

```
✓ Bridge instance deployed
  The EvmOracle stores every macro block.

bridge-tool [contracts]:
  nimiq_oracle_address = "NQ34 S5A4 KAR8 4D36 RYA0 7BN5 9BCM DJPM QFGM"
  nimiq_bridge_address = "NQ95 SX3Y PXNF G6KN BE11 E5JJ NL28 1U5N CM3R"
  evm_oracle_address = "0xb8fd24458da759EA41c41c6430AD7C6724342C05"
  evm_bridge_address = "0x1eb1b67484a14E0d445DFBac3cC7578c7711B28A"
  evm_bridge_start_block = 53291647
  evm_oracle_start_block = 53291647
...
```

Add them to `bridge.env`, with your values in place of the example. The `NQ` addresses need quotes:

```bash
export NIMIQ_ORACLE="NQ34 S5A4 KAR8 4D36 RYA0 7BN5 9BCM DJPM QFGM"
export NIMIQ_BRIDGE="NQ95 SX3Y PXNF G6KN BE11 E5JJ NL28 1U5N CM3R"
export EVM_ORACLE=0xb8fd24458da759EA41c41c6430AD7C6724342C05
export EVM_BRIDGE=0x1eb1b67484a14E0d445DFBac3cC7578c7711B28A
export EVM_START_BLOCK=53291647
```

::callout{icon="i-tabler-alert-triangle" color="warning"}
Keep the node running from now on, and start the relayer before the node drops the macro blocks after the anchor, within `max_epochs_stored` epochs, about two days with this configuration. If it starts later, it exits with an error naming the missing block, and the bridge needs a new EVM oracle on a newer anchor, as in [recover a relayer that stopped for too long](/bridge/operating/operator-actions#recover-a-relayer-that-stopped-for-too-long).
::

Nothing crosses the bridge until the relayer runs. Continue with [run a relayer](/bridge/operating/run-a-relayer).
