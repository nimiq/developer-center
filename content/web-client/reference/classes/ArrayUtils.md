[@nimiq/core](../globals.md) / ArrayUtils

# Class: ArrayUtils

Defined in: @nimiq/core/lib/index.d.ts:16

## Constructors

### Constructor

> **new ArrayUtils**(): `ArrayUtils`

#### Returns

`ArrayUtils`

## Methods

### subarray()

#### Call Signature

> `static` **subarray**(`uintarr`, `begin?`, `end?`): `Uint8Array`

Defined in: @nimiq/core/lib/index.d.ts:22

Returns a view of `uintarr` from `begin` (inclusive) to `end` (exclusive), sharing the same underlying
buffer. Behaves like `Uint8Array.prototype.subarray` (including negative indices counting from the end),
except that it always returns a plain `Uint8Array`, also for subclasses of `Uint8Array`.

##### Parameters

###### uintarr

`Uint8Array`

###### begin?

`number`

###### end?

`number`

##### Returns

`Uint8Array`

#### Call Signature

> `static` **subarray**(`uintarr`, `begin?`, `end?`): `Uint8Array`

Defined in: @nimiq/core/lib/index.d.ts:23

Returns a view of `uintarr` from `begin` (inclusive) to `end` (exclusive), sharing the same underlying
buffer. Behaves like `Uint8Array.prototype.subarray` (including negative indices counting from the end),
except that it always returns a plain `Uint8Array`, also for subclasses of `Uint8Array`.

##### Parameters

###### uintarr

`Uint8Array`

###### begin?

`number`

###### end?

`number`

##### Returns

`Uint8Array`
