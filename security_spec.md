# Security Specification — Class 12 PCM Quiz Arena

## 1. Data Invariants
1. Every `quiz_users/{userId}` document belongs strictly to `request.auth.uid == userId` with `email_verified == true`.
2. Every `quiz_users/{userId}/sessions/{sessionId}` record requires an existing parent `quiz_users/{userId}` profile and `userId == request.auth.uid`.
3. `totalCorrect <= totalAnswered` and `correctCount <= totalQuestions` are enforced on every write.
4. `createdAt` and `uid` are immutable after document creation; `createdAt`/`updatedAt` must equal `request.time`.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read/write on `/quiz_users/u1`.
2. Unverified email token (`email_verified: false`) writing `/quiz_users/u1`.
3. Cross-user write (`auth.uid = 'u2'` creating `/quiz_users/u1`).
4. Cross-user read (`auth.uid = 'u2'` reading `/quiz_users/u1`).
5. Shadow field injection (`isAdmin: true`) on `/quiz_users/u1`.
6. Client-spoofed timestamp (`createdAt != request.time`).
7. Oversized `displayName` (> 80 chars) or negative `bestScore`.
8. Invalid `totalCorrect > totalAnswered` invariant violation.
9. Orphaned session create when parent `/quiz_users/u1` does not exist.
10. Session update attempt (`allow update: if false` on immutable session history).
11. Unfiltered `list` query on `/quiz_users` (`allow list: if false`).
12. Session ID poisoning (> 128 chars or path-traversal characters).
