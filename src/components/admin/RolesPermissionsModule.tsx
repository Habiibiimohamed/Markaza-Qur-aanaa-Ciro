import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  History,
  Lock,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  UserCog,
  Users,
} from 'lucide-react';
import {
  AccountStatus,
  AdminGrantRecord,
  Language,
  PermissionKey,
  RoleAuditLog,
  RoleDefinition,
  UserProfile,
  UserRole,
} from '../../types';
import {
  ALL_PERMISSIONS,
  ALL_USER_ROLES,
  DEFAULT_ROLE_DEFINITIONS,
  getEffectivePermissions,
  getRoleBadgeTone,
  isAdminTierRole,
  isStaffRole,
} from '../../data/rbac';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../../lib/firebase';
import {
  fetchAdminGrants,
  fetchRoleAuditLogs,
  fetchRoleDefinitions,
  saveRoleDefinition,
  updateBasicUserProfile,
  updateUserRoleAndPermissions,
} from '../../lib/rbacService';
import {
  EmptyState,
  KpiCard,
  ModalDialog,
  SearchInput,
  SectionHeader,
  StatusBadge,
} from './AdminShared';

interface RolesPermissionsModuleProps {
  lang: Language;
  actor: { uid: string; email: string };
  actorIsSuperAdmin: boolean;
  userProfiles: UserProfile[];
  onRefresh: (syncPublic?: boolean) => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

const PERM_GROUPS: { key: 'core' | 'academics' | 'content' | 'operations' | 'governance'; en: string; om: string }[] = [
  { key: 'core', en: 'Core & Basic Data', om: 'Bu’uuraa fi Daataa Jalqabaa' },
  { key: 'academics', en: 'Academics & Students', om: 'Barnoota fi Barattoota' },
  { key: 'content', en: 'Content & Media', om: 'Qabiyyee fi Miidiyaa' },
  { key: 'operations', en: 'Operations & Finance', om: 'Hojii fi Faayinaansii' },
  { key: 'governance', en: 'Governance & Security', om: 'Bulchiinsa fi Nageenya' },
];

export const RolesPermissionsModule: React.FC<RolesPermissionsModuleProps> = ({
  lang,
  actor,
  actorIsSuperAdmin,
  userProfiles,
  onRefresh,
  onNotify,
}) => {
  const isOm = lang === 'om';
  const [tab, setTab] = useState<'users' | 'matrix' | 'audit'>('users');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');

  const [roleDefs, setRoleDefs] = useState<Record<UserRole, RoleDefinition>>(DEFAULT_ROLE_DEFINITIONS);
  const [grants, setGrants] = useState<Record<string, AdminGrantRecord>>({});
  const [auditLogs, setAuditLogs] = useState<RoleAuditLog[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(false);

  // Editing user modal state
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [draftRole, setDraftRole] = useState<UserRole>('student');
  const [draftPerms, setDraftPerms] = useState<PermissionKey[]>([]);
  const [draftStatus, setDraftStatus] = useState<AccountStatus>('active');
  const [draftName, setDraftName] = useState('');
  const [draftPhone, setDraftPhone] = useState('');
  const [draftAge, setDraftAge] = useState('');
  const [draftCourse, setDraftCourse] = useState('');
  const [savingUser, setSavingUser] = useState(false);

  // Saving role template
  const [savingRoleId, setSavingRoleId] = useState<UserRole | null>(null);

  const loadRbacMeta = useCallback(async () => {
    setLoadingMeta(true);
    try {
      const [defs, grantMap, logs] = await Promise.all([
        fetchRoleDefinitions(),
        fetchAdminGrants(),
        fetchRoleAuditLogs(),
      ]);
      setRoleDefs(defs);
      setGrants(grantMap);
      setAuditLogs(logs);
    } finally {
      setLoadingMeta(false);
    }
  }, []);

  useEffect(() => {
    loadRbacMeta();
  }, [loadRbacMeta]);

  const enrichedUsers = useMemo(() => {
    return userProfiles.map((u) => {
      const g = grants[u.uid];
      const isOwner = u.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
      const effectiveRole: UserRole = isOwner ? 'super_admin' : g?.role || u.role || 'student';
      const effectiveStatus: AccountStatus = isOwner ? 'active' : g?.status || u.status || 'active';
      const effectivePerms = isOwner
        ? getEffectivePermissions('super_admin')
        : getEffectivePermissions(effectiveRole, g?.permissions ?? u.permissions);
      return {
        ...u,
        role: effectiveRole,
        status: effectiveStatus,
        permissions: effectivePerms,
        isOwner,
        hasGrantDoc: Boolean(g),
      };
    });
  }, [userProfiles, grants]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedUsers.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [enrichedUsers, search, roleFilter, statusFilter]);

  const counts = useMemo(() => {
    const staff = enrichedUsers.filter((u) => isStaffRole(u.role)).length;
    const admins = enrichedUsers.filter((u) => isAdminTierRole(u.role)).length;
    const suspended = enrichedUsers.filter((u) => u.status === 'suspended').length;
    const basicEditors = enrichedUsers.filter((u) =>
      (u.permissions || []).includes('edit_basic_data')
    ).length;
    return { total: enrichedUsers.length, staff, admins, suspended, basicEditors };
  }, [enrichedUsers]);

  const openEditUser = (u: (typeof enrichedUsers)[number]) => {
    setEditingUser(u);
    setDraftRole(u.role);
    setDraftPerms([...(u.permissions || [])]);
    setDraftStatus(u.status || 'active');
    setDraftName(u.displayName || '');
    setDraftPhone(u.phone || '');
    setDraftAge(u.age || '');
    setDraftCourse(u.courseInterest || '');
  };

  const handleRoleSelectInModal = (nextRole: UserRole) => {
    setDraftRole(nextRole);
    const templatePerms = roleDefs[nextRole]?.permissions || DEFAULT_ROLE_DEFINITIONS[nextRole].permissions;
    setDraftPerms(isStaffRole(nextRole) ? [...templatePerms] : []);
  };

  const toggleDraftPermission = (perm: PermissionKey) => {
    setDraftPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleSaveUserChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingUser(true);
    try {
      const isOwner = editingUser.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
      // Save basic profile info if changed
      if (
        draftName.trim() !== (editingUser.displayName || '') ||
        draftPhone.trim() !== (editingUser.phone || '') ||
        draftAge.trim() !== (editingUser.age || '') ||
        draftCourse.trim() !== (editingUser.courseInterest || '')
      ) {
        await updateBasicUserProfile(editingUser.uid, {
          displayName: draftName || editingUser.displayName,
          phone: draftPhone,
          age: draftAge,
          courseInterest: draftCourse,
        });
      }

      if (!isOwner) {
        const actionType =
          draftStatus !== (editingUser.status || 'active')
            ? 'status_updated'
            : !isStaffRole(draftRole) && isStaffRole(editingUser.role)
              ? 'grant_removed'
              : draftRole === editingUser.role
                ? 'permissions_updated'
                : 'role_updated';

        await updateUserRoleAndPermissions(
          actor,
          { ...editingUser, displayName: draftName.trim() || editingUser.displayName },
          draftRole,
          draftPerms,
          draftStatus,
          actionType
        );
      }

      onNotify(
        isOm
          ? `Gahee fi hayyamni ${draftName || editingUser.displayName} milkaa’inaan haaromfameera.`
          : `Updated access & basic data for ${draftName || editingUser.displayName}.`,
        'success'
      );
      setEditingUser(null);
      await Promise.all([onRefresh(false), loadRbacMeta()]);
    } catch (err) {
      onNotify(
        err instanceof Error
          ? err.message
          : isOm
            ? 'Gahee haaromsuun hin milkoofne.'
            : 'Failed to update role and permissions.',
        'error'
      );
    } finally {
      setSavingUser(false);
    }
  };

  const toggleMatrixPermission = (roleId: UserRole, perm: PermissionKey) => {
    if (isAdminTierRole(roleId) && roleId === 'super_admin') return;
    setRoleDefs((prev) => {
      const current = prev[roleId];
      const nextPerms = current.permissions.includes(perm)
        ? current.permissions.filter((p) => p !== perm)
        : [...current.permissions, perm];
      return {
        ...prev,
        [roleId]: { ...current, permissions: nextPerms },
      };
    });
  };

  const handleSaveRoleTemplate = async (roleId: UserRole) => {
    setSavingRoleId(roleId);
    try {
      await saveRoleDefinition(actor, roleDefs[roleId]);
      onNotify(
        isOm
          ? `Qindaa’inni gahee ${roleDefs[roleId].labelOm} Firestore irratti olkaa’ameera.`
          : `Saved default permission template for ${roleDefs[roleId].labelEn}.`,
        'success'
      );
      await loadRbacMeta();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save role template.', 'error');
    } finally {
      setSavingRoleId(null);
    }
  };

  const formatLogDate = (value: unknown): string => {
    if (!value) return '—';
    if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
      return (value as { toDate: () => Date }).toDate().toLocaleString();
    }
    return String(value);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title={isOm ? 'Gahee fi Hayyama (RBAC)' : 'Roles & Permissions'}
        subtitle={
          isOm
            ? 'Gahee Firebase Auth, hayyama bal’aa (daataa bu’uuraa gulaaluu dabalatee), akkaawuntii dhaabuu fi galmee odiitii.'
            : 'Control Firebase RBAC grants, granular permissions (including Edit Basic Data), account status, and audit logs.'
        }
        actions={
          <button
            type="button"
            disabled={loadingMeta}
            onClick={() => {
              onRefresh(false);
              loadRbacMeta();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#0B2545] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loadingMeta ? 'animate-spin' : ''}`} />
            {isOm ? 'Haaromsi' : 'Refresh'}
          </button>
        }
      />

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label={isOm ? 'Akkaawuntii Waliigalaa' : 'Total Accounts'}
          value={counts.total}
          sublabel={isOm ? 'Firebase Profiles' : 'Synced with Firestore'}
          icon={<Users className="w-5 h-5" />}
          accent="navy"
        />
        <KpiCard
          label={isOm ? 'Hojjettoota & Bulchitoota' : 'Staff & Admins'}
          value={counts.staff}
          sublabel={`${counts.admins} ${isOm ? 'Admin olaanaa' : 'admin-tier'}`}
          icon={<ShieldCheck className="w-5 h-5" />}
          accent="gold"
        />
        <KpiCard
          label={isOm ? 'Hayyama Daataa Bu’uuraa' : 'Basic Data Editors'}
          value={counts.basicEditors}
          sublabel={isOm ? 'edit_basic_data' : 'edit_basic_data grant'}
          icon={<UserCog className="w-5 h-5" />}
          accent="emerald"
        />
        <KpiCard
          label={isOm ? 'Kan Dhaabaman' : 'Suspended'}
          value={counts.suspended}
          sublabel={isOm ? 'Cufamaa (Lockout)' : 'Access blocked in rules'}
          icon={<ShieldAlert className="w-5 h-5" />}
          accent={counts.suspended > 0 ? 'rose' : 'sky'}
        />
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl w-fit">
        {(
          [
            { id: 'users', om: 'Fayyadamtoota & Hayyama', en: 'Users & Access', icon: <UserCheck className="w-4 h-4" /> },
            { id: 'matrix', om: 'Gabatee Gahee (Matrix)', en: 'Role Permission Matrix', icon: <SlidersHorizontal className="w-4 h-4" /> },
            { id: 'audit', om: 'Galmee Odiitii', en: 'Audit Trail', icon: <History className="w-4 h-4" /> },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              tab === item.id
                ? 'bg-[#0B2545] text-[#E5C97B]'
                : 'text-slate-600 hover:bg-[#F2F5F9] hover:text-[#0B2545]'
            }`}
          >
            {item.icon}
            {isOm ? item.om : item.en}
          </button>
        ))}
      </div>

      {/* TAB 1: USERS & ACCESS */}
      {tab === 'users' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-3">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={isOm ? 'Maqaa, imeelii ykn gaheen barbaadi...' : 'Search by name, email, or role...'}
              className="flex-1"
            />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-800"
            >
              <option value="all">{isOm ? 'Gahee Hunda' : 'All Roles'}</option>
              {ALL_USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {isOm ? roleDefs[r].labelOm : roleDefs[r].labelEn}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | AccountStatus)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-800"
            >
              <option value="all">{isOm ? 'Haala Hunda' : 'All Statuses'}</option>
              <option value="active">{isOm ? 'Hojjataa (Active)' : 'Active'}</option>
              <option value="suspended">{isOm ? 'Dhaabamaa (Suspended)' : 'Suspended'}</option>
            </select>
          </div>

          {filteredUsers.length === 0 ? (
            <EmptyState
              icon={<Users className="w-6 h-6" />}
              title={isOm ? 'Fayyadamaan hin argamne' : 'No matching accounts'}
              description={
                isOm
                  ? 'Akkaawuntii haaraan yeroo galmaa’u asitti mul’ata.'
                  : 'Try clearing your filters or ask users to sign in via the Account Portal (#/auth).'
              }
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F2F5F9] border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">{isOm ? 'Fayyadamaa' : 'Account'}</th>
                      <th className="px-4 py-3">{isOm ? 'Gahee' : 'Role'}</th>
                      <th className="px-4 py-3">{isOm ? 'Hayyama' : 'Permissions'}</th>
                      <th className="px-4 py-3">{isOm ? 'Haala' : 'Status'}</th>
                      <th className="px-4 py-3 text-right">{isOm ? 'Bulchiinsa' : 'Manage'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((u) => {
                      const canEditThisUser = actorIsSuperAdmin || u.role !== 'super_admin';
                      const hasBasicEdit = (u.permissions || []).includes('edit_basic_data');
                      return (
                        <tr key={u.uid} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#0B2545] flex items-center gap-1.5">
                              {u.displayName}
                              {u.isOwner && (
                                <span title="Primary Owner">
                                  <Lock className="w-3.5 h-3.5 text-[#A68432]" />
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-slate-500">{u.email}</p>
                            {u.phone && <p className="text-[11px] text-slate-400">{u.phone}</p>}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge
                              label={isOm ? roleDefs[u.role].labelOm : roleDefs[u.role].labelEn}
                              tone={getRoleBadgeTone(u.role)}
                            />
                          </td>
                          <td className="px-4 py-3">
                            {isStaffRole(u.role) ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-semibold text-slate-700">
                                  {(u.permissions || []).length}/{ALL_PERMISSIONS.length}
                                </span>
                                {hasBasicEdit && (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    {isOm ? 'Daataa Bu’uuraa' : 'Basic Data'}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">
                                {isOm ? 'Portaala dhuunfaa' : 'Portal only'}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge
                              label={u.status === 'suspended' ? (isOm ? 'Dhaabame' : 'Suspended') : (isOm ? 'Hojjataa' : 'Active')}
                              tone={u.status === 'suspended' ? 'rose' : 'emerald'}
                              dot
                            />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              disabled={!canEditThisUser}
                              onClick={() => openEditUser(u)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#F2F5F9] border border-slate-200 rounded-lg hover:border-[#C8A44D] disabled:opacity-40 cursor-pointer"
                            >
                              <UserCog className="w-3.5 h-3.5" />
                              {isOm ? 'Gulaali' : 'Edit Access'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ROLE PERMISSION MATRIX */}
      {tab === 'matrix' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-[#0B2545]/5 border border-[#0B2545]/15 text-xs text-slate-700 leading-relaxed">
            {isOm
              ? 'Gabatee kana keessatti hayyama idilee gahee tokkoon tokkoo (fakkeenyaaf Edit Basic Data, Admissions, Finance, CMS) sirreessaa Firestore irratti olkaa’aa. Super Admin yeroo hunda hayyama guutuu qaba.'
              : 'Configure default permissions for each role template below—including Edit Basic Data, Admissions, Finance, and CMS—and save them to Firestore. Super Administrator always retains full access.'}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {ALL_USER_ROLES.map((roleId) => {
              const def = roleDefs[roleId];
              const locked = roleId === 'super_admin' || !def.isStaff;
              return (
                <div
                  key={roleId}
                  className="bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden"
                >
                  <div className="p-4 bg-[#F2F5F9] border-b border-slate-200 flex items-start justify-between gap-2">
                    <div>
                      <StatusBadge label={isOm ? def.labelOm : def.labelEn} tone={getRoleBadgeTone(roleId)} />
                      <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                        {isOm ? def.descriptionOm : def.descriptionEn}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 flex-1 space-y-3">
                    {!def.isStaff ? (
                      <p className="text-xs text-slate-500 italic">
                        {isOm
                          ? 'Gaheen kun daashboordii bulchiinsaa hin seenu; portaala barataa/maatii qofa fayyadama.'
                          : 'End-user portal role only. Cannot access the Admin Console or edit institutional records.'}
                      </p>
                    ) : (
                      PERM_GROUPS.map((group) => {
                        const items = ALL_PERMISSIONS.filter((p) => p.group === group.key);
                        return (
                          <div key={group.key} className="space-y-1.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              {isOm ? group.om : group.en}
                            </p>
                            {items.map((perm) => {
                              const checked = def.permissions.includes(perm.key);
                              return (
                                <label
                                  key={perm.key}
                                  className={`flex items-start gap-2 text-xs p-1.5 rounded-md ${
                                    locked ? 'opacity-70' : 'hover:bg-slate-50 cursor-pointer'
                                  } ${perm.key === 'edit_basic_data' ? 'bg-emerald-50/70 border border-emerald-200/70' : ''}`}
                                >
                                  <input
                                    type="checkbox"
                                    disabled={locked}
                                    checked={checked}
                                    onChange={() => toggleMatrixPermission(roleId, perm.key)}
                                    className="mt-0.5 rounded border-slate-300 text-[#0B2545] focus:ring-[#C8A44D]"
                                  />
                                  <span className="leading-tight">
                                    <strong className="text-slate-800">
                                      {isOm ? perm.labelOm : perm.labelEn}
                                    </strong>
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        );
                      })
                    )}
                  </div>

                  {def.isStaff && roleId !== 'super_admin' && (
                    <div className="p-3 border-t border-slate-200 bg-slate-50 flex justify-end">
                      <button
                        type="button"
                        disabled={savingRoleId === roleId}
                        onClick={() => handleSaveRoleTemplate(roleId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0B2545] text-white rounded-lg hover:bg-[#071A33] disabled:opacity-50 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5 text-[#E5C97B]" />
                        {savingRoleId === roleId
                          ? isOm ? 'Olkaa’amaa...' : 'Saving...'
                          : isOm ? 'Template Olkaa’i' : 'Save Template'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: AUDIT TRAIL */}
      {tab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 bg-[#F2F5F9] border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#0B2545]" />
              <h3 className="text-sm font-bold text-[#0B2545]">
                {isOm ? 'Galmee Jijjiirama Gahee (Hin Haqamu)' : 'Immutable RBAC Audit Log'}
              </h3>
            </div>
            <span className="text-xs text-slate-500">{auditLogs.length} entries</span>
          </div>
          {auditLogs.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              {isOm
                ? 'Ammayyuu jijjiiramni gahee hin galmaa’in.'
                : 'No role or permission changes recorded yet.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <div key={log.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="space-y-0.5">
                    <p className="font-semibold text-[#0B2545]">{log.summary}</p>
                    <p className="text-slate-500">
                      <span className="font-mono">{log.actorEmail}</span> →{' '}
                      <span className="font-mono">{log.targetEmail}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge
                      label={log.action.replace(/_/g, ' ')}
                      tone={log.action === 'status_updated' ? 'amber' : log.action === 'grant_removed' ? 'rose' : 'navy'}
                    />
                    <span className="text-[11px] text-slate-400">{formatLogDate(log.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* EDIT USER ACCESS & BASIC DATA MODAL */}
      <ModalDialog
        open={Boolean(editingUser)}
        title={isOm ? 'Gahee, Hayyama fi Daataa Bu’uuraa Gulaali' : 'Edit User Role, Permissions & Basic Data'}
        subtitle={editingUser ? `${editingUser.displayName} · ${editingUser.email}` : ''}
        maxWidth="max-w-3xl"
        onClose={() => !savingUser && setEditingUser(null)}
      >
        {editingUser && (
          <form onSubmit={handleSaveUserChanges} className="space-y-6">
            {/* Basic Profile Data Section */}
            <div className="space-y-3 p-4 rounded-xl bg-[#F2F5F9] border border-slate-200">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B2545]">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                {isOm ? 'Odeeffannoo Bu’uuraa Fayyadamaa' : 'Basic Profile Information'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-xs space-y-1">
                  <span className="font-semibold text-slate-700">{isOm ? 'Maqaa Guutuu' : 'Full Name'}</span>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="text-xs space-y-1">
                  <span className="font-semibold text-slate-700">{isOm ? 'Bilbila' : 'Phone'}</span>
                  <input
                    type="text"
                    maxLength={40}
                    value={draftPhone}
                    onChange={(e) => setDraftPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="text-xs space-y-1">
                  <span className="font-semibold text-slate-700">{isOm ? 'Umurii' : 'Age'}</span>
                  <input
                    type="text"
                    maxLength={10}
                    value={draftAge}
                    onChange={(e) => setDraftAge(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="text-xs space-y-1">
                  <span className="font-semibold text-slate-700">{isOm ? 'Fedhii Sagantaa' : 'Course Interest'}</span>
                  <input
                    type="text"
                    maxLength={120}
                    value={draftCourse}
                    onChange={(e) => setDraftCourse(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                  />
                </label>
              </div>
            </div>

            {/* Role & Account Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-xs space-y-1.5">
                <span className="font-bold text-[#0B2545]">{isOm ? 'Gahee Sirnaa (Role)' : 'Assigned Role'}</span>
                <select
                  disabled={editingUser.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()}
                  value={draftRole}
                  onChange={(e) => handleRoleSelectInModal(e.target.value as UserRole)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-medium"
                >
                  {ALL_USER_ROLES.filter((r) => actorIsSuperAdmin || r !== 'super_admin').map((r) => (
                    <option key={r} value={r}>
                      {isOm ? roleDefs[r].labelOm : roleDefs[r].labelEn}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs space-y-1.5">
                <span className="font-bold text-[#0B2545]">{isOm ? 'Haala Akkaawuntii' : 'Account Status'}</span>
                <select
                  disabled={editingUser.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()}
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value as AccountStatus)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-medium"
                >
                  <option value="active">{isOm ? 'Hojjataa (Active)' : 'Active (Access Enabled)'}</option>
                  <option value="suspended">{isOm ? 'Dhaabamaa (Suspended — Lockout)' : 'Suspended (Instant Rules Lockout)'}</option>
                </select>
              </label>
            </div>

            {/* Granular Permissions */}
            {isStaffRole(draftRole) && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[#0B2545]">
                    {isOm ? 'Hayyama Bal’aa (Granular Permissions)' : 'Granular Permissions'}
                  </h4>
                  <span className="text-xs text-slate-500">
                    {draftPerms.length}/{ALL_PERMISSIONS.length} {isOm ? 'filatame' : 'granted'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {ALL_PERMISSIONS.map((perm) => {
                    const locked = isAdminTierRole(draftRole) && draftRole === 'super_admin';
                    const checked = locked || draftPerms.includes(perm.key);
                    return (
                      <label
                        key={perm.key}
                        className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs ${
                          perm.key === 'edit_basic_data'
                            ? 'bg-emerald-50 border-emerald-300'
                            : checked
                              ? 'bg-[#0B2545]/5 border-[#0B2545]/30'
                              : 'bg-white border-slate-200'
                        } ${locked ? 'opacity-75' : 'cursor-pointer hover:border-[#C8A44D]'}`}
                      >
                        <input
                          type="checkbox"
                          disabled={locked}
                          checked={checked}
                          onChange={() => toggleDraftPermission(perm.key)}
                          className="mt-0.5 rounded border-slate-300 text-[#0B2545]"
                        />
                        <span className="space-y-0.5">
                          <span className="block font-bold text-[#0B2545]">
                            {isOm ? perm.labelOm : perm.labelEn}
                          </span>
                          <span className="block text-[11px] text-slate-500 leading-snug">
                            {isOm ? perm.descriptionOm : perm.descriptionEn}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={savingUser}
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                {isOm ? 'Haqi' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={savingUser}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33] disabled:opacity-50"
              >
                <Save className="w-4 h-4 text-[#E5C97B]" />
                {savingUser
                  ? isOm ? 'Olkaa’amaa...' : 'Saving...'
                  : isOm ? 'Jijjiirama Olkaa’i' : 'Save Access & Profile'}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </div>
  );
};
