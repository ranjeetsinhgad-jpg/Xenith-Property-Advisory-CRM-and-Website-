/**
 * Phase 0 Payload-First Security TDD Specification for Xperia Realtors CRM.
 * Verifies all 12 "Dirty Dozen" adversarial payloads against firestore.rules.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  actor: {
    uid: string;
    email: string;
    email_verified: boolean;
    isAdmin: boolean;
  };
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  guardEnforced: string;
}

export const DIRTY_DOZEN_TESTS: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on Lead Create',
    actor: { uid: 'exec_a', email: 'exec.a@xperia.in', email_verified: true, isAdmin: false },
    operation: 'create',
    path: '/leads/lead-001',
    payload: { id: 'lead-001', assignedTo: 'exec_a', isVipOverride: true },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'isValidLead() strict keys().hasOnly() blueprint',
  },
  {
    id: 2,
    name: 'Self-Promotion on User Registration After Bootstrap',
    actor: { uid: 'exec_b', email: 'exec.b@xperia.in', email_verified: true, isAdmin: false },
    operation: 'create',
    path: '/users/exec_b',
    payload: { uid: 'exec_b', displayName: 'Rogue', email: 'exec.b@xperia.in', role: 'admin', isActive: true },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: '!exists(/system/bootstrap) && existsAfter(/admins/exec_b)',
  },
  {
    id: 3,
    name: 'Role Escalation via Own Profile Update',
    actor: { uid: 'exec_a', email: 'exec.a@xperia.in', email_verified: true, isAdmin: false },
    operation: 'update',
    path: '/users/exec_a',
    payload: { role: 'admin' },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: "affectedKeys().hasOnly(['displayName', 'updatedAt'])",
  },
  {
    id: 4,
    name: 'Admin Email Spoofing Without Verification',
    actor: { uid: 'spoof_uid', email: 'ranjeetsinhgad@gmail.com', email_verified: false, isAdmin: false },
    operation: 'list',
    path: '/leads',
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'isVerified() requires request.auth.token.email_verified == true',
  },
  {
    id: 5,
    name: 'Cross-Executive Lead PII Read',
    actor: { uid: 'exec_a', email: 'exec.a@xperia.in', email_verified: true, isAdmin: false },
    operation: 'get',
    path: '/leads/lead-owned-by-exec-b',
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'existing().assignedTo == request.auth.uid || isAdmin()',
  },
  {
    id: 6,
    name: 'Unfiltered Lead Collection Scrape by Executive',
    actor: { uid: 'exec_a', email: 'exec.a@xperia.in', email_verified: true, isAdmin: false },
    operation: 'list',
    path: '/leads',
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'allow list checks resource.data.assignedTo == request.auth.uid',
  },
  {
    id: 7,
    name: 'Unauthorized Lead Reassignment by Executive',
    actor: { uid: 'exec_a', email: 'exec.a@xperia.in', email_verified: true, isAdmin: false },
    operation: 'update',
    path: '/leads/lead-owned-by-exec-a',
    payload: { assignedTo: 'exec_b' },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'Tier 2 Executive affectedKeys excludes assignedTo',
  },
  {
    id: 8,
    name: 'Manager Coaching Note Tampering by Executive',
    actor: { uid: 'exec_a', email: 'exec.a@xperia.in', email_verified: true, isAdmin: false },
    operation: 'update',
    path: '/leads/lead-owned-by-exec-a',
    payload: { managerRemark: 'Approved 5% extra discount' },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'Tier 2 Executive affectedKeys excludes managerRemark',
  },
  {
    id: 9,
    name: 'Terminal Booking Modification by Executive',
    actor: { uid: 'exec_a', email: 'exec.a@xperia.in', email_verified: true, isAdmin: false },
    operation: 'update',
    path: '/leads/booked-lead-001',
    payload: { primaryStatus: 'Negotiation' },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: "existing().primaryStatus != 'Booking' || isAdmin()",
  },
  {
    id: 10,
    name: 'Immutable Audit Trail Deletion Attempt',
    actor: { uid: 'admin_1', email: 'ranjeetsinhgad@gmail.com', email_verified: true, isAdmin: true },
    operation: 'delete',
    path: '/leads/lead-001/activities/act-001',
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'allow update, delete: if false;',
  },
  {
    id: 11,
    name: 'ID Poisoning & Oversized Remark Payload',
    actor: { uid: 'exec_a', email: 'exec.a@xperia.in', email_verified: true, isAdmin: false },
    operation: 'create',
    path: '/leads/invalid id with spaces and >128 chars',
    payload: { employeeRemark: 'x'.repeat(5000) },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'isValidId(leadId) and data.employeeRemark.size() <= 1000',
  },
  {
    id: 12,
    name: 'Timestamp Spoofing & Orphan Activity Creation',
    actor: { uid: 'exec_a', email: 'exec.a@xenithadvisory.in', email_verified: true, isAdmin: false },
    operation: 'create',
    path: '/leads/non-existent-lead/activities/act-999',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'incoming().createdAt == request.time && existsAfter(parentLead)',
  },
  {
    id: 13,
    name: 'Public Visitor Scrape of Website Inquiries PII',
    actor: { uid: '', email: '', email_verified: false, isAdmin: false },
    operation: 'list',
    path: '/website_inquiries',
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: 'allow get, list: if isAdmin()',
  },
  {
    id: 14,
    name: 'Forged Status & Shadow Field Injection on Public Website Inquiry',
    actor: { uid: '', email: '', email_verified: false, isAdmin: false },
    operation: 'create',
    path: '/website_inquiries/inq-001',
    payload: { id: 'inq-001', status: 'converted', priorityBoost: true },
    expectedResult: 'PERMISSION_DENIED',
    guardEnforced: "isValidWebsiteInquiry() hasOnly & status == 'new'",
  },
];
