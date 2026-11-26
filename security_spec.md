# Xenith Property Advisory CRM — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Zero Unauthenticated CRM Access**: No unauthenticated or unverified (`email_verified != true`) user may read or write any internal CRM collection (`/system`, `/admins`, `/users`, `/leads`, `/leads/{leadId}/activities`).
2. **RBAC Trust Boundary**: Admin privileges are verified strictly via `/admins/{uid}` existence or the verified bootstrap email (`ranjeetsinhgad@gmail.com` with `email_verified == true`), never via client-editable profile fields or unverified tokens.
3. **First-Account Bootstrap Atomicity**: Only when `/system/bootstrap` does not exist may a user self-create `/admins/{uid}` and `/users/{uid}` with `role: 'admin'`, and ONLY atomically in a single batch that creates `/system/bootstrap` (`existsAfter`).
4. **PII Isolation**: `/users/{uid}` documents contain work email addresses and are readable only by `request.auth.uid == uid` or `isAdmin()`. Non-admins cannot list `/users`.
5. **Lead Isolation**: A sales executive may only `get` or `list` leads where `resource.data.assignedTo == request.auth.uid`. Blanket queries by non-admins are rejected at the rule layer.
6. **Tiered Lead Mutation & Terminal Lock**: Executives may only update calling/status fields on leads assigned to them that are not yet in terminal `'Booking'` status. Executives cannot change `assignedTo`, `managerRemark`, `createdByUid`, or `createdAt`. Admins may reassign leads, add coaching notes, and correct terminal booking records.
7. **Immutable Activity Audit Trail**: `/leads/{leadId}/activities/{activityId}` is strictly append-only (`allow update, delete: if false;`), requires parent lead verification via `get()`, and enforces `agentUid == request.auth.uid` and `createdAt == request.time`.
8. **Write-Only Public Website Inquiry Intake**: `/website_inquiries/{inquiryId}` accepts strictly schema-validated `create` submissions from public website visitors (`status == 'new'`, `createdAt == request.time`, bounded string lengths), while `get`, `list`, `update`, and `delete` are strictly locked to `isAdmin()` so homebuyer PII can never be read by visitors or unauthorized users.

## 2. The Adversarial Payload Suite

1. **Shadow Field Injection on Lead Create**: Executive creates a lead with extra ghost key `"isVipOverride": true`. Must return `PERMISSION_DENIED` (`hasOnly` rejection).
2. **Self-Promotion on User Registration**: Second user (after bootstrap exists) attempts to create `/users/{uid}` with `role: "admin"`. Must return `PERMISSION_DENIED`.
3. **Role Escalation via Profile Update**: Executive attempts to update `/users/{uid}` with `{ role: "admin", updatedAt: serverTimestamp() }`. Must return `PERMISSION_DENIED` (`affectedKeys().hasOnly(['displayName', 'updatedAt'])`).
4. **Email Spoofing Attack**: Unverified account (`email_verified: false`) with email `ranjeetsinhgad@gmail.com` attempts to list `/leads`. Must return `PERMISSION_DENIED`.
5. **Cross-Executive Lead Read (PII Leak)**: Executive A attempts `get` on Lead assigned to Executive B. Must return `PERMISSION_DENIED`.
6. **Unfiltered Lead Collection Scrape**: Executive A attempts `list` on `/leads` without `where('assignedTo', '==', uid)`. Must return `PERMISSION_DENIED`.
7. **Unauthorized Lead Reassignment**: Executive A attempts to update `assignedTo` on their own lead to Executive B's UID. Must return `PERMISSION_DENIED`.
8. **Manager Coaching Note Tampering**: Executive A attempts to overwrite `managerRemark` on their own lead. Must return `PERMISSION_DENIED`.
9. **Terminal Booking Tampering**: Executive A attempts to alter `primaryStatus` or `subStatusDetails` on a lead whose `existing().primaryStatus == 'Booking'`. Must return `PERMISSION_DENIED`.
10. **Immutable Audit History Deletion / Edit**: Executive or Admin attempts `delete` or `update` on `/leads/{leadId}/activities/{activityId}`. Must return `PERMISSION_DENIED`.
11. **Resource / ID Poisoning**: User attempts to create a lead with a 200-character document ID containing spaces/slashes or a 5,000-character `employeeRemark`. Must return `PERMISSION_DENIED` (`isValidId` and `.size()` bounds).
12. **Timestamp Spoofing & Orphan Activity**: Executive attempts to create an activity with a backdated client timestamp or referencing a non-existent `leadId`. Must return `PERMISSION_DENIED` (`createdAt == request.time` and `existsAfter()` parent gate).
13. **Public Scrape of Website Inquiries (PII Leak)**: Unauthenticated visitor or non-admin executive attempts `list` or `get` on `/website_inquiries`. Must return `PERMISSION_DENIED` (`allow get, list: if isAdmin()`).
14. **Forged Inquiry Status / Shadow Field on Public Submit**: Public visitor attempts to submit a website inquiry with `status: "converted"` or extra ghost field `"priorityBoost": true`. Must return `PERMISSION_DENIED`.
