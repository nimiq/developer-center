---
icon: i-tabler:history
navigation:
  title: History Macro Sync
  order: 1
---

# History Macro Sync

History Macro Sync is a full history synchronization mechanism designed exclusively for history nodes. It downloads the complete blockchain transaction history from genesis. The History Macro Sync is required for nodes that need to serve historical queries or verify the full transaction history.

## Key Characteristics

- **Peer Clustering**: Peers that report the same epochs share a cluster, and the cluster spreads its requests across them
- **Full History Reconstruction**: Retrieves and validates complete transaction history since genesis
- **Full Blockchain Exclusive**: Compatible only with full blockchain instance
- **Sync Clusters**: Organizes downloads into clusters that are processed one at a time, with parallel requests inside the active cluster
- **Stream-Based**: Implements the `Stream` trait for asynchronous event processing

## How It Works

The `HistoryMacroSync` synchronizes the blockchain cluster by cluster. It downloads macro blocks with their complete transaction data, and requests batch sets and history chunks in parallel inside the active cluster.

The `HistoryMacroSync` follows a cluster-based parallel request pattern:

1. **RequestMacroChain** → Discover available election macro block chains and epoch information
2. **RequestBatchSet** → Download macro blocks with validation metadata and history proofs
3. **RequestHistoryChunk** → Retrieve complete transaction history chunks in parallel

The complete message specifications are documented in the [Network Protocol](/protocol/node-sync/network-protocol) document.

## Architecture Overview

```rust
pub struct HistoryMacroSync<TNetwork: Network> {
    pub(crate) blockchain: Arc<RwLock<Blockchain>>,
    pub(crate) network: Arc<TNetwork>,
    pub(crate) network_event_rx: SubscribeEvents<TNetwork::PeerId>,
    pub(crate) peers: HashMap<TNetwork::PeerId, usize>,
    pub(crate) epoch_ids_stream:
        FuturesUnordered<BoxFuture<'static, Option<EpochIds<TNetwork::PeerId>>>>,
    pub(crate) epoch_clusters: VecDeque<SyncCluster<TNetwork>>,
    pub(crate) checkpoint_clusters: VecDeque<SyncCluster<TNetwork>>,
    pub(crate) active_cluster: Option<SyncCluster<TNetwork>>,
    pub(crate) job_queue: VecDeque<Job<TNetwork>>,
    pub(crate) waker: Option<Waker>,
}
```

## Step-by-Step Process

### 1. Macro Chain Discovery

- The node sends `RequestMacroChain` to peers to discover epoch IDs and identify checkpoint blocks
- Block locators help find the highest common block between the node and its peers

### 2. Parallel Batch Set Downloads per Cluster

- The node creates one or more `SyncCluster` instances responsible for specific epoch ranges
- It sends `RequestBatchSet` messages to retrieve macro blocks along with metadata
- Macro blocks are stored but not yet applied until their history is complete

### 3. History Chunks Downloads

- The node sends `RequestHistoryChunk` messages to download transaction history in manageable chunks
- Each `SyncCluster` manages its own queue, allowing multiple history chunks to be retrieved in parallel
- History chunks are verified using Merkle proofs against the macro block's history root

### 4. Block Application

- Once all required history is downloaded and verified, the node applies macro blocks using `push_history_sync()`
- This process replays every transaction to rebuild the accounts state, then checks the resulting history and state against the macro block. Micro blocks are not downloaded.

### 5. Sync Completion

- If the peer has no new epochs → Emit as `Good`
- If missing epochs are found → Continue processing
- If the peer is behind the node or on another chain → Emit as `Outdated`
- If a batch set or history chunk fails validation → Request it from another peer, and drop the cluster if it keeps failing

This cycle continues until all clusters complete and peers are fully synchronized.

## **Concurrency Management**

History Macro Sync processes one cluster at a time and runs its requests in parallel:

- **Request-Level**: Batch set and history chunk requests proceed independently
- **Chunk-Level**: Multiple history chunks are downloaded in parallel per cluster

### Cluster Architecture

```rust
pub struct SyncCluster<TNetwork: Network> {
    pub id: usize,
    pub epoch_ids: Vec<Blake2bHash>,
    pub first_epoch_number: usize,
    pub first_block_number: usize,

    // Both batch_set_queue and the history_queue share the same peers.
    pub(crate) batch_set_queue:
        SyncQueue<TNetwork, Blake2bHash, BatchSetInfo, HistoryRequestError, BatchSetVerifyState>,
    history_queue: SyncQueue<
        TNetwork,
        HistoryChunkRequest,
        (HistoryChunkRequest, HistoryTreeChunk),
        HistoryRequestError,
        (),
    >,

    pending_batch_sets: VecDeque<PendingBatchSet>,
    num_epochs_finished: usize,

    blockchain: Arc<RwLock<Blockchain>>,
    network: Arc<TNetwork>,
}
```

### Parallel Processing Limits

- **Batch Sets**: 5 concurrent downloads per cluster
- **History Chunks**: 12 concurrent downloads per cluster
- **Max Clusters**: 100 waiting clusters, with one active at a time
- **Job Queue**: 4 maximum queued completion jobs

## Event Processing

History Macro Sync emits structured events for different peer synchronization scenarios:

**Sync Events:**

- `MacroSyncReturn::Good(peer_id)` - Peer successfully synchronized, no new epochs available
- `MacroSyncReturn::Outdated(peer_id)` - Peer is behind the node or on another chain
- `MacroSyncReturn::Incompatible(peer_id)` - Peer does not provide required services for synchronization; _Example: A full node cannot serve a history node because it does not store the full transaction history from genesis, making it incompatible for history sync requests_

The `Syncer` uses these events to decide which peers move to live sync and which ones it checks again later.

## **Transition to Live Sync**

Each peer that History Macro Sync emits as `MacroSyncReturn::Good` moves to **Live Sync** immediately. The node transitions to [Block Live Sync](/protocol/node-sync/live-sync/block-live-sync) to follow new micro blocks in real time.

This two-phase approach (macro sync → live sync) ensures nodes can quickly reach consensus state then maintain real-time synchronization with minimal overhead.
