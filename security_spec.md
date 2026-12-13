# Classroom Firestore Security Specification

## 1. Data Invariants
1. **PII Isolation**: User emails live exclusively inside `/users/{userId}` and can only be read or updated by `request.auth.uid == userId` (never listable). Classroom member documents never store email addresses.
2. **Classroom Membership Master Gate**: All classroom subcollections (`/members`, `/jobs`, `/marketItems`, `/laws`, `/petitions`, `/quests`, `/badges`, `/chronicles`, `/expeditions`) require the caller to be a verified signed-in user who is either the classroom owner (`classrooms/{classroomId}.ownerId == request.auth.uid`) or an active member (`/classrooms/{classroomId}/members/{uid}` exists).
3. **No Self-Promotion / Role Escalation**: A student joining a classroom may only create `/classrooms/{classroomId}/members/{request.auth.uid}` with `role == 'student'`, `gold == 0`, `savings == 0`, `xp == 0`, `badges == []`, and `jobId == null`.
4. **Conservation of Currency**: Student deposit/withdraw updates MUST preserve `gold + savings` identically; student store purchases MUST strictly decrease `gold` and keep `gold >= 0`.
5. **No Blanket Reads or Scraping**: `/joinCodes` denies `list` (exact 6-character code `get` only). `/classrooms` restricts `list` strictly to `resource.data.ownerId == request.auth.uid`.
6. **Temporal Integrity & Immutability**: `createdAt == request.time` on create; `updatedAt == request.time` on update; `ownerId`, `joinCode`, `authorUid`, and `createdAt` are immutable after creation.
7. **Strict Key & Size Bounds**: Every document enforces `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on every update action, strict `.size()` bounds on every string and array, and `isValidId()` on every path document ID.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Role Escalation**: Student tries to create `/classrooms/c1/members/stu1` with `{ role: "teacher", gold: 0, ... }` -> `PERMISSION_DENIED`.
2. **Free Gold Minting on Join**: Student tries to create `/classrooms/c1/members/stu1` with `{ role: "student", gold: 99999, ... }` -> `PERMISSION_DENIED`.
3. **Fake Deposit Inflation**: Student updates own member doc changing `gold: 100, savings: 0` to `gold: 100, savings: 5000` -> `PERMISSION_DENIED` (total `gold + savings` changed).
4. **Shadow Field Injection**: Student updates own member doc adding ghost field `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Cross-Student Tampering**: Student A tries to update Student B's member doc `/classrooms/c1/members/stu2` -> `PERMISSION_DENIED`.
6. **PII Snooping**: User A tries to `get` `/users/userB` -> `PERMISSION_DENIED`.
7. **JoinCode Enumeration**: Any user tries to `list` `/joinCodes` -> `PERMISSION_DENIED`.
8. **Unauthorized Classroom Scraping**: User tries to `list` `/classrooms` without owning them -> `PERMISSION_DENIED`.
9. **Spoofed Admin Email (Unverified)**: Request with `token.email == 'karl3633@gmail.com'` and `token.email_verified == false` -> `PERMISSION_DENIED`.
10. **ID Poisoning**: Creating `/classrooms/<200-char-invalid-id>` -> `PERMISSION_DENIED`.
11. **Backdated Timestamp Forgery**: Creating a law with client timestamp instead of `request.time` -> `PERMISSION_DENIED`.
12. **Terminal Petition Tampering**: Student tries to update a petition's `status` to `'approved'` or write `response` -> `PERMISSION_DENIED`.
