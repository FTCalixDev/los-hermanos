# Security Specification — Los Hermanos Firestore Rules

## 1. Data Invariants
1. Public visitors can read the restaurant singleton config (`/restaurant/config`) and list/get public documents (`isPublic == true`) in `/categories`, `/dishes`, and `/reviews`, with zero access to `/admins` or any unlisted path.
2. Only verified admins (bootstrapped runtime owner `calixdev.uy@gmail.com` with `email_verified == true`, or a verified user present in `/admins/{uid}`) may create, update, or delete any document.
3. Every write must pass strict key allowlists (`hasAll` + `hasOnly`), exact field types, string `.size()` caps, numeric range bounds, regex ID validation (`^[a-zA-Z0-9_\-]+$`), and server timestamp verification (`updatedAt == request.time`).
4. Every dish created must reference an existing category (`exists(/databases/$(database)/documents/categories/$(incoming().categoryId))`).
5. No user may self-register into `/admins/{uid}` or escalate privileges.

## 2. The "Dirty Dozen" Attack Payloads (Must All Return PERMISSION_DENIED)
1. Unauthenticated write to `/dishes/dish-hack` with valid fields.
2. Authenticated non-admin user updating `/restaurant/config` to hijack the WhatsApp number.
3. Spoofed admin email (`email: 'calixdev.uy@gmail.com'`, `email_verified: false`) writing to `/dishes/dish-1`.
4. Shadow field injection on `/dishes/dish-1` adding `{ isVerified: true }`.
5. Oversized string DoW attack on `/dishes/dish-1` (`name` > 120 chars or `image` > 250000 chars).
6. Poisoned document ID (`../../admins/evil` or 200-char ID) on `/dishes/{dishId}`.
7. Negative price (`price: -500`) or invalid type (`price: "gratis"`) on `/dishes/dish-1`.
8. Forged client timestamp (`updatedAt: 2020-01-01T00:00:00Z` instead of `request.time`) on `/categories/cat-1`.
9. Orphaned dish creation referencing non-existent `categoryId: "cat-ghost"`.
10. Unauthenticated or non-admin read/list on `/admins/{uid}` (PII/RBAC leak).
11. Self-privilege escalation: regular signed-in user attempting `create` on `/admins/{theirUid}` with `{ role: "admin" }`.
12. Unscoped list query on `/dishes` attempting to read non-public records (`isPublic != true`).
