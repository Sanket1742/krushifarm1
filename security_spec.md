# Security Specification — KrishiDrishti Precision Agriculture

## 1. Data Invariants
1. **Identity Integrity & Email Verification**: All user-owned writes require `request.auth != null && request.auth.token.email_verified == true`.
2. **PII Isolation**: User profile documents (`/users/{userId}`) contain PII (`email`, `displayName`, `district`, `taluka`) and are readable (`get`) strictly by the owner (`userId == request.auth.uid`) or a verified Admin. Collection listing (`list`) on `/users` is strictly restricted to verified Admins.
3. **Self-Assigned Role Prevention**: During `/users/{userId}` creation, a non-admin user can only create a profile with `role == 'farmer'`. Role escalation to `'admin'` via self-update is strictly blocked via `affectedKeys().hasOnly(...)` allowlists.
4. **Prediction Ownership & Immutability**: Every `/predictions/{predictionId}` record must bind `userId == request.auth.uid` on creation, verify `exists(/databases/$(database)/documents/users/$(request.auth.uid))`, set `createdAt == request.time`, and keep `userId` and `createdAt` immutable on updates. Once `status == 'archived'`, only an admin can modify it.
5. **Path & Size Hardening**: Every document ID variable passes `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, `<= 128` chars), and every string and list field enforces explicit `.size()` bounds.

## 2. "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read/Write**: Read `/predictions` or write `/users/u1` with `auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create `/users/u1` -> `PERMISSION_DENIED`.
3. **Admin Email Spoof**: Authenticated user with `email: 'hackersp1742@gmail.com'` and `email_verified: false` attempts to list `/users` -> `PERMISSION_DENIED`.
4. **Self-Role Escalation (Create)**: Non-admin user creates `/users/u1` with `role: 'admin'` -> `PERMISSION_DENIED`.
5. **Self-Role Escalation (Update)**: Existing farmer updates `/users/u1` changing `role` to `'admin'` -> `PERMISSION_DENIED`.
6. **Shadow Key Injection**: User creates `/predictions/p1` with an extra `isVerified: true` field -> `PERMISSION_DENIED`.
7. **Cross-User PII Read**: Farmer A attempts `get(/users/farmerB)` -> `PERMISSION_DENIED`.
8. **Blanket Query Scraping**: Farmer A attempts `list(/predictions)` without scoping `userId == request.auth.uid` -> `PERMISSION_DENIED`.
9. **Identity Spoofing in Prediction**: Farmer A creates `/predictions/p1` with `userId: 'farmerB'` -> `PERMISSION_DENIED`.
10. **Client Timestamp Forgery**: Farmer A creates `/predictions/p1` with backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
11. **Oversized Path / Field Poisoning**: User attempts write at `/predictions/{200-char-id}` or `summary` > 1500 chars -> `PERMISSION_DENIED`.
12. **Terminal State Mutation**: Farmer A attempts to update `/predictions/p1` after `status` is `'archived'` -> `PERMISSION_DENIED`.
