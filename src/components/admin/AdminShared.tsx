import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Search, X } from 'lucide-react';

export interface KpiCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
  accent?: 'navy' | 'gold' | 'emerald' | 'amber' | 'rose' | 'sky';
  onClick?: () => void;
}

const ACCENT_MAP: Record<NonNullable<KpiCardProps['accent']>, string> = {
  navy: 'bg-[#0B2545] text-[#E5C97B]',
  gold: 'bg-[#C8A44D]/15 text-[#8A6D23] border border-[#C8A44D]/35',
  emerald: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  amber: 'bg-amber-50 text-amber-700 border border-amber-200',
  rose: 'bg-rose-50 text-rose-700 border border-rose-200',
  sky: 'bg-sky-50 text-sky-700 border border-sky-200',
};

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  sublabel,
  icon,
  accent = 'navy',
  onClick,
}) => {
  const interactive = Boolean(onClick);
  return (
    <div
      onClick={onClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      className={`bg-white border border-slate-200 rounded-xl p-4 sm:p-5 transition-all ${
        interactive
          ? 'cursor-pointer hover:border-[#C8A44D] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#C8A44D]/40'
          : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
            {label}
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#0B2545] tabular-nums">
            {value}
          </p>
          {sublabel && <p className="mt-1 text-xs text-slate-500 truncate">{sublabel}</p>}
        </div>
        <div
          className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${ACCENT_MAP[accent]}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
};

export type BadgeTone = 'navy' | 'gold' | 'emerald' | 'amber' | 'rose' | 'slate';

const BADGE_STYLES: Record<BadgeTone, string> = {
  navy: 'bg-[#0B2545]/10 text-[#0B2545] border-[#0B2545]/20',
  gold: 'bg-[#C8A44D]/15 text-[#7A5E19] border-[#C8A44D]/40',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  slate: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const StatusBadge: React.FC<{
  label: string;
  tone?: BadgeTone;
  dot?: boolean;
}> = ({ label, tone = 'slate', dot = false }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide border rounded-md whitespace-nowrap ${BADGE_STYLES[tone]}`}
  >
    {dot && (
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          tone === 'emerald'
            ? 'bg-emerald-500'
            : tone === 'rose'
            ? 'bg-rose-500'
            : tone === 'amber'
            ? 'bg-amber-500'
            : tone === 'gold'
            ? 'bg-[#C8A44D]'
            : 'bg-[#0B2545]'
        }`}
      />
    )}
    {label}
  </span>
);

export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
    <div className="min-w-0">
      <h2 className="text-xl sm:text-2xl font-bold text-[#0B2545] tracking-tight">{title}</h2>
      {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
  </div>
);

export const SearchInput: React.FC<{
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}> = ({ value, onChange, placeholder = 'Search...', className = '' }) => (
  <div className={`relative ${className}`}>
    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0B2545] focus:ring-2 focus:ring-[#0B2545]/10"
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange('')}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
        aria-label="Clear search"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    )}
  </div>
);

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="bg-white border border-dashed border-slate-300 rounded-xl py-12 px-6 text-center">
    <div className="w-12 h-12 mx-auto rounded-xl bg-[#F2F5F9] text-[#0B2545] flex items-center justify-center mb-3">
      {icon}
    </div>
    <h3 className="text-base font-semibold text-[#0B2545]">{title}</h3>
    <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">{description}</p>
    {action && <div className="mt-4 flex justify-center">{action}</div>}
  </div>
);

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071A33]/60 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="p-6">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                destructive ? 'bg-rose-50 text-rose-600' : 'bg-[#0B2545]/10 text-[#0B2545]'
              }`}
            >
              {destructive ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <Info className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0B2545]">{title}</h3>
              <p className="text-sm text-slate-600 mt-1">{description}</p>
            </div>
          </div>
        </div>
        <div className="px-6 py-3.5 bg-[#F2F5F9] border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-semibold text-white rounded-lg disabled:opacity-50 ${
              destructive
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-[#0B2545] hover:bg-[#071A33]'
            }`}
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const ModalDialog: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, title, subtitle, maxWidth = 'max-w-2xl', onClose, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#071A33]/60 backdrop-blur-xs">
      <div
        className={`w-full ${maxWidth} max-h-[92vh] flex flex-col bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden`}
      >
        <div className="px-5 py-4 bg-[#0B2545] text-white flex items-start justify-between gap-4 border-b border-[#C8A44D]/40">
          <div>
            <h3 className="text-base sm:text-lg font-bold">{title}</h3>
            {subtitle && <p className="text-xs text-slate-300 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );
};

export const SlideOverDrawer: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, title, subtitle, onClose, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#071A33]/55 backdrop-blur-xs">
      <div className="w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="px-6 py-4 bg-[#0B2545] text-white flex items-start justify-between gap-3 border-b border-[#C8A44D]/40">
          <div className="min-w-0">
            <h3 className="text-lg font-bold truncate">{title}</h3>
            {subtitle && <p className="text-xs text-[#E5C97B] mt-0.5 truncate">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 shrink-0"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
};

export const InlineNotice: React.FC<{
  tone: 'success' | 'error' | 'info';
  message: string;
  onDismiss?: () => void;
}> = ({ tone, message, onDismiss }) => {
  if (!message) return null;
  const styles =
    tone === 'success'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
      : tone === 'error'
      ? 'bg-rose-50 border-rose-200 text-rose-800'
      : 'bg-sky-50 border-sky-200 text-sky-800';
  return (
    <div className={`mb-4 px-4 py-3 border rounded-lg text-sm flex items-center justify-between gap-3 ${styles}`}>
      <div className="flex items-center gap-2 min-w-0">
        {tone === 'success' ? (
          <CheckCircle2 className="w-4 h-4 shrink-0" />
        ) : tone === 'error' ? (
          <AlertTriangle className="w-4 h-4 shrink-0" />
        ) : (
          <Info className="w-4 h-4 shrink-0" />
        )}
        <span className="truncate">{message}</span>
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="opacity-70 hover:opacity-100 shrink-0">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
