# Security Specification — Markaza Qur'aanaa Portal & RBAC

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every Firestore path is denied unless explicitly matched.
2. **Tiered RBAC & Granular Permissions**:
   - `isBootstrappedSuperAdmin()` requires `request.auth != null && request.auth.token.email_verified == true && request.auth.token.email.lower() == 'habiibiimohamed@gmail.com'`.
   - `isSuperAdmin()` grants unrestricted access to the bootstrapped super admin OR any verified user with an active `/admins/{uid}` document where `role in ['super_admin', 'admin']`.
   - `hasPermission(perm)` checks `isSuperAdmin()` OR an active `/admins/{uid}` document containing `perm` in its validated `permissions` list.
   - `status == 'suspended'` on `/admins/{uid}` **immediately revokes** all staff and admin privileges synchronously.
   - **`edit_basic_data` Scope**: Allows editing basic institutional metadata (`settings/site` non-security copy/contacts, `programs`, `teachers`, `achievements`, `gallery`, `faqs`) and basic non-privilege user profile fields (`displayName`, `phone`, `age`, `courseInterest`, `updatedAt`) — strictly forbidden from changing `role`, `permissions`, `status`, `uid`, `email`, or deleting records.
3. **Self-Registration Guard**: Users creating `/user_profiles/{uid}` can ONLY set `role in ['student', 'parent']`, cannot supply `permissions`, and cannot set `status: 'suspended'`. Self-updates are locked to `['displayName', 'phone', 'age', 'courseInterest', 'updatedAt']` with `role == existing().role`.
4. **Immutable RBAC Audit Log**: `/role_audit_logs/{logId}` is strictly append-only (`create` by `isSuperAdmin()` with `actorUid == request.auth.uid` and `createdAt == request.time`; `update` and `delete` always denied).
5. **PII Isolation (Split Collection)**:
   - `/admissions/{applicationId}` is readable/updatable only by `hasPermission('manage_admissions')` (and deletable by `isSuperAdmin()`).
   - `/admission_status/{lookupKey}` stores zero PII, keyed by 64-char hex SHA-256 hash; public `list` is forbidden.
   - `/contact_messages/{messageId}` is readable/reviewable only by `hasPermission('manage_messages')`.
6. **Draft Isolation on News**: Public `get`/`list` restricted to `status == 'published'`; drafts require `hasPermission('manage_cms')`.
7. **ID & Size Hardening**: Every single-doc rule checks `isValidId()` and strict string/list size bounds matching `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Shadow Field Injection on Admission**: Extra `isAdmin: true` field -> DENIED (`hasOnly`).
2. **Status Shortcutting on Admission**: Creating with `status: 'approved'` -> DENIED (`status == 'pending'`).
3. **Orphan Admission Creation**: Missing `/admission_status/{lookupKey}` in batch -> DENIED (`existsAfter`).
4. **Public PII Read**: Unauthenticated or non-privileged `get`/`list` on `/admissions` -> DENIED (`hasPermission('manage_admissions')`).
5. **Admission Status Enumeration**: Public `list` on `/admission_status` -> DENIED.
6. **Unverified Admin Email Spoof**: Matching admin email with `email_verified: false` -> DENIED.
7. **Self-Assigned Staff Role or Permissions**: Self-creating `/user_profiles/{uid}` with `role: 'super_admin'` or `permissions: ['manage_roles']` -> DENIED.
8. **Privilege Escalation via Basic Edit**: Staff with `edit_basic_data` updating `/user_profiles/{uid}` to change `role`, `permissions`, or `status` -> DENIED (`affectedKeys().hasOnly(...)`).
9. **Suspended Staff Access**: `/admins/{uid}` with `status: 'suspended'` attempting CMS/admissions writes -> DENIED (`isActiveAdminDoc`).
10. **Invalid Permission Injection**: Writing `permissions: ['root_shell']` to `/admins/{uid}` -> DENIED (`permissions.hasOnly([...])`).
11. **Tampering with Audit Logs**: Updating or deleting `/role_audit_logs/{logId}` -> DENIED (`allow update, delete: if false`).
12. **Cross-User Progress Tampering**: Learner A writing `/users/learnerB/progress/tj-1` -> DENIED.
