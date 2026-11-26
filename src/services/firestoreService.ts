import { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BudgetRange,
  Configuration,
  Lead,
  LeadActivityEntry,
  LeadSource,
  PrimaryStatus,
  SubStatusDetails,
  UserProfile,
  UserRole,
  WebsiteInquiry,
  WebsiteInquiryStatus,
} from '../types/crm';
import { generateUUID, getLocalDateKey, getLocalDateTimeValue } from '../utils/crmUtils';

const BOOTSTRAP_ADMIN_EMAIL = 'ranjeetsinhgad@gmail.com';

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (val && typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function clampString(val: unknown, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function sanitizeSubStatusDetails(raw?: SubStatusDetails): SubStatusDetails {
  const out: SubStatusDetails = {};
  if (!raw || typeof raw !== 'object') return out;
  if (raw.projectName) out.projectName = clampString(raw.projectName, 120);
  if (raw.meetingLocation) out.meetingLocation = clampString(raw.meetingLocation, 160);
  if (raw.scheduledDateTime) out.scheduledDateTime = clampString(raw.scheduledDateTime, 40);
  if (raw.newDateTime) out.newDateTime = clampString(raw.newDateTime, 40);
  if (raw.rescheduleReason) out.rescheduleReason = clampString(raw.rescheduleReason, 200);
  if (raw.projectOrOffice) out.projectOrOffice = clampString(raw.projectOrOffice, 140);
  if (raw.projectVisited) out.projectVisited = clampString(raw.projectVisited, 120);
  if (typeof raw.feedbackScore === 'number' && Number.isFinite(raw.feedbackScore)) {
    out.feedbackScore = Math.min(5, Math.max(1, Math.round(raw.feedbackScore)));
  }
  if (raw.projectDiscussed) out.projectDiscussed = clampString(raw.projectDiscussed, 120);
  if (raw.nextAction) out.nextAction = clampString(raw.nextAction, 200);
  if (raw.negotiationStage) out.negotiationStage = clampString(raw.negotiationStage, 80);
  if (raw.negotiationDetail) out.negotiationDetail = clampString(raw.negotiationDetail, 240);
  if (raw.unitNo) out.unitNo = clampString(raw.unitNo, 60);
  if (typeof raw.agreementValue === 'number' && Number.isFinite(raw.agreementValue)) {
    out.agreementValue = Math.min(10000000000, Math.max(0, Math.round(raw.agreementValue)));
  }
  if (typeof raw.brokeragePercent === 'number' && Number.isFinite(raw.brokeragePercent)) {
    out.brokeragePercent = Math.min(25, Math.max(0, Number(raw.brokeragePercent.toFixed(2))));
  }
  if (typeof raw.expectedRevenue === 'number' && Number.isFinite(raw.expectedRevenue)) {
    out.expectedRevenue = Math.min(2500000000, Math.max(0, Math.round(raw.expectedRevenue)));
  }
  return out;
}

function mapUserDoc(data: Record<string, unknown>, fallbackUid: string): UserProfile {
  return {
    uid: String(data.uid || fallbackUid),
    displayName: String(data.displayName || 'Team Member'),
    email: String(data.email || ''),
    role: data.role === 'admin' ? 'admin' : 'executive',
    isActive: data.isActive !== false,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

function mapLeadDoc(data: Record<string, unknown>, docId: string): Lead {
  return {
    id: String(data.id || docId),
    firstName: String(data.firstName || ''),
    lastName: String(data.lastName || ''),
    mobileNumber: String(data.mobileNumber || ''),
    email: String(data.email || ''),
    configuration: (data.configuration as Configuration) || '2 BHK',
    budgetRange: (data.budgetRange as BudgetRange) || '₹80L - ₹1.2Cr',
    targetLocation: String(data.targetLocation || 'Baner'),
    source: (data.source as LeadSource) || 'Digital (FB/IG/Google)',
    assignedTo: String(data.assignedTo || ''),
    assignedToEmail: String(data.assignedToEmail || ''),
    assignedToName: String(data.assignedToName || 'Executive'),
    createdByUid: String(data.createdByUid || ''),
    primaryStatus: (data.primaryStatus as PrimaryStatus) || 'Called & Follow-Up',
    subStatus: String(data.subStatus || ''),
    subStatusDetails: (data.subStatusDetails as SubStatusDetails) || {},
    employeeRemark: String(data.employeeRemark || ''),
    managerRemark: String(data.managerRemark || ''),
    nextFollowUp: String(data.nextFollowUp || ''),
    callCount: typeof data.callCount === 'number' ? data.callCount : 0,
    lastCallDate: String(data.lastCallDate || ''),
    callsTodayCount: typeof data.callsTodayCount === 'number' ? data.callsTodayCount : 0,
    hadSvDone: Boolean(data.hadSvDone),
    hadNegotiation: Boolean(data.hadNegotiation),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

/**
 * Ensures the signed-in user has a Firestore profile in /users/{uid}.
 * First account created OR the bootstrapped admin email automatically gets 'admin' role.
 */
export async function ensureUserProfile(firebaseUser: User): Promise<UserProfile> {
  const uid = firebaseUser.uid;
  const email = (firebaseUser.email || '').trim();
  const displayName = clampString(
    firebaseUser.displayName || email.split('@')[0] || 'Team Member',
    100
  );

  const userRef = doc(db, 'users', uid);
  const adminRef = doc(db, 'admins', uid);
  const bootstrapRef = doc(db, 'system', 'bootstrap');

  let userSnap;
  try {
    userSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  let adminSnap;
  try {
    adminSnap = await getDoc(adminRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `admins/${uid}`);
  }

  const isBootstrapEmail = email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;

  if (userSnap.exists()) {
    const profile = mapUserDoc(userSnap.data() as Record<string, unknown>, uid);
    const hasAdminAccess = adminSnap.exists() || isBootstrapEmail;

    // Keep bootstrapped admin synchronized in /admins and /users if needed
    if (isBootstrapEmail && (!adminSnap.exists() || profile.role !== 'admin')) {
      try {
        const batch = writeBatch(db);
        if (!adminSnap.exists()) {
          batch.set(adminRef, {
            uid,
            grantedBy: uid,
            createdAt: serverTimestamp(),
          });
        }
        if (profile.role !== 'admin') {
          batch.update(userRef, {
            role: 'admin',
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
      }
      return { ...profile, role: 'admin' };
    }

    return { ...profile, role: hasAdminAccess ? 'admin' : profile.role };
  }

  // First-time profile registration: check whether /system/bootstrap already exists
  let bootstrapSnap;
  try {
    bootstrapSnap = await getDoc(bootstrapRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'system/bootstrap');
  }

  const isFirstAccount = !bootstrapSnap.exists();
  const assignedRole: UserRole = isFirstAccount || isBootstrapEmail ? 'admin' : 'executive';

  try {
    const batch = writeBatch(db);
    if (isFirstAccount) {
      batch.set(bootstrapRef, {
        firstAdminUid: uid,
        createdAt: serverTimestamp(),
      });
    }
    if (assignedRole === 'admin' && !adminSnap.exists()) {
      batch.set(adminRef, {
        uid,
        grantedBy: uid,
        createdAt: serverTimestamp(),
      });
    }
    batch.set(userRef, {
      uid,
      displayName,
      email: clampString(email, 160),
      role: assignedRole,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
  }

  const nowIso = new Date().toISOString();
  return {
    uid,
    displayName,
    email,
    role: assignedRole,
    isActive: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

/**
 * Subscribe to the signed-in user's own profile so role changes by an Admin reflect immediately.
 */
export function subscribeToOwnProfile(
  uid: string,
  onData: (profile: UserProfile) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (snap.exists()) {
        onData(mapUserDoc(snap.data() as Record<string, unknown>, uid));
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (e) {
        onError(e as Error);
      }
    }
  );
}

/**
 * Real-time lead subscription with strict RBAC isolation:
 * - Admin sees ALL leads across the team
 * - Sales Executive queries ONLY leads where assignedTo == uid
 */
export function subscribeToLeads(
  role: UserRole,
  uid: string,
  onData: (leads: Lead[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const leadsCol = collection(db, 'leads');
  const q =
    role === 'admin'
      ? leadsCol
      : query(leadsCol, where('assignedTo', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) =>
        mapLeadDoc(d.data() as Record<string, unknown>, d.id)
      );
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'leads');
      } catch (e) {
        onError(e as Error);
      }
    }
  );
}

/**
 * Real-time team member subscription (Admin only).
 */
export function subscribeToTeamMembers(
  onData: (members: UserProfile[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'users'),
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapUserDoc(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => a.displayName.localeCompare(b.displayName));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'users');
      } catch (e) {
        onError(e as Error);
      }
    }
  );
}

/**
 * Real-time immutable activity history trail for a specific lead.
 */
export function subscribeToLeadActivities(
  leadId: string,
  onData: (entries: LeadActivityEntry[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `leads/${leadId}/activities`;
  const q = query(
    collection(db, 'leads', leadId, 'activities'),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const entries: LeadActivityEntry[] = snapshot.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: String(data.id || d.id),
          leadId: String(data.leadId || leadId),
          agentUid: String(data.agentUid || ''),
          agentName: String(data.agentName || 'Team Member'),
          oldStatus: String(data.oldStatus || ''),
          newStatus: String(data.newStatus || ''),
          subStatus: String(data.subStatus || ''),
          remark: String(data.remark || ''),
          createdAt: timestampToIso(data.createdAt),
        };
      });
      onData(entries);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e as Error);
      }
    }
  );
}

export interface CreateLeadInput {
  firstName: string;
  lastName: string;
  mobileNumber: string;
  email: string;
  configuration: Configuration;
  budgetRange: BudgetRange;
  targetLocation: string;
  source: LeadSource;
  assignee: UserProfile;
  primaryStatus: PrimaryStatus;
  subStatus: string;
  subStatusDetails: SubStatusDetails;
  employeeRemark: string;
  managerRemark: string;
  nextFollowUp: string;
}

export async function createLeadWithActivity(
  input: CreateLeadInput,
  actor: UserProfile
): Promise<string> {
  const leadId = generateUUID();
  const activityId = generateUUID();
  const todayKey = getLocalDateKey();

  const leadRef = doc(db, 'leads', leadId);
  const actRef = doc(db, 'leads', leadId, 'activities', activityId);

  const isAdmin = actor.role === 'admin';
  const targetAssignee = isAdmin ? input.assignee : actor;

  try {
    const batch = writeBatch(db);
    batch.set(leadRef, {
      id: leadId,
      firstName: clampString(input.firstName, 80),
      lastName: clampString(input.lastName, 80),
      mobileNumber: clampString(input.mobileNumber, 20),
      email: clampString(input.email, 160),
      configuration: input.configuration,
      budgetRange: input.budgetRange,
      targetLocation: clampString(input.targetLocation, 80),
      source: input.source,
      assignedTo: targetAssignee.uid,
      assignedToEmail: clampString(targetAssignee.email, 160),
      assignedToName: clampString(targetAssignee.displayName, 100),
      createdByUid: actor.uid,
      primaryStatus: input.primaryStatus,
      subStatus: clampString(input.subStatus, 240),
      subStatusDetails: sanitizeSubStatusDetails(input.subStatusDetails),
      employeeRemark: clampString(input.employeeRemark, 1000),
      managerRemark: isAdmin ? clampString(input.managerRemark, 1000) : '',
      nextFollowUp: clampString(input.nextFollowUp, 40),
      callCount: 1,
      lastCallDate: todayKey,
      callsTodayCount: 1,
      hadSvDone:
        input.primaryStatus === 'SV Done' ||
        input.primaryStatus === 'Negotiation' ||
        input.primaryStatus === 'Booking',
      hadNegotiation:
        input.primaryStatus === 'Negotiation' || input.primaryStatus === 'Booking',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(actRef, {
      id: activityId,
      leadId,
      agentUid: actor.uid,
      agentName: clampString(actor.displayName, 100),
      oldStatus: 'New Lead',
      newStatus: input.primaryStatus,
      subStatus: clampString(input.subStatus, 240),
      remark: clampString(
        input.employeeRemark || 'Lead created in Xenith Property Advisory CRM.',
        1000
      ),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return leadId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `leads/${leadId}`);
  }
}

export async function bulkImportLeadsToFirestore(
  items: CreateLeadInput[],
  actor: UserProfile
): Promise<number> {
  if (items.length === 0) return 0;
  const todayKey = getLocalDateKey();
  const isAdmin = actor.role === 'admin';

  // Firestore batch supports 500 writes max (2 writes per lead => chunk by 150 leads)
  const chunkSize = 150;
  let totalImported = 0;

  for (let i = 0; i < items.length; i += chunkSize) {
    const chunk = items.slice(i, i + chunkSize);
    const batch = writeBatch(db);

    for (const input of chunk) {
      const leadId = generateUUID();
      const activityId = generateUUID();
      const targetAssignee = isAdmin ? input.assignee : actor;

      batch.set(doc(db, 'leads', leadId), {
        id: leadId,
        firstName: clampString(input.firstName, 80),
        lastName: clampString(input.lastName, 80),
        mobileNumber: clampString(input.mobileNumber, 20),
        email: clampString(input.email, 160),
        configuration: input.configuration,
        budgetRange: input.budgetRange,
        targetLocation: clampString(input.targetLocation, 80),
        source: input.source,
        assignedTo: targetAssignee.uid,
        assignedToEmail: clampString(targetAssignee.email, 160),
        assignedToName: clampString(targetAssignee.displayName, 100),
        createdByUid: actor.uid,
        primaryStatus: input.primaryStatus,
        subStatus: clampString(input.subStatus, 240),
        subStatusDetails: sanitizeSubStatusDetails(input.subStatusDetails),
        employeeRemark: clampString(input.employeeRemark, 1000),
        managerRemark: isAdmin ? clampString(input.managerRemark, 1000) : '',
        nextFollowUp: clampString(input.nextFollowUp, 40),
        callCount: 1,
        lastCallDate: todayKey,
        callsTodayCount: 1,
        hadSvDone: false,
        hadNegotiation: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'leads', leadId, 'activities', activityId), {
        id: activityId,
        leadId,
        agentUid: actor.uid,
        agentName: clampString(actor.displayName, 100),
        oldStatus: 'Bulk CSV Import',
        newStatus: input.primaryStatus,
        subStatus: clampString(input.subStatus, 240),
        remark: clampString(
          input.employeeRemark || `Imported via CSV (${input.source}).`,
          1000
        ),
        createdAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
      totalImported += chunk.length;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'leads');
    }
  }

  return totalImported;
}

export async function logCallOutcome(
  lead: Lead,
  payload: {
    primaryStatus: PrimaryStatus;
    subStatus: string;
    subStatusDetails: SubStatusDetails;
    employeeRemark: string;
    managerRemark?: string;
    nextFollowUp: string;
  },
  actor: UserProfile
): Promise<void> {
  const activityId = generateUUID();
  const todayKey = getLocalDateKey();
  const nextCallsToday =
    lead.lastCallDate === todayKey ? lead.callsTodayCount + 1 : 1;

  const isAdmin = actor.role === 'admin';
  const updateData: Record<string, unknown> = {
    primaryStatus: payload.primaryStatus,
    subStatus: clampString(payload.subStatus, 240),
    subStatusDetails: sanitizeSubStatusDetails(payload.subStatusDetails),
    employeeRemark: clampString(payload.employeeRemark, 1000),
    nextFollowUp: clampString(payload.nextFollowUp, 40),
    callCount: (lead.callCount || 0) + 1,
    lastCallDate: todayKey,
    callsTodayCount: nextCallsToday,
    hadSvDone:
      lead.hadSvDone ||
      payload.primaryStatus === 'SV Done' ||
      payload.primaryStatus === 'Negotiation' ||
      payload.primaryStatus === 'Booking',
    hadNegotiation:
      lead.hadNegotiation ||
      payload.primaryStatus === 'Negotiation' ||
      payload.primaryStatus === 'Booking',
    updatedAt: serverTimestamp(),
  };

  if (isAdmin && payload.managerRemark !== undefined) {
    updateData.managerRemark = clampString(payload.managerRemark, 1000);
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'leads', lead.id), updateData);
    batch.set(doc(db, 'leads', lead.id, 'activities', activityId), {
      id: activityId,
      leadId: lead.id,
      agentUid: actor.uid,
      agentName: clampString(actor.displayName, 100),
      oldStatus: lead.primaryStatus,
      newStatus: payload.primaryStatus,
      subStatus: clampString(payload.subStatus, 240),
      remark: clampString(payload.employeeRemark, 1000),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `leads/${lead.id}`);
  }
}

export async function reassignLead(
  lead: Lead,
  targetMember: UserProfile,
  actor: UserProfile
): Promise<void> {
  if (lead.assignedTo === targetMember.uid) return;
  const activityId = generateUUID();

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'leads', lead.id), {
      assignedTo: targetMember.uid,
      assignedToEmail: clampString(targetMember.email, 160),
      assignedToName: clampString(targetMember.displayName, 100),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'leads', lead.id, 'activities', activityId), {
      id: activityId,
      leadId: lead.id,
      agentUid: actor.uid,
      agentName: clampString(actor.displayName, 100),
      oldStatus: lead.primaryStatus,
      newStatus: lead.primaryStatus,
      subStatus: clampString(lead.subStatus, 240),
      remark: clampString(
        `Reassigned lead from ${lead.assignedToName} (${lead.assignedToEmail}) to ${targetMember.displayName} (${targetMember.email}).`,
        1000
      ),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `leads/${lead.id}`);
  }
}

export async function updateManagerLeadFields(
  lead: Lead,
  targetMember: UserProfile | undefined,
  managerRemark: string,
  actor: UserProfile
): Promise<void> {
  const reassigned = Boolean(targetMember && targetMember.uid !== lead.assignedTo);
  const cleanNote = clampString(managerRemark, 1000);
  const noteChanged = cleanNote !== lead.managerRemark;

  if (!reassigned && !noteChanged) return;

  const activityId = generateUUID();
  const updateData: Record<string, unknown> = {
    managerRemark: cleanNote,
    updatedAt: serverTimestamp(),
  };

  const parts: string[] = [];
  if (reassigned && targetMember) {
    updateData.assignedTo = targetMember.uid;
    updateData.assignedToEmail = clampString(targetMember.email, 160);
    updateData.assignedToName = clampString(targetMember.displayName, 100);
    parts.push(`Reassigned to ${targetMember.displayName} (${targetMember.email}).`);
  }
  if (noteChanged) {
    parts.push(`Manager coaching note updated: ${cleanNote || '(cleared)'}`);
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'leads', lead.id), updateData);
    batch.set(doc(db, 'leads', lead.id, 'activities', activityId), {
      id: activityId,
      leadId: lead.id,
      agentUid: actor.uid,
      agentName: clampString(actor.displayName, 100),
      oldStatus: lead.primaryStatus,
      newStatus: lead.primaryStatus,
      subStatus: clampString(lead.subStatus, 240),
      remark: clampString(parts.join(' '), 1000),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `leads/${lead.id}`);
  }
}

export async function updateTeamMemberRole(
  targetUser: UserProfile,
  newRole: UserRole,
  actorUid: string
): Promise<void> {
  if (targetUser.role === newRole) return;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', targetUser.uid), {
      role: newRole,
      updatedAt: serverTimestamp(),
    });
    if (newRole === 'admin') {
      batch.set(doc(db, 'admins', targetUser.uid), {
        uid: targetUser.uid,
        grantedBy: actorUid,
        createdAt: serverTimestamp(),
      });
    } else {
      batch.delete(doc(db, 'admins', targetUser.uid));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUser.uid}`);
  }
}

export async function toggleTeamMemberActive(
  targetUser: UserProfile,
  isActive: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', targetUser.uid), {
      isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUser.uid}`);
  }
}

// =========================================================================
// PUBLIC WEBSITE INQUIRY INTAKE & ADMIN CONVERSION
// =========================================================================

function mapWebsiteInquiryDoc(data: Record<string, unknown>, docId: string): WebsiteInquiry {
  const statusVal = String(data.status || 'new');
  const status: WebsiteInquiryStatus =
    statusVal === 'converted' || statusVal === 'dismissed' ? statusVal : 'new';
  return {
    id: String(data.id || docId),
    firstName: String(data.firstName || ''),
    lastName: String(data.lastName || ''),
    mobileNumber: String(data.mobileNumber || ''),
    email: String(data.email || ''),
    configuration: (data.configuration as Configuration) || '2 BHK',
    budgetRange: (data.budgetRange as BudgetRange) || '₹80L - ₹1.2Cr',
    targetLocation: String(data.targetLocation || 'Baner'),
    projectInterest: String(data.projectInterest || ''),
    notes: String(data.notes || ''),
    status,
    convertedLeadId: String(data.convertedLeadId || ''),
    assignedToName: String(data.assignedToName || ''),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export interface SubmitWebsiteInquiryInput {
  firstName: string;
  lastName: string;
  mobileNumber: string;
  email: string;
  configuration: Configuration;
  budgetRange: BudgetRange;
  targetLocation: string;
  projectInterest: string;
  notes: string;
}

/**
 * Public write-only submission from the Xenith Property Advisory website.
 * Strictly sanitized to satisfy /website_inquiries/{inquiryId} create rules.
 */
export async function submitWebsiteInquiry(
  input: SubmitWebsiteInquiryInput
): Promise<string> {
  const inquiryId = generateUUID();
  const cleanFirst = clampString(input.firstName, 80);
  const cleanLast = clampString(input.lastName || '-', 80);
  const cleanPhone = clampString(input.mobileNumber, 20);
  const cleanLocation = clampString(input.targetLocation || 'Baner', 80);

  try {
    await setDoc(doc(db, 'website_inquiries', inquiryId), {
      id: inquiryId,
      firstName: cleanFirst,
      lastName: cleanLast,
      mobileNumber: cleanPhone,
      email: clampString(input.email, 160),
      configuration: input.configuration,
      budgetRange: input.budgetRange,
      targetLocation: cleanLocation,
      projectInterest: clampString(input.projectInterest, 140),
      notes: clampString(input.notes, 600),
      status: 'new',
      convertedLeadId: '',
      assignedToName: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return inquiryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `website_inquiries/${inquiryId}`);
  }
}

/**
 * Real-time subscription to public website inquiries (Admin / Cluster Head only).
 */
export function subscribeToWebsiteInquiries(
  onData: (inquiries: WebsiteInquiry[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'website_inquiries'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) =>
        mapWebsiteInquiryDoc(d.data() as Record<string, unknown>, d.id)
      );
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'website_inquiries');
      } catch (e) {
        onError(e as Error);
      }
    }
  );
}

/**
 * Atomically converts a public WebsiteInquiry into an assigned CRM Lead + initial audit entry.
 */
export async function convertWebsiteInquiryToLead(
  inquiry: WebsiteInquiry,
  assignee: UserProfile,
  actor: UserProfile
): Promise<string> {
  const leadId = generateUUID();
  const activityId = generateUUID();
  const todayKey = getLocalDateKey();
  const defaultFollowUp = getLocalDateTimeValue(new Date(Date.now() + 2 * 60 * 60 * 1000));

  const remarkParts: string[] = ['Website Inquiry'];
  if (inquiry.projectInterest) {
    remarkParts.push(`Project: ${inquiry.projectInterest}`);
  }
  if (inquiry.notes) {
    remarkParts.push(inquiry.notes);
  }
  const combinedRemark = clampString(remarkParts.join(' · '), 1000);

  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'leads', leadId), {
      id: leadId,
      firstName: clampString(inquiry.firstName, 80),
      lastName: clampString(inquiry.lastName || '-', 80),
      mobileNumber: clampString(inquiry.mobileNumber, 20),
      email: clampString(inquiry.email, 160),
      configuration: inquiry.configuration,
      budgetRange: inquiry.budgetRange,
      targetLocation: clampString(inquiry.targetLocation || 'Baner', 80),
      source: 'Digital (FB/IG/Google)',
      assignedTo: assignee.uid,
      assignedToEmail: clampString(assignee.email, 160),
      assignedToName: clampString(assignee.displayName, 100),
      createdByUid: actor.uid,
      primaryStatus: 'Called & Follow-Up',
      subStatus: 'Call Later',
      subStatusDetails: {},
      employeeRemark: combinedRemark,
      managerRemark: clampString(
        `Assigned from Xenith Property Advisory website intake (${inquiry.projectInterest || inquiry.targetLocation}).`,
        1000
      ),
      nextFollowUp: defaultFollowUp,
      callCount: 1,
      lastCallDate: todayKey,
      callsTodayCount: 1,
      hadSvDone: false,
      hadNegotiation: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'leads', leadId, 'activities', activityId), {
      id: activityId,
      leadId,
      agentUid: actor.uid,
      agentName: clampString(actor.displayName, 100),
      oldStatus: 'Website Inquiry',
      newStatus: 'Called & Follow-Up',
      subStatus: 'Call Later',
      remark: clampString(
        `Converted website inquiry #${inquiry.id.slice(0, 8).toUpperCase()} and assigned to ${assignee.displayName}. ${combinedRemark}`,
        1000
      ),
      createdAt: serverTimestamp(),
    });

    batch.update(doc(db, 'website_inquiries', inquiry.id), {
      status: 'converted',
      convertedLeadId: leadId,
      assignedToName: clampString(assignee.displayName, 100),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return leadId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `website_inquiries/${inquiry.id}`);
  }
}

export async function dismissWebsiteInquiry(inquiryId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'website_inquiries', inquiryId), {
      status: 'dismissed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `website_inquiries/${inquiryId}`);
  }
}
