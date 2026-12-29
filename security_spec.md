# Security Specification — Markaza Qur'aanaa Public Portal

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every Firestore path is denied unless explicitly matched.
2. **PII Isolation (Split Collection)**:
   - `/admissions/{applicationId}` stores sensitive student/guardian fields (`fullName`, `dateOfBirth`, `phone`, `address`, `parentName`, `parentPhone`, `photoFileName`, `documentFileName`). Public clients can ONLY `create` with `status == 'pending'`, `privacyConsent == true`, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`). Reading, listing, updating, and deleting require `isAdmin()`.
   - `/admission_status/{lookupKey}` stores zero PII and is keyed by a 64-character lowercase hex SHA-256 hash of `applicationNumber + ":" + normalizedParentPhone`. Public `list` is forbidden; only exact single-document `get` is permitted.
   - Creation of an admission and its status projection MUST happen atomically in the same batch (`existsAfter()` check on both sides).
3. **Draft Isolation on News**: `/news/{articleId}` restricts public `get` and `list` strictly to `resource.data.status == 'published'`.
4. **RBAC Admin Protection**: `isAdmin()` requires `request.auth != null` and either `request.auth.token.email_verified == true && request.auth.token.email == 'habiibiimohamed@gmail.com'` OR an existing `/admins/{request.auth.uid}` document.
5. **Private Learner Progress**: `/users/{userId}/progress/{lessonId}` is scoped strictly to `request.auth.uid == userId && request.auth.token.email_verified == true` (or `isAdmin()`).
6. **Public Contact Inbox**: `/contact_messages/{messageId}` allows public `create` ONLY with `status == 'new'` and server timestamps. Read, list, update, and delete require `isAdmin()`.
7. **ID & Size Hardening**: Every single-document `get`/`create`/`update`/`delete` enforces `isValidId()`, and every string field enforces explicit `.size()` boundaries matching `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Shadow Field Injection on Admission**: Creating `/admissions/MQ-2026-ABC123` with extra field `isAdmin: true` -> DENIED (`hasOnly`).
2. **Status Shortcutting on Admission**: Creating `/admissions/MQ-2026-ABC123` with `status: 'approved'` -> DENIED (`status == 'pending'`).
3. **Orphan Admission Creation**: Creating `/admissions/MQ-2026-ABC123` without its matching `/admission_status/{lookupKey}` in the same batch -> DENIED (`existsAfter`).
4. **Public Read/List of Admissions PII**: Unauthenticated or non-admin `get`/`list` on `/admissions` -> DENIED (`isAdmin()`).
5. **Enumeration of Admission Status**: Public `list` on `/admission_status` -> DENIED (`isAdmin()`).
6. **Unverified Admin Email Spoof**: Signed-in user with `email: 'habiibiimohamed@gmail.com'` and `email_verified: false` attempting to update `/settings/site` -> DENIED (`email_verified == true`).
7. **Draft News Leak**: Public `get` or `list` returning `/news/draft-1` where `status == 'draft'` -> DENIED (`resource.data.status == 'published'`).
8. **Invalid URL Scheme (XSS)**: Admin writing `downloadUrl: 'javascript:alert(1)'` to `/library/lib-1` -> DENIED (`isSafeUrl`).
9. **Oversized Document ID Poisoning**: Creating `/contact_messages/` with a 500-char ID -> DENIED (`isValidId`).
10. **Forged Timestamp**: Creating `/contact_messages/msg-1` with client-supplied past timestamp -> DENIED (`createdAt == request.time`).
11. **Cross-User Progress Tampering**: Learner A writing `/users/learnerB/progress/tj-1` -> DENIED (`request.auth.uid == userId`).
12. **Self-Assigned Admin Role**: Non-admin creating `/admins/{uid}` with `role: 'admin'` -> DENIED (`isAdmin()`).
