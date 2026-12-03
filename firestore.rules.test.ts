/**
 * Security Rules Verification Spec — Los Hermanos (Single-Password Cryptographic Gate)
 *
 * All 12 Dirty Dozen payloads in security_spec.md MUST be rejected with PERMISSION_DENIED:
 *  1. get(/admin_security/vault) -> DENIED (allow read: if false)
 *  2. get(/admin_security/gate) -> DENIED (allow read: if false)
 *  3. create(/admin_security/vault) when vault already exists -> DENIED (!exists fails)
 *  4. set(/admin_security/gate, { proofHash: wrongHash, updatedAt: serverTimestamp() }) -> DENIED
 *  5. set(/dishes/dish-1, validDish) without atomic gate write -> DENIED
 *  6. set(/dishes/dish-1, validDish) with stale gate (updatedAt != request.time) -> DENIED
 *  7. update(/admin_security/vault) with wrong current proofHash in gate -> DENIED
 *  8. create/update dish with shadow field (e.g. isAdmin: true) -> DENIED (hasOnly fails)
 *  9. create/update dish with negative price or oversized image -> DENIED (isValidDish fails)
 * 10. create dish with invalid ID characters or >128 chars -> DENIED (isValidId fails)
 * 11. create dish referencing non-existent categoryId -> DENIED (existsAfter fails)
 * 12. create/update with client timestamp instead of serverTimestamp() -> DENIED (== request.time fails)
 */
export const DIRTY_DOZEN_SECURITY_CASES = [
  'vault_read_exfiltration',
  'gate_read_exfiltration',
  'second_setup_takeover',
  'wrong_password_login',
  'unauthenticated_dish_write',
  'stale_gate_replay',
  'unauthorized_password_rotation',
  'shadow_field_injection',
  'value_poisoning',
  'id_poisoning',
  'orphan_dish_creation',
  'timestamp_spoofing',
] as const;
