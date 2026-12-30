import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  AccountStatus,
  AdminGrantRecord,
  PermissionKey,
  RoleAuditLog,
  RoleDefinition,
  UserProfile,
  UserRole,
} from '../types';
import {
  ALL_PERMISSION_KEYS,
  ALL_USER_ROLES,
  DEFAULT_ROLE_DEFINITIONS,
  getEffectivePermissions,
  isAdminTierRole,
  isStaffRole,
} from '../data/rbac';
import { BOOTSTRAPPED_ADMIN_EMAIL, db, handleFirestoreError, OperationType } from './firebase';

function makeLogId(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `rbac-${Date.now()}-${rand}`;
}

export interface ResolvedStaffAccess {
  role: UserRole;
  permissions: PermissionKey[];
  status: AccountStatus;
  isStaff: boolean;
  isSuperAdmin: boolean;
  isBootstrappedOwner: boolean;
}

export function isBootstrappedOwnerUser(user: User | null | undefined): boolean {
  if (!user) return false;
  return Boolean(
    user.emailVerified &&
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );
}

/**
 * Resolves the signed-in user's authoritative RBAC role, permissions, and suspension status
 * directly from Firestore /admins/{uid} (with bootstrapped super admin fallback).
 */
export async function fetchCurrentStaffAccess(user: User | null): Promise<ResolvedStaffAccess> {
  if (!user) {
    return {
      role: 'student',
      permissions: [],
      status: 'active',
      isStaff: false,
      isSuperAdmin: false,
      isBootstrappedOwner: false,
    };
  }

  if (isBootstrappedOwnerUser(user)) {
    return {
      role: 'super_admin',
      permissions: [...ALL_PERMISSION_KEYS],
      status: 'active',
      isStaff: true,
      isSuperAdmin: true,
      isBootstrappedOwner: true,
    };
  }

  if (!user.emailVerified) {
    return {
      role: 'student',
      permissions: [],
      status: 'active',
      isStaff: false,
      isSuperAdmin: false,
      isBootstrappedOwner: false,
    };
  }

  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    if (adminSnap.exists()) {
      const data = adminSnap.data() as Partial<AdminGrantRecord>;
      const role: UserRole =
        data.role && ALL_USER_ROLES.includes(data.role) ? data.role : 'editor';
      const status: AccountStatus = data.status === 'suspended' ? 'suspended' : 'active';
      const active = status === 'active';
      const perms = active ? getEffectivePermissions(role, data.permissions) : [];
      return {
        role,
        permissions: perms,
        status,
        isStaff: active && isStaffRole(role),
        isSuperAdmin: active && isAdminTierRole(role),
        isBootstrappedOwner: false,
      };
    }

    const profileSnap = await getDoc(doc(db, 'user_profiles', user.uid));
    if (profileSnap.exists()) {
      const p = profileSnap.data() as Partial<UserProfile>;
      const role: UserRole =
        p.role && ALL_USER_ROLES.includes(p.role) ? p.role : 'student';
      const status: AccountStatus = p.status === 'suspended' ? 'suspended' : 'active';
      return {
        role,
        permissions: [],
        status,
        isStaff: false,
        isSuperAdmin: false,
        isBootstrappedOwner: false,
      };
    }
  } catch (err) {
    console.warn('Could not verify RBAC access:', err);
  }

  return {
    role: 'student',
    permissions: [],
    status: 'active',
    isStaff: false,
    isSuperAdmin: false,
    isBootstrappedOwner: false,
  };
}

export async function fetchRoleDefinitions(): Promise<Record<UserRole, RoleDefinition>> {
  const merged: Record<UserRole, RoleDefinition> = { ...DEFAULT_ROLE_DEFINITIONS };
  try {
    const snap = await getDocs(query(collection(db, 'role_definitions'), limit(20)));
    snap.forEach((d) => {
      const data = d.data() as Partial<RoleDefinition>;
      const id = d.id as UserRole;
      if (ALL_USER_ROLES.includes(id) && Array.isArray(data.permissions)) {
        merged[id] = {
          ...merged[id],
          ...data,
          id,
          permissions: getEffectivePermissions(id, data.permissions),
        };
      }
    });
  } catch (err) {
    console.warn('Using default role definitions:', err);
  }
  return merged;
}

export async function saveRoleDefinition(
  actor: { uid: string; email: string },
  roleDef: RoleDefinition
): Promise<void> {
  const cleanPerms = getEffectivePermissions(roleDef.id, roleDef.permissions).slice(0, 20);
  const batch = writeBatch(db);
  batch.set(doc(db, 'role_definitions', roleDef.id), {
    id: roleDef.id,
    labelEn: roleDef.labelEn.trim().slice(0, 80),
    labelOm: roleDef.labelOm.trim().slice(0, 80),
    descriptionEn: roleDef.descriptionEn.trim().slice(0, 400),
    descriptionOm: roleDef.descriptionOm.trim().slice(0, 400),
    permissions: cleanPerms,
    isStaff: Boolean(roleDef.isStaff),
    isSystem: Boolean(roleDef.isSystem),
    updatedAt: serverTimestamp(),
  });

  const logId = makeLogId();
  batch.set(doc(db, 'role_audit_logs', logId), {
    id: logId,
    actorUid: actor.uid.slice(0, 128),
    actorEmail: (actor.email || 'admin@local').slice(0, 160),
    targetUid: `role-${roleDef.id}`,
    targetEmail: roleDef.labelEn.slice(0, 160),
    action: 'role_template_updated',
    previousRole: roleDef.id,
    newRole: roleDef.id,
    summary: `Updated default permissions for ${roleDef.labelEn} (${cleanPerms.length} permissions).`.slice(0, 400),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `role_definitions/${roleDef.id}`);
  }
}

export async function fetchRoleAuditLogs(): Promise<RoleAuditLog[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'role_audit_logs'), orderBy('createdAt', 'desc'), limit(60))
    );
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<RoleAuditLog, 'id'>),
    }));
  } catch (error) {
    console.warn('Could not fetch role audit logs:', error);
    return [];
  }
}

export async function fetchAdminGrants(): Promise<Record<string, AdminGrantRecord>> {
  const map: Record<string, AdminGrantRecord> = {};
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(100)));
    snap.forEach((d) => {
      const data = d.data() as Partial<AdminGrantRecord>;
      const role: UserRole =
        data.role && ALL_USER_ROLES.includes(data.role) ? data.role : 'editor';
      map[d.id] = {
        uid: d.id,
        email: data.email || '',
        displayName: data.displayName || '',
        role,
        permissions: getEffectivePermissions(role, data.permissions),
        status: data.status === 'suspended' ? 'suspended' : 'active',
        updatedAt: data.updatedAt,
      };
    });
  } catch (err) {
    console.warn('Could not fetch admin grants:', err);
  }
  return map;
}

export async function updateUserRoleAndPermissions(
  actor: { uid: string; email: string },
  target: UserProfile,
  newRole: UserRole,
  permissions: PermissionKey[],
  newStatus: AccountStatus,
  actionType: RoleAuditLog['action'] = 'role_updated'
): Promise<void> {
  if (
    target.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
    (newRole !== 'super_admin' || newStatus === 'suspended')
  ) {
    throw new Error('The primary bootstrapped Super Administrator cannot be demoted or suspended.');
  }

  const cleanPerms = isStaffRole(newRole)
    ? getEffectivePermissions(newRole, permissions).slice(0, 20)
    : [];
  const batch = writeBatch(db);

  const profileUpdate: Record<string, unknown> = {
    role: newRole,
    permissions: cleanPerms,
    status: newStatus,
    updatedAt: serverTimestamp(),
  };
  batch.update(doc(db, 'user_profiles', target.uid), profileUpdate);

  if (isStaffRole(newRole)) {
    batch.set(doc(db, 'admins', target.uid), {
      uid: target.uid.slice(0, 128),
      email: target.email.slice(0, 160),
      displayName: (target.displayName || target.email.split('@')[0] || 'Staff').slice(0, 120),
      role: newRole,
      permissions: cleanPerms,
      status: newStatus,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.delete(doc(db, 'admins', target.uid));
  }

  const logId = makeLogId();
  const summary =
    actionType === 'status_updated'
      ? `Set account status to ${newStatus} for ${target.displayName} (${newRole}).`
      : actionType === 'permissions_updated'
        ? `Updated custom permissions (${cleanPerms.length}) for ${target.displayName} (${newRole}).`
        : actionType === 'grant_removed'
          ? `Revoked staff privileges for ${target.displayName} (set to ${newRole}).`
          : `Changed role from ${target.role} to ${newRole} (${cleanPerms.length} permissions, ${newStatus}).`;

  batch.set(doc(db, 'role_audit_logs', logId), {
    id: logId,
    actorUid: actor.uid.slice(0, 128),
    actorEmail: (actor.email || 'admin@local').slice(0, 160),
    targetUid: target.uid.slice(0, 128),
    targetEmail: target.email.slice(0, 160),
    action: actionType,
    previousRole: target.role,
    newRole,
    summary: summary.slice(0, 400),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `user_profiles/${target.uid}`);
  }
}

export async function updateBasicUserProfile(
  uid: string,
  fields: {
    displayName: string;
    phone?: string;
    age?: string;
    courseInterest?: string;
  }
): Promise<void> {
  const payload: Record<string, unknown> = {
    displayName: fields.displayName.trim().slice(0, 120),
    updatedAt: serverTimestamp(),
  };
  if (typeof fields.phone === 'string') {
    payload.phone = fields.phone.trim().slice(0, 40);
  }
  if (typeof fields.age === 'string') {
    payload.age = fields.age.trim().slice(0, 10);
  }
  if (typeof fields.courseInterest === 'string') {
    payload.courseInterest = fields.courseInterest.trim().slice(0, 120);
  }

  try {
    await updateDoc(doc(db, 'user_profiles', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `user_profiles/${uid}`);
  }
}
