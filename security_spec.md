# EyeCare Pro Security Specification

## 1. Data Invariants
1. A `UserEyeCareProfile` at `/users/{userId}` can only be read, created, or updated by the verified owner (`request.auth.uid == userId` and `email_verified == true`), with zero cross-user listing.
2. All `EyeCareActivityLog` documents at `/users/{userId}/logs/{logId}` must belong to an existing parent `/users/{userId}` document (`exists(...)` on single-doc operations), and `userId` must equal `request.auth.uid`.
3. Every string field is strictly bounded in `.size()`, every numeric field is bounded to valid domain ranges (Kelvin 1800–6500, dimness 0–75, break interval 5–120, break duration 10–120, fade 0–90), and timestamps (`createdAt`, `updatedAt`) must equal `request.time`.
4. List queries on `/users/{userId}/logs` never invoke `get()` or `exists()`, enforcing ownership directly against `resource.data.userId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Profile Read**: Read `/users/alice` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-User Profile Hijack**: Read or write `/users/alice` while signed in as `bob` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: Create `/users/alice` when `email_verified == false` -> `PERMISSION_DENIED`.
4. **Ghost Field / Shadow Update**: Create or update `/users/alice` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
5. **User Enumeration List**: List `/users` collection -> `PERMISSION_DENIED`.
6. **Spoofed UID in Payload**: Create `/users/alice` as `alice` with `uid: "bob"` -> `PERMISSION_DENIED`.
7. **Timestamp Spoofing**: Create `/users/alice` with client-supplied past `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
8. **Immutable Field Mutation**: Update `/users/alice` changing `createdAt` or `uid` -> `PERMISSION_DENIED`.
9. **Out-of-Range Value Poisoning**: Update `/users/alice` with `colorTempKelvin: 99999` or `dimnessPercent: 100` -> `PERMISSION_DENIED`.
10. **Oversized String / ID Poisoning**: Create `/users/alice/logs/<200-char-id>` or `notes` > 280 chars -> `PERMISSION_DENIED`.
11. **Orphaned Subcollection Write**: Create `/users/alice/logs/log1` before parent `/users/alice` exists -> `PERMISSION_DENIED`.
12. **Array Unbounded Flood**: Update `/users/alice` with `activeDays` containing 12 items -> `PERMISSION_DENIED`.
