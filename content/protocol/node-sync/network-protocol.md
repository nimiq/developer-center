---
icon: i-tabler:globe
navigation:
  title: Network Protocol
  order: 6
---

# Network Messages

The consensus crate implements a network protocol enabling nodes to synchronize with the blockchain and exchange data efficiently. Communication follows two primary patterns:

**Request/Response**: Direct peer-to-peer queries that expect a response, used for targeted data retrieval and sync coordination. A request can fail, for example when it times out, exceeds the peer's rate limit, or reaches a peer that does not handle it.

**Gossip/Broadcast**: One-to-many real-time propagation for block headers, bodies, and notifications.

All request types implement the `RequestCommon` trait with a unique `TYPE_ID`. Gossip messages implement `Topic` instead. The following requests implement this multi-peer coordination through standardized message types:

## Request Summary

| TYPE_ID | Request | Purpose | Response Type | Primary Use |
|---------|---------|---------|---------------|-------------|
| **200** | [`RequestMacroChain`](#requestmacrochain) | Get macro block hashes from locators | `MacroChain` | Macro sync |
| **202** | [`RequestBatchSet`](#requestbatchset) | Get macro block batch information | `BatchSetInfo` | History sync setup |
| **204** | [`RequestHistoryChunk`](#requesthistorychunk) | Get history chunk by epoch/index | `HistoryChunk` | History download |
| **207** | [`RequestBlock`](#requestblock) | Get specific block by hash | `Block` | Individual block retrieval |
| **209** | [`RequestMissingBlocks`](#requestmissingblocks) | Get blocks between locators and target | `ResponseBlocks` | Chain gap filling |
| **210** | [`RequestHead`](#requesthead) | Get peer's current chain tip | `ResponseHead` | Sync coordination |
| **212** | [`RequestChunk`](#requestchunk) | Get accounts trie chunk | `ResponseChunk` | State live sync |
| **213** | [`RequestTransactionsProof`](#requesttransactionsproof) | Get transaction inclusion proof | `ResponseTransactionsProof` | Transaction verification |
| **214** | [`RequestTransactionReceiptsByAddress`](#requesttransactionreceiptsbyaddress) | Get receipts for address | `ResponseTransactionReceiptsByAddress` | Address queries |
| **215** | [`RequestTrieProof`](#requesttrieproof) | Get accounts trie proof | `ResponseTrieProof` | State verification |
| **216** | [`RequestBlocksProof`](#requestblocksproof) | Get block inclusion proof | `ResponseBlocksProof` | Block verification |
| **217** | [`RequestSubscribeToAddress`](#requestsubscribetoaddress) | Subscribe to address notifications | Success/Error | Live monitoring |
| **218** | [`RequestTrieDiff`](#requesttriediff) | Get trie difference for block | `ResponseTrieDiff` | State live sync |

---

### RequestMacroChain

Used by history and light macro sync, including when a pico node falls back to light macro sync. Gets a sequence of macro block hashes for epoch-based sync by providing known macro block hashes (newest to oldest). The responder finds the best-known locator and returns subsequent epochs. Uses `max_epochs` to avoid overwhelming peers.

```rust
pub struct RequestMacroChain {
    /// Blocks known by the requester.
    pub locators: Vec<Blake2bHash>,
    /// Limit of epochs to send in response.
    pub max_epochs: u16,
}

pub struct MacroChain {
    /// The hashes of the macro blocks starting at one of the locators of the request.
    pub epochs: Vec<Blake2bHash>,
    /// Under certain circumstances, the metadata about the last checkpoint block.
    pub checkpoint: Option<Checkpoint>,
}
```

**Error handling**:

- `UnknownLocators` (try different peer)
- `TooManyLocators` (reduce locator count)

### RequestBatchSet

Retrieves macro block metadata and history length information for a specific macro block hash. This provides the foundation for subsequent history chunk downloads by telling the requester how much history exists and how it is organized into batches.

```rust
pub struct RequestBatchSet {
    /// The hash of the macro block.
    pub hash: Blake2bHash,
}

pub struct BatchSetInfo {
    pub election_macro_block: Option<MacroBlock>,
    pub batch_sets: Vec<BatchSet>,
}

pub struct BatchSet {
    /// Verifying macro block
    pub macro_block: MacroBlock,
    /// Total history length at the height of the specified macro block
    pub history_len: SizeProof<Blake2bHash, HistoricTransaction>,
}
```

Each `BatchSet` provides cumulative history length through `history_len`, enabling calculation of chunk ranges for subsequent `RequestHistoryChunk` calls.

**Error handling**:

- `TargetHashNotFound` (try different hash or peer)
- `MicroBlockGiven` (must use macro block hash)
- `CouldntProduceHistorySizeProof` (history size proof generation failed)

### RequestHistoryChunk

Downloads incremental ranges of historical data using coordinates provided by `RequestBatchSet`. The coordinates specify which portion of the history to retrieve, allowing nodes to download historical transaction data in manageable chunks in parallel from multiple peers to maximize throughput.

```rust
pub struct RequestHistoryChunk {
    pub epoch_number: u32,
    pub block_number: u32,
    pub chunk_index: u64,
}

/// This message contains a chunk of the history.
pub struct HistoryChunk {
    pub chunk: HistoryTreeChunk,
}
```

**Error handling**:

- `CouldntProduceProof` (chunk data unavailable or corrupted)

### RequestBlock

Direct block retrieval by hash with optional body inclusion. The `include_body` flag allows downloading headers-only for light verification or full blocks for complete validation. This is for targeted retrieval when the node knows exactly which block it needs.

```rust
pub struct RequestBlock {
    /// The hash of the block that is requested.
    pub hash: Blake2bHash,
    /// Whether to include the body.
    pub include_body: bool,
}
```

Uses `include_body: false` for quick verification, `include_body: true` for full validation or transaction processing. Body inclusion depends on node type specifications and sync requirements.

**Error handling**:

- `TargetHashNotFound` (block unknown to peer)
- `ResponseHashMismatch` (response does not match requested hash)

### RequestMissingBlocks

Fills gaps in the blockchain by requesting blocks between known points. Uses locators (newest first) to help peers find the best starting point, then retrieves blocks toward the target hash.

```rust
pub struct RequestMissingBlocks {
    /// Target block hash.
    pub target_hash: Blake2bHash,
    /// Whether to include block bodies.
    pub include_body: bool,
    /// List of known block hashes, ordered from newest to oldest.
    /// The responder uses the most recent matching locator to build the response.
    /// For `Forward` requests, incorrect ordering may lead to unnecessary blocks being returned.
    pub locators: Vec<Blake2bHash>,
    /// Search direction for the response:
    /// - `Forward`: from the first matching locator to the target, always on the main chain.
    /// - `Backward`: from the target backwards until a locator or macro block is found.
    /// `Backward` allows retrieving forks but is less efficient for large responses.
    pub direction: Direction,
}
```

Direction determines search strategy. Uses Forward for normal sync, Backward for fork resolution or when retrieving inferior chains.

- **Forward**: Searches from best locator to target on main chain only
- **Backward**: Searches from target backwards, can include fork blocks

**Error handling**:

- `TargetBlockNotOnMainChain` (target not on peer's main chain)
- `TargetHashNotFound` (target unknown to peer)
- `UnknownLocators` (try different peer)
- `TooManyLocators` (reduce locator count)
- `FailedToGetBlocks` (peer internal error)

### RequestHead

Queries a peer's current chain state to determine sync status and consensus alignment. Returns blockchain tip information including block number, hashes, and election state. Used to check for consensus, to re-check incompatible peers, and as the first step of pico macro sync.

```rust
pub struct RequestHead {}

pub struct ResponseHead {
    pub block_number: u32,
    pub block_hash: Blake2bHash,
    pub macro_hash: Blake2bHash,
    pub election_hash: Blake2bHash,
}
```

The node asks all its live sync peers for their head at once. It establishes consensus when it already knows the head block of at least two thirds of the peers that answer, is connected to enough peers (3 by default), and has complete state. Unknown head blocks are fetched and passed to live sync. Accepting 5 block announcements can replace the head check.

### RequestChunk

Downloads state trie chunks during live sync to reconstruct the current accounts state. Node specifies a starting key and limit to control chunk size. Used by state live sync to build the complete state tree one chunk at a time, rotating through peers.

```rust
pub struct RequestChunk {
    pub start_key: KeyNibbles,
    pub limit: u32,
}

/// The response for trie chunk requests.
/// In addition to the chunk, we also return the block hash and number.
pub struct Chunk {
    pub block_number: u32,
    pub block_hash: Blake2bHash,
    pub chunk: TrieChunk,
}

pub enum ResponseChunk {
    Chunk(Chunk),
    IncompleteState,
}
```

Node requests chunks sequentially using the end key of previous chunk as `start_key` for next request. Use reasonable limits to balance throughput with memory usage.

**Error handling**: `IncompleteState` built in the response `enum`

### RequestTransactionsProof

Requests cryptographic proofs for specific transactions within a block. Provides up to 255 transaction hashes and optionally a block number. With a block number, the proof is made against that block. Without one, the responder chooses the block and proves only the first hash. Only nodes with a history index can produce these proofs. Returns proofs that can be verified independently without requiring the full block data.

```rust
pub struct RequestTransactionsProof {
    pub hashes: Vec<Blake2bHash>,
    pub block_number: Option<u32>,
}

pub struct ResponseTransactionsProof {
    pub proof: HistoryTreeProof,
    pub block: Block,
}
```

**Error handling**:

- `NoTransactionsProvided` (empty hash list)
- `TooManyTransactionsProvided` (reduce hash list size)
- `RequestedTxnProofFromFuture` (block does not exist yet)
- `RequestedTxnProofFromFinalizedEpoch` (use election block instead)
- `RequestedTxnProofFromFinalizedBatch` (use checkpoint block instead)
- `BlockNotFound` (specified block unknown)
- `CouldntProveInclusion` (proof generation failed)
- `TransactionNotFound` (no block number was given, and the transaction is not in the peer's history index)

### RequestTransactionReceiptsByAddress

Returns the latest transactions for a given address where the address appears as sender, recipient, or in reward transactions. Supports pagination and result limiting. Transactions are returned in descending order (latest first).

```rust
pub struct RequestTransactionReceiptsByAddress {
    pub address: Address,
    pub max: Option<u16>,
    pub start_at: Option<Blake2bHash>,
}

pub struct ResponseTransactionReceiptsByAddress {
    /// Tuples of `(transaction_hash, block_number)`
    pub receipts: Vec<(Blake2bHash, u32)>,
}
```

Uses `max` to limit response size. Use `start_at` with a transaction hash to retrieve transactions that occurred before that hash. If the `start_at` hash is not found or does not belong to the address, returns an empty list. Results are ordered newest to oldest.

**Error handling**: No specific errors (always returns response, potentially empty)

### RequestTrieProof

Requests cryptographic proofs for specific account addresses in the accounts trie. Node provides key nibbles (account addresses) and receives a proof that can verify account states without requiring the full trie data.

```rust
pub struct RequestTrieProof {
    /// Addresses for which the accounts trie proof is requested for
    pub keys: Vec<KeyNibbles>, //-> Accounts
}

pub struct ResponseTrieProof {
    // The accounts proof
    pub proof: TrieProof,
    // The hash of the block that was used to create the proof
    pub block_hash: Blake2bHash,
}
```

Requests proofs for multiple addresses simultaneously to batch verification. Use reasonable key limits to avoid overwhelming peers with large proof generation tasks.

**Error handling**:

- `EmptyKeys` (no keys provided)
- `TooManyKeys` (reduce number of addresses requested)
- `DuplicateKeys` (the same key was given more than once)
- `IncompleteTrie` (peer does not have complete trie state)

### RequestBlocksProof

Requests proofs that specific election blocks are part of the chain. Node provides an election head and a list of up to 255 election block numbers, and receives the election blocks that link the election head back to each of them. Uses `election_head` as the trusted reference point for proof verification.

```rust
pub struct RequestBlocksProof {
    pub election_head: u32,
    pub blocks: Vec<u32>,
}

pub struct ResponseBlocksProof {
    pub proof: BlockInclusionProof,
}
```

**Strategy**: Every requested block must be an election block after genesis and not above `election_head`, which must not be above the peer's own election head. Batch multiple blocks for efficiency.

**Error handling**:

- `BadBlockNumber` (invalid block number provided)
- `TooManyBlocks` (reduce number of blocks requested)

### RequestSubscribeToAddress

Manages address subscriptions for real-time transaction notifications. Node can subscribe or unsubscribe from specific addresses to receive notifications when transactions involve those addresses.

```rust
pub enum AddressSubscriptionOperation {
    /// Subscribe to some interesting addresses, to start receiving notifications about those addresses.
    Subscribe,
    /// Unsubscribe from some specific addresses, to stop receiving notifications from those addresses
    Unsubscribe,
}

pub struct RequestSubscribeToAddress {
    /// The type of operation that is needed by the peer
    pub operation: AddressSubscriptionOperation,
    /// The addresses which are interesting to the peer
    pub addresses: Vec<Address>,
}
```

**Error handling**:

- `TooManyPeers` (node already serves 50 subscribed peers)
- `TooManyAddresses` (this peer would exceed 250 subscribed addresses)
- `InvalidOperation` (unsubscribe from a peer that has no subscription)

### RequestTrieDiff

Requests the state changes (diff) of a specific block. Node provides a block hash and receives the account changes made by that block.

```rust
pub struct RequestTrieDiff {
    pub block_hash: Blake2bHash,
}

pub enum ResponseTrieDiff {
    PartialDiff(TrieDiff),
    UnknownBlockHash,
    IncompleteState,
}
```

The state itself is downloaded in chunks with `RequestChunk`. Until that finishes, the node applies the diff of each new block to keep the downloaded part up to date.

**Error handling**: Built into response `enum` (`UnknownBlockHash`, `IncompleteState`)
