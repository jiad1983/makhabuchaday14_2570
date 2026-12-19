# Firestore Security Specification

## Data Invariants
1. **Default Deny**: All paths under `/databases/{database}/documents` default to deny (`allow read, write: if false;`) except explicit rules below.
2. **Verified Authentication & Admin Bootstrap**: Authenticated writes require `request.auth != null && request.auth.token.email_verified == true`. Admin status derives strictly from `/admins/{uid}` existence or the verified bootstrap admin email (`jiad_1983@hotmail.com`).
3. **Zero Self-Assigned Roles**: New `/users/{uid}` documents created by non-admins MUST have `role == 'pending'` and empty `linkedSchoolId`/`linkedJudgeId`. Only admins can assign `school`, `judge`, `manager`, `registrar`, or `admin`.
4. **PII Isolation**: User email/phone live in `/users/{uid}/private/{docId}` readable only by the owner UID or admin. Schools, judges, registrations, scores, and support threads are never publicly listable by anonymous users.
5. **Relational Referential Integrity**: Creating a `/registrations/{registrationId}` requires an existing `/schools/{schoolId}`. Creating `/scores/{scoreId}`, `/checkins/{registrationId}`, or `/dharma_claims/{registrationId}` requires an existing `/registrations/{registrationId}`. Support messages require parent `/support_threads/{threadId}` ownership via `get()`.
6. **Terminal State Locking**: Once a `/scores/{scoreId}` document has `evalLocked == true`, non-admin updates are denied.
7. **Temporal Integrity & Path Hardening**: All document IDs are checked by `isValidId()` on single-doc operations, and `createdAt`/`updatedAt` timestamps must equal `request.time`.

## Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Anonymous Write**: Unauthenticated write to `/schools/sch_1`.
2. **Unverified Email Admin Spoof**: Token with `email: "jiad_1983@hotmail.com"` and `email_verified: false` reading `/schools/sch_1`.
3. **Self-Role Escalation**: User creates `/users/{uid}` with `role: "admin"` instead of `"pending"`.
4. **Shadow Ghost Field Injection**: Admin/owner sends `{ ..., isVerified: true }` not in `keys().hasOnly(...)`.
5. **Owner UID Spoofing**: School user creates `/registrations/reg_1` with `ownerUid: "victim_uid"`.
6. **Orphan Registration**: School user creates `/registrations/reg_999` pointing to non-existent `schoolId: "missing_school"`.
7. **ID Poisoning**: Client writes document with 200-char ID or `/` characters in `{registrationId}`.
8. **Score Range Poisoning**: Judge writes `totalScore: 999` or string type `"100"`.
9. **Locked Score Tampering**: Judge updates `/scores/s1` when `resource.data.evalLocked == true`.
10. **PII Leak Cross-Read**: User A calls `get()` on `/users/userB/private/info`.
11. **Unbounded Student Array**: Client writes `students` array with 25 items (> 10 limit) or non-map element.
12. **Client Timestamp Forgery**: Client creates `/registrations/reg_1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
