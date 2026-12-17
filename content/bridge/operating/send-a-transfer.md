---
title: Send a transfer
description: Bridge NIM to the EVM network and back from the command line, on the bridges Nimiq runs or on your own.
icon: i-tabler-arrows-exchange
navigation:
  title: Send a transfer
  order: 3
---

# Send a transfer

::callout{icon="i-tabler-flask" color="warning"}
The bridge runs on the bridge devnet, a Nimiq test network connected to Ethereum Sepolia and Polygon Amoy. Use test funds only. The code is not audited, and steps and values can still change.
::

This guide locks 1 NIM on Nimiq and mints it as `wNIM` on the EVM network, then burns 0.5 `wNIM` and releases 0.5 NIM on Nimiq. It works on the bridges Nimiq runs on the bridge devnet, and on a bridge you deployed with [deploy a bridge](/bridge/operating/deploy-a-bridge) and [run a relayer](/bridge/operating/run-a-relayer). [Lock and mint](/bridge/how-it-works/lock-and-mint) and [burn and release](/bridge/how-it-works/burn-and-release) explain each step.

## Before you start

- **The tools are installed.** You need the [tools](/bridge/operating/deploy-a-bridge#tools) and the [Nimiq tools](/bridge/operating/deploy-a-bridge#build-the-nimiq-tools) of the deployment guide.
- **A Nimiq node runs on the bridge devnet**, configured and started as in [configure the node](/bridge/operating/deploy-a-bridge#configure-the-node) and [start the node](/bridge/operating/deploy-a-bridge#start-the-node). Keep it running from before the lock until the mint. The mint's proof comes from it, and it serves the proof only for the epochs it stores.
- **Every command runs in one terminal**, in `~/nimiq-bridge/core-rs-albatross`.

## 1. Set the bridge's values

The commands read the bridge's values from `~/nimiq-bridge/transfer.env`. Create it for the bridge you use.

### The bridges Nimiq runs

Nimiq runs one bridge to each EVM network on the bridge devnet:

| | Ethereum Sepolia bridge | Polygon Amoy bridge |
| --- | --- | --- |
| Nimiq bridge contract | [TODO:Nimiq bridge contract address, Sepolia bridge] | [TODO:Nimiq bridge contract address, Amoy bridge] |
| Nimiq oracle contract | [TODO:Nimiq oracle address, Sepolia bridge] | [TODO:Nimiq oracle address, Amoy bridge] |
| `EvmBridge`, the `wNIM` token | [TODO:EvmBridge address on Sepolia] | [TODO:EvmBridge address on Amoy] |
| `EvmOracle` | [TODO:EvmOracle address on Sepolia] | [TODO:EvmOracle address on Amoy] |
| EVM block the contracts were deployed at | [TODO:Sepolia deployment block] | [TODO:Amoy deployment block] |
| Header interval | [TODO:header interval of the Sepolia bridge] | [TODO:header interval of the Amoy bridge] |
| Relayer API | [TODO:Sepolia relayer API URL] | [TODO:Amoy relayer API URL] |

With these values, anyone can also check both bridges with the [oracle verifier](/bridge/operating/oracle-verifier). Create `transfer.env` for the network you bridge to:

::code-group

```bash [Ethereum Sepolia]
cat > ~/nimiq-bridge/transfer.env <<'EOF'
export EVM_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
export EVM_CHAIN_ID=11155111
export EVM_BRIDGE=[TODO:EvmBridge address on Sepolia]
export EVM_ORACLE=[TODO:EvmOracle address on Sepolia]
export EVM_START_BLOCK=[TODO:Sepolia deployment block]
export NIMIQ_BRIDGE="[TODO:Nimiq bridge contract address, Sepolia bridge]"
export GENESIS_BLOCK_NUMBER=21600
export HEADER_INTERVAL=[TODO:header interval of the Sepolia bridge]
export RELAYER_API=[TODO:Sepolia relayer API URL]
EOF
```

```bash [Polygon Amoy]
cat > ~/nimiq-bridge/transfer.env <<'EOF'
export EVM_RPC_URL=https://polygon-amoy-bor-rpc.publicnode.com
export EVM_CHAIN_ID=80002
export EVM_BRIDGE=[TODO:EvmBridge address on Amoy]
export EVM_ORACLE=[TODO:EvmOracle address on Amoy]
export EVM_START_BLOCK=[TODO:Amoy deployment block]
export NIMIQ_BRIDGE="[TODO:Nimiq bridge contract address, Amoy bridge]"
export GENESIS_BLOCK_NUMBER=21600
export HEADER_INTERVAL=[TODO:header interval of the Amoy bridge]
export RELAYER_API=[TODO:Amoy relayer API URL]
EOF
```

::

### Your own bridge

`bridge.env` from the deployment already holds the bridge's values. Point `transfer.env` at it, with your local relayer's API and the operator key as the Nimiq account:

```bash
cat > ~/nimiq-bridge/transfer.env <<'EOF'
source ~/nimiq-bridge/bridge.env
export RELAYER_API=http://127.0.0.1:8080
export NIMIQ_ACCOUNT="$NIMIQ_OPERATOR"
export NIMIQ_ACCOUNT_RAW=$NIMIQ_OPERATOR_RAW
EOF
```

The operator key is already imported and holds NIM, so skip step 2.

## 2. Prepare a Nimiq account

The Nimiq account sends the lock and receives the release. Create it:

```bash
cargo run --release --bin nimiq-address
```

```
Address:       NQ09 ADRA 84LQ 1S01 KTX1 PEA8 KMG2 RBHP XEYR
Address (raw): 5372a412980e8019efc1bb9489d602cae37f3bf9
Public Key:    54188dc0e1a625382a6507e6e1e2ad6bb74608bd2f7ff590dcbd31e65ed9421a
Private Key:   f978c4c0b4580139b041e23cf4b875ceeb4663a20f508194e6077829ee228347
```

Add the address and the raw address to `transfer.env`, with your values in place of the example. The `NQ` address needs quotes:

```bash
export NIMIQ_ACCOUNT="NQ09 ADRA 84LQ 1S01 KTX1 PEA8 KMG2 RBHP XEYR"
export NIMIQ_ACCOUNT_RAW=5372a412980e8019efc1bb9489d602cae37f3bf9
```

Request test NIM from the bridge devnet faucet. One request gives 110,000 NIM, and the faucet refuses a second request for the same address within 24 hours:

```bash
source ~/nimiq-bridge/transfer.env
curl -s -X POST https://faucet.bridge.nimiq-devnet.com/tapit --data-urlencode "address=$NIMIQ_ACCOUNT"
```

```json
{ "success": true, "msg": "Your NIM are on it's way!", "expectedBlocks": 1 }
```

Import the key into the node and unlock it, with your private key in place of the example:

```bash
source ~/nimiq-bridge/transfer.env
./target/release/nimiq-rpc import f978c4c0b4580139b041e23cf4b875ceeb4663a20f508194e6077829ee228347
./target/release/nimiq-rpc unlock "$NIMIQ_ACCOUNT"
```

The node keeps the key unlocked until it restarts. After a restart, run `unlock` again.

## 3. Create an EVM key

The EVM key receives the `wNIM`, and sends the mint and the burn, so it needs gas:

```bash
cast wallet new
```

```
Successfully created new keypair.
Address:     0xef6ccc224892eb444164811d29965d4861bacfcf
Private key: 0x9c11d896ebf1270366e0a6528c3ada29d74b0d06b4f12f0b6f603fd9310c1201
```

Add both to `transfer.env`, with your values in place of the example:

```bash
export EVM_DESTINATION=0xef6ccc224892eb444164811d29965d4861bacfcf
export EVM_DESTINATION_KEY=0x9c11d896ebf1270366e0a6528c3ada29d74b0d06b4f12f0b6f603fd9310c1201
```

Request test gas for the address: about 0.01 ETH from the [Google Cloud Sepolia faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia), or about 1 POL from the [Polygon support Discord](https://discord.gg/polygon-support-635865020172861441). That covers the mint and the burn.

## 4. Lock

The lock's data names the EVM key, the EVM chain, `EvmBridge`, and a nonce, which must be one above the last nonce minted to the EVM key. Build it:

```bash
source ~/nimiq-bridge/transfer.env
LOCK_NONCE=$(( $(cast call --rpc-url "$EVM_RPC_URL" "$EVM_BRIDGE" "mintNonces(address)(uint64)" "$EVM_DESTINATION") + 1 ))
LOCK_DATA=$(printf '%016x' "$LOCK_NONCE")$(echo "${EVM_DESTINATION#0x}" | tr 'A-F' 'a-f')$(printf '%016x' "$EVM_CHAIN_ID")$(echo "${EVM_BRIDGE#0x}" | tr 'A-F' 'a-f')
echo "${#LOCK_DATA}"
```

The last command must print `112`. Lock 1 NIM:

```bash
source ~/nimiq-bridge/transfer.env
./target/release/nimiq-rpc bridge-deposit "$NIMIQ_ACCOUNT" "$NIMIQ_BRIDGE" "$LOCK_DATA" 1
```

The command prints the transaction hash in `data`. Add it to `transfer.env`, so the mint can still be finished if the terminal closes:

```bash
export LOCK_TX=c8c7623383d42619f9f1ae2b916b5413bbce7a526ac9f5ad046d36207a6ff596
```

`nimiq-rpc` sends every transaction with a fee of 0 unless `--fee` is set, so the lock costs exactly 1 NIM.

The network refuses lock data that `EvmBridge` could never mint, such as data of the wrong length, nonce 0, or another chain or `EvmBridge`. The command still prints a hash, but the lock never lands in a block. The network cannot check the nonce against the EVM network, though. A lock with a nonce already minted can never be minted, and a lock whose nonce skips ahead waits until the nonces before it are minted. [The nonce is sequential](/bridge/how-it-works/lock-and-mint#the-nonce-is-sequential) explains why.

## 5. Wait for the proof block

The mint is proven against the first header the EVM oracle stores after the lock, the **proof block**. The next commands read from the node's JSON-RPC server, so define a short function for it. Like a variable, it exists only in this terminal:

```bash
rpc() {
  curl -s http://127.0.0.1:8648 -H 'Content-Type: application/json' \
    --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"$1\",\"params\":$2}"
}
```

A few seconds after the lock, read the lock's block. If it prints `null`, the lock is not in a block yet, so run it again:

```bash
source ~/nimiq-bridge/transfer.env
LOCK_BLOCK=$(rpc getTransactionByHash "[\"$LOCK_TX\"]" | jq -r .result.data.blockNumber)
echo "$LOCK_BLOCK"
```

Work out the proof block. The EVM oracle stores the headers that are a whole number of header intervals after the genesis block:

```bash
source ~/nimiq-bridge/transfer.env
PROOF_BLOCK=$(( GENESIS_BLOCK_NUMBER + (LOCK_BLOCK - GENESIS_BLOCK_NUMBER + HEADER_INTERVAL - 1) / HEADER_INTERVAL * HEADER_INTERVAL ))
echo "$PROOF_BLOCK"
```

Wait until the EVM oracle stores it. The command returns to the prompt once it does, at most one header interval after the lock:

```bash
source ~/nimiq-bridge/transfer.env
until [ "$(cast call --rpc-url "$EVM_RPC_URL" "$EVM_ORACLE" "latestHeight()" | cast to-dec)" -ge "$PROOF_BLOCK" ]; do sleep 10; done
```

These values stay in the terminal. If it closes, define `rpc` again and rerun the three blocks above before you continue.

## 6. Mint

The mint needs the lock's history record and its proof, the proof block's header, the index the EVM oracle stored that header at, and a [ring segment](/bridge/reference/evm/oracle-contract#rebuilding-a-ring-segment) that links the header to the oracle's current state. The index and the ring segment come from the oracle's `Submitted` events. Read the events into a file:

```bash
source ~/nimiq-bridge/transfer.env
cast logs --rpc-url "$EVM_RPC_URL" --address "$EVM_ORACLE" --from-block "$EVM_START_BLOCK" --query-size 10000 --json \
  "Submitted(uint256 indexed index,uint32 indexed height,bytes32 blockHash,bytes32 newEntry)" > ~/nimiq-bridge/submitted.json
```

`--query-size 10000` reads the logs in ranges of 10,000 blocks, because many RPC endpoints refuse larger ranges. If yours allows fewer, use a smaller number.

Build the mint's arguments:

```bash
source ~/nimiq-bridge/transfer.env
PROOF=$(rpc getTransactionHistoryProof "[\"$LOCK_TX\", $PROOF_BLOCK]" | jq .result.data)
HISTORIC_TX=0x$(echo "$PROOF" | jq -r .historicTransaction)
MMR_PROOF=$(echo "$PROOF" | jq -r '"(\(.mmrSize),\(.leafIndex),[\(.nodes | map("0x"+.) | join(","))])"')
PROOF_HEADER=0x$(./target/release/nimiq-rpc raw-macro-header "$PROOF_BLOCK")
ORACLE_INDEX=$(jq -r --argjson h "$PROOF_BLOCK" '
  def num: ltrimstr("0x") | ascii_downcase | explode | reduce .[] as $c (0; . * 16 + (if $c >= 97 then $c - 87 else $c - 48 end));
  .[] | select((.topics[2] | num) == $h) | .topics[1] | num' ~/nimiq-bridge/submitted.json)
RING=$(jq -r --argjson i "$ORACLE_INDEX" '
  def num: ltrimstr("0x") | ascii_downcase | explode | reduce .[] as $c (0; . * 16 + (if $c >= 97 then $c - 87 else $c - 48 end));
  map({index: (.topics[1] | num), hash: ("0x" + .data[2:66]), entry: ("0x" + .data[66:130])}) | sort_by(.index)
  | ((map(select(.index == $i - 1024))[0].entry) // ("0x" + "0" * 64)) as $prev
  | [$prev] + map(select(.index > $i and (.index - $i) % 1024 == 0) | .hash)
  | "[" + join(",") + "]"' ~/nimiq-bridge/submitted.json)
echo "$ORACLE_INDEX"
```

The last command must print a number. If it prints nothing, `submitted.json` has no event for the proof block, so read the events again.

Mint with the EVM key:

```bash
source ~/nimiq-bridge/transfer.env
cast send --rpc-url "$EVM_RPC_URL" --private-key "$EVM_DESTINATION_KEY" "$EVM_BRIDGE" \
  "mint(bytes,(uint64,uint64,bytes32[]),bytes,uint256,bytes32[])" \
  "$HISTORIC_TX" "$MMR_PROOF" "$PROOF_HEADER" "$ORACLE_INDEX" "$RING"
```

`cast send` prints `status 1 (success)` when the mint goes through. A failed mint reverts with one of the messages on the [EVM bridge contract reference](/bridge/reference/evm/bridge-contract#revert-messages).

## 7. Burn

The burn names the Nimiq account that receives the NIM, as its raw address, and that account's next release nonce on the Nimiq bridge contract. Read the nonce, then burn 0.5 `wNIM`, 50,000 luna:

```bash
source ~/nimiq-bridge/transfer.env
BURN_NONCE=$(( $(rpc getBridgeNonce "[\"$NIMIQ_BRIDGE\", \"$NIMIQ_ACCOUNT\"]" | jq -r .result.data) + 1 ))
cast send --rpc-url "$EVM_RPC_URL" --private-key "$EVM_DESTINATION_KEY" --json "$EVM_BRIDGE" \
  "burn(bytes,uint256,uint256)" "0x$NIMIQ_ACCOUNT_RAW" "$BURN_NONCE" 50000 | jq -r .transactionHash
```

The command prints the burn's transaction hash. Add it to `transfer.env`, so the release can still be finished if the terminal closes:

```bash
export BURN_TX=0xafa3787539b39e7e2db554da44db17cac4bce8b2630c0b4e4dddd4378b788536
```

Releases to one account go in nonce order, so a burn with a later nonce waits until the burns before it are released. [The nonce has to be right](/bridge/how-it-works/burn-and-release#the-nonce-has-to-be-right) explains why.

## 8. Release

The relayer serves the release's proof once the EVM network makes the burn's block final and the root covering it is in the Nimiq oracle. Wait for it. The command saves the proof in a file and returns to the prompt once it exists, after about half a minute on Amoy, and about 15 to 20 minutes on Sepolia:

```bash
source ~/nimiq-bridge/transfer.env
until curl -sf "$RELAYER_API/proof/$BURN_TX" > ~/nimiq-bridge/burn-proof.json; do sleep 10; done
```

On Sepolia, it takes longer when the network pauses finalizing blocks. To see how far it has come, compare the burn's block with `evm_final_block`:

```bash
source ~/nimiq-bridge/transfer.env
cast receipt --rpc-url "$EVM_RPC_URL" "$BURN_TX" blockNumber
curl -s "$RELAYER_API/relay-status" | jq .evm_final_block
```

Once the prompt is back, check the proof file. This must print a number, the Nimiq oracle index the release is proven against:

```bash
jq '.[0].oracle_index' ~/nimiq-bridge/burn-proof.json
```

Read the release's arguments from the file. The proof is converted to the encoding `bridge-release` takes:

```bash
BURN_RECORD=$(jq -r '.[0].record.record' ~/nimiq-bridge/burn-proof.json)
RELEASE_INDEX=$(jq -r '.[0].oracle_index' ~/nimiq-bridge/burn-proof.json)
RELEASE_PROOF=$(jq -r '
  def hex: "0123456789abcdef" as $d | $d[(. / 16 | floor):(. / 16 | floor) + 1] + $d[(. % 16):(. % 16) + 1];
  .[0].merkle_path as $path | ($path | length) as $n
  | [$path | to_entries | group_by(.key / 8 | floor)[] | map(if .value.left then pow(2; 7 - (.key % 8)) else 0 end) | add] as $bits
  | "03" + ($n | hex) + ($bits | length | hex) + ($bits | map(hex) | join("")) + ($n | hex) + ($path | map(.hash) | join(""))
' ~/nimiq-bridge/burn-proof.json)
```

Release the 0.5 NIM. The receiving account signs the release:

```bash
source ~/nimiq-bridge/transfer.env
./target/release/nimiq-rpc bridge-release "$NIMIQ_ACCOUNT" "$NIMIQ_BRIDGE" "$BURN_RECORD" "$RELEASE_PROOF" "$RELEASE_INDEX" 0.5
```

The value is what the account receives. A release pays its fee out of the burned NIM, so the value plus the fee must equal the burned amount. With `--fee 0.01`, the value would be 0.49 NIM.

The node checks the release before sending it and names the check that failed, if any. Otherwise, the command prints the transaction hash in `data`. A few seconds later, check the release with your hash in place of the example. The output shows `execution_result: true`:

```bash
./target/release/nimiq-rpc transaction 5b2e9c4f0a7d13e86c4b9f20a1d3e75c8f6b0e2d4a9c71f3b5e8d02c6a4f19e7
```

## Check the result

Run each check after `source ~/nimiq-bridge/transfer.env`, in the terminal where `rpc`, `LOCK_NONCE` and `BURN_NONCE` are defined:

| Check | Command | Expected |
| --- | --- | --- |
| 0.5 `wNIM` remain on the EVM network | `cast call --rpc-url "$EVM_RPC_URL" "$EVM_BRIDGE" "balanceOf(address)(uint256)" "$EVM_DESTINATION"` | `50000`, which is 0.5 `wNIM` at 5 decimals |
| The mint nonce moved on | `cast call --rpc-url "$EVM_RPC_URL" "$EVM_BRIDGE" "mintNonces(address)(uint64)" "$EVM_DESTINATION"` | The value of `LOCK_NONCE` |
| The release nonce moved on | `rpc getBridgeNonce "[\"$NIMIQ_BRIDGE\", \"$NIMIQ_ACCOUNT\"]"` | `data` is the value of `BURN_NONCE` |
| On your own bridge, before any other transfer, the bridge contract holds what is still on the EVM network | `./target/release/nimiq-rpc get "$NIMIQ_BRIDGE"` | `balance` is the creation deposit plus 50,000 luna: 1 NIM locked, 0.5 NIM released |
