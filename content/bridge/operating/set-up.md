---
title: Set up
description: Install the tools, run a Nimiq node on the bridge devnet, and install bridge-tool. The other guides start from here.
icon: i-tabler-tool
navigation:
  title: Set up
  order: 1
---

# Set up

::callout{icon="i-tabler-flask" color="warning"}
The bridge runs on the bridge devnet, a Nimiq test network where Nimiq runs bridges to Ethereum Sepolia and Polygon Amoy. Use test funds only. The bridge is still in development and can change significantly.
::

[Send a transfer](/bridge/operating/send-a-transfer), [deploy a bridge](/bridge/operating/deploy-a-bridge) and the [oracle verifier](/bridge/operating/oracle-verifier) all need your own Nimiq node on the bridge devnet, and the first two need [bridge-tool](https://github.com/nimiq/bridge/tree/main/python-bridge-tool). Set them up once, then continue with the guide you came from.

## Before you start

### Tools

The commands are for bash or zsh on macOS or Linux. On Windows, run them in WSL.

Make sure [Rust](https://rustup.rs), [Git](https://git-scm.com/downloads), [Python](https://www.python.org/downloads/), [Foundry](https://book.getfoundry.sh/getting-started/installation) and [jq](https://jqlang.org/download/) are installed and up to date. For Rust, `rustup update` installs the latest stable version.

### Terminals

The node runs in the **node terminal** for as long as you use it. Every other command runs in a second terminal, the **commands terminal**. Both work in `~/nimiq-bridge/core-rs-albatross`.

## 1. Build the Nimiq tools

The guides keep everything in `~/nimiq-bridge`. In the node terminal, create the folder, clone [core-rs-albatross](https://github.com/nimiq/core-rs-albatross) into it, and build the node, the RPC client and the address tool from the `albatross-next-devnet` branch, which the bridge devnet runs:

```bash
mkdir -p ~/nimiq-bridge
cd ~/nimiq-bridge
git clone https://github.com/nimiq/core-rs-albatross.git
cd core-rs-albatross
git checkout albatross-next-devnet
cargo build --release --bin nimiq-client --bin nimiq-rpc --bin nimiq-address
```

The first build takes a while. The guides run every tool from the `core-rs-albatross` folder. `cargo run` may print warnings such as `unused workspace dependency` before the tool's output, which do not affect the result.

## 2. Configure the node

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
- For the oracle verifier, set `sync_mode = "history"` instead, as [its guide](/bridge/operating/oracle-verifier#a-nimiq-history-node) explains.
- `max_epochs_stored = 4` keeps about two days of blocks. That is how long the relayer can be stopped and still catch up, and how long after a lock the node can still serve its proof. Both hold only while the node keeps running. A node that goes offline does not fetch the macro blocks it missed.

The JSON-RPC server is already enabled, on `127.0.0.1:8648`.

## 3. Start the node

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

## 4. Install bridge-tool

In the commands terminal, clone the [bridge repository](https://github.com/nimiq/bridge) next to core-rs-albatross, and install bridge-tool in a Python virtual environment:

```bash
cd ~/nimiq-bridge
git clone https://github.com/nimiq/bridge.git
python3 -m venv venv
source venv/bin/activate
cd bridge/python-bridge-tool && ./install.sh
cd ~/nimiq-bridge/core-rs-albatross
```

The bridge devnet runs [TODO:bridge repository commit or tag the bridge devnet runs]. The installation prints `✓ Installation complete!`. bridge-tool runs only where the virtual environment is active, so every block that uses it starts with `source ~/nimiq-bridge/venv/bin/activate`.
