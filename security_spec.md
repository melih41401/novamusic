# NOVA MUSIC — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity Integrity:** A user may only create or modify their own `leaderboard/{uid}`, `users/{uid}/private/profile`, and `users/{uid}/listenEvents/{eventId}` documents, and must have `request.auth.token.email_verified == true`.
2. **PII Isolation:** `leaderboard/{uid}` stores zero PII (`email`, `phone`, `address` are strictly forbidden by `hasOnly`). Private user info lives exclusively in `users/{uid}/private/profile` with owner-only reads.
3. **Anti-Tampering Leaderboard Counter:** `leaderboard/{uid}` must be created with `totalPlays == 0` and can only increment by `+1` per `RecordListen` action (`incoming().totalPlays == existing().totalPlays + 1`), preventing fabricated scores.
4. **Atomic Sync (Master Gate + getAfter):** Creating a `listenEvents/{eventId}` document requires an existing parent `leaderboard/{uid}` document and enforces `getAfter(/databases/$(database)/documents/leaderboard/$(uid)).data.totalPlays == get(/databases/$(database)/documents/leaderboard/$(uid)).data.totalPlays + 1`.
5. **Temporal Integrity & Immutability:** `createdAt` and `uid` are immutable after creation; `createdAt`, `updatedAt`, and `playedAt` must strictly equal `request.time`.

## 2. The "Dirty Dozen" Malicious Payloads (All Must Return PERMISSION_DENIED)
1. **Identity Spoofing on Leaderboard Create:** User A attempts to create `/leaderboard/userB` with `uid: "userB"`.
2. **Unverified Email Write:** Authenticated user with `email_verified: false` tries to create `/leaderboard/userA`.
3. **Score Fabrication on Create:** User A creates `/leaderboard/userA` with `totalPlays: 99999`.
4. **Score Jumping on Update:** User A updates `/leaderboard/userA` setting `totalPlays` from `5` to `500`.
5. **Shadow Field Injection (PII/Admin):** User A adds `role: "admin"` or `email: "leak@example.com"` to `/leaderboard/userA`.
6. **Value Poisoning:** User A updates `displayName` to a 500-character string or integer.
7. **Timestamp Forgery:** User A submits a client-forged `updatedAt` different from `request.time`.
8. **Immutable Field Mutation:** User A tries to change `createdAt` or `uid` on update.
9. **Cross-User PII Read:** User B attempts `get` on `/users/userA/private/profile`.
10. **Cross-User History Read:** User B attempts `list` on `/users/userA/listenEvents`.
11. **Orphaned Listen Event (No Atomic Increment):** User A creates `/users/userA/listenEvents/evt1` without incrementing `/leaderboard/userA.totalPlays` in the same batch.
12. **Path Variable ID Poisoning:** User A attempts to write `/users/userA/listenEvents/` with a 300-char or invalid-character event ID.
