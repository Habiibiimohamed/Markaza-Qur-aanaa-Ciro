import React, { useMemo, useState } from 'react';
import {
  Bell,
  Check,
  Database,
  Lock,
  Palette,
  RefreshCw,
  Save,
  Trash2,
  User,
} from 'lucide-react';
import { AdminSettingsState } from '../../types';
import { saveAdminSettingsState } from '../../lib/adminConsoleService';
import { ConfirmModal, SectionHeader, StatusBadge } from './AdminShared';

type SettingsTab = 'profile' | 'security' | 'notifications' | 'system' | 'appearance';

interface AdminSettingsModuleProps {
  settings: AdminSettingsState;
  counts: {
    teachers: number;
    students: number;
    courses: number;
    books: number;
    liveSessions: number;
    videos: number;
    recordings: number;
    announcements: number;
    messages: number;
    admissions: number;
  };
  onRefresh: () => Promise<void>;
  onSeedDefaults: () => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

const ACCENT_HEX: Record<AdminSettingsState['appearance']['accent'], string> = {
  royal: '#0B2545',
  sapphire: '#1D4ED8',
  gold: '#C8A44D',
  emerald: '#047857',
};

export const AdminSettingsModule: React.FC<AdminSettingsModuleProps> = ({
  settings,
  counts,
  onRefresh,
  onSeedDefaults,
  onNotify,
}) => {
  const [tab, setTab] = useState<SettingsTab>('profile');
  const [draft, setDraft] = useState<AdminSettingsState>(settings);
  const [saving, setSaving] = useState(false);
  const [confirmClearCache, setConfirmClearCache] = useState(false);
  const [confirmSeed, setConfirmSeed] = useState(false);

  // Security password checklist state (client-side validation demo)
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });

  const pwChecks = useMemo(
    () => [
      { label: 'At least 8 characters', ok: pwForm.next.length >= 8 },
      { label: 'Contains an uppercase letter', ok: /[A-Z]/.test(pwForm.next) },
      { label: 'Contains a lowercase letter', ok: /[a-z]/.test(pwForm.next) },
      { label: 'Contains a number', ok: /\d/.test(pwForm.next) },
      { label: 'Matches confirmation password', ok: pwForm.next.length > 0 && pwForm.next === pwForm.confirm },
    ],
    [pwForm]
  );

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveAdminSettingsState(draft);
      onNotify('Admin preferences saved to Firestore.', 'success');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save preferences.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleClearCache = () => {
    try {
      localStorage.removeItem('markaza_cached_portal');
      sessionStorage.clear();
      onNotify('Browser cache cleared successfully.', 'success');
    } catch {
      onNotify('Could not clear local cache.', 'error');
    } finally {
      setConfirmClearCache(false);
    }
  };

  const handleSeed = async () => {
    setSaving(true);
    try {
      await onSeedDefaults();
      onNotify('Default portal content seeded into Firestore.', 'success');
      setConfirmSeed(false);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to seed defaults.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const tabs: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
    { id: 'profile', label: 'Profile', icon: <User className="w-4 h-4" /> },
    { id: 'security', label: 'Security', icon: <Lock className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
    { id: 'system', label: 'System', icon: <Database className="w-4 h-4" /> },
    { id: 'appearance', label: 'Appearance', icon: <Palette className="w-4 h-4" /> },
  ];

  const totalDocs = Object.values(counts).reduce((sum, n) => sum + n, 0);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Settings"
        subtitle="Manage profile details, security checks, notification toggles, system data, and appearance."
        actions={
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33] disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-[#E5C97B]" />
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        }
      />

      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-200/70 rounded-xl w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
              tab === t.id ? 'bg-[#0B2545] text-white' : 'text-slate-700 hover:bg-white'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        {tab === 'profile' && (
          <div className="space-y-4 max-w-2xl">
            <h3 className="text-base font-bold text-[#0B2545]">Administrator Profile</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Display Name</label>
                <input
                  type="text"
                  value={draft.profileName}
                  onChange={(e) => setDraft({ ...draft, profileName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={draft.profileEmail}
                  onChange={(e) => setDraft({ ...draft, profileEmail: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={draft.profilePhone}
                  onChange={(e) => setDraft({ ...draft, profilePhone: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Avatar URL</label>
                <input
                  type="url"
                  value={draft.avatarUrl}
                  onChange={(e) => setDraft({ ...draft, avatarUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bio</label>
              <textarea
                rows={3}
                value={draft.profileBio}
                onChange={(e) => setDraft({ ...draft, profileBio: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        )}

        {tab === 'security' && (
          <div className="space-y-4 max-w-xl">
            <h3 className="text-base font-bold text-[#0B2545]">Security &amp; Password Checklist</h3>
            <p className="text-xs text-slate-500">
              Your admin access is protected by verified Firebase Authentication. Use the password strength checker below before updating your Google/Firebase account password.
            </p>
            <div className="space-y-3">
              <input
                type="password"
                value={pwForm.current}
                onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })}
                placeholder="Current password"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="password"
                value={pwForm.next}
                onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })}
                placeholder="New password"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="password"
                value={pwForm.confirm}
                onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })}
                placeholder="Confirm new password"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <ul className="space-y-1.5 pt-2">
              {pwChecks.map((c) => (
                <li
                  key={c.label}
                  className={`flex items-center gap-2 text-xs font-medium ${
                    c.ok ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center ${
                      c.ok ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                  </span>
                  {c.label}
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === 'notifications' && (
          <div className="space-y-6 max-w-2xl">
            <div>
              <h3 className="text-base font-bold text-[#0B2545] mb-3">Email Notifications</h3>
              <div className="space-y-2.5">
                {(
                  [
                    ['newTeacher', 'New teacher profile added'],
                    ['newStudent', 'New student registration'],
                    ['newCourse', 'Course published or updated'],
                    ['liveSession', 'Live session scheduled'],
                    ['contactMessage', 'New contact inquiry received'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center justify-between p-3 bg-[#F2F5F9] rounded-lg cursor-pointer">
                    <span className="text-sm text-[#0B2545]">{label}</span>
                    <input
                      type="checkbox"
                      checked={draft.emailNotifs[key]}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          emailNotifs: { ...draft.emailNotifs, [key]: e.target.checked },
                        })
                      }
                      className="w-4 h-4 rounded border-slate-300"
                    />
                  </label>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0B2545] mb-3">In-App Alerts</h3>
              <div className="space-y-2.5">
                {(
                  [
                    ['liveSessionStarted', 'Live session goes live'],
                    ['newEnrollments', 'New admission approvals'],
                    ['systemAlerts', 'Firestore permission or sync alerts'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center justify-between p-3 bg-[#F2F5F9] rounded-lg cursor-pointer">
                    <span className="text-sm text-[#0B2545]">{label}</span>
                    <input
                      type="checkbox"
                      checked={draft.pushNotifs[key]}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          pushNotifs: { ...draft.pushNotifs, [key]: e.target.checked },
                        })
                      }
                      className="w-4 h-4 rounded border-slate-300"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'system' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="text-base font-bold text-[#0B2545]">Live Firestore Collection Counts</h3>
                <p className="text-xs text-slate-500">
                  Real counts fetched directly from your Firebase Firestore database ({totalDocs} loaded records).
                </p>
              </div>
              <StatusBadge label="Connected" tone="emerald" dot />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {Object.entries(counts).map(([key, val]) => (
                <div key={key} className="p-3 bg-[#F2F5F9] rounded-lg border border-slate-200">
                  <p className="text-[11px] uppercase font-semibold text-slate-500">{key}</p>
                  <p className="text-xl font-bold text-[#0B2545] tabular-nums mt-0.5">{val}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setConfirmSeed(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33]"
              >
                <RefreshCw className="w-4 h-4 text-[#E5C97B]" />
                Seed Default Portal Content
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearCache(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100"
              >
                <Trash2 className="w-4 h-4" />
                Clear Browser Cache
              </button>
            </div>
          </div>
        )}

        {tab === 'appearance' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-base font-bold text-[#0B2545]">Appearance Preferences</h3>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Theme Mode</label>
                <div className="flex gap-2">
                  {(['light', 'dark', 'system'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, appearance: { ...draft.appearance, themeMode: m } })
                      }
                      className={`px-3.5 py-2 text-xs font-semibold rounded-lg border capitalize ${
                        draft.appearance.themeMode === m
                          ? 'bg-[#0B2545] text-white border-[#0B2545]'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Accent Palette</label>
                <div className="flex flex-wrap gap-2">
                  {(['royal', 'sapphire', 'gold', 'emerald'] as const).map((acc) => (
                    <button
                      key={acc}
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, appearance: { ...draft.appearance, accent: acc } })
                      }
                      className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border capitalize ${
                        draft.appearance.accent === acc
                          ? 'border-[#0B2545] bg-[#F2F5F9] text-[#0B2545]'
                          : 'border-slate-300 text-slate-600'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full"
                        style={{ backgroundColor: ACCENT_HEX[acc] }}
                      />
                      {acc}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Font Size</label>
                  <select
                    value={draft.appearance.fontSize}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        appearance: {
                          ...draft.appearance,
                          fontSize: e.target.value as AdminSettingsState['appearance']['fontSize'],
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="small">Small</option>
                    <option value="medium">Medium</option>
                    <option value="large">Large</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sidebar Default</label>
                  <select
                    value={draft.appearance.sidebarStyle}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        appearance: {
                          ...draft.appearance,
                          sidebarStyle: e.target.value as AdminSettingsState['appearance']['sidebarStyle'],
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="expanded">Expanded</option>
                    <option value="collapsed">Collapsed</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Live Preview Box */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Live Dashboard Preview
              </p>
              <div
                className={`rounded-xl border overflow-hidden shadow-xs ${
                  draft.appearance.themeMode === 'dark'
                    ? 'bg-slate-900 border-slate-700 text-white'
                    : 'bg-[#F2F5F9] border-slate-200 text-slate-800'
                }`}
              >
                <div className="flex h-44">
                  <div
                    className={`${
                      draft.appearance.sidebarStyle === 'collapsed' ? 'w-12' : 'w-28'
                    } p-2.5 flex flex-col gap-1.5`}
                    style={{ backgroundColor: ACCENT_HEX[draft.appearance.accent] }}
                  >
                    <div className="h-3 rounded bg-white/30" />
                    <div className="h-2 rounded bg-white/20 mt-2" />
                    <div className="h-2 rounded bg-white/20" />
                    <div className="h-2 rounded bg-white/20" />
                  </div>
                  <div className="flex-1 p-3 space-y-2.5">
                    <div className="h-5 rounded bg-white/80 dark:bg-slate-800 border border-slate-200/60" />
                    <div className="grid grid-cols-3 gap-2">
                      <div className="h-12 rounded bg-white border border-slate-200" />
                      <div className="h-12 rounded bg-white border border-slate-200" />
                      <div className="h-12 rounded bg-white border border-slate-200" />
                    </div>
                    <div className="h-14 rounded bg-white border border-slate-200" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmClearCache}
        title="Clear Browser Cache?"
        description="This clears local portal cache entries in this browser without deleting Firestore records."
        confirmLabel="Clear Cache"
        destructive
        onCancel={() => setConfirmClearCache(false)}
        onConfirm={handleClearCache}
      />

      <ConfirmModal
        open={confirmSeed}
        title="Seed Default Content?"
        description="Populate default bilingual programs, teachers, library items, and FAQs into Firestore."
        confirmLabel="Seed Defaults"
        busy={saving}
        onCancel={() => setConfirmSeed(false)}
        onConfirm={handleSeed}
      />
    </div>
  );
};
