import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Link2,
  AlertOctagon,
  Bell,
  Copy,
  Check,
  MessageSquare,
  RotateCcw
} from 'lucide-react';
import { api } from '../api/client';
import { formatDateTime, formatRemainingSla } from '../data/locations';
import { SeverityBadge, SlaBadge, StatusBadge } from './StatusBadge';

export function GrievanceDetailView({
  grievanceCode,
  user,
  departments = [],
  onBack,
  onSelectGrievance,
  onUpdated
}) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  // Link official ID state
  const [refInput, setRefInput] = useState('');
  const [portalInput, setPortalInput] = useState('Jana Sunani (Odisha)');
  const [linkingRef, setLinkingRef] = useState(false);

  // Officer workflow state
  const [nextStatus, setNextStatus] = useState('IN_PROGRESS');
  const [nextDept, setNextDept] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [escalationReason, setEscalationReason] = useState('');
  const [savingOfficer, setSavingOfficer] = useState(false);

  // Citizen feedback state
  const [rating, setRating] = useState(5);
  const [fbComment, setFbComment] = useState('');
  const [reopen, setReopen] = useState(false);
  const [savingFeedback, setSavingFeedback] = useState(false);

  const [copiedBrief, setCopiedBrief] = useState(false);

  async function loadDetail() {
    setLoading(true);
    setError('');
    try {
      const res = await api.getGrievance(grievanceCode);
      setDetail(res);
      setRefInput(res.grievance.official_reference_id || '');
      setPortalInput(res.grievance.official_portal_name || 'Jana Sunani (Odisha)');
      setNextStatus(res.grievance.status);
      setNextDept(res.grievance.department_code);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDetail();
  }, [grievanceCode]);

  async function handleLinkRef(e) {
    e.preventDefault();
    if (!refInput.trim()) return;
    setLinkingRef(true);
    setActionMsg('');
    setError('');
    try {
      await api.linkOfficialRef(grievanceCode, {
        officialReferenceId: refInput.trim(),
        officialPortalName: portalInput
      });
      setActionMsg(`Linked official reference ${refInput.trim()} (${portalInput}).`);
      await loadDetail();
      if (onUpdated) onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setLinkingRef(false);
    }
  }

  async function handleOfficerStatusUpdate(e) {
    e.preventDefault();
    setSavingOfficer(true);
    setActionMsg('');
    setError('');
    try {
      await api.updateGrievanceStatus(grievanceCode, {
        status: nextStatus,
        departmentCode: nextDept,
        note: statusNote
      });
      setStatusNote('');
      setActionMsg(`Grievance updated to ${nextStatus}.`);
      await loadDetail();
      if (onUpdated) onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingOfficer(false);
    }
  }

  async function handleEscalate() {
    setSavingOfficer(true);
    setActionMsg('');
    setError('');
    try {
      await api.escalateGrievance(grievanceCode, {
        reason:
          escalationReason.trim() ||
          'Escalated by nodal officer due to severity or pending SLA risk.'
      });
      setEscalationReason('');
      setActionMsg('Grievance escalated and supervisory alert logged.');
      await loadDetail();
      if (onUpdated) onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingOfficer(false);
    }
  }

  async function handleSendReminder() {
    setSavingOfficer(true);
    setActionMsg('');
    setError('');
    try {
      const res = await api.remindGrievance(grievanceCode, {});
      setActionMsg(res.message);
      await loadDetail();
      if (onUpdated) onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingOfficer(false);
    }
  }

  async function handleSubmitFeedback(e) {
    e.preventDefault();
    setSavingFeedback(true);
    setActionMsg('');
    setError('');
    try {
      await api.submitFeedback(grievanceCode, {
        rating,
        comment: fbComment,
        reopen
      });
      setFbComment('');
      setReopen(false);
      setActionMsg(
        reopen
          ? 'Grievance reopened and returned to department queue.'
          : 'Feedback recorded. Grievance marked CLOSED.'
      );
      await loadDetail();
      if (onUpdated) onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingFeedback(false);
    }
  }

  async function handleCopyBrief() {
    if (!detail?.grievance) return;
    const g = detail.grievance;
    const brief = [
      `GRIEVANCE BRIEF — ${g.grievance_code}`,
      `Portal Target : ${g.official_portal_name}`,
      `Department    : ${g.department_name}`,
      `Subject       : ${g.subject}`,
      `Severity      : ${g.severity}`,
      `Location      : ${[g.landmark, g.ward, g.district].filter(Boolean).join(', ')}`,
      ``,
      `Structured English Summary:`,
      g.translated_text,
      ``,
      `Original Citizen Statement (${g.source_language}):`,
      g.original_text
    ].join('\n');
    await navigator.clipboard.writeText(brief);
    setCopiedBrief(true);
    setTimeout(() => setCopiedBrief(false), 2000);
  }

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded p-8 text-center text-sm text-slate-500">
        Loading grievance record...
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="bg-white border border-slate-200 rounded p-6 space-y-3">
        <p className="text-sm text-red-700">{error || 'Unable to load grievance.'}</p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-800 hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to list
        </button>
      </div>
    );
  }

  const { grievance: g, timeline, reminders, feedback, duplicates } = detail;
  const elapsedPct = Math.min(100, Math.max(0, g.sla?.elapsed_pct || 0));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-950 bg-white border border-slate-300 px-3 py-1.5 rounded"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Queue
        </button>
        <button
          type="button"
          onClick={handleCopyBrief}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 px-3 py-1.5 rounded hover:bg-slate-50"
        >
          {copiedBrief ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
          {copiedBrief ? 'Brief Copied' : 'Copy Portal Brief'}
        </button>
      </div>

      {error && (
        <div className="px-4 py-2 text-xs bg-red-50 border border-red-200 text-red-800 rounded">
          {error}
        </div>
      )}
      {actionMsg && (
        <div className="px-4 py-2 text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 rounded">
          {actionMsg}
        </div>
      )}

      {/* Case Header */}
      <div className="bg-white border border-slate-200 rounded p-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-semibold text-slate-900 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded tabular-nums">
                {g.grievance_code}
              </span>
              <StatusBadge status={g.status} />
              <SeverityBadge severity={g.severity} />
              <SlaBadge
                slaState={g.sla?.sla_state}
                label={
                  ['RESOLVED', 'CLOSED'].includes(g.status)
                    ? g.sla?.sla_state
                    : formatRemainingSla(g.sla?.remaining_minutes)
                }
              />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">{g.subject}</h2>
            <div className="text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
              <span>
                Department: <strong className="text-slate-800">{g.department_name}</strong>
              </span>
              <span>
                Location: <strong className="text-slate-800">{g.ward}, {g.district}</strong>
              </span>
              <span>
                Citizen: <strong className="text-slate-800">{g.citizen_name}</strong>
              </span>
              <span className="tabular-nums">Filed: {formatDateTime(g.created_at)}</span>
            </div>
          </div>

          <div className="w-full sm:w-64 bg-slate-50 border border-slate-200 rounded p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between text-slate-600">
              <span className="font-medium flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> SLA Window
              </span>
              <span className="font-mono tabular-nums font-semibold">
                {g.sla?.elapsed_pct ?? 0}% elapsed
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-200 rounded overflow-hidden">
              <div
                className={`h-full ${
                  g.sla?.sla_state === 'BREACHED'
                    ? 'bg-red-600'
                    : g.sla?.sla_state === 'AT_RISK'
                      ? 'bg-amber-500'
                      : 'bg-blue-700'
                }`}
                style={{ width: `${elapsedPct}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              Due: {formatDateTime(g.sla_due_at)}
            </div>
          </div>
        </div>

        {/* Official Portal Linking Bar */}
        <form
          onSubmit={handleLinkRef}
          className="mt-4 flex flex-wrap items-end gap-3 bg-slate-50 border border-slate-200 rounded p-3"
        >
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Linked Official Portal ({g.submission_mode === 'MOCK_AUTHORIZED' ? 'Mock Bridge' : 'Assisted Hand-off'})
            </label>
            <div className="flex items-center gap-2">
              <select
                value={portalInput}
                onChange={(e) => setPortalInput(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-slate-300 bg-white rounded"
              >
                <option value="Jana Sunani (Odisha)">Jana Sunani (Odisha)</option>
                <option value="CPGRAMS (Central)">CPGRAMS (Central)</option>
              </select>
              <input
                type="text"
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
                placeholder="Enter official ID (e.g. JSN-OD-2026-99102)"
                className="flex-1 px-2.5 py-1.5 text-xs font-mono border border-slate-300 bg-white rounded"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={linkingRef || !refInput.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-800 hover:bg-blue-900 disabled:opacity-50 text-white rounded"
          >
            <Link2 className="w-3.5 h-3.5" />
            {g.official_reference_id ? 'Update Official Ref ID' : 'Link Official Ref ID'}
          </button>
        </form>
      </div>

      {/* Main Split Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Statements + Timeline */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-slate-200 rounded p-5 space-y-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Translated &amp; Structured Official Summary
              </div>
              <p className="text-sm text-slate-800 leading-relaxed">{g.description || g.translated_text}</p>
            </div>
            <div className="border-t border-slate-200 pt-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Preserved Citizen Statement (Language: {g.source_language})
              </div>
              <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded p-3">
                {g.original_text}
              </p>
            </div>
            <div className="border-t border-slate-200 pt-3 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block">Landmark</span>
                <span className="font-medium text-slate-800">{g.landmark || '—'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Coordinates</span>
                <span className="font-mono tabular-nums text-slate-800">
                  {g.latitude && g.longitude ? `${g.latitude}, ${g.longitude}` : '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Citizen Consent</span>
                <span className="font-medium text-emerald-800 tabular-nums">
                  Verified ({formatDateTime(g.consent_timestamp)})
                </span>
              </div>
            </div>
          </div>

          {/* Status History Timeline */}
          <div className="bg-white border border-slate-200 rounded p-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-4">
              Chronological Status &amp; Routing Timeline
            </h3>
            <div className="space-y-4 border-l-2 border-slate-200 ml-2 pl-4">
              {timeline.map((item) => (
                <div key={item.id} className="relative">
                  <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-blue-700 border-2 border-white" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={item.status} />
                      <span className="text-xs font-medium text-slate-800">{item.actor_name}</span>
                      <span className="text-[11px] font-mono text-slate-500">
                        ({item.actor_role})
                      </span>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-slate-500">
                      {formatDateTime(item.created_at)}
                    </span>
                  </div>
                  {item.note && <p className="text-xs text-slate-600 mt-1">{item.note}</p>}
                </div>
              ))}
            </div>
          </div>

          {reminders.length > 0 && (
            <div className="bg-white border border-slate-200 rounded p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2">
                SLA Reminders &amp; Escalation Notices
              </h3>
              <ul className="space-y-2 text-xs">
                {reminders.map((r) => (
                  <li
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded px-3 py-2 text-amber-950"
                  >
                    <span>
                      <strong className="font-mono">{r.reminder_type}</strong>: {r.message}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums">
                      {formatDateTime(r.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right: Role-Specific Actions & Duplicates */}
        <div className="lg:col-span-5 space-y-4">
          {user.role === 'OFFICER' && (
            <>
              {/* Duplicate Suggestions */}
              <div className="bg-white border border-slate-200 rounded p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2">
                  Duplicate &amp; Nearby Case Suggestions
                </h3>
                {duplicates.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No overlapping open grievances detected in this ward/department.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {duplicates.map((dup) => (
                      <div
                        key={dup.grievance_code}
                        className="border border-amber-200 bg-amber-50/70 rounded p-2.5 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectGrievance && onSelectGrievance(dup.grievance_code)}
                            className="font-mono font-semibold text-blue-800 hover:underline"
                          >
                            {dup.grievance_code}
                          </button>
                          <span className="font-mono font-semibold text-amber-900 tabular-nums">
                            {Math.round(dup.similarity_score * 100)}% match
                          </span>
                        </div>
                        <p className="text-slate-800 font-medium">{dup.subject}</p>
                        <p className="text-[11px] text-slate-600">{dup.reasons.join(' · ')}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Officer Status & Routing Control */}
              <form
                onSubmit={handleOfficerStatusUpdate}
                className="bg-white border border-slate-200 rounded p-4 space-y-3"
              >
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Officer Triage &amp; Status Update
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Next Status
                    </label>
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 bg-white rounded"
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="ROUTED">ROUTED</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="RESOLVED">RESOLVED</option>
                      <option value="CLOSED">CLOSED</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Assigned Department
                    </label>
                    <select
                      value={nextDept}
                      onChange={(e) => setNextDept(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 bg-white rounded"
                    >
                      {departments.map((d) => (
                        <option key={d.code} value={d.code}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Action Note (Logged to Timeline &amp; Audit)
                  </label>
                  <textarea
                    rows={2}
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Field inspection note, repair crew dispatch, or resolution summary..."
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingOfficer}
                  className="w-full bg-blue-800 hover:bg-blue-900 disabled:opacity-50 text-white text-xs font-medium py-2 rounded"
                >
                  Apply Status &amp; Routing Update
                </button>
              </form>

              {/* Escalation & SLA Reminder Controls */}
              <div className="bg-white border border-slate-200 rounded p-4 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  SLA Reminder &amp; Supervisory Escalation
                </h3>
                <button
                  type="button"
                  disabled={savingOfficer}
                  onClick={handleSendReminder}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded"
                >
                  <Bell className="w-3.5 h-3.5" /> Dispatch SLA Reminder to Department
                </button>

                <div className="border-t border-slate-200 pt-3 space-y-2">
                  <input
                    type="text"
                    value={escalationReason}
                    onChange={(e) => setEscalationReason(e.target.value)}
                    placeholder="Escalation justification..."
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                  />
                  <button
                    type="button"
                    disabled={savingOfficer}
                    onClick={handleEscalate}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-red-700 hover:bg-red-800 text-white rounded"
                  >
                    <AlertOctagon className="w-3.5 h-3.5" /> Escalate to {g.escalation_authority}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Citizen Feedback & Reopen */}
          {user.role === 'CITIZEN' && ['RESOLVED', 'CLOSED'].includes(g.status) && (
            <form
              onSubmit={handleSubmitFeedback}
              className="bg-white border border-slate-200 rounded p-4 space-y-3"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-blue-700" />
                Post-Resolution Feedback &amp; Verification
              </h3>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Satisfaction Rating (1 = Unresolved, 5 = Fully Resolved)
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className={`w-8 h-8 text-xs font-mono font-semibold border rounded ${
                        rating === n
                          ? 'bg-blue-800 text-white border-blue-900'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Citizen Remarks
                </label>
                <textarea
                  rows={2}
                  value={fbComment}
                  onChange={(e) => setFbComment(e.target.value)}
                  placeholder="Confirm resolution quality or explain remaining issue..."
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                />
              </div>
              {g.status === 'RESOLVED' && (
                <label className="flex items-center gap-2 text-xs text-slate-700 bg-orange-50 border border-orange-200 rounded p-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reopen}
                    onChange={(e) => setReopen(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span className="flex items-center gap-1 font-medium text-orange-900">
                    <RotateCcw className="w-3.5 h-3.5" /> Reopen grievance (issue not resolved)
                  </span>
                </label>
              )}
              <button
                type="submit"
                disabled={savingFeedback}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium py-2 rounded"
              >
                {reopen ? 'Submit Feedback & Reopen Case' : 'Submit Feedback & Close Case'}
              </button>
            </form>
          )}

          {/* Feedback history if already submitted */}
          {feedback.length > 0 && (
            <div className="bg-white border border-slate-200 rounded p-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Recorded Citizen Feedback
              </h3>
              {feedback.map((f) => (
                <div key={f.id} className="text-xs border border-slate-200 bg-slate-50 rounded p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-slate-900">
                      Rating: {f.rating}/5 {f.reopened ? '(Reopened)' : ''}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {formatDateTime(f.created_at)}
                    </span>
                  </div>
                  {f.comment && <p className="text-slate-700 mt-1">{f.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
