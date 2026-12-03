# Security Specification — Los Hermanos Firestore Rules (Single-Password Cryptographic Gate)

## Data Invariants
1. Public visitors can read `/restaurant/config`, `/categories/{categoryId}` (where `isPublic == true`), `/dishes/{dishId}` (where `isPublic == true`), `/reviews/{reviewId}` (where `isPublic == true`), and `/admin_security/status` (`configured: boolean` only, zero secrets).
2. `/admin_security/vault` and `/admin_security/gate` are **strictly non-readable** (`allow read: if false;`) by everyone so password digests can never be exfiltrated.
3. First-time password setup can execute **at most once**: `/admin_security/vault` and `/admin_security/status` can only be created atomically together when `!exists(/databases/$(database)/documents/admin_security/vault)`.
4. Every admin mutation on `/restaurant/config`, `/categories/{categoryId}`, `/dishes/{dishId}`, `/reviews/{reviewId}`, and password rotation on `/admin_security/vault` MUST include an atomic write to `/admin_security/gate` in the exact same batch (`getAfter(...gate).data.updatedAt == request.time`) whose `proofHash` equals the stored `passHash` in `/admin_security/vault`.
5. Every dish must reference an existing category (`existsAfter(/databases/$(database)/documents/categories/$(incoming().categoryId))`).
6. All strings enforce explicit `.size()` bounds, IDs enforce `^[a-zA-Z0-9_\-]+$`, hashes enforce `^[a-f0-9]{64}$`, and timestamps enforce `== request.time`.

## The Dirty Dozen Payloads (Must All Return PERMISSION_DENIED)
1. **Vault Read Exfiltration**: `get(/admin_security/vault)` -> DENIED (`allow read: if false`).
2. **Gate Read Exfiltration**: `get(/admin_security/gate)` -> DENIED (`allow read: if false`).
3. **Second Setup Takeover**: `create(/admin_security/vault)` after vault already exists -> DENIED (`!exists` fails).
4. **Wrong Password Login**: `set(/admin_security/gate, { proofHash: wrong64Hex, updatedAt: serverTimestamp() })` -> DENIED (`proofHash != vault.passHash`).
5. **Unauthenticated Dish Write (No Gate in Batch)**: `set(/dishes/dish-1, validDish)` without touching `gate` in the same batch -> DENIED (`getAfter(...gate).data.updatedAt == request.time` fails).
6. **Stale Gate Replay**: Writing `/dishes/dish-1` after a prior valid login without writing `gate` in the current batch -> DENIED (`gate.updatedAt != request.time`).
7. **Unauthorized Password Rotation**: Updating `/admin_security/vault` with wrong current `proofHash` in `gate` -> DENIED.
8. **Shadow Field Injection**: Creating/updating a dish with extra key `isAdmin: true` -> DENIED (`hasOnly` fails).
9. **Value Poisoning**: Setting `price: -50` or `name: ""` or `image` > 250KB -> DENIED (`isValidDish` fails).
10. **ID Poisoning**: Creating `/dishes/../../admin_security` or 500-char ID -> DENIED (`isValidId` fails).
11. **Orphan Dish Creation**: Creating a dish whose `categoryId` does not exist -> DENIED (`existsAfter` fails).
12. **Timestamp Spoofing**: Sending client-fabricated `updatedAt` instead of `serverTimestamp()` -> DENIED (`updatedAt == request.time` fails).
