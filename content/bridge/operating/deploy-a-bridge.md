---
title: Deploy a bridge
description: Create the contracts of a bridge between the bridge devnet and Polygon Amoy or Ethereum Sepolia, and link them to each other.
icon: i-tabler-rocket
navigation:
  title: Deploy a bridge
  order: 1
---

# Deploy a bridge

::callout{icon="i-tabler-flask" color="warning"}
The bridge runs on the bridge devnet, a Nimiq test network connected to Ethereum Sepolia and Polygon Amoy. Use test funds only. The code is not audited, and steps and values can still change.
::

This guide creates the five contracts of a bridge and links them to each other: an oracle, the bridge contract and a lock parser on the EVM network, and an oracle and a bridge contract on the bridge devnet. Some contracts need another contract's address, which sets the order of the steps. [The round trip](/bridge/how-it-works/the-round-trip) explains how they work together.

After this guide, [run a relayer](/bridge/operating/run-a-relayer) starts the relayer, and [send a transfer](/bridge/operating/send-a-transfer) checks the bridge end to end.

## Choose your EVM network

The bridge currently supports Polygon and Ethereum, and this guide deploys to their test networks, **Polygon Amoy or Ethereum Sepolia**. The bridge is not limited to them. Any EVM network with the Blake2b precompile (EIP-152) can host the contracts.

The two networks differ in these ways:

| | Polygon Amoy | Ethereum Sepolia |
| --- | --- | --- |
| Gas is paid in | POL | ETH |
| Test gas from | The [Polygon support Discord](https://discord.gg/polygon-support-635865020172861441) | The [Google Cloud Sepolia faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia) |
| Funding for a short test | About 3 POL in total | About 0.05 ETH in total |
| A burn can be released after | About half a minute | About 15 to 20 minutes, sometimes longer |

You enter your choice once, when you create `bridge.env`. Every command after that is the same for both networks.

## Before you start

Everything in this section is done once. Steps 1 to 7 are done once per bridge.

### Tools

The commands are for bash or zsh on macOS or Linux. On Windows, run them in WSL.

Make sure [Rust](https://rustup.rs), [Node.js](https://nodejs.org/en/download) with npm, [Foundry](https://book.getfoundry.sh/getting-started/installation), [jq](https://jqlang.org/download/) and [Git](https://git-scm.com/downloads) are installed and up to date. For Rust, `rustup update` installs the latest stable version. For Node.js, use the latest LTS version.

### Terminals

The deployment uses two terminals, and the relayer adds a third. Each step names the terminal it runs in.

| Terminal | Runs | Folder |
| --- | --- | --- |
| Node | The Nimiq node, for as long as the bridge runs | `~/nimiq-bridge/core-rs-albatross` |
| Commands | Every other command in this guide | `~/nimiq-bridge/core-rs-albatross` |
| Relayer | The relayer, from [run a relayer](/bridge/operating/run-a-relayer) | `~/nimiq-bridge/interoperability/evm-relayer` |

### Access to the EVM network

Nothing has to be installed for the EVM network. Every EVM command reaches it through the public endpoint that `bridge.env` sets.

A public endpoint spreads requests over several servers, and one can briefly lag behind the others. If a `cast send` prints `status 0 (failed)` or fails with `nonce too low` right after another command, send the same command again. For anything beyond a test, use an endpoint from an RPC provider. It must support the `finalized` block tag, which the relayer reads.

### Build the Nimiq tools

The guide keeps everything in `~/nimiq-bridge`. In the node terminal, create the folder, clone [core-rs-albatross](https://github.com/nimiq/core-rs-albatross) into it, and build the node, the RPC client and the address tool from the `albatross-next-devnet` branch, which the bridge devnet runs:

```bash
mkdir ~/nimiq-bridge
cd ~/nimiq-bridge
git clone https://github.com/nimiq/core-rs-albatross.git
cd core-rs-albatross
git checkout albatross-next-devnet
cargo build --release --bin nimiq-client --bin nimiq-rpc --bin nimiq-address
```

The first build takes a while. The guide runs every tool from the `core-rs-albatross` folder. `cargo run` may print warnings such as `unused workspace dependency` before the tool's output, which do not affect the result.

### Configure the node

Still in the node terminal, run the node once. It creates an example configuration file at `~/.nimiq/client.example.toml`, then stops with `Configuration error: Config file not found`. Copy the example to the file the node reads:

```bash
cargo run --release --bin nimiq-client
cp ~/.nimiq/client.example.toml ~/.nimiq/client.toml
```

Open `~/.nimiq/client.toml` in a text editor and make two changes. Lines starting with `#` are ignored.

**Seed nodes, in `[network]`.** Comment out every line of the mainnet `seed_nodes` list with `#`, from `seed_nodes = [` to its closing `]`, and add the bridge devnet's seed node in its place:

```toml
seed_nodes = [ { address = "/dns4/seed1.bridge.nimiq-devnet.com/tcp/8443/wss" } ]
```

**Consensus, in `[consensus]`.** Set these four values, uncommenting `max_epochs_stored` and `index_history`:

```toml
network = "dev-albatross"
sync_mode = "full"
max_epochs_stored = 4
index_history = true
```

- `index_history = true` lets the node serve the proof a mint needs. A full node leaves it off by default.
- `max_epochs_stored = 4` keeps about two days of blocks. That is how long the relayer can be stopped and still catch up, with a header interval shorter than an epoch, and how long after a lock the node can still serve its proof. Both hold only while the node keeps running. A node that goes offline does not fetch the macro blocks it missed.

The JSON-RPC server is already enabled, on `127.0.0.1:8648`.

### Start the node

In the node terminal, start the node and leave it running:

```bash
cargo run --release --bin nimiq-client
```

Open the commands terminal in the same folder, and check that the node has consensus:

```bash
cd ~/nimiq-bridge/core-rs-albatross
./target/release/nimiq-rpc is-consensus-established
```

```
RPCData {
    data: true,
    metadata: (),
}
```

While it shows `false`, the node is still syncing, which can take a while the first time. If it stays `false`, check that `client.toml` uses the bridge devnet's seed node, and look for errors in the node terminal.

### Compile the EVM contracts

In the commands terminal, clone the [interoperability repository](https://github.com/nimiq/interoperability) next to core-rs-albatross, compile both contract projects, and come back:

```bash
cd ~/nimiq-bridge
git clone https://github.com/nimiq/interoperability.git
cd interoperability/evm/oracle && npm install && npx hardhat compile
cd ../bridge && npm install && npx hardhat compile
cd ~/nimiq-bridge/core-rs-albatross
```

The bridge devnet runs [TODO:interoperability branch or tag the bridge devnet runs]. The first time, Hardhat asks whether to share usage data, and the compile waits until you answer. Either answer works.

### Keep your values in bridge.env

Each step produces values that later steps use, such as contract addresses. The guide keeps them in a file, so every terminal can read them. Create it with the values already known:

```bash
cat > ~/nimiq-bridge/bridge.env <<'EOF'
export INTEROP=$HOME/nimiq-bridge/interoperability
export NIMIQ_NETWORK_ID=6
export GENESIS_BLOCK_NUMBER=21600
export BLOCKS_PER_BATCH=60
export BLOCKS_PER_EPOCH=43200
export HEADER_INTERVAL=[TODO:header interval for the guide's example, from the devs]
EOF
```

The four Nimiq values are fixed for the bridge devnet. `./target/release/nimiq-rpc policy-constants` shows them.

`HEADER_INTERVAL` is your choice, and it cannot be changed once the EVM oracle is deployed. It is the number of Nimiq blocks between two headers the oracle stores: any whole number of batches that divides the epoch, from `60`, every macro block, to `43200`, only the election blocks. A shorter interval makes locks wait less to be minted, and costs the relayer key more gas.

Now add the values of the EVM network you chose. Run the block for your network only:

::code-group

```bash [Polygon Amoy]
cat >> ~/nimiq-bridge/bridge.env <<'EOF'
export EVM_RPC_URL=https://polygon-amoy-bor-rpc.publicnode.com
export EVM_CHAIN_ID=80002
export CHAIN_CONFIG_PREFIX=82f10401000000000000000000000000000000000000000000000000000000000000000001010200170000041c0f736f757263655f636f6e74726163740048051c06616d6f756e740014041c0e7461726765745f616464726573730028051c0c7461726765745f6e6f6e636500280500ffffffff0f141c116275726e5f626c6f636b5f6865696768740068051c0f7461726765745f636861696e5f6964008801041c0e6272696467655f616464726573732014
EOF
```

```bash [Ethereum Sepolia]
cat >> ~/nimiq-bridge/bridge.env <<'EOF'
export EVM_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
export EVM_CHAIN_ID=11155111
export CHAIN_CONFIG_PREFIX=a7eda80501000000000000000000000000000000000000000000000000000000000000000001010c00170000041c0f736f757263655f636f6e74726163740048051c06616d6f756e740014041c0e7461726765745f616464726573730028051c0c7461726765745f6e6f6e636500280500ffffffff0f141c116275726e5f626c6f636b5f6865696768740068051c0f7461726765745f636861696e5f6964008801041c0e6272696467655f616464726573732014
EOF
```

::

| Value | Meaning |
| --- | --- |
| `EVM_RPC_URL` | The network's public endpoint |
| `EVM_CHAIN_ID` | The network's chain id |
| `CHAIN_CONFIG_PREFIX` | The fixed part of the [chain configuration](/bridge/reference/nimiq/chain-config) that describes the network to Nimiq. Step 5 completes it |

Check that `source ~/nimiq-bridge/bridge.env && echo "$EVM_CHAIN_ID"` prints the chain id of your network.

Whenever a step says to add a line to `bridge.env`, add it at the end of the file in a text editor and save. Every command block that uses the file starts with `source ~/nimiq-bridge/bridge.env`, so it sees your latest values.

### Create the keys

A bridge uses three keys.

| Key | Role |
| --- | --- |
| Nimiq operator key | Creates both Nimiq contracts and owns the Nimiq oracle. The relayer signs its updates to the Nimiq oracle with it |
| EVM relayer key | Deploys and owns the EVM oracle. The relayer submits headers with it |
| EVM deployer key | Deploys and owns `EvmBridge`, and deploys `LockParser` |

In the commands terminal, create the Nimiq operator key:

```bash
cargo run --release --bin nimiq-address
```

```
Address:       NQ36 T9LS RYQD FNS0 UPGQ BJAY PXDT 6P52 RHNK
Address (raw): da69acff0d7db40e5e185c95fbf9bb35ca2cc6d3
Public Key:    a986055b4fe750613ee0f6874a457c3d75147d5a5a58c4ca5fc1a9d9405b7420
Private Key:   f6c299cf03276422c0ffc1138f3b9403c08e33d1c29e57412025f064afe7aa7b
```

Every run creates a new key, so use the values your run prints. Create the two EVM keys by running `cast wallet new` twice. Each run prints an address and a private key, for example:

```
Successfully created new keypair.
Address:     0xd81c03f00360624fd1729c73ad0ff356937511c8
Private key: 0x656773939cd24b0583d8a45b67380efdc13eb45d65895b4f0adf24094fe0b36d
```

The private key of the first run goes in `EVM_RELAYER_KEY`, and the private key of the second in `EVM_DEPLOYER_KEY`.

Add your keys to `bridge.env`. The `NQ` address needs quotes, because it contains spaces:

```bash
export NIMIQ_OPERATOR="NQ36 T9LS RYQD FNS0 UPGQ BJAY PXDT 6P52 RHNK"   # Address
export NIMIQ_OPERATOR_RAW=da69acff0d7db40e5e185c95fbf9bb35ca2cc6d3     # Address (raw)
export NIMIQ_OPERATOR_KEY=f6c299cf0327...                              # Private Key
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
  | EVM relayer key | About 1 POL | About 0.03 ETH [TODO:recheck once the example header interval is set] |
  | EVM deployer key | About 1 POL | About 0.01 ETH |

The relayer key keeps spending for as long as the relayer runs, and more with a shorter header interval. With an interval of 60 on Amoy, plan on about 10 POL in total for longer testing. Check its balance from time to time, and top it up when it runs low:

```bash
source ~/nimiq-bridge/bridge.env
cast balance --ether --rpc-url "$EVM_RPC_URL" "$(cast wallet address "$EVM_RELAYER_KEY")"
```

A relayer key that runs out does no damage. The relayer submits no headers until the key is topped up, then catches up.

### Import the operator key

The node signs the Nimiq transactions with the operator key. Import it, unlock it, and check its balance:

```bash
source ~/nimiq-bridge/bridge.env
./target/release/nimiq-rpc import "$NIMIQ_OPERATOR_KEY"
./target/release/nimiq-rpc unlock "$NIMIQ_OPERATOR"
./target/release/nimiq-rpc get "$NIMIQ_OPERATOR"
```

`balance` is in luna, 100,000 per NIM, and must be at least 1,001,000,000. After a node restart, run `unlock` again.

## 1. Deploy the EVM oracle

The EVM oracle starts from an **anchor**, an [election block](/protocol/glossary#election-block) whose header it trusts without proof. Use the latest election block. Locks before the anchor can never be minted.

All steps run in the commands terminal. Read the current block number, then the last election block at that number, with your number in place of `195567`:

```bash
./target/release/nimiq-rpc block-number
./target/release/nimiq-rpc last-election-block 195567
```

Each command prints its number in `data`. The second one is the anchor:

```
RPCData {
    data: 195567,
    metadata: (),
}
RPCData {
    data: 194400,
    metadata: (),
}
```

Add `export ANCHOR_BLOCK=` followed by the election block number to `bridge.env`.

With a header interval shorter than an epoch, the relayer needs every macro block after the anchor from your node. A node that synced after the anchor, or was offline since, is missing some, because syncing fetches only the election blocks and the latest macro block. Check every macro block from the anchor to the current block, with your current block number in place of `195567`:

```bash
source ~/nimiq-bridge/bridge.env
for (( H = ANCHOR_BLOCK + BLOCKS_PER_BATCH; H <= 195567; H += BLOCKS_PER_BATCH )); do
  ./target/release/nimiq-rpc raw-macro-header "$H" > /dev/null 2>&1 || { echo "missing $H"; break; }
done
```

It prints nothing if the node holds them all. If it prints `missing` and a block number, keep the node running, wait for the next election block, at most 12 hours later, and start this step again.

Read the anchor's header:

```bash
source ~/nimiq-bridge/bridge.env
./target/release/nimiq-rpc raw-macro-header "$ANCHOR_BLOCK"
```

Add `export ANCHOR_HEADER=0x` followed by the command's whole output to `bridge.env`. It then starts with `0x06`, the bridge devnet's network id.

Read the current block of your EVM network, where the relayer starts reading:

```bash
source ~/nimiq-bridge/bridge.env
cast block-number --rpc-url "$EVM_RPC_URL"
```

Add `export EVM_START_BLOCK=` followed by the number to `bridge.env`, for example `export EVM_START_BLOCK=53291647`.

Deploy the oracle with the relayer key, which makes the relayer its owner. The command prints the new contract's address:

```bash
source ~/nimiq-bridge/bridge.env
cast send --rpc-url "$EVM_RPC_URL" --private-key "$EVM_RELAYER_KEY" --json \
  --create "$(jq -r .bytecode "$INTEROP/evm/oracle/artifacts/contracts/2_EvmOracle.sol/EvmOracle.json")" \
  "constructor(bytes,(uint16,uint16,uint16,uint16,uint16,uint16),uint32,uint32,uint32,uint8)" \
  "$ANCHOR_HEADER" "(371,3,11,51,243,307)" "$GENESIS_BLOCK_NUMBER" "$BLOCKS_PER_EPOCH" "$HEADER_INTERVAL" "$NIMIQ_NETWORK_ID" \
  | jq -r .contractAddress
```

Add it to `bridge.env`, for example `export EVM_ORACLE=0xb8fd24458da759ea41c41c6430ad7c6724342c05`.

::callout{icon="i-tabler-alert-triangle" color="warning"}
With a header interval shorter than an epoch, keep the node running from now on, and start the relayer before the node drops the macro blocks after the anchor, within `max_epochs_stored` epochs, about two days with this configuration. If it starts later, it exits with an error naming the missing block, and the bridge needs a new EVM oracle on a newer anchor, as in [recover a relayer that stopped for too long](/bridge/operating/operator-actions#recover-a-relayer-that-stopped-for-too-long).
::

If the deployment reverts, the message names the failed check. The [EVM oracle reference](/bridge/reference/evm/oracle-contract#deploying) describes the constructor's arguments and checks.

## 2. Deploy the EVM bridge contract

`EvmBridge` is the bridge contract and the `wNIM` token. Deploy it with the deployer key, which becomes its owner:

```bash
source ~/nimiq-bridge/bridge.env
cast send --rpc-url "$EVM_RPC_URL" --private-key "$EVM_DEPLOYER_KEY" --json \
  --create "$(jq -r .bytecode "$INTEROP/evm/bridge/artifacts/contracts/1_EvmBridge.sol/EvmBridge.json")" \
  | jq -r .contractAddress
```

Add it to `bridge.env`, for example `export EVM_BRIDGE=0x1eb1b67484a14e0d445dfbac3cc7578c7711b28a`. Then point the contract at the oracle from step 1:

```bash
source ~/nimiq-bridge/bridge.env
cast send --rpc-url "$EVM_RPC_URL" --private-key "$EVM_DEPLOYER_KEY" \
  "$EVM_BRIDGE" "setOracle(address)" "$EVM_ORACLE"
```

It prints `status 1 (success)` when it went through. The rest of the configuration waits until step 6.

## 3. Deploy the lock parser

The [lock parser](/bridge/reference/evm/bridge-contract#lock-parsers) reads a Nimiq lock when `wNIM` is minted:

```bash
source ~/nimiq-bridge/bridge.env
cast send --rpc-url "$EVM_RPC_URL" --private-key "$EVM_DEPLOYER_KEY" --json \
  --create "$(jq -r .bytecode "$INTEROP/evm/bridge/artifacts/contracts/5_LockParser.sol/LockParser.json")" \
  | jq -r .contractAddress
```

Add it to `bridge.env`, for example `export LOCK_PARSER=0x81b98e7f8c29a136230183bac3412f6bcaa99faf`.

## 4. Create the Nimiq oracle

The [Nimiq oracle](/bridge/reference/nimiq/oracle-contract) stores what the relayer reports about burns on the EVM network. Create it:

```bash
source ~/nimiq-bridge/bridge.env
./target/release/nimiq-rpc create-oracle "$NIMIQ_OPERATOR" "$NIMIQ_OPERATOR" 10 blake2b 10000
```

| Argument | Value | Meaning |
| --- | --- | --- |
| Sender | `$NIMIQ_OPERATOR` | Signs the transaction and pays the deposit |
| Owner | `$NIMIQ_OPERATOR` | Must be the key the relayer signs updates with |
| Hash count | `10` | The oracle's [slots](/bridge/reference/nimiq/oracle-contract#indices-and-slots), at most 500. It cannot be changed later |
| Hash algorithm | `blake2b` | Must match the chain configuration, which uses Blake2b |
| Value | `10000` | The deposit in NIM, 1,000 per slot. The owner can [withdraw it](/bridge/operating/operator-actions#withdraw-the-nimiq-oracle), which closes the oracle |

The command prints the transaction hash in `data`. A few seconds later, read the new oracle's address from the transaction, with your hash in place of the example:

```bash
curl -s http://127.0.0.1:8648 -H 'Content-Type: application/json' \
  --data '{"jsonrpc":"2.0","id":1,"method":"getTransactionByHash","params":["8492bd94c893c6447b377396d705655a23d8ef7da947e78eff56916caf6ce706"]}' \
  | jq -r .result.data.to
```

```
NQ34 S5A4 KAR8 4D36 RYA0 7BN5 9BCM DJPM QFGM
```

If it prints `null`, the transaction is not in a block yet, so run it again. If it still prints `null` after a minute, the node dropped it, most often because the operator key lacks NIM for the deposit. Check the balance with `./target/release/nimiq-rpc get "$NIMIQ_OPERATOR"`, then send the transaction again.

Add it to `bridge.env` with quotes, for example `export NIMIQ_ORACLE="NQ34 S5A4 KAR8 4D36 RYA0 7BN5 9BCM DJPM QFGM"`. Check the oracle:

```bash
source ~/nimiq-bridge/bridge.env
./target/release/nimiq-rpc get "$NIMIQ_ORACLE"
```

It shows an `Oracle` account with the operator's raw address as `owner`, `hash_count: 10`, `hash_algorithm: Blake2b`, and the deposit, 1000000000 luna, as `balance`.

## 5. Create the Nimiq bridge contract

The Nimiq bridge contract holds the locked NIM. Its oracle, source chain id and chain configuration are set at creation and can never be changed, so check them before you send.

The [chain configuration](/bridge/reference/nimiq/chain-config) is `CHAIN_CONFIG_PREFIX` followed by the `EvmBridge` address in lowercase, without `0x`. Build it. The last command prints its length, `398` on Amoy or `400` on Sepolia:

```bash
source ~/nimiq-bridge/bridge.env
export CHAIN_CONFIG="${CHAIN_CONFIG_PREFIX}$(echo "${EVM_BRIDGE#0x}" | tr 'A-F' 'a-f')"
echo "${#CHAIN_CONFIG}"
```

Create the bridge contract in the same terminal:

```bash
source ~/nimiq-bridge/bridge.env
./target/release/nimiq-rpc create-bridge "$NIMIQ_OPERATOR" "$NIMIQ_OPERATOR" "$NIMIQ_ORACLE" "$EVM_CHAIN_ID" "$CHAIN_CONFIG" 10
```

| Argument | Value | Meaning |
| --- | --- | --- |
| Sender | `$NIMIQ_OPERATOR` | Signs the transaction and pays the deposit |
| Owner | `$NIMIQ_OPERATOR` | Recorded in the contract, with no authority over it |
| Oracle | `$NIMIQ_ORACLE` | The oracle from step 4 |
| Source chain id | `$EVM_CHAIN_ID` | Must equal the chain id in the chain configuration |
| Chain configuration | `$CHAIN_CONFIG` | The configuration built above |
| Value | `10` | The deposit in NIM, at least 10. It cannot be withdrawn |

A transaction that fails the [creation checks](/bridge/reference/nimiq/chain-config#creation-checks) creates nothing. Read the new contract's address as in step 4:

```bash
curl -s http://127.0.0.1:8648 -H 'Content-Type: application/json' \
  --data '{"jsonrpc":"2.0","id":1,"method":"getTransactionByHash","params":["3f6a1c9e8b2d47f05e1a9c3b7d2e8f4a6c0b5d9e1f3a7c2b8d4e6f0a1c3e5b79"]}' \
  | jq -r .result.data.to
```

Add it to `bridge.env` with quotes, for example `export NIMIQ_BRIDGE="NQ95 SX3Y PXNF G6KN BE11 E5JJ NL28 1U5N CM3R"`. Check the contract:

```bash
source ~/nimiq-bridge/bridge.env
./target/release/nimiq-rpc get "$NIMIQ_BRIDGE"
```

```
RPCData {
    data: Account {
        address: Address(
            "d787fbfacf81a765b82171652b50480f0b665479",
        ),
        balance: Coin(
            1000000,
        ),
        account_additional_fields: Bridge {
...
```

It shows a `Bridge` account with `oracle_address` set to the oracle and `source_chain_id` set to your network's chain id. Add the raw address, the hex inside `Address( )`, to `bridge.env`, for example `export NIMIQ_BRIDGE_RAW=d787fbfacf81a765b82171652b50480f0b665479`.

## 6. Link the EVM bridge contract to Nimiq

`EvmBridge` needs three more settings before it can mint: the Nimiq bridge contract, the Nimiq network id, and the lock parser for the anchor's protocol version. Read the protocol version from the anchor header:

```bash
source ~/nimiq-bridge/bridge.env
echo $((16#${ANCHOR_HEADER:4:4}))
```

Add `export HEADER_VERSION=` followed by that number to `bridge.env`.

Send the three settings with the deployer key. Each command prints `status 1 (success)`. If one prints `status 0 (failed)` or `nonce too low`, send that command again:

```bash
source ~/nimiq-bridge/bridge.env
cast send --rpc-url "$EVM_RPC_URL" --private-key "$EVM_DEPLOYER_KEY" \
  "$EVM_BRIDGE" "setNimiqBridgeAddress(address)" "0x$NIMIQ_BRIDGE_RAW"
cast send --rpc-url "$EVM_RPC_URL" --private-key "$EVM_DEPLOYER_KEY" \
  "$EVM_BRIDGE" "setNimiqNetworkId(uint8)" "$NIMIQ_NETWORK_ID"
cast send --rpc-url "$EVM_RPC_URL" --private-key "$EVM_DEPLOYER_KEY" \
  "$EVM_BRIDGE" "setLockParser(uint16,address)" "$HEADER_VERSION" "$LOCK_PARSER"
```

The deployer key can change these settings at any time, which makes it a [trusted role](/bridge/security-and-trust#the-evm-bridge-contract-owner). Keep it safe.

## 7. Check the deployment

Read each setting back:

```bash
source ~/nimiq-bridge/bridge.env
cast call --rpc-url "$EVM_RPC_URL" "$EVM_BRIDGE" "oracle()(address)"
cast call --rpc-url "$EVM_RPC_URL" "$EVM_BRIDGE" "nimiqBridgeAddress()(address)"
cast call --rpc-url "$EVM_RPC_URL" "$EVM_BRIDGE" "nimiqNetworkId()(uint8)"
cast call --rpc-url "$EVM_RPC_URL" "$EVM_BRIDGE" "lockParsers(uint16)(address)" "$HEADER_VERSION"
cast call --rpc-url "$EVM_RPC_URL" "$EVM_BRIDGE" "decimals()(uint8)"
cast call --rpc-url "$EVM_RPC_URL" "$EVM_ORACLE" "owner()(address)"
cast call --rpc-url "$EVM_RPC_URL" "$EVM_ORACLE" "anchorHeight()(uint32)"
cast call --rpc-url "$EVM_RPC_URL" "$EVM_ORACLE" "headerInterval()(uint32)"
```

The lines print, in order:

1. Your `EVM_ORACLE`
2. `0x` followed by your `NIMIQ_BRIDGE_RAW`
3. `6`
4. Your `LOCK_PARSER`
5. `5`
6. The relayer key's address, which `cast wallet address "$EVM_RELAYER_KEY"` prints
7. Your `ANCHOR_BLOCK`, for example `194400 [1.944e5]`. `cast` repeats large numbers in scientific notation.
8. Your `HEADER_INTERVAL`

`cast` prints addresses in mixed case, so compare them without regard to case.

Nothing crosses the bridge until the relayer runs. Continue with [run a relayer](/bridge/operating/run-a-relayer).
