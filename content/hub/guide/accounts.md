---
icon: i-tabler:user
title: Account Management
description: Onboard users, manage accounts, and handle addresses
navigation:
  title: Accounts
  order: 4
---

# Account Management

The Hub API provides comprehensive account management methods to onboard new users, handle authentication, and manage addresses. Most of these methods are **restricted to privileged origins** (the Hub's privileged origins) for security.

::callout{icon="i-tabler-alert-triangle" color="warning"}
**Restricted Methods**

Account management methods like `onboard()`, `signup()`, `login()`, etc. are only accessible from the Hub's **privileged origins** in the production Hub (`wallet.nimiq.com`, `hub.nimiq.com`, `www.nimiq.com` and `nimiq.com`). Third-party apps should use:
- `signMessage()` for authentication
- `chooseAddress()` to get user addresses
- `checkout()` / `signTransaction()` for payments

If you are building a custom Hub instance, you can configure privileged origins in your Hub configuration.
::

## onboard()

Guide new users through account creation with a friendly onboarding flow. This is the recommended method for user signup.

### Basic Usage

::code-group

```ts [onboard-user.ts]
const accounts = await hubApi.onboard({
  appName: 'My App',
})

console.log('Created accounts:', accounts)
```

::

### Request Options

```ts
interface OnboardRequest {
  appName: string
  disableBack?: boolean // Disable back button during onboarding
}
```

### Response

```ts
interface Account {
  accountId: string // Unique account ID
  label: string // Account name/label
  type: AccountType // Account type (BIP39, Ledger, etc.)
  addresses: Address[] // Associated addresses
}

interface Address {
  address: string // Human-readable address (NQ...)
  label: string // Address label
}
```

### Example: First-Time User Flow

::code-group

```ts [welcome-new-user.ts]
async function welcomeNewUser() {
  try {
    const accounts = await hubApi.onboard({
      appName: 'Welcome to My App',
      disableBack: true,
    })

    // User created one or more accounts
    const defaultAccount = accounts[0]
    const defaultAddress = defaultAccount.addresses[0]

    // Store user information
    await saveUserProfile({
      accountId: defaultAccount.accountId,
      address: defaultAddress.address,
      label: defaultAccount.label,
    })

    showWelcomeMessage(`Welcome, ${defaultAccount.label}!`)
    navigateTo('/dashboard')
  }
  catch (error) {
    // Closing the popup rejects with a string, other failures with an Error
    const reason = typeof error === 'string' ? error : (error as Error).message
    if (reason === 'CANCELED' || reason === 'Connection was closed') {
      showMessage('Onboarding cancelled')
    }
    else {
      showError('Onboarding failed')
    }
  }
}
```

::

## signup()

Create a new account. Similar to `onboard()` but with less guidance.

### Basic Usage

::code-group

```ts [signup-user.ts]
const accounts = await hubApi.signup({
  appName: 'My App',
})
```

::

### Request Options

```ts
interface BasicRequest {
  appName: string
}
```

### Response

Returns an array of `Account` objects (same as `onboard()`).

### Example

::code-group

```ts [create-new-account.ts]
async function createNewAccount() {
  const accounts = await hubApi.signup({
    appName: 'Account Manager',
  })

  const newAccount = accounts[0]
  console.log('New account created:', newAccount.label)
  console.log('Address:', newAccount.addresses[0].address)
}
```

::

## login()

Let users import an existing account into the Hub. To let users pick from accounts the Hub already has, use `chooseAddress()`.

### Basic Usage

::code-group

```ts [login-user.ts]
const accounts = await hubApi.login({
  appName: 'My App',
})

const importedAccount = accounts[0]
console.log('Imported account:', importedAccount.label)
```

::

### Request Options

```ts
interface BasicRequest {
  appName: string
}
```

### Response

Returns an array of the imported `Account` objects.

### Example: Login Flow

::code-group

```ts [handle-login.ts]
async function handleLogin() {
  try {
    const accounts = await hubApi.login({
      appName: 'My App',
    })

    if (accounts.length === 0) {
      showError('No account imported')
      return
    }

    const account = accounts[0]
    const address = account.addresses[0].address

    // Authenticate with your backend
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accountId: account.accountId,
        address,
      }),
    })

    const { token } = await response.json()
    localStorage.setItem('authToken', token)

    showSuccess(`Welcome back, ${account.label}!`)
    navigateTo('/dashboard')
  }
  catch (error) {
    showError('Login failed')
  }
}
```

::

## logout()

Remove an account from the Hub. The Hub asks the Keyguard to remove the key and deletes the account from its store.

### Basic Usage

::code-group

```ts [logout-user.ts]
const result = await hubApi.logout({
  appName: 'My App',
  accountId: 'account-id',
})

console.log('Account removed from the Hub')
```

::

### Request Options

```ts
interface SimpleRequest {
  appName: string
  accountId: string // ID of the account
}
```

### Response

```ts
interface SimpleResult {
  success: true
}
```

### Example

::code-group

```ts [handle-logout.ts]
async function removeAccount(accountId: string) {
  try {
    await hubApi.logout({
      appName: 'My App',
      accountId,
    })

    // Clear what your app stored for this account
    localStorage.removeItem('authToken')
    localStorage.removeItem('userAddress')

    showMessage('Account removed from the Hub')
    navigateTo('/login')
  }
  catch (error) {
    showError('Removing the account failed')
  }
}
```

::

## export()

Allow users to export their account (backup words, keyfile, etc.).

### Basic Usage

::code-group

```ts [export-account.ts]
const result = await hubApi.export({
  appName: 'My App',
  accountId: 'account-id',
})

console.log('Export complete')
```

::

### Request Options

```ts
interface ExportRequest {
  appName: string
  accountId: string // ID of account to export
}
```

### Response

```ts
interface ExportResult {
  fileExported: boolean
  wordsExported: boolean
  backupCodesExported: boolean
}
```

::callout{icon="i-tabler-info-circle" color="info"}
**Security Note**

The export operation is handled entirely within the secure Keyguard. Your application never receives the private keys or recovery words; users download them directly.
::

### Example

::code-group

```ts [export-account-backup.ts]
async function exportAccountBackup(accountId: string) {
  try {
    await hubApi.export({
      appName: 'Account Manager',
      accountId,
    })

    showSuccess('Account exported successfully. Store your backup safely!')
  }
  catch (error) {
    // Closing the popup rejects with a string, other failures with an Error
    const reason = typeof error === 'string' ? error : (error as Error).message
    if (reason === 'CANCELED' || reason === 'Connection was closed') {
      showMessage('Export cancelled')
    }
    else {
      showError('Export failed')
    }
  }
}
```

::

## rename()

Open the Hub's form where the user can change the account label and its address labels.

### Basic Usage

::code-group

```ts [rename-account.ts]
const account = await hubApi.rename({
  appName: 'My App',
  accountId: 'account-id',
  address: 'NQ07 0000 0000 0000 0000 0000 0000 0000 0000', // Optional
})

console.log('Renamed to:', account.label)
```

::

### Request Options

```ts
interface RenameRequest {
  appName: string
  accountId: string // Account to rename
  address?: string // Focuses this address's label in the form
}
```

### Response

Returns the updated `Account` object.

### Example

::code-group

```ts [rename-account-or-address.ts]
async function renameAccount(accountId: string) {
  try {
    const account = await hubApi.rename({
      appName: 'Account Settings',
      accountId,
    })

    showSuccess(`Renamed to "${account.label}"`)
    updateAccountDisplay(account)
  }
  catch (error) {
    // Closing the popup rejects with a string, other failures with an Error
    const reason = typeof error === 'string' ? error : (error as Error).message
    if (reason === 'CANCELED' || reason === 'Connection was closed') {
      showMessage('Rename cancelled')
    }
  }
}

async function renameAddress(accountId: string, address: string) {
  try {
    const account = await hubApi.rename({
      appName: 'Account Settings',
      accountId,
      address,
    })

    // The user may have changed any label; show this address's label
    const renamedAddr = account.addresses.find(a => a.address === address)
    showSuccess(`Address label is now "${renamedAddr?.label}"`)
  }
  catch (error) {
    showError('Rename failed')
  }
}
```

::

## addAddress()

Add a new address to an existing account. Not supported for legacy single-address accounts.

### Basic Usage

::code-group

```ts [add-address.ts]
const newAddress = await hubApi.addAddress({
  appName: 'My App',
  accountId: 'account-id',
})

console.log('New address:', newAddress.address)
console.log('Label:', newAddress.label)
```

::

### Request Options

```ts
interface SimpleRequest {
  appName: string
  accountId: string // ID of the account
}
```

### Response

```ts
interface Address {
  address: string // Human-readable address
  label: string // Address label
}
```

### Example

::code-group

```ts [add-new-address.ts]
async function addNewAddress(accountId: string) {
  try {
    const address = await hubApi.addAddress({
      appName: 'Address Manager',
      accountId,
    })

    showSuccess(`New address created: ${address.label}`)
    displayNewAddress(address)
  }
  catch (error) {
    showError('Failed to add address')
  }
}
```

::

## changePassword()

Let users change their Keyguard password.

### Basic Usage

::code-group

```ts [change-password.ts]
const result = await hubApi.changePassword({
  appName: 'Security Settings',
  accountId: 'account-id',
})

console.log('Password changed successfully')
```

::

### Request Options

```ts
interface SimpleRequest {
  appName: string
  accountId: string // ID of the account
}
```

### Response

```ts
interface SimpleResult {
  success: true
}
```

### Example

::code-group

```ts [update-password.ts]
async function updatePassword(accountId: string) {
  try {
    await hubApi.changePassword({
      appName: 'Account Security',
      accountId,
    })

    showSuccess('Password changed successfully')
  }
  catch (error) {
    // Closing the popup rejects with a string, other failures with an Error
    const reason = typeof error === 'string' ? error : (error as Error).message
    if (reason === 'CANCELED' || reason === 'Connection was closed') {
      showMessage('Password change cancelled')
    }
    else {
      showError('Password change failed')
    }
  }
}
```

::

## IFrame-Only Methods

The following methods are only available via IFrame behavior from privileged origins:

### list()

Get a list of all user accounts.

::code-group

```ts [list-accounts.ts]
const accounts = await hubApi.list()

console.log('User has', accounts.length, 'accounts')
accounts.forEach((account) => {
  console.log(`${account.label}:`, account.addresses.length, 'addresses')
})
```

::

**Only available from privileged origins via IFrame.**

### cashlinks()

Get the cashlinks stored in this browser's Hub. Always returns an empty list on iOS and Safari.

::code-group

```ts [list-cashlinks.ts]
const cashlinks = await hubApi.cashlinks()

console.log('User has', cashlinks.length, 'cashlinks')
```

::

**Only available from privileged origins via IFrame.**

## Account Types

Accounts can be of different types:

```ts
enum AccountType {
  LEGACY = 1, // Legacy accounts
  BIP39 = 2, // Standard accounts (24-word recovery)
  LEDGER = 3, // Ledger hardware wallet
}
```

Check account type to provide appropriate features:

::code-group

```ts [check-account-type.ts]
const account = accounts[0]

if (account.type === HubApi.AccountType.LEDGER) {
  console.log('Ledger wallet detected')
  showMessage('Please confirm on your Ledger device')
}
```

::

## Account Lifecycle

A typical account lifecycle in your app:

```[lh-1]
                      ┌─────────────────┐
                      │ Account Created │◄──── onboard ──── New User
                      └────────┬────────┘
                               │◄──── login ──── Returning User
                               │
                               ▼
                        ┌─────────────┐
                        │   Use App   │
                        └──────┬──────┘
                               │
            ┌──────────────────┼──────────────────┬──────────────┐
            │                  │                  │              │
            ▼                  ▼                  ▼              ▼
    ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌────────────┐
    │     More     │  │    Update    │  │    Backup    │  │   Remove   │
    │  Addresses   │  │    Labels    │  │   Account    │  │  Account   │
    └──────────────┘  └──────────────┘  └──────────────┘  └────────────┘
     (addAddress)        (rename)          (export)          (logout)
```

## Best Practices

### 1. Graceful Onboarding

`onboard()` lets the user create an account, import one or connect a Ledger, so one call covers new and returning users. Call it when the user chooses to connect, not on page load:

::code-group

```ts [get-or-create-account.ts]
connectButton.addEventListener('click', async () => {
  const accounts = await hubApi.onboard({
    appName: 'My App',
  })
  useAccount(accounts[0])
})
```

::

### 2. Store Account References, Not Keys

Never try to store private keys. Store account IDs and addresses:

::code-group

```ts [store-account-references.ts]
// ✅ Good: Store references
const userSession = {
  accountId: account.accountId,
  address: account.addresses[0].address,
  label: account.label,
}
localStorage.setItem('session', JSON.stringify(userSession))

// ❌ Bad: Never try to access private keys
// Private keys never leave the Keyguard!
```

::

### 3. Handle Multiple Addresses

Users may have multiple addresses per account:

::code-group

```ts [display-account-addresses.ts]
function displayAccountAddresses(account: Account) {
  return account.addresses.map(addr => ({
    address: addr.address,
    label: addr.label || 'Unnamed Address',
  }))
}
```

::

### 4. Provide Export Reminders

Remind users to backup their accounts:

::code-group

```ts [export-reminder.ts]
// On first login after account creation
if (isNewAccount && !hasExportedBefore) {
  showNotification(
    'Backup Your Account',
    'Export your recovery words to keep your account safe',
    () => hubApi.export({ appName: 'My App', accountId: account.accountId })
  )
}
```

::

## Alternative: signMessage() for Authentication

For third-party apps, use `signMessage()` instead of `login()`. Without a `signer`, the Hub lets the user pick the address and returns it as `signer`.

::code-group

```ts [authenticate-user.ts]
// Call this directly in the click handler
async function authenticateUser() {
  const challenge = getAuthChallenge() // From your server; not awaited, so the popup opens right away
  const { signer, signerPublicKey, signature } = await hubApi.signMessage(
    challenge.then(c => ({ appName: 'My App', message: `Sign in to My App\nChallenge: ${c}` })),
  )
  // The user picks the address in the Hub; verify the signature on your server
  return verifyAndLogin(signer, signerPublicKey, signature, await challenge)
}
```

::

## Next Steps

- Explore [Advanced Features](/hub/guide/advanced) (Cashlinks, Swaps, Multi-chain)
- See [Starter Template](https://github.com/onmax/nimiq-starter/tree/main/starters/hub-api-ts)
- Check the complete [API Reference](/hub/api-reference)
