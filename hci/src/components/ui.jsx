import { AlertTriangle, CheckCircle2, ShieldX } from 'lucide-react';

export const STATUS_TONE = {
  Present: 'green',
  Verified: 'green',
  'Needs review': 'amber',
  Blocked: 'red',
};

const ICON = { green: CheckCircle2, amber: AlertTriangle, red: ShieldX };

export function StatusChip({ status, label }) {
  const tone = STATUS_TONE[status] ?? 'gray';
  const Icon = ICON[tone];
  return (
    <span className={`chip chip-${tone}`}>
      {Icon && <Icon size={14} aria-hidden />}
      {label ?? status}
    </span>
  );
}

export function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div className={`toast toast-${toast.tone}`} role="status" key={toast.id}>
      {toast.message}
    </div>
  );
}
