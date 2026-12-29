import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Copy,
  Database,
  Download,
  Globe,
  Layers,
  MapPin,
  Phone,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import {
  ROLLOUT_ROADMAP,
  TENANT_BRANCHES,
  TENANT_ORGANIZATIONS,
} from '../../data/multiTenantData';
import { MULTI_TENANT_POSTGRES_SCHEMA_SQL } from '../../docs/multiTenantPostgresSchema';
import { KpiCard, StatusBadge } from '../admin/AdminShared';

const CampusMap = lazy(() => import('../CampusMap'));

interface MultiTenantHubProps {
  selectedOrgId: string;
  selectedBranchId: string;
  onSelectOrg: (orgId: string) => void;
  onSelectBranch: (branchId: string) => void;
  liveCounts: {
    students: number;
    teachers: number;
    courses: number;
    admissions: number;
  };
  onOpenRegistration: () => void;
}

export const MultiTenantHub: React.FC<MultiTenantHubProps> = ({
  selectedOrgId,
  selectedBranchId,
  onSelectOrg,
  onSelectBranch,
  liveCounts,
  onOpenRegistration,
}) => {
  const [subTab, setSubTab] = useState<'rollup' | 'branches' | 'schema' | 'roadmap'>('rollup');
  const [copiedSql, setCopiedSql] = useState(false);

  const visibleBranches = useMemo(
    () =>
      selectedOrgId === 'all'
        ? TENANT_BRANCHES
        : TENANT_BRANCHES.filter((b) => b.organizationId === selectedOrgId),
    [selectedOrgId]
  );

  const activeBranch = TENANT_BRANCHES.find((b) => b.id === selectedBranchId) || null;

  const handleCopySql = () => {
    navigator.clipboard?.writeText(MULTI_TENANT_POSTGRES_SCHEMA_SQL);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  const handleDownloadSql = () => {
    const blob = new Blob([MULTI_TENANT_POSTGRES_SCHEMA_SQL], { type: 'text/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'markaza_multi_tenant_postgres_rls.sql';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Context Switcher Bar */}
      <div className="bg-[#0B2545] text-white rounded-xl p-4 sm:p-5 border border-[#C8A44D]/40 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src="/assets/aistudio/loog_6003b99d.jpg"
            alt="Al-Furqan Logo"
            className="w-11 h-11 rounded-full object-cover ring-2 ring-[#C8A44D]"
          />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#E5C97B]">
              Multi-Tenant Interactive Prototype
            </p>
            <h3 className="text-lg font-bold">Organization &amp; Branch Architecture</h3>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedOrgId}
            onChange={(e) => {
              onSelectOrg(e.target.value);
              onSelectBranch('all');
            }}
            className="px-3 py-2 text-xs font-semibold bg-white/10 text-white border border-white/25 rounded-lg"
          >
            <option value="all" className="text-slate-900">All Organizations (Roll-Up)</option>
            {TENANT_ORGANIZATIONS.map((o) => (
              <option key={o.id} value={o.id} className="text-slate-900">
                {o.name}
              </option>
            ))}
          </select>
          <select
            value={selectedBranchId}
            onChange={(e) => onSelectBranch(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-white/10 text-white border border-white/25 rounded-lg"
          >
            <option value="all" className="text-slate-900">All Branches ({visibleBranches.length})</option>
            {visibleBranches.map((b) => (
              <option key={b.id} value={b.id} className="text-slate-900">
                {b.name} ({b.code})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onOpenRegistration}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#C8A44D] text-[#071A33] rounded-lg hover:bg-[#E5C97B]"
          >
            <UserPlus className="w-3.5 h-3.5" />
            New Onboarding
          </button>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-xl gap-1">
        {(
          [
            { id: 'rollup', label: 'Roll-Up Dashboard', icon: <Layers className="w-3.5 h-3.5" /> },
            { id: 'branches', label: 'Branches Directory', icon: <Building2 className="w-3.5 h-3.5" /> },
            { id: 'schema', label: 'PostgreSQL Schema & RLS', icon: <Database className="w-3.5 h-3.5" /> },
            { id: 'roadmap', label: 'Rollout Roadmap', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg ${
              subTab === t.id ? 'bg-[#0B2545] text-white' : 'text-slate-700 hover:bg-white'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'rollup' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Active Branches"
              value={activeBranch ? 1 : visibleBranches.length}
              sublabel={activeBranch ? activeBranch.timezone : 'Multi-timezone network'}
              icon={<Building2 className="w-5 h-5" />}
              accent="navy"
            />
            <KpiCard
              label="Live Students"
              value={liveCounts.students}
              sublabel="Real Firestore records"
              icon={<Globe className="w-5 h-5" />}
              accent="gold"
            />
            <KpiCard
              label="Faculty Profiles"
              value={liveCounts.teachers}
              sublabel="Cross-branch eligible"
              icon={<ShieldCheck className="w-5 h-5" />}
              accent="emerald"
            />
            <KpiCard
              label="Admissions Pipeline"
              value={liveCounts.admissions}
              sublabel={`${liveCounts.courses} courses configured`}
              icon={<Layers className="w-5 h-5" />}
              accent="sky"
            />
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h4 className="text-sm font-bold text-[#0B2545] mb-3">
              Tenant Context Isolation Preview
            </h4>
            <p className="text-xs text-slate-600 mb-4">
              Every query in the production PostgreSQL blueprint is scoped by <code className="bg-slate-100 px-1 rounded">organization_id</code> and optionally <code className="bg-slate-100 px-1 rounded">branch_id</code> via Row-Level Security. Currently viewing:{' '}
              <strong>
                {activeBranch
                  ? `${activeBranch.name} (${activeBranch.code})`
                  : selectedOrgId === 'all'
                  ? 'All Organizations Roll-Up'
                  : TENANT_ORGANIZATIONS.find((o) => o.id === selectedOrgId)?.name}
              </strong>.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {TENANT_ORGANIZATIONS.map((org) => (
                <div key={org.id} className="p-4 rounded-xl bg-[#F2F5F9] border border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-[#0B2545]">{org.name}</p>
                    <p className="text-slate-500">{org.domain}</p>
                  </div>
                  <div className="text-right">
                    <StatusBadge label={org.defaultCurrency} tone="gold" />
                    <p className="text-[11px] text-slate-500 mt-1 uppercase">Lang: {org.defaultLanguage}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'branches' && (
        <div className="space-y-5">
          <Suspense
            fallback={
              <div className="h-[340px] rounded-xl border border-slate-200 bg-[#F2F5F9] flex items-center justify-center text-xs text-slate-600">
                Loading interactive branch map...
              </div>
            }
          >
            <CampusMap
              branches={visibleBranches}
              selectedBranchId={selectedBranchId}
              onSelectBranch={onSelectBranch}
              heightClass="h-[340px]"
            />
          </Suspense>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleBranches.map((b) => (
              <div key={b.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-[#A68432] uppercase">{b.code}</span>
                    <h4 className="text-base font-bold text-[#0B2545]">{b.name}</h4>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5" />
                      {b.city}, {b.country}
                    </p>
                  </div>
                  <StatusBadge label={b.mode} tone={b.mode === 'Online' ? 'navy' : 'emerald'} />
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs bg-[#F2F5F9] p-3 rounded-lg">
                  <div>
                    <span className="text-slate-500 block">Timezone</span>
                    <span className="font-semibold text-[#0B2545]">{b.timezone}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Default Currency</span>
                    <span className="font-semibold text-[#0B2545]">{b.currency}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500 block">Calendar Systems</span>
                    <span className="font-semibold text-[#0B2545]">{b.calendarSystem}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <span className="text-slate-500 inline-flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {b.phone}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectBranch(b.id)}
                    className="font-semibold text-[#0B2545] hover:text-[#C8A44D]"
                  >
                    Focus Branch →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'schema' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 bg-[#0B2545] text-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold">PostgreSQL Multi-Tenant Schema &amp; RLS Policies</h4>
              <p className="text-[11px] text-[#E5C97B]">
                Tenancy · Identity &amp; RBAC · Academics &amp; Content · Operations · Invoices · Hifz Logs · Audit
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 rounded-lg"
              >
                <Copy className="w-3.5 h-3.5" />
                {copiedSql ? 'Copied!' : 'Copy SQL'}
              </button>
              <button
                type="button"
                onClick={handleDownloadSql}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#C8A44D] text-[#071A33] rounded-lg"
              >
                <Download className="w-3.5 h-3.5" />
                Download .sql
              </button>
            </div>
          </div>
          <pre className="p-4 text-[11px] sm:text-xs font-mono bg-[#071A33] text-slate-200 overflow-x-auto max-h-[500px] leading-relaxed">
            {MULTI_TENANT_POSTGRES_SCHEMA_SQL}
          </pre>
        </div>
      )}

      {subTab === 'roadmap' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ROLLOUT_ROADMAP.map((item) => (
            <div key={item.phase} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-[#A68432] uppercase">{item.phase}</span>
                  <h4 className="text-base font-bold text-[#0B2545]">{item.title}</h4>
                </div>
                <StatusBadge
                  label={item.status}
                  tone={
                    item.status === 'Complete'
                      ? 'emerald'
                      : item.status === 'In Progress'
                      ? 'gold'
                      : 'slate'
                  }
                  dot
                />
              </div>
              <ul className="space-y-2 text-xs text-slate-700">
                {item.deliverables.map((d) => (
                  <li key={d} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0B2545] shrink-0 mt-0.5" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
