[@nimiq/core](../globals.md) / ArrayBufferUint8Array

# Type Alias: ArrayBufferUint8Array

> **ArrayBufferUint8Array** = `ReturnType`\<`Uint8Array`\[`"slice"`\]\>

Defined in: @nimiq/core/lib/index.d.ts:15

A `Uint8Array` that is backed by a plain (non-shared) `ArrayBuffer`.

Since TypeScript 5.7, `Uint8Array` is generic over its backing buffer, and the bare `Uint8Array` type means
`Uint8Array<ArrayBufferLike>` (which also includes `SharedArrayBuffer`). APIs like WebCrypto's `BufferSource`
only accept `Uint8Array<ArrayBuffer>`.

This alias resolves to `Uint8Array<ArrayBuffer>` on TypeScript >= 5.7 and to the plain, non-generic
`Uint8Array` on older TypeScript versions, so it can be used in published type declarations that need to
work with both. (`Uint8Array.prototype.slice` always returns an array backed by a new `ArrayBuffer`, and
its return type is declared accordingly in all TypeScript versions.)
