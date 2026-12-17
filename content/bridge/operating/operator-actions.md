---
title: Operator actions
description: What the operator does after the bridge is running, from oracle changes to protocol upgrades.
icon: i-tabler-adjustments
navigation:
  title: Operator actions
  order: 5
---

# Operator actions

::callout{icon="i-tabler-flask" color="warning"}
The bridge runs on the bridge devnet, a Nimiq test network where Nimiq runs bridges to Ethereum Sepolia and Polygon Amoy. Use test funds only. The bridge is still in development and can change significantly.
::

Once the bridge is running, the relayer keeps it moving. Four actions are left to the operator, each with an owner key:

- [Change the Nimiq oracle owner](#change-the-nimiq-oracle-owner)
- [Withdraw the Nimiq oracle](#withdraw-the-nimiq-oracle)
- [Recover a relayer that stopped for too long](#recover-a-relayer-that-stopped-for-too-long)
- [Keep the bridge working across a protocol upgrade](#keep-the-bridge-working-across-a-protocol-upgrade)

## Before you start

This guide continues from [deploy a bridge](/bridge/operating/deploy-a-bridge) and [run a relayer](/bridge/operating/run-a-relayer), with the same terminals and the values in `~/nimiq-bridge/bridge.env`. The commands run in the commands terminal, in `~/nimiq-bridge/core-rs-albatross`, with the node running.

The Nimiq actions are signed by the node, so it needs the operator key. Import and unlock it once, and after a node restart, run `unlock` again:

```bash
source ~/nimiq-bridge/bridge.env
./target/release/nimiq-rpc import "$NIMIQ_OPERATOR_KEY"
./target/release/nimiq-rpc unlock "$NIMIQ_OPERATOR"
```

A public EVM endpoint can briefly lag behind. If a `cast send` prints `status 0 (failed)` or fails with `nonce too low` right after another command, send the same command again.

## Where the keys are

| Key | Owns | Stored in |
| --- | --- | --- |
| Nimiq operator key | The Nimiq oracle | `bridge.env`, `deploy.toml`, `relayer.toml`, `transfer.toml` if you send transfers on your bridge and, once imported, the node's wallet |
| EVM relayer key | The EVM oracle | `bridge.env` and `relayer.toml` |
| EVM deployer key | `EvmBridge` | `bridge.env` and `deploy.toml` |

The keys are stored in plain text, so keep these files readable only by you. The relayer never uses the deployer key, which can be kept on another machine. What each owner can do is listed in [security and trust](/bridge/security-and-trust#trusted-roles).

## Change the Nimiq oracle owner

The relayer signs its updates to the Nimiq oracle with the owner's key, so after a change of owner it needs the new key. Create the new key:

```bash
cargo run --release --bin nimiq-address
```

It prints the same four lines as in [deploy a bridge](/bridge/operating/deploy-a-bridge#create-the-keys). The `Address` goes in `NIMIQ_NEW_OWNER` and the `Private Key` in `NIMIQ_NEW_OWNER_KEY`.

Stop the relayer with `Ctrl+C` in the relayer terminal. Add the new key to `bridge.env`, with quotes around the address, for example:

```bash
export NIMIQ_NEW_OWNER="NQ75 9CUV 43EX TJC3 SXH9 XT7T 822L 9A41 FLB2"
export NIMIQ_NEW_OWNER_KEY=4f2e...
```

The change takes effect at once, with no confirmation from the new owner, so check the address first. A wrong address loses the oracle for good. Transfer the oracle, signed by the current owner:

```bash
source ~/nimiq-bridge/bridge.env
./target/release/nimiq-rpc change-oracle-owner "$NIMIQ_OPERATOR" "$NIMIQ_OPERATOR" "$NIMIQ_ORACLE" "$NIMIQ_NEW_OWNER"
```

The arguments are the sender, which pays the fee, the current owner, the oracle and the new owner. A few seconds later, check that `owner` is now the new key's raw address:

```bash
source ~/nimiq-bridge/bridge.env
./target/release/nimiq-rpc get "$NIMIQ_ORACLE"
```

In `~/nimiq-bridge/relayer.toml`, replace the value of `nimiq_oracle_private_key` with the new private key, in quotes, and check the line:

```bash
grep nimiq_oracle_private_key ~/nimiq-bridge/relayer.toml
```

Start the relayer again with the command from [run a relayer](/bridge/operating/run-a-relayer#_3-start-the-relayer).

Import and unlock the new key in the node. The commands on the rest of this page then take `$NIMIQ_NEW_OWNER` in place of `$NIMIQ_OPERATOR`:

```bash
source ~/nimiq-bridge/bridge.env
./target/release/nimiq-rpc import "$NIMIQ_NEW_OWNER_KEY"
./target/release/nimiq-rpc unlock "$NIMIQ_NEW_OWNER"
```

## Withdraw the Nimiq oracle

::callout{icon="i-tabler-alert-triangle" color="warning"}
Withdrawing the oracle cannot be undone. A withdrawal that leaves less than the oracle's slots need closes it, and a Nimiq bridge contract cannot switch to another oracle, so the NIM locked in it can never be released again, including NIM locked later. [Security and trust](/bridge/security-and-trust#if-the-nimiq-oracle-is-withdrawn) explains what this means for users.
::

The owner withdraws the oracle's deposit, with no fee. One withdrawal deletes at most 50 slots, so the 10-slot oracle from the deployment takes one.

Stop the relayer with `Ctrl+C` in the relayer terminal, then check the oracle's balance:

```bash
source ~/nimiq-bridge/bridge.env
./target/release/nimiq-rpc get "$NIMIQ_ORACLE"
```

`balance` is in luna, 100,000 per NIM. Withdraw it to the operator, with your balance in NIM in place of `10000`:

```bash
source ~/nimiq-bridge/bridge.env
./target/release/nimiq-rpc delete-oracle "$NIMIQ_OPERATOR" "$NIMIQ_ORACLE" "$NIMIQ_OPERATOR" 10000
```

The arguments are the owner, the oracle, the recipient and the NIM to withdraw. A value above what one withdrawal can take fails with `Value: one withdrawal deletes at most 50 slots, so it takes at most …`. Withdraw that amount, and repeat until the balance is 0.

A few seconds after the last withdrawal, the same `get` command shows a `Basic` account with a `balance` of 0. Do not start the relayer again for this bridge.

## Recover a relayer that stopped for too long

After a short stop, a [restart](/bridge/operating/run-a-relayer#restarts) is enough. The relayer submits the headers it missed and catches up. A relayer key without gas also stops the headers. The relayer logs `Failed to submit Nimiq macro headers to the EVM oracle` at every attempt, and continues once the key is topped up.

Catching up needs every macro block the oracle has not received yet. The node keeps them for `max_epochs_stored` epochs, and only while it runs. A node that was offline does not fetch the macro blocks it missed. An oracle that stores only election blocks never needs the recovery below, because every node keeps every election block.

To prevent it, raise `max_epochs_stored`, keep the node running, and use a supervisor that restarts the relayer and reports when it stops.

When the node no longer has a block the oracle needs, the relayer exits with an error that names it:

```
ERROR evm_relayer: Error error="The Nimiq->EVM worker stopped: The Nimiq node no longer has macro block 198000, the next header the EVM oracle accepts. ..."
```

The EVM oracle cannot advance past that block. First look for another node on the bridge devnet that still holds it, for example one with a larger `max_epochs_stored` that kept running. Set `nimiq_rpc_url` in `relayer.toml` to that node and [restart the relayer](/bridge/operating/run-a-relayer#restarts). It catches up, and no transfer is left behind.

If no node holds the block, the bridge needs a new EVM oracle, anchored where the node holds every macro block, with `EvmBridge` pointed at it.

::callout{icon="i-tabler-alert-triangle" color="warning"}
The recovery leaves two kinds of transfers behind:

- Locks made before the new anchor and not yet minted can no longer be minted, even with a proof saved earlier, because the new oracle holds no header before its anchor. Their NIM stays in the Nimiq bridge contract.
- Burns forwarded to the old oracle that the relayer had not read before it stopped may never be released, because after the switch the relayer reads only the new oracle.
::

### 1. Find the new anchor

The new anchor is the oldest election block after which the node holds every macro block up to now. The commands walk back from the current block until a macro block is missing. The last line prints the new anchor, then the current block:

```bash
source ~/nimiq-bridge/bridge.env
rpc() {
  curl -s http://127.0.0.1:8648 -H 'Content-Type: application/json' \
    --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"$1\",\"params\":$2}"
}
HEAD=$(rpc getBlockNumber '[]' | jq -r .result.data)
MACRO=$(( HEAD - (HEAD - GENESIS_BLOCK_NUMBER) % BLOCKS_PER_BATCH ))
while (( MACRO > GENESIS_BLOCK_NUMBER )) && rpc getRawMacroHeader "[$((MACRO - BLOCKS_PER_BATCH))]" | jq -e .result.data > /dev/null; do
  MACRO=$((MACRO - BLOCKS_PER_BATCH))
done
echo "$(( GENESIS_BLOCK_NUMBER + (MACRO - GENESIS_BLOCK_NUMBER + BLOCKS_PER_EPOCH - 1) / BLOCKS_PER_EPOCH * BLOCKS_PER_EPOCH )) $HEAD"
```

If the new anchor is above the current block, the node has no election block with every macro block after it. Keep the node running, and run the commands again after that election block, at most 12 hours later. Otherwise, add it to `bridge.env`, for example `export NEW_ANCHOR=324000`.

### 2. Deploy the new EVM oracle

Deploy it with the relayer key, on the new anchor and with the old oracle's header interval. The [EVM oracle reference](/bridge/reference/evm/oracle-contract#deploying) describes the constructor's arguments. The last command prints its address:

```bash
source ~/nimiq-bridge/bridge.env
NEW_ANCHOR_HEADER=0x$(./target/release/nimiq-rpc raw-macro-header "$NEW_ANCHOR" | tr -d '[:space:]')
HEADER_INTERVAL=$(cast call --rpc-url "$EVM_RPC_URL" "$EVM_ORACLE" "headerInterval()" | cast to-dec)
cast send --rpc-url "$EVM_RPC_URL" --private-key "$EVM_RELAYER_KEY" --json \
  --create "$(jq -r .bytecode "$BRIDGE_REPO/evm/oracle/artifacts/contracts/2_EvmOracle.sol/EvmOracle.json")" \
  "constructor(bytes,(uint16,uint16,uint16,uint16,uint16,uint16),uint32,uint32,uint32,uint8)" \
  "$NEW_ANCHOR_HEADER" "(371,3,11,51,243,307)" "$GENESIS_BLOCK_NUMBER" "$BLOCKS_PER_EPOCH" "$HEADER_INTERVAL" "$NIMIQ_NETWORK_ID" \
  | jq -r .contractAddress
```

Add it to `bridge.env`, for example `export NEW_EVM_ORACLE=0xe343a59eaed2ceae8b6f91ff1fedf8d98c6e9032`.

### 3. Point EvmBridge at it

From this transaction on, mints are proven against the new oracle, and burns are forwarded to it. The command prints `status 1 (success)`:

```bash
source ~/nimiq-bridge/bridge.env
cast send --rpc-url "$EVM_RPC_URL" --private-key "$EVM_DEPLOYER_KEY" \
  "$EVM_BRIDGE" "setOracle(address)" "$NEW_EVM_ORACLE"
```

### 4. Switch the relayer to the new oracle

The relayer refuses a database written for another EVM oracle, so it moves to the new oracle with a new database. The new database does not serve the proofs of burns forwarded to the old oracle, which can still be rebuilt from public chain data, as [security and trust](/bridge/security-and-trust#guarantees) explains.

In the relayer terminal, replace the old oracle's address and the database folder in `relayer.toml`. The `grep` line must print the new address twice and the folder `relayer-db-2`:

```bash
source ~/nimiq-bridge/bridge.env
sed -e "s/$EVM_ORACLE/$NEW_EVM_ORACLE/" -e 's#/relayer-db"#/relayer-db-2"#' ~/nimiq-bridge/relayer.toml > ~/nimiq-bridge/relayer.toml.new
mv ~/nimiq-bridge/relayer.toml.new ~/nimiq-bridge/relayer.toml
grep -E 'evm_oracle_address|database_path' ~/nimiq-bridge/relayer.toml
```

Add `export EVM_ORACLE=` followed by the new address to `bridge.env`, so later commands use the new oracle. Replace the old address in `transfer.toml` and `verifier.toml` too, if you use them. Then start the relayer:

```bash
cargo run --release --bin evm-relayer -- --config ~/nimiq-bridge/relayer.toml
```

In the commands terminal, [check the relay](/bridge/operating/run-a-relayer#_4-check-the-relay). Once `backlog` is 0, the bridge is moving again.

## Keep the bridge working across a protocol upgrade

A hard fork raises the Nimiq protocol version. Before the fork, register the new version with both EVM contracts:

- Without a [header format](/bridge/reference/evm/oracle-contract#header-formats) for it, the EVM oracle rejects the fork's first header with `EvmOracle: unsupported header version`, and the relayer submits nothing after it.
- Without a [lock parser](/bridge/reference/evm/bridge-contract#lock-parsers) for it, mints of locks under the new version revert with `No lock parser for the protocol version`.

When the fork keeps the macro block header format, the next version reuses the current version's format and lock parser. Run this once, before the fork:

```bash
source ~/nimiq-bridge/bridge.env
CURRENT=$(cast call --rpc-url "$EVM_RPC_URL" "$EVM_ORACLE" "latestVersion()(uint16)")
NEXT=$((CURRENT + 1))
FORMAT=$(cast call --rpc-url "$EVM_RPC_URL" "$EVM_ORACLE" "headerFormat(uint16)((uint16,uint16,uint16,uint16,uint16,uint16))" "$CURRENT")
PARSER=$(cast call --rpc-url "$EVM_RPC_URL" "$EVM_BRIDGE" "lockParsers(uint16)(address)" "$CURRENT")
cast send --rpc-url "$EVM_RPC_URL" --private-key "$EVM_RELAYER_KEY" \
  "$EVM_ORACLE" "setHeaderFormat(uint16,(uint16,uint16,uint16,uint16,uint16,uint16))" "$NEXT" "$FORMAT"
cast send --rpc-url "$EVM_RPC_URL" --private-key "$EVM_DEPLOYER_KEY" \
  "$EVM_BRIDGE" "setLockParser(uint16,address)" "$NEXT" "$PARSER"
```

The relayer key registers the format, and the deployer key the lock parser. Each prints `status 1 (success)`. Check that the next version has both:

```bash
source ~/nimiq-bridge/bridge.env
NEXT=$(( $(cast call --rpc-url "$EVM_RPC_URL" "$EVM_ORACLE" "latestVersion()(uint16)") + 1 ))
cast call --rpc-url "$EVM_RPC_URL" "$EVM_ORACLE" "headerFormat(uint16)((uint16,uint16,uint16,uint16,uint16,uint16))" "$NEXT"
cast call --rpc-url "$EVM_RPC_URL" "$EVM_BRIDGE" "lockParsers(uint16)(address)" "$NEXT"
```

```
(371, 3, 11, 51, 243, 307)
0x81b98E7F8c29A136230183bAC3412F6BCAA99fAf
```

Both must be the current version's, not an error and not the zero address. Run the check before the fork. Once the EVM oracle stores the fork's first header, `latestVersion` moves on, and the commands would point at the version after it.

If the fork comes first, the bridge pauses but does not break. The EVM oracle keeps rejecting the fork's first header, so `latestVersion` stays the same, and the same commands still register the right version. The relayer then continues, and locks under the new version can be minted once their parser is set.
