[@nimiq/core](../globals.md) / CryptoUtils

# Class: CryptoUtils

Defined in: @nimiq/core/types/wasm/web.d.ts:1242

## Methods

### \[dispose\]()

> **\[dispose\]**(): `void`

Defined in: @nimiq/core/types/wasm/web.d.ts:1245

#### Returns

`void`

***

### free()

> **free**(): `void`

Defined in: @nimiq/core/types/wasm/web.d.ts:1244

#### Returns

`void`

***

### computeHmacSha512()

> `static` **computeHmacSha512**(`key`, `data`): `Uint8Array`\<`ArrayBuffer`\>

Defined in: @nimiq/core/types/wasm/web.d.ts:1251

Computes a 64-byte [HMAC]-SHA512 hash from the input key and data.

[HMAC]: https://en.wikipedia.org/wiki/HMAC

#### Parameters

##### key

`Uint8Array`

##### data

`Uint8Array`

#### Returns

`Uint8Array`\<`ArrayBuffer`\>

***

### computePBKDF2sha512()

> `static` **computePBKDF2sha512**(`password`, `salt`, `iterations`, `derived_key_length`): `Uint8Array`\<`ArrayBuffer`\>

Defined in: @nimiq/core/types/wasm/web.d.ts:1257

Computes a [PBKDF2]-over-SHA512 key from the password with the given parameters.

[PBKDF2]: https://en.wikipedia.org/wiki/PBKDF2

#### Parameters

##### password

`Uint8Array`

##### salt

`Uint8Array`

##### iterations

`number`

##### derived\_key\_length

`number`

#### Returns

`Uint8Array`\<`ArrayBuffer`\>

***

### getRandomValues()

> `static` **getRandomValues**(`length`): `Uint8Array`\<`ArrayBuffer`\>

Defined in: @nimiq/core/types/wasm/web.d.ts:1261

Generates a secure random byte array of the given length.

#### Parameters

##### length

`number`

#### Returns

`Uint8Array`\<`ArrayBuffer`\>

***

### otpKdf()

> `static` **otpKdf**(`message`, `key`, `salt`, `iterations`): `Promise`\<`Uint8Array`\<`ArrayBuffer`\>\>

Defined in: @nimiq/core/types/wasm/web.d.ts:1269

Encrypts a message with an [OTP] [KDF] and the given parameters.
The KDF uses Argon2d for hashing.

[OTP]: https://en.wikipedia.org/wiki/One-time_pad
[KDF]: https://en.wikipedia.org/wiki/Key_derivation_function

#### Parameters

##### message

`Uint8Array`

##### key

`Uint8Array`

##### salt

`Uint8Array`

##### iterations

`number`

#### Returns

`Promise`\<`Uint8Array`\<`ArrayBuffer`\>\>
