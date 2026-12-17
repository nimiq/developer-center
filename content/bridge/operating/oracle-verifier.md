---
title: Oracle verifier
description: Check both oracles and the wNIM supply against public chain data.
icon: i-tabler-shield-check
navigation:
  title: Oracle verifier
  order: 5
---

# Oracle verifier

::callout{icon="i-tabler-flask" color="warning"}
The bridge runs on the bridge devnet, a Nimiq test network connected to Ethereum Sepolia and Polygon Amoy. Use test funds only. The code is not audited, and steps and values can still change.
::

`oracle-verifier` recomputes every value the [trusted](/bridge/how-it-works/oracles#who-can-write) oracle owners write from public chain data, and raises an alarm when one does not match. It reads a Nimiq node and an EVM node, never the relayer, holds no keys and sends no transactions. [What anyone can verify](/bridge/security-and-trust#what-anyone-can-verify) explains what it can catch.

The operator runs it to watch their own bridge. Anyone else can run it with the same steps to check a bridge they do not operate.

## What it checks

Each round runs every check below. A check that cannot complete does not stop the others.

| Check | What it compares | Alarm when |
| --- | --- | --- |
| Nimiq oracle | Every value written to the Nimiq oracle, read from its update transactions, with the record tree rebuilt from the EVM oracle's `DataForwarded` logs | A written root is the root of no prefix of the real records, or the updates do not add up to the slots the oracle holds |
| EVM oracle headers | Every block hash the EVM oracle stores with the Nimiq block at that height | A stored hash is not the Nimiq block's hash, a stored height is past the Nimiq chain, or the oracle's network, epoch length or header interval does not fit the node's. With a wrong interval, no header is compared |
| EVM oracle slots | The slots the EVM oracle holds with its `Submitted` logs, folded again | They differ |
| Bridge wiring | The oracle, Nimiq bridge, network id and decimals `EvmBridge` is set to | `EvmBridge` mints against another oracle, another Nimiq bridge or another network, or `wNIM` does not have 5 decimals |
| Lock parsers | The protocol versions the EVM oracle accepts with the lock parsers `EvmBridge` has | A version the oracle accepts has no lock parser, so its locks cannot be minted |
| Header formats | The header format the EVM oracle has for each protocol version with core-rs's layout of that version | A format is not core-rs's layout |
| Configuration changes | Every change to `EvmBridge`'s settings and lock parsers, the EVM oracle's header formats, the owner of either EVM contract, and the Nimiq oracle's owner | A change nobody has [reviewed](#reviewed-findings) yet |
| Supply | `wNIM` in circulation with the NIM the Nimiq bridge contract holds | More `wNIM` exists than the bridge contract holds |
| Mints | Every `Minted` log with the lock its leaf names | A mint has no lock behind it, pays another value, destination or nonce than its lock, or a lock is minted twice |
| Locks | Every lock with the mints | A lock is at or before the EVM oracle's anchor and can never be minted |

These findings are warnings, without an alarm:

- A Nimiq oracle root that covers fewer records than an earlier one, all of them real. A [second relayer](/bridge/reference/relayer#running-more-than-one) lagging behind the first writes such roots.
- A lock whose nonce its destination has already minted. Its NIM stays locked.
- A protocol version with a header format but no lock parser, not active yet. Set one before it activates, as in [keep the bridge working across a protocol upgrade](/bridge/operating/operator-actions#keep-the-bridge-working-across-a-protocol-upgrade).
- A lock or a mint the verifier cannot judge, because the node cannot prove the lock.
- A header format of a protocol version the verifier does not know, which is not checked.
- An EVM contract whose owner has nominated a new owner, who can take it over at any time.

## Before you start

### A Nimiq history node

The verifier needs a Nimiq node with these two lines in the `[consensus]` section of its `client.toml`:

```toml
sync_mode = "history"
index_history = true
```

A history node keeps every transaction, which the verifier reads from the bridge's creation on. A full node, such as the one in [deploy a bridge](/bridge/operating/deploy-a-bridge), drops older ones, and the Nimiq oracle and mint checks then cannot complete.

The verifier compares a stored header only with a block the node holds. Every node keeps the election blocks, but the other macro blocks only for `max_epochs_stored` epochs, 1 by default, and not those of a time it was offline. For an EVM oracle that stores headers between election blocks, a higher `max_epochs_stored` lets it compare more of them, at the cost of disk space.

### An EVM RPC endpoint

Any endpoint the relayer can use works, and no archive node is needed. It must allow log queries over ranges of 1,000 blocks. The verifier checks the EVM contracts once their deployment is final, or 64 blocks old: right away on Amoy, and after about 13 minutes on Sepolia.

### The bridge's addresses

The verifier needs the addresses of the four contracts it checks, and an EVM block to start reading at:

- the Nimiq oracle and the Nimiq bridge contract;
- the EVM oracle and `EvmBridge`;
- an EVM block at or before the deployment of both EVM contracts.

The operator has all of them in `~/nimiq-bridge/bridge.env` from [deploy a bridge](/bridge/operating/deploy-a-bridge). For the bridges Nimiq runs, they are in [send a transfer](/bridge/operating/send-a-transfer#the-bridges-nimiq-runs).

### Build the verifier

The relayer's build in [run a relayer](/bridge/operating/run-a-relayer#_1-build-the-relayer) already builds the verifier. Without it, install [Rust](https://rustup.rs) and [Git](https://git-scm.com/downloads), then clone the [interoperability repository](https://github.com/nimiq/interoperability) and build it:

```bash
mkdir -p ~/nimiq-bridge
cd ~/nimiq-bridge
git clone https://github.com/nimiq/interoperability.git
cd interoperability/evm-relayer
cargo build --release --bin oracle-verifier
```

## 1. Write the configuration

The verifier reads its own TOML file, with endpoints and addresses and no keys. The operator adds the history node's WebSocket endpoint to `bridge.env`, for example `export NIMIQ_HISTORY_WS=ws://192.168.1.20:8648/ws`, then writes the file from it:

```bash
source ~/nimiq-bridge/bridge.env
cat > ~/nimiq-bridge/verifier.toml <<EOF
nimiq_rpc_url = "$NIMIQ_HISTORY_WS"
evm_rpc_url = "$EVM_RPC_URL"
nimiq_oracle_address = "$NIMIQ_ORACLE"
evm_bridge_address = "$EVM_BRIDGE"

[oracle_verifier]
nimiq_bridge_address = "$NIMIQ_BRIDGE"
evm_oracle_address = "$EVM_ORACLE"
burns_from_block = $EVM_START_BLOCK
EOF
cat ~/nimiq-bridge/verifier.toml
```

Every value must be filled in. Anyone else writes the same file in a text editor, with the values of the bridge they check. `burns_from_block` must be at or before the deployment of both EVM contracts. A later block makes the verifier miss logs and raise alarms on honest values.

The optional settings `watch_interval` and the `reviewed_` settings are in [run it regularly](#_3-run-it-regularly) and [reviewed findings](#reviewed-findings).

## 2. Run it

Run one round:

```bash
~/nimiq-bridge/interoperability/evm-relayer/target/release/oracle-verifier --config ~/nimiq-bridge/verifier.toml
```

It logs each check, and exits with one of these codes:

| Exit code | Meaning |
| --- | --- |
| `0` | Every check completed and found nothing |
| `1` | A check found something that needs a person to look at it, logged in an `ALARM:` line |
| `2` | A check could not complete, for example because a node did not answer, and none found anything. Also when the configuration cannot be read |

A round with both an alarm and a check that could not complete exits with `1`. The first round raises an alarm for each configuration change the deployment itself made, until someone has [reviewed](#reviewed-findings) them.

## 3. Run it regularly

Run it every few hours, so every stored header is compared while the node still holds its block. Either set `watch_interval` in `[oracle_verifier]` to the seconds between rounds, which keeps the verifier running, or start each round from cron or a process supervisor, which can act on the exit code.

## Read the results

### A clean round

A round with nothing to report logs one `INFO` line per check and ends with:

```
INFO oracle_verifier: All checks passed
```

### An alarm

Each alarm is an `ERROR` line that starts with `ALARM:`, says what does not match, and ends with the index, height or transaction it is about. The round ends with `Verification found something that needs a human`. For a root at Nimiq oracle index 1 that no burn produced:

```
ERROR oracle_verifier: ALARM: no prefix of the observed records reproduces this attested root. Either it was fabricated, this observer is missing records, or the relayer committed to an order other than the source chain's. index=1
```

### Reviewed findings

A finding raises its alarm every round. Once someone has looked into a Nimiq oracle finding, add its index to `reviewed_nimiq_oracle_indices` in `[oracle_verifier]`, for example `reviewed_nimiq_oracle_indices = [1]`. It is then reported as a warning:

```
WARN oracle_verifier: Reviewed Nimiq oracle finding, not alarming verdict=Unexplained { index: 1 }
```

Configuration changes are reviewed by block. Once every change on the EVM network up to a block is reviewed, set `reviewed_evm_configuration_block` to that block. Only later changes raise an alarm. `reviewed_nimiq_configuration_block` does the same for the Nimiq oracle's owner changes, by Nimiq block. A block the verifier has not read up to yet, past the EVM network's finalized block or Nimiq's last macro block, raises an alarm of its own.

### Headers not compared

A stored header whose block the Nimiq node does not hold counts as unchecked:

```
INFO oracle_verifier: Compared the EVM oracle's stored headers with the Nimiq chain stored_headers=10 checked=4 unchecked=6
INFO oracle_verifier: Some stored headers are not compared: the Nimiq node no longer holds their blocks. A node with a larger max_epochs_stored compares more. unchecked=6
```

This is no alarm. A higher [`max_epochs_stored`](#a-nimiq-history-node), and a node that stays online, keep the count down.
