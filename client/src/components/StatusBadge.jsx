import React from 'react';

const STATUS_STYLES = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  ROUTED: 'bg-blue-50 text-blue-800 border-blue-200',
  IN_PROGRESS: 'bg-sky-50 text-sky-800 border-sky-200',
  ESCALATED: 'bg-red-50 text-red-800 border-red-200',
  RESOLVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  CLOSED: 'bg-slate-100 text-slate-700 border-slate-300',
  REOPENED: 'bg-orange-50 text-orange-800 border-orange-200'
};

const SEVERITY_STYLES = {
  CRITICAL: 'bg-red-50 text-red-800 border-red-200',
  HIGH: 'bg-orange-50 text-orange-800 border-orange-200',
  MEDIUM: 'bg-slate-100 text-slate-700 border-slate-300',
  LOW: 'bg-stone-100 text-stone-600 border-stone-300'
};

const SLA_STYLES = {
  HEALTHY: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  AT_RISK: 'bg-amber-50 text-amber-800 border-amber-200',
  BREACHED: 'bg-red-50 text-red-800 border-red-200',
  MET: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  BREACHED_RESOLVED: 'bg-slate-100 text-slate-700 border-slate-300'
};

export function StatusBadge({ status }) {
  const cls = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-300';
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase border rounded ${cls}`}
    >
      {status?.replace('_', ' ')}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  const cls = SEVERITY_STYLES[severity] || 'bg-slate-100 text-slate-700 border-slate-300';
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 text-[11px] font-medium uppercase border rounded ${cls}`}
    >
      {severity}
    </span>
  );
}

export function SlaBadge({ slaState, label }) {
  const cls = SLA_STYLES[slaState] || 'bg-slate-100 text-slate-700 border-slate-300';
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-medium border rounded tabular-nums ${cls}`}
    >
      {label || slaState?.replace('_', ' ')}
    </span>
  );
}
